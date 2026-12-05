import React, { useState } from 'react';
import { Film, Loader2, Cpu, Zap, RotateCcw, Play, Wand2, Sparkles, Package } from 'lucide-react';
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
  accent: string;
}> = [
  {
    id: 'optimized',
    short: '📦 Optimized',
    label: 'Optimized Size (Recommended)',
    badge: '~85% Smaller',
    spec: 'Keeps full resolution & FPS · Visually lossless NVENC CQ 21 · Universal MP4',
    accent: 'var(--primary)'
  },
  {
    id: 'instagram',
    short: '📱 IG / TikTok',
    label: 'Instagram / TikTok Reels',
    badge: '1080p · 60fps',
    spec: '1080×1920 cap · ≤60 FPS · H.264 8-bit SDR BT.709 · ~12 Mbps · Zero upload errors',
    accent: '#ec4899'
  },
  {
    id: 'youtube',
    short: '▶️ YouTube 4K',
    label: 'YouTube / Shorts 4K',
    badge: '4K · 60fps',
    spec: '4K max · ≤60 FPS · ~35 Mbps · Preserves 10-bit HDR10 · AAC 256k',
    accent: '#ef4444'
  },
  {
    id: 'compact',
    short: '💬 Compact',
    label: 'Compact Share (WhatsApp / Discord)',
    badge: 'Tiny File',
    spec: '1080p cap · ≤60 FPS · H.264 8-bit SDR · ~6 Mbps · Instant messaging friendly',
    accent: 'var(--success)'
  },
  {
    id: 'master',
    short: '🎯 Master Raw',
    label: 'Master Raw (No Re-encode)',
    badge: 'Max Size',
    spec: 'Direct stream copy from AI engine · Fastest finalize · Largest file size (200–400+ MB)',
    accent: 'var(--warning)'
  }
];

const MODE_OPTIONS_ROW1 = [
  { value: 'rtx_vsr', label: 'RTX VSR', sub: '2K/4K Upscale' },
  { value: 'interpolate', label: 'FRAME GEN', sub: 'DLSS-FG / RIFE' },
  { value: 'combined', label: 'DUAL AI', sub: 'FPS → VSR' }
] as const;

const MODE_OPTIONS_ROW2 = [
  { value: 'dlss5_nr', label: 'DLSS 5', sub: 'Neural NR' },
  { value: 'dlss5_combined', label: 'FPS → DL5', sub: 'FPS → NR' }
] as const;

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

      {/* Header */}
      <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Film size={15} color="var(--primary)" />
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text)' }}>
            Video AI Engine
          </span>
        </div>
        <span className="badge badge-cyan" style={{ fontSize: '0.66rem' }}>
          <Cpu size={10} /> {isDlss5Mode ? 'NGX Feature 18' : activeVsrEngine === 'ngx_vsr' ? 'NVIDIA NGX + NVENC' : 'Maxine + NVENC'}
        </span>
      </div>

      <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>

        {/* Optional RTX NGX Pack Status / 1-Click Installer */}
        <NgxEnginePackCard videoEngines={videoEngines} onInstalled={onRefreshEngines} />

        {/* Mode Selector */}
        <div>
          <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '5px', display: 'block', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            Processing Mode
          </label>
          {/* Row 1: VSR / Frame Gen / Dual AI */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '5px', backgroundColor: 'var(--surface-input)', padding: '4px', borderRadius: '10px', border: '1px solid var(--border)', marginBottom: '5px' }}>
            {MODE_OPTIONS_ROW1.map(mode => {
              const isSelected = options.mode === mode.value;
              return (
                <button key={mode.value} type="button"
                  onClick={() => setOptions(prev => ({ ...prev, mode: mode.value }))}
                  disabled={isProcessing}
                  style={{ padding: '7px 4px', borderRadius: '7px', border: isSelected ? '1px solid var(--primary)' : '1px solid transparent', background: isSelected ? 'rgba(124,92,255,0.16)' : 'transparent', color: isSelected ? 'var(--text)' : 'var(--text-muted)', cursor: isProcessing ? 'not-allowed' : 'pointer', textAlign: 'center', transition: 'all 0.15s ease', boxShadow: isSelected ? '0 0 10px var(--primary-glow)' : 'none' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 800, marginBottom: '1px' }}>{mode.label}</div>
                  <div style={{ fontSize: '0.63rem', color: isSelected ? 'var(--text-muted)' : 'var(--text-dim)' }}>{mode.sub}</div>
                </button>
              );
            })}
          </div>
          {/* Row 2: DLSS 5 modes */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px', backgroundColor: 'rgba(118,185,0,0.04)', padding: '4px', borderRadius: '10px', border: '1px solid rgba(118,185,0,0.18)' }}>
            {MODE_OPTIONS_ROW2.map(mode => {
              const isSelected = options.mode === mode.value;
              return (
                <button key={mode.value} type="button"
                  onClick={() => setOptions(prev => ({ ...prev, mode: mode.value }))}
                  disabled={isProcessing}
                  style={{ padding: '7px 4px', borderRadius: '7px', border: isSelected ? '1px solid #76b900' : '1px solid transparent', background: isSelected ? 'rgba(118,185,0,0.14)' : 'transparent', color: isSelected ? '#76b900' : 'var(--text-muted)', cursor: isProcessing ? 'not-allowed' : 'pointer', textAlign: 'center', transition: 'all 0.15s ease', boxShadow: isSelected ? '0 0 10px rgba(118,185,0,0.3)' : 'none' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 800, marginBottom: '1px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <Wand2 size={11} color={isSelected ? '#76b900' : 'var(--text-dim)'} />{mode.label}
                  </div>
                  <div style={{ fontSize: '0.63rem', color: isSelected ? 'rgba(118,185,0,0.8)' : 'var(--text-dim)' }}>{mode.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* STAGE 1: Frame Interpolation (DLSS Frame Gen v310.9 OR RIFE) — Runs FIRST in Dual Modes */}
        {showFpsStage && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '11px', borderRadius: '9px', background: 'rgba(124,92,255,0.05)', border: '1px solid rgba(124,92,255,0.18)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Sparkles size={12} color="var(--primary)" />
                {(options.mode === 'combined' || options.mode === 'dlss5_combined') ? 'Stage 1 · Frame Synthesis' : 'Frame Synthesis Engine'}
              </span>
              <span style={{ fontSize: '0.64rem', color: 'var(--text-dim)', fontWeight: 700 }}>
                {(options.mode === 'combined' || options.mode === 'dlss5_combined') ? 'Runs First' : activeFpsEngine === 'dlssg' ? '0 MB Disk Cache' : 'Vulkan Optical Flow'}
              </span>
            </div>

            {/* FPS Engine Switcher: NVIDIA DLSS Frame Gen vs RIFE */}
            <div>
              <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '5px', display: 'block', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                Frame Generator Backend
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleSwitchFpsEngine('dlssg')}
                  style={{
                    padding: '7px 6px',
                    borderRadius: '7px',
                    border: activeFpsEngine === 'dlssg' ? '1px solid #76b900' : '1px solid var(--border)',
                    background: activeFpsEngine === 'dlssg' ? 'rgba(118,185,0,0.15)' : 'var(--surface-input)',
                    color: activeFpsEngine === 'dlssg' ? '#76b900' : 'var(--text-muted)',
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontSize: '0.73rem', fontWeight: 800 }}>⚡ DLSS Frame Gen</div>
                  <div style={{ fontSize: '0.60rem', color: activeFpsEngine === 'dlssg' ? 'rgba(118,185,0,0.9)' : 'var(--text-dim)' }}>NVIDIA NVOF · Zero Disk</div>
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleSwitchFpsEngine('rife')}
                  style={{
                    padding: '7px 6px',
                    borderRadius: '7px',
                    border: activeFpsEngine === 'rife' ? '1px solid var(--primary)' : '1px solid var(--border)',
                    background: activeFpsEngine === 'rife' ? 'rgba(124,92,255,0.16)' : 'var(--surface-input)',
                    color: activeFpsEngine === 'rife' ? 'var(--text)' : 'var(--text-muted)',
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontSize: '0.73rem', fontWeight: 800 }}>🎞️ RIFE Neural</div>
                  <div style={{ fontSize: '0.60rem', color: activeFpsEngine === 'rife' ? 'var(--primary)' : 'var(--text-dim)' }}>5 Models · Anime / 4K</div>
                </button>
              </div>
            </div>

            {/* RIFE Model Dropdown (only when RIFE selected) */}
            {activeFpsEngine === 'rife' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>RIFE Neural Model</label>
                  <span style={{ fontSize: '0.68rem', color: 'var(--primary)', fontWeight: 700 }}>{selectedModelInfo.tag}</span>
                </div>
                <select
                  value={options.rifeModel}
                  onChange={(e) => setOptions(prev => ({ ...prev, rifeModel: e.target.value }))}
                  disabled={isProcessing}
                  style={{ width: '100%', padding: '7px 10px', borderRadius: 'var(--radius-control)', background: 'var(--surface-input)', color: 'var(--text)', border: '1px solid var(--border)', fontSize: '0.76rem', fontWeight: 600, outline: 'none', cursor: 'pointer' }}
                >
                  {RIFE_MODELS.map(m => (
                    <option key={m.id} value={m.id} style={{ background: 'var(--surface)', color: 'var(--text)' }}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Target Framerate */}
            <div>
              <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '5px', display: 'block', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                Target Framerate
              </label>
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
                        style={{
                          padding: '7px 2px',
                          borderRadius: '7px',
                          border: isSel ? '1px solid #76b900' : '1px solid var(--border)',
                          background: isSel ? 'rgba(118,185,0,0.16)' : 'var(--surface-input)',
                          color: isSel ? '#76b900' : 'var(--text-muted)',
                          fontWeight: 800,
                          fontSize: '0.74rem',
                          cursor: isProcessing ? 'not-allowed' : 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {fps}
                        <span style={{ display: 'block', fontSize: '0.56rem', fontWeight: 600, opacity: 0.85 }}>FPS</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px' }}>
                  {[60, 120].map(fps => (
                    <button
                      key={fps}
                      type="button"
                      onClick={() => setOptions(prev => ({ ...prev, targetFps: fps }))}
                      disabled={isProcessing}
                      style={{
                        padding: '9px 11px',
                        borderRadius: '9px',
                        border: options.targetFps === fps ? `1px solid ${fps === 60 ? 'var(--primary)' : 'var(--danger)'}` : '1px solid var(--border)',
                        background: options.targetFps === fps ? (fps === 60 ? 'rgba(124,92,255,0.12)' : 'rgba(251,113,133,0.12)') : 'var(--surface-input)',
                        color: options.targetFps === fps ? 'var(--text)' : 'var(--text-muted)',
                        cursor: isProcessing ? 'not-allowed' : 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ fontSize: '0.84rem', fontWeight: 900, color: options.targetFps === fps ? (fps === 60 ? 'var(--primary)' : 'var(--danger)') : 'var(--text)' }}>
                        {fps} FPS
                      </div>
                      <div style={{ fontSize: '0.64rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                        {fps === 60 ? 'Smooth (2X)' : 'Hyper-Fluid (4X)'}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STAGE 2A: RTX VSR Settings (NGX VSR v1.1 + TrueHDR OR Maxine VSR) */}
        {showRtxVsr && (
          <div style={{ padding: '11px', borderRadius: '9px', background: 'rgba(34,211,238,0.05)', border: '1px solid rgba(34,211,238,0.15)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--cyan)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Zap size={12} color="var(--cyan)" /> {options.mode === 'combined' ? 'Stage 2 · RTX Super Resolution' : 'RTX Super Resolution'}
              </span>
              <span style={{ fontSize: '0.64rem', color: 'var(--text-dim)', fontWeight: 700 }}>
                {options.mode === 'combined' ? 'Runs After FPS' : activeVsrEngine === 'ngx_vsr' ? 'NGX v1.1 CUDA' : 'Maxine Tensor'}
              </span>
            </div>

            {/* VSR Engine Switcher: NGX VSR v1.1 vs Maxine */}
            <div>
              <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '5px', display: 'block', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                Upscaler Engine
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleSwitchVsrEngine('ngx_vsr')}
                  style={{
                    padding: '7px 6px',
                    borderRadius: '7px',
                    border: activeVsrEngine === 'ngx_vsr' ? '1px solid var(--cyan)' : '1px solid var(--border)',
                    background: activeVsrEngine === 'ngx_vsr' ? 'rgba(34,211,238,0.16)' : 'var(--surface-input)',
                    color: activeVsrEngine === 'ngx_vsr' ? 'var(--cyan)' : 'var(--text-muted)',
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontSize: '0.73rem', fontWeight: 800 }}>🚀 NGX VSR v1.1</div>
                  <div style={{ fontSize: '0.60rem', color: activeVsrEngine === 'ngx_vsr' ? 'rgba(34,211,238,0.9)' : 'var(--text-dim)' }}>1X–4X 2K/4K + TrueHDR</div>
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleSwitchVsrEngine('maxine')}
                  style={{
                    padding: '7px 6px',
                    borderRadius: '7px',
                    border: activeVsrEngine === 'maxine' ? '1px solid var(--primary)' : '1px solid var(--border)',
                    background: activeVsrEngine === 'maxine' ? 'rgba(124,92,255,0.16)' : 'var(--surface-input)',
                    color: activeVsrEngine === 'maxine' ? 'var(--text)' : 'var(--text-muted)',
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontSize: '0.73rem', fontWeight: 800 }}>⚡ Maxine VSR</div>
                  <div style={{ fontSize: '0.60rem', color: activeVsrEngine === 'maxine' ? 'var(--primary)' : 'var(--text-dim)' }}>Classic + Sharpen</div>
                </button>
              </div>
            </div>

            {/* Scale Multiplier */}
            <div>
              <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '5px', display: 'block' }}>
                Scale Multiplier
              </label>
              {activeVsrEngine === 'ngx_vsr' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px' }}>
                  {([
                    { sc: 1, label: '1X', sub: 'Clean' },
                    { sc: 1.5, label: '1.5X', sub: 'HD' },
                    { sc: 2, label: '2X', sub: '2K' },
                    { sc: 3, label: '3X', sub: 'QHD+' },
                    { sc: 4, label: '4X', sub: '4K' }
                  ] as const).map(item => (
                    <button
                      key={item.sc}
                      type="button"
                      onClick={() => setOptions(prev => ({ ...prev, rtxScale: item.sc }))}
                      disabled={isProcessing}
                      style={{
                        padding: '6px 2px',
                        borderRadius: '7px',
                        border: options.rtxScale === item.sc ? '1px solid var(--cyan)' : '1px solid var(--border)',
                        background: options.rtxScale === item.sc ? 'rgba(34,211,238,0.16)' : 'var(--surface-input)',
                        color: options.rtxScale === item.sc ? 'var(--cyan)' : 'var(--text-muted)',
                        fontWeight: 800,
                        fontSize: '0.73rem',
                        cursor: isProcessing ? 'not-allowed' : 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div>{item.label}</div>
                      <div style={{ fontSize: '0.56rem', fontWeight: 600, opacity: 0.85 }}>{item.sub}</div>
                    </button>
                  ))}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
                  {([1.5, 2, 4] as const).map(sc => (
                    <button key={sc} type="button" onClick={() => setOptions(prev => ({ ...prev, rtxScale: sc }))} disabled={isProcessing}
                      style={{ padding: '7px 0', borderRadius: '7px', border: options.rtxScale === sc ? '1px solid var(--cyan)' : '1px solid var(--border)', background: options.rtxScale === sc ? 'rgba(34,211,238,0.16)' : 'var(--surface-input)', color: options.rtxScale === sc ? 'var(--cyan)' : 'var(--text-muted)', fontWeight: 800, fontSize: '0.74rem', cursor: isProcessing ? 'not-allowed' : 'pointer', transition: 'all 0.15s ease' }}>
                      {sc === 1.5 ? '1.5X HD' : sc === 2 ? '2X 2K' : '4X 4K'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* NGX VSR Quality Preset + RTX Video TrueHDR Toggle */}
            {activeVsrEngine === 'ngx_vsr' ? (
              <>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '5px', display: 'block' }}>
                    NGX Quality Level
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                    {([
                      { q: 1, label: 'Low' },
                      { q: 2, label: 'Med' },
                      { q: 3, label: 'High' },
                      { q: 4, label: 'Ultra' }
                    ] as const).map(item => (
                      <button
                        key={item.q}
                        type="button"
                        onClick={() => setOptions(prev => ({ ...prev, vsrQuality: item.q }))}
                        disabled={isProcessing}
                        style={{
                          padding: '5px 0',
                          borderRadius: '6px',
                          border: activeVsrQuality === item.q ? '1px solid var(--cyan)' : '1px solid var(--border)',
                          background: activeVsrQuality === item.q ? 'rgba(34,211,238,0.16)' : 'var(--surface-input)',
                          color: activeVsrQuality === item.q ? 'var(--cyan)' : 'var(--text-muted)',
                          fontWeight: 800,
                          fontSize: '0.70rem',
                          cursor: isProcessing ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {item.q} · {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* RTX Video TrueHDR Toggle */}
                <div
                  onClick={() => !isProcessing && setOptions(prev => ({ ...prev, vsrHdr: !activeVsrHdr }))}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '7px',
                    backgroundColor: activeVsrHdr ? 'rgba(251,191,36,0.1)' : 'var(--surface-input)',
                    border: activeVsrHdr ? '1px solid rgba(251,191,36,0.38)' : '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.73rem', fontWeight: 800, color: activeVsrHdr ? 'var(--warning)' : 'var(--text)', display: 'block' }}>
                      RTX Video TrueHDR (10-bit HDR10)
                    </span>
                    <span style={{ fontSize: '0.63rem', color: 'var(--text-dim)', display: 'block' }}>
                      AI SDR → HDR10 tone mapping via nvngx_truehdr (HEVC)
                    </span>
                  </div>
                  <div style={{ width: '32px', height: '18px', borderRadius: '9px', backgroundColor: activeVsrHdr ? 'var(--warning)' : 'var(--surface-2)', border: `1px solid ${activeVsrHdr ? 'var(--warning)' : 'var(--border-strong)'}`, position: 'relative', transition: 'all 0.2s ease', flexShrink: 0 }}>
                    <div style={{ position: 'absolute', top: '2px', left: activeVsrHdr ? '14px' : '2px', width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#fff', transition: 'left 0.2s ease' }} />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>AI Sharpening</span>
                  <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--cyan)', fontFamily: "'JetBrains Mono', monospace" }}>{Math.round(options.rtxStrength * 100)}%</span>
                </div>
                <input type="range" min="0.1" max="1.0" step="0.05" value={options.rtxStrength} onChange={(e) => setOptions(prev => ({ ...prev, rtxStrength: parseFloat(e.target.value) }))} disabled={isProcessing} style={{ width: '100%', accentColor: 'var(--cyan)' }} />
              </div>
            )}
          </div>
        )}

        {/* STAGE 2B: DLSS 5 Neural Rendering Settings (Displayed SECOND in 'dlss5_combined') */}
        {isDlss5Mode && (
          <div style={{ padding: '11px', borderRadius: '9px', background: 'rgba(118,185,0,0.04)', border: '1px solid rgba(118,185,0,0.2)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#76b900', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Wand2 size={12} color="#76b900" /> {options.mode === 'dlss5_combined' ? 'Stage 2 · DLSS 5 Neural Rendering' : 'DLSS 5 Neural Rendering'}
              </span>
              <span style={{ fontSize: '0.66rem', color: 'var(--text-dim)', fontWeight: 700 }}>
                {options.mode === 'dlss5_combined' ? 'Runs After FPS' : 'NGX Feature 18'}
              </span>
            </div>

            {/* Quick 1-Click Presets */}
            <div>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                Quick Presets
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
                {[
                  {
                    id: 'natural',
                    label: '✨ Natural',
                    desc: 'Everyday',
                    settings: { dlss5Style: 'natural' as const, dlss5Intensity: 0.60, dlss5SkinStrength: 0.50, dlss5LocalTone: 0.50, dlss5LocalStructure: 0.55, dlss5Passes: 1 as const, dlss5AutoMask: true }
                  },
                  {
                    id: 'portrait',
                    label: '👤 Portrait',
                    desc: 'Faces & People',
                    settings: { dlss5Style: 'natural' as const, dlss5Intensity: 0.55, dlss5SkinStrength: 0.70, dlss5LocalTone: 0.45, dlss5LocalStructure: 0.50, dlss5Passes: 2 as const, dlss5AutoMask: true }
                  },
                  {
                    id: 'cinema',
                    label: '🎬 Cinema',
                    desc: 'Movies & Drama',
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
                      style={{
                        padding: '6px 3px',
                        borderRadius: '7px',
                        border: isActive ? '1px solid #76b900' : '1px solid var(--border)',
                        backgroundColor: isActive ? 'rgba(118,185,0,0.18)' : 'var(--surface-input)',
                        color: isActive ? '#76b900' : 'var(--text)',
                        cursor: isProcessing ? 'not-allowed' : 'pointer',
                        textAlign: 'center',
                        transition: 'all 0.15s ease',
                        boxShadow: isActive ? '0 0 8px rgba(118,185,0,0.3)' : 'none'
                      }}
                      title={`${preset.desc} preset`}
                    >
                      <div style={{ fontSize: '0.70rem', fontWeight: 800 }}>{preset.label}</div>
                      <div style={{ fontSize: '0.60rem', color: isActive ? 'rgba(118,185,0,0.9)' : 'var(--text-dim)', marginTop: '1px' }}>{preset.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* NR Style */}
            <div>
              <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '5px', display: 'block' }}>NR Style</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                {(['natural', 'cinematic'] as const).map(st => {
                  const isSel = (options.dlss5Style ?? 'natural') === st;
                  return (
                    <button key={st} type="button" onClick={() => setOptions(prev => ({ ...prev, dlss5Style: st }))} disabled={isProcessing}
                      style={{ padding: '7px', borderRadius: '7px', border: isSel ? '1px solid #76b900' : '1px solid var(--border)', background: isSel ? 'rgba(118,185,0,0.12)' : 'var(--surface-input)', color: isSel ? '#76b900' : 'var(--text-muted)', fontWeight: 800, fontSize: '0.74rem', cursor: isProcessing ? 'not-allowed' : 'pointer', textTransform: 'capitalize', transition: 'all 0.15s ease' }}>
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* NR Intensity */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>NR Intensity</span>
                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#76b900', fontFamily: "'JetBrains Mono', monospace" }}>{Math.round((options.dlss5Intensity ?? 0.6) * 100)}%</span>
              </div>
              <input type="range" min="0" max="1" step="0.05" value={options.dlss5Intensity ?? 0.6}
                onChange={(e) => setOptions(prev => ({ ...prev, dlss5Intensity: parseFloat(e.target.value) }))}
                disabled={isProcessing} style={{ width: '100%', accentColor: '#76b900' }} />
            </div>

            {/* Skin Structure */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>Skin Structure</span>
                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#76b900', fontFamily: "'JetBrains Mono', monospace" }}>{Math.round((options.dlss5SkinStrength ?? 0.5) * 100)}%</span>
              </div>
              <input type="range" min="0" max="1" step="0.05" value={options.dlss5SkinStrength ?? 0.5}
                onChange={(e) => setOptions(prev => ({ ...prev, dlss5SkinStrength: parseFloat(e.target.value) }))}
                disabled={isProcessing} style={{ width: '100%', accentColor: '#76b900' }} />
            </div>

            {/* Advanced toggle */}
            <button type="button" onClick={() => setShowDlss5Advanced(!showDlss5Advanced)}
              style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', borderRadius: '7px', backgroundColor: 'rgba(118,185,0,0.06)', border: '1px solid rgba(118,185,0,0.15)', color: 'rgba(118,185,0,0.8)', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}>
              <span>More Settings (Passes · Tone · Auto Mask)</span>
              <span style={{ transform: showDlss5Advanced ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', display: 'inline-block' }}>▾</span>
            </button>

            {showDlss5Advanced && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>Local Tone</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#76b900', fontFamily: "'JetBrains Mono', monospace" }}>{Math.round((options.dlss5LocalTone ?? 0.5) * 100)}%</span>
                  </div>
                  <input type="range" min="0" max="1" step="0.05" value={options.dlss5LocalTone ?? 0.5}
                    onChange={(e) => setOptions(prev => ({ ...prev, dlss5LocalTone: parseFloat(e.target.value) }))}
                    disabled={isProcessing} style={{ width: '100%', accentColor: '#76b900' }} />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>Local Structure</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#76b900', fontFamily: "'JetBrains Mono', monospace" }}>{Math.round((options.dlss5LocalStructure ?? 0.5) * 100)}%</span>
                  </div>
                  <input type="range" min="0" max="1" step="0.05" value={options.dlss5LocalStructure ?? 0.5}
                    onChange={(e) => setOptions(prev => ({ ...prev, dlss5LocalStructure: parseFloat(e.target.value) }))}
                    disabled={isProcessing} style={{ width: '100%', accentColor: '#76b900' }} />
                </div>

                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '5px', display: 'block' }}>Neural Passes</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                    {([1, 2, 3, 4] as const).map(p => {
                      const isSel = (options.dlss5Passes ?? 1) === p;
                      return (
                        <button key={p} type="button" onClick={() => setOptions(prev => ({ ...prev, dlss5Passes: p }))} disabled={isProcessing}
                          style={{ padding: '6px 0', borderRadius: '7px', border: isSel ? '1px solid #76b900' : '1px solid var(--border)', background: isSel ? 'rgba(118,185,0,0.12)' : 'var(--surface-input)', color: isSel ? '#76b900' : 'var(--text-muted)', fontWeight: 800, fontSize: '0.76rem', cursor: isProcessing ? 'not-allowed' : 'pointer', transition: 'all 0.15s ease' }}>
                          {p}×
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  onClick={() => !isProcessing && setOptions(prev => ({ ...prev, dlss5AutoMask: !(options.dlss5AutoMask ?? true) }))}
                  style={{ padding: '7px 10px', borderRadius: '7px', backgroundColor: (options.dlss5AutoMask ?? true) ? 'rgba(118,185,0,0.08)' : 'var(--surface)', border: (options.dlss5AutoMask ?? true) ? '1px solid rgba(118,185,0,0.3)' : '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: isProcessing ? 'not-allowed' : 'pointer', transition: 'all 0.15s ease' }}
                >
                  <div>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: (options.dlss5AutoMask ?? true) ? '#76b900' : 'var(--text)', display: 'block' }}>Auto Mask</span>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-dim)', display: 'block' }}>Auto-detect subject regions for selective NR</span>
                  </div>
                  <div style={{ width: '32px', height: '18px', borderRadius: '9px', backgroundColor: (options.dlss5AutoMask ?? true) ? '#76b900' : 'var(--surface-2)', border: `1px solid ${(options.dlss5AutoMask ?? true) ? '#76b900' : 'var(--border-strong)'}`, position: 'relative', transition: 'all 0.2s ease', flexShrink: 0 }}>
                    <div style={{ position: 'absolute', top: '2px', left: (options.dlss5AutoMask ?? true) ? '14px' : '2px', width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#fff', transition: 'left 0.2s ease' }} />
                  </div>
                </div>
              </div>
            )}

            {videoEngines && !videoEngines.dlss5NrAvailable && (
              <div style={{ padding: '7px 9px', borderRadius: '7px', background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.2)', display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                <span style={{ fontSize: '0.8rem', flexShrink: 0 }}>⚠️</span>
                <span style={{ fontSize: '0.67rem', color: 'rgba(251,191,36,0.85)', lineHeight: 1.45 }}>
                  DLSS 5 runtime not detected in <code style={{ fontFamily: 'monospace', fontSize: '0.62rem' }}>engine/dlss5-nr/</code>
                </span>
              </div>
            )}
          </div>
        )}

        {/* Output Delivery & Social Media Size Preset */}
        <div style={{ padding: '10px 11px', borderRadius: '9px', background: 'var(--surface-input)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '7px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '5px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              <Package size={12} color={activePresetInfo.accent} /> Output Preset
            </span>
            <span style={{ fontSize: '0.63rem', fontWeight: 700, color: activePresetInfo.accent }}>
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
                    padding: '6px 3px',
                    borderRadius: '7px',
                    border: isSel ? `1px solid ${preset.accent}` : '1px solid var(--border)',
                    background: isSel ? 'rgba(124,92,255,0.14)' : 'var(--surface)',
                    color: isSel ? 'var(--text)' : 'var(--text-muted)',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.15s ease',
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
                    padding: '5px 4px',
                    borderRadius: '7px',
                    border: isSel ? `1px solid ${preset.accent}` : '1px solid var(--border)',
                    background: isSel ? 'rgba(124,92,255,0.12)' : 'var(--surface)',
                    color: isSel ? 'var(--text)' : 'var(--text-muted)',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.15s ease'
                  }}
                  title={preset.spec}
                >
                  {preset.short}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: '0.63rem', color: 'var(--text-dim)', lineHeight: 1.38 }}>
            {activePresetInfo.spec}
          </div>

          {hdrWillToneMap && (
            <div style={{ fontSize: '0.62rem', color: 'var(--warning)', background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.22)', borderRadius: '6px', padding: '4px 7px', lineHeight: 1.35 }}>
              TrueHDR 10-bit will be converted to 8-bit SDR BT.709 for Instagram/TikTok app compatibility.
            </div>
          )}
        </div>

        {/* Sticky Action Button */}
        <div style={{ position: 'sticky', bottom: 0, margin: '2px -14px -10px -14px', padding: '10px 14px 12px 14px', backgroundColor: 'var(--surface)', borderTop: '1px solid var(--border)', borderBottomLeftRadius: 'var(--radius-panel)', borderBottomRightRadius: 'var(--radius-panel)', boxShadow: '0 -6px 16px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', gap: '6px', zIndex: 10 }}>
          <div style={{ display: 'flex', gap: '7px' }}>
            <button
              type="button"
              className="glow-btn"
              onClick={onStartProcess}
              disabled={disabled || isProcessing}
              style={{
                flex: 1, padding: '11px 16px', fontSize: '0.86rem', fontWeight: 800,
                opacity: disabled ? 0.6 : 1, cursor: disabled ? 'not-allowed' : 'pointer',
                ...(isDlss5Mode && !disabled ? { background: 'linear-gradient(135deg, #4a7800, #76b900)', boxShadow: '0 0 20px rgba(118,185,0,0.3)', border: '1px solid rgba(118,185,0,0.5)' } : {})
              }}
            >
              {isProcessing ? (
                <><Loader2 size={16} className="spinner" /><span>AI Processing on GPU...</span></>
              ) : (
                <>
                  {isDlss5Mode ? <Wand2 size={15} /> : <Play size={15} fill="white" />}
                  <span>
                    {options.mode === 'rtx_vsr'
                      ? `Upscale ${options.rtxScale}X via ${activeVsrEngine === 'ngx_vsr' ? 'NGX VSR' : 'Maxine'}${activeVsrEngine === 'ngx_vsr' && activeVsrHdr ? ' + HDR' : ''}`
                      : options.mode === 'combined'
                        ? `Dual AI (${options.targetFps}FPS → ${options.rtxScale}X VSR)`
                        : options.mode === 'dlss5_nr'
                          ? 'Run DLSS 5 Neural Render'
                          : options.mode === 'dlss5_combined'
                            ? `Dual AI (${options.targetFps}FPS → DLSS 5 NR)`
                            : `Generate ${options.targetFps} FPS (${activeFpsEngine === 'dlssg' ? 'DLSS-FG' : 'RIFE'})`}
                  </span>
                </>
              )}
            </button>
            {isProcessing && (
              <button type="button" onClick={onResetProcessing}
                style={{ padding: '0 12px', borderRadius: 'var(--radius-control)', backgroundColor: 'rgba(251,113,133,0.12)', color: 'var(--danger)', border: '1px solid rgba(251,113,133,0.3)', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', transition: 'all 0.15s ease', flexShrink: 0 }}
                title="Stop and cancel video render">
                <RotateCcw size={13} /> Stop
              </button>
            )}
          </div>

          <div style={{ textAlign: 'center', fontSize: '0.68rem', color: disabled ? 'var(--text-muted)' : 'var(--text-secondary)', fontWeight: 600 }}>
            {disabled
              ? 'Select or drop a video / GIF above to start'
              : !isProcessing
                ? isDlss5Mode
                  ? `DLSS 5 NGX Feature 18 · ${options.dlss5Passes ?? 1} Pass${(options.dlss5Passes ?? 1) > 1 ? 'es' : ''}${options.mode === 'dlss5_combined' ? ` · ${activeFpsEngine === 'dlssg' ? 'DLSS-FG' : 'RIFE'} ${options.targetFps} FPS First` : ''}`
                  : options.mode === 'combined'
                    ? `${activeFpsEngine === 'dlssg' ? 'DLSS-FG' : options.rifeModel} (${options.targetFps} FPS) → ${activeVsrEngine === 'ngx_vsr' ? 'NGX VSR v1.1' : 'Maxine'} ${options.rtxScale}X`
                    : options.mode === 'rtx_vsr'
                      ? `${activeVsrEngine === 'ngx_vsr' ? `NVIDIA NGX VSR v1.1 (Quality ${activeVsrQuality})` : 'NVIDIA Maxine Tensor VSR'} · ~1.5 GB VRAM`
                      : `${activeFpsEngine === 'dlssg' ? 'NVIDIA DLSS Frame Gen v310.9 (Zero Disk)' : `${options.rifeModel} Optical Flow`} · Zero Audio Drift`
                : 'Video synthesis in progress on GPU...'}
          </div>
        </div>
      </div>
    </div>
  );
};
