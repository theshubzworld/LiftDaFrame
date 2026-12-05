import { JobProgress } from '../types';

/* Helper: Format cryptic unix timestamps into readable file names */
export const formatHistoryTitle = (name?: string): string => {
  if (!name) return 'AI Render';
  const cleaned = name.replace(/^(?:(?:upscaled|remastered)-\d+-)+/i, '');
  return cleaned || name;
};

/* Helper: Resolve reliable media URL with proper encoding */
export const getCleanMediaUrl = (url?: string): string => {
  if (!url) return '';
  if (url.startsWith('/outputs/') || url.startsWith('/uploads/')) {
    const prefix = url.startsWith('/outputs/') ? '/outputs/' : '/uploads/';
    const rest = url.slice(prefix.length);
    try {
      const decoded = decodeURIComponent(rest);
      return prefix + encodeURIComponent(decoded);
    } catch {
      return prefix + encodeURIComponent(rest);
    }
  }
  return encodeURI(url);
};

/* Helper: Deliver instant, fast thumbnails via the backend generator */
export const getMediaThumbnailUrl = (job: JobProgress): string => {
  const filename = job.outputName || job.originalName;
  if (filename) {
    return `/api/thumbnail?file=${encodeURIComponent(filename)}`;
  }
  const rawUrl = job.outputUrl || job.inputUrl;
  if (rawUrl) {
    return `/api/thumbnail?url=${encodeURIComponent(rawUrl)}`;
  }
  return '';
};

/* Helper: Human relative time from jobId timestamp */
export const getRelativeTime = (jobId?: string): string => {
  if (!jobId) return '';
  const match = jobId.match(/(\d{12,14})/);
  if (!match) return '';
  const ts = parseInt(match[1], 10);
  if (isNaN(ts)) return '';
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
};
