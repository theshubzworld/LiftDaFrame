# LiftDaFrame — Engineering & Product Invariants

This file documents non-obvious production invariants for **LiftDaFrame** (`com.liftdaframe.studio`, Shubz World). Keep every invariant enforced by `npm run release:check`.

## 1. Branding & Desktop Icon Rules
- **No Square Icon Boxes:** `public/icons/liftdaframe-mark.svg` and all rasterized PNG/`.ico` icons MUST remain pure freeform silhouettes on a 100% transparent background (`alpha === 0` at all four corners). Never wrap the desktop icon in a square or rounded-square tile.
- **Icon Regeneration:** Run `npm run icons` (`scripts/generate-icons.mjs`) after any SVG update to regenerate `16..512px` PNGs, the 7-layer `public/icons/liftdaframe.ico` (mirrored to `build/icon.ico`), wordmark PNG, and `1200x630` README/OG banner.
- **Brand Accent:** Royal Violet (`#7C3AED` light / `#8B5CF6` core / `#A78BFA` dark), reserved for LiftDaFrame in the Shubz World suite.

## 2. Windows Electron & Backend Invariants
- **Taskbar Identity:** `electron/main.mjs` calls `app.setAppUserModelId('com.liftdaframe.studio')` matching `package.json` `build.appId`, and suppresses noisy Chromium stderr with `log-level=3` on `win32`.
- **Single-Instance Lock:** Enforced via `app.requestSingleInstanceLock()`; secondary launches restore and focus the existing window.
- **Atomic Config & History Persistence:** `server.js` writes `history.json` and `output_settings.json` via `writeJsonAtomic()` (`<file>.<ts>.<pid>.tmp` → `fs.renameSync`) so crashes or power loss never corrupt user state.
- **Clean Engine Shutdown:** `shutdownServer()` terminates active child processes (`taskkill /f /t` on Windows) and closes SSE streams before Electron exits.
- **Env Var Compatibility:** `server.js` prefers `LIFTDAFRAME_*` environment overrides and retains `OMNISCALE_*` fallback support for smooth upgrades.

## 3. UI & Theme Invariants
- **4 Cozy Studio Themes:** Both the desktop app (`src/index.css` + `src/components/Header.tsx`) and website (`docs/styles.css` + `docs/app.js`) implement `dark` (Carbon Dark), `espresso` (Midnight Espresso), `paper` (Warm Paper), and `matcha` (Matcha Cream), mapping any legacy `'light'` preference to `'paper'`.
- **Real Measurements Only:** Never render guessed heuristic `"Est. size"` readouts — report actual encoded file sizes and live hardware/pipeline telemetry.

## 4. Website & Release Invariants
- **Single-Line Header (`docs/`):** `.nav-links` must contain `<= 6` short labels with `white-space: nowrap` and collapse cleanly at `<= 1060px`.
- **NSIS Installer:** Always ship `LiftDaFrame-Setup-<version>.exe` (`oneClick: false`, `allowToChangeInstallationDirectory: true`, custom `liftdaframe.ico` icons) alongside `LICENSE` (Apache-2.0) and `THIRD_PARTY_NOTICES.md`.
- **Release Gate:** Run `npm run release:check` (`npm run build && npm test && npm run test:secrets`) and `node --check docs/app.js` before every release.
