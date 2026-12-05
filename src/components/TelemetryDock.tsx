import React, { useEffect, useRef, useState } from 'react';
import { Terminal, CheckCircle, AlertCircle, Copy, Check, Cpu, Clock, Zap, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { JobProgress } from '../types';

interface TelemetryDockProps {
  currentJob: JobProgress | null;
}

export const TelemetryDock: React.FC<TelemetryDockProps> = ({ currentJob }) => {
  const logContainerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [clearedCount, setClearedCount] = useState<number>(0);
  const lastJobIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (currentJob?.jobId !== lastJobIdRef.current) {
      lastJobIdRef.current = currentJob?.jobId || null;
      setClearedCount(0);
    }
  }, [currentJob?.jobId]);

  const displayedLogs = currentJob?.logs ? currentJob.logs.slice(clearedCount) : [];

  useEffect(() => {
    if (autoScroll && logContainerRef.current && !collapsed) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [displayedLogs, autoScroll, collapsed]);

  const handleCopy = () => {
    if (displayedLogs.length === 0) return;
    navigator.clipboard.writeText(displayedLogs.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClear = () => {
    if (currentJob?.logs) {
      setClearedCount(currentJob.logs.length);
    }
  };

  const getStatusBadge = () => {
    if (!currentJob) return null;
    switch (currentJob.status) {
      case 'processing':
        return (
          <span className="badge badge-indigo" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span className="pulse-indicator" style={{ background: 'var(--primary)', flexShrink: 0 }} />
            Processing {currentJob.progress !== undefined ? `(${currentJob.progress}%)` : ''}
          </span>
        );
      case 'completed':
        return (
          <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle size={10} />
            Done {currentJob.timeTaken ? `— ${currentJob.timeTaken}s` : ''}
          </span>
        );
      case 'failed':
        return (
          <span style={{ background: 'rgba(251,113,133,0.14)', color: 'var(--danger)', border: '1px solid rgba(251,113,133,0.3)', borderRadius: '9999px', padding: '1px 7px', fontSize: '0.66rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
            <AlertCircle size={10} /> Failed
          </span>
        );
      default:
        return null;
    }
  };

  const renderColoredLog = (log: string, idx: number) => {
    let color = 'var(--terminal-green)';
    if (log.includes('[Error]') || log.includes('error') || log.includes('ERROR') || log.includes('Failed')) {
      color = '#f87171';
    } else if (log.includes('[Init]') || log.includes('[Source Media]') || log.includes('[Engine Target]')) {
      color = '#38bdf8';
    } else if (log.includes('[RTX VSR]') || log.includes('[RIFE]') || log.includes('[Real-ESRGAN]')) {
      color = '#c084fc';
    } else if (log.includes('[Command Execution]') || log.includes('[Frames]') || log.includes('[Encoding]') || log.includes('[Merge]')) {
      color = '#fbbf24';
    } else if (log.includes('[Success]')) {
      color = '#34d399';
    } else if (log.includes('%')) {
      color = '#a5f3fc';
    } else if (log.startsWith('>')) {
      color = 'rgba(255,255,255,0.45)';
    }

    return (
      <div
        key={idx}
        style={{
          fontSize: '0.7rem',
          fontFamily: "'JetBrains Mono', monospace",
          color,
          lineHeight: 1.55,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-all',
          padding: '0 2px'
        }}
      >
        {log}
      </div>
    );
  };

  const status = currentJob?.status;
  const progress = status === 'completed' ? 100 : status === 'processing' ? (currentJob?.progress || 0) : 0;
  const showProgress = status === 'processing' || status === 'completed' || status === 'failed';

  return (
    <div
      className="workstation-panel"
      style={{
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          padding: '7px 12px',
          borderBottom: collapsed ? 'none' : '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer',
          userSelect: 'none',
          backgroundColor: 'var(--surface-2)'
        }}
        onClick={() => setCollapsed(!collapsed)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Terminal size={13} color="var(--terminal-green)" />
          <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--text)' }}>
            GPU Telemetry Console
          </span>
          {getStatusBadge()}
        </div>

        <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
          {!collapsed && displayedLogs.length > 0 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleCopy(); }}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px 4px', display: 'flex', alignItems: 'center', gap: '3px', fontSize: '0.66rem', fontWeight: 700 }}
                title="Copy all logs"
              >
                {copied ? <><Check size={10} color="var(--success)" /> Copied</> : <><Copy size={10} /> Copy</>}
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleClear(); }}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '2px 4px', display: 'flex', alignItems: 'center', gap: '3px', fontSize: '0.66rem' }}
                title="Clear console view"
              >
                <Trash2 size={10} /> Clear
              </button>
            </>
          )}
          {collapsed ? <ChevronDown size={13} color="var(--text-dim)" /> : <ChevronUp size={13} color="var(--text-dim)" />}
        </div>
      </div>

      {!collapsed && (
        <>
          {/* Progress Bar (when active/completed) */}
          {currentJob && showProgress && (
            <div
              style={{
                padding: '6px 12px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                backgroundColor: 'var(--surface-input)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {currentJob.engine && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '0.66rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      <Cpu size={10} color="var(--primary)" />
                      {currentJob.engine.split(' ').slice(0, 2).join(' ')}
                    </span>
                  )}
                  {currentJob.targetFps && (
                    <span style={{ fontSize: '0.66rem', fontWeight: 800, color: 'var(--primary)', fontFamily: "'JetBrains Mono', monospace" }}>
                      <Zap size={9} style={{ display: 'inline', marginRight: '1px' }} />
                      {currentJob.targetFps} FPS
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {currentJob.timeTaken && (
                    <span style={{ fontSize: '0.66rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '2px', fontFamily: "'JetBrains Mono', monospace" }}>
                      <Clock size={9} /> {currentJob.timeTaken}s
                    </span>
                  )}
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      color: status === 'completed' ? 'var(--success)' : status === 'failed' ? 'var(--danger)' : 'var(--primary)',
                      fontFamily: "'JetBrains Mono', monospace"
                    }}
                  >
                    {progress}%
                  </span>
                </div>
              </div>

              <div style={{ width: '100%', height: '3px', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    borderRadius: '2px',
                    background: status === 'completed' ? 'var(--success)' : status === 'failed' ? 'var(--danger)' : 'var(--accent-gradient)',
                    width: `${progress}%`,
                    transition: 'width 0.4s ease'
                  }}
                />
              </div>
            </div>
          )}

          {/* Generous Height Terminal Log Stream */}
          <div
            ref={logContainerRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 30;
              setAutoScroll(atBottom);
            }}
            style={{
              height: '195px',
              minHeight: '170px',
              maxHeight: '260px',
              overflowY: 'auto',
              padding: '8px 12px',
              backgroundColor: 'var(--terminal-bg)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1px'
            }}
          >
            {displayedLogs.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '6px', color: 'var(--text-dim)' }}>
                <span style={{ fontSize: '0.72rem', fontFamily: "'JetBrains Mono', monospace" }}>
                  Telemetry stream ready • GPU standing by
                </span>
              </div>
            ) : (
              displayedLogs.map((log, idx) => renderColoredLog(log, idx))
            )}
          </div>
        </>
      )}
    </div>
  );
};
