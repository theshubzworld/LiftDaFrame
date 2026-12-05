import React, { useState } from 'react';
import {
  Film,
  Loader2,
  Cpu,
  Zap,
  RotateCcw,
  Play,
  Wand2,
  Sparkles,
  Package,
  Sliders,
  ChevronDown,
  AlertTriangle
} from 'lucide-react';
import { VideoOptions, VideoEnginesStatus, OutputPreset } from '../types';
import { NgxEnginePackCard } from './NgxEnginePackCard';

interface VideoControlsProps {
  options: VideoOptions;
  setOptions: React.Dispatch<React.SetStateAction<VideoOptions>>;
  onStartProcess: () => void;
  onResetProcessing: () => void;
  isProcessing: boolean;
  disabled: boolean;
  videoEngines?: VideoEnginesStatus;
  onRefreshEngines?: () => void;
}

export const RIFE_MODELS = [
  { id: 'rife-v4.6', name: 'RIFE v4.6 — Recommended', tag: 'Best Quality', desc: 'Optimal for cinematic footage and real-world action' },
  { id: 'rife-anime', name: 'RIFE Anime — 2D Optimized', tag: 'Anime / 2D', desc: 'Specialized optical flow for anime & cel animation' },
  { id: 'rife-UHD', name: 'RIFE UHD — 4K / 2K', tag: '4K Support', desc: 'High-resolution interpolation for 4K/2K video' },
  { id: 'rife-HD', name: 'RIFE HD — 1080p Standard', tag: '1080p', desc: 'Balanced performance for standard 1080p video' },
  { id: 'rife-v4.26', name: 'RIFE v4.26 — Ultra Fast', tag: 'Max Speed', desc: 'Lightweight model for maximum rendering speed' }
];

export const OUTPUT_PRESETS: Array<{
  id: OutputPreset;
  short: string;
  label: string;
  badge: string;
  spec: string;
}> = [
  {
    id: 'optimized',
    short: 'Optimized',
    label: 'Optimized Size (Recommended)',
    badge: 'NVENC CQ 21',
    spec: 'Keeps full resolution & FPS · Visually lossless NVENC CQ 21 · Universal MP4'
  },
  {
    id: 'instagram',
    short: 'IG / TikTok',
    label: 'Instagram / TikTok Reels',
    badge: '1080p · 60fps',
    spec: '1080×1920 cap · ≤60 FPS · H.264 8-bit SDR BT.709 · ~12 Mbps · App-safe'
  },
  {
    id: 'youtube',
    short: 'YouTube 4K',
    label: 'YouTube / Shorts 4K',
    badge: '4K · 60fps',
    spec: '4K max · ≤60 FPS · ~35 Mbps · Preserves 10-bit HDR10 · AAC 256k'
  },
  {
    id: 'compact',
    short: 'Compact',
    label: 'Compact Share (WhatsApp / Discord)',
    badge: '1080p · ~6M',
    spec: '1080p cap · ≤60 FPS · H.264 8-bit SDR · ~6 Mbps · Instant messaging'
  },
  {
    id: 'master',
    short: 'Master Raw',
    label: 'Master Raw (Stream Copy)',
    badge: 'Raw AI',
    spec: 'Direct stream copy from AI engine · Fastest finalize · Largest file size'
  }
];

const MODE_OPTIONS_ROW1 = [
  { value: 'rtx_vsr', label: 'RTX VSR', sub: '2K / 4K Upscale' },
  { value: 'interpolate', label: 'Frame Gen', sub: 'DLSS-FG / RIFE' },
  { value: 'combined', label: 'Dual AI', sub: 'FPS → VSR' }
] as const;

const MODE_OPTIONS_ROW2 = [
  { value: 'dlss5_nr', label: 'DLSS 5 NR', sub: 'Neural Detail' },
  { value: 'dlss5_combined', label: 'Dual · DLSS 5', sub: 'FPS → Neural NR' }
] as const;

const sectionCardStyle: React.CSSProperties = {
  padding: '10px 11px',
  borderRadius: '8px',
  background: 'var(--surface-2)',
  border: '1px solid var(--border)',
  display: 'flex',
  flexDirection: 'column',
  gap: '9px'
};

const fieldLabelStyle: React.CSSProperties = {
  fontSize: '0.67rem',
  fontWeight: 700,
  color: 'var(--text-muted)',
  marginBottom: '5px',
  display: 'block',
  textTransform: 'uppercase',
  letterSpacing: '0.45px'
};

const segBtnStyle = (active: boolean, disabled: boolean): React.CSSProperties => ({
  padding: '6px 5px',
  borderRadius: '6px',
  border: active ? '1px solid var(--primary-border)' : '1px solid var(--border)',
  background: active ? 'var(--primary-soft)' : 'var(--surface-input)',
  color: active ? 'var(--text)' : 'var(--text-muted)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  textAlign: 'center',
  transition: 'border-color 0.14s ease, background-color 0.14s ease, color 0.14s ease'
});

export const VideoControls: React.FC<VideoControlsProps> = ({
  options,
  setOptions,
  onStartProcess,
  onResetProcessing,
  isProcessing,
  disabled,
  videoEngines,
  onRefreshEngines
}) => {
  const [showDlss5Advanced, setShowDlss5Advanced] = useState(false);
  const selectedModelInfo = RIFE_MODELS.find(m => m.id === options.rifeModel) || RIFE_MODELS[0];
  const isDlss5Mode = options.mode === 'dlss5_nr' || options.mode === 'dlss5_combined';
  const showFpsStage = options.mode === 'interpolate' || options.mode === 'combined' || options.mode === 'dlss5_combined';
  const showRtxVsr = options.mode === 'rtx_vsr' || options.mode === 'combined';

  const activeFpsEngine = options.fpsEngine ?? 'dlssg';
  const activeVsrEngine = options.vsrEngine ?? 'ngx_vsr';
  const activeVsrQuality = options.vsrQuality ?? 4;
  const activeVsrHdr = options.vsrHdr ?? false;
  const activePreset: OutputPreset = options.outputPreset ?? 'optimized';
  const activePresetInfo = OUTPUT_PRESETS.find(p => p.id === activePreset) || OUTPUT_PRESETS[0];
  const hdrWillToneMap = showRtxVsr && activeVsrEngine === 'ngx_vsr' && activeVsrHdr && (activePreset === 'instagram' || activePreset === 'compact');

  const handleSwitchFpsEngine = (eng: 'dlssg' | 'rife') => {
    setOptions(prev => {
      const nextFps = eng === 'rife' && ![60, 120].includes(prev.targetFps) ? 120 : prev.targetFps;
      return { ...prev, fpsEngine: eng, targetFps: nextFps };
    });
  };

  const handleSwitchVsrEngine = (eng: 'ngx_vsr' | 'maxine') => {
    setOptions(prev => {
      const nextScale = eng === 'maxine' && ![1.5, 2, 4].includes(prev.rtxScale) ? 2 : prev.rtxScale;
      return { ...prev, vsrEngine: eng, rtxScale: nextScale };
    });
  };

  return (
    <div className="workstation-panel" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
      {/* Panel Header */}
      <div
        style={{
          padding: '8px 12px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Sliders size={13} color="var(--primary)" />
          <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text)' }}>
            AI Pipeline
          </span>
        </div>
        <span className="badge badge-indigo">
          <Cpu size={10} /> {isDlss5Mode ? 'NGX F18' : activeVsrEngine === 'ngx_vsr' ? 'NGX + NVENC' : 'Maxine + NVENC'}
        </span>
      </div>

      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '9px' }}>
        {/* Optional RTX NGX Pack Status / 1-Click Installer */}
        <NgxEnginePackCard videoEngines={videoEngines} onInstalled={onRefreshEngines} />

        {/* Processing Mode Selector */}
        <div>
          <label style={fieldLabelStyle}>Processing Mode</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px', marginBottom: '4px' }}>
            {MODE_OPTIONS_ROW1.map(mode => {
              const isSelected = options.mode === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => setOptions(prev => ({ ...prev, mode: mode.value }))}
                  disabled={isProcessing}
                  style={segBtnStyle(isSelected, isProcessing)}
                >
                  <div style={{ fontSize: '0.73rem', fontWeight: 800, color: isSelected ? 'var(--primary)' : 'var(--text)' }}>
                    {mode.label}
                  </div>
                  <div style={{ fontSize: '0.60rem', color: 'var(--text-muted)', marginTop: '1px' }}>{mode.sub}</div>
                </button>
              );
            })}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
            {MODE_OPTIONS_ROW2.map(mode => {
              const isSelected = options.mode === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => setOptions(prev => ({ ...prev, mode: mode.value }))}
                  disabled={isProcessing}
                  style={segBtnStyle(isSelected, isProcessing)}
                >
                  <div style={{ fontSize: '0.73rem', fontWeight: 800, color: isSelected ? 'var(--primary)' : 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <Wand2 size={11} color={isSelected ? 'var(--primary)' : 'var(--text-muted)'} />
                    {mode.label}
                  </div>
                  <div style={{ fontSize: '0.60rem', color: 'var(--text-muted)', marginTop: '1px' }}>{mode.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* STAGE 1: Frame Interpolation */}
        {showFpsStage && (
          <div style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Sparkles size={12} color="var(--primary)" />
                {(options.mode === 'combined' || options.mode === 'dlss5_combined') ? 'Pass 1 · Frame Synthesis' : 'Frame Synthesis'}
              </span>
              <span className="mono" style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                {activeFpsEngine === 'dlssg' ? 'NVOF · 0MB Cache' : 'Vulkan Flow'}
              </span>
            </div>

            <div>
              <label style={fieldLabelStyle}>Backend</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleSwitchFpsEngine('dlssg')}
                  style={segBtnStyle(activeFpsEngine === 'dlssg', isProcessing)}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: activeFpsEngine === 'dlssg' ? 'var(--primary)' : 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <Zap size={11} /> DLSS-FG
                  </div>
                  <div style={{ fontSize: '0.59rem', color: 'var(--text-muted)' }}>NVIDIA NVOF</div>
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleSwitchFpsEngine('rife')}
                  style={segBtnStyle(activeFpsEngine === 'rife', isProcessing)}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: activeFpsEngine === 'rife' ? 'var(--primary)' : 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <Film size={11} /> RIFE Neural
                  </div>
                  <div style={{ fontSize: '0.59rem', color: 'var(--text-muted)' }}>5 Models · Anime / 4K</div>
                </button>
              </div>
            </div>

            {activeFpsEngine === 'rife' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ ...fieldLabelStyle, marginBottom: 0 }}>RIFE Model</label>
                  <span className="mono" style={{ fontSize: '0.64rem', color: 'var(--primary)', fontWeight: 700 }}>{selectedModelInfo.tag}</span>
                </div>
                <select
                  value={options.rifeModel}
                  onChange={(e) => setOptions(prev => ({ ...prev, rifeModel: e.target.value }))}
                  disabled={isProcessing}
                  style={{
                    width: '100%',
                    padding: '6px 9px',
                    borderRadius: 'var(--radius-control)',
                    background: 'var(--surface-input)',
                    color: 'var(--text)',
                    border: '1px solid var(--border)',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  {RIFE_MODELS.map(m => (
                    <option key={m.id} value={m.id} style={{ background: 'var(--surface)', color: 'var(--text)' }}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label style={fieldLabelStyle}>Target Framerate</label>
              {activeFpsEngine === 'dlssg' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px' }}>
                  {[60, 90, 120, 144, 240].map(fps => {
                    const isSel = options.targetFps === fps;
                    return (
                      <button
                        key={fps}
                        type="button"
                        onClick={() => setOptions(prev => ({ ...prev, targetFps: fps }))}
                        disabled={isProcessing}
                        className="mono"
                        style={{
                          ...segBtnStyle(isSel, isProcessing),
                          padding: '6px 2px',
                          fontWeight: 800,
                          fontSize: '0.73rem',
                          color: isSel ? 'var(--primary)' : 'var(--text-secondary)'
                        }}
                      >
                        {fps}
                        <span style={{ display: 'block', fontSize: '0.55rem', fontWeight: 600, opacity: 0.78 }}>FPS</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  {[60, 120].map(fps => {
                    const isSel = options.targetFps === fps;
                    return (
                      <button
                        key={fps}
                        type="button"
                        onClick={() => setOptions(prev => ({ ...prev, targetFps: fps }))}
                        disabled={isProcessing}
                        style={{
                          ...segBtnStyle(isSel, isProcessing),
                          padding: '8px 10px',
                          textAlign: 'left'
                        }}
                      >
                        <div className="mono" style={{ fontSize: '0.82rem', fontWeight: 800, color: isSel ? 'var(--primary)' : 'var(--text)' }}>
                          {fps} FPS
                        </div>
                        <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                          {fps === 60 ? 'Smooth (2×)' : 'Hyper-Fluid (4×)'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STAGE 2A: RTX VSR Settings */}
        {showRtxVsr && (
          <div style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Zap size={12} color="var(--primary)" />
                {options.mode === 'combined' ? 'Pass 2 · RTX Super-Res' : 'RTX Super-Resolution'}
              </span>
              <span className="mono" style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                {activeVsrEngine === 'ngx_vsr' ? 'NGX v1.1' : 'Maxine Tensor'}
              </span>
            </div>

            <div>
              <label style={fieldLabelStyle}>Upscaler Backend</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleSwitchVsrEngine('ngx_vsr')}
                  style={segBtnStyle(activeVsrEngine === 'ngx_vsr', isProcessing)}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: activeVsrEngine === 'ngx_vsr' ? 'var(--primary)' : 'var(--text)' }}>
                    NGX VSR v1.1
                  </div>
                  <div style={{ fontSize: '0.59rem', color: 'var(--text-muted)' }}>1×–4× + TrueHDR</div>
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleSwitchVsrEngine('maxine')}
                  style={segBtnStyle(activeVsrEngine === 'maxine', isProcessing)}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: activeVsrEngine === 'maxine' ? 'var(--primary)' : 'var(--text)' }}>
                    Maxine VSR
                  </div>
                  <div style={{ fontSize: '0.59rem', color: 'var(--text-muted)' }}>Bundled Offline</div>
                </button>
              </div>
            </div>

            <div>
              <label style={fieldLabelStyle}>Scale Multiplier</label>
              {activeVsrEngine === 'ngx_vsr' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px' }}>
                  {([
                    { sc: 1, label: '1×', sub: 'Clean' },
                    { sc: 1.5, label: '1.5×', sub: 'HD' },
                    { sc: 2, label: '2×', sub: '2K' },
                    { sc: 3, label: '3×', sub: 'QHD+' },
                    { sc: 4, label: '4×', sub: '4K' }
                  ] as const).map(item => {
                    const isSel = options.rtxScale === item.sc;
                    return (
                      <button
                        key={item.sc}
                        type="button"
                        onClick={() => setOptions(prev => ({ ...prev, rtxScale: item.sc }))}
                        disabled={isProcessing}
                        className="mono"
                        style={{
                          ...segBtnStyle(isSel, isProcessing),
                          padding: '6px 2px',
                          fontWeight: 800,
                          fontSize: '0.72rem',
                          color: isSel ? 'var(--primary)' : 'var(--text-secondary)'
                        }}
                      >
                        <div>{item.label}</div>
                        <div style={{ fontSize: '0.55rem', fontWeight: 600, opacity: 0.78 }}>{item.sub}</div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
                  {([1.5, 2, 4] as const).map(sc => {
                    const isSel = options.rtxScale === sc;
                    return (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => setOptions(prev => ({ ...prev, rtxScale: sc }))}
                        disabled={isProcessing}
                        className="mono"
                        style={{
                          ...segBtnStyle(isSel, isProcessing),
                          padding: '7px 0',
                          fontWeight: 800,
                          fontSize: '0.72rem',
                          color: isSel ? 'var(--primary)' : 'var(--text-secondary)'
                        }}
                      >
                        {sc === 1.5 ? '1.5× HD' : sc === 2 ? '2× 2K' : '4× 4K'}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {activeVsrEngine === 'ngx_vsr' ? (
              <>
                <div>
                  <label style={fieldLabelStyle}>NGX Quality</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                    {([
                      { q: 1, label: 'Low' },
                      { q: 2, label: 'Med' },
                      { q: 3, label: 'High' },
                      { q: 4, label: 'Ultra' }
                    ] as const).map(item => {
                      const isSel = activeVsrQuality === item.q;
                      return (
                        <button
                          key={item.q}
                          type="button"
                          onClick={() => setOptions(prev => ({ ...prev, vsrQuality: item.q }))}
                          disabled={isProcessing}
                          className="mono"
                          style={{
                            ...segBtnStyle(isSel, isProcessing),
                            padding: '5px 0',
                            fontWeight: 800,
                            fontSize: '0.68rem',
                            color: isSel ? 'var(--primary)' : 'var(--text-secondary)'
                          }}
                        >
                          {item.q} · {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  onClick={() => !isProcessing && setOptions(prev => ({ ...prev, vsrHdr: !activeVsrHdr }))}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '7px',
                    backgroundColor: activeVsrHdr ? 'var(--primary-soft)' : 'var(--surface-input)',
                    border: activeVsrHdr ? '1px solid var(--primary-border)' : '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    gap: '8px'
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: activeVsrHdr ? 'var(--primary)' : 'var(--text)', display: 'block' }}>
                      RTX Video TrueHDR (10-bit HDR10)
                    </span>
                    <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', display: 'block' }}>
                      AI SDR → HDR10 tone mapping via HEVC
                    </span>
                  </div>
                  <div
                    style={{
                      width: '32px',
                      height: '18px',
                      borderRadius: '9px',
                      backgroundColor: activeVsrHdr ? 'var(--primary)' : 'var(--surface-3)',
                      border: `1px solid ${activeVsrHdr ? 'var(--primary)' : 'var(--border-strong)'}`,
                      position: 'relative',
                      transition: 'background-color 0.16s ease',
                      flexShrink: 0
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: '2px',
                        left: activeVsrHdr ? '14px' : '2px',
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        backgroundColor: '#ffffff',
                        transition: 'left 0.16s ease'
                      }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                  <span style={{ fontSize: '0.69rem', fontWeight: 700, color: 'var(--text-muted)' }}>AI Sharpening</span>
                  <span className="mono" style={{ fontSize: '0.69rem', fontWeight: 800, color: 'var(--primary)' }}>
                    {Math.round(options.rtxStrength * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={options.rtxStrength}
                  onChange={(e) => setOptions(prev => ({ ...prev, rtxStrength: parseFloat(e.target.value) }))}
                  disabled={isProcessing}
                  style={{ width: '100%' }}
                />
              </div>
            )}
          </div>
        )}

        {/* STAGE 2B: DLSS 5 Neural Rendering Settings */}
        {isDlss5Mode && (
          <div style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Wand2 size={12} color="var(--primary)" />
                {options.mode === 'dlss5_combined' ? 'Pass 2 · DLSS 5 Neural NR' : 'DLSS 5 Neural Rendering'}
              </span>
              <span className="mono" style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                NGX F18
              </span>
            </div>

            <div>
              <label style={fieldLabelStyle}>Quick Presets</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
                {[
                  {
                    id: 'natural',
                    label: 'Natural',
                    desc: 'Everyday',
                    settings: { dlss5Style: 'natural' as const, dlss5Intensity: 0.60, dlss5SkinStrength: 0.50, dlss5LocalTone: 0.50, dlss5LocalStructure: 0.55, dlss5Passes: 1 as const, dlss5AutoMask: true }
                  },
                  {
                    id: 'portrait',
                    label: 'Portrait',
                    desc: 'Faces & Skin',
                    settings: { dlss5Style: 'natural' as const, dlss5Intensity: 0.55, dlss5SkinStrength: 0.70, dlss5LocalTone: 0.45, dlss5LocalStructure: 0.50, dlss5Passes: 2 as const, dlss5AutoMask: true }
                  },
                  {
                    id: 'cinema',
                    label: 'Cinema',
                    desc: 'Film Drama',
                    settings: { dlss5Style: 'cinematic' as const, dlss5Intensity: 0.70, dlss5SkinStrength: 0.45, dlss5LocalTone: 0.60, dlss5LocalStructure: 0.65, dlss5Passes: 1 as const, dlss5AutoMask: true }
                  }
                ].map(preset => {
                  const isActive = (options.dlss5Style ?? 'natural') === preset.settings.dlss5Style &&
                    (options.dlss5Intensity ?? 0.60) === preset.settings.dlss5Intensity &&
                    (options.dlss5Passes ?? 1) === preset.settings.dlss5Passes;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isProcessing}
                      onClick={() => setOptions(prev => ({ ...prev, ...preset.settings }))}
                      style={segBtnStyle(isActive, isProcessing)}
                      title={`${preset.desc} preset`}
                    >
                      <div style={{ fontSize: '0.70rem', fontWeight: 800, color: isActive ? 'var(--primary)' : 'var(--text)' }}>{preset.label}</div>
                      <div style={{ fontSize: '0.59rem', color: 'var(--text-muted)', marginTop: '1px' }}>{preset.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label style={fieldLabelStyle}>NR Style</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                {(['natural', 'cinematic'] as const).map(st => {
                  const isSel = (options.dlss5Style ?? 'natural') === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOptions(prev => ({ ...prev, dlss5Style: st }))}
                      disabled={isProcessing}
                      style={{
                        ...segBtnStyle(isSel, isProcessing),
                        fontWeight: 800,
                        fontSize: '0.73rem',
                        textTransform: 'capitalize',
                        color: isSel ? 'var(--primary)' : 'var(--text-secondary)'
                      }}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span style={{ fontSize: '0.69rem', fontWeight: 700, color: 'var(--text-muted)' }}>NR Intensity</span>
                <span className="mono" style={{ fontSize: '0.69rem', fontWeight: 800, color: 'var(--primary)' }}>{Math.round((options.dlss5Intensity ?? 0.6) * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={options.dlss5Intensity ?? 0.6}
                onChange={(e) => setOptions(prev => ({ ...prev, dlss5Intensity: parseFloat(e.target.value) }))}
                disabled={isProcessing}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span style={{ fontSize: '0.69rem', fontWeight: 700, color: 'var(--text-muted)' }}>Skin Structure</span>
                <span className="mono" style={{ fontSize: '0.69rem', fontWeight: 800, color: 'var(--primary)' }}>{Math.round((options.dlss5SkinStrength ?? 0.5) * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={options.dlss5SkinStrength ?? 0.5}
                onChange={(e) => setOptions(prev => ({ ...prev, dlss5SkinStrength: parseFloat(e.target.value) }))}
                disabled={isProcessing}
                style={{ width: '100%' }}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowDlss5Advanced(!showDlss5Advanced)}
              className="btn-secondary"
              style={{ width: '100%', justifyContent: 'space-between', fontSize: '0.70rem', padding: '5px 8px' }}
            >
              <span>Advanced (Passes · Tone · Auto Mask)</span>
              <ChevronDown
                size={13}
                style={{
                  transform: showDlss5Advanced ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.16s ease'
                }}
              />
            </button>

            {showDlss5Advanced && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span style={{ fontSize: '0.69rem', fontWeight: 700, color: 'var(--text-muted)' }}>Local Tone</span>
                    <span className="mono" style={{ fontSize: '0.69rem', fontWeight: 800, color: 'var(--primary)' }}>{Math.round((options.dlss5LocalTone ?? 0.5) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={options.dlss5LocalTone ?? 0.5}
                    onChange={(e) => setOptions(prev => ({ ...prev, dlss5LocalTone: parseFloat(e.target.value) }))}
                    disabled={isProcessing}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span style={{ fontSize: '0.69rem', fontWeight: 700, color: 'var(--text-muted)' }}>Local Structure</span>
                    <span className="mono" style={{ fontSize: '0.69rem', fontWeight: 800, color: 'var(--primary)' }}>{Math.round((options.dlss5LocalStructure ?? 0.5) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={options.dlss5LocalStructure ?? 0.5}
                    onChange={(e) => setOptions(prev => ({ ...prev, dlss5LocalStructure: parseFloat(e.target.value) }))}
                    disabled={isProcessing}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={fieldLabelStyle}>Neural Passes</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                    {([1, 2, 3, 4] as const).map(p => {
                      const isSel = (options.dlss5Passes ?? 1) === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setOptions(prev => ({ ...prev, dlss5Passes: p }))}
                          disabled={isProcessing}
                          className="mono"
                          style={{
                            ...segBtnStyle(isSel, isProcessing),
                            padding: '5px 0',
                            fontWeight: 800,
                            fontSize: '0.73rem',
                            color: isSel ? 'var(--primary)' : 'var(--text-secondary)'
                          }}
                        >
                          {p}×
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  onClick={() => !isProcessing && setOptions(prev => ({ ...prev, dlss5AutoMask: !(options.dlss5AutoMask ?? true) }))}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '7px',
                    backgroundColor: (options.dlss5AutoMask ?? true) ? 'var(--primary-soft)' : 'var(--surface-input)',
                    border: (options.dlss5AutoMask ?? true) ? '1px solid var(--primary-border)' : '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: isProcessing ? 'not-allowed' : 'pointer'
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: (options.dlss5AutoMask ?? true) ? 'var(--primary)' : 'var(--text)', display: 'block' }}>Auto Mask</span>
                    <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', display: 'block' }}>Selective subject region NR</span>
                  </div>
                  <div
                    style={{
                      width: '32px',
                      height: '18px',
                      borderRadius: '9px',
                      backgroundColor: (options.dlss5AutoMask ?? true) ? 'var(--primary)' : 'var(--surface-3)',
                      border: `1px solid ${(options.dlss5AutoMask ?? true) ? 'var(--primary)' : 'var(--border-strong)'}`,
                      position: 'relative',
                      flexShrink: 0
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: '2px',
                        left: (options.dlss5AutoMask ?? true) ? '14px' : '2px',
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        backgroundColor: '#ffffff',
                        transition: 'left 0.16s ease'
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {videoEngines && !videoEngines.dlss5NrAvailable && (
              <div className="badge-warning" style={{ padding: '7px 9px', borderRadius: '7px', display: 'flex', gap: '6px', alignItems: 'flex-start', fontSize: '0.66rem', lineHeight: 1.4 }}>
                <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: '1px' }} />
                <span>Install the optional RTX NGX Pack above to enable DLSS 5 Neural Rendering.</span>
              </div>
            )}
          </div>
        )}

        {/* Output Delivery Preset */}
        <div style={sectionCardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '5px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              <Package size={12} color="var(--primary)" /> Output Preset
            </span>
            <span className="mono" style={{ fontSize: '0.63rem', fontWeight: 700, color: 'var(--primary)' }}>
              {activePresetInfo.badge}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
            {OUTPUT_PRESETS.slice(0, 3).map(preset => {
              const isSel = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setOptions(prev => ({ ...prev, outputPreset: preset.id }))}
                  style={{
                    ...segBtnStyle(isSel, isProcessing),
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: isSel ? 'var(--primary)' : 'var(--text-secondary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                  title={preset.spec}
                >
                  {preset.short}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
            {OUTPUT_PRESETS.slice(3).map(preset => {
              const isSel = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setOptions(prev => ({ ...prev, outputPreset: preset.id }))}
                  style={{
                    ...segBtnStyle(isSel, isProcessing),
                    padding: '5px 4px',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: isSel ? 'var(--primary)' : 'var(--text-secondary)'
                  }}
                  title={preset.spec}
                >
                  {preset.short}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
            {activePresetInfo.spec}
          </div>

          {hdrWillToneMap && (
            <div className="badge-warning" style={{ fontSize: '0.62rem', borderRadius: '6px', padding: '5px 7px', lineHeight: 1.35 }}>
              TrueHDR 10-bit will be converted to 8-bit SDR BT.709 for Instagram/TikTok compatibility.
            </div>
          )}
        </div>

        {/* Sticky Primary Action Bar */}
        <div
          style={{
            position: 'sticky',
            bottom: 0,
            margin: '4px -12px -10px -12px',
            padding: '10px 12px 12px 12px',
            backgroundColor: 'var(--surface)',
            borderTop: '1px solid var(--border)',
            borderBottomLeftRadius: 'var(--radius-panel)',
            borderBottomRightRadius: 'var(--radius-panel)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            zIndex: 10
          }}
        >
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="glow-btn"
              onClick={onStartProcess}
              disabled={disabled || isProcessing}
              style={{
                flex: 1,
                padding: '10px 14px',
                fontSize: '0.82rem',
                fontWeight: 800,
                letterSpacing: '-0.1px'
              }}
            >
              {isProcessing ? (
                <>
                  <Loader2 size={15} className="spinner" />
                  <span>Processing on GPU...</span>
                </>
              ) : (
                <>
                  {isDlss5Mode ? <Wand2 size={14} /> : <Play size={14} fill="currentColor" />}
                  <span>
                    {options.mode === 'rtx_vsr'
                      ? `Upscale ${options.rtxScale}× · ${activeVsrEngine === 'ngx_vsr' ? 'NGX VSR' : 'Maxine'}${activeVsrEngine === 'ngx_vsr' && activeVsrHdr ? ' + HDR' : ''}`
                      : options.mode === 'combined'
                        ? `Dual AI · ${options.targetFps} FPS → ${options.rtxScale}× VSR`
                        : options.mode === 'dlss5_nr'
                          ? 'Run DLSS 5 Neural Render'
                          : options.mode === 'dlss5_combined'
                            ? `Dual AI · ${options.targetFps} FPS → DLSS 5`
                            : `Lift to ${options.targetFps} FPS · ${activeFpsEngine === 'dlssg' ? 'DLSS-FG' : 'RIFE'}`}
                  </span>
                </>
              )}
            </button>
            {isProcessing && (
              <button
                type="button"
                onClick={onResetProcessing}
                className="badge-danger"
                style={{
                  padding: '0 12px',
                  borderRadius: 'var(--radius-control)',
                  fontWeight: 800,
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  flexShrink: 0
                }}
                title="Stop and cancel video render"
              >
                <RotateCcw size={13} /> Stop
              </button>
            )}
          </div>

          <div className="mono" style={{ textAlign: 'center', fontSize: '0.64rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            {disabled
              ? 'Drop a video or GIF above to start'
              : !isProcessing
                ? isDlss5Mode
                  ? `DLSS 5 NGX F18 · ${options.dlss5Passes ?? 1} Pass${(options.dlss5Passes ?? 1) > 1 ? 'es' : ''}${options.mode === 'dlss5_combined' ? ` · ${activeFpsEngine === 'dlssg' ? 'DLSS-FG' : 'RIFE'} ${options.targetFps} FPS first` : ''}`
                  : options.mode === 'combined'
                    ? `${activeFpsEngine === 'dlssg' ? 'DLSS-FG' : options.rifeModel} (${options.targetFps} FPS) → ${activeVsrEngine === 'ngx_vsr' ? 'NGX VSR' : 'Maxine'} ${options.rtxScale}×`
                    : options.mode === 'rtx_vsr'
                      ? `${activeVsrEngine === 'ngx_vsr' ? `NGX VSR v1.1 (Q${activeVsrQuality})` : 'Maxine Tensor VSR'} · Local GPU`
                      : `${activeFpsEngine === 'dlssg' ? 'DLSS-FG v310.9 (0MB Cache)' : `${options.rifeModel} Optical Flow`} · Zero Audio Drift`
                : 'Synthesizing frames locally on GPU...'}
          </div>
        </div>
      </div>
    </div>
  );
};
