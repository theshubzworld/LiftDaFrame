import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { VideoDropzone, ReusedVideoSource } from './components/VideoDropzone';
import { VideoControls } from './components/VideoControls';
import { VideoPlayerComparison } from './components/VideoPlayerComparison';
import { TelemetryDock } from './components/TelemetryDock';
import { HistoryGallery } from './components/HistoryGallery';
import { OutputSettingsCard } from './components/OutputSettingsCard';
import { ToastContainer } from './components/ToastContainer';
import { ShortcutsModal } from './components/ShortcutsModal';
import { BatchProcessingModal } from './components/BatchProcessingModal';
import { JobProgress, VideoOptions, ToastMessage, VideoEnginesStatus } from './types';
import { getCleanMediaUrl, formatHistoryTitle } from './utils/historyHelpers';

let toastIdCounter = 0;

const DEFAULT_VIDEO_OPTIONS: VideoOptions = {
  mode: 'interpolate',
  fpsEngine: 'dlssg',
  dlssgEngine: 'Auto',
  rifeModel: 'rife-v4.6',
  targetFps: 60,
  vsrEngine: 'ngx_vsr',
  rtxScale: 2,
  vsrQuality: 4,
  vsrHdr: false,
  rtxStrength: 1.0,
  rtxMode: 1,
  dlss5Style: 'natural',
  dlss5Intensity: 0.6,
  dlss5LocalTone: 0.5,
  dlss5LocalStructure: 0.5,
  dlss5SkinStrength: 0.5,
  dlss5AutoMask: true,
  dlss5Passes: 1,
  outputPreset: 'optimized'
};

export const App: React.FC = () => {
  const [serverOnline, setServerOnline] = useState<boolean>(true);
  const [gpuName, setGpuName] = useState<string>('NVIDIA RTX');
  const [videoEngines, setVideoEngines] = useState<VideoEnginesStatus>({
    rifeAvailable: true,
    ffmpegAvailable: true,
    maxineAvailable: true,
    dlss5NrAvailable: true,
    rifeModels: ['rife-v4.6', 'rife-anime', 'rife-UHD', 'rife-HD', 'rife-v4.26']
  });
  const [selectedVideoFile, setSelectedVideoFile] = useState<File | null>(null);
  const [reusedSource, setReusedSource] = useState<ReusedVideoSource | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [currentJob, setCurrentJob] = useState<JobProgress | null>(null);
  const [history, setHistory] = useState<JobProgress[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [historyCollapsed, setHistoryCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('liftdaframe_history_collapsed')
        ?? localStorage.getItem('omniscaling_history_collapsed');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  // Video options — persisted in localStorage
  const [videoOptions, setVideoOptions] = useState<VideoOptions>(() => {
    try {
      const saved = localStorage.getItem('liftdaframe_video_options')
        ?? localStorage.getItem('omniscale_video_options');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.mode) {
          return { ...DEFAULT_VIDEO_OPTIONS, ...parsed };
        }
      }
    } catch { }
    return DEFAULT_VIDEO_OPTIONS;
  });

  useEffect(() => {
    try { localStorage.setItem('liftdaframe_video_options', JSON.stringify(videoOptions)); } catch { }
  }, [videoOptions]);

  // Active SSE & poller refs for clean teardown
  const eventSourceRef = useRef<EventSource | null>(null);
  const pollerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopProgressListening = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (pollerRef.current) {
      clearInterval(pollerRef.current);
      pollerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopProgressListening();
  }, [stopProgressListening]);

  const toggleHistoryCollapsed = useCallback(() => {
    setHistoryCollapsed(prev => {
      const next = !prev;
      try { localStorage.setItem('liftdaframe_history_collapsed', String(next)); } catch {}
      return next;
    });
  }, []);

  // Toast helper
  const addToast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = `toast-${++toastIdCounter}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Server health + video engine status polling
  const refreshServerStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/status');
      if (res.ok) {
        const data = await res.json();
        setServerOnline(true);
        if (data.gpuName) setGpuName(data.gpuName);
        if (data.videoEngines) setVideoEngines(data.videoEngines);
      } else {
        setServerOnline(false);
      }
    } catch {
      setServerOnline(false);
    }
  }, []);

  useEffect(() => {
    const checkServer = refreshServerStatus;

    const fetchHistory = async () => {
      try {
        const res = await fetch('/api/history');
        if (res.ok) {
          const data: JobProgress[] = await res.json();
          setHistory(data);
          setCurrentJob(prev => {
            if (prev) return prev;
            const savedJobId = localStorage.getItem('ai_upscaler_active_job');
            if (savedJobId) {
              const found = data.find(j => j.jobId === savedJobId);
              if (found) return found;
            }
            if (data.length > 0) return data[0];
            return null;
          });
        }
      } catch { }
    };

    checkServer();
    fetchHistory();
    const interval = setInterval(checkServer, 5000);
    return () => clearInterval(interval);
  }, []);

  // Video preview URL
  useEffect(() => {
    if (selectedVideoFile) {
      const url = URL.createObjectURL(selectedVideoFile);
      setVideoPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else if (reusedSource) {
      setVideoPreviewUrl(getCleanMediaUrl(reusedSource.url));
    } else {
      setVideoPreviewUrl(null);
    }
  }, [selectedVideoFile, reusedSource]);

  const handleUseJobAsSource = useCallback((job: JobProgress) => {
    if (!job.outputUrl) return;
    setSelectedVideoFile(null);
    setReusedSource({
      url: job.outputUrl,
      name: job.outputName || job.originalName || 'remastered.mp4',
      engine: job.engine
    });
    addToast(`Loaded "${formatHistoryTitle(job.outputName || job.originalName)}" as Source Video`, 'info');
  }, [addToast]);

  // Progress SSE + fallback poller with single-fire guard
  const startProgressListening = useCallback((jobId: string) => {
    stopProgressListening();
    let finished = false;

    const handleJobFinished = (jobUpdate: JobProgress) => {
      if (finished) return;
      finished = true;
      stopProgressListening();
      setIsProcessing(false);
      setCurrentJob(jobUpdate);

      if (jobUpdate.status === 'completed') {
        try { localStorage.setItem('ai_upscaler_active_job', jobUpdate.jobId); } catch { }
        setHistory(prev => [jobUpdate, ...prev.filter(j => j.jobId !== jobUpdate.jobId)]);
        addToast(`✓ ${jobUpdate.outputName || 'Output'} ready`, 'success');
      } else if (jobUpdate.error !== 'Cancelled by user') {
        addToast(jobUpdate.error || 'Processing failed — check telemetry for details', 'error');
      }
    };

    const eventSource = new EventSource(`/api/progress/${jobId}`);
    eventSourceRef.current = eventSource;

    eventSource.onmessage = (event) => {
      if (finished) return;
      const jobUpdate: JobProgress = JSON.parse(event.data);
      setCurrentJob(jobUpdate);
      if (jobUpdate.status === 'completed' || jobUpdate.status === 'failed') {
        handleJobFinished(jobUpdate);
      }
    };

    eventSource.onerror = () => { };

    pollerRef.current = setInterval(async () => {
      if (finished) return;
      try {
        const pollRes = await fetch(`/api/job/${jobId}`);
        if (pollRes.ok) {
          const jobData: JobProgress = await pollRes.json();
          if (finished) return;
          setCurrentJob(jobData);
          if (jobData.status === 'completed' || jobData.status === 'failed') {
            handleJobFinished(jobData);
          }
        }
      } catch { }
    }, 1200);
  }, [addToast, stopProgressListening]);

  // Start video processing
  const handleStartVideoProcess = useCallback(async () => {
    if (!selectedVideoFile && !reusedSource) return;
    setIsProcessing(true);
    addToast('Starting Video AI processing on GPU...', 'info');

    const formData = new FormData();
    if (selectedVideoFile) {
      formData.append('video', selectedVideoFile);
    } else if (reusedSource) {
      formData.append('sourceUrl', reusedSource.url);
      formData.append('sourceName', reusedSource.name);
    }
    formData.append('mode', videoOptions.mode);
    formData.append('fpsEngine', videoOptions.fpsEngine || 'dlssg');
    formData.append('dlssgEngine', videoOptions.dlssgEngine || 'Auto');
    formData.append('rifeModel', videoOptions.rifeModel);
    formData.append('targetFps', videoOptions.targetFps.toString());
    formData.append('vsrEngine', videoOptions.vsrEngine || 'ngx_vsr');
    formData.append('rtxScale', (videoOptions.rtxScale ?? 2).toString());
    formData.append('vsrQuality', (videoOptions.vsrQuality ?? 4).toString());
    formData.append('vsrHdr', (videoOptions.vsrHdr ?? false) ? 'true' : 'false');
    formData.append('rtxStrength', (videoOptions.rtxStrength ?? 1.0).toString());
    formData.append('rtxMode', (videoOptions.rtxMode ?? 1).toString());
    formData.append('outputPreset', videoOptions.outputPreset || 'optimized');

    if (videoOptions.mode === 'dlss5_nr' || videoOptions.mode === 'dlss5_combined') {
      formData.append('dlss5Style', videoOptions.dlss5Style || 'natural');
      formData.append('dlss5Intensity', (videoOptions.dlss5Intensity ?? 0.6).toString());
      formData.append('dlss5LocalTone', (videoOptions.dlss5LocalTone ?? 0.5).toString());
      formData.append('dlss5LocalStructure', (videoOptions.dlss5LocalStructure ?? 0.5).toString());
      formData.append('dlss5SkinStrength', (videoOptions.dlss5SkinStrength ?? 0.5).toString());
      formData.append('dlss5AutoMask', (videoOptions.dlss5AutoMask ?? true) ? 'true' : 'false');
      formData.append('dlss5Passes', (videoOptions.dlss5Passes ?? 1).toString());
    }

    try {
      const res = await fetch('/api/video-process', { method: 'POST', body: formData });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch {
        throw new Error(`Server returned non-JSON response (${res.status}).`);
      }
      if (!res.ok) throw new Error(data?.error || 'Video processing failed to start');

      setCurrentJob(data.job);
      startProgressListening(data.jobId);
    } catch (err: any) {
      addToast(`Video Error: ${err.message}`, 'error');
      setIsProcessing(false);
    }
  }, [selectedVideoFile, reusedSource, videoOptions, addToast, startProgressListening]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if ((e.ctrlKey && e.key.toLowerCase() === 'b') || (e.altKey && e.key.toLowerCase() === 'h')) {
        e.preventDefault();
        toggleHistoryCollapsed();
      } else if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!isProcessing && currentJob?.outputUrl) {
          handleUseJobAsSource(currentJob);
        }
      } else if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        setShortcutsOpen(true);
      } else if (e.key === 'Escape') {
        setShortcutsOpen(false);
        setBatchOpen(false);
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        if (!isProcessing && (selectedVideoFile || reusedSource) && serverOnline) {
          handleStartVideoProcess();
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'o' || e.key === 'O')) {
        e.preventDefault();
        const fileInput = document.getElementById('studio-video-file-input') as HTMLInputElement | null;
        fileInput?.click();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        if (currentJob?.outputUrl) {
          const a = document.createElement('a');
          a.href = currentJob.outputUrl;
          a.download = currentJob.outputName || 'remastered-video.mp4';
          a.click();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isProcessing, selectedVideoFile, reusedSource, serverOnline, currentJob, toggleHistoryCollapsed, handleStartVideoProcess, handleUseJobAsSource]);

  const handleResetProcessing = async () => {
    stopProgressListening();
    setIsProcessing(false);
    if (currentJob?.jobId) {
      try {
        await fetch(`/api/job/${currentJob.jobId}/cancel`, { method: 'POST' });
        addToast('Processing cancelled and GPU resources released', 'info');
      } catch (err) {
        console.warn('Failed to send cancel request to server:', err);
      }
    }
  };

  const handleSelectHistoryJob = (job: JobProgress) => {
    setCurrentJob(job);
    try { localStorage.setItem('ai_upscaler_active_job', job.jobId); } catch { }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      await fetch(`/api/history/${jobId}`, { method: 'DELETE' });
      setHistory(prev => prev.filter(j => j.jobId !== jobId));
      if (currentJob?.jobId === jobId) setCurrentJob(null);
      addToast('Entry removed from history', 'info');
    } catch {
      addToast('Failed to delete history entry', 'error');
    }
  };

  const handleClearHistory = async () => {
    try {
      await fetch('/api/history', { method: 'DELETE' });
      setHistory([]);
      if (currentJob) setCurrentJob(null);
      addToast('History cleared', 'info');
    } catch {
      addToast('Failed to clear history', 'error');
    }
  };

  const activeEngineCount =
    (videoEngines.rifeAvailable ? 1 : 0) +
    (videoEngines.maxineAvailable ? 1 : 0) +
    (videoEngines.dlss5NrAvailable ? 1 : 0) +
    (videoEngines.ngxVsrAvailable ? 1 : 0) +
    (videoEngines.dlssgAvailable ? 1 : 0);

  const canStart = !isProcessing && serverOnline && (!!selectedVideoFile || !!reusedSource);

  return (
    <div className="app-container">
      <Header
        serverOnline={serverOnline}
        gpuName={gpuName}
        engineCount={activeEngineCount || 3}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenBatchModal={() => setBatchOpen(true)}
        onToggleHistoryDrawer={toggleHistoryCollapsed}
        historyCount={history.length}
      />

      {/* 3-Zone Workstation Grid */}
      <main className={`studio-grid ${historyCollapsed ? 'history-collapsed' : ''}`}>
        {/* ── Zone 1: Left Rail (Controls) ── */}
        <div className="controls-column">
          <OutputSettingsCard />

          <VideoDropzone
            selectedFile={selectedVideoFile}
            reusedSource={reusedSource}
            onFileSelected={setSelectedVideoFile}
            onClearReusedSource={() => setReusedSource(null)}
            previewUrl={videoPreviewUrl}
          />
          <VideoControls
            options={videoOptions}
            setOptions={setVideoOptions}
            onStartProcess={handleStartVideoProcess}
            onResetProcessing={handleResetProcessing}
            isProcessing={isProcessing}
            disabled={!canStart}
            videoEngines={videoEngines}
            onRefreshEngines={refreshServerStatus}
          />
        </div>

        {/* ── Zone 2: Center (Hero Viewer + Telemetry) ── */}
        <div className="viewer-column">
          {currentJob && currentJob.status === 'completed' && currentJob.outputUrl ? (
            <VideoPlayerComparison
              key={currentJob.jobId}
              originalUrl={currentJob.inputUrl || ''}
              outputUrl={currentJob.outputUrl}
              outputName={currentJob.outputName}
              targetFps={currentJob.targetFps}
              engine={currentJob.engine}
              onUseAsSource={() => handleUseJobAsSource(currentJob)}
              onExportPresetComplete={(exportedJob, summary) => {
                setHistory(prev => [exportedJob, ...prev.filter(j => j.jobId !== exportedJob.jobId)]);
                addToast(`✓ ${summary}`, 'success');
              }}
              onExportError={(msg) => addToast(`Export failed: ${msg}`, 'error')}
            />
          ) : (
            <div
              className="workstation-panel"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flex: 1,
                minHeight: '340px',
                gap: '16px',
                textAlign: 'center',
                padding: '32px 24px',
                backgroundColor: 'var(--canvas-bg)',
                borderColor: 'var(--border)'
              }}
            >
              <img
                src="/icons/liftdaframe-mark.svg"
                alt="LiftDaFrame"
                style={{
                  width: '62px',
                  height: '62px',
                  objectFit: 'contain',
                  display: 'block'
                }}
              />
              <div>
                <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#f1f3f5', letterSpacing: '-0.3px', marginBottom: '6px' }}>
                  LiftDa<span style={{ color: '#a78bfa' }}>Frame</span> Cinema Stage
                </div>
                <p style={{ fontSize: '0.79rem', color: '#9aa0ac', maxWidth: '400px', lineHeight: 1.55 }}>
                  Drop a video or GIF on the left rail to synthesize smooth 60 / 120 FPS motion, upscale to 4K via RTX Tensor Cores, or run DLSS 5 Neural Rendering — 100% locally.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {['RIFE 60/120 FPS', 'RTX VSR 4K', 'DLSS 5 NR', 'Dual AI Pipeline', 'Zero Audio Drift'].map(tag => (
                  <span
                    key={tag}
                    className="mono"
                    style={{
                      fontSize: '0.67rem',
                      padding: '3px 8px',
                      borderRadius: '5px',
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.11)',
                      color: '#cbd5e1',
                      fontWeight: 600
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Telemetry Dock */}
          <TelemetryDock currentJob={currentJob} />
        </div>

        {/* ── Zone 3: Right Rail (History) ── */}
        <div className="history-column">
          <HistoryGallery
            history={history}
            onSelectJob={handleSelectHistoryJob}
            onUseAsSource={handleUseJobAsSource}
            onDeleteJob={handleDeleteJob}
            onClearAll={handleClearHistory}
            isCollapsed={historyCollapsed}
            onCollapse={() => {
              setHistoryCollapsed(true);
              try { localStorage.setItem('liftdaframe_history_collapsed', 'true'); } catch {}
            }}
            onExpand={() => {
              setHistoryCollapsed(false);
              try { localStorage.setItem('liftdaframe_history_collapsed', 'false'); } catch {}
            }}
          />
        </div>
      </main>

      {/* Modals */}
      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <BatchProcessingModal
        isOpen={batchOpen}
        onClose={() => setBatchOpen(false)}
        currentOptions={videoOptions}
        onBatchJobComplete={(batchJob: JobProgress) => {
          if (batchJob) {
            setHistory(prev => [batchJob, ...prev.filter(j => j.jobId !== batchJob.jobId)]);
            addToast(`Batch video completed: ${batchJob.outputName || 'Result saved'}`, 'success');
          }
        }}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
