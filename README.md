<div align="center">

<img src="public/brand/readme-banner.png" alt="LiftDaFrame — Free, local-first 120 FPS & 4K RTX video AI studio for Windows" width="100%">

<br>

### Smooth. Upscale. Remaster.
**A free, Windows-first video AI studio with RIFE 60/120 FPS optical flow, NVIDIA Maxine RTX 4K Super-Resolution, DLSS 5 Neural Rendering, and Dual AI batch chaining — no account, no watermark, no subscription.**

<br>

<a href="https://github.com/theshubzworld/LiftDaFrame/releases/latest"><img src="https://img.shields.io/badge/%E2%AC%87%20Download-Windows%2010%20%2F%2011-7c3aed?style=for-the-badge" alt="Download for Windows"></a>&nbsp;
<a href="https://theshubzworld.github.io/LiftDaFrame/"><img src="https://img.shields.io/badge/%F0%9F%8C%90%20Website-theshubzworld.github.io%2FLiftDaFrame-181920?style=for-the-badge" alt="LiftDaFrame Website"></a>&nbsp;
<a href="https://buymeacoffee.com/shubzworld"><img src="https://img.shields.io/badge/%E2%98%95%20Buy%20Me%20a%20Coffee-Support%20LiftDaFrame-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=181920" alt="Buy Me a Coffee"></a>

<br>

[![Latest release](https://img.shields.io/github/v/release/theshubzworld/LiftDaFrame?style=flat-square&color=181920&label=release)](https://github.com/theshubzworld/LiftDaFrame/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/theshubzworld/LiftDaFrame/total?style=flat-square&color=8b5cf6)](https://github.com/theshubzworld/LiftDaFrame/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%20%2F%2011-7c3aed?style=flat-square)](https://github.com/theshubzworld/LiftDaFrame/releases)
[![Built with](https://img.shields.io/badge/Electron%20%2B%20React%20%2B%20RIFE%20%2B%20RTX-181920?style=flat-square)](#-building-from-source)
[![License](https://img.shields.io/badge/license-Apache%202.0-10b981?style=flat-square)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-a78bfa?style=flat-square)](https://github.com/theshubzworld/LiftDaFrame/issues)

<br>

[**Why LiftDaFrame**](#-why-liftdaframe) ·
[**Quick start**](#-quick-start) ·
[**Features**](#-features) ·
[**Themes**](#-studio-themes) ·
[**Shortcuts**](#-keyboard-shortcuts) ·
[**NVIDIA NGX**](#-optional-nvidia-ngx-engine-pack) ·
[**Privacy**](#-privacy-by-design) ·
[**Build**](#-building-from-source)

</div>

<sub>

> Unsigned Windows builds may show a SmartScreen prompt the first time you run the installer. Click **More info → Run anyway**, or build it yourself with `npm run package:win`.

</sub>

---

## ✨ Why LiftDaFrame

Video AI upscalers and frame interpolators either hide behind $299+ license renewals or force you to upload raw footage to slow per-minute cloud queues. **LiftDaFrame** runs straight on your local Windows GPU with zero accounts, zero watermarks, and zero subscriptions.

| You want to… | Engine / Mode | What happens |
| :-- | :-: | :-- |
| 🎞️ Turn choppy 24/30 FPS clips into silk | **RIFE 60 / 120 FPS** | Vulkan optical flow across 5 curated models (`v4.26`, `v4.6`, `Anime`, `HD`, `UHD`) with zero audio drift. |
| 🚀 Upscale 720p/1080p to razor-sharp 4K | **RTX VSR (`1.5×–4×`)** | Hardware Tensor Core super-resolution (NVIDIA Maxine + optional NGX VSR v1.1 & TrueHDR). |
| ✨ Reconstruct fine skin, hair & texture | **DLSS 5 Neural Render** | Local NVIDIA NGX Feature 18 reconstruction (`Natural` & `Cinematic`, `1–4` passes). |
| 🔮 Do FPS + 4K in one automated run | **Dual AI Synergy** | Synthesizes 60/120 FPS first at source resolution, then runs RTX VSR or DLSS 5 second. |
| 📦 Remaster a whole folder unattended | **Batch Queue** | Drops multiple videos or GIFs into an automated sequential GPU queue with live telemetry. |
| 👀 Inspect exact quality before export | **Compare Player** | Side-by-side Before/After comparison + delivery presets (`Optimized`, `IG/TikTok`, `YouTube 4K`, `Compact`, `Master`). |

### LiftDaFrame at a glance

| | **LiftDaFrame** | Topaz Video AI | Cloud AI Upscalers |
| :-- | :-: | :-: | :-: |
| Price | **Free, open source (Apache 2.0)** | $299+ license / renewals | Per-minute credits / monthly |
| Privacy & account login | **100% offline, zero login** | License activation required | ❌ Footage uploaded to cloud |
| RIFE 60/120 FPS optical flow (5 models) | ✅ Bundled Vulkan GPU | Proprietary Chronos/Apollo | ⚠️ Slow server queues |
| NVIDIA Maxine RTX VSR + DLSS 5 NR | ✅ Direct Tensor Core + NGX | ❌ | ❌ |
| Dual AI Synergy (`FPS → 4K`) & Batch Queue | ✅ Automated 2-pass pipeline | ✅ | ⚠️ Limited batching |
| Cozy Studio Themes | ✅ **4 themes** (Paper, Matcha, Dark, Espresso) | ❌ Dark only | ❌ |

---

## 🚀 Quick start

1. **Download** `LiftDaFrame-Setup-1.0.0.exe` from the [latest release](https://github.com/theshubzworld/LiftDaFrame/releases/latest).
2. **Run the installer.** Pick your install folder; it creates Desktop and Start Menu shortcuts with the **LiftDaFrame** transparent icon and bundles RIFE (all 5 models), NVIDIA Maxine VSR, and FFmpeg NVENC ready offline.
3. **Drop a video or GIF** into the studio (or open **Batch Queue** for multiple clips).
4. **Pick your mode** (`RTX VSR`, `Frame Gen`, `Dual AI`, or `DLSS 5`), hit **Start**, and compare Before vs After live.

---

## 🧰 Features

### 🎞️ RIFE Neural Frame Interpolation (`60 / 120 FPS`)
- **5 Curated Vulkan Models:** `rife-v4.6` (balanced default), `rife-v4.26` (ultra-fast ensemble), `rife-anime` (2D cel animation), `rife-HD` (1080p), and `rife-UHD` (2K/4K).
- **Zero Audio Drift:** Exact timestamp remuxing and FFmpeg `+faststart` streaming optimization so 120 FPS clips play back smoothly everywhere.

### 🚀 NVIDIA Maxine RTX Video Super-Resolution (VSR)
- **Bundled Ready Offline:** Executes `1.5×` HD, `2×` UHD, and `4×` 4K video super-resolution directly on NVIDIA RTX Tensor Cores out of the box.
- **Artifact Cleanup:** De-blocks compressed social, webcam, and screen-recorded footage before upscaling.

### ✨ DLSS 5 Neural Rendering & NVIDIA NGX (Optional 1-Click Pack)
- **NGX Feature 18:** Rebuilds skin, hair, fabric, and local micro-structure with `Natural` and `Cinematic` presets, `1–4` passes, and optional Auto Masking.
- **NGX VSR v1.1 + DLSS Frame Gen:** Unlocks `1×–4×` NGX VSR (with optional TrueHDR) and zero-disk-cache NVIDIA Optical Flow frame generation (`DLSS-FG`).

### 🔮 Dual AI Synergy Pipeline & Batch Queue
- **Smart 2-Pass Chaining:** Automatically interpolates to `60/120 FPS` first at source resolution (fast & artifact-free), then upscales or neural-renders to 4K second.
- **Sequential Batch Queue & Reuse:** Queue multiple clips unattended, inspect renders in the interactive Before/After comparison player, or click **Use as Source** to chain another pass.

### ⚡ Hardware NVENC Delivery Presets
- Hardware-accelerated MP4 encoding with presets tailored for **Optimized Size**, **Instagram / TikTok Reels (`1080p 60fps`)**, **YouTube 4K (HDR10)**, **Compact Share (WhatsApp / Discord)**, and **Master Raw**.

---

## 🎨 Studio Themes

Switch instantly from the header 4-dot theme pill (persisted automatically in `localStorage`):

| Theme | Vibe | Surface |
| :-- | :-- | :-- |
| **Carbon Dark** | Deep neutral charcoal workstation *(default)* | `#08090B` |
| **Midnight Espresso** | Warm roasted-coffee dark studio | `#0E0B0A` |
| **Warm Paper** | Cozy editorial cream daylight desk | `#EFE9DF` |
| **Matcha Cream** | Calm botanical sage light studio | `#E5EFE2` |

---

## ⌨️ Keyboard shortcuts

| Shortcut | Action |
| :-- | :-- |
| `?` | Open Keyboard Shortcuts modal |
| `Ctrl+B` / `Alt+H` | Toggle Render History Drawer |
| `Space` | Play / Pause synchronized Before & After comparison player |
| `Esc` | Close open modal or drawer |

---

## ✨ Optional NVIDIA NGX Engine Pack

LiftDaFrame bundles **RIFE (`60/120 FPS`, all 5 models)**, **NVIDIA Maxine RTX VSR**, and **FFmpeg NVENC** directly inside `LiftDaFrame-Setup-1.0.0.exe` — ready to use completely offline on first launch.

If you have an **NVIDIA RTX 20 / 30 / 40 / 50-series GPU** and want **DLSS 5 Neural Rendering**, **NGX VSR v1.1 (`1×–4×`, TrueHDR)**, and **DLSS Frame Gen (`60–120 FPS`)**:

### Option A — 1-Click Install Inside LiftDaFrame *(Recommended)*
1. Open the **Video AI Engine** panel on the left rail.
2. Click **`1-Click Download NGX Pack`** (~453 MB).
3. LiftDaFrame downloads and extracts the pack once into `%APPDATA%\LiftDaFrame\engine\dlss5-nr` (persists across all future app updates!) and unlocks DLSS 5 / NGX VSR / DLSS-FG immediately with zero restart.
4. **Zero Duplicate Downloads with ShutDaCut:** If you already installed **ShutDaCut**'s RTX NGX Pack (`%APPDATA%\shutdacut\engine\ngx`), LiftDaFrame detects and shares it automatically!

### Option B — Offline / Download-Manager Install
1. Download **[`LiftDaFrame-NGX-Engine.zip` (452.7 MB)](https://github.com/theshubzworld/LiftDaFrame/releases/download/ngx-engine-v1/LiftDaFrame-NGX-Engine.zip)** from [`ngx-engine-v1`](https://github.com/theshubzworld/LiftDaFrame/releases/tag/ngx-engine-v1).
2. Click **`.ZIP`** (or **`Folder`** if already extracted) inside LiftDaFrame's **RTX NGX Pack** card.

<sub>The optional NGX pack contains third-party NVIDIA NGX runtime binaries kept separate from the Apache-2.0 source repository and lean base installer. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).</sub>

---

## 🔒 Privacy by design

- **100% Local Processing:** Source clips, interpolated frames, upscaled 4K masters, and render history never leave your PC.
- **Atomic Local Persistence:** Output paths and render history are saved atomically (`tmp → rename`) so crashes never corrupt settings.
- **No Telemetry, No Accounts:** Zero analytics, zero tracking beacons, zero login walls. The only optional network request is when you explicitly click **1-Click Download NGX Pack** (fetches `LiftDaFrame-NGX-Engine.zip` from GitHub Releases).

---

## 🛠️ Building from source

### Prerequisites
- **Windows 10 / 11** (64-bit)
- **Node.js 20+** and **npm**

```powershell
# 1. Clone the repo
git clone https://github.com/theshubzworld/LiftDaFrame.git
cd LiftDaFrame

# 2. Install dependencies
npm install

# 3. Run in development mode (Vite HMR)
npm run dev

# 4. Production TypeScript check + Vite bundle
npm run build

# 5. Launch Electron desktop app locally
npm run electron:dev

# 6. Build Windows NSIS installer (output in release/)
npm run package:win

# Regenerate transparent PNGs (16..512), 7-layer .ico, wordmark & banner
npm run icons
```

---

## 🤝 Contributing

Contributions are very welcome — whether that's new RIFE/NVENC presets, UI polish, comparison player improvements, or bug fixes.

1. Fork the repo and branch from `main`:
   ```powershell
   git checkout -b feature/my-improvement
   ```
2. Make your change, then confirm it builds cleanly:
   ```powershell
   npm run build
   ```
3. Commit and open a Pull Request.

Found a bug or have an idea? [Open an issue](https://github.com/theshubzworld/LiftDaFrame/issues).

---

## 🧩 More apps by Shubz World

<table>
  <tr>
    <td align="center" width="52">
      <a href="https://theshubzworld.github.io/ShutDaCut/">
        <img src="docs/assets/shutdacut-icon-128.png" width="36" height="36" alt="ShutDaCut" />
      </a>
    </td>
    <td>
      <strong><a href="https://theshubzworld.github.io/ShutDaCut/">ShutDaCut</a></strong> &nbsp;·&nbsp; <a href="https://theshubzworld.github.io/ShutDaCut/">Website</a> &nbsp;·&nbsp; <a href="https://github.com/theshubzworld/ShutDaCut">GitHub</a><br />
      <sub>Free, local-first Windows AI video editor with 60fps multi-track timeline, Groq Whisper word-synced karaoke, Premiere-style Color &amp; WebAudio EQ, and NVENC export.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="52">
      <a href="https://theshubzworld.github.io/SliceRing/">
        <img src="docs/assets/slicering-icon-128.png" width="36" height="36" alt="SliceRing" />
      </a>
    </td>
    <td>
      <strong><a href="https://theshubzworld.github.io/SliceRing/">SliceRing</a></strong> &nbsp;·&nbsp; <a href="https://theshubzworld.github.io/SliceRing/">Website</a> &nbsp;·&nbsp; <a href="https://github.com/theshubzworld/SliceRing">GitHub</a><br />
      <sub>Hold <code>Space</code> on any file in Windows Explorer or Desktop for 35+ instant local actions — live exact-KB compression, visual trimmer, 600 DPI PDF to PNG &amp; one-click Undo.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="52">
      <a href="https://theshubzworld.github.io/RecordME/">
        <img src="docs/assets/recordme-icon-128.png" width="36" height="36" alt="Recordme" />
      </a>
    </td>
    <td>
      <strong><a href="https://theshubzworld.github.io/RecordME/">Recordme</a></strong> &nbsp;·&nbsp; <a href="https://theshubzworld.github.io/RecordME/">Website</a> &nbsp;·&nbsp; <a href="https://github.com/theshubzworld/RecordME">GitHub</a><br />
      <sub>Free Windows system-tray screen recorder, 5 ms freeze-frame snip with auto window snap, 13-tool Paint Studio, 65 ms offline OCR &amp; smart auto-zoom motion editor.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="52">
      <a href="https://theshubzworld.github.io/OwliO/">
        <img src="docs/assets/owlio-icon-128.png" width="36" height="36" alt="Owlio" />
      </a>
    </td>
    <td>
      <strong><a href="https://theshubzworld.github.io/OwliO/">Owlio</a></strong> &nbsp;·&nbsp; <a href="https://theshubzworld.github.io/OwliO/">Website</a> &nbsp;·&nbsp; <a href="https://github.com/theshubzworld/OwliO">GitHub</a><br />
      <sub>Free, 100% offline Windows voice typing across 100+ languages, 27 Indian languages &amp; Hinglish powered by local Whisper, Bodhan Flex &amp; Parakeet TDT.</sub>
    </td>
  </tr>
</table>

---

## 📄 License

Released under the **Apache License 2.0**. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for full details.

<br>

<div align="center">

<img src="public/icons/liftdaframe-48.png" width="44" height="44" alt="LiftDaFrame icon">

**LiftDaFrame** · *Smooth. Upscale. Remaster.*

<sub>Crafted for Windows with ❤️ by <a href="https://github.com/theshubzworld">Shubz World (@theshubzworld)</a> · <a href="https://theinstadna.com">theinstadna.com</a> · Instagram: <a href="https://instagram.com/theinstadna">@theinstadna</a> · <a href="https://instagram.com/shubz.ai.labs">@shubz.ai.labs</a></sub>

<br><br>

<a href="https://buymeacoffee.com/shubzworld"><img src="https://img.shields.io/badge/%E2%98%95%20Buy%20Me%20a%20Coffee-Support%20Shubz%20World-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=181920" alt="Buy Me a Coffee"></a>

</div>
