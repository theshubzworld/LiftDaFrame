import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Download, Sparkles, Play, Pause, RotateCcw, Volume2, VolumeX, Zap, Sliders as SliderIcon, Columns, Monitor, AlertCircle, Repeat, Info, X, Share2, ChevronDown, Loader2 } from 'lucide-react';
import { VideoMediaInfo, JobProgress, OutputPreset } from '../types';

interface VideoPlayerComparisonProps {
  originalUrl: string;
  outputUrl: string;
  outputName?: string;
  targetFps?: number;
  engine?: string;
  onUseAsSource?: () => void;
  onExportPresetComplete?: (job: JobProgress, summary: string) => void;
  onExportError?: (msg: string) => void;
}

const QUICK_EXPORT_PRESETS: Array<{
  id: Exclude<OutputPreset, 'master'>;
  title: string;
  sub: string;
  badge: string;
}> = [
  {
    id: 'instagram',
    title: '📱 Instagram / TikTok Reels',
    sub: '1080p · 60fps · H.264 8-bit SDR · ~12 Mbps',
    badge: 'IG / TT'
  },
  {
    id: 'youtube',
    title: '▶️ YouTube / Shorts 4K',
    sub: '4K max · 60fps · ~35 Mbps · HDR10 OK',
    badge: 'YT 4K'
  },
  {
    id: 'optimized',
    title: '📦 Optimized Size (Full Res & FPS)',
    sub: 'Keep original res/FPS · NVENC CQ 21 (~85% smaller)',
    badge: 'Opt'
  },
  {
    id: 'compact',
    title: '💬 Compact Share (WhatsApp / Discord)',
    sub: '1080p · 60fps · H.264 SDR · ~6 Mbps',
    badge: 'Small'
  }
];

const formatBytes = (bytes: number | null) => {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatBitrate = (kbps: number | null) => {
  if (!kbps || kbps <= 0) return '—';
  if (kbps >= 1000) return `${(kbps / 1000).toFixed(1)} Mbps`;
  return `${kbps} kbps`;
};

const formatAudio = (info: VideoMediaInfo | null) => {
  if (!info) return '—';
  if (!info.audioCodec) return 'No Audio';
  const ch = info.audioChannels === 2 ? 'Stereo' : info.audioChannels === 1 ? 'Mono' : info.audioChannels ? `${info.audioChannels}ch` : '';
  const sr = info.audioSampleRate ? `${Math.round(info.audioSampleRate / 1000)} kHz` : '';
  return [info.audioCodec, ch, sr].filter(Boolean).join(' · ');
};

export const VideoPlayerComparison: React.FC<VideoPlayerComparisonProps> = ({
  originalUrl,
  outputUrl,
  outputName,
  targetFps,
  engine = 'RIFE v4.6',
  onUseAsSource,
  onExportPresetComplete,
  onExportError
}) => {
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'split' | 'slider' | 'single'>('split');
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [hasOutputError, setHasOutputError] = useState<boolean>(false);
  const [isSeeking, setIsSeeking] = useState<boolean>(false);
  const [showInfoPopover, setShowInfoPopover] = useState<boolean>(false);
  const [showExportMenu, setShowExportMenu] = useState<boolean>(false);
  const [exportingPreset, setExportingPreset] = useState<OutputPreset | null>(null);
  const [origInfo, setOrigInfo] = useState<VideoMediaInfo | null>(null);
  const [outInfo, setOutInfo] = useState<VideoMediaInfo | null>(null);
  const [loadingInfo, setLoadingInfo] = useState<boolean>(false);

  const safeOutputUrl = outputUrl || '';
  const safeOriginalUrl = originalUrl || '';

  const origVideoRef = useRef<HTMLVideoElement>(null);
  const outVideoRef = useRef<HTMLVideoElement>(null);
  const sliderContainerRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const savedTimeRef = useRef<number>(0);
  const lastHardSyncRef = useRef<number>(0);

  // Close Export Preset dropdown when clicking outside
  useEffect(() => {
    if (!showExportMenu) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    window.addEventListener('mousedown', onOutsideClick);
    return () => window.removeEventListener('mousedown', onOutsideClick);
  }, [showExportMenu]);

  const handleQuickExport = async (preset: Exclude<OutputPreset, 'master'>) => {
    if (!safeOutputUrl || exportingPreset) return;
    setShowExportMenu(false);
    setExportingPreset(preset);
    try {
      const res = await fetch('/api/export-preset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceUrl: safeOutputUrl,
          sourceName: outputName,
          preset,
          originalUrl: safeOriginalUrl,
          engine
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.job) {
        throw new Error(data?.error || `Export failed (${res.status})`);
      }

      const summary = `${data.presetLabel}: ${data.beforeMb} MB → ${data.afterMb} MB (${data.reductionPct}% smaller)`;
      onExportPresetComplete?.(data.job, summary);

      // Auto-trigger download of the exported MP4
      if (data.job.outputUrl) {
        const a = document.createElement('a');
        a.href = data.job.outputUrl;
        a.download = data.job.outputName || 'exported-video.mp4';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch (err: any) {
      onExportError?.(err?.message || 'Failed to export preset');
    } finally {
      setExportingPreset(null);
    }
  };

  // Reset player state when switching to a different video
  useEffect(() => {
    setHasOutputError(false);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(true);
    savedTimeRef.current = 0;
    lastHardSyncRef.current = 0;
  }, [safeOutputUrl]);

  // Fetch detailed ffprobe video info for both Original (Source) and Rendered (Output)
  useEffect(() => {
    let cancelled = false;
    setOrigInfo(null);
    setOutInfo(null);
    if (!safeOutputUrl && !safeOriginalUrl) return;

    setLoadingInfo(true);
    const reqs = [
      safeOriginalUrl
        ? fetch(`/api/video-info?url=${encodeURIComponent(safeOriginalUrl)}`).then(r => (r.ok ? r.json() : null)).catch(() => null)
        : Promise.resolve(null),
      safeOutputUrl
        ? fetch(`/api/video-info?url=${encodeURIComponent(safeOutputUrl)}`).then(r => (r.ok ? r.json() : null)).catch(() => null)
        : Promise.resolve(null)
    ];

    Promise.all(reqs).then(([srcMeta, dstMeta]) => {
      if (cancelled) return;
      setOrigInfo(srcMeta);
      setOutInfo(dstMeta);
      setLoadingInfo(false);
    });

    return () => { cancelled = true; };
  }, [safeOriginalUrl, safeOutputUrl]);

  const handleMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const vid = e.currentTarget;
    if (vid.duration) {
      setDuration(vid.duration);
    }
    if (savedTimeRef.current > 0 && Math.abs(vid.currentTime - savedTimeRef.current) > 0.15) {
      vid.currentTime = savedTimeRef.current;
      if (origVideoRef.current) origVideoRef.current.currentTime = savedTimeRef.current;
    }
    vid.playbackRate = playbackRate;
    vid.muted = isMuted;
    vid.volume = volume;
    if (origVideoRef.current) {
      origVideoRef.current.playbackRate = playbackRate;
      origVideoRef.current.muted = true;
    }
    if (!isPlaying) {
      vid.pause();
      origVideoRef.current?.pause();
    }
  };

  const handleViewModeChange = (nextMode: 'split' | 'slider' | 'single') => {
    if (outVideoRef.current) {
      savedTimeRef.current = outVideoRef.current.currentTime;
    }
    setViewMode(nextMode);
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (origVideoRef.current) origVideoRef.current.playbackRate = rate;
    if (outVideoRef.current) outVideoRef.current.playbackRate = rate;
  };

  const togglePlay = () => {
    const nextPlay = !isPlaying;
    setIsPlaying(nextPlay);
    if (nextPlay) {
      if (origVideoRef.current && outVideoRef.current) {
        if (Math.abs(origVideoRef.current.currentTime - outVideoRef.current.currentTime) > 0.25) {
          origVideoRef.current.currentTime = outVideoRef.current.currentTime;
        }
        origVideoRef.current.playbackRate = playbackRate;
      }
      origVideoRef.current?.play().catch(() => { });
      outVideoRef.current?.play().catch(() => { });
    } else {
      origVideoRef.current?.pause();
      outVideoRef.current?.pause();
    }
  };

  const handleRestart = () => {
    savedTimeRef.current = 0;
    lastHardSyncRef.current = Date.now();
    if (origVideoRef.current) {
      origVideoRef.current.currentTime = 0;
      origVideoRef.current.playbackRate = playbackRate;
    }
    if (outVideoRef.current) outVideoRef.current.currentTime = 0;
    setCurrentTime(0);
    origVideoRef.current?.play().catch(() => { });
    outVideoRef.current?.play().catch(() => { });
    setIsPlaying(true);
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (outVideoRef.current) {
      outVideoRef.current.muted = nextMuted;
      if (!nextMuted) outVideoRef.current.volume = volume;
    }
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    if (v === 0) {
      setIsMuted(true);
      if (outVideoRef.current) outVideoRef.current.muted = true;
    } else {
      setIsMuted(false);
      if (outVideoRef.current) {
        outVideoRef.current.muted = false;
        outVideoRef.current.volume = v;
      }
    }
  };

  // Keep original video smoothly synced WITHOUT hammering currentTime seeks
  // (Frequent keyframe seeks on high-FPS/240FPS videos cause the source video to stall/freeze)
  const handleTimeUpdate = () => {
    if (isSeeking) return;
    const outVid = outVideoRef.current;
    if (!outVid) return;

    const cur = outVid.currentTime;
    const dur = outVid.duration || 0;
    savedTimeRef.current = cur;
    setCurrentTime(cur);
    if (dur > 0 && duration === 0) setDuration(dur);

    const origVid = origVideoRef.current;
    if (!origVid) return;

    if (outVid.paused) {
      if (!origVid.paused) origVid.pause();
      return;
    }

    if (origVid.paused && !origVid.ended && origVid.readyState >= 2) {
      origVid.play().catch(() => { });
    }

    if (origVid.seeking || origVid.readyState < 2) return;

    const signedDiff = cur - origVid.currentTime; // >0 means orig is behind out
    const absDiff = Math.abs(signedDiff);

    if (absDiff > 0.65) {
      // Only hard-seek for large jumps (e.g. loop wraparound), throttled to once per 2s
      const now = Date.now();
      if (now - lastHardSyncRef.current > 2000) {
        lastHardSyncRef.current = now;
        origVid.currentTime = cur;
        origVid.playbackRate = playbackRate;
      }
    } else if (absDiff > 0.12) {
      // Gently nudge playbackRate by +/-6% so hardware decode stays 100% smooth
      const nudge = signedDiff > 0 ? 1.06 : 0.94;
      const desiredRate = Math.max(0.15, Math.min(2.0, playbackRate * nudge));
      if (Math.abs(origVid.playbackRate - desiredRate) > 0.01) {
        origVid.playbackRate = desiredRate;
      }
    } else if (Math.abs(origVid.playbackRate - playbackRate) > 0.01) {
      origVid.playbackRate = playbackRate;
    }
  };

  const handleOutPlay = () => {
    setIsPlaying(true);
    if (origVideoRef.current && origVideoRef.current.paused) {
      origVideoRef.current.play().catch(() => { });
    }
  };

  const handleOutPause = () => {
    setIsPlaying(false);
    if (origVideoRef.current && !origVideoRef.current.paused) {
      origVideoRef.current.pause();
    }
  };

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    savedTimeRef.current = newTime;
  };

  const handleSeekStart = () => {
    setIsSeeking(true);
  };

  const handleSeekEnd = (newTime: number) => {
    setIsSeeking(false);
    savedTimeRef.current = newTime;
    lastHardSyncRef.current = Date.now();
    if (outVideoRef.current) outVideoRef.current.currentTime = newTime;
    if (origVideoRef.current) {
      origVideoRef.current.currentTime = newTime;
      origVideoRef.current.playbackRate = playbackRate;
    }
  };

  const handleSliderMove = useCallback((clientX: number) => {
    if (!sliderContainerRef.current) return;
    const rect = sliderContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(0, Math.min((x / rect.width) * 100, 100));
    setSliderPos(percent);
  }, []);

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    setIsDragging(true);
  };

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: MouseEvent) => handleSliderMove(e.clientX);
    const onTouch = (e: TouchEvent) => { if (e.touches[0]) handleSliderMove(e.touches[0].clientX); };
    const onUp = () => setIsDragging(false);

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onTouch);
    window.addEventListener('touchend', onUp);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('touchend', onUp);
    };
  }, [isDragging, handleSliderMove]);

  useEffect(() => {
    if (outVideoRef.current) {
      outVideoRef.current.playbackRate = playbackRate;
      outVideoRef.current.muted = isMuted;
      outVideoRef.current.volume = volume;
    }
    if (origVideoRef.current) {
      origVideoRef.current.playbackRate = playbackRate;
      origVideoRef.current.muted = true;
    }
  }, [playbackRate, isMuted, volume, viewMode]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const remasteredBadgeLabel = targetFps ? `${targetFps} FPS REMASTERED` : 'AI REMASTERED';
  const scaleFactorStr = origInfo?.width && outInfo?.width && outInfo.width > origInfo.width
    ? `${(outInfo.width / origInfo.width).toFixed(1).replace(/\.0$/, '')}×`
    : null;

  return (
    <div
      className="workstation-panel"
      style={{
        padding: '8px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        flex: 1,
        minHeight: '340px',
        position: 'relative'
      }}
    >
      {/* ── Top Header Toolbar ── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '6px',
          flexShrink: 0
        }}
      >
        {/* Title + Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Sparkles size={15} color="var(--primary)" />
            <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text)' }}>
              Remastered Player
            </span>
          </div>
          {targetFps && (
            <span className="badge badge-indigo">
              <Zap size={10} /> {targetFps} FPS AI Motion
            </span>
          )}
          <span className="badge badge-cyan">
            {engine.replace('RIFE (', '').replace(')', '')}
          </span>
        </div>

        {/* View Mode & Speed & Info & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {/* Mode Switcher */}
          {originalUrl && (
            <div
              style={{
                display: 'flex',
                backgroundColor: 'var(--surface-input)',
                borderRadius: '7px',
                padding: '2px',
                border: '1px solid var(--border)',
                gap: '2px'
              }}
            >
              <button
                type="button"
                onClick={() => handleViewModeChange('split')}
                style={{
                  background: viewMode === 'split' ? 'var(--surface-3)' : 'transparent',
                  color: viewMode === 'split' ? 'var(--text)' : 'var(--text-muted)',
                  border: viewMode === 'split' ? '1px solid var(--border-strong)' : '1px solid transparent',
                  borderRadius: '5px',
                  padding: '3px 7px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px'
                }}
              >
                <Columns size={11} /> Side-by-Side
              </button>
              <button
                type="button"
                onClick={() => handleViewModeChange('slider')}
                style={{
                  background: viewMode === 'slider' ? 'var(--surface-3)' : 'transparent',
                  color: viewMode === 'slider' ? 'var(--text)' : 'var(--text-muted)',
                  border: viewMode === 'slider' ? '1px solid var(--border-strong)' : '1px solid transparent',
                  borderRadius: '5px',
                  padding: '3px 7px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px'
                }}
              >
                <SliderIcon size={11} /> Slider Wipe
              </button>
              <button
                type="button"
                onClick={() => handleViewModeChange('single')}
                style={{
                  background: viewMode === 'single' ? 'var(--surface-3)' : 'transparent',
                  color: viewMode === 'single' ? 'var(--text)' : 'var(--text-muted)',
                  border: viewMode === 'single' ? '1px solid var(--border-strong)' : '1px solid transparent',
                  borderRadius: '5px',
                  padding: '3px 7px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px'
                }}
              >
                <Monitor size={11} /> Full View
              </button>
            </div>
          )}

          {/* Speed Pills */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'var(--surface-input)',
              borderRadius: '7px',
              padding: '2px 4px',
              border: '1px solid var(--border)'
            }}
          >
            <span style={{ fontSize: '0.66rem', color: 'var(--text-dim)', padding: '0 4px', fontWeight: 600 }}>
              Speed:
            </span>
            {[0.25, 0.5, 1].map(rate => (
              <button
                key={rate}
                type="button"
                onClick={() => handleSpeedChange(rate)}
                style={{
                  background: playbackRate === rate ? 'var(--primary)' : 'transparent',
                  color: playbackRate === rate ? '#ffffff' : 'var(--text-muted)',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '2px 5px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {rate}x
              </button>
            ))}
          </div>

          {/* Video Info Icon Toggle */}
          <button
            type="button"
            onClick={() => setShowInfoPopover(prev => !prev)}
            className="btn-secondary"
            style={{
              padding: '5px 8px',
              fontSize: '0.72rem',
              fontWeight: 700,
              color: showInfoPopover ? 'var(--primary)' : 'var(--text-secondary)',
              borderColor: showInfoPopover ? 'var(--primary)' : undefined,
              background: showInfoPopover ? 'rgba(124, 92, 255, 0.14)' : undefined
            }}
            title="Inspect Source vs Rendered Video Info (Resolution, FPS, Codec, HDR, Bitrate)"
          >
            <Info size={13} />
          </button>

          {/* Use as Source Button */}
          {onUseAsSource && (
            <button
              type="button"
              onClick={onUseAsSource}
              className="btn-secondary"
              style={{
                padding: '5px 10px',
                fontSize: '0.73rem',
                fontWeight: 700,
                color: 'var(--cyan)',
                borderColor: 'rgba(34, 211, 238, 0.35)',
                background: 'rgba(34, 211, 238, 0.1)'
              }}
              title="Load this rendered video into Source Video for another AI pass (Alt+S)"
            >
              <Repeat size={12} />
              <span>Use as Source</span>
            </button>
          )}

          {/* 1-Click Social / Optimized Export Dropdown */}
          <div ref={exportMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              disabled={!!exportingPreset}
              onClick={() => setShowExportMenu(prev => !prev)}
              className="btn-secondary"
              style={{
                padding: '5px 9px',
                fontSize: '0.73rem',
                fontWeight: 700,
                color: exportingPreset ? 'var(--warning)' : 'var(--text)',
                borderColor: showExportMenu || exportingPreset ? 'var(--primary)' : 'var(--border-strong)',
                background: showExportMenu ? 'rgba(124, 92, 255, 0.14)' : undefined,
                cursor: exportingPreset ? 'wait' : 'pointer'
              }}
              title="Fast NVENC export for Instagram, TikTok, YouTube 4K, or smaller file size (2–3s)"
            >
              {exportingPreset ? (
                <>
                  <Loader2 size={12} className="spinner" />
                  <span>Exporting...</span>
                </>
              ) : (
                <>
                  <Share2 size={12} />
                  <span>Export Preset</span>
                  <ChevronDown size={11} />
                </>
              )}
            </button>

            {showExportMenu && !exportingPreset && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  zIndex: 50,
                  width: '275px',
                  backgroundColor: 'var(--surface-elevated)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: '10px',
                  boxShadow: 'var(--shadow-lg)',
                  overflow: 'hidden'
                }}
              >
                <div style={{ padding: '7px 10px', borderBottom: '1px solid var(--border)', backgroundColor: 'var(--surface-2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    Fast GPU Delivery Export
                  </span>
                  {outInfo?.sizeBytes && (
                    <span style={{ fontSize: '0.64rem', color: 'var(--text-dim)', fontFamily: "'JetBrains Mono', monospace" }}>
                      Now: {formatBytes(outInfo.sizeBytes)}
                    </span>
                  )}
                </div>
                <div style={{ padding: '4px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  {QUICK_EXPORT_PRESETS.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleQuickExport(item.id)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '7px 9px',
                        borderRadius: '7px',
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        transition: 'background 0.12s ease'
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(124,92,255,0.12)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--text)' }}>{item.title}</div>
                        <div style={{ fontSize: '0.62rem', color: 'var(--text-dim)', marginTop: '1px' }}>{item.sub}</div>
                      </div>
                      <span className="badge badge-indigo" style={{ fontSize: '0.58rem', flexShrink: 0 }}>
                        {item.badge}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Download Button */}
          <a
            href={safeOutputUrl}
            download={outputName || 'remastered-video.mp4'}
            className="glow-btn"
            style={{
              padding: '5px 11px',
              fontSize: '0.74rem',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <Download size={12} />
            {targetFps ? `Download ${targetFps}FPS` : 'Download MP4'}
          </a>
        </div>
      </div>

      {/* ── Source vs Rendered Video Info Popover ── */}
      {showInfoPopover && (
        <div
          style={{
            position: 'absolute',
            top: '46px',
            right: '12px',
            zIndex: 40,
            width: 'min(480px, calc(100% - 24px))',
            backgroundColor: 'var(--surface-elevated)',
            border: '1px solid var(--border-strong)',
            borderRadius: '11px',
            boxShadow: 'var(--shadow-lg)',
            overflow: 'hidden'
          }}
        >
          <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--surface-2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Info size={13} color="var(--primary)" />
              <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--text)' }}>
                Video Specs Comparison
              </span>
              {scaleFactorStr && (
                <span className="badge badge-cyan" style={{ fontSize: '0.6rem' }}>
                  {scaleFactorStr} Upscale
                </span>
              )}
              {outInfo?.isHdr && (
                <span className="badge badge-warning" style={{ fontSize: '0.6rem' }}>
                  HDR10
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowInfoPopover(false)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
            >
              <X size={14} />
            </button>
          </div>

          <div style={{ padding: '10px 12px', fontSize: '0.71rem' }}>
            {loadingInfo ? (
              <div style={{ padding: '14px', textAlign: 'center', color: 'var(--text-muted)' }}>
                Probing video streams with FFprobe...
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th style={{ textAlign: 'left', padding: '4px 6px', color: 'var(--text-dim)', fontSize: '0.63rem', textTransform: 'uppercase' }}>Metric</th>
                    <th style={{ textAlign: 'left', padding: '4px 6px', color: 'var(--text-secondary)', fontSize: '0.64rem', textTransform: 'uppercase' }}>Original (Source)</th>
                    <th style={{ textAlign: 'left', padding: '4px 6px', color: 'var(--primary)', fontSize: '0.64rem', textTransform: 'uppercase' }}>Rendered (Output)</th>
                  </tr>
                </thead>
                <tbody style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '5px 6px', color: 'var(--text-muted)', fontFamily: 'inherit', fontWeight: 600 }}>Resolution</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)' }}>
                      {origInfo?.width && origInfo?.height ? `${origInfo.width} × ${origInfo.height}` : '—'}
                    </td>
                    <td style={{ padding: '5px 6px', color: 'var(--cyan)', fontWeight: 800 }}>
                      {outInfo?.width && outInfo?.height ? `${outInfo.width} × ${outInfo.height}` : '—'}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '5px 6px', color: 'var(--text-muted)', fontFamily: 'inherit', fontWeight: 600 }}>Frame Rate</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)' }}>
                      {origInfo?.fps ? `${origInfo.fps} FPS` : '—'}
                    </td>
                    <td style={{ padding: '5px 6px', color: 'var(--success)', fontWeight: 800 }}>
                      {outInfo?.fps ? `${outInfo.fps} FPS` : '—'}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '5px 6px', color: 'var(--text-muted)', fontFamily: 'inherit', fontWeight: 600 }}>Codec / Depth</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)' }}>
                      {origInfo?.codec ? `${origInfo.codec} · ${origInfo.bitDepth || 8}b` : '—'}
                    </td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)', fontWeight: 700 }}>
                      {outInfo?.codec ? `${outInfo.codec} · ${outInfo.bitDepth || 8}b` : '—'}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '5px 6px', color: 'var(--text-muted)', fontFamily: 'inherit', fontWeight: 600 }}>Dynamic Range</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)' }}>
                      {origInfo ? (origInfo.isHdr ? 'HDR10 (BT.2020)' : 'SDR') : '—'}
                    </td>
                    <td style={{ padding: '5px 6px', color: outInfo?.isHdr ? 'var(--warning)' : 'var(--text)', fontWeight: 700 }}>
                      {outInfo ? (outInfo.isHdr ? 'HDR10 (BT.2020 PQ)' : 'SDR') : '—'}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '5px 6px', color: 'var(--text-muted)', fontFamily: 'inherit', fontWeight: 600 }}>Bitrate</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)' }}>{formatBitrate(origInfo?.bitrateKbps ?? null)}</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)', fontWeight: 700 }}>{formatBitrate(outInfo?.bitrateKbps ?? null)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '5px 6px', color: 'var(--text-muted)', fontFamily: 'inherit', fontWeight: 600 }}>File Size</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)' }}>{formatBytes(origInfo?.sizeBytes ?? null)}</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)', fontWeight: 700 }}>{formatBytes(outInfo?.sizeBytes ?? null)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '5px 6px', color: 'var(--text-muted)', fontFamily: 'inherit', fontWeight: 600 }}>Duration</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)' }}>{origInfo?.duration ? `${origInfo.duration}s` : '—'}</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)' }}>{outInfo?.duration ? `${outInfo.duration}s` : '—'}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '5px 6px', color: 'var(--text-muted)', fontFamily: 'inherit', fontWeight: 600 }}>Audio</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)', fontFamily: 'inherit' }}>{formatAudio(origInfo)}</td>
                    <td style={{ padding: '5px 6px', color: 'var(--text)', fontFamily: 'inherit' }}>{formatAudio(outInfo)}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── Main Media Canvas ── */}
      {viewMode === 'slider' && originalUrl ? (
        <div
          ref={sliderContainerRef}
          style={{
            position: 'relative',
            width: '100%',
            flex: 1,
            minHeight: '260px',
            backgroundColor: 'var(--canvas-bg)',
            borderRadius: '9px',
            overflow: 'hidden',
            border: '1px solid var(--border)',
            cursor: isDragging ? 'ew-resize' : 'default',
            userSelect: 'none',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          {/* Remastered Video (Full Underneath) */}
          <video
            ref={outVideoRef}
            src={safeOutputUrl}
            autoPlay
            loop
            playsInline
            preload="auto"
            onLoadedMetadata={handleMetadata}
            onTimeUpdate={handleTimeUpdate}
            onPlay={handleOutPlay}
            onPause={handleOutPause}
            onError={() => setHasOutputError(true)}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block'
            }}
          />

          {/* Original Video (Clipped by Slider) */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              overflow: 'hidden',
              clipPath: `polygon(0 0, ${sliderPos}% 0, ${sliderPos}% 100%, 0 100%)`
            }}
          >
            <video
              ref={origVideoRef}
              src={safeOriginalUrl}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block'
              }}
            />
          </div>

          {/* Divider Line */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${sliderPos}%`,
              width: '2px',
              backgroundColor: '#ffffff',
              transform: 'translateX(-50%)',
              boxShadow: '0 0 14px var(--primary), 0 0 2px rgba(255,255,255,0.9)',
              pointerEvents: 'none',
              zIndex: 9
            }}
          />

          {/* Split Slider Handle */}
          <div
            onMouseDown={handleMouseDown}
            onTouchStart={handleMouseDown}
            style={{
              position: 'absolute',
              top: '50%',
              left: `${sliderPos}%`,
              transform: 'translate(-50%, -50%)',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: 'var(--surface)',
              border: '2px solid #ffffff',
              boxShadow: '0 0 18px var(--primary-glow), 0 2px 10px rgba(0,0,0,0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'ew-resize',
              zIndex: 10
            }}
          >
            <SliderIcon size={14} color="var(--primary)" />
          </div>

          {/* Floating Badges with clickable Info Icon */}
          <button
            type="button"
            onClick={() => setShowInfoPopover(prev => !prev)}
            style={{ position: 'absolute', top: '8px', left: '8px', background: 'rgba(0,0,0,0.78)', color: '#fff', padding: '3px 7px', borderRadius: '5px', fontSize: '0.64rem', fontWeight: 700, border: '1px solid rgba(255,255,255,0.14)', display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', zIndex: 12 }}
            title="Click to inspect Source vs Rendered video specs"
          >
            <span>ORIGINAL{origInfo?.width ? ` · ${origInfo.width}×${origInfo.height}` : ''}{origInfo?.fps ? ` · ${origInfo.fps}fps` : ''}</span>
            <Info size={11} color="#94a3b8" />
          </button>
          <button
            type="button"
            onClick={() => setShowInfoPopover(prev => !prev)}
            style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(124,92,255,0.88)', color: '#fff', padding: '3px 7px', borderRadius: '5px', fontSize: '0.64rem', fontWeight: 800, border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 0 10px rgba(124,92,255,0.4)', display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', zIndex: 12 }}
            title="Click to inspect Source vs Rendered video specs"
          >
            <span>{outInfo?.width ? `${outInfo.width}×${outInfo.height}` : remasteredBadgeLabel}{outInfo?.fps ? ` · ${outInfo.fps}fps` : ''}{outInfo?.isHdr ? ' · HDR' : ''}</span>
            <Info size={11} color="#ffffff" />
          </button>
        </div>
      ) : (
        /* MODE 2 & 3: Side-by-Side or Full View */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: viewMode === 'split' && originalUrl ? '1fr 1fr' : '1fr',
            gap: '8px',
            width: '100%',
            flex: 1,
            minHeight: '260px'
          }}
        >
          {/* Original Viewport */}
          {viewMode === 'split' && originalUrl && (
            <div
              style={{
                height: '100%',
                flex: 1,
                minHeight: '260px',
                borderRadius: '9px',
                overflow: 'hidden',
                backgroundColor: 'var(--canvas-bg)',
                border: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                position: 'relative'
              }}
            >
              <video
                ref={origVideoRef}
                src={safeOriginalUrl}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  display: 'block'
                }}
              />
              <button
                type="button"
                onClick={() => setShowInfoPopover(prev => !prev)}
                style={{
                  position: 'absolute',
                  top: '8px',
                  left: '8px',
                  background: 'rgba(0, 0, 0, 0.78)',
                  color: '#fff',
                  padding: '3px 7px',
                  borderRadius: '5px',
                  fontSize: '0.64rem',
                  fontWeight: 700,
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer'
                }}
                title="View full Source & Rendered video info"
              >
                <span>Original{origInfo?.width ? ` · ${origInfo.width}×${origInfo.height}` : ''}{origInfo?.fps ? ` · ${origInfo.fps}fps` : ''}</span>
                <Info size={11} color="#94a3b8" />
              </button>
            </div>
          )}

          {/* Remastered Viewport */}
          <div
            style={{
              height: '100%',
              flex: 1,
              minHeight: '260px',
              borderRadius: '9px',
              overflow: 'hidden',
              backgroundColor: 'var(--canvas-bg)',
              border: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              position: 'relative'
            }}
          >
            {hasOutputError ? (
              <div style={{ textAlign: 'center', color: 'var(--danger)', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={24} />
                <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>Browser Hardware Decoder Error</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Output exceeds standard web decoder bounds. Download MP4 to play natively.</span>
                <a href={safeOutputUrl} download={outputName || 'video.mp4'} className="glow-btn" style={{ padding: '4px 10px', fontSize: '0.72rem', marginTop: '4px' }}>
                  Download Video File
                </a>
              </div>
            ) : (
              <video
                ref={outVideoRef}
                src={safeOutputUrl}
                autoPlay
                loop
                playsInline
                preload="auto"
                onLoadedMetadata={handleMetadata}
                onTimeUpdate={handleTimeUpdate}
                onPlay={handleOutPlay}
                onPause={handleOutPause}
                onError={() => setHasOutputError(true)}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  display: 'block'
                }}
              />
            )}

            {!hasOutputError && (
              <button
                type="button"
                onClick={() => setShowInfoPopover(prev => !prev)}
                style={{
                  position: 'absolute',
                  top: '8px',
                  right: '8px',
                  background: 'rgba(124, 92, 255, 0.88)',
                  backdropFilter: 'blur(8px)',
                  color: '#fff',
                  padding: '3px 7px',
                  borderRadius: '5px',
                  fontSize: '0.64rem',
                  fontWeight: 800,
                  border: '1px solid rgba(255,255,255,0.2)',
                  boxShadow: '0 0 10px rgba(124, 92, 255, 0.4)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer'
                }}
                title="View full Source & Rendered video info"
              >
                <span>{outInfo?.width ? `${outInfo.width}×${outInfo.height}` : remasteredBadgeLabel}{outInfo?.fps ? ` · ${outInfo.fps}fps` : ''}{outInfo?.isHdr ? ' · HDR' : ''}</span>
                <Info size={11} color="#ffffff" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Transport Bar: Timeline & Controls ── */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '5px',
          paddingTop: '5px',
          borderTop: '1px solid var(--border)',
          flexShrink: 0
        }}
      >
        {/* Scrubber */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.68rem', fontFamily: "'JetBrains Mono', monospace", color: 'var(--text-muted)', minWidth: '34px' }}>
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min="0"
            max={duration || 100}
            step="0.01"
            value={currentTime}
            onChange={handleSeekChange}
            onMouseDown={handleSeekStart}
            onTouchStart={handleSeekStart}
            onMouseUp={(e) => handleSeekEnd(parseFloat((e.target as HTMLInputElement).value))}
            onTouchEnd={(e) => handleSeekEnd(parseFloat((e.target as HTMLInputElement).value))}
            style={{ flex: 1, height: '4px', cursor: 'pointer' }}
          />
          <span style={{ fontSize: '0.68rem', fontFamily: "'JetBrains Mono', monospace", color: 'var(--text-dim)', minWidth: '34px', textAlign: 'right' }}>
            {formatTime(duration)}
          </span>
        </div>

        {/* Playback Controls & Audio Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          {/* Play / Pause / Restart */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <button
              type="button"
              onClick={handleRestart}
              className="btn-secondary"
              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
            >
              <RotateCcw size={11} /> Restart
            </button>

            <button
              type="button"
              onClick={togglePlay}
              className="glow-btn"
              style={{
                padding: '4px 12px',
                fontSize: '0.74rem'
              }}
            >
              {isPlaying ? <Pause size={12} /> : <Play size={12} fill="white" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
          </div>

          {/* Audio Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--surface-input)',
              padding: '3px 8px',
              borderRadius: '6px',
              border: '1px solid var(--border)'
            }}
          >
            <button
              type="button"
              onClick={toggleMute}
              style={{
                background: 'transparent',
                border: 'none',
                color: isMuted ? 'var(--danger)' : 'var(--primary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
              title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>

            <span style={{ fontSize: '0.66rem', fontWeight: 800, color: isMuted ? 'var(--danger)' : 'var(--text)', minWidth: '30px', fontFamily: "'JetBrains Mono', monospace" }}>
              {isMuted ? 'MUTED' : `${Math.round(volume * 100)}%`}
            </span>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              style={{ width: '65px', height: '3px', cursor: 'pointer' }}
              title="Volume Slider"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
