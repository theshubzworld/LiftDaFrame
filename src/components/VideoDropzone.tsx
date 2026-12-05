import React, { useRef, useState, useEffect } from 'react';
import { Film, UploadCloud, X, FileVideo, Repeat, Info } from 'lucide-react';
import { VideoMediaInfo } from '../types';
import { formatHistoryTitle } from '../utils/historyHelpers';

export interface ReusedVideoSource {
  url: string;
  name: string;
  engine?: string;
}

interface VideoDropzoneProps {
  selectedFile: File | null;
  reusedSource?: ReusedVideoSource | null;
  onFileSelected: (file: File | null) => void;
  onClearReusedSource?: () => void;
  previewUrl: string | null;
}

const formatBytes = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDuration = (sec: number | null) => {
  if (!sec || !Number.isFinite(sec)) return '—';
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(1).padStart(4, '0');
  return m > 0 ? `${m}m ${s}s` : `${sec.toFixed(2)}s`;
};

const formatBitrate = (kbps: number | null) => {
  if (!kbps || kbps <= 0) return '—';
  if (kbps >= 1000) return `${(kbps / 1000).toFixed(1)} Mbps`;
  return `${kbps} kbps`;
};

export const VideoDropzone: React.FC<VideoDropzoneProps> = ({
  selectedFile,
  reusedSource,
  onFileSelected,
  onClearReusedSource,
  previewUrl
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [sourceInfo, setSourceInfo] = useState<VideoMediaInfo | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch full ffprobe metadata for server-hosted reused renders
  useEffect(() => {
    setSourceInfo(null);
    if (!reusedSource?.url || selectedFile) return;

    let cancelled = false;
    setLoadingInfo(true);
    fetch(`/api/video-info?url=${encodeURIComponent(reusedSource.url)}`)
      .then(r => (r.ok ? r.json() : null))
      .then((data: VideoMediaInfo | null) => {
        if (!cancelled && data) setSourceInfo(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingInfo(false);
      });

    return () => { cancelled = true; };
  }, [reusedSource?.url, selectedFile]);

  const handleVideoLoadedMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const vid = e.currentTarget;
    if (selectedFile) {
      const dur = Number.isFinite(vid.duration) ? Number(vid.duration.toFixed(2)) : null;
      const bitrateKbps = dur && dur > 0 ? Math.round((selectedFile.size * 8) / dur / 1000) : null;
      const ext = selectedFile.name.split('.').pop()?.toUpperCase() || 'VIDEO';
      setSourceInfo({
        filename: selectedFile.name,
        width: vid.videoWidth || null,
        height: vid.videoHeight || null,
        fps: null,
        duration: dur,
        sizeBytes: selectedFile.size,
        bitrateKbps,
        codec: selectedFile.type ? selectedFile.type.replace('video/', '').toUpperCase() : ext
      });
    }
  };

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = () => setIsDragOver(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('video/') || file.name.match(/\.(mp4|mkv|mov|webm|avi|gif)$/i)) {
        if (onClearReusedSource) onClearReusedSource();
        onFileSelected(file);
      }
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      if (onClearReusedSource) onClearReusedSource();
      onFileSelected(e.target.files[0]);
      e.target.value = '';
    }
  };

  const handleClear = () => {
    onFileSelected(null);
    if (onClearReusedSource) onClearReusedSource();
    setSourceInfo(null);
    setShowInfo(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const hasSource = Boolean(previewUrl && (selectedFile || reusedSource));
  const displayName = selectedFile
    ? selectedFile.name
    : reusedSource
      ? formatHistoryTitle(reusedSource.name)
      : '';

  return (
    <div className="workstation-panel" style={{ overflow: 'hidden', flexShrink: 0 }}>
      {/* Section Label */}
      <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
          <Film size={14} color="var(--primary)" />
          <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text)' }}>Source Video</span>
          {reusedSource && !selectedFile && (
            <span
              style={{
                fontSize: '0.58rem',
                fontWeight: 800,
                color: 'var(--cyan)',
                backgroundColor: 'rgba(34, 211, 238, 0.12)',
                border: '1px solid rgba(34, 211, 238, 0.28)',
                borderRadius: '4px',
                padding: '1px 5px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px'
              }}
            >
              <Repeat size={9} /> REUSED
            </span>
          )}
        </div>
        {(selectedFile || reusedSource) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              type="button"
              onClick={() => setShowInfo(prev => !prev)}
              style={{
                background: showInfo ? 'rgba(34, 211, 238, 0.18)' : 'var(--surface-input)',
                border: showInfo ? '1px solid var(--cyan)' : '1px solid var(--border)',
                borderRadius: '4px',
                color: showInfo ? 'var(--cyan)' : 'var(--text-secondary)',
                fontSize: '0.66rem',
                fontWeight: 700,
                padding: '2px 6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '3px'
              }}
              title="Toggle Source Video Specs"
            >
              <Info size={11} /> Info
            </button>
            <button
              type="button"
              onClick={handleClear}
              style={{ background: 'rgba(251,113,133,0.1)', border: '1px solid rgba(251,113,133,0.22)', borderRadius: '4px', color: 'var(--danger)', fontSize: '0.66rem', fontWeight: 700, padding: '2px 6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
            >
              <X size={10} /> Clear
            </button>
          </div>
        )}
      </div>

      <input
        id="studio-video-file-input"
        ref={fileInputRef}
        type="file"
        accept="video/*,.gif,.mkv,.mov,.webm,.avi"
        onChange={handleFileInput}
        style={{ display: 'none' }}
      />

      {hasSource && previewUrl ? (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ width: '100%', height: '146px', backgroundColor: 'var(--canvas-bg)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <video
              src={previewUrl}
              controls
              playsInline
              preload="metadata"
              onLoadedMetadata={handleVideoLoadedMetadata}
              onClick={(e) => e.stopPropagation()}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>

          {/* Collapsible Source Video Info Panel */}
          {showInfo && (
            <div
              style={{
                padding: '8px 10px',
                backgroundColor: 'var(--surface-2)',
                borderTop: '1px solid var(--border)',
                borderBottom: '1px solid var(--border)',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '5px 10px',
                fontSize: '0.67rem'
              }}
            >
              {loadingInfo ? (
                <span style={{ gridColumn: '1 / -1', color: 'var(--text-muted)' }}>Probing source video metadata...</span>
              ) : sourceInfo ? (
                <>
                  <div>
                    <span style={{ color: 'var(--text-dim)', display: 'block', fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase' }}>Resolution</span>
                    <span style={{ color: 'var(--text)', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                      {sourceInfo.width && sourceInfo.height ? `${sourceInfo.width} × ${sourceInfo.height}` : '—'}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-dim)', display: 'block', fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase' }}>Frame Rate</span>
                    <span style={{ color: 'var(--text)', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                      {sourceInfo.fps ? `${sourceInfo.fps} FPS` : 'On render probe'}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-dim)', display: 'block', fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase' }}>Codec / Color</span>
                    <span style={{ color: sourceInfo.isHdr ? 'var(--warning)' : 'var(--text)', fontWeight: 700 }}>
                      {sourceInfo.codec || '—'}{sourceInfo.bitDepth ? ` · ${sourceInfo.bitDepth}-bit` : ''}{sourceInfo.isHdr ? ' HDR10' : ''}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-dim)', display: 'block', fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase' }}>Bitrate / Size</span>
                    <span style={{ color: 'var(--text)', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                      {formatBitrate(sourceInfo.bitrateKbps)} · {sourceInfo.sizeBytes ? formatBytes(sourceInfo.sizeBytes) : '—'}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-dim)', display: 'block', fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase' }}>Duration</span>
                    <span style={{ color: 'var(--text)', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                      {formatDuration(sourceInfo.duration)}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-dim)', display: 'block', fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase' }}>Audio</span>
                    <span style={{ color: 'var(--text)', fontWeight: 700 }}>
                      {sourceInfo.audioCodec
                        ? `${sourceInfo.audioCodec}${sourceInfo.audioChannels ? ` ${sourceInfo.audioChannels === 2 ? 'Stereo' : sourceInfo.audioChannels + 'ch'}` : ''}`
                        : selectedFile ? 'Check on probe' : 'None'}
                    </span>
                  </div>
                </>
              ) : (
                <span style={{ gridColumn: '1 / -1', color: 'var(--text-muted)' }}>Metadata unavailable</span>
              )}
            </div>
          )}

          <div style={{ padding: '6px 10px', backgroundColor: 'var(--surface-input)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
              <FileVideo size={13} color="var(--cyan)" style={{ flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '175px' }} title={selectedFile?.name || reusedSource?.name}>
                  {displayName}
                </div>
                <span style={{ fontSize: '0.64rem', color: 'var(--text-muted)', fontFamily: "'JetBrains Mono', monospace" }}>
                  {sourceInfo?.width && sourceInfo?.height
                    ? `${sourceInfo.width}×${sourceInfo.height}${sourceInfo.fps ? ` · ${sourceInfo.fps}fps` : ''} · ${sourceInfo.sizeBytes ? formatBytes(sourceInfo.sizeBytes) : ''}`
                    : selectedFile
                      ? formatBytes(selectedFile.size)
                      : (reusedSource?.engine || 'Rendered Output')}
                </span>
              </div>
            </div>
            <button type="button" className="btn-secondary" onClick={() => fileInputRef.current?.click()} style={{ fontSize: '0.66rem', padding: '3px 8px', flexShrink: 0 }}>
              Change
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`dropzone-container ${isDragOver ? 'drag-active' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{ cursor: 'pointer', minHeight: '135px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px', borderRadius: 0, border: 'none', borderTop: '1.5px dashed var(--border-strong)' }}
        >
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: isDragOver ? 'rgba(34,211,238,0.2)' : 'rgba(34,211,238,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: isDragOver ? '1px solid var(--cyan)' : '1px solid transparent', transition: 'all 0.15s ease' }}>
            <UploadCloud size={22} color="var(--cyan)" />
          </div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text)', marginBottom: '2px' }}>
              {isDragOver ? 'Drop to Load Video' : 'Drop video or GIF here'}
            </p>
            <p style={{ fontSize: '0.67rem', color: 'var(--text-muted)' }}>
              MP4 · MKV · MOV · WEBM · GIF · up to 4 GB
            </p>
          </div>
          <button type="button" className="glow-btn" style={{ padding: '5px 13px', fontSize: '0.72rem' }} onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
            Browse Video
          </button>
        </div>
      )}
    </div>
  );
};
