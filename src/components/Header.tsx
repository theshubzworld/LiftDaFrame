import React, { useState, useEffect, useRef } from 'react';
import { Cpu, X, Info, Coffee, Keyboard, Layers, History, Palette, Check } from 'lucide-react';

type StudioTheme = 'dark' | 'espresso' | 'paper' | 'matcha';

const STUDIO_THEMES: Array<{
  id: StudioTheme;
  label: string;
  desc: string;
  bg: string;
  dot: string;
}> = [
  { id: 'dark', label: 'Carbon Dark', desc: 'Neutral studio graphite', bg: '#111318', dot: '#8b5cf6' },
  { id: 'espresso', label: 'Midnight Espresso', desc: 'Warm cocoa dark', bg: '#1b1714', dot: '#a78bfa' },
  { id: 'paper', label: 'Warm Paper', desc: 'Cozy ivory studio light', bg: '#fbf8f3', dot: '#7c3aed' },
  { id: 'matcha', label: 'Matcha Cream', desc: 'Calm sage light', bg: '#f5f9f3', dot: '#059669' }
];

interface HeaderProps {
  serverOnline: boolean;
  gpuName: string;
  engineCount: number;
  onOpenBatchModal: () => void;
  onOpenShortcuts: () => void;
  onToggleHistoryDrawer: () => void;
  historyCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  serverOnline,
  gpuName,
  engineCount,
  onOpenBatchModal,
  onOpenShortcuts,
  onToggleHistoryDrawer,
  historyCount
}) => {
  const [theme, setTheme] = useState<StudioTheme>(() => {
    try {
      const saved = localStorage.getItem('liftdaframe_theme')
        ?? localStorage.getItem('omniscaling_theme');
      if (saved === 'light') return 'paper';
      if (saved === 'dark' || saved === 'espresso' || saved === 'paper' || saved === 'matcha') {
        return saved;
      }
    } catch {}
    return 'dark';
  });

  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('liftdaframe_theme', theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    if (!showThemeMenu) return;
    const onOutside = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setShowThemeMenu(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [showThemeMenu]);

  const activeThemeInfo = STUDIO_THEMES.find(t => t.id === theme) || STUDIO_THEMES[0];

  return (
    <>
      {/* Signature 3px Royal Violet Shubz World Studio Ribbon */}
      <div className="studio-ribbon" aria-hidden="true" />

      {/* Docked 44px Native Studio Top Bar (ShutDaCut architectural match) */}
      <header
        style={{
          height: '44px',
          padding: '0 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          flexShrink: 0,
          backgroundColor: 'var(--bg)',
          borderBottom: '1px solid var(--border)',
          zIndex: 100
        }}
      >
        {/* 1. Left: Transparent Brand Mark + Wordmark + Primary Batch Action */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <button
            type="button"
            onClick={() => setShowAboutModal(true)}
            title="LiftDaFrame Studio • About & Engine Credits"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '3px 6px 3px 2px',
              borderRadius: '7px',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer'
            }}
          >
            <img
              src="/icons/liftdaframe-mark.svg"
              alt="LiftDaFrame"
              style={{
                width: '26px',
                height: '26px',
                objectFit: 'contain',
                display: 'block',
                flexShrink: 0
              }}
            />
            <span style={{ fontSize: '0.94rem', fontWeight: 800, letterSpacing: '-0.35px', color: 'var(--text)', whiteSpace: 'nowrap' }}>
              LiftDa<span style={{ color: 'var(--primary)' }}>Frame</span>
            </span>
            <span className="badge badge-indigo" style={{ fontSize: '0.6rem', padding: '1px 5px' }}>
              v1.0
            </span>
          </button>

          <div style={{ width: '1px', height: '18px', background: 'var(--border)' }} />

          <button
            type="button"
            onClick={onOpenBatchModal}
            className="btn-secondary"
            style={{
              height: '28px',
              padding: '0 10px',
              fontSize: '0.73rem',
              fontWeight: 700
            }}
            title="Open Video Batch Processing Queue"
          >
            <Layers size={13} color="var(--primary)" />
            <span>Batch Queue</span>
          </button>
        </div>

        {/* 2. Right: Compact GPU Telemetry, 4-Theme Popover & Studio Utilities */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          {/* Hardware status pill */}
          <div
            className="mono"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              height: '28px',
              padding: '0 9px',
              fontSize: '0.67rem',
              fontWeight: 700
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: serverOnline ? 'var(--success)' : 'var(--danger)' }}>
              <span className="pulse-indicator" style={{ background: serverOnline ? 'var(--success)' : 'var(--danger)', width: '6px', height: '6px' }} />
              {serverOnline ? 'LOCAL' : 'OFFLINE'}
            </span>
            <span style={{ color: 'var(--border-strong)' }}>|</span>
            <span style={{ color: 'var(--text)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Cpu size={11} color="var(--primary)" />
              {gpuName}
            </span>
            <span style={{ color: 'var(--border-strong)' }}>|</span>
            <span style={{ color: 'var(--text-muted)' }}>
              {engineCount} Engines
            </span>
          </div>

          {/* 4-Theme Studio Popover (ShutDaCut pattern) */}
          <div ref={themeMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setShowThemeMenu(o => !o)}
              className="btn-secondary"
              style={{
                height: '28px',
                padding: '0 9px',
                fontSize: '0.72rem',
                fontWeight: 700,
                borderColor: showThemeMenu ? 'var(--primary)' : 'var(--border)'
              }}
              title={`Studio Theme: ${activeThemeInfo.label}`}
            >
              <Palette size={13} color="var(--primary)" />
              <span>{activeThemeInfo.label.split(' ')[0]}</span>
            </button>

            {showThemeMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: '34px',
                  right: 0,
                  width: '220px',
                  padding: '6px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--surface-elevated)',
                  border: '1px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-lg)',
                  zIndex: 9999,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px'
                }}
              >
                <div style={{ padding: '4px 8px', fontSize: '0.64rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>
                  Studio Theme
                </div>
                {STUDIO_THEMES.map(t => {
                  const active = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTheme(t.id);
                        setShowThemeMenu(false);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        width: '100%',
                        padding: '7px 8px',
                        borderRadius: '7px',
                        border: active ? '1px solid var(--primary-border)' : '1px solid transparent',
                        backgroundColor: active ? 'var(--primary-soft)' : 'transparent',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            background: `linear-gradient(135deg, ${t.bg} 50%, ${t.dot} 50%)`,
                            border: '1.5px solid var(--border-strong)',
                            flexShrink: 0
                          }}
                        />
                        <div>
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text)', lineHeight: 1.2 }}>
                            {t.label}
                          </div>
                          <div style={{ fontSize: '0.63rem', color: 'var(--text-muted)', lineHeight: 1.2 }}>
                            {t.desc}
                          </div>
                        </div>
                      </div>
                      {active && <Check size={13} color="var(--primary)" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* History Drawer Toggle */}
          <button
            type="button"
            onClick={onToggleHistoryDrawer}
            className="btn-secondary header-history-btn"
            title="Toggle Render History Drawer (Ctrl+B / Alt+H)"
            style={{
              height: '28px',
              padding: '0 9px',
              fontSize: '0.72rem',
              fontWeight: 700
            }}
          >
            <History size={13} color="var(--primary)" />
            <span className="history-btn-text">History</span>
            {historyCount > 0 && (
              <span
                className="mono"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: '#ffffff',
                  fontSize: '0.61rem',
                  padding: '0 5px',
                  borderRadius: '9999px',
                  fontWeight: 800,
                  lineHeight: '15px'
                }}
              >
                {historyCount}
              </span>
            )}
          </button>

          {/* Buy Me a Coffee */}
          <a
            href="https://buymeacoffee.com/shubzworld"
            target="_blank"
            rel="noopener noreferrer"
            title="Support Shubz World on Buy Me a Coffee"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              height: '28px',
              padding: '0 9px',
              borderRadius: '7px',
              border: '1px solid #181920',
              background: '#ffdd00',
              color: '#181920',
              fontWeight: 800,
              fontSize: '0.71rem',
              textDecoration: 'none'
            }}
          >
            <Coffee size={13} />
            <span>Support</span>
          </a>

          {/* Keyboard Shortcuts */}
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="btn-secondary"
            title="Keyboard Shortcuts (Press ?)"
            style={{
              width: '28px',
              height: '28px',
              padding: 0,
              justifyContent: 'center'
            }}
          >
            <Keyboard size={13} />
          </button>

          {/* About / Credits */}
          <button
            type="button"
            onClick={() => setShowAboutModal(true)}
            className="btn-secondary"
            title="About LiftDaFrame & Engine Credits"
            style={{
              width: '28px',
              height: '28px',
              padding: 0,
              justifyContent: 'center'
            }}
          >
            <Info size={13} />
          </button>
        </div>
      </header>

      {/* About & Credits Modal */}
      {showAboutModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(8, 9, 11, 0.72)',
            backdropFilter: 'blur(8px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          onClick={() => setShowAboutModal(false)}
        >
          <div
            className="workstation-panel"
            style={{
              maxWidth: '500px',
              width: '100%',
              padding: '20px',
              borderRadius: 'var(--radius-modal)',
              backgroundColor: 'var(--surface)',
              boxShadow: 'var(--shadow-lg)',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowAboutModal(false)}
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              <X size={17} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
              <img
                src="/icons/liftdaframe-mark.svg"
                alt="LiftDaFrame"
                style={{ width: '44px', height: '44px', objectFit: 'contain', display: 'block', flexShrink: 0 }}
              />
              <div>
                <h2 style={{ fontSize: '1.12rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.3px' }}>
                  LiftDa<span style={{ color: 'var(--primary)' }}>Frame</span> Studio
                </h2>
                <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                  Smooth. Upscale. Remaster. · Built by <strong style={{ color: 'var(--text)' }}>Shubz World</strong> · Apache 2.0
                </p>
              </div>
            </div>

            <a
              href="https://buymeacoffee.com/shubzworld"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: '8px',
                background: '#ffdd00',
                color: '#181920',
                border: '1.5px solid #181920',
                textDecoration: 'none',
                boxShadow: '0 3px 0 #181920',
                marginBottom: '14px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Coffee size={16} />
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800 }}>Support Shubz World</div>
                  <div className="mono" style={{ fontSize: '0.67rem', opacity: 0.85 }}>buymeacoffee.com/shubzworld</div>
                </div>
              </div>
              <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: 'rgba(24,25,32,0.12)', padding: '2px 8px', borderRadius: '5px' }}>
                Buy Me a Coffee
              </span>
            </a>

            <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', lineHeight: '1.5', marginBottom: '14px' }}>
              <p style={{ marginBottom: '10px' }}>
                <strong>LiftDaFrame</strong> runs RIFE 60/120 FPS optical flow, NVIDIA Maxine RTX 4K Super-Resolution, and optional DLSS 5 Neural Rendering 100% locally on your GPU — zero cloud, zero subscriptions, zero telemetry.
              </p>

              <div
                style={{
                  backgroundColor: 'var(--surface-input)',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border)'
                }}
              >
                <h4 style={{ fontSize: '0.67rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Video AI Engine Credits
                </h4>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.73rem' }}>
                  <li><strong>RIFE v4.6 / v4.26 Neural Motion</strong> — Megvii Research &amp; Hzwer</li>
                  <li><strong>NVIDIA Maxine Tensor VSR</strong> — NVIDIA Corporation</li>
                  <li><strong>DLSS 5 Neural Rendering (NGX Feature 18)</strong> — NVIDIA NGX Runtime</li>
                  <li><strong>FFmpeg NVENC Hardware Acceleration</strong> — FFmpeg Team</li>
                </ul>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
              <span className="mono" style={{ fontSize: '0.69rem', color: 'var(--text-muted)' }}>
                github.com/theshubzworld/LiftDaFrame
              </span>
              <button
                type="button"
                className="glow-btn"
                onClick={() => setShowAboutModal(false)}
                style={{ padding: '6px 16px', fontSize: '0.75rem' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
