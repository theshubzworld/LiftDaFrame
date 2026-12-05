import { app, BrowserWindow, Menu, shell, dialog } from 'electron';
import path from 'path';
import fs from 'fs';
import { pathToFileURL, fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Windows taskbar identity & clean GPU/Chromium console logging
if (process.platform === 'win32') {
  app.setAppUserModelId('com.liftdaframe.studio');
  app.commandLine.appendSwitch('log-level', '3');
}

// Ensure only a single instance of LiftDaFrame runs at a time
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

let mainWindow = null;
let serverControls = null;
let isShuttingDown = false;
let localOrigin = null;

function resolveEngineDir() {
  if (app.isPackaged) {
    const candidates = [
      path.join(process.resourcesPath, 'engine'),
      path.join(path.dirname(process.execPath), 'engine'),
      path.join(path.dirname(process.execPath), '..', 'engine')
    ];
    for (const dir of candidates) {
      if (fs.existsSync(dir)) return dir;
    }
    return candidates[0];
  }
  return path.join(app.getAppPath(), 'engine');
}

function resolveWindowIcon() {
  const candidates = [
    path.join(process.resourcesPath || '', 'icon.ico'),
    path.join(process.resourcesPath || '', 'app.asar.unpacked', 'dist', 'icons', 'liftdaframe.ico'),
    path.join(app.getAppPath(), 'public', 'icons', 'liftdaframe.ico'),
    path.join(app.getAppPath(), 'build', 'icon.ico'),
    path.join(app.getAppPath(), 'public', 'icons', 'liftdaframe-256.png')
  ];
  return candidates.find(p => p && fs.existsSync(p));
}

function isLocalAppUrl(urlStr) {
  if (!urlStr || !localOrigin) return false;
  try {
    const parsed = new URL(urlStr);
    return parsed.origin === localOrigin;
  } catch {
    return false;
  }
}

async function startEmbeddedBackend() {
  const appPath = app.getAppPath();
  const engineDir = resolveEngineDir();
  const dataDir = app.isPackaged ? app.getPath('userData') : appPath;
  const defaultOutputsDir = app.isPackaged
    ? path.join(app.getPath('videos'), 'LiftDaFrame')
    : path.join(appPath, 'outputs');
  const unpackedDist = path.join(process.resourcesPath || '', 'app.asar.unpacked', 'dist');
  const distDir = (app.isPackaged && fs.existsSync(unpackedDist))
    ? unpackedDist
    : path.join(appPath, 'dist');

  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(defaultOutputsDir, { recursive: true });

  process.env.LIFTDAFRAME_ELECTRON = '1';
  process.env.LIFTDAFRAME_PACKAGED = app.isPackaged ? '1' : '0';
  process.env.LIFTDAFRAME_NO_AUTOSTART = '1';
  process.env.LIFTDAFRAME_ENGINE_DIR = engineDir;
  process.env.LIFTDAFRAME_DATA_DIR = dataDir;
  process.env.LIFTDAFRAME_DEFAULT_OUTPUTS_DIR = defaultOutputsDir;
  process.env.LIFTDAFRAME_DIST_DIR = distDir;

  const serverPath = path.join(appPath, 'server.js');
  const serverModule = await import(pathToFileURL(serverPath).href);
  const started = await serverModule.startServer({
    port: Number(process.env.PORT) || 3005,
    host: '127.0.0.1',
    fallbackToRandomPort: true
  });

  localOrigin = `http://${started.host}:${started.port}`;
  serverControls = {
    ...started,
    shutdown: serverModule.shutdownServer
  };
  return localOrigin;
}

function buildAppMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Default Outputs Folder',
          click: () => {
            const outDir = process.env.LIFTDAFRAME_DEFAULT_OUTPUTS_DIR;
            if (outDir && fs.existsSync(outDir)) {
              shell.openPath(outDir);
            }
          }
        },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow(url) {
  const iconPath = resolveWindowIcon();

  mainWindow = new BrowserWindow({
    title: 'LiftDaFrame — Smooth. Upscale. Remaster.',
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#08090b',
    show: false,
    autoHideMenuBar: true,
    icon: iconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow) return;
    mainWindow.show();
    mainWindow.focus();
  });

  // Open external links (e.g., Buy Me A Coffee) in the user's default browser
  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (/^https?:\/\//i.test(targetUrl) && !isLocalAppUrl(targetUrl)) {
      shell.openExternal(targetUrl);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (/^https?:\/\//i.test(targetUrl) && !isLocalAppUrl(targetUrl)) {
      event.preventDefault();
      shell.openExternal(targetUrl);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadURL(url);
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(async () => {
  try {
    buildAppMenu();
    const url = await startEmbeddedBackend();
    createMainWindow(url);
  } catch (err) {
    console.error('Failed to launch LiftDaFrame:', err);
    dialog.showErrorBox(
      'LiftDaFrame — Startup Error',
      `Could not start the embedded studio engine:\n\n${err?.stack || err?.message || String(err)}`
    );
    app.quit();
  }
});

async function cleanExit() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  try {
    if (serverControls?.shutdown) {
      await serverControls.shutdown();
    }
  } catch (err) {
    console.error('Error during shutdown:', err);
  }
}

app.on('before-quit', async (event) => {
  if (!isShuttingDown && serverControls?.shutdown) {
    event.preventDefault();
    await cleanExit();
    app.quit();
  }
});

app.on('window-all-closed', async () => {
  await cleanExit();
  app.quit();
});
