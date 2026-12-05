import React, { useState, useEffect, useRef } from 'react';
import { Folder, FolderOpen, Trash2, Check, HardDrive, X, ArrowUp, ChevronRight, Home, Download, Monitor, FolderInput, ExternalLink } from 'lucide-react';

interface BrowseResponse {
  currentPath: string;
  parentPath: string | null;
  folders: string[];
}

interface SystemPaths {
  default: string;
  videos: string;
  downloads: string;
  desktop: string;
  documents: string;
  drives: string[];
}

export const OutputSettingsCard: React.FC = () => {
  const [outputDirectory, setOutputDirectory] = useState<string>('');
  const [inputVal, setInputVal] = useState<string>('');
  const [cacheSizeMb, setCacheSizeMb] = useState<string>('0.0');
  const [isCleaning, setIsCleaning] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [showExplorer, setShowExplorer] = useState<boolean>(false);
  const [currentBrowsePath, setCurrentBrowsePath] = useState<string>('');
  const [parentPath, setParentPath] = useState<string | null>(null);
  const [folderList, setFolderList] = useState<string[]>([]);
  const [isBrowsing, setIsBrowsing] = useState<boolean>(false);
  const [systemPaths, setSystemPaths] = useState<SystemPaths | null>(null);

  const hasInitializedInputRef = useRef<boolean>(false);
  const isEditingRef = useRef<boolean>(false);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        const dir = data.outputDirectory || '';
        setOutputDirectory(dir);
        if (!hasInitializedInputRef.current || !isEditingRef.current) {
          setInputVal(dir);
          hasInitializedInputRef.current = true;
        }
        setCacheSizeMb(data.cacheSizeMb || '0.0');
      }
    } catch {}
  };

  useEffect(() => {
    fetchSettings();
    const interval = setInterval(fetchSettings, 8000);
    return () => clearInterval(interval);
  }, []);

  const browseToPath = async (targetPath: string) => {
    setIsBrowsing(true);
    try {
      const res = await fetch(`/api/browse-dir?path=${encodeURIComponent(targetPath)}`);
      if (res.ok) {
        const data: BrowseResponse = await res.json();
        setCurrentBrowsePath(data.currentPath);
        setParentPath(data.parentPath);
        setFolderList(data.folders);
      }
    } catch {}
    setIsBrowsing(false);
  };

  const openFolderModal = async () => {
    setShowExplorer(true);
    try {
      const res = await fetch('/api/system-paths');
      if (res.ok) {
        const paths: SystemPaths = await res.json();
        setSystemPaths(paths);
      }
    } catch {}
    browseToPath(outputDirectory || 'D:\\');
  };

  const handleSelectCurrentFolder = async () => {
    if (!currentBrowsePath) return;
    await handleApplyPath(currentBrowsePath);
    setShowExplorer(false);
  };

  const handleApplyPath = async (pathToSave?: string) => {
    const target = pathToSave || inputVal;
    if (!target) return;
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outputDirectory: target })
      });
      if (res.ok) {
        const data = await res.json();
        const savedPath = data.outputDirectory || target;
        setOutputDirectory(savedPath);
        setInputVal(savedPath);
        isEditingRef.current = false;
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2500);
      }
    } catch {}
  };

  const handleOpenFolder = async () => {
    try {
      await fetch('/api/open-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: outputDirectory })
      });
    } catch {}
  };

  const handleCleanCache = async () => {
    setIsCleaning(true);
    try {
      const res = await fetch('/api/clean-cache', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setCacheSizeMb(data.currentCacheMb || '0.0');
      }
    } catch {}
    setIsCleaning(false);
  };

  const cacheIsLarge = parseFloat(cacheSizeMb) > 100;

  return (
    <>
      <div
        className="workstation-panel"
        style={{
          padding: '7px 11px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px'
        }}
      >
        {/* Header Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <FolderInput size={13} color="var(--primary)" />
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text)' }}>
              Output Location
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                fontSize: '0.7rem',
                color: cacheIsLarge ? 'var(--danger)' : 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 600
              }}
              title="Temporary video frame cache size"
            >
              <HardDrive size={11} />
              {cacheSizeMb} MB
            </span>
            <button
              type="button"
              onClick={handleCleanCache}
              disabled={isCleaning}
              style={{
                background: 'rgba(251, 113, 133, 0.1)',
                border: '1px solid rgba(251, 113, 133, 0.22)',
                borderRadius: '5px',
                color: 'var(--danger)',
                padding: '2px 7px',
                fontSize: '0.68rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                transition: 'all 0.15s ease'
              }}
            >
              <Trash2 size={10} />
              {isCleaning ? 'Clearing...' : 'Clear'}
            </button>
          </div>
        </div>

        {/* Path Input Row */}
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          <input
            type="text"
            value={inputVal}
            onFocus={() => { isEditingRef.current = true; }}
            onBlur={() => { if (inputVal === outputDirectory) isEditingRef.current = false; }}
            onChange={(e) => {
              isEditingRef.current = true;
              setInputVal(e.target.value);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleApplyPath()}
            placeholder="Output folder path..."
            title={`Current output destination:\n${inputVal}`}
            style={{
              flex: 1,
              padding: '6px 8px',
              borderRadius: 'var(--radius-control)',
              backgroundColor: 'var(--surface-input)',
              color: 'var(--text)',
              border: inputVal !== outputDirectory ? '1px solid var(--primary)' : '1px solid var(--border)',
              fontSize: '0.72rem',
              fontFamily: "'JetBrains Mono', monospace",
              outline: 'none',
              minWidth: 0
            }}
          />

          {inputVal !== outputDirectory ? (
            <button
              type="button"
              onClick={() => handleApplyPath()}
              className="glow-btn"
              style={{ padding: '6px 8px', fontSize: '0.7rem', whiteSpace: 'nowrap' }}
            >
              <Check size={11} /> Save
            </button>
          ) : (
            <button
              type="button"
              onClick={openFolderModal}
              className="btn-secondary"
              style={{ padding: '5px 7px', fontSize: '0.7rem', whiteSpace: 'nowrap', color: savedSuccess ? 'var(--success)' : undefined }}
              title="Browse and select folder"
            >
              {savedSuccess ? <Check size={11} color="var(--success)" /> : <Folder size={11} />}
              <span>{savedSuccess ? 'Saved' : 'Browse'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenFolder}
            className="btn-secondary"
            title="Open destination folder in Windows File Explorer"
            style={{ padding: '5px 7px', fontSize: '0.7rem', whiteSpace: 'nowrap' }}
          >
            <ExternalLink size={11} />
            <span>Open</span>
          </button>
        </div>
      </div>

      {/* Interactive In-App Folder Explorer Modal */}
      {showExplorer && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(4, 7, 17, 0.82)',
            backdropFilter: 'blur(16px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          onClick={() => setShowExplorer(false)}
        >
          <div
            className="workstation-panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '660px',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 'var(--radius-modal)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-lg)',
              backgroundColor: 'var(--surface)'
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: 'var(--surface-2)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FolderOpen size={17} color="var(--primary)" />
                <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text)' }}>
                  Select Output Destination
                </span>
              </div>
              <button type="button" onClick={() => setShowExplorer(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={17} />
              </button>
            </div>

            {/* Quick Location Shortcuts & Drives */}
            <div
              style={{
                padding: '8px 14px',
                backgroundColor: 'var(--surface-input)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                gap: '5px',
                flexWrap: 'wrap'
              }}
            >
              {systemPaths?.drives?.map((drv) => (
                <button
                  key={drv}
                  type="button"
                  onClick={() => browseToPath(drv)}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '5px',
                    background: currentBrowsePath.toUpperCase().startsWith(drv.toUpperCase()) ? 'var(--accent-gradient)' : 'rgba(255,255,255,0.06)',
                    color: '#fff',
                    border: '1px solid var(--border)',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {drv}
                </button>
              ))}
              {systemPaths?.default && (
                <button type="button" onClick={() => browseToPath(systemPaths.default)} className="btn-secondary" style={{ fontSize: '0.72rem' }}>
                  <Home size={11} /> App Outputs
                </button>
              )}
              {systemPaths?.downloads && (
                <button type="button" onClick={() => browseToPath(systemPaths.downloads)} className="btn-secondary" style={{ fontSize: '0.72rem' }}>
                  <Download size={11} /> Downloads
                </button>
              )}
              {systemPaths?.desktop && (
                <button type="button" onClick={() => browseToPath(systemPaths.desktop)} className="btn-secondary" style={{ fontSize: '0.72rem' }}>
                  <Monitor size={11} /> Desktop
                </button>
              )}
            </div>

            {/* Current Path Bar */}
            <div style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '7px', backgroundColor: 'rgba(0,0,0,0.28)', borderBottom: '1px solid var(--border)' }}>
              {parentPath && (
                <button
                  type="button"
                  onClick={() => browseToPath(parentPath)}
                  className="btn-secondary"
                  style={{ padding: '4px 9px', fontSize: '0.72rem', flexShrink: 0 }}
                >
                  <ArrowUp size={12} /> Up
                </button>
              )}
              <div style={{ flex: 1, padding: '6px 10px', borderRadius: '5px', backgroundColor: 'var(--surface-input)', color: 'var(--primary)', border: '1px solid var(--border)', fontSize: '0.74rem', fontFamily: "'JetBrains Mono', monospace", whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentBrowsePath}
              </div>
            </div>

            {/* Folder List */}
            <div style={{ height: '300px', overflowY: 'auto', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '5px', backgroundColor: 'var(--surface)' }}>
              {isBrowsing ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '8px', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                  <span className="pulse-indicator" style={{ background: 'var(--primary)' }} />
                  Loading folders...
                </div>
              ) : folderList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                  No subfolders in this directory
                </div>
              ) : (
                folderList.map((folderName) => {
                  const sep = currentBrowsePath.endsWith('\\') ? '' : '\\';
                  const fullChildPath = `${currentBrowsePath}${sep}${folderName}`;
                  return (
                    <div
                      key={folderName}
                      onClick={() => browseToPath(fullChildPath)}
                      style={{ padding: '8px 12px', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: 'var(--surface-2)', border: '1px solid var(--border)', transition: 'all 0.12s ease' }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(124,92,255,0.15)'; e.currentTarget.style.borderColor = 'var(--primary)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--surface-2)'; e.currentTarget.style.borderColor = 'var(--border)'; }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Folder size={15} color="var(--primary)" />
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text)' }}>{folderName}</span>
                      </div>
                      <ChevronRight size={14} color="var(--text-muted)" />
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Actions */}
            <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--surface-2)' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                Navigate to a folder and click <strong>Select This Folder</strong>
              </span>
              <div style={{ display: 'flex', gap: '7px' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowExplorer(false)}>
                  Cancel
                </button>
                <button type="button" className="glow-btn" onClick={handleSelectCurrentFolder} style={{ padding: '6px 18px', fontSize: '0.8rem' }}>
                  <Check size={13} /> Select This Folder
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
