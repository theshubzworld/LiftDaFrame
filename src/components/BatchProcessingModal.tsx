import React, { useState, useRef, useEffect } from 'react';
import { X, Layers, Play, Trash2, UploadCloud, Loader2, RotateCcw } from 'lucide-react';
import { BatchJobItem, VideoOptions, JobProgress, OutputPreset } from '../types';
import { RIFE_MODELS, OUTPUT_PRESETS } from './VideoControls';

interface BatchProcessingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentOptions: VideoOptions;
  onBatchJobComplete?: (job: JobProgress) => void;
}

export const BatchProcessingModal: React.FC<BatchProcessingModalProps> = ({
  isOpen,
  onClose,
  currentOptions,
  onBatchJobComplete
}) => {
  const [items, setItems] = useState<BatchJobItem[]>([]);
  const [isProcessingBatch, setIsProcessingBatch] = useState<boolean>(false);
  const [activeItemIndex, setActiveItemIndex] = useState<number>(-1);
  const [batchMode, setBatchMode] = useState<VideoOptions['mode']>(currentOptions.mode);
  const [batchFpsEngine, setBatchFpsEngine] = useState<'dlssg' | 'rife'>(currentOptions.fpsEngine || 'dlssg');
  const [batchVsrEngine, setBatchVsrEngine] = useState<'ngx_vsr' | 'maxine'>(currentOptions.vsrEngine || 'ngx_vsr');
  const [batchFps, setBatchFps] = useState<number>(currentOptions.targetFps || 60);
  const [batchRtxScale, setBatchRtxScale] = useState<1 | 1.5 | 2 | 3 | 4>(currentOptions.rtxScale || 2);
  const [batchRifeModel, setBatchRifeModel] = useState<string>(currentOptions.rifeModel || 'rife-v4.6');
  const [batchOutputPreset, setBatchOutputPreset] = useState<OutputPreset>(currentOptions.outputPreset || 'optimized');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortBatchRef = useRef<boolean>(false);
  const activeJobIdRef = useRef<string | null>(null);
  const itemsRef = useRef<BatchJobItem[]>([]);
  itemsRef.current = items;

  // Cleanup all object URLs on unmount
  useEffect(() => {
    return () => {
      itemsRef.current.forEach(item => {
        try { URL.revokeObjectURL(item.previewUrl); } catch {}
      });
    };
  }, []);

  if (!isOpen) return null;

  const handleAddFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const newItems: BatchJobItem[] = Array.from(e.target.files)
      .filter(file => file.type.startsWith('video/') || /\.(mp4|mkv|mov|webm|avi|gif)$/i.test(file.name))
      .map((file, idx) => ({
        id: `batch-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        file,
        name: file.name,
        size: file.size,
        previewUrl: URL.createObjectURL(file),
        status: 'queued',
        progress: 0
      }));
    setItems(prev => [...prev, ...newItems]);
    e.target.value = '';
  };

  const handleRemoveItem = (id: string) => {
    setItems(prev => {
      const target = prev.find(item => item.id === id);
      if (target) {
        try { URL.revokeObjectURL(target.previewUrl); } catch {}
      }
      return prev.filter(item => item.id !== id);
    });
  };

  const handleClearAll = () => {
    if (isProcessingBatch) return;
    items.forEach(item => {
      try { URL.revokeObjectURL(item.previewUrl); } catch {}
    });
    setItems([]);
    setActiveItemIndex(-1);
  };

  const handleStopBatch = async () => {
    abortBatchRef.current = true;
    if (activeJobIdRef.current) {
      try {
        await fetch(`/api/job/${activeJobIdRef.current}/cancel`, { method: 'POST' });
      } catch {}
    }
  };

  const handleStartBatch = async () => {
    if (items.length === 0 || isProcessingBatch) return;
    setIsProcessingBatch(true);
    abortBatchRef.current = false;

    for (let i = 0; i < items.length; i++) {
      if (abortBatchRef.current) break;
      if (items[i].status === 'completed') continue;

      setActiveItemIndex(i);
      setItems(prev => prev.map((item, idx) => idx === i ? { ...item, status: 'processing', progress: 5, error: undefined } : item));

      const item = items[i];
      const formData = new FormData();
      formData.append('video', item.file);
      formData.append('mode', batchMode);
      formData.append('fpsEngine', batchFpsEngine);
      formData.append('dlssgEngine', currentOptions.dlssgEngine || 'Auto');
      formData.append('rifeModel', batchRifeModel);
      formData.append('targetFps', batchFps.toString());
      formData.append('vsrEngine', batchVsrEngine);
      formData.append('rtxScale', batchRtxScale.toString());
      formData.append('vsrQuality', (currentOptions.vsrQuality ?? 4).toString());
      formData.append('vsrHdr', (currentOptions.vsrHdr ?? false) ? 'true' : 'false');
      formData.append('rtxStrength', (currentOptions.rtxStrength ?? 1.0).toString());
      formData.append('rtxMode', (currentOptions.rtxMode ?? 1).toString());
      formData.append('outputPreset', batchOutputPreset);

      if (batchMode === 'dlss5_nr' || batchMode === 'dlss5_combined') {
        formData.append('dlss5Style', currentOptions.dlss5Style || 'natural');
        formData.append('dlss5Intensity', (currentOptions.dlss5Intensity ?? 0.6).toString());
        formData.append('dlss5LocalTone', (currentOptions.dlss5LocalTone ?? 0.5).toString());
        formData.append('dlss5LocalStructure', (currentOptions.dlss5LocalStructure ?? 0.5).toString());
        formData.append('dlss5SkinStrength', (currentOptions.dlss5SkinStrength ?? 0.5).toString());
        formData.append('dlss5AutoMask', (currentOptions.dlss5AutoMask ?? true) ? 'true' : 'false');
        formData.append('dlss5Passes', (currentOptions.dlss5Passes ?? 1).toString());
      }

      try {
        const res = await fetch('/api/video-process', {
          method: 'POST',
          body: formData
        });

        if (!res.ok) {
          throw new Error(`Server returned error ${res.status}`);
        }

        const data = await res.json();
        const jobId: string = data.jobId;
        activeJobIdRef.current = jobId;

        await new Promise<void>((resolve, reject) => {
          const interval = setInterval(async () => {
            if (abortBatchRef.current) {
              clearInterval(interval);
              resolve();
              return;
            }
            try {
              const pollRes = await fetch(`/api/job/${jobId}`);
              if (pollRes.ok) {
                const jobData: JobProgress = await pollRes.json();
                setItems(prev => prev.map((it, idx) => idx === i ? { ...it, progress: jobData.progress || 10 } : it));

                if (jobData.status === 'completed') {
                  clearInterval(interval);
                  setItems(prev => prev.map((it, idx) => idx === i ? {
                    ...it,
                    status: 'completed',
                    progress: 100,
                    outputUrl: jobData.outputUrl,
                    outputName: jobData.outputName,
                    timeTaken: jobData.timeTaken
                  } : it));
                  if (onBatchJobComplete) onBatchJobComplete(jobData);
                  resolve();
                } else if (jobData.status === 'failed') {
                  clearInterval(interval);
                  setItems(prev => prev.map((it, idx) => idx === i ? { ...it, status: 'failed', error: jobData.error || 'Failed' } : it));
                  resolve();
                }
              }
            } catch (err) {
              clearInterval(interval);
              reject(err);
            }
          }, 1000);
        });

      } catch (err: any) {
        setItems(prev => prev.map((it, idx) => idx === i ? { ...it, status: 'failed', error: err.message } : it));
      } finally {
        activeJobIdRef.current = null;
      }
    }

    setIsProcessingBatch(false);
    setActiveItemIndex(-1);
  };

  const completedCount = items.filter(it => it.status === 'completed').length;
  const failedCount = items.filter(it => it.status === 'failed').length;
  const showFpsOptions = batchMode === 'interpolate' || batchMode === 'combined' || batchMode === 'dlss5_combined';
  const showVSRScale = batchMode === 'rtx_vsr' || batchMode === 'combined';

  return (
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
      onClick={onClose}
    >
      <div
        className="workstation-panel"
        style={{
          width: '100%',
          maxWidth: '760px',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 'var(--radius-modal)',
          backgroundColor: 'var(--surface)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: 'var(--surface-2)'
          }}
        >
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
              <Layers size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)' }}>
                Batch Video AI Queue
              </h3>
              <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Process multiple videos sequentially on your local GPU
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Global Batch Video Options */}
        <div
          style={{
            padding: '12px 22px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: 'var(--surface-input)',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {/* Mode Select */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>Mode:</span>
              <select
                value={batchMode}
                onChange={(e) => setBatchMode(e.target.value as VideoOptions['mode'])}
                disabled={isProcessingBatch}
                style={{
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                  padding: '4px 8px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  outline: 'none'
                }}
              >
                <option value="interpolate">RIFE Frame Synthesis</option>
                <option value="rtx_vsr">RTX Super Resolution (VSR)</option>
                <option value="combined">Dual AI (RIFE FPS → RTX VSR)</option>
                <option value="dlss5_nr">DLSS 5 Neural Rendering</option>
                <option value="dlss5_combined">Dual AI (RIFE FPS → DLSS 5 NR)</option>
              </select>
            </div>

            {/* FPS Generator & Target FPS */}
            {showFpsOptions && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>FPS Gen:</span>
                  <select
                    value={batchFpsEngine}
                    onChange={(e) => setBatchFpsEngine(e.target.value as 'dlssg' | 'rife')}
                    disabled={isProcessingBatch}
                    style={{
                      background: 'var(--surface)',
                      color: 'var(--text)',
                      border: '1px solid var(--border)',
                      borderRadius: '6px',
                      padding: '4px 8px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      outline: 'none'
                    }}
                  >
                    <option value="dlssg">⚡ DLSS Frame Gen (NVOF)</option>
                    <option value="rife">🎞️ RIFE Optical Flow</option>
                  </select>
                </div>

                {batchFpsEngine === 'rife' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>Model:</span>
                    <select
                      value={batchRifeModel}
                      onChange={(e) => setBatchRifeModel(e.target.value)}
                      disabled={isProcessingBatch}
                      style={{
                        background: 'var(--surface)',
                        color: 'var(--text)',
                        border: '1px solid var(--border)',
                        borderRadius: '6px',
                        padding: '4px 8px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        outline: 'none'
                      }}
                    >
                      {RIFE_MODELS.map(m => (
                        <option key={m.id} value={m.id}>{m.id}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>FPS:</span>
                  {(batchFpsEngine === 'dlssg' ? [60, 120, 240] : [60, 120]).map(fps => (
                    <button
                      key={fps}
                      type="button"
                      onClick={() => setBatchFps(fps)}
                      disabled={isProcessingBatch}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '5px',
                        border: batchFps === fps ? '1px solid var(--primary)' : '1px solid var(--border)',
                        background: batchFps === fps ? 'var(--accent-gradient)' : 'var(--surface)',
                        color: batchFps === fps ? '#ffffff' : 'var(--text-muted)',
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {fps}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* RTX VSR Engine & Scale */}
            {showVSRScale && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>VSR:</span>
                  <select
                    value={batchVsrEngine}
                    onChange={(e) => setBatchVsrEngine(e.target.value as 'ngx_vsr' | 'maxine')}
                    disabled={isProcessingBatch}
                    style={{
                      background: 'var(--surface)',
                      color: 'var(--text)',
                      border: '1px solid var(--border)',
                      borderRadius: '6px',
                      padding: '4px 8px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      outline: 'none'
                    }}
                  >
                    <option value="ngx_vsr">🚀 NGX VSR v1.1</option>
                    <option value="maxine">⚡ Maxine VSR</option>
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {(batchVsrEngine === 'ngx_vsr'
                    ? ([1.5, 2, 3, 4] as Array<1.5 | 2 | 3 | 4>)
                    : ([1.5, 2, 4] as Array<1.5 | 2 | 3 | 4>)
                  ).map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setBatchRtxScale(s)}
                      disabled={isProcessingBatch}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '5px',
                        border: batchRtxScale === s ? '1px solid var(--cyan)' : '1px solid var(--border)',
                        background: batchRtxScale === s ? 'rgba(34,211,238,0.18)' : 'var(--surface)',
                        color: batchRtxScale === s ? 'var(--cyan)' : 'var(--text-muted)',
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {s}X
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Output Delivery Preset */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>Output:</span>
              <select
                value={batchOutputPreset}
                onChange={(e) => setBatchOutputPreset(e.target.value as OutputPreset)}
                disabled={isProcessingBatch}
                style={{
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                  padding: '4px 8px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  outline: 'none'
                }}
              >
                {OUTPUT_PRESETS.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.short} ({p.badge})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Action Bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="video/*,.gif,.mkv,.mov,.webm,.avi"
              onChange={handleAddFiles}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessingBatch}
            >
              <UploadCloud size={14} /> Add Videos
            </button>
            {items.length > 0 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleClearAll}
                disabled={isProcessingBatch}
                style={{ color: 'var(--danger)' }}
              >
                <Trash2 size={14} /> Clear
              </button>
            )}
          </div>
        </div>

        {/* Queue List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 22px', display: 'flex', flexDirection: 'column', gap: '8px', minHeight: '260px' }}>
          {items.length === 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '48px 16px',
                border: '1.5px dashed var(--border-strong)',
                borderRadius: '12px',
                cursor: 'pointer',
                backgroundColor: 'var(--surface-input)'
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadCloud size={36} color="var(--primary)" style={{ marginBottom: '10px' }} />
              <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>
                Select multiple videos to batch process
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                Supports MP4, MKV, MOV, WEBM, AVI & GIF
              </div>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  backgroundColor: idx === activeItemIndex ? 'rgba(124, 92, 255, 0.08)' : 'var(--surface-2)',
                  border: idx === activeItemIndex ? '1px solid var(--primary)' : '1px solid var(--border)',
                  transition: 'all 0.15s ease'
                }}
              >
                {/* Thumbnail */}
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '6px',
                    overflow: 'hidden',
                    backgroundColor: '#000',
                    flexShrink: 0,
                    border: '1px solid var(--border)'
                  }}
                >
                  <video src={item.previewUrl} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>

                {/* File info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '340px' }}>
                      {item.name}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                      {(item.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>

                  {/* Progress / Status */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ flex: 1, height: '4px', backgroundColor: 'var(--surface-input)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${item.progress}%`,
                          height: '100%',
                          background: item.status === 'failed' ? 'var(--danger)' : 'var(--accent-gradient)',
                          transition: 'width 0.2s ease'
                        }}
                      />
                    </div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, minWidth: '80px', textAlign: 'right', color: item.status === 'completed' ? 'var(--success)' : item.status === 'failed' ? 'var(--danger)' : 'var(--text-muted)' }}>
                      {item.status === 'completed' ? `✓ ${item.timeTaken || 1}s` : item.status === 'failed' ? (item.error || 'Failed') : item.status === 'processing' ? `${item.progress}%` : 'Queued'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                {!isProcessingBatch && (
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '4px' }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: 'var(--surface-2)'
          }}
        >
          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
            {items.length > 0 ? (
              <span>
                <strong>{items.length}</strong> videos in queue • <strong>{completedCount}</strong> completed {failedCount > 0 && `• ${failedCount} failed`}
              </span>
            ) : (
              'Queue is currently empty'
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            {isProcessingBatch && (
              <button
                type="button"
                onClick={handleStopBatch}
                style={{
                  padding: '8px 14px',
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: 'rgba(251,113,133,0.12)',
                  color: 'var(--danger)',
                  border: '1px solid rgba(251,113,133,0.3)',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                <RotateCcw size={13} /> Stop Batch
              </button>
            )}
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isProcessingBatch}
            >
              Close
            </button>
            <button
              type="button"
              className="glow-btn"
              onClick={handleStartBatch}
              disabled={items.length === 0 || isProcessingBatch || completedCount === items.length}
              style={{ padding: '8px 22px', fontSize: '0.86rem' }}
            >
              {isProcessingBatch ? (
                <>
                  <Loader2 size={16} className="spinner" />
                  <span>Processing Queue...</span>
                </>
              ) : (
                <>
                  <Play size={15} fill="white" />
                  <span>Start Video Batch</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
