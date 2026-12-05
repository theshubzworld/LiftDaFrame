import React from 'react';
import { X, Keyboard } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Ctrl + O / ⌘ + O', label: 'Open Video / GIF file picker' },
    { key: 'Ctrl + Enter / ⌘ + ↵', label: 'Start Video AI Processing' },
    { key: 'Alt + S', label: 'Use active rendered video as Source Video' },
    { key: 'Ctrl + S / ⌘ + S', label: 'Download active rendered video' },
    { key: 'Ctrl + B / Alt + H', label: 'Collapse / Expand Render Gallery' },
    { key: 'Esc', label: 'Close open modal window' },
    { key: '?', label: 'Open this Shortcuts window' }
  ];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(4, 7, 14, 0.82)',
        backdropFilter: 'blur(16px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
      onClick={onClose}
    >
      <div
        className="workstation-panel"
        style={{
          width: '100%',
          maxWidth: '480px',
          padding: '24px',
          borderRadius: 'var(--radius-modal)',
          position: 'relative',
          backgroundColor: 'var(--surface)',
          boxShadow: 'var(--shadow-lg)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'rgba(124, 92, 255, 0.14)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)'
              }}
            >
              <Keyboard size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)' }}>
                Keyboard Shortcuts
              </h3>
              <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Workstation productivity shortcuts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {shortcuts.map((s, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 12px',
                borderRadius: '8px',
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                {s.label}
              </span>
              <kbd
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  backgroundColor: 'var(--surface-input)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: '6px',
                  padding: '3px 8px',
                  color: 'var(--primary)',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                }}
              >
                {s.key}
              </kbd>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="glow-btn"
            onClick={onClose}
            style={{ padding: '8px 20px', fontSize: '0.82rem' }}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
