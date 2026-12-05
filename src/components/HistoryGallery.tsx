import React, { useState, useEffect, memo } from 'react';
import {
  History,
  Download,
  Eye,
  Clock,
  Zap,
  Sparkles,
  Trash2,
  X,
  LayoutList,
  LayoutGrid,
  Search,
  Play,
  Video,
  PanelRightClose,
  PanelRightOpen,
  Repeat
} from 'lucide-react';
import { JobProgress } from '../types';
import {
  formatHistoryTitle,
  getCleanMediaUrl,
  getMediaThumbnailUrl,
  getRelativeTime
} from '../utils/historyHelpers';

/* ─── Large Workstation Card Component ─── */
const HistoryCardItem = memo(({
  job,
  onSelectJob,
  onUseAsSource,
  onDeleteJob
}: {
  job: JobProgress;
  onSelectJob: (job: JobProgress) => void;
  onUseAsSource?: (job: JobProgress) => void;
  onDeleteJob?: (jobId: string) => void;
}) => {
  const thumbUrl = getMediaThumbnailUrl(job);
  const cleanOutputUrl = getCleanMediaUrl(job.outputUrl);
  const displayName = formatHistoryTitle(job.outputName || job.originalName);
  const relativeTime = getRelativeTime(job.jobId);

  const [imgSrc, setImgSrc] = useState<string>(thumbUrl);
  const [hasError, setHasError] = useState<boolean>(false);

  useEffect(() => {
    setImgSrc(thumbUrl);
    setHasError(false);
  }, [thumbUrl]);

  const badgeLabel = job.targetFps ? `${job.targetFps} FPS` : 'REMASTERED';

  return (
    <div
      className="history-media-card"
      onClick={() => onSelectJob(job)}
    >
      {/* 16:9 Large Media Preview Container with Ambient Backdrop */}
      <div className="history-card-preview-wrap">
        {!hasError && imgSrc ? (
          <>
            <img
              src={imgSrc}
              alt=""
              aria-hidden="true"
              className="history-preview-blur-bg"
            />
            <img
              src={imgSrc}
              alt={displayName}
              loading="lazy"
              decoding="async"
              onError={() => setHasError(true)}
              className="history-card-img"
            />
          </>
        ) : cleanOutputUrl ? (
          <>
            <video
              src={`${cleanOutputUrl}#t=0.5`}
              preload="metadata"
              muted
              playsInline
              className="history-preview-blur-bg"
              aria-hidden="true"
            />
            <video
              src={`${cleanOutputUrl}#t=0.5`}
              preload="metadata"
              muted
              playsInline
              className="history-card-img"
            />
          </>
        ) : (
          <div className="history-card-fallback">
            <Video size={28} color="var(--primary)" />
            <span style={{ fontSize: '0.64rem', color: 'var(--text-dim)', marginTop: '4px' }}>
              Preview not available
            </span>
          </div>
        )}

        {/* Top Floating Badges */}
        <div className="history-card-badges-top">
          <span className="history-badge-type video-type">
            <Video size={9} /> VIDEO
          </span>
          <span className="history-badge-scale">
            {badgeLabel}
          </span>
        </div>

        {/* Delete Quick Action */}
        {onDeleteJob && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteJob(job.jobId);
            }}
            className="history-card-del-btn"
            title="Remove from history"
          >
            <X size={11} />
          </button>
        )}

        {/* Play Icon Indicator */}
        {!hasError && (
          <div className="history-card-play-overlay">
            <div className="history-play-icon-bubble">
              <Play size={15} fill="currentColor" />
            </div>
          </div>
        )}

        {/* Hover Inspect Indicator */}
        <div className="history-card-hover-overlay">
          <span className="history-hover-label">
            <Eye size={12} /> Click to Inspect
          </span>
        </div>

        {/* Bottom Preview Overlay (Time & Relative timestamp) */}
        <div className="history-card-preview-footer">
          {job.timeTaken ? (
            <span className="history-pill-metric">
              <Clock size={9} /> {job.timeTaken}s
            </span>
          ) : <span />}
          {relativeTime && (
            <span className="history-pill-ago">
              {relativeTime}
            </span>
          )}
        </div>
      </div>

      {/* Card Info & Actions Body */}
      <div className="history-card-body">
        <div className="history-card-title-row">
          <span className="history-card-title" title={displayName}>
            {displayName}
          </span>
        </div>

        <div className="history-card-meta-row">
          <span className="history-card-engine-tag">
            <Zap size={10} />
            {job.engine || 'RIFE (v4.6)'}
          </span>
          <span className="history-card-status-dot">
            Ready
          </span>
        </div>

        {/* Action Buttons */}
        <div className="history-card-actions">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectJob(job);
            }}
            className="history-card-view-btn"
            title="Open in studio workspace"
          >
            <Eye size={12} /> Inspect
          </button>

          {onUseAsSource && job.outputUrl && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUseAsSource(job);
              }}
              className="history-card-view-btn"
              style={{
                color: 'var(--cyan)',
                borderColor: 'rgba(34, 211, 238, 0.3)',
                background: 'rgba(34, 211, 238, 0.1)'
              }}
              title="Use this rendered video as Source Video for another AI pass"
            >
              <Repeat size={11} /> Use as Source
            </button>
          )}

          {job.outputUrl && (
            <a
              href={cleanOutputUrl}
              download={job.outputName || 'remastered.mp4'}
              onClick={(e) => e.stopPropagation()}
              className="history-card-download-btn"
              title="Download rendered video"
            >
              <Download size={13} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
});

/* ─── Compact Row Item Component (for List View) ─── */
const HistoryRowItem = memo(({
  job,
  onSelectJob,
  onUseAsSource,
  onDeleteJob
}: {
  job: JobProgress;
  onSelectJob: (job: JobProgress) => void;
  onUseAsSource?: (job: JobProgress) => void;
  onDeleteJob?: (jobId: string) => void;
}) => {
  const thumbUrl = getMediaThumbnailUrl(job);
  const cleanOutputUrl = getCleanMediaUrl(job.outputUrl);
  const displayName = formatHistoryTitle(job.outputName || job.originalName);
  const relativeTime = getRelativeTime(job.jobId);

  const [imgSrc, setImgSrc] = useState<string>(thumbUrl);
  const [hasError, setHasError] = useState<boolean>(false);

  useEffect(() => {
    setImgSrc(thumbUrl);
    setHasError(false);
  }, [thumbUrl]);

  return (
    <div
      className="history-item-row"
      onClick={() => onSelectJob(job)}
    >
      {/* 58x58 Video Thumbnail */}
      <div className="history-thumb-box">
        {!hasError && imgSrc ? (
          <>
            <img
              src={imgSrc}
              alt=""
              aria-hidden="true"
              className="history-thumb-blur-bg"
            />
            <img
              src={imgSrc}
              alt={displayName}
              loading="lazy"
              decoding="async"
              onError={() => setHasError(true)}
              className="history-thumb-media"
            />
          </>
        ) : cleanOutputUrl ? (
          <video
            src={`${cleanOutputUrl}#t=0.5`}
            preload="metadata"
            muted
            playsInline
            className="history-thumb-media"
          />
        ) : (
          <div className="history-thumb-fallback">
            <Video size={16} color="var(--primary)" />
          </div>
        )}

        {!hasError && (
          <div className="history-row-play-icon">
            <Play size={9} fill="currentColor" />
          </div>
        )}

        {job.targetFps && (
          <span className="history-thumb-badge">
            {job.targetFps}F
          </span>
        )}
      </div>

      {/* Metadata */}
      <div className="history-meta-col">
        <span className="history-title-text" title={displayName}>
          {displayName}
        </span>
        <div className="history-subline">
          <span className="history-engine-tag">
            <Zap size={9} />
            {job.engine?.split(' ')[0] || 'RIFE'}
          </span>
          {job.timeTaken && (
            <span className="history-time-tag">
              <Clock size={8} /> {job.timeTaken}s
            </span>
          )}
          {relativeTime && (
            <span style={{ fontSize: '0.6rem', color: 'var(--text-dim)', marginLeft: 'auto' }}>
              {relativeTime}
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="history-actions-row">
        {onUseAsSource && job.outputUrl && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUseAsSource(job);
            }}
            className="history-view-btn"
            style={{
              color: 'var(--cyan)',
              borderColor: 'rgba(34, 211, 238, 0.3)',
              background: 'rgba(34, 211, 238, 0.1)'
            }}
            title="Use this rendered video as Source Video"
          >
            <Repeat size={10} /> Source
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectJob(job);
          }}
          className="history-view-btn"
          title="Open in studio workspace"
        >
          <Eye size={10} /> View
        </button>

        {job.outputUrl && (
          <a
            href={cleanOutputUrl}
            download={job.outputName || 'remastered.mp4'}
            onClick={(e) => e.stopPropagation()}
            className="history-download-btn"
            title="Download output video"
          >
            <Download size={11} />
          </a>
        )}

        {onDeleteJob && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteJob(job.jobId);
            }}
            className="history-delete-btn"
            title="Remove from history"
          >
            <X size={10} />
          </button>
        )}
      </div>
    </div>
  );
});

/* ─── Main History Gallery Dock / Drawer ─── */
export const HistoryGallery: React.FC<{
  history: JobProgress[];
  onSelectJob: (job: JobProgress) => void;
  onUseAsSource?: (job: JobProgress) => void;
  onDeleteJob?: (jobId: string) => void;
  onClearAll?: () => void;
  isCollapsed?: boolean;
  onCollapse?: () => void;
  onExpand?: () => void;
}> = ({
  history,
  onSelectJob,
  onUseAsSource,
  onDeleteJob,
  onClearAll,
  isCollapsed = false,
  onCollapse,
  onExpand
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmClear, setConfirmClear] = useState<boolean>(false);

  const handleClearClick = () => {
    if (confirmClear) {
      if (onClearAll) onClearAll();
      setConfirmClear(false);
    } else {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3500);
    }
  };

  if (isCollapsed) {
    return (
      <div
        className="workstation-panel history-dock-collapsed"
        onClick={onExpand}
        title={`Click to expand Render Gallery (${history.length} videos) • Ctrl+B`}
      >
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onExpand?.(); }}
          className="history-expand-strip-btn"
          title="Expand Render Gallery (Ctrl+B / Alt+H)"
        >
          <PanelRightOpen size={14} color="var(--primary)" />
        </button>

        <div className="history-collapsed-label">
          <History size={13} color="var(--primary)" />
          <span>Render Gallery</span>
        </div>

        <span
          style={{
            backgroundColor: 'var(--primary)',
            color: '#ffffff',
            fontSize: '0.62rem',
            padding: '1px 5px',
            borderRadius: '9999px',
            fontWeight: 800,
            marginTop: 'auto'
          }}
        >
          {history.length}
        </span>
      </div>
    );
  }

  const filtered = history.filter(j => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const name = (j.outputName || j.originalName || '').toLowerCase();
      const eng = (j.engine || '').toLowerCase();
      return name.includes(q) || eng.includes(q);
    }
    return true;
  });

  return (
    <div className="workstation-panel history-dock">
      {/* Header Row */}
      <div className="history-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <History size={14} color="var(--primary)" />
          <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text)' }}>Render Gallery</span>
          <span className="history-count-pill">{history.length}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {/* View mode toggle */}
          <div className="history-mode-switch">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Large Cards View"
              className={viewMode === 'grid' ? 'active' : ''}
            >
              <LayoutGrid size={11} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              title="Compact List View"
              className={viewMode === 'list' ? 'active' : ''}
            >
              <LayoutList size={11} />
            </button>
          </div>

          {onClearAll && history.length > 0 && (
            <button
              type="button"
              onClick={handleClearClick}
              className="history-clear-all-btn"
              title={confirmClear ? "Click again to confirm clearing history" : "Clear all history entries"}
              style={{
                backgroundColor: confirmClear ? 'rgba(251,113,133,0.18)' : undefined,
                color: confirmClear ? 'var(--danger)' : undefined,
                borderColor: confirmClear ? 'rgba(251,113,133,0.35)' : undefined,
                fontWeight: confirmClear ? 800 : undefined
              }}
            >
              <Trash2 size={10} /> {confirmClear ? 'Sure?' : 'Clear'}
            </button>
          )}

          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              className="history-collapse-btn"
              title="Collapse Render Gallery to right (Ctrl+B / Alt+H)"
            >
              <PanelRightClose size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      {history.length > 2 && (
        <div className="history-filter-bar">
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={11} color="var(--text-dim)" style={{ position: 'absolute', left: '7px' }} />
            <input
              type="text"
              placeholder="Filter videos by name or engine..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="history-search-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="history-search-clear"
              >
                <X size={10} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* High-Performance Smooth Scroll Container */}
      <div className={`history-scroll-viewport ${viewMode === 'grid' ? 'grid-mode' : 'list-mode'}`}>
        {filtered.length === 0 ? (
          <div className="history-empty-state">
            <Sparkles size={20} color="var(--primary)" style={{ opacity: 0.6 }} />
            <p style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              {history.length === 0 ? 'No completed renders yet.' : 'No videos match your filter.'}
            </p>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-dim)' }}>
              {history.length === 0 ? 'Synthesized 60/120 FPS & RTX upscaled videos will appear here.' : 'Try changing your search query.'}
            </span>
          </div>
        ) : (
          filtered.map(job => (
            viewMode === 'grid' ? (
              <HistoryCardItem
                key={job.jobId}
                job={job}
                onSelectJob={onSelectJob}
                onUseAsSource={onUseAsSource}
                onDeleteJob={onDeleteJob}
              />
            ) : (
              <HistoryRowItem
                key={job.jobId}
                job={job}
                onSelectJob={onSelectJob}
                onUseAsSource={onUseAsSource}
                onDeleteJob={onDeleteJob}
              />
            )
          ))
        )}
      </div>
    </div>
  );
};
