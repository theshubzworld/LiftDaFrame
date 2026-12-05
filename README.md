<div align="center">

<img src="./public/brand/readme-banner.png" alt="LiftDaFrame — Smooth. Upscale. Remaster." width="100%" />

# LiftDaFrame

### **Smooth. Upscale. Remaster.**
*Local-first Windows video AI studio powered by RIFE 120 FPS Optical Flow, NVIDIA Maxine RTX 4K Super-Resolution, DLSS 5 Neural Rendering, and NVENC — zero cloud, zero subscriptions, zero telemetry.*

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-7c3aed?style=for-the-badge)](./LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20x64-181920?style=for-the-badge)](https://theshubzworld.github.io/LiftDaFrame/)
[![Hardware](https://img.shields.io/badge/GPU-NVIDIA%20RTX%20%7C%20Vulkan-10b981?style=for-the-badge)](https://theshubzworld.github.io/LiftDaFrame/)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-Shubz%20World-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=181920)](https://buymeacoffee.com/shubzworld)

**[Website](https://theshubzworld.github.io/LiftDaFrame/) · [Releases](https://github.com/theshubzworld/LiftDaFrame/releases) · [Third-Party Notices](./THIRD_PARTY_NOTICES.md) · [More Shubz World Apps](https://github.com/theshubzworld)**

</div>

---

## Highlights & Capabilities

- **RIFE Neural Frame Interpolation (`60 / 120 FPS`):** Smooth Vulkan optical-flow motion synthesis across 5 curated models (`rife-v4.6`, `rife-v4.26`, `rife-anime`, `rife-HD`, `rife-UHD`) with zero audio drift.
- **NVIDIA Maxine RTX Video Super-Resolution (VSR):** Hardware-accelerated `1.5×`, `2×`, and `4×` 4K UHD video upscaling running directly on RTX Tensor Cores.
- **DLSS 5 Neural Rendering (NGX Feature 18):** Local material, skin, hair, and fine micro-structure reconstruction (`Natural` & `Cinematic`, `1–4` passes).
- **Dual AI Synergy Pipeline (`RIFE → RTX VSR` / `RIFE → DLSS 5`):** Interpolates to `60/120 FPS` first at source resolution, then runs 4K RTX VSR or DLSS 5 Neural Rendering second for optimal speed and fidelity.
- **Lean Installer + 1-Click RTX NGX Pack:** `LiftDaFrame-Setup-1.0.0.exe` bundles RIFE (all 5 models), NVIDIA Maxine VSR, and FFmpeg NVENC out of the box; unlock DLSS 5 NR, NGX VSR v1.1 & DLSS-FG with a one-time in-app NGX Pack download (or auto-reuse an existing `ShutDaCut` NGX install!).
- **4 Cozy Studio Themes:** Switch live between **Carbon Dark**, **Midnight Espresso**, **Warm Paper**, and **Matcha Cream** with Royal Violet accents.
- **Side-by-Side Split-Wipe Compare & Batch Queue:** Queue multiple videos/GIFs sequentially and inspect remastered output with NVENC `+faststart` streaming playback.
- **100% Local-First & Private:** Originals stay untouched, configs persist atomically, and zero footage ever leaves your machine.

---

## Supported Video AI Engines

| AI Engine | Core Capability | Hardware Architecture | Output Modes |
| :--- | :--- | :--- | :--- |
| **RIFE (`v4.6` / `v4.26` / `Anime` / `HD` / `UHD`)** | Neural Frame Synthesis | Vulkan GPU / CUDA | **60 FPS (`2×`) / 120 FPS (`4×`)** |
| **NVIDIA RTX Super-Resolution (VSR)** | 4K Video Upscaling | Tensor Cores (RTX 20/30/40/50) | **`1.5×` HD, `2×` UHD, `4×` 4K** |
| **DLSS 5 Neural Rendering** | Material & Detail Reconstruction | NVIDIA NGX Feature 18 (RTX 30+) | **Natural / Cinematic (`1–4` Passes)** |
| **Dual AI Pipeline** | Frame Synthesis + Super-Res / NR | Vulkan + Tensor Cores + NVENC | **`60/120 FPS` → `4K VSR` or `DLSS 5`** |

---

## Quick Start & Build From Source

```bash
# Install dependencies
npm install

# Regenerate transparent no-box icons + 7-layer .ico + banner
npm run icons

# Run full build, invariant tests, and secret scan
npm run release:check

# Launch as Windows Electron desktop app
npm run electron:dev

# Build Windows x64 NSIS Installer (release/LiftDaFrame-Setup-<version>.exe)
npm run package:win
```

Or run the local web studio directly via `Launch_LiftDaFrame.bat` (opens `http://localhost:3005`).

> **Windows SmartScreen Note:** Release builds are currently unsigned open-source binaries. On first launch, Windows SmartScreen may show *"Windows protected your PC"* — click **More info → Run anyway**, or verify and build directly from source above.

---

## Project Architecture

```text
LiftDaFrame/
├── electron/main.mjs              # Windows Electron desktop shell (AppUserModelId, single-instance)
├── server.js                      # Local Express video pipeline API & atomic JSON persistence
├── src/                           # React + TypeScript Studio UI (4 Cozy Studio Themes)
├── public/
│   ├── icons/                     # Transparent no-box SVG mark, 16..512 PNGs, 7-layer liftdaframe.ico
│   └── brand/                     # Wordmark logo & 1200x630 Neo-Editorial banner
├── scripts/generate-icons.mjs     # Headless Electron Chromium icon & banner generator
├── tests/                         # Brand/packaging invariants + git secret scanner
├── docs/                          # Unified 4-theme Neo-Editorial GitHub Pages website
└── engine/                        # Local RIFE, NVIDIA Maxine, DLSS 5 NR & FFmpeg NVENC runtimes
```

---

<div align="center">
  <sub>Built with ❤️ by <strong>Shubz World</strong> (<a href="https://github.com/theshubzworld">@theshubzworld</a>) · Apache 2.0 · 100% Local · Zero Telemetry</sub>
</div>
