import React, { useState, useEffect } from 'react';
import { Cpu, Film, X, Award, Coffee, Keyboard, Layers, History } from 'lucide-react';

type StudioTheme = 'dark' | 'espresso' | 'paper' | 'matcha';

const STUDIO_THEMES: { id: StudioTheme; label: string; swatch: string }[] = [
  { id: 'dark', label: 'Carbon Dark', swatch: 'linear-gradient(135deg, #0c0d12 50%, #8b5cf6 50%)' },
  { id: 'espresso', label: 'Midnight Espresso', swatch: 'linear-gradient(135deg, #1c1612 50%, #a78bfa 50%)' },
  { id: 'paper', label: 'Warm Paper', swatch: 'linear-gradient(135deg, #fbf8f3 50%, #7c3aed 50%)' },
  { id: 'matcha', label: 'Matcha Cream', swatch: 'linear-gradient(135deg, #f0f6ed 50%, #059669 50%)' }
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

  const [showAboutModal, setShowAboutModal] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('liftdaframe_theme', theme);
    } catch {}
  }, [theme]);

  return (
    <>
      <header
        className="workstation-panel"
        style={{
          height: '52px',
          padding: '0 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          flexShrink: 0,
          backgroundColor: 'var(--surface)',
          zIndex: 100
        }}
      >
        {/* 1. Left Brand Lockup (Pure transparent no-box silhouette mark) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '210px' }}>
          <button
            type="button"
            style={{
              position: 'relative',
              width: '36px',
              height: '36px',
              padding: 0,
              border: 'none',
              background: 'transparent',
              flexShrink: 0,
              cursor: 'pointer',
              transition: 'transform 0.18s ease'
            }}
            onClick={() => setShowAboutModal(true)}
            title="LiftDaFrame Studio • Click to view architecture & credits"
            className="brand-logo-badge"
          >
            <img
              src="/icons/liftdaframe-mark.svg"
              alt="LiftDaFrame"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
                filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.25))'
              }}
            />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '1.02rem', fontWeight: 800, letterSpacing: '-0.4px', color: 'var(--text)' }}>
                LiftDa<span style={{ color: 'var(--primary)' }}>Frame</span>
              </span>
              <span
                style={{
                  fontSize: '0.58rem',
                  fontWeight: 800,
                  color: 'var(--primary)',
                  backgroundColor: 'rgba(139, 92, 246, 0.14)',
                  border: '1px solid rgba(139, 92, 246, 0.32)',
                  borderRadius: '4px',
                  padding: '1px 5px',
                  letterSpacing: '0.4px'
                }}
              >
                v1.0
              </span>
            </div>
            <p style={{ fontSize: '0.64rem', color: 'var(--text-muted)', fontWeight: 500, lineHeight: 1 }}>
              Smooth. Upscale. Remaster. • <span style={{ color: 'var(--text-secondary)' }}>by Shubz World</span>
            </p>
          </div>
        </div>

        {/* 2. Center: Studio Mode + Batch Queue Action */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 13px',
              borderRadius: '8px',
              border: '1px solid var(--primary)',
              background: 'rgba(139, 92, 246, 0.14)',
              color: 'var(--text)',
              fontWeight: 700,
              fontSize: '0.78rem',
              boxShadow: '0 0 10px var(--primary-glow)'
            }}
          >
            <Film size={14} color="var(--primary)" />
            <span>120 FPS &amp; 4K Studio</span>
          </div>

          <button
            type="button"
            onClick={onOpenBatchModal}
            className="btn-secondary"
            style={{
              padding: '5px 11px',
              borderRadius: '8px',
              fontSize: '0.74rem',
              fontWeight: 700
            }}
            title="Open Video Batch Processing Queue"
          >
            <Layers size={13} color="var(--cyan)" />
            <span>Batch Queue</span>
          </button>
        </div>

        {/* 3. Right: Telemetry, 4-Theme Switcher & Utilities */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {/* Hardware status badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--surface-input)',
              border: '1px solid var(--border)',
              borderRadius: '7px',
              padding: '3px 8px',
              fontSize: '0.68rem',
              fontWeight: 700
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span className="pulse-indicator" style={{ background: serverOnline ? 'var(--success)' : 'var(--danger)' }} />
              <span style={{ color: serverOnline ? 'var(--success)' : 'var(--danger)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                {serverOnline ? 'LOCAL' : 'OFFLINE'}
              </span>
            </div>
            <span style={{ color: 'var(--border-strong)' }}>|</span>
            <span style={{ color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '3px' }}>
              <Cpu size={11} color="var(--primary)" />
              {gpuName}
            </span>
            <span style={{ color: 'var(--border-strong)' }}>|</span>
            <span style={{ color: 'var(--text-muted)' }}>
              {engineCount} Engines
            </span>
          </div>

          {/* 4 Cozy Studio Themes Switcher */}
          <div
            role="group"
            aria-label="Cozy Studio Theme Switcher"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '4px 7px',
              borderRadius: '999px',
              border: '1px solid var(--border)',
              background: 'var(--surface-input)'
            }}
          >
            {STUDIO_THEMES.map((t) => {
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  title={`${t.label} theme`}
                  aria-label={`Switch to ${t.label} theme`}
                  aria-pressed={active}
                  style={{
                    width: '15px',
                    height: '15px',
                    borderRadius: '50%',
                    border: active ? '2px solid var(--primary)' : '1.5px solid var(--border-strong)',
                    background: t.swatch,
                    padding: 0,
                    cursor: 'pointer',
                    transform: active ? 'scale(1.18)' : 'scale(1)',
                    boxShadow: active ? '0 0 8px var(--primary-glow)' : 'none',
                    transition: 'transform 0.14s ease, box-shadow 0.14s ease'
                  }}
                />
              );
            })}
          </div>

          {/* Buy Me a Coffee Support Button */}
          <a
            href="https://buymeacoffee.com/shubzworld"
            target="_blank"
            rel="noopener noreferrer"
            title="Support Shubz World on Buy Me a Coffee"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 8px',
              borderRadius: '7px',
              border: '1px solid rgba(251, 191, 36, 0.35)',
              background: 'rgba(251, 191, 36, 0.1)',
              color: 'var(--warning)',
              fontWeight: 700,
              fontSize: '0.72rem',
              textDecoration: 'none',
              transition: 'all 0.12s ease'
            }}
          >
            <Coffee size={13} />
            <span>Coffee</span>
          </a>

          {/* History Drawer Trigger */}
          <button
            type="button"
            onClick={onToggleHistoryDrawer}
            className="header-history-btn"
            title="Toggle Render History Drawer (Ctrl+B / Alt+H)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 8px',
              borderRadius: '7px',
              border: '1px solid var(--border)',
              background: 'var(--surface-input)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: '0.72rem',
              fontWeight: 700,
              transition: 'all 0.12s ease'
            }}
          >
            <History size={13} color="var(--primary)" />
            <span className="history-btn-text">History</span>
            {historyCount > 0 && (
              <span
                style={{
                  backgroundColor: 'var(--primary)',
                  color: '#ffffff',
                  fontSize: '0.62rem',
                  padding: '0 4px',
                  borderRadius: '9999px',
                  fontWeight: 800
                }}
              >
                {historyCount}
              </span>
            )}
          </button>

          {/* Keyboard Shortcuts Trigger */}
          <button
            type="button"
            onClick={onOpenShortcuts}
            title="Keyboard Shortcuts (Press ?)"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '28px',
              height: '28px',
              borderRadius: '7px',
              border: '1px solid var(--border)',
              background: 'var(--surface-input)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.12s ease'
            }}
          >
            <Keyboard size={13} />
          </button>

          {/* About / Credits Button */}
          <button
            type="button"
            onClick={() => setShowAboutModal(true)}
            title="Engine Credits & Architecture"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '3px',
              padding: '4px 8px',
              borderRadius: '7px',
              border: '1px solid var(--border)',
              background: 'rgba(139, 92, 246, 0.12)',
              color: 'var(--primary)',
              fontWeight: 700,
              fontSize: '0.72rem',
              cursor: 'pointer',
              transition: 'all 0.12s ease'
            }}
          >
            <Award size={13} />
            <span>Credits</span>
          </button>
        </div>
      </header>

      {/* About & Credits Modal */}
      {showAboutModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(4, 7, 14, 0.85)',
            backdropFilter: 'blur(16px)',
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
              maxWidth: '520px',
              width: '100%',
              padding: '22px',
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
                style={{
                  width: '44px',
                  height: '44px',
                  objectFit: 'contain',
                  display: 'block',
                  flexShrink: 0
                }}
              />
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text)' }}>
                  LiftDa<span style={{ color: 'var(--primary)' }}>Frame</span> Studio
                </h2>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  Smooth. Upscale. Remaster. • Built by <strong style={{ color: 'var(--primary)' }}>Shubz World</strong> · Apache 2.0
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
                  <div style={{ fontSize: '0.68rem', opacity: 0.85 }}>buymeacoffee.com/shubzworld</div>
                </div>
              </div>
              <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: 'rgba(24,25,32,0.12)', padding: '2px 7px', borderRadius: '4px' }}>
                Buy Me a Coffee
              </span>
            </a>

            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.5', marginBottom: '14px' }}>
              <p style={{ marginBottom: '8px' }}>
                <strong>LiftDaFrame</strong> delivers local-first 60/120 FPS optical-flow frame synthesis, NVIDIA Maxine RTX 4K video super-resolution, and DLSS 5 neural rendering executing 100% locally on your GPU — zero cloud, zero subscriptions, zero telemetry.
              </p>

              <div
                style={{
                  backgroundColor: 'var(--surface-input)',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid var(--border)'
                }}
              >
                <h4 style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Video AI Engine Credits
                </h4>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.74rem' }}>
                  <li><strong>RIFE v4.6 / v4.26 Neural Motion</strong> — Megvii Research &amp; Hzwer</li>
                  <li><strong>NVIDIA Maxine Tensor VSR</strong> — NVIDIA Corporation</li>
                  <li><strong>DLSS 5 Neural Rendering (NGX Feature 18)</strong> — NVIDIA NGX Runtime</li>
                  <li><strong>FFmpeg NVENC Hardware Acceleration</strong> — FFmpeg Team</li>
                </ul>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                Shubz World · <strong>@theshubzworld</strong>
              </span>
              <button
                type="button"
                className="glow-btn"
                onClick={() => setShowAboutModal(false)}
                style={{ padding: '5px 16px', fontSize: '0.76rem' }}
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
