import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { spawn as rawSpawn, execFile } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Hide console windows for spawned CLI helpers (ffmpeg/RIFE/Maxine/Python/nvidia-smi) in desktop mode
function spawn(command, args = [], options = {}) {
  const isExplorer = typeof command === 'string' && command.toLowerCase().includes('explorer');
  return rawSpawn(command, args, {
    windowsHide: !isExplorer,
    ...options
  });
}

const app = express();
const PORT = Number(process.env.PORT) || 3005;
const HOST = process.env.HOST || '127.0.0.1';

// Project directories (supports overrides from Electron desktop wrapper)
const ROOT_DIR = path.resolve(__dirname, '..');
const ENGINE_ENV = process.env.LIFTDAFRAME_ENGINE_DIR || process.env.OMNISCALE_ENGINE_DIR;
const DATA_ENV = process.env.LIFTDAFRAME_DATA_DIR || process.env.OMNISCALE_DATA_DIR;
const OUTPUTS_ENV = process.env.LIFTDAFRAME_DEFAULT_OUTPUTS_DIR || process.env.OMNISCALE_DEFAULT_OUTPUTS_DIR;
const DIST_ENV = process.env.LIFTDAFRAME_DIST_DIR || process.env.OMNISCALE_DIST_DIR;

const APP_DIR = ENGINE_ENV
  ? path.resolve(ENGINE_ENV)
  : (fs.existsSync(path.join(__dirname, 'engine'))
      ? path.join(__dirname, 'engine')
      : path.join(ROOT_DIR, 'engine'));
const DATA_DIR = DATA_ENV
  ? path.resolve(DATA_ENV)
  : __dirname;
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const OUTPUTS_DIR = OUTPUTS_ENV
  ? path.resolve(OUTPUTS_ENV)
  : path.resolve(DATA_DIR, 'outputs');
const TEMP_DIR = path.resolve(DATA_DIR, 'temp_video_jobs');
const THUMBS_DIR = path.resolve(DATA_DIR, 'temp_thumbs');
const DIST_DIR = DIST_ENV
  ? path.resolve(DIST_ENV)
  : path.resolve(__dirname, 'dist');
const SETTINGS_FILE = path.resolve(DATA_DIR, 'output_settings.json');
const HISTORY_FILE = path.resolve(DATA_DIR, 'history.json');

// Atomic JSON persistence (.tmp -> rename) to prevent corrupted state on crash/power loss
function writeJsonAtomic(filePath, payload) {
  const tmpPath = `${filePath}.${Date.now()}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

// Safe numeric parser that preserves 0
function parseNum(val, fallback) {
  if (val === undefined || val === null || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

// Check if childPath is safely inside parentDir
function isPathInside(childPath, parentDir) {
  if (!childPath || !parentDir) return false;
  const rel = path.relative(path.resolve(parentDir), path.resolve(childPath));
  return Boolean(rel && !rel.startsWith('..') && !path.isAbsolute(rel));
}

// Helper: Persistent History (video-only)
function loadHistory() {
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const data = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
      if (Array.isArray(data)) {
        return data.filter(item => item && item.mediaType !== 'image');
      }
    }
  } catch { }
  return [];
}

function saveHistoryItem(jobData) {
  try {
    const list = loadHistory();
    const filtered = list.filter(j => j.jobId !== jobData.jobId);
    filtered.unshift(jobData);
    const trimmed = filtered.slice(0, 100);
    writeJsonAtomic(HISTORY_FILE, trimmed);
  } catch (e) {
    console.error('Error saving history item:', e);
  }
}

// Helper: Absolute Path Resolver & Settings
function resolveToAbsolutePath(rawPath) {
  if (!rawPath) return OUTPUTS_DIR;
  let p = rawPath.trim();
  if (!path.isAbsolute(p)) {
    if (fs.existsSync('D:\\')) {
      p = path.join('D:\\', p);
    } else {
      p = path.resolve(__dirname, '..', p);
    }
  }
  return path.normalize(p);
}

function getSettingsJson() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch { }
  return {};
}

function getOutputDir() {
  const data = getSettingsJson();
  if (data.outputDirectory) {
    const abs = resolveToAbsolutePath(data.outputDirectory);
    if (fs.existsSync(abs)) return abs;
  }
  return OUTPUTS_DIR;
}

function saveOutputDir(rawPath) {
  try {
    const dirPath = resolveToAbsolutePath(rawPath);
    if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
    const current = getSettingsJson();
    writeJsonAtomic(SETTINGS_FILE, { ...current, outputDirectory: dirPath });
    return true;
  } catch (e) {
    console.error('Error saving output settings:', e);
    return false;
  }
}

function saveNgxEngineDir(dirPath) {
  const current = getSettingsJson();
  writeJsonAtomic(SETTINGS_FILE, { ...current, ngxEngineDir: dirPath });
}

// Delivery / Social Media Export Presets
const DELIVERY_PRESETS = {
  master: {
    id: 'master',
    label: 'Master (Raw AI)',
    fileTag: '',
    maxShort: null,
    maxLong: null,
    maxFps: null,
    allowHdr: true
  },
  optimized: {
    id: 'optimized',
    label: 'Optimized Size',
    fileTag: 'Opt',
    maxShort: null,
    maxLong: null,
    maxFps: null,
    cq: 21,
    bitrate: '0',
    maxrate: '45M',
    bufsize: '90M',
    audioBitrate: '192k',
    allowHdr: true
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram / TikTok',
    fileTag: 'IG',
    maxShort: 1080,
    maxLong: 1920,
    maxFps: 60,
    cq: 22,
    bitrate: '12M',
    maxrate: '15M',
    bufsize: '30M',
    audioBitrate: '192k',
    allowHdr: false
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube / Shorts 4K',
    fileTag: 'YT',
    maxShort: 2160,
    maxLong: 3840,
    maxFps: 60,
    cq: 19,
    bitrate: '35M',
    maxrate: '45M',
    bufsize: '90M',
    audioBitrate: '256k',
    allowHdr: true
  },
  compact: {
    id: 'compact',
    label: 'Compact Share',
    fileTag: 'Share',
    maxShort: 1080,
    maxLong: 1920,
    maxFps: 60,
    cq: 25,
    bitrate: '6M',
    maxrate: '8M',
    bufsize: '16M',
    audioBitrate: '128k',
    allowHdr: false
  }
};

// Smart Editor/Delivery Output Naming (Option 2):
// <SourceName>_<ResLabel>_<FPS>fps_<Engine>[_HDR10][_<PresetTag>].mp4
function extractCleanSourceAndPrevEngines(originalName) {
  const ext = path.extname(originalName || '');
  let base = path.basename(originalName || 'video', ext);

  // Strip legacy timestamp prefixes (remastered-123456-, upscaled-123456-, etc.)
  base = base.replace(/^(?:(?:remastered|upscaled|output)[-_]\d+[-_])+/i, '');

  // Detect & strip previous Option 2 smart suffix (including optional preset tags _Opt/_IG/_YT/_Share):
  // e.g. clip01_2K_60fps_DLSS-FG_HDR10_YT_2 -> base="clip01", prevEngines=["DLSS-FG"]
  let prevEngines = [];
  const smartMatch = base.match(/^(.*?)_(?:\d+p|2K|4K|5K|8K)_(?:\d+fps)_([A-Za-z0-9.+_-]+?)(?:_HDR10)?(?:_(?:Opt|IG|YT|Share))?(?:_\d+)?$/i);
  if (smartMatch && smartMatch[1]) {
    base = smartMatch[1];
    prevEngines = smartMatch[2]
      .replace(/_(?:HDR10|Opt|IG|YT|Share)$/gi, '')
      .split('+')
      .filter(Boolean);
  }

  const cleanBase = base
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .substring(0, 55) || 'video';

  return { cleanBase, prevEngines };
}

function getResolutionLabel(width, height) {
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  const maxDim = Math.max(w, h);
  const minDim = Math.min(w, h);
  if (maxDim >= 7000) return '8K';
  if (maxDim >= 4800) return '5K';
  if (maxDim >= 3600 || minDim >= 2000) return '4K';
  if (maxDim >= 2400 || minDim >= 1350) return '2K';
  if (maxDim >= 1800 || minDim >= 1000) return '1080p';
  if (maxDim >= 1200 || minDim >= 700) return '720p';
  return minDim > 0 ? `${minDim}p` : 'HD';
}

function buildSmartEngineTag({ mode, useDlssg, rifeModel, useNgxVsr, rtxScale, dlss5Style, prevEngines = [] }) {
  const fpsTag = useDlssg
    ? 'DLSS-FG'
    : (rifeModel === 'rife-anime'
      ? 'RIFE-Anime'
      : rifeModel === 'rife-UHD'
        ? 'RIFE-UHD'
        : rifeModel === 'rife-HD'
          ? 'RIFE-HD'
          : rifeModel === 'rife-v4.26'
            ? 'RIFE-v4.26'
            : 'RIFE-v4.6');

  const vsrTag = useNgxVsr
    ? (Number(rtxScale) === 1 ? 'NGX-VSR-1x' : 'NGX-VSR')
    : 'Maxine-VSR';

  const dlss5Tag = dlss5Style === 'cinematic' ? 'DLSS5-Cinema' : 'DLSS5-Natural';

  const currentParts = [];
  if (mode === 'interpolate') currentParts.push(fpsTag);
  else if (mode === 'rtx_vsr') currentParts.push(vsrTag);
  else if (mode === 'combined') currentParts.push(fpsTag, vsrTag);
  else if (mode === 'dlss5_nr') currentParts.push(dlss5Tag);
  else if (mode === 'dlss5_combined') currentParts.push(fpsTag, dlss5Tag);

  // Merge previous chained engine tags without duplicates
  const merged = [...prevEngines];
  for (const part of currentParts) {
    if (!merged.includes(part)) merged.push(part);
  }
  return merged.join('+') || 'AI';
}

function buildUniqueSmartOutputFilename(dirPath, { originalName, width, height, fps, engineTag, isHdr, presetTag = '' }) {
  const { cleanBase } = extractCleanSourceAndPrevEngines(originalName);
  const resLabel = getResolutionLabel(width, height);
  const fpsLabel = `${Math.max(1, Math.round(Number(fps) || 30))}fps`;
  const hdrSuffix = isHdr ? '_HDR10' : '';
  const pTag = presetTag ? `_${presetTag}` : '';
  const stem = `${cleanBase}_${resLabel}_${fpsLabel}_${engineTag}${hdrSuffix}${pTag}`;

  let candidate = `${stem}.mp4`;
  let counter = 2;
  while (fs.existsSync(path.join(dirPath, candidate))) {
    candidate = `${stem}_${counter}.mp4`;
    counter++;
  }
  return candidate;
}

async function getDirectorySizeAsync(dirPath) {
  let totalSize = 0;
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    for (const f of entries) {
      const full = path.join(dirPath, f.name);
      if (f.isDirectory()) {
        totalSize += await getDirectorySizeAsync(full);
      } else if (f.isFile()) {
        const st = await fs.promises.stat(full);
        totalSize += st.size;
      }
    }
  } catch { }
  return totalSize;
}

function cleanTempDirectory() {
  try {
    if (fs.existsSync(TEMP_DIR)) {
      const items = fs.readdirSync(TEMP_DIR);
      for (const item of items) {
        const full = path.join(TEMP_DIR, item);
        try {
          fs.rmSync(full, { recursive: true, force: true });
        } catch { }
      }
    } else {
      fs.mkdirSync(TEMP_DIR, { recursive: true });
    }
  } catch (e) {
    console.error('Error cleaning temp dir:', e);
  }
}

// Clean any leftover orphan cache on server startup
cleanTempDirectory();

// Ensure core directories exist
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(OUTPUTS_DIR)) fs.mkdirSync(OUTPUTS_DIR, { recursive: true });
if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });
if (!fs.existsSync(THUMBS_DIR)) fs.mkdirSync(THUMBS_DIR, { recursive: true });

app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Surrogate-Control', 'no-store');
  next();
});

const staticNoCache = {
  etag: false,
  maxAge: 0,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
};

const mediaCacheHeaders = {
  etag: true,
  maxAge: '1h',
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'private, max-age=3600');
  }
};

// Restrict CORS to local origins
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      cb(null, true);
    } else {
      cb(new Error('Not allowed by CORS'));
    }
  }
}));
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR, mediaCacheHeaders));
app.use('/thumbs', express.static(THUMBS_DIR, mediaCacheHeaders));

// Safe dynamic /outputs handler: checks custom output folder first (with path traversal guard), then default OUTPUTS_DIR
app.use('/outputs', (req, res, next) => {
  const customDir = getOutputDir();
  if (customDir && fs.existsSync(customDir) && path.resolve(customDir) !== path.resolve(OUTPUTS_DIR)) {
    try {
      const decodedPath = decodeURIComponent(req.path).replace(/^[/\\]+/, '');
      const filePath = path.resolve(customDir, decodedPath);
      if (isPathInside(filePath, customDir) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        res.setHeader('Cache-Control', 'private, max-age=3600');
        return res.sendFile(filePath);
      }
    } catch { }
  }
  next();
});
app.use('/outputs', express.static(OUTPUTS_DIR, mediaCacheHeaders));

// Helper to find executable in folder
function findExe(dirPath, preferredList) {
  if (!fs.existsSync(dirPath)) return null;
  for (const name of preferredList) {
    const full = path.join(dirPath, name);
    if (fs.existsSync(full)) return full;
  }
  const files = fs.readdirSync(dirPath);
  const found = files.find(f => f.toLowerCase().endsWith('.exe'));
  return found ? path.join(dirPath, found) : null;
}

const FFMPEG_EXE = findExe(APP_DIR, ['ffmpeg.exe']);
const FFPROBE_EXE = findExe(APP_DIR, ['ffprobe.exe']);
const RIFE_EXE = findExe(path.join(APP_DIR, 'rife-ncnn-vulkan'), ['rife-ncnn-vulkan.exe']);
const MAXINE_EXE = findExe(path.join(APP_DIR, 'NVIDIA-Maxine'), ['VideoEffectsApp.exe']);

// DLSS 5 Neural Rendering / RTX NGX Pack (dynamic resolution + 1-click installer + ShutDaCut auto-share)
const NGX_ENGINE_DOWNLOAD_URLS = [
  'https://github.com/theshubzworld/LiftDaFrame/releases/download/ngx-engine-v1/LiftDaFrame-NGX-Engine.zip',
  'https://github.com/theshubzworld/ShutDaCut/releases/download/ngx-engine-v1/ShutDaCut-NGX-Engine.zip'
];

function getDefaultNgxInstallDir() {
  const appData = process.env.APPDATA || path.join(os.homedir(), '.config');
  return path.join(appData, 'LiftDaFrame', 'engine', 'dlss5-nr');
}

function getShutDaCutSharedNgxDir() {
  const appData = process.env.APPDATA || path.join(os.homedir(), '.config');
  return path.join(appData, 'shutdacut', 'engine', 'ngx');
}

function inspectNgxCandidateDir(baseDir) {
  if (!baseDir) return null;
  const subCandidates = [
    baseDir,
    path.join(baseDir, 'dlss5-nr'),
    path.join(baseDir, 'ngx'),
    path.join(baseDir, 'engine', 'dlss5-nr'),
    path.join(baseDir, 'engine', 'ngx')
  ];
  for (const dir of subCandidates) {
    if (!fs.existsSync(dir)) continue;
    const pyCandidates = [
      path.join(dir, 'bin', 'python-3.13.15-embed-amd64', 'python.exe'),
      path.join(dir, 'python.exe')
    ];
    const pythonExe = pyCandidates.find(c => fs.existsSync(c)) || null;
    const runnerScript = path.join(dir, 'run_dlss5.py');
    if (pythonExe && fs.existsSync(runnerScript)) {
      const vsrDll = path.join(dir, 'bin', 'runtime', 'rtx_video', 'nvngx_vsr.dll');
      const dlssgDll = path.join(dir, 'bin', 'runtime', 'dlssg', 'nvngx_dlssg.dll');
      return {
        dir,
        pythonExe,
        runnerScript,
        vsrAvailable: fs.existsSync(vsrDll),
        dlssgAvailable: fs.existsSync(dlssgDll)
      };
    }
  }
  return null;
}

let DLSS5_NR_DIR = path.join(APP_DIR, 'dlss5-nr');
let DLSS5_PYTHON_EXE = null;
let DLSS5_RUNNER_SCRIPT = null;
let DLSS5_NR_EXE = null;
let NGX_VSR_AVAILABLE = false;
let NGX_DLSSG_AVAILABLE = false;
let NGX_ENGINE_SOURCE = 'none';

function refreshNgxEngine() {
  const savedDir = getSettingsJson().ngxEngineDir || null;
  const searchList = [
    { dir: savedDir, source: 'custom' },
    { dir: path.join(APP_DIR, 'dlss5-nr'), source: 'bundled' },
    { dir: path.join(__dirname, 'engine', 'dlss5-nr'), source: 'bundled' },
    { dir: getDefaultNgxInstallDir(), source: 'appdata' },
    { dir: getShutDaCutSharedNgxDir(), source: 'shutdacut-shared' }
  ];

  for (const item of searchList) {
    if (!item.dir) continue;
    const found = inspectNgxCandidateDir(item.dir);
    if (found) {
      DLSS5_NR_DIR = found.dir;
      DLSS5_PYTHON_EXE = found.pythonExe;
      DLSS5_RUNNER_SCRIPT = found.runnerScript;
      DLSS5_NR_EXE = found.pythonExe;
      NGX_VSR_AVAILABLE = found.vsrAvailable;
      NGX_DLSSG_AVAILABLE = found.dlssgAvailable;
      NGX_ENGINE_SOURCE = item.source;
      console.log(`[NVIDIA NGX] Source: ${NGX_ENGINE_SOURCE} | Dir: ${DLSS5_NR_DIR} | DLSS5-NR: true | NGX-VSR v1.1: ${NGX_VSR_AVAILABLE} | NGX-DLSSG v310.9: ${NGX_DLSSG_AVAILABLE}`);
      return true;
    }
  }

  DLSS5_NR_DIR = getDefaultNgxInstallDir();
  DLSS5_PYTHON_EXE = null;
  DLSS5_RUNNER_SCRIPT = null;
  DLSS5_NR_EXE = null;
  NGX_VSR_AVAILABLE = false;
  NGX_DLSSG_AVAILABLE = false;
  NGX_ENGINE_SOURCE = 'none';
  console.log(`[NVIDIA NGX] Not installed yet (install via 1-click NGX Pack or share with ShutDaCut). Default dir: ${DLSS5_NR_DIR}`);
  return false;
}

refreshNgxEngine();
// Force UTF-8 piped output from the embedded Python engines (default cp1252 crashes on non-ASCII like the arrow in progress text)
const PY_UTF8_ENV = { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' };

// Live state for 1-click RTX NGX Pack download/extract
const ngxDownloadState = {
  active: false,
  phase: 'idle',
  percent: 0,
  downloadedBytes: 0,
  totalBytes: 0,
  message: '',
  error: null
};
let ngxDownloadAbort = null;

function extractZipToDir(zipPath, targetDir) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(targetDir, { recursive: true });
    execFile('tar', ['-xf', zipPath, '-C', targetDir], { windowsHide: true }, (tarErr) => {
      if (!tarErr) return resolve();
      // Fallback to PowerShell Expand-Archive if tar fails
      const psCmd = `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${targetDir.replace(/'/g, "''")}' -Force`;
      execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', psCmd], { windowsHide: true }, (psErr) => {
        if (psErr) return reject(psErr);
        resolve();
      });
    });
  });
}

function pickNativeWindowsPath(mode = 'folder') {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve(null);
    const script = mode === 'zip'
      ? `Add-Type -AssemblyName System.Windows.Forms; $d = New-Object System.Windows.Forms.OpenFileDialog; $d.Title = 'Select LiftDaFrame / ShutDaCut NGX Engine Pack (.zip)'; $d.Filter = 'ZIP Archives (*.zip)|*.zip'; if ($d.ShowDialog() -eq 'OK') { Write-Output $d.FileName }`
      : `Add-Type -AssemblyName System.Windows.Forms; $d = New-Object System.Windows.Forms.FolderBrowserDialog; $d.Description = 'Select extracted RTX NGX Engine folder (containing run_dlss5.py)'; if ($d.ShowDialog() -eq 'OK') { Write-Output $d.SelectedPath }`;
    execFile('powershell', ['-NoProfile', '-STA', '-Command', script], { windowsHide: false }, (err, stdout) => {
      if (err) return resolve(null);
      const selected = (stdout || '').trim();
      resolve(selected || null);
    });
  });
}

// Detect installed GPU name once on startup
let detectedGpuName = 'NVIDIA RTX';
(() => {
  try {
    const p = spawn('nvidia-smi', ['--query-gpu=name', '--format=csv,noheader']);
    let out = '';
    p.stdout.on('data', d => { out += d.toString(); });
    p.on('close', code => {
      if (code === 0 && out.trim()) {
        const firstLine = out.trim().split(/\r?\n/)[0].trim();
        detectedGpuName = firstLine
          .replace(/^NVIDIA\s+GeForce\s+/i, '')
          .replace(/^NVIDIA\s+/i, '')
          .replace(/\s+Laptop\s+GPU$/i, '')
          .trim() || firstLine;
      }
    });
    p.on('error', () => { });
  } catch { }
})();

// Parse the real output path reported by run_dlss5.py ("COMPLETED: <path>"); extension may be .mkv (H.265 fallback)
function resolveRunnerOutput(reported, expected) {
  if (reported && fs.existsSync(reported)) return reported;
  if (fs.existsSync(expected)) return expected;
  const base = expected.replace(/\.[^.]+$/, '');
  for (const ext of ['.mkv', '.mp4']) {
    if (fs.existsSync(base + ext)) return base + ext;
  }
  return null;
}

// Safe media file resolver restricted strictly to known studio folders
function resolveMediaFilePath(rawTarget) {
  if (!rawTarget) return null;
  let target = rawTarget.trim();
  try { target = decodeURIComponent(target); } catch { }

  const base = path.basename(target);
  if (!base || base === '.' || base === '..') return null;

  const allowedDirs = [
    getOutputDir(),
    OUTPUTS_DIR,
    UPLOADS_DIR,
    THUMBS_DIR
  ];

  for (const dir of allowedDirs) {
    try {
      const candidate = path.resolve(dir, base);
      if (isPathInside(candidate, dir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    } catch { }
  }

  return null;
}

// Helper: Asynchronously generate a lightweight JPEG thumbnail from a video file
async function generateVideoThumbnail(videoPath, thumbPath) {
  if (!FFMPEG_EXE || !fs.existsSync(FFMPEG_EXE) || !fs.existsSync(videoPath)) return false;
  try {
    const success = await new Promise(resolve => {
      const p = spawn(FFMPEG_EXE, [
        '-y',
        '-ss', '00:00:00.500',
        '-i', videoPath,
        '-vframes', '1',
        '-vf', 'scale=560:-1',
        '-q:v', '3',
        thumbPath
      ]);
      p.on('close', code => resolve(code === 0 && fs.existsSync(thumbPath)));
      p.on('error', () => resolve(false));
    });
    if (success) return true;

    return await new Promise(resolve => {
      const p2 = spawn(FFMPEG_EXE, [
        '-y',
        '-ss', '0',
        '-i', videoPath,
        '-vframes', '1',
        '-vf', 'scale=560:-1',
        '-q:v', '3',
        thumbPath
      ]);
      p2.on('close', code => resolve(code === 0 && fs.existsSync(thumbPath)));
      p2.on('error', () => resolve(false));
    });
  } catch (e) {
    console.error('Thumbnail generation error:', e);
    return false;
  }
}

// Endpoint: Detailed Video Metadata Inspector (cached via ffprobe)
const videoInfoCache = new Map();

function parseFractionFps(raw) {
  if (!raw || raw === '0/0') return null;
  if (raw.includes('/')) {
    const [num, den] = raw.split('/').map(Number);
    if (num > 0 && den > 0) return Number((num / den).toFixed(2));
  }
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Number(n.toFixed(2)) : null;
}

function formatCodecLabel(codecRaw) {
  const c = (codecRaw || '').toLowerCase();
  if (c === 'h264' || c === 'avc1') return 'H.264 (AVC)';
  if (c === 'hevc' || c === 'h265' || c === 'hvc1') return 'H.265 (HEVC)';
  if (c === 'av1' || c === 'av01') return 'AV1';
  if (c === 'vp9') return 'VP9';
  if (c === 'prores') return 'ProRes';
  if (c === 'gif') return 'GIF';
  return codecRaw ? codecRaw.toUpperCase() : 'Unknown';
}

// Helper: Fast FFprobe stream inspection (for video-info & delivery presets)
async function inspectVideoMetadata(videoPath) {
  if (!FFPROBE_EXE || !fs.existsSync(FFPROBE_EXE)) {
    const stat = fs.statSync(videoPath);
    return { filename: path.basename(videoPath), sizeBytes: stat.size };
  }
  const stat = fs.statSync(videoPath);
  const rawJson = await new Promise((resolve, reject) => {
    const p = spawn(FFPROBE_EXE, [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      videoPath
    ]);
    let out = '';
    p.stdout.on('data', d => { out += d.toString(); });
    p.on('error', reject);
    p.on('close', code => {
      if (code === 0 && out.trim()) resolve(out);
      else reject(new Error(`ffprobe exited with code ${code}`));
    });
  });

  const parsed = JSON.parse(rawJson);
  const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
  const format = parsed.format || {};
  const vStream = streams.find(s => s.codec_type === 'video');
  const aStream = streams.find(s => s.codec_type === 'audio');

  const pixFmt = vStream?.pix_fmt || '';
  const colorTransfer = (vStream?.color_transfer || '').toLowerCase();
  const colorSpace = (vStream?.color_space || '').toLowerCase();
  const colorPrimaries = (vStream?.color_primaries || '').toLowerCase();
  const is10Bit = /10|p010/i.test(pixFmt) || Number(vStream?.bits_per_raw_sample) >= 10;
  const isHdr = ['smpte2084', 'arib-std-b67'].includes(colorTransfer) || colorPrimaries === 'bt2020';

  const fps = parseFractionFps(vStream?.avg_frame_rate) || parseFractionFps(vStream?.r_frame_rate) || null;
  const duration = Number.isFinite(Number(format.duration))
    ? Number(Number(format.duration).toFixed(2))
    : (Number.isFinite(Number(vStream?.duration)) ? Number(Number(vStream.duration).toFixed(2)) : null);
  const bitrateRaw = Number(format.bit_rate) || Number(vStream?.bit_rate) || 0;
  const bitrateKbps = bitrateRaw > 0
    ? Math.round(bitrateRaw / 1000)
    : (duration && duration > 0 ? Math.round((stat.size * 8) / duration / 1000) : null);

  return {
    filename: path.basename(videoPath),
    width: vStream?.width || null,
    height: vStream?.height || null,
    fps,
    duration,
    sizeBytes: stat.size,
    bitrateKbps,
    codec: formatCodecLabel(vStream?.codec_name),
    codecRaw: vStream?.codec_name || null,
    pixFmt: pixFmt || null,
    bitDepth: is10Bit ? 10 : 8,
    isHdr,
    colorTransfer: colorTransfer || null,
    colorSpace: colorSpace || null,
    audioCodec: aStream?.codec_name ? aStream.codec_name.toUpperCase() : null,
    audioChannels: aStream?.channels || null,
    audioSampleRate: aStream?.sample_rate ? Number(aStream.sample_rate) : null
  };
}

// Helper: Apply Output Delivery / Social Media Preset via Hardware NVENC (with CPU fallback)
async function applyDeliveryPreset({ inputVideoPath, audioPath = null, hasAudio = false, destPath, presetId = 'optimized', jobId = null, onLog = null }) {
  const preset = DELIVERY_PRESETS[presetId] || DELIVERY_PRESETS.optimized;
  const meta = await inspectVideoMetadata(inputVideoPath);
  const srcW = meta.width || 1920;
  const srcH = meta.height || 1080;
  const srcFps = meta.fps || 30;
  const srcIsHdr = Boolean(meta.isHdr);
  const srcHasInternalAudio = Boolean(meta.audioCodec);

  // Master preset: zero re-encode fast stream copy
  if (preset.id === 'master') {
    const workingIsHevc = /\.mkv$/i.test(inputVideoPath) || (meta.codecRaw || '').toLowerCase() === 'hevc';
    const muxArgs = ['-y', '-i', inputVideoPath];
    if (hasAudio && audioPath && fs.existsSync(audioPath)) {
      muxArgs.push('-i', audioPath, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'copy');
    } else if (srcHasInternalAudio) {
      muxArgs.push('-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'copy', '-c:a', 'copy');
    } else {
      muxArgs.push('-map', '0:v:0', '-c:v', 'copy');
    }
    if (workingIsHevc) muxArgs.push('-tag:v', 'hvc1');
    muxArgs.push('-movflags', '+faststart');
    if (hasAudio && audioPath) muxArgs.push('-shortest');
    muxArgs.push(destPath);

    const ok = await new Promise((resolve) => {
      const p = spawn(FFMPEG_EXE, muxArgs);
      if (jobId) activeProcesses.set(jobId, p);
      p.on('error', () => { if (jobId) activeProcesses.delete(jobId); resolve(false); });
      p.on('close', code => { if (jobId) activeProcesses.delete(jobId); resolve(code === 0 && fs.existsSync(destPath)); });
    });
    if (!ok && fs.existsSync(inputVideoPath)) fs.copyFileSync(inputVideoPath, destPath);
    return { outputIsHdr: srcIsHdr, width: srcW, height: srcH, fps: srcFps };
  }

  // Compute aspect-preserving capped resolution (even dimensions)
  let outW = srcW;
  let outH = srcH;
  if (preset.maxShort && preset.maxLong) {
    const scaleFactor = Math.min(
      1,
      preset.maxShort / Math.min(srcW, srcH),
      preset.maxLong / Math.max(srcW, srcH)
    );
    outW = Math.max(2, Math.round((srcW * scaleFactor) / 2) * 2);
    outH = Math.max(2, Math.round((srcH * scaleFactor) / 2) * 2);
  }

  const outFps = preset.maxFps && srcFps > preset.maxFps + 1 ? preset.maxFps : srcFps;
  const keepHdr = srcIsHdr && preset.allowHdr;
  const useHevc = keepHdr || Math.max(outW, outH) > 4096;

  // Build video filter chain
  const vfParts = [];
  if (outW !== srcW || outH !== srcH) {
    vfParts.push(`scale=${outW}:${outH}:flags=lanczos`);
  }
  if (srcIsHdr && !keepHdr) {
    // Convert 10-bit BT.2020 HDR10 cleanly to 8-bit SDR BT.709 for Instagram / TikTok / Compact
    vfParts.push('colorspace=all=bt709:iall=bt2020:fast=1');
  }
  vfParts.push(keepHdr ? 'format=p010le' : 'format=yuv420p');

  if (onLog) {
    onLog(`[Delivery Preset: ${preset.label}] Encoding ${outW}×${outH} @ ${Math.round(outFps)} FPS (${useHevc ? 'HEVC' : 'H.264'}${keepHdr ? ' 10-bit HDR10' : ' 8-bit SDR'})...`);
  }

  const gopSize = Math.max(24, Math.round(outFps * 2)).toString();
  const buildArgs = (useNvenc, skipColorspaceFilter = false) => {
    const args = ['-y', '-i', inputVideoPath];
    const useExternalAudio = Boolean(hasAudio && audioPath && fs.existsSync(audioPath));
    if (useExternalAudio) {
      args.push('-i', audioPath, '-map', '0:v:0', '-map', '1:a:0');
    } else if (srcHasInternalAudio) {
      args.push('-map', '0:v:0', '-map', '0:a:0?');
    } else {
      args.push('-map', '0:v:0');
    }

    const activeVf = skipColorspaceFilter
      ? vfParts.filter(f => !f.startsWith('colorspace='))
      : vfParts;
    if (activeVf.length > 0) {
      args.push('-vf', activeVf.join(','));
    }

    if (preset.maxFps && srcFps > preset.maxFps + 1) {
      args.push('-r', preset.maxFps.toString());
    }

    // Dynamic maxrate boost for high-FPS/high-res Optimized mode
    let maxrate = preset.maxrate || '45M';
    let bufsize = preset.bufsize || '90M';
    if (preset.id === 'optimized' && (Math.max(outW, outH) >= 2400 || outFps >= 100)) {
      maxrate = '65M';
      bufsize = '130M';
    }

    if (useNvenc) {
      if (useHevc) {
        args.push(
          '-c:v', 'hevc_nvenc',
          '-preset', 'p5',
          '-profile:v', keepHdr ? 'main10' : 'main',
          '-rc', 'vbr',
          '-cq', String(preset.cq ?? 21),
          '-b:v', preset.bitrate || '0',
          '-maxrate', maxrate,
          '-bufsize', bufsize,
          '-g', gopSize,
          '-pix_fmt', keepHdr ? 'p010le' : 'yuv420p',
          '-tag:v', 'hvc1'
        );
      } else {
        args.push(
          '-c:v', 'h264_nvenc',
          '-preset', 'p5',
          '-profile:v', 'high',
          '-rc', 'vbr',
          '-cq', String(preset.cq ?? 21),
          '-b:v', preset.bitrate || '0',
          '-maxrate', maxrate,
          '-bufsize', bufsize,
          '-g', gopSize,
          '-pix_fmt', 'yuv420p'
        );
        if (preset.id === 'instagram' || preset.id === 'compact') {
          args.push('-level:v', '4.2');
        }
      }
    } else {
      if (useHevc) {
        args.push('-c:v', 'libx265', '-preset', 'fast', '-crf', String(preset.cq ?? 21), '-pix_fmt', keepHdr ? 'yuv420p10le' : 'yuv420p', '-tag:v', 'hvc1');
      } else {
        args.push('-c:v', 'libx264', '-preset', 'fast', '-crf', String(preset.cq ?? 21), '-profile:v', 'high', '-pix_fmt', 'yuv420p');
      }
    }

    if (keepHdr) {
      args.push('-color_primaries', 'bt2020', '-color_trc', 'smpte2084', '-colorspace', 'bt2020nc');
    } else {
      args.push('-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709');
    }

    if (useExternalAudio || srcHasInternalAudio) {
      args.push('-c:a', 'aac', '-b:a', preset.audioBitrate || '192k', '-ar', '48000', '-ac', '2');
    }

    args.push('-movflags', '+faststart');
    if (useExternalAudio) args.push('-shortest');
    args.push(destPath);
    return args;
  };

  const runFfmpeg = (args) => new Promise((resolve) => {
    const p = spawn(FFMPEG_EXE, args);
    if (jobId) activeProcesses.set(jobId, p);
    p.on('error', () => { if (jobId) activeProcesses.delete(jobId); resolve(false); });
    p.on('close', code => { if (jobId) activeProcesses.delete(jobId); resolve(code === 0 && fs.existsSync(destPath)); });
  });

  let ok = await runFfmpeg(buildArgs(true, false));
  if (!ok && (!jobId || !cancelledJobs.has(jobId)) && srcIsHdr && !keepHdr) {
    // Retry NVENC without colorspace filter if source lacked color metadata tags
    ok = await runFfmpeg(buildArgs(true, true));
  }
  if (!ok && (!jobId || !cancelledJobs.has(jobId))) {
    if (onLog) onLog(`[Delivery Preset] NVENC fallback → CPU ${useHevc ? 'x265' : 'x264'} encoder...`);
    ok = await runFfmpeg(buildArgs(false, true));
  }

  if (!ok) {
    throw new Error(`Failed to encode output using preset "${preset.label}"`);
  }

  return { outputIsHdr: keepHdr, width: outW, height: outH, fps: outFps };
}

app.get('/api/video-info', async (req, res) => {
  const target = (req.query.url || req.query.file || '').toString();
  if (!target) return res.status(400).json({ error: 'Missing url or file parameter' });

  const resolved = resolveMediaFilePath(target);
  if (!resolved || !fs.existsSync(resolved)) {
    return res.status(404).json({ error: 'Video file not found' });
  }

  try {
    const stat = fs.statSync(resolved);
    const cacheKey = `${resolved}:${stat.size}:${stat.mtimeMs}`;
    if (videoInfoCache.has(cacheKey)) {
      return res.json(videoInfoCache.get(cacheKey));
    }

    const info = await inspectVideoMetadata(resolved);

    if (videoInfoCache.size > 150) {
      const firstKey = videoInfoCache.keys().next().value;
      if (firstKey) videoInfoCache.delete(firstKey);
    }
    videoInfoCache.set(cacheKey, info);
    return res.json(info);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to inspect video metadata' });
  }
});

// Endpoint: 1-Click Fast Delivery / Social Media Export for any already-rendered video
app.post('/api/export-preset', async (req, res) => {
  try {
    const { sourceUrl, sourceName, preset = 'instagram', originalUrl = '', engine = '' } = req.body || {};
    if (!sourceUrl) return res.status(400).json({ error: 'sourceUrl is required' });

    const presetCfg = DELIVERY_PRESETS[preset];
    if (!presetCfg || preset === 'master') {
      return res.status(400).json({ error: `Invalid export preset: ${preset}` });
    }

    const resolvedSource = resolveMediaFilePath(sourceUrl);
    if (!resolvedSource || !fs.existsSync(resolvedSource)) {
      return res.status(404).json({ error: 'Rendered video file not found on disk' });
    }

    const beforeBytes = fs.statSync(resolvedSource).size;
    const activeOutputDir = getOutputDir();
    if (!fs.existsSync(activeOutputDir)) fs.mkdirSync(activeOutputDir, { recursive: true });

    const tempExportPath = path.join(TEMP_DIR, `export-${Date.now()}-${Math.random().toString(36).substring(2, 6)}.mp4`);
    const startTime = Date.now();

    const result = await applyDeliveryPreset({
      inputVideoPath: resolvedSource,
      destPath: tempExportPath,
      presetId: preset
    });

    const displaySourceName = (sourceName || path.basename(resolvedSource)).toString();
    const { prevEngines } = extractCleanSourceAndPrevEngines(displaySourceName);
    const engineTag = prevEngines.length > 0 ? prevEngines.join('+') : 'AI';

    const finalFilename = buildUniqueSmartOutputFilename(activeOutputDir, {
      originalName: displaySourceName,
      width: result.width,
      height: result.height,
      fps: result.fps,
      engineTag,
      isHdr: result.outputIsHdr,
      presetTag: presetCfg.fileTag
    });
    const finalDestPath = path.join(activeOutputDir, finalFilename);

    try {
      fs.renameSync(tempExportPath, finalDestPath);
    } catch {
      fs.copyFileSync(tempExportPath, finalDestPath);
      try { fs.unlinkSync(tempExportPath); } catch { }
    }

    const afterBytes = fs.statSync(finalDestPath).size;
    const timeTaken = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    const jobId = `video-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const beforeMb = (beforeBytes / (1024 * 1024)).toFixed(1);
    const afterMb = (afterBytes / (1024 * 1024)).toFixed(1);
    const reductionPct = beforeBytes > 0 ? Math.max(0, Math.round((1 - afterBytes / beforeBytes) * 100)) : 0;

    const exportJob = {
      jobId,
      mediaType: 'video',
      status: 'completed',
      progress: 100,
      logs: [
        `[Export Preset] ${presetCfg.label} (${result.width}×${result.height} @ ${Math.round(result.fps)} FPS)`,
        `[Size Optimized] ${beforeMb} MB → ${afterMb} MB (${reductionPct}% smaller) in ${timeTaken}s`,
        `[Output Location] Saved to: ${finalDestPath}`
      ],
      inputUrl: originalUrl || sourceUrl,
      originalName: displaySourceName,
      outputName: finalFilename,
      outputUrl: `/outputs/${encodeURIComponent(finalFilename)}`,
      engine: `${engine ? `${engine} · ` : ''}${presetCfg.label}`,
      targetFps: Math.round(result.fps),
      timeTaken
    };
    saveHistoryItem(exportJob);

    return res.json({
      success: true,
      job: exportJob,
      beforeMb,
      afterMb,
      reductionPct,
      presetLabel: presetCfg.label
    });
  } catch (err) {
    console.error('Export preset error:', err);
    return res.status(500).json({ error: err.message || 'Export failed' });
  }
});

// Endpoint: Instant Video Thumbnail Delivery
app.get('/api/thumbnail', async (req, res) => {
  const target = (req.query.file || req.query.url || '').toString();
  if (!target) return res.status(400).send('Missing file parameter');

  const resolved = resolveMediaFilePath(target);
  if (!resolved || !fs.existsSync(resolved)) {
    return res.status(404).send('Media file not found');
  }

  const ext = path.extname(resolved).toLowerCase();
  if (['.mp4', '.mov', '.mkv', '.webm', '.avi', '.gif'].includes(ext)) {
    try {
      const stat = fs.statSync(resolved);
      const cleanBase = path.basename(resolved, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
      const thumbName = `${cleanBase}_${stat.size}.jpg`;
      const thumbPath = path.join(THUMBS_DIR, thumbName);

      if (fs.existsSync(thumbPath)) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.sendFile(thumbPath);
      }

      const ok = await generateVideoThumbnail(resolved, thumbPath);
      if (ok && fs.existsSync(thumbPath)) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.sendFile(thumbPath);
      }
    } catch (e) {
      console.error('Error serving video thumb:', e);
    }
  }

  return res.status(404).send('Thumbnail unavailable');
});

// Pre-warm history video thumbnails in background on startup
setTimeout(async () => {
  try {
    const list = loadHistory();
    for (const item of list) {
      const target = item.outputUrl || item.outputName || item.inputUrl;
      if (target) {
        const resolved = resolveMediaFilePath(target);
        if (resolved && fs.existsSync(resolved)) {
          const ext = path.extname(resolved).toLowerCase();
          const stat = fs.statSync(resolved);
          const cleanBase = path.basename(resolved, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
          const thumbName = `${cleanBase}_${stat.size}.jpg`;
          const thumbPath = path.join(THUMBS_DIR, thumbName);
          if (!fs.existsSync(thumbPath)) {
            await generateVideoThumbnail(resolved, thumbPath);
          }
        }
      }
    }
  } catch (err) {
    console.warn('Pre-warm thumbnails error:', err.message);
  }
}, 1500);

// Storage setup (Up to 4GB video files)
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
    cb(null, uniqueName);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 4 * 1024 * 1024 * 1024 }
});

// Active jobs, SSE listeners, active child processes, and cancelled job tracking
const jobs = new Map();
const sseClients = new Map();
const activeProcesses = new Map();
const cancelledJobs = new Set();

function pruneOldJobs() {
  if (jobs.size <= 50) return;
  const keys = Array.from(jobs.keys());
  for (let i = 0; i < keys.length - 50; i++) {
    const k = keys[i];
    const j = jobs.get(k);
    if (j && (j.status === 'completed' || j.status === 'failed')) {
      jobs.delete(k);
      cancelledJobs.delete(k);
    }
  }
}

function notifyJobUpdate(jobId) {
  const job = jobs.get(jobId);
  const clients = sseClients.get(jobId) || [];
  if (job && clients.length > 0) {
    const data = JSON.stringify(job);
    clients.forEach(res => {
      try { res.write(`data: ${data}\n\n`); } catch { }
    });
  }
}

// 1. Status & Available Video Engines
app.get('/api/status', (_req, res) => {
  const rifeAvailable = !!(RIFE_EXE && fs.existsSync(RIFE_EXE));
  const ffmpegAvailable = !!(FFMPEG_EXE && fs.existsSync(FFMPEG_EXE));
  const maxineAvailable = !!(MAXINE_EXE && fs.existsSync(MAXINE_EXE));
  const dlss5NrAvailable = !!(DLSS5_NR_EXE && fs.existsSync(DLSS5_NR_EXE));

  res.json({
    status: 'online',
    platform: process.platform,
    gpuName: detectedGpuName,
    videoEngines: {
      rifeAvailable,
      ffmpegAvailable,
      maxineAvailable,
      dlss5NrAvailable,
      ngxVsrAvailable: NGX_VSR_AVAILABLE,
      dlssgAvailable: NGX_DLSSG_AVAILABLE,
      ngxEngineSource: NGX_ENGINE_SOURCE,
      ngxEngineDir: dlss5NrAvailable ? DLSS5_NR_DIR : null,
      rifeModels: ['rife-v4.6', 'rife-anime', 'rife-UHD', 'rife-HD', 'rife-v4.26']
    },
    basePath: APP_DIR
  });
});

// 1b. Optional RTX NGX Engine Pack Manager (1-click download, cancel & offline import)
app.get('/api/ngx-engine/status', (_req, res) => {
  const installed = !!(DLSS5_NR_EXE && fs.existsSync(DLSS5_NR_EXE));
  res.json({
    installed,
    vsrAvailable: NGX_VSR_AVAILABLE,
    dlssgAvailable: NGX_DLSSG_AVAILABLE,
    source: NGX_ENGINE_SOURCE,
    activeDir: installed ? DLSS5_NR_DIR : null,
    defaultInstallDir: getDefaultNgxInstallDir(),
    downloadUrl: NGX_ENGINE_DOWNLOAD_URLS[0],
    ...ngxDownloadState
  });
});

app.post('/api/ngx-engine/download', async (_req, res) => {
  if (ngxDownloadState.active) {
    return res.json({ started: true, alreadyRunning: true });
  }

  ngxDownloadAbort = new AbortController();
  Object.assign(ngxDownloadState, {
    active: true,
    phase: 'connecting',
    percent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    message: 'Connecting to GitHub Release...',
    error: null
  });

  res.json({ started: true });

  const targetDir = getDefaultNgxInstallDir();
  const tempZip = path.join(os.tmpdir(), `liftdaframe-ngx-${Date.now()}.zip`);

  try {
    let response = null;
    for (const url of NGX_ENGINE_DOWNLOAD_URLS) {
      const attempt = await fetch(url, { signal: ngxDownloadAbort.signal, redirect: 'follow' });
      if (attempt.ok && attempt.body) {
        response = attempt;
        break;
      }
    }
    if (!response || !response.ok || !response.body) {
      throw new Error('Could not reach the RTX NGX Pack release asset on GitHub.');
    }

    const total = Number(response.headers.get('content-length') || 0);
    ngxDownloadState.phase = 'downloading';
    ngxDownloadState.totalBytes = total;
    ngxDownloadState.message = 'Downloading RTX NGX Pack...';

    const writer = fs.createWriteStream(tempZip);
    const reader = response.body.getReader();
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      ngxDownloadState.downloadedBytes = received;
      if (total > 0) {
        ngxDownloadState.percent = Math.min(92, Math.round((received / total) * 92));
      }
      if (!writer.write(Buffer.from(value))) {
        await new Promise((r) => writer.once('drain', r));
      }
    }
    await new Promise((resolve, reject) => {
      writer.end((err) => (err ? reject(err) : resolve()));
    });

    ngxDownloadState.phase = 'extracting';
    ngxDownloadState.percent = 95;
    ngxDownloadState.message = 'Extracting RTX NGX Pack into AppData...';

    fs.rmSync(targetDir, { recursive: true, force: true });
    await extractZipToDir(tempZip, targetDir);
    if (fs.existsSync(tempZip)) fs.unlinkSync(tempZip);

    const found = inspectNgxCandidateDir(targetDir);
    if (!found) {
      throw new Error('Extracted archive did not contain run_dlss5.py and embedded Python runtime.');
    }
    saveNgxEngineDir(found.dir);
    refreshNgxEngine();

    Object.assign(ngxDownloadState, {
      active: false,
      phase: 'done',
      percent: 100,
      message: 'RTX NGX Pack installed and ready!',
      error: null
    });
  } catch (err) {
    if (fs.existsSync(tempZip)) {
      try { fs.unlinkSync(tempZip); } catch { }
    }
    const cancelled = err?.name === 'AbortError';
    Object.assign(ngxDownloadState, {
      active: false,
      phase: cancelled ? 'idle' : 'error',
      percent: 0,
      message: cancelled ? 'Download cancelled.' : '',
      error: cancelled ? null : (err?.message || String(err))
    });
  } finally {
    ngxDownloadAbort = null;
  }
});

app.post('/api/ngx-engine/cancel', (_req, res) => {
  if (ngxDownloadAbort) {
    try { ngxDownloadAbort.abort(); } catch { }
  }
  res.json({ cancelled: true });
});

app.post('/api/ngx-engine/import-folder', async (req, res) => {
  try {
    let folderPath = req.body?.folderPath;
    if (!folderPath && req.body?.browse) {
      folderPath = await pickNativeWindowsPath('folder');
      if (!folderPath) return res.json({ cancelled: true });
    }
    const found = inspectNgxCandidateDir(folderPath);
    if (!found) {
      return res.status(400).json({ error: 'Selected folder does not contain run_dlss5.py and the embedded Python runtime.' });
    }
    saveNgxEngineDir(found.dir);
    refreshNgxEngine();
    res.json({ success: true, activeDir: found.dir, vsrAvailable: found.vsrAvailable, dlssgAvailable: found.dlssgAvailable });
  } catch (err) {
    res.status(500).json({ error: err?.message || String(err) });
  }
});

app.post('/api/ngx-engine/import-zip', async (req, res) => {
  try {
    let zipPath = req.body?.zipPath;
    if (!zipPath && req.body?.browse) {
      zipPath = await pickNativeWindowsPath('zip');
      if (!zipPath) return res.json({ cancelled: true });
    }
    if (!zipPath || !fs.existsSync(zipPath)) {
      return res.status(400).json({ error: 'ZIP file not found.' });
    }
    const targetDir = getDefaultNgxInstallDir();
    fs.rmSync(targetDir, { recursive: true, force: true });
    await extractZipToDir(zipPath, targetDir);
    const found = inspectNgxCandidateDir(targetDir);
    if (!found) {
      return res.status(400).json({ error: 'ZIP archive did not contain a valid RTX NGX Engine folder.' });
    }
    saveNgxEngineDir(found.dir);
    refreshNgxEngine();
    res.json({ success: true, activeDir: found.dir, vsrAvailable: found.vsrAvailable, dlssgAvailable: found.dlssgAvailable });
  } catch (err) {
    res.status(500).json({ error: err?.message || String(err) });
  }
});

// 2. Direct Job Status
app.get('/api/job/:jobId', (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (job) {
    res.json(job);
  } else {
    res.status(404).json({ error: 'Job not found' });
  }
});

// 3. Cancel Job Endpoint
app.post('/api/job/:jobId/cancel', (req, res) => {
  const jobId = path.basename(req.params.jobId || '');
  if (!jobId) return res.status(400).json({ error: 'Invalid jobId' });

  cancelledJobs.add(jobId);

  const child = activeProcesses.get(jobId);
  if (child) {
    try {
      if (process.platform === 'win32' && child.pid) {
        const killer = spawn('taskkill', ['/pid', child.pid.toString(), '/f', '/t']);
        killer.on('error', () => { });
      } else {
        child.kill('SIGKILL');
      }
    } catch (killErr) {
      console.error('Error killing process:', killErr);
    }
    activeProcesses.delete(jobId);
  }

  const job = jobs.get(jobId);
  if (job) {
    job.status = 'failed';
    job.error = 'Cancelled by user';
    job.logs.push('[User] Job cancelled by user request');
    notifyJobUpdate(jobId);
  }

  const jobTempDir = path.resolve(TEMP_DIR, jobId);
  if (isPathInside(jobTempDir, TEMP_DIR)) {
    try {
      if (fs.existsSync(jobTempDir)) {
        fs.rmSync(jobTempDir, { recursive: true, force: true });
      }
    } catch (rmErr) {
      console.warn('Failed to remove temp dir on cancel:', rmErr.message);
    }
  }

  res.json({ success: true });
});

// Settings & Output Folder Endpoints
app.get('/api/settings', async (_req, res) => {
  const customDir = getOutputDir();
  const cacheBytes = await getDirectorySizeAsync(TEMP_DIR);
  res.json({
    outputDirectory: customDir,
    defaultOutputDirectory: OUTPUTS_DIR,
    cacheSizeMb: (cacheBytes / (1024 * 1024)).toFixed(1),
    cacheBytes
  });
});

app.post('/api/settings', (req, res) => {
  const { outputDirectory } = req.body;
  if (!outputDirectory || typeof outputDirectory !== 'string') {
    return res.status(400).json({ error: 'Output directory required' });
  }
  const success = saveOutputDir(outputDirectory);
  if (success) {
    res.json({ success: true, outputDirectory: getOutputDir() });
  } else {
    res.status(500).json({ error: 'Failed to save output directory' });
  }
});

// System Paths & Presets
app.get('/api/system-paths', (_req, res) => {
  const home = process.env.USERPROFILE || process.env.HOME || '';
  const drives = ['C:\\', 'D:\\', 'E:\\', 'F:\\', 'G:\\'].filter(d => fs.existsSync(d));
  res.json({
    default: OUTPUTS_DIR,
    videos: path.join(home, 'Videos'),
    downloads: path.join(home, 'Downloads'),
    desktop: path.join(home, 'Desktop'),
    documents: path.join(home, 'Documents'),
    drives
  });
});

// Browse Directories Endpoint
app.get('/api/browse-dir', (req, res) => {
  try {
    let target = (req.query.path || getOutputDir() || 'D:\\').toString();
    if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) {
      target = fs.existsSync('D:\\') ? 'D:\\' : 'C:\\';
    }
    const entries = fs.readdirSync(target, { withFileTypes: true });
    const folders = [];
    for (const e of entries) {
      try {
        if (e.isDirectory() && !e.name.startsWith('$') && !e.name.startsWith('.') && e.name !== 'System Volume Information') {
          folders.push(e.name);
        }
      } catch { }
    }
    folders.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

    res.json({
      currentPath: target,
      parentPath: path.dirname(target) !== target ? path.dirname(target) : null,
      folders
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Open Output Folder in Windows File Explorer
app.post('/api/open-folder', (req, res) => {
  const rawDir = typeof req.body?.path === 'string' && req.body.path.trim() ? req.body.path.trim() : getOutputDir();
  const targetDir = path.resolve(rawDir);
  if (fs.existsSync(targetDir) && fs.statSync(targetDir).isDirectory()) {
    const child = spawn('explorer.exe', [targetDir]);
    child.on('error', () => { });
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Folder does not exist' });
  }
});

// Purge Temporary Video Frame Cache
app.post('/api/clean-cache', async (_req, res) => {
  const beforeBytes = await getDirectorySizeAsync(TEMP_DIR);
  cleanTempDirectory();
  const afterBytes = await getDirectorySizeAsync(TEMP_DIR);
  const freedMb = Math.max(0, (beforeBytes - afterBytes) / (1024 * 1024)).toFixed(1);
  res.json({ success: true, freedMb, currentCacheMb: (afterBytes / (1024 * 1024)).toFixed(1) });
});

// 4. SSE Progress Stream
app.get('/api/progress/:jobId', (req, res) => {
  const { jobId } = req.params;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  if (!sseClients.has(jobId)) sseClients.set(jobId, []);
  sseClients.get(jobId).push(res);

  const job = jobs.get(jobId);
  if (job) {
    res.write(`data: ${JSON.stringify(job)}\n\n`);
  }

  req.on('close', () => {
    const current = (sseClients.get(jobId) || []).filter(c => c !== res);
    if (current.length > 0) {
      sseClients.set(jobId, current);
    } else {
      sseClients.delete(jobId);
    }
  });
});

// Helper to probe source video FPS, duration, and dimensions with FFmpeg
async function probeVideo(videoPath, jobId) {
  return new Promise((resolve, reject) => {
    if (!FFMPEG_EXE || !fs.existsSync(FFMPEG_EXE)) {
      return reject(new Error('FFmpeg binary not found in engine directory.'));
    }
    const p = spawn(FFMPEG_EXE, ['-i', videoPath]);
    if (jobId) activeProcesses.set(jobId, p);
    let stderr = '';
    p.stderr.on('data', (d) => { stderr += d.toString(); });
    p.on('error', (err) => {
      if (jobId) activeProcesses.delete(jobId);
      reject(new Error(`Failed to spawn FFmpeg probe: ${err.message}`));
    });
    p.on('close', () => {
      if (jobId) activeProcesses.delete(jobId);
      let fps = 30;
      const fpsMatch = stderr.match(/(\d+(?:\.\d+)?)\s*fps/);
      if (fpsMatch) fps = parseFloat(fpsMatch[1]);

      let duration = 0;
      const durMatch = stderr.match(/Duration:\s*(\d+):(\d+):(\d+\.\d+)/);
      if (durMatch) {
        const hours = parseFloat(durMatch[1]);
        const minutes = parseFloat(durMatch[2]);
        const seconds = parseFloat(durMatch[3]);
        duration = hours * 3600 + minutes * 60 + seconds;
      }

      let width = 1920;
      let height = 1080;
      const resMatch = stderr.match(/,\s*(\d{2,5})x(\d{2,5})/);
      if (resMatch) {
        width = parseInt(resMatch[1], 10);
        height = parseInt(resMatch[2], 10);
      }

      resolve({ fps, duration, width, height });
    });
  });
}

// 5. Video Process Request
// Pipeline Order:
// - Dual Modes ('combined', 'dlss5_combined'): Stage 1 = RIFE FPS Interpolation -> Stage 2 = RTX VSR or DLSS 5 NR -> Stage 3 = Audio Mux & +faststart
// - Single Modes ('interpolate', 'rtx_vsr', 'dlss5_nr'): Single AI stage -> Audio Mux & +faststart
app.post('/api/video-process', upload.single('video'), async (req, res) => {
  try {
    let inputPath = req.file?.path || null;
    let inputFilename = req.file?.filename || null;
    let originalName = req.file?.originalname || null;
    let inputSize = req.file?.size || 0;

    // Support direct zero-upload reuse of an already rendered video on disk
    if (!inputPath && req.body?.sourceUrl) {
      const resolvedSource = resolveMediaFilePath(req.body.sourceUrl.toString());
      if (!resolvedSource || !fs.existsSync(resolvedSource)) {
        return res.status(404).json({ error: 'Selected rendered video file was not found on disk.' });
      }
      const ext = path.extname(resolvedSource) || '.mp4';
      inputFilename = `${Date.now()}-reused-${Math.random().toString(36).substring(2, 7)}${ext}`;
      inputPath = path.join(UPLOADS_DIR, inputFilename);
      fs.copyFileSync(resolvedSource, inputPath);
      inputSize = fs.statSync(inputPath).size;
      originalName = (req.body.sourceName || path.basename(resolvedSource)).toString();
    }

    if (!inputPath || !inputFilename || !originalName) {
      return res.status(400).json({ error: 'No video file or rendered source video provided' });
    }

    const rawMode = (req.body.mode || 'interpolate').toString();
    // Accept 'rife' as an alias for 'interpolate'
    const mode = rawMode === 'rife' ? 'interpolate' : rawMode;
    const validModes = ['interpolate', 'rtx_vsr', 'combined', 'dlss5_nr', 'dlss5_combined'];
    if (!validModes.includes(mode)) {
      return res.status(400).json({ error: `Unsupported video processing mode: ${mode}` });
    }

    const {
      fpsEngine = 'dlssg',
      dlssgEngine = 'Auto',
      rifeModel = 'rife-v4.6',
      targetFps = '60',
      vsrEngine = 'ngx_vsr',
      rtxScale = '2',
      vsrQuality = '4',
      vsrHdr = 'false',
      rtxStrength = '1.0',
      rtxMode = '1',
      dlss5Style = 'natural',
      dlss5Intensity,
      dlss5LocalTone,
      dlss5LocalStructure,
      dlss5SkinStrength,
      dlss5AutoMask = 'true',
      dlss5Passes = '1',
      outputPreset: rawOutputPreset = 'optimized'
    } = req.body;

    const outputPreset = DELIVERY_PRESETS[rawOutputPreset] ? rawOutputPreset : 'optimized';
    const activePresetCfg = DELIVERY_PRESETS[outputPreset];

    const jobId = `video-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const activeOutputDir = getOutputDir();
    if (!fs.existsSync(activeOutputDir)) fs.mkdirSync(activeOutputDir, { recursive: true });

    const jobTempDir = path.join(TEMP_DIR, jobId);
    fs.mkdirSync(jobTempDir, { recursive: true });
    const audioPath = path.join(jobTempDir, 'audio.aac');
    const tempFinalOutputPath = path.join(jobTempDir, 'final_muxed.mp4');

    const isRifeStage = mode === 'interpolate' || mode === 'combined' || mode === 'dlss5_combined';
    const requestedFps = parseInt(targetFps, 10) || 60;
    const useDlssg = fpsEngine === 'dlssg' && NGX_DLSSG_AVAILABLE;
    let useNgxVsr = vsrEngine === 'ngx_vsr' && NGX_VSR_AVAILABLE;
    const isHdrEnabled = useNgxVsr && (vsrHdr === 'true' || vsrHdr === true);

    const { cleanBase, prevEngines } = extractCleanSourceAndPrevEngines(originalName);
    const provisionalEngineTag = buildSmartEngineTag({
      mode,
      useDlssg,
      rifeModel,
      useNgxVsr,
      rtxScale,
      dlss5Style,
      prevEngines
    });
    let outputFilename = `${cleanBase}_${provisionalEngineTag}${isHdrEnabled ? '_HDR10' : ''}.mp4`;
    let outputPath = tempFinalOutputPath;

    const fpsLabel = useDlssg ? `DLSS-FG ${requestedFps}FPS` : `RIFE ${requestedFps}FPS (${rifeModel})`;
    const vsrLabel = useNgxVsr
      ? `NGX RTX VSR ${rtxScale}X${isHdrEnabled ? ' + TrueHDR' : ''}`
      : `Maxine RTX VSR (${rtxScale}X)`;

    let engineTitle = fpsLabel;
    if (mode === 'rtx_vsr') engineTitle = vsrLabel;
    if (mode === 'combined') engineTitle = `${fpsLabel} → ${vsrLabel}`;
    if (mode === 'dlss5_nr') engineTitle = `DLSS 5 Neural Rendering (${dlss5Style === 'cinematic' ? 'Cinematic' : 'Natural'} · ${dlss5Passes}p)`;
    if (mode === 'dlss5_combined') engineTitle = `${fpsLabel} → DLSS 5 NR`;

    const jobData = {
      jobId,
      mediaType: 'video',
      status: 'pending',
      progress: 0,
      logs: [
        `[Init] Video Synthesis Session ${jobId}`,
        `[Source Media] ${originalName} (${(inputSize / (1024 * 1024)).toFixed(2)} MB)${!req.file ? ' [Reused Render]' : ''}`,
        `[Engine Target] ${engineTitle} · Delivery: ${activePresetCfg.label}`
      ],
      inputUrl: `/uploads/${encodeURIComponent(inputFilename)}`,
      originalName,
      outputName: outputFilename,
      engine: engineTitle,
      ...(isRifeStage ? { targetFps: requestedFps } : {})
    };
    jobs.set(jobId, jobData);
    pruneOldJobs();

    res.json({ jobId, message: 'Video synthesis started', job: jobData });

    jobData.status = 'processing';
    notifyJobUpdate(jobId);

    const checkCancelled = () => {
      if (cancelledJobs.has(jobId) || jobData.status === 'failed') {
        throw new Error('CANCELLED');
      }
    };

    (async () => {
      const startTime = Date.now();
      try {
        // Step 1: Probe exact source metrics
        jobData.logs.push('[Step 1] Probing source video container & stream metrics...');
        const meta = await probeVideo(inputPath, jobId);
        checkCancelled();

        const sourceFps = meta.fps || 30;
        let currentWidth = meta.width;
        let currentHeight = meta.height;
        let currentFps = sourceFps;

        jobData.logs.push(`[Metrics] Source: ${currentWidth}x${currentHeight} • ${sourceFps.toFixed(2)} FPS • Duration: ${meta.duration.toFixed(2)}s`);
        jobData.progress = 5;
        notifyJobUpdate(jobId);

        // Step 2: Extract Audio as high-bitrate AAC once
        jobData.logs.push('[Step 2] Extracting audio stream...');
        await new Promise((resolve) => {
          const p = spawn(FFMPEG_EXE, ['-y', '-i', inputPath, '-vn', '-c:a', 'aac', '-b:a', '320k', audioPath]);
          activeProcesses.set(jobId, p);
          p.on('close', () => {
            activeProcesses.delete(jobId);
            resolve(true);
          });
          p.on('error', () => {
            activeProcesses.delete(jobId);
            resolve(false);
          });
        });
        checkCancelled();

        const hasAudio = fs.existsSync(audioPath) && fs.statSync(audioPath).size > 100;
        let workingVideoPath = inputPath;
        let finalFileReady = false;

        // ============================================================================
        // STAGE A: Frame Interpolation (Runs FIRST in Dual Modes & Interpolate Mode)
        // Supports NVIDIA DLSS Frame Gen v310.9 (nvngx_dlssg) OR RIFE Optical Flow
        // ============================================================================
        if (isRifeStage) {
          const isDual = mode === 'combined' || mode === 'dlss5_combined';

          if (useDlssg) {
            if (sourceFps >= requestedFps - 2) {
              jobData.logs.push(`[DLSS-FG] Source is already ${sourceFps.toFixed(1)} FPS (target ${requestedFps} FPS) — skipping redundant interpolation.`);
              jobData.targetFps = Math.round(sourceFps);
              notifyJobUpdate(jobId);
            } else {
              const dlssgOut = path.join(jobTempDir, 'dlssg_interpolated.mp4');
              const pStart = 8;
              const pSpan = isDual ? 44 : 84;

              jobData.logs.push(`[DLSS-FG] Hardware NVIDIA DLSS Frame Generation v310.9 (NVOF Optical Flow + Tensor Cores): ${sourceFps.toFixed(1)} FPS → ${requestedFps} FPS (Zero Disk PNG Cache)...`);
              jobData.progress = pStart;
              notifyJobUpdate(jobId);

              const dlssgArgs = [
                DLSS5_RUNNER_SCRIPT,
                '--task', 'dlssg',
                '--input', workingVideoPath,
                '--output', dlssgOut,
                '--target-fps', requestedFps.toString(),
                '--dlssg-engine', dlssgEngine || 'Auto',
                '--codec', 'H.264 (NVIDIA NVENC)'
              ];

              await new Promise((resolve, reject) => {
                let reportedPath = null;
                const child = spawn(DLSS5_PYTHON_EXE, dlssgArgs, { cwd: DLSS5_NR_DIR, env: PY_UTF8_ENV });
                activeProcesses.set(jobId, child);

                child.stdout.on('data', d => {
                  const str = d.toString();
                  for (const line of str.split('\n')) {
                    const trimmed = line.trim();
                    if (!trimmed) continue;
                    jobData.logs.push(`[DLSS-FG] ${trimmed}`);
                    const cm = trimmed.match(/^COMPLETED:\s*(.+)$/);
                    if (cm) reportedPath = cm[1].trim();
                    const m = trimmed.match(/PROGRESS:\s*(\d+)%/i);
                    if (m) {
                      const pct = parseInt(m[1], 10);
                      jobData.progress = Math.min(isDual ? 52 : 93, pStart + Math.round((pct / 100) * pSpan));
                      notifyJobUpdate(jobId);
                    }
                  }
                });

                child.stderr.on('data', d => {
                  const str = d.toString().trim();
                  if (str) jobData.logs.push(`[DLSS-FG Info] ${str}`);
                });

                child.on('error', err => {
                  activeProcesses.delete(jobId);
                  reject(new Error(`Failed to launch DLSS Frame Generation: ${err.message}`));
                });

                child.on('close', code => {
                  activeProcesses.delete(jobId);
                  const produced = code === 0 ? resolveRunnerOutput(reportedPath, dlssgOut) : null;
                  if (produced) {
                    workingVideoPath = produced;
                    currentFps = requestedFps;
                    jobData.targetFps = requestedFps;
                    resolve(true);
                  } else {
                    reject(new Error(`NVIDIA DLSS Frame Generation exited with code ${code}`));
                  }
                });
              });
              checkCancelled();

              if (isDual) {
                jobData.logs.push(`[Dual AI] Stage 1 (${requestedFps} FPS DLSS Frame Gen) complete → Starting Stage 2...`);
                jobData.progress = 52;
                notifyJobUpdate(jobId);
              }
            }
          } else {
            if (!RIFE_EXE || !fs.existsSync(RIFE_EXE)) {
              throw new Error('RIFE frame interpolation engine not found in engine/rife-ncnn-vulkan/');
            }

            const needPass1 = (requestedFps <= 60 && sourceFps < 55) || (requestedFps >= 120 && sourceFps < 105);
            const needPass2 = (requestedFps >= 120 && sourceFps < 45);

            if (!needPass1) {
              jobData.logs.push(`[RIFE] Source is already ${sourceFps.toFixed(1)} FPS (target ${requestedFps} FPS) — skipping redundant interpolation.`);
              jobData.targetFps = Math.round(sourceFps);
              notifyJobUpdate(jobId);
            } else {
            const framesIn = path.join(jobTempDir, 'frames_in');
            const framesPass1 = path.join(jobTempDir, 'frames_pass1');
            const framesPass2 = path.join(jobTempDir, 'frames_pass2');
            fs.mkdirSync(framesIn, { recursive: true });
            fs.mkdirSync(framesPass1, { recursive: true });
            if (needPass2) fs.mkdirSync(framesPass2, { recursive: true });

            jobData.logs.push(`[RIFE] Extracting ${currentWidth}x${currentHeight} source frames for optical-flow synthesis...`);
            jobData.progress = 8;
            notifyJobUpdate(jobId);

            await new Promise((resolve, reject) => {
              const p = spawn(FFMPEG_EXE, [
                '-y',
                '-i', workingVideoPath,
                '-qscale:v', '1',
                '-qmin', '1',
                '-qmax', '1',
                path.join(framesIn, '%08d.png')
              ]);
              activeProcesses.set(jobId, p);
              p.on('error', err => {
                activeProcesses.delete(jobId);
                reject(new Error(`Frame extraction error: ${err.message}`));
              });
              p.on('close', code => {
                activeProcesses.delete(jobId);
                code === 0 ? resolve(true) : reject(new Error('Frame extraction failed'));
              });
            });
            checkCancelled();

            const frameCount = fs.readdirSync(framesIn).length;
            jobData.logs.push(`[Frames] Extracted ${frameCount} frames.`);

            const isUHD = (currentWidth >= 1280 || currentHeight >= 1280);
            const pStart1 = 12;
            const pSpan1 = needPass2 ? (isDual ? 16 : 35) : (isDual ? 34 : 72);

            jobData.logs.push(`[RIFE] Synthesizing Pass 1 (2X Motion) with RIFE (${rifeModel})${isUHD ? ' [UHD Mode]' : ''} on GPU...`);
            const rifeArgs1 = ['-i', framesIn, '-o', framesPass1, '-m', rifeModel, '-g', '0'];
            if (isUHD) rifeArgs1.push('-u');

            await new Promise((resolve, reject) => {
              const child = spawn(RIFE_EXE, rifeArgs1, { cwd: path.dirname(RIFE_EXE) });
              activeProcesses.set(jobId, child);

              const onRifeOut = (d) => {
                const match = d.toString().match(/(\d+(?:\.\d+)?)%/);
                if (match) {
                  jobData.progress = pStart1 + Math.round((parseFloat(match[1]) / 100) * pSpan1);
                  notifyJobUpdate(jobId);
                }
              };
              child.stdout.on('data', onRifeOut);
              child.stderr.on('data', onRifeOut);
              child.on('error', err => {
                activeProcesses.delete(jobId);
                reject(new Error(`Failed to launch RIFE Pass 1: ${err.message}`));
              });
              child.on('close', code => {
                activeProcesses.delete(jobId);
                code === 0 ? resolve(true) : reject(new Error(`RIFE Pass 1 exited with code ${code}`));
              });
            });
            checkCancelled();

            // Free uncompressed input frames immediately
            try { fs.rmSync(framesIn, { recursive: true, force: true }); } catch { }

            let finalFramesDir = framesPass1;
            let finalFps = sourceFps * 2;

            // Pass 2 (4X Hyper Motion for 120 FPS)
            if (needPass2) {
              const pStart2 = pStart1 + pSpan1;
              const pSpan2 = isDual ? 18 : 37;
              jobData.logs.push(`[RIFE] Synthesizing Pass 2 (4X 120 FPS Hyper Motion)...`);
              notifyJobUpdate(jobId);

              const rifeArgs2 = ['-i', framesPass1, '-o', framesPass2, '-m', rifeModel, '-g', '0'];
              if (isUHD) rifeArgs2.push('-u');

              await new Promise((resolve, reject) => {
                const child2 = spawn(RIFE_EXE, rifeArgs2, { cwd: path.dirname(RIFE_EXE) });
                activeProcesses.set(jobId, child2);

                const onRife2Out = (d) => {
                  const match = d.toString().match(/(\d+(?:\.\d+)?)%/);
                  if (match) {
                    jobData.progress = pStart2 + Math.round((parseFloat(match[1]) / 100) * pSpan2);
                    notifyJobUpdate(jobId);
                  }
                };
                child2.stdout.on('data', onRife2Out);
                child2.stderr.on('data', onRife2Out);
                child2.on('error', err => {
                  activeProcesses.delete(jobId);
                  reject(new Error(`Failed to launch RIFE Pass 2: ${err.message}`));
                });
                child2.on('close', code => {
                  activeProcesses.delete(jobId);
                  code === 0 ? resolve(true) : reject(new Error(`RIFE Pass 2 exited with code ${code}`));
                });
              });
              checkCancelled();

              try { fs.rmSync(framesPass1, { recursive: true, force: true }); } catch { }
              finalFramesDir = framesPass2;
              finalFps = sourceFps * 4;
            }

            if (Math.abs(finalFps - requestedFps) <= 5) {
              finalFps = requestedFps;
            }
            currentFps = finalFps;
            jobData.targetFps = Math.round(finalFps);

            // Encode synthesized frames:
            // - If RIFE-only with master/optimized preset, encode directly to outputPath with audio & +faststart
            // - If Dual AI or Social Preset (IG/YT/Compact), encode high-bitrate intermediate MP4 for Stage 2 / Stage D
            const needsPostStage = isDual || !['master', 'optimized'].includes(outputPreset);
            const rifeEncodeDest = needsPostStage ? path.join(jobTempDir, 'rife_interpolated.mp4') : outputPath;
            const includeAudioNow = !needsPostStage && hasAudio;

            jobData.logs.push(
              isDual
                ? `[RIFE] Encoding ${finalFps.toFixed(0)} FPS intermediate stream for Stage 2 Upscale...`
                : `[Encoding] Re-encoding ${finalFps.toFixed(0)} FPS MP4 via NVIDIA NVENC...`
            );
            jobData.progress = isDual ? 48 : 88;
            notifyJobUpdate(jobId);

            const gopSize = Math.max(15, Math.round(finalFps * 2)).toString();
            const buildEncArgs = (useNvenc) => {
              const args = [
                '-y',
                '-framerate', finalFps.toString(),
                '-i', path.join(finalFramesDir, '%08d.png')
              ];
              if (includeAudioNow) {
                args.push(
                  '-i', audioPath,
                  '-map', '0:v:0',
                  '-map', '1:a:0',
                  '-c:a', 'copy',
                  '-shortest'
                );
              } else {
                args.push('-map', '0:v:0');
              }

              if (useNvenc) {
                args.push(
                  '-c:v', 'h264_nvenc',
                  '-preset', 'p4',
                  '-profile:v', 'high',
                  '-cq', isDual ? '16' : '20',
                  '-b:v', '0',
                  '-maxrate', isDual ? '60M' : '40M',
                  '-bufsize', isDual ? '120M' : '80M',
                  '-g', gopSize,
                  '-pix_fmt', 'yuv420p'
                );
              } else {
                args.push(
                  '-c:v', 'libx264',
                  '-preset', 'fast',
                  '-crf', isDual ? '16' : '19',
                  '-pix_fmt', 'yuv420p'
                );
              }

              if (!isDual) {
                args.push('-movflags', '+faststart');
              }
              args.push(rifeEncodeDest);
              return args;
            };

            const nvencSuccess = await new Promise((resolve) => {
              const enc = spawn(FFMPEG_EXE, buildEncArgs(true));
              activeProcesses.set(jobId, enc);
              enc.on('error', () => {
                activeProcesses.delete(jobId);
                resolve(false);
              });
              enc.on('close', code => {
                activeProcesses.delete(jobId);
                resolve(code === 0 && fs.existsSync(rifeEncodeDest));
              });
            });
            checkCancelled();

            if (!nvencSuccess) {
              jobData.logs.push('[Encoding] NVENC hardware encoder unavailable, falling back to CPU x264 encoder...');
              notifyJobUpdate(jobId);

              const cpuSuccess = await new Promise((resolve) => {
                const encCpu = spawn(FFMPEG_EXE, buildEncArgs(false));
                activeProcesses.set(jobId, encCpu);
                encCpu.on('error', () => {
                  activeProcesses.delete(jobId);
                  resolve(false);
                });
                encCpu.on('close', code => {
                  activeProcesses.delete(jobId);
                  resolve(code === 0 && fs.existsSync(rifeEncodeDest));
                });
              });
              checkCancelled();

              if (!cpuSuccess) {
                throw new Error('Failed to encode RIFE interpolated frames.');
              }
            }

            // Purge synthesized frames directory immediately
            try { fs.rmSync(finalFramesDir, { recursive: true, force: true }); } catch { }

            workingVideoPath = rifeEncodeDest;
            if (!needsPostStage) {
              finalFileReady = true;
            } else if (isDual) {
              jobData.logs.push(`[Dual AI] Stage 1 (${finalFps.toFixed(0)} FPS RIFE) complete → Starting Stage 2 Super Resolution...`);
              jobData.progress = 52;
              notifyJobUpdate(jobId);
            }
          }
          }
        }

        // ============================================================================
        // STAGE B: RTX Video Super Resolution (VSR) (Runs SECOND in 'combined')
        // Supports NVIDIA NGX RTX VSR v1.1 + TrueHDR (nvngx_vsr) OR NVIDIA Maxine VSR
        // ============================================================================
        if (mode === 'rtx_vsr' || mode === 'combined') {
          const isDual = mode === 'combined';
          const scaleMultiplier = parseNum(rtxScale, 2);

          const runNgxVsrPass = async () => {
            const pStart = isDual ? 54 : 10;
            const pSpan = isDual ? 38 : 82;
            const qLevel = Math.max(1, Math.min(4, parseInt(vsrQuality, 10) || 4));
            const outExt = isHdrEnabled ? '.mkv' : '.mp4';
            const ngxVsrOut = path.join(jobTempDir, `ngx_vsr_output${outExt}`);

            jobData.logs.push(`[NGX VSR v1.1] Upscaling ${currentFps.toFixed(0)} FPS video ${scaleMultiplier}X (${currentWidth}x${currentHeight} → ${Math.round(currentWidth * scaleMultiplier)}x${Math.round(currentHeight * scaleMultiplier)}) · Quality=${qLevel} · TrueHDR=${isHdrEnabled ? 'ON (10-bit HDR10)' : 'OFF'}...`);
            jobData.progress = pStart;
            notifyJobUpdate(jobId);

            const ngxArgs = [
              DLSS5_RUNNER_SCRIPT,
              '--task', 'ngx_vsr',
              '--input', workingVideoPath,
              '--output', ngxVsrOut,
              '--vsr-scale', scaleMultiplier.toString(),
              '--vsr-quality', qLevel.toString(),
              '--vsr-hdr', isHdrEnabled ? 'true' : 'false',
              '--codec', isHdrEnabled ? 'H.265 (NVIDIA NVENC)' : 'H.264 (NVIDIA NVENC)'
            ];

            await new Promise((resolve, reject) => {
              let reportedPath = null;
              const child = spawn(DLSS5_PYTHON_EXE, ngxArgs, { cwd: DLSS5_NR_DIR, env: PY_UTF8_ENV });
              activeProcesses.set(jobId, child);

              child.stdout.on('data', d => {
                const str = d.toString();
                for (const line of str.split('\n')) {
                  const trimmed = line.trim();
                  if (!trimmed) continue;
                  jobData.logs.push(`[NGX VSR] ${trimmed}`);
                  const cm = trimmed.match(/^COMPLETED:\s*(.+)$/);
                  if (cm) reportedPath = cm[1].trim();
                  const m = trimmed.match(/PROGRESS:\s*(\d+)%/i);
                  if (m) {
                    const pct = parseInt(m[1], 10);
                    jobData.progress = Math.min(94, pStart + Math.round((pct / 100) * pSpan));
                    notifyJobUpdate(jobId);
                  }
                }
              });

              child.stderr.on('data', d => {
                const str = d.toString().trim();
                if (str) jobData.logs.push(`[NGX VSR Info] ${str}`);
              });

              child.on('error', err => {
                activeProcesses.delete(jobId);
                reject(new Error(`Failed to launch NVIDIA NGX VSR: ${err.message}`));
              });

              child.on('close', code => {
                activeProcesses.delete(jobId);
                const produced = code === 0 ? resolveRunnerOutput(reportedPath, ngxVsrOut) : null;
                if (produced) {
                  workingVideoPath = produced;
                  resolve(true);
                } else {
                  reject(new Error(`NVIDIA NGX RTX Video Super Resolution exited with code ${code}`));
                }
              });
            });
            checkCancelled();
            jobData.logs.push(`[NGX VSR v1.1] Successfully upscaled video ${scaleMultiplier}X via zero-copy CUDA Tensor Cores!`);
          };

          if (useNgxVsr) {
            await runNgxVsrPass();
          } else {
            try {
              if (!MAXINE_EXE || !fs.existsSync(MAXINE_EXE)) {
                throw new Error('NVIDIA Maxine RTX Video Super Resolution binary not found in engine/NVIDIA-Maxine/');
              }

              const pass1Multiplier = scaleMultiplier === 4 ? 2 : scaleMultiplier;
              let targetHeight1 = Math.round(currentHeight * pass1Multiplier);
              if (targetHeight1 % 2 !== 0) targetHeight1 += 1;

              const targetHeight2Candidate = Math.round(targetHeight1 * 2) + (Math.round(targetHeight1 * 2) % 2);
              const willRunPass2 = scaleMultiplier === 4 && targetHeight1 < 3840 && targetHeight2Candidate <= 4096;

              const pStart1 = isDual ? 54 : 10;
              const pSpan1 = willRunPass2 ? (isDual ? 19 : 40) : (isDual ? 38 : 82);

              jobData.logs.push(`[RTX VSR] Upscaling ${currentFps.toFixed(0)} FPS video ${scaleMultiplier}X (${currentWidth}x${currentHeight} -> ${Math.round(currentWidth * scaleMultiplier)}x${Math.round(currentHeight * scaleMultiplier)}) with NVIDIA Maxine Tensor Cores...`);
              jobData.progress = pStart1;
              notifyJobUpdate(jobId);

              const maxineOut1 = path.join(jobTempDir, 'maxine_upscaled_pass1.mp4');
              const maxineArgs1 = [
                `--in_file=${workingVideoPath}`,
                `--out_file=${maxineOut1}`,
                '--effect=SuperRes',
                `--resolution=${targetHeight1}`,
                `--mode=${rtxMode}`,
                `--strength=${rtxStrength}`,
                '--progress'
              ];

              await new Promise((resolve, reject) => {
                const child = spawn(MAXINE_EXE, maxineArgs1, { cwd: path.dirname(MAXINE_EXE) });
                activeProcesses.set(jobId, child);

                child.stderr.on('data', d => {
                  const match = d.toString().match(/(\d+)%/);
                  if (match) {
                    const pVal = parseInt(match[1], 10);
                    jobData.progress = pStart1 + Math.round((pVal / 100) * pSpan1);
                    notifyJobUpdate(jobId);
                  }
                });
                child.on('error', err => {
                  activeProcesses.delete(jobId);
                  reject(new Error(`Failed to launch NVIDIA Maxine: ${err.message}`));
                });
                child.on('close', code => {
                  activeProcesses.delete(jobId);
                  if (code === 0 && fs.existsSync(maxineOut1)) {
                    workingVideoPath = maxineOut1;
                    resolve(true);
                  } else {
                    reject(new Error(`NVIDIA Maxine RTX Super Resolution exited with code ${code}`));
                  }
                });
              });
              checkCancelled();

              // Pass 2 if 4X scale (Guarded to not exceed 4K / 4096px Tensor Core encoder limit)
              if (scaleMultiplier === 4) {
                if (!willRunPass2) {
                  jobData.logs.push('[RTX VSR] Video achieved 4K Ultra HD master resolution (Pass 1). GPU 4K Tensor Core limit reached.');
                } else {
                  const pStart2 = pStart1 + pSpan1;
                  const pSpan2 = isDual ? 19 : 42;
                  jobData.logs.push(`[RTX VSR] Running Pass 2 (Target: ${targetHeight2Candidate}p 4X Master)...`);
                  notifyJobUpdate(jobId);

                  const maxineOut2 = path.join(jobTempDir, 'maxine_upscaled_pass2.mp4');
                  const maxineArgs2 = [
                    `--in_file=${workingVideoPath}`,
                    `--out_file=${maxineOut2}`,
                    '--effect=SuperRes',
                    `--resolution=${targetHeight2Candidate}`,
                    `--mode=${rtxMode}`,
                    `--strength=${rtxStrength}`,
                    '--progress'
                  ];
                  await new Promise((resolve, reject) => {
                    const child2 = spawn(MAXINE_EXE, maxineArgs2, { cwd: path.dirname(MAXINE_EXE) });
                    activeProcesses.set(jobId, child2);

                    child2.stderr.on('data', d => {
                      const match = d.toString().match(/(\d+)%/);
                      if (match) {
                        const pVal = parseInt(match[1], 10);
                        jobData.progress = pStart2 + Math.round((pVal / 100) * pSpan2);
                        notifyJobUpdate(jobId);
                      }
                    });
                    child2.on('error', err => {
                      activeProcesses.delete(jobId);
                      reject(new Error(`Failed to launch NVIDIA Maxine Pass 2: ${err.message}`));
                    });
                    child2.on('close', code => {
                      activeProcesses.delete(jobId);
                      if (code === 0 && fs.existsSync(maxineOut2)) {
                        workingVideoPath = maxineOut2;
                        resolve(true);
                      } else {
                        reject(new Error(`NVIDIA Maxine Pass 2 exited with code ${code}`));
                      }
                    });
                  });
                  checkCancelled();
                }
              }

              jobData.logs.push('[RTX VSR] Successfully upscaled video via Tensor Cores!');
            } catch (maxineErr) {
              checkCancelled();
              if (NGX_VSR_AVAILABLE) {
                jobData.logs.push(`[RTX VSR] Maxine OpenCV encoder limit hit (${maxineErr.message}) — automatically falling back to NVIDIA NGX VSR v1.1 (CUDA)...`);
                notifyJobUpdate(jobId);
                useNgxVsr = true;
                await runNgxVsrPass();
              } else {
                throw maxineErr;
              }
            }
          }
        }

        // ============================================================================
        // STAGE C: DLSS 5 Neural Rendering (Runs SECOND in 'dlss5_combined')
        // ============================================================================
        if (mode === 'dlss5_nr' || mode === 'dlss5_combined') {
          if (!DLSS5_PYTHON_EXE || !DLSS5_RUNNER_SCRIPT) {
            throw new Error('DLSS 5 Neural Rendering runtime not found in engine/dlss5-nr/.');
          }

          const isDual = mode === 'dlss5_combined';
          const nr5Passes = Math.max(1, Math.min(4, parseInt(dlss5Passes, 10) || 1));
          const nr5Intensity = parseNum(dlss5Intensity, 0.6);
          const nr5LocalTone = parseNum(dlss5LocalTone, 0.5);
          const nr5LocalStructure = parseNum(dlss5LocalStructure, 0.5);
          const nr5SkinStrength = parseNum(dlss5SkinStrength, 0.5);
          const nr5AutoMask = dlss5AutoMask !== 'false' ? 'true' : 'false';
          const nr5Style = dlss5Style === 'cinematic' ? 'Cinematic' : 'Natural';

          const pStart = isDual ? 54 : 10;
          const pSpan = isDual ? 38 : 82;

          jobData.logs.push(`[DLSS 5 NR] Neural Rendering (${currentFps.toFixed(0)} FPS stream): Style=${nr5Style} Intensity=${Math.round(nr5Intensity * 100)}% Passes=${nr5Passes}`);
          jobData.progress = pStart;
          notifyJobUpdate(jobId);

          const dlss5VideoOut = path.join(jobTempDir, 'dlss5_nr_output.mp4');
          const dlss5Args = [
            DLSS5_RUNNER_SCRIPT,
            '--mode', 'video',
            '--input', workingVideoPath,
            '--output', dlss5VideoOut,
            '--style', nr5Style,
            '--intensity', nr5Intensity.toString(),
            '--passes', nr5Passes.toString(),
            '--local-tone', nr5LocalTone.toString(),
            '--local-structure', nr5LocalStructure.toString(),
            '--skin-strength', nr5SkinStrength.toString(),
            '--auto-mask', nr5AutoMask,
            '--codec', 'H.264 (NVIDIA NVENC)'
          ];

          jobData.logs.push('[DLSS 5 NR] Launching GPU Neural Pipeline via NGX Feature 18...');
          await new Promise((resolve, reject) => {
            let reportedPath = null;
            const child = spawn(DLSS5_PYTHON_EXE, dlss5Args, { cwd: DLSS5_NR_DIR, env: PY_UTF8_ENV });
            activeProcesses.set(jobId, child);

            child.stdout.on('data', d => {
              const str = d.toString();
              for (const line of str.split('\n')) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                jobData.logs.push(`[DLSS 5] ${trimmed}`);
                const cm = trimmed.match(/^COMPLETED:\s*(.+)$/);
                if (cm) reportedPath = cm[1].trim();
                const m = trimmed.match(/PROGRESS:\s*(\d+)%/i);
                if (m) {
                  const pct = parseInt(m[1], 10);
                  jobData.progress = Math.min(94, pStart + Math.round((pct / 100) * pSpan));
                  notifyJobUpdate(jobId);
                }
              }
            });

            child.stderr.on('data', d => {
              const str = d.toString().trim();
              if (str) jobData.logs.push(`[DLSS 5 Info] ${str}`);
            });

            child.on('error', err => {
              activeProcesses.delete(jobId);
              reject(new Error(`Failed to start DLSS 5 NR worker: ${err.message}`));
            });

            child.on('close', code => {
              activeProcesses.delete(jobId);
              const produced = code === 0 ? resolveRunnerOutput(reportedPath, dlss5VideoOut) : null;
              if (produced) {
                workingVideoPath = produced;
                jobData.logs.push('[DLSS 5 NR] Neural Rendering pass complete!');
                resolve(true);
              } else {
                reject(new Error(`DLSS 5 Neural Rendering failed with exit code ${code}`));
              }
            });
          });
          checkCancelled();
        }

        // ============================================================================
        // STAGE D: Final Audio Mux, Size Optimization & Social Media Delivery Preset
        // ============================================================================
        let finalOutputIsHdr = isHdrEnabled;
        if (!finalFileReady) {
          jobData.progress = 95;
          notifyJobUpdate(jobId);

          const presetRes = await applyDeliveryPreset({
            inputVideoPath: workingVideoPath,
            audioPath,
            hasAudio,
            destPath: outputPath,
            presetId: outputPreset,
            jobId,
            onLog: (msg) => {
              jobData.logs.push(msg);
              notifyJobUpdate(jobId);
            }
          });
          checkCancelled();
          finalOutputIsHdr = presetRes.outputIsHdr;
        }

        jobData.timeTaken = Math.round((Date.now() - startTime) / 1000);
        if (fs.existsSync(outputPath)) {
          // Probe actual output dimensions & FPS to build exact Option 2 smart filename
          let finalMeta = { width: currentWidth, height: currentHeight, fps: currentFps };
          try {
            finalMeta = await probeVideo(outputPath, null);
          } catch { }

          const finalEngineTag = buildSmartEngineTag({
            mode,
            useDlssg,
            rifeModel,
            useNgxVsr,
            rtxScale,
            dlss5Style,
            prevEngines
          });
          outputFilename = buildUniqueSmartOutputFilename(activeOutputDir, {
            originalName,
            width: finalMeta.width || currentWidth,
            height: finalMeta.height || currentHeight,
            fps: finalMeta.fps || currentFps,
            engineTag: finalEngineTag,
            isHdr: finalOutputIsHdr,
            presetTag: activePresetCfg.fileTag
          });
          const finalDestPath = path.join(activeOutputDir, outputFilename);

          try {
            fs.renameSync(outputPath, finalDestPath);
          } catch {
            fs.copyFileSync(outputPath, finalDestPath);
            try { fs.unlinkSync(outputPath); } catch { }
          }

          const finalSizeMb = (fs.statSync(finalDestPath).size / (1024 * 1024)).toFixed(2);
          if (finalMeta.fps && isRifeStage) {
            jobData.targetFps = Math.round(finalMeta.fps);
          }
          jobData.outputName = outputFilename;
          jobData.status = 'completed';
          jobData.progress = 100;
          jobData.outputUrl = `/outputs/${encodeURIComponent(outputFilename)}`;
          jobData.logs.push(`[Success] Render Completed in ${jobData.timeTaken}s (${finalSizeMb} MB · ${activePresetCfg.label})!`);
          jobData.logs.push(`[Output Location] Saved to: ${finalDestPath}`);
          saveHistoryItem(jobData);
        } else {
          jobData.status = 'failed';
          jobData.error = 'Failed to generate output video file.';
        }

      } catch (err) {
        if (err.message === 'CANCELLED' || cancelledJobs.has(jobId)) {
          jobData.status = 'failed';
          jobData.error = 'Cancelled by user';
        } else {
          jobData.status = 'failed';
          jobData.error = err.message;
          jobData.logs.push(`[Error] ${err.message}`);
        }
      } finally {
        cancelledJobs.delete(jobId);
        notifyJobUpdate(jobId);
        try {
          fs.rmSync(jobTempDir, { recursive: true, force: true });
        } catch { }
      }
    })();

  } catch (err) {
    console.error('Video process error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// Helper to clean up orphaned upload/thumbnail files when a history item is deleted
function cleanupHistoryFiles(job) {
  if (!job) return;
  try {
    if (job.inputUrl) {
      const uploadFile = path.resolve(UPLOADS_DIR, path.basename(decodeURIComponent(job.inputUrl)));
      if (isPathInside(uploadFile, UPLOADS_DIR) && fs.existsSync(uploadFile)) {
        fs.unlinkSync(uploadFile);
      }
    }
  } catch { }
}

// 6. Job History (Persistent across server restarts & browser refreshes)
app.get('/api/history', (_req, res) => {
  const historyList = loadHistory();
  res.json(historyList);
});

app.delete('/api/history/:jobId', (req, res) => {
  try {
    const list = loadHistory();
    const targetJob = list.find(j => j.jobId === req.params.jobId);
    if (targetJob) cleanupHistoryFiles(targetJob);
    const filtered = list.filter(j => j.jobId !== req.params.jobId);
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(filtered, null, 2));
    res.json({ success: true, history: filtered });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/history', (_req, res) => {
  try {
    const list = loadHistory();
    for (const job of list) cleanupHistoryFiles(job);
    writeJsonAtomic(HISTORY_FILE, []);
    res.json({ success: true, history: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Use Vite dev middleware only when --dev is passed or dist/ does not exist yet (never in packaged Electron)
const isPackagedDesktop = process.env.LIFTDAFRAME_PACKAGED === '1' || process.env.OMNISCALE_PACKAGED === '1';
const isDevMode = !isPackagedDesktop && (
  process.argv.includes('--dev') ||
  process.env.NODE_ENV === 'development' ||
  !fs.existsSync(path.join(DIST_DIR, 'index.html'))
);
let vite = null;

if (isDevMode) {
  try {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      server: {
        middlewareMode: true,
        watch: {
          ignored: [
            '**/outputs/**',
            '**/uploads/**',
            '**/temp_video_jobs/**',
            '**/temp_thumbs/**',
            '**/engine/**',
            '**/history.json',
            '**/output_settings.json'
          ]
        }
      },
      appType: 'spa',
      root: __dirname
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      try {
        let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({
          'Content-Type': 'text/html',
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          'Pragma': 'no-cache',
          'Expires': '0'
        }).end(template);
      } catch (e) {
        if (vite) vite.ssrFixStacktrace(e);
        next(e);
      }
    });

    console.log('⚡ Vite Live HMR Engine Active');
  } catch (err) {
    console.warn('Vite middleware fallback to static:', err.message);
  }
}

if (!vite) {
  app.use(express.static(DIST_DIR, staticNoCache));

  app.get('*', (_req, res) => {
    const indexPath = path.join(DIST_DIR, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(indexPath);
    } else {
      res.send('LiftDaFrame Studio Server is running. Run "npm run build" to compile frontend.');
    }
  });
}

let activeHttpServer = null;

export function startServer({ port = PORT, host = HOST, fallbackToRandomPort = false } = {}) {
  return new Promise((resolve, reject) => {
    const tryListen = (listenPort) => {
      const server = app.listen(listenPort, host);
      server.once('listening', () => {
        activeHttpServer = server;
        const addr = server.address();
        const actualPort = typeof addr === 'object' && addr ? addr.port : listenPort;
        console.log(`=======================================================`);
        console.log(` LiftDaFrame Studio running on http://${host}:${actualPort}`);
        console.log(` Mode: ${vite ? 'Live Dev HMR' : 'Production Static (Zero-Polling)'}`);
        console.log(` Connected to local AI engines in: ${APP_DIR}`);
        console.log(`=======================================================`);
        resolve({ server, port: actualPort, host });
      });
      server.once('error', (err) => {
        if (err && err.code === 'EADDRINUSE' && fallbackToRandomPort && listenPort !== 0) {
          console.warn(`Port ${listenPort} is busy, selecting an available port automatically...`);
          tryListen(0);
          return;
        }
        reject(err);
      });
    };
    tryListen(port);
  });
}

export async function shutdownServer() {
  // Terminate any active AI/encoding child processes
  for (const [jobId, child] of activeProcesses.entries()) {
    try {
      cancelledJobs.add(jobId);
      if (process.platform === 'win32' && child && child.pid) {
        const killer = rawSpawn('taskkill', ['/pid', child.pid.toString(), '/f', '/t'], { windowsHide: true });
        killer.on('error', () => { });
      } else if (child) {
        child.kill('SIGKILL');
      }
    } catch { }
  }
  activeProcesses.clear();

  // Close SSE streams so HTTP server shuts down immediately
  for (const clients of sseClients.values()) {
    for (const res of clients) {
      try { res.end(); } catch { }
    }
  }
  sseClients.clear();

  if (vite) {
    try { await vite.close(); } catch { }
    vite = null;
  }

  if (activeHttpServer) {
    const srv = activeHttpServer;
    activeHttpServer = null;
    await new Promise((resolve) => {
      try {
        srv.close(() => resolve());
        setTimeout(resolve, 1500);
      } catch {
        resolve();
      }
    });
  }
}

if (process.env.LIFTDAFRAME_NO_AUTOSTART !== '1' && process.env.OMNISCALE_NO_AUTOSTART !== '1') {
  await startServer();
}
