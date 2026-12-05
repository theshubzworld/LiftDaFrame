export interface VideoMediaInfo {
  filename?: string;
  width: number | null;
  height: number | null;
  fps: number | null;
  duration: number | null;
  sizeBytes: number | null;
  bitrateKbps: number | null;
  codec: string | null;
  codecRaw?: string | null;
  pixFmt?: string | null;
  bitDepth?: number | null;
  isHdr?: boolean;
  colorTransfer?: string | null;
  colorSpace?: string | null;
  audioCodec?: string | null;
  audioChannels?: number | null;
  audioSampleRate?: number | null;
}

export interface VideoEnginesStatus {
  rifeAvailable: boolean;
  ffmpegAvailable: boolean;
  maxineAvailable: boolean;
  dlss5NrAvailable: boolean;
  ngxVsrAvailable?: boolean;
  dlssgAvailable?: boolean;
  ngxEngineSource?: 'none' | 'bundled' | 'appdata' | 'shutdacut-shared' | 'custom';
  ngxEngineDir?: string | null;
  rifeModels: string[];
}

export interface JobProgress {
  jobId: string;
  mediaType?: 'video';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  logs: string[];
  inputUrl?: string;
  outputUrl?: string;
  originalName?: string;
  outputName?: string;
  engine?: string;
  targetFps?: number;
  timeTaken?: number;
  error?: string;
}

export type OutputPreset = 'optimized' | 'instagram' | 'youtube' | 'compact' | 'master';

export interface VideoOptions {
  mode: 'interpolate' | 'rtx_vsr' | 'combined' | 'dlss5_nr' | 'dlss5_combined';
  // Frame Interpolation (Stage 1)
  fpsEngine?: 'dlssg' | 'rife';
  dlssgEngine?: 'Auto' | 'Native DLSSG' | 'Cascade';
  rifeModel: string;
  targetFps: number;
  // RTX Super Resolution (Stage 2)
  vsrEngine?: 'ngx_vsr' | 'maxine';
  rtxScale: 1 | 1.5 | 2 | 3 | 4;
  vsrQuality?: 1 | 2 | 3 | 4;
  vsrHdr?: boolean;
  rtxStrength: number;
  rtxMode: number;
  // DLSS 5 Neural Rendering settings
  dlss5Style?: 'natural' | 'cinematic';
  dlss5Intensity?: number;
  dlss5LocalTone?: number;
  dlss5LocalStructure?: number;
  dlss5SkinStrength?: number;
  dlss5AutoMask?: boolean;
  dlss5Passes?: 1 | 2 | 3 | 4;
  // Output Delivery & Social Media Size Optimization
  outputPreset?: OutputPreset;
}

export interface ToastMessage {
  id: string;
  message: string;
  type?: 'success' | 'info' | 'warning' | 'error';
}

export interface BatchJobItem {
  id: string;
  file: File;
  name: string;
  size: number;
  previewUrl: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  error?: string;
  outputUrl?: string;
  outputName?: string;
  timeTaken?: number;
}
