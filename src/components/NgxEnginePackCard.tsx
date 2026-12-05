import React, { useState, useEffect, useRef } from 'react';
import { Download, FolderOpen, FileArchive, CheckCircle2, X, Loader2 } from 'lucide-react';
import { VideoEnginesStatus } from '../types';

interface NgxEnginePackCardProps {
  videoEngines?: VideoEnginesStatus;
  onInstalled?: () => void;
}

interface NgxPackStatus {
  installed: boolean;
  source?: string;
  active: boolean;
  phase: string;
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  message: string;
  error: string | null;
}

function formatMb(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 MB';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const NgxEnginePackCard: React.FC<NgxEnginePackCardProps> = ({ videoEngines, onInstalled }) => {
  const [packStatus, setPackStatus] = useState<NgxPackStatus | null>(null);
  const [busyImport, setBusyImport] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const installed = Boolean(videoEngines?.dlss5NrAvailable || packStatus?.installed);
  const sourceLabel = videoEngines?.ngxEngineSource === 'shutdacut-shared'
    ? 'Shared with ShutDaCut'
    : videoEngines?.ngxEngineSource === 'appdata'
      ? 'AppData Pack'
      : videoEngines?.ngxEngineSource === 'custom'
        ? 'Custom Folder'
        : 'Bundled Local';

  const fetchPackStatus = async () => {
    try {
      const res = await fetch('/api/ngx-engine/status');
      if (!res.ok) return;
      const data: NgxPackStatus = await res.json();
      setPackStatus(data);
      if (data.installed && !videoEngines?.dlss5NrAvailable) {
        onInstalled?.();
      }
      if (!data.active && pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    } catch { }
  };

  useEffect(() => {
    fetchPackStatus();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const startPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(fetchPackStatus, 650);
  };

  const handleDownload = async () => {
    setLocalError(null);
    try {
      const res = await fetch('/api/ngx-engine/download', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to start RTX NGX Pack download.');
      startPolling();
      await fetchPackStatus();
    } catch (err: any) {
      setLocalError(err?.message || 'Download failed to start.');
    }
  };

  const handleCancel = async () => {
    try {
      await fetch('/api/ngx-engine/cancel', { method: 'POST' });
      await fetchPackStatus();
    } catch { }
  };

  const handleImport = async (kind: 'zip' | 'folder') => {
    setLocalError(null);
    setBusyImport(true);
    try {
      const res = await fetch(`/api/ngx-engine/import-${kind}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ browse: true })
      });
      const data = await res.json();
      if (!res.ok) {
        setLocalError(data?.error || `Failed to import ${kind}.`);
      } else if (!data?.cancelled) {
        await fetchPackStatus();
        onInstalled?.();
      }
    } catch (err: any) {
      setLocalError(err?.message || `Failed to import ${kind}.`);
    } finally {
      setBusyImport(false);
    }
  };

  if (installed) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '7px 10px',
          borderRadius: '8px',
          background: 'rgba(16, 185, 129, 0.08)',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          fontSize: '0.68rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--success)', fontWeight: 700 }}>
          <CheckCircle2 size={13} />
          <span>RTX NGX Pack Ready</span>
        </div>
        <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{sourceLabel}</span>
      </div>
    );
  }

  const isDownloading = Boolean(packStatus?.active);
  const pct = packStatus?.percent ?? 0;

  return (
    <div
      style={{
        padding: '10px',
        borderRadius: '9px',
        background: 'rgba(139, 92, 246, 0.08)',
        border: '1px solid rgba(139, 92, 246, 0.3)',
        display: 'flex',
        flexDirection: 'column',
        gap: '7px'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text)' }}>
          RTX NGX Pack (Optional · ~453 MB)
        </span>
        <span style={{ fontSize: '0.62rem', fontWeight: 700, color: 'var(--primary)' }}>
          DLSS 5 · NGX VSR · DLSS-FG
        </span>
      </div>
      <p style={{ fontSize: '0.66rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
        RIFE 60/120 FPS &amp; Maxine VSR work out-of-the-box. Install the one-time NGX Pack into AppData (auto-shared with ShutDaCut) to unlock DLSS 5 NR, NGX VSR v1.1 &amp; DLSS-FG.
      </p>

      {isDownloading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.66rem', color: 'var(--text-secondary)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Loader2 size={12} className="spin" />
              {packStatus?.message || 'Downloading...'}
            </span>
            <span style={{ fontWeight: 700 }}>
              {packStatus?.totalBytes
                ? `${formatMb(packStatus.downloadedBytes)} / ${formatMb(packStatus.totalBytes)}`
                : `${pct}%`}
            </span>
          </div>
          <div style={{ height: '6px', borderRadius: '999px', background: 'var(--surface-input)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.max(4, pct)}%`,
                height: '100%',
                background: 'var(--accent-gradient)',
                transition: 'width 0.25s ease'
              }}
            />
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="btn-secondary"
            style={{ alignSelf: 'flex-end', padding: '3px 9px', fontSize: '0.65rem', borderRadius: '6px' }}
          >
            <X size={11} /> Cancel
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          <button
            type="button"
            onClick={handleDownload}
            disabled={busyImport}
            className="glow-btn"
            style={{ flex: 1, padding: '6px 10px', fontSize: '0.7rem', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
          >
            <Download size={12} /> 1-Click Download NGX Pack
          </button>
          <button
            type="button"
            onClick={() => handleImport('zip')}
            disabled={busyImport}
            className="btn-secondary"
            title="Import offline LiftDaFrame-NGX-Engine.zip or ShutDaCut-NGX-Engine.zip"
            style={{ padding: '6px 8px', fontSize: '0.66rem', borderRadius: '7px' }}
          >
            <FileArchive size={12} /> .ZIP
          </button>
          <button
            type="button"
            onClick={() => handleImport('folder')}
            disabled={busyImport}
            className="btn-secondary"
            title="Select an already-extracted RTX NGX engine folder"
            style={{ padding: '6px 8px', fontSize: '0.66rem', borderRadius: '7px' }}
          >
            <FolderOpen size={12} /> Folder
          </button>
        </div>
      )}

      {(localError || packStatus?.error) && (
        <div style={{ fontSize: '0.65rem', color: 'var(--danger)', fontWeight: 600 }}>
          {localError || packStatus?.error}
        </div>
      )}
    </div>
  );
};
