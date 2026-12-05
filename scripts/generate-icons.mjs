/**
 * Rasterizes public/icons/liftdaframe-mark.svg (LiftDaFrame freeform no-box icon)
 * into crisp transparent multi-resolution PNGs (16..512), multi-layer Windows .ico,
 * wordmark logo PNG, and Neo-Editorial 1200x630 social / README banner using
 * Electron's Chromium vector renderer. Also verifies 100% transparent corners.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const electronBin = require('electron');

const rootDir = process.cwd();
const iconsDir = path.resolve(rootDir, 'public', 'icons');
const brandDir = path.resolve(rootDir, 'public', 'brand');
const buildDir = path.resolve(rootDir, 'build');
const docsAssetsDir = path.resolve(rootDir, 'docs', 'assets');
const svgPath = path.join(iconsDir, 'liftdaframe-mark.svg');
const logoSvgPath = path.join(brandDir, 'liftdaframe-logo.svg');
const runnerPath = path.join(rootDir, 'scripts', '.render-icons-electron.cjs');

for (const d of [iconsDir, brandDir, buildDir, docsAssetsDir]) {
  fs.mkdirSync(d, { recursive: true });
}

const runnerCode = `
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const rootDir = ${JSON.stringify(rootDir)};
const iconsDir = ${JSON.stringify(iconsDir)};
const brandDir = ${JSON.stringify(brandDir)};
const buildDir = ${JSON.stringify(buildDir)};
const docsAssetsDir = ${JSON.stringify(docsAssetsDir)};
const svgPath = ${JSON.stringify(svgPath)};
const logoSvgPath = ${JSON.stringify(logoSvgPath)};
const svgText = fs.readFileSync(svgPath, 'utf-8');
const logoSvgText = fs.readFileSync(logoSvgPath, 'utf-8');

function buildICO(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + dir.length;
  for (let i = 0; i < entries.length; i++) {
    const { size, png } = entries[i];
    const base = i * 16;
    dir[base] = size >= 256 ? 0 : size;
    dir[base + 1] = size >= 256 ? 0 : size;
    dir.writeUInt16LE(1, base + 4);
    dir.writeUInt16LE(32, base + 6);
    dir.writeUInt32LE(png.length, base + 8);
    dir.writeUInt32LE(offset, base + 12);
    offset += png.length;
  }
  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

const svgDataUrl = 'data:image/svg+xml;base64,' + Buffer.from(svgText, 'utf-8').toString('base64');
const logoSvgDataUrl = 'data:image/svg+xml;base64,' + Buffer.from(logoSvgText, 'utf-8').toString('base64');

const bannerHtml = \`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #fbf8f3;
    font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
    color: #181920;
  }
  .canvas {
    position: relative;
    width: 1200px;
    height: 630px;
    background-color: #fbf8f3;
    background-image: radial-gradient(rgba(24, 25, 32, 0.085) 1.3px, transparent 1.3px);
    background-size: 22px 22px;
    border: 3px solid #181920;
    border-radius: 18px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .topbar {
    height: 44px;
    background: #14151c;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-right: 28px;
    border-bottom: 2.5px solid #181920;
  }
  .clapper {
    width: 184px;
    height: 100%;
    background: repeating-linear-gradient(
      -58deg,
      #14151c 0px,
      #14151c 18px,
      #8b5cf6 18px,
      #8b5cf6 34px,
      #fffdf9 34px,
      #fffdf9 50px,
      #7c3aed 50px,
      #7c3aed 66px
    );
  }
  .topbar-meta {
    font-family: 'JetBrains Mono', Consolas, monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.9px;
    color: #f4f5f9;
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .dot-live {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #a78bfa;
    display: inline-block;
    box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.25);
  }
  .sep { color: rgba(244,245,249,0.28); }
  .stage {
    position: relative;
    flex: 1;
    display: grid;
    grid-template-columns: 1.02fr 0.98fr;
    align-items: center;
    padding: 34px 48px 34px 52px;
    gap: 32px;
  }
  .crop {
    position: absolute;
    width: 18px;
    height: 18px;
    border-color: rgba(24, 25, 32, 0.24);
    border-style: solid;
    border-width: 0;
  }
  .crop.tl { top: 16px; left: 16px; border-top-width: 1.5px; border-left-width: 1.5px; }
  .crop.tr { top: 16px; right: 16px; border-top-width: 1.5px; border-right-width: 1.5px; }
  .crop.bl { bottom: 16px; left: 16px; border-bottom-width: 1.5px; border-left-width: 1.5px; }
  .crop.br { bottom: 16px; right: 16px; border-bottom-width: 1.5px; border-right-width: 1.5px; }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    padding: 6px 14px;
    border-radius: 999px;
    border: 2px solid #181920;
    background: #fffdf9;
    font-family: 'JetBrains Mono', Consolas, monospace;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.7px;
    margin-bottom: 22px;
  }
  .eyebrow-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #7c3aed;
  }
  .brand-row {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 18px;
  }
  .brand-row img {
    width: 78px;
    height: 78px;
    display: block;
  }
  .wordmark {
    font-size: 62px;
    font-weight: 800;
    letter-spacing: -2.4px;
    line-height: 1;
    color: #181920;
  }
  .wordmark span { color: #7c3aed; }
  .tagline {
    font-size: 27px;
    font-weight: 800;
    letter-spacing: -0.7px;
    color: #181920;
    margin-bottom: 12px;
  }
  .pitch {
    font-size: 16.5px;
    line-height: 1.55;
    color: #50515e;
    font-weight: 500;
    max-width: 485px;
    margin-bottom: 26px;
  }
  .pills {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    max-width: 470px;
  }
  .pill {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    border-radius: 12px;
    border: 2px solid #181920;
    background: #fffdf9;
    box-shadow: 0 3px 0 #181920;
    font-size: 14px;
    font-weight: 800;
    color: #181920;
  }
  .pill.primary {
    background: #7c3aed;
    color: #fffdf9;
  }
  .pill-tag {
    font-family: 'JetBrains Mono', Consolas, monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 7px;
    border-radius: 6px;
    border: 1.5px solid #181920;
    background: rgba(24, 25, 32, 0.08);
  }
  .pill.primary .pill-tag {
    background: rgba(255, 255, 255, 0.16);
    border-color: rgba(255, 255, 255, 0.45);
    color: #fffdf9;
  }

  /* Right Tilted Studio Monitor */
  .monitor-wrap {
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .monitor {
    width: 515px;
    border-radius: 18px;
    background: #14151c;
    border: 3px solid #181920;
    box-shadow: 12px 12px 0 #7c3aed, 15px 15px 0 #181920;
    transform: rotate(-2deg);
    overflow: hidden;
  }
  .m-chrome {
    height: 36px;
    background: #1d1f29;
    padding: 0 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1.5px solid rgba(255,255,255,0.08);
  }
  .dots { display: flex; gap: 7px; }
  .dots i { width: 10px; height: 10px; border-radius: 50%; display: block; }
  .m-title {
    font-family: 'JetBrains Mono', Consolas, monospace;
    font-size: 11.5px;
    font-weight: 700;
    color: #cbd5e1;
  }
  .m-view {
    position: relative;
    height: 274px;
    margin: 12px;
    border-radius: 12px;
    overflow: hidden;
    border: 1.5px solid rgba(255,255,255,0.1);
    display: grid;
    grid-template-columns: 50% 50%;
  }
  .half-before {
    background:
      radial-gradient(circle at 30% 60%, rgba(148,163,184,0.14), transparent 55%),
      linear-gradient(135deg, #1e212b 0%, #262a36 100%);
    position: relative;
  }
  .half-after {
    background:
      radial-gradient(circle at 65% 40%, rgba(139, 92, 246, 0.72), transparent 54%),
      radial-gradient(circle at 30% 78%, rgba(56, 189, 248, 0.36), transparent 52%),
      linear-gradient(135deg, #171230 0%, #2e1065 55%, #4c1d95 100%);
    position: relative;
  }
  .wipe-line {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 2.5px;
    background: #ffffff;
    transform: translateX(-50%);
    z-index: 4;
  }
  .wipe-knob {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: #fffdf9;
    border: 2.5px solid #181920;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    font-size: 14px;
    color: #181920;
    z-index: 5;
  }
  .badge-l, .badge-r {
    position: absolute;
    top: 12px;
    padding: 5px 10px;
    border-radius: 7px;
    font-family: 'JetBrains Mono', Consolas, monospace;
    font-size: 11px;
    font-weight: 700;
    z-index: 3;
  }
  .badge-l {
    left: 12px;
    background: rgba(15, 17, 24, 0.85);
    color: #e2e8f0;
    border: 1px solid rgba(255,255,255,0.14);
  }
  .badge-r {
    right: 12px;
    background: #8b5cf6;
    color: #ffffff;
    border: 1.5px solid #181920;
  }
  .fps-ghost-bars {
    position: absolute;
    inset: 58px 18px 64px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    pointer-events: none;
  }
  .frame-card {
    width: 44px;
    height: 68px;
    border-radius: 8px;
    border: 2px solid rgba(255,255,255,0.22);
    background: rgba(255,255,255,0.06);
  }
  .frame-card.sharp {
    border-color: rgba(237, 233, 254, 0.78);
    background: linear-gradient(160deg, rgba(167,139,250,0.45), rgba(56,189,248,0.2));
    box-shadow: 0 8px 20px rgba(124, 58, 237, 0.45);
  }
  .caption-bar {
    position: absolute;
    bottom: 14px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(12, 13, 18, 0.92);
    color: #fffdf9;
    padding: 7px 16px;
    border-radius: 9px;
    font-size: 14.5px;
    font-weight: 800;
    white-space: nowrap;
    z-index: 6;
    border: 1px solid rgba(255,255,255,0.12);
  }
  .caption-bar span { color: #a78bfa; }
  .m-dock {
    padding: 0 12px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .pipe-row {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 8px;
  }
  .pipe-chip {
    background: #1d1f29;
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 8px;
    padding: 7px 10px;
    font-family: 'JetBrains Mono', Consolas, monospace;
    font-size: 10.5px;
    font-weight: 700;
    color: #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .pipe-chip b { color: #a78bfa; }
  .wave-strip {
    height: 26px;
    border-radius: 8px;
    background: #101820;
    border: 1px solid rgba(16, 185, 129, 0.35);
    padding: 4px 8px;
    display: flex;
    align-items: flex-end;
    gap: 3px;
  }
  .wave-strip i {
    flex: 1;
    border-radius: 2px;
    background: #34d399;
    display: block;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="topbar">
      <div class="clapper"></div>
      <div class="topbar-meta">
        <span><span class="dot-live"></span> LIFTDAFRAME STUDIO</span>
        <span class="sep">|</span>
        <span>WINDOWS 10 / 11</span>
        <span class="sep">|</span>
        <span>RIFE 120 FPS · RTX VSR · DLSS 5</span>
      </div>
    </div>
    <div class="stage">
      <div class="crop tl"></div><div class="crop tr"></div><div class="crop bl"></div><div class="crop br"></div>
      <div>
        <div class="eyebrow"><span class="eyebrow-dot"></span> LOCAL-FIRST VIDEO AI STUDIO</div>
        <div class="brand-row">
          <img src="\${svgDataUrl}" alt="LiftDaFrame" />
          <div class="wordmark">LiftDa<span>Frame</span></div>
        </div>
        <div class="tagline">Smooth. Upscale. Remaster.</div>
        <p class="pitch">
          Free local Windows video AI workstation for 60/120 FPS RIFE optical flow, NVIDIA Maxine RTX 4K Super-Resolution, and DLSS 5 neural rendering — zero cloud, zero subscriptions.
        </p>
        <div class="pills">
          <div class="pill primary"><span class="pill-tag">RIFE</span> 60 / 120 FPS Flow</div>
          <div class="pill"><span class="pill-tag">RTX VSR</span> 4K Super-Res</div>
          <div class="pill"><span class="pill-tag">DLSS 5</span> Neural Render</div>
          <div class="pill"><span class="pill-tag">NVENC</span> Batch &amp; Compare</div>
        </div>
      </div>
      <div class="monitor-wrap">
        <div class="monitor">
          <div class="m-chrome">
            <div class="dots"><i style="background:#ef4444"></i><i style="background:#f59e0b"></i><i style="background:#22c55e"></i></div>
            <div class="m-title">LiftDaFrame · 120 FPS · 4K RTX + DLSS 5</div>
          </div>
          <div class="m-view">
            <div class="half-before">
              <div class="badge-l">Before · 30 FPS · 720p</div>
              <div class="fps-ghost-bars" style="opacity:0.4; filter:blur(1.5px);">
                <div class="frame-card"></div>
                <div class="frame-card" style="opacity:0.35"></div>
                <div class="frame-card"></div>
              </div>
            </div>
            <div class="half-after">
              <div class="badge-r">After · 120 FPS · 4K RTX</div>
              <div class="fps-ghost-bars" style="gap:6px;">
                <div class="frame-card sharp"></div>
                <div class="frame-card sharp"></div>
                <div class="frame-card sharp"></div>
                <div class="frame-card sharp"></div>
              </div>
            </div>
            <div class="wipe-line"></div>
            <div class="wipe-knob">↔</div>
            <div class="caption-bar">Every frame lifted to <span>4K 120 FPS.</span></div>
          </div>
          <div class="m-dock">
            <div class="pipe-row">
              <div class="pipe-chip"><span>PASS 1</span><b>RIFE 4×</b></div>
              <div class="pipe-chip"><span>PASS 2</span><b>RTX 4K</b></div>
              <div class="pipe-chip"><span>OUT</span><b>NVENC</b></div>
            </div>
            <div class="wave-strip" id="bars"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <script>
    const h = [30,55,42,78,60,92,70,84,48,66,95,74,58,88,62,80,50,90,72,64,86,52,76,94,68,56,82,60,74,90,65,45,84,70,92,66];
    document.getElementById('bars').innerHTML = h.map(v => '<i style="height:' + v + '%"></i>').join('');
  </script>
</body>
</html>\`;

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  // 1. Render Icons (16..512) + ICO + Corner Transparency Check
  const iconWin = new BrowserWindow({
    width: 600,
    height: 600,
    show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  });
  await iconWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent('<!doctype html><html><body></body></html>'));

  const sizes = [16, 24, 32, 48, 64, 128, 256, 512];
  const result = await iconWin.webContents.executeJavaScript(\`
    (async () => {
      async function loadImg(src) {
        const img = new Image();
        img.src = src;
        await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; });
        return img;
      }
      const markImg = await loadImg(\${JSON.stringify(svgDataUrl)});
      const out = {};
      let cornerAlphas = null;
      for (const size of \${JSON.stringify(sizes)}) {
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, size, size);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(markImg, 0, 0, size, size);
        if (size === 256) {
          const pts = [[0,0],[255,0],[0,255],[255,255]];
          cornerAlphas = pts.map(([x,y]) => ctx.getImageData(x, y, 1, 1).data[3]);
        }
        out[size] = c.toDataURL('image/png').split(',')[1];
      }

      // Render horizontal wordmark PNG (1120x256)
      const logoImg = await loadImg(\${JSON.stringify(logoSvgDataUrl)});
      const lc = document.createElement('canvas');
      lc.width = 1120;
      lc.height = 256;
      const lctx = lc.getContext('2d');
      lctx.clearRect(0, 0, 1120, 256);
      lctx.drawImage(logoImg, 0, 0, 1120, 256);
      const logoPng = lc.toDataURL('image/png').split(',')[1];

      return { out, cornerAlphas, logoPng };
    })()
  \`);

  const nonZeroCorners = (result.cornerAlphas || []).filter((a) => a !== 0);
  if (nonZeroCorners.length > 0) {
    throw new Error('Corner transparency check failed! Corner alphas: ' + JSON.stringify(result.cornerAlphas));
  }

  const icoEntries = [];
  for (const size of sizes) {
    const png = Buffer.from(result.out[size], 'base64');
    if ([16, 32, 48, 64, 128, 256, 512].includes(size)) {
      fs.writeFileSync(path.join(iconsDir, \`liftdaframe-\${size}.png\`), png);
    }
    if (size <= 256) {
      icoEntries.push({ size, png });
    }
  }

  const icoBuf = buildICO(icoEntries);
  fs.writeFileSync(path.join(iconsDir, 'liftdaframe.ico'), icoBuf);
  fs.writeFileSync(path.join(buildDir, 'icon.ico'), icoBuf);

  // Sync public favicon/logo + docs assets
  fs.copyFileSync(path.join(iconsDir, 'liftdaframe-64.png'), path.join(rootDir, 'public', 'favicon.png'));
  fs.copyFileSync(path.join(iconsDir, 'liftdaframe-256.png'), path.join(rootDir, 'public', 'logo.png'));
  fs.copyFileSync(svgPath, path.join(docsAssetsDir, 'mark.svg'));
  fs.copyFileSync(path.join(iconsDir, 'liftdaframe-256.png'), path.join(docsAssetsDir, 'icon-256.png'));
  fs.copyFileSync(path.join(iconsDir, 'liftdaframe-128.png'), path.join(docsAssetsDir, 'liftdaframe-icon-128.png'));
  fs.writeFileSync(path.join(brandDir, 'liftdaframe-logo.png'), Buffer.from(result.logoPng, 'base64'));

  iconWin.close();

  // 2. Render 1200x630 Neo-Editorial Social / README Banner
  const bannerWin = new BrowserWindow({
    width: 1200,
    height: 630,
    useContentSize: true,
    show: false,
    frame: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  });
  await bannerWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(bannerHtml));
  await bannerWin.webContents.executeJavaScript('document.fonts.ready.then(() => new Promise(r => setTimeout(r, 250)))');
  const bannerImg = await bannerWin.webContents.capturePage({ x: 0, y: 0, width: 1200, height: 630 });
  const bannerPng = bannerImg.toPNG();
  fs.writeFileSync(path.join(brandDir, 'readme-banner.png'), bannerPng);
  fs.writeFileSync(path.join(docsAssetsDir, 'og-banner.png'), bannerPng);
  bannerWin.close();

  console.log('Generated LiftDaFrame PNGs (16..512), 7-layer liftdaframe.ico, wordmark PNG, and 1200x630 OG/README banner.');
  console.log('Verified 256x256 corner alphas:', JSON.stringify(result.cornerAlphas));
  app.quit();
});
`;

fs.writeFileSync(runnerPath, runnerCode, 'utf-8');
try {
  execFileSync(electronBin, [runnerPath], { stdio: 'inherit' });
} finally {
  if (fs.existsSync(runnerPath)) fs.unlinkSync(runnerPath);
}
