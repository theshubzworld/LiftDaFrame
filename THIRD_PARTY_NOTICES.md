# Third-Party Notices

**LiftDaFrame** is licensed under the **Apache License 2.0** (see [`LICENSE`](./LICENSE)).

When packaged as a Windows desktop installer (`LiftDaFrame-Setup-<version>.exe`), LiftDaFrame may bundle or invoke third-party local runtimes, encoders, and AI model weights located under `engine/`. Each third-party component retains its own copyright and license terms:

| Component | Purpose | License / Attribution |
|---|---|---|
| **FFmpeg & FFprobe** | Media probing, NVENC hardware encoding, muxing (`+faststart`) | LGPL / GPL — [ffmpeg.org](https://ffmpeg.org/) |
| **rife-ncnn-vulkan** | Vulkan optical-flow neural frame interpolation (`60 / 120 FPS`) | MIT License — nihui / Tencent ncnn & Megvii Research (RIFE by Hzwer) |
| **RIFE Model Weights** (`rife-v4.6`, `rife-v4.26`, `rife-anime`, `rife-HD`, `rife-UHD`) | Pretrained optical-flow weights | MIT / Research license per upstream model release |
| **NVIDIA Maxine Video Effects SDK** (`VideoEffectsApp.exe`) | RTX Tensor Core Video Super-Resolution (`1.5× / 2× / 4×`) | NVIDIA Maxine SDK License — NVIDIA Corporation |
| **NVIDIA NGX / DLSS 5 Neural Rendering Helper** (`dlss5-nr`) | Local NGX Feature 18 neural detail & material reconstruction | See bundled `engine/dlss5-nr/LICENSE` & NVIDIA NGX End User License Agreement |
| **Electron, React, Vite, Express, Lucide** | Desktop shell, UI framework, and local studio API | MIT Licenses (see `node_modules/*/LICENSE`) |

No third-party component is sublicensed under Apache-2.0 beyond what its own upstream license permits. Users redistributing bundled binaries are responsible for complying with the corresponding upstream licenses.
