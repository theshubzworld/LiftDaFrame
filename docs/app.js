(() => {
  const REPO = 'theshubzworld/LiftDaFrame';
  const FALLBACK_VERSION = 'v1.0.0';

  // 1. 4-Theme Studio Switcher (Warm Paper, Matcha Cream, Carbon Dark, Midnight Espresso)
  const THEMES = [
    { id: 'paper', name: 'Warm Paper', swatch: 'linear-gradient(135deg, #fbf8f3 50%, #7c3aed 50%)' },
    { id: 'matcha', name: 'Matcha Cream', swatch: 'linear-gradient(135deg, #f5f9f3 50%, #10b981 50%)' },
    { id: 'dark', name: 'Carbon Dark', swatch: 'linear-gradient(135deg, #0c0d12 50%, #8b5cf6 50%)' },
    { id: 'espresso', name: 'Midnight Espresso', swatch: 'linear-gradient(135deg, #1c1612 50%, #a78bfa 50%)' },
  ];

  const root = document.documentElement;
  const themeBadge = document.getElementById('grade-theme-badge');

  function applyTheme(id) {
    const normalized = id === 'light' ? 'paper' : id;
    const valid = THEMES.find((t) => t.id === normalized) || THEMES[0];
    root.dataset.theme = valid.id;
    try {
      localStorage.setItem('liftdaframe-site-theme', valid.id);
    } catch {}

    document.querySelectorAll('.theme-dot').forEach((dot) => {
      dot.classList.toggle('active', dot.dataset.setTheme === valid.id);
    });
    document.querySelectorAll('#theme-grid .swatch-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setTheme === valid.id);
    });
    if (themeBadge) themeBadge.textContent = `Theme · ${valid.name}`;
  }

  document.querySelectorAll('.theme-dot').forEach((dot) => {
    dot.addEventListener('click', () => applyTheme(dot.dataset.setTheme));
  });

  // Build Theme Swatch Grid inside Showcase
  const themeGrid = document.getElementById('theme-grid');
  if (themeGrid) {
    THEMES.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn';
      btn.dataset.setTheme = t.id;
      btn.innerHTML = `<span class="swatch-dot" style="background:${t.swatch}"></span><span>${t.name}</span>`;
      btn.addEventListener('click', () => applyTheme(t.id));
      themeGrid.appendChild(btn);
    });
  }

  let savedTheme = 'paper';
  try {
    savedTheme = localStorage.getItem('liftdaframe-site-theme') || 'paper';
  } catch {}
  applyTheme(savedTheme);

  // 2. Populate GPU / Optical-Flow Cadence Bars inside Hero Monitor
  const waveformEl = document.getElementById('mini-waveform');
  if (waveformEl) {
    const heights = [
      6, 12, 9, 15, 11, 7, 14, 16, 10, 6, 13, 15, 11, 8, 14, 16, 9, 7, 13, 15, 12, 8, 14, 11, 6, 10, 14, 8, 5, 9, 12, 7,
      11, 15, 13, 7, 10, 16, 12, 8, 14, 11, 6, 13, 15, 9, 7, 14, 12, 8, 15, 10, 6, 11, 13, 9, 7, 12, 8, 5, 10, 7,
    ];
    waveformEl.innerHTML = heights.map((h) => `<i style="height:${h}px"></i>`).join('');
  }

  // 3. Draggable Before / After Split-Wipe in Hero Studio Monitor
  const viewport = document.getElementById('cinema-viewport');
  const miniTimeline = document.getElementById('mini-timeline');
  let dragging = false;

  function setWipeFromClientX(clientX) {
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const pct = Math.max(12, Math.min(88, ((clientX - rect.left) / rect.width) * 100));
    const val = `${pct.toFixed(1)}%`;
    viewport.style.setProperty('--wipe', val);
    if (miniTimeline) miniTimeline.style.setProperty('--wipe', val);
  }

  if (viewport) {
    viewport.addEventListener('pointerdown', (e) => {
      dragging = true;
      viewport.setPointerCapture(e.pointerId);
      setWipeFromClientX(e.clientX);
    });
    viewport.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      setWipeFromClientX(e.clientX);
    });
    viewport.addEventListener('pointerup', () => {
      dragging = false;
    });
    viewport.addEventListener('pointercancel', () => {
      dragging = false;
    });
  }

  // 4. Interactive Hero AI Modes
  const HERO_MODES = {
    dual: {
      title: 'LiftDaFrame · Dual AI · 120 FPS + 4K RTX',
      afterBg:
        'radial-gradient(circle at 70% 42%, rgba(139, 92, 246, 0.62), transparent 52%), radial-gradient(circle at 26% 74%, rgba(56, 189, 248, 0.28), transparent 50%), linear-gradient(135deg, #130f26 0%, #24144a 48%, #3b1768 100%)',
      leftBadge: 'Before · 30 FPS · 720p',
      rightBadge: 'After · 120 FPS · 4K RTX',
      headline: 'Dual AI: 120 FPS + RTX 4K',
      sub: 'RIFE synthesizes 120 FPS first, then RTX VSR or DLSS 5 lifts every frame to 4K.',
      karaoke: 'Every frame lifted to <span class="kw-hi">4K 120 FPS.</span>',
      tlBadge: '4× + 4K',
      status: 'Dual AI · Compare Live',
    },
    rife: {
      title: 'LiftDaFrame · RIFE v4.26 Vulkan Optical Flow',
      afterBg:
        'radial-gradient(circle at 66% 42%, rgba(56, 189, 248, 0.52), transparent 54%), linear-gradient(135deg, #0b1627 0%, #1e1b4b 52%, #312e81 100%)',
      leftBadge: 'Source · 24 / 30 FPS',
      rightBadge: 'RIFE · 120 FPS Smooth',
      headline: 'RIFE 60 / 120 FPS Optical Flow',
      sub: '5 curated Vulkan models (v4.26, v4.6, Anime, HD, UHD) with zero audio drift.',
      karaoke: 'Silky motion at <span class="kw-hi">120 FPS.</span>',
      tlBadge: 'RIFE 4×',
      status: 'Vulkan GPU · 5 Models',
    },
    vsr: {
      title: 'LiftDaFrame · NVIDIA Maxine RTX Video Super-Resolution',
      afterBg:
        'radial-gradient(circle at 68% 40%, rgba(16, 185, 129, 0.48), transparent 52%), linear-gradient(135deg, #071e1a 0%, #10332d 52%, #1d1638 100%)',
      leftBadge: 'Compressed · 720p',
      rightBadge: 'RTX VSR · 4K UHD',
      headline: 'NVIDIA Maxine RTX 4K VSR',
      sub: 'Hardware 1.5×, 2× & 4× Tensor Core super-resolution with compression cleanup.',
      karaoke: 'Razor edges on <span class="kw-hi">RTX Tensor Cores.</span>',
      tlBadge: 'VSR 4×',
      status: 'Tensor Cores · 4K Ready',
    },
    dlss5: {
      title: 'LiftDaFrame · DLSS 5 Neural Rendering (NGX Feature 18)',
      afterBg:
        'radial-gradient(circle at 68% 44%, rgba(192, 132, 252, 0.55), transparent 52%), radial-gradient(circle at 30% 70%, rgba(124, 58, 237, 0.35), transparent 52%), linear-gradient(135deg, #1b0f2c 0%, #361757 50%, #1d1433 100%)',
      leftBadge: 'Soft Detail · Raw',
      rightBadge: 'DLSS 5 · Neural Render',
      headline: 'DLSS 5 Neural Detail Reconstruction',
      sub: 'Natural & Cinematic styles with skin, hair, local tone & 1–4 pass micro-structure.',
      karaoke: 'Fine texture rebuilt <span class="kw-hi">locally.</span>',
      tlBadge: 'NGX F18',
      status: 'DLSS 5 NR · Local NGX',
    },
  };

  function setHeroMode(key) {
    const m = HERO_MODES[key];
    if (!m) return;
    document.querySelectorAll('.dock-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === key);
    });
    const el = (id) => document.getElementById(id);
    if (el('monitor-title')) el('monitor-title').textContent = m.title;
    if (el('cinema-after')) el('cinema-after').style.background = m.afterBg;
    if (el('wipe-badge-left')) el('wipe-badge-left').textContent = m.leftBadge;
    if (el('wipe-badge-right')) el('wipe-badge-right').textContent = m.rightBadge;
    if (el('before-headline')) el('before-headline').textContent = m.headline;
    if (el('before-sub')) el('before-sub').textContent = m.sub;
    if (el('after-headline')) el('after-headline').textContent = m.headline;
    if (el('after-sub')) el('after-sub').textContent = m.sub;
    if (el('karaoke-pill')) el('karaoke-pill').innerHTML = m.karaoke;
    if (el('tl-badge')) el('tl-badge').textContent = m.tlBadge;
    if (el('dock-status')) el('dock-status').textContent = m.status;
  }

  document.querySelectorAll('.dock-tab').forEach((btn) => {
    btn.addEventListener('click', () => setHeroMode(btn.dataset.mode));
  });
  setHeroMode('dual');

  // 5. Interactive Pipeline & Delivery Presets Showcase
  const PIPELINES = [
    { name: 'Dual AI', bg: 'radial-gradient(circle at 72% 35%, rgba(139,92,246,0.62), transparent 55%), linear-gradient(135deg, #130f26 0%, #24144a 52%, #3b1768 100%)' },
    { name: 'RIFE 120', bg: 'radial-gradient(circle at 28% 30%, rgba(56,189,248,0.52), transparent 55%), linear-gradient(135deg, #0b1627 0%, #1e1b4b 48%, #312e81 100%)' },
    { name: 'RTX VSR 4K', bg: 'radial-gradient(circle at 68% 36%, rgba(16,185,129,0.52), transparent 55%), linear-gradient(135deg, #052e16 0%, #064e3b 52%, #0f172a 100%)' },
    { name: 'DLSS 5 NR', bg: 'radial-gradient(circle at 74% 32%, rgba(192,132,252,0.58), transparent 52%), linear-gradient(135deg, #1e1033 0%, #4c1d95 52%, #1e1b4b 100%)' },
  ];

  const DELIVERIES = [
    { id: 'karaoke', name: 'Master Raw', html: '120 FPS + 4K. <span>Zero Cloud.</span>' },
    { id: 'hormozi', name: 'Reels / Shorts', html: 'CRISP 9:16. <span>NVENC +FASTSTART.</span>' },
    { id: 'minimal', name: 'Optimized MP4', html: 'Balanced bitrate with <span>clean playback.</span>' },
    { id: 'cinema', name: 'Anime UHD', html: 'RIFE-Anime + <span>RTX VSR 4×.</span>' },
  ];

  const washPills = document.getElementById('wash-pills');
  const washOverlay = document.getElementById('grade-wash-overlay');
  const washBadge = document.getElementById('grade-wash-badge');

  if (washPills && washOverlay) {
    PIPELINES.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cap-pill-btn${idx === 0 ? ' active' : ''}`;
      btn.textContent = p.name;
      btn.addEventListener('click', () => {
        washPills.querySelectorAll('.cap-pill-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        washOverlay.style.background = p.bg;
        if (washBadge) washBadge.textContent = `Pipeline · ${p.name}`;
      });
      washPills.appendChild(btn);
    });
    washOverlay.style.background = PIPELINES[0].bg;
  }

  const capPills = document.getElementById('caption-pills');
  const capPreview = document.getElementById('grade-caption-preview');

  if (capPills && capPreview) {
    DELIVERIES.forEach((d, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cap-pill-btn${idx === 0 ? ' active' : ''}`;
      btn.textContent = d.name;
      btn.addEventListener('click', () => {
        capPills.querySelectorAll('.cap-pill-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        capPreview.className = `grade-caption-preview style-${d.id}`;
        capPreview.innerHTML = d.html;
      });
      capPills.appendChild(btn);
    });
  }

  // 6. Tabbed Engines, Models & Shortcuts Reference
  const ENGINE_TABS = {
    rife: [
      { action: 'RIFE v4.26 (Latest Ensemble)', sub: 'High-precision optical flow for fast camera motion & modern footage', keys: ['60 / 120 FPS', 'Vulkan'] },
      { action: 'RIFE v4.6 (Balanced Default)', sub: 'Fast, battle-tested everyday interpolation with minimal ghosting', keys: ['2× / 4×', 'Vulkan'] },
      { action: 'RIFE Anime', sub: 'Tuned for 2D cel animation, clean line art, and flat shading', keys: ['Anime', 'Vulkan'] },
      { action: 'RIFE HD / UHD', sub: 'Dedicated high-resolution motion estimation for 1080p & 4K sources', keys: ['1080p / 4K'] },
      { action: 'Zero Audio Drift Muxing', sub: 'Preserves original audio tracks cleanly with FFmpeg +faststart', keys: ['FFmpeg', 'NVENC'] },
    ],
    upscale: [
      { action: 'NVIDIA Maxine RTX VSR (1.5× / 2× / 4×)', sub: 'Hardware Tensor Core super-resolution with compression de-artifacting', keys: ['RTX 20+', 'Tensor'] },
      { action: 'DLSS 5 Neural Rendering (Natural)', sub: 'Subtle material, skin, hair & local tone reconstruction', keys: ['NGX F18', 'RTX 30+'] },
      { action: 'DLSS 5 Neural Rendering (Cinematic)', sub: 'Higher micro-structure & contrast polish with 1–4 passes', keys: ['1–4 Passes', 'Auto Mask'] },
      { action: 'Dual AI Synergy (RIFE → RTX VSR)', sub: 'Interpolates at source res first, then upscales every frame to 4K', keys: ['2-Pass', 'Auto'] },
      { action: 'Dual AI Synergy (RIFE → DLSS 5 NR)', sub: 'Combines 60/120 FPS optical flow with neural detail rendering', keys: ['2-Pass', 'NGX'] },
    ],
    keys: [
      { action: 'Open Keyboard Shortcuts Modal', sub: 'View every studio control & comparison hotkey instantly', keys: ['?'] },
      { action: 'Toggle Render History Drawer', sub: 'Inspect past renders, compare outputs, or reuse as new source', keys: ['Ctrl', 'B'] },
      { action: 'Alternate History Drawer Toggle', sub: 'One-hand shortcut to open/close recent remasters', keys: ['Alt', 'H'] },
      { action: 'Sequential Batch Processing Queue', sub: 'Queue multiple videos and GIFs for unattended GPU remastering', keys: ['Batch'] },
      { action: 'Interactive Before / After Split-Wipe', sub: 'Compare original source vs 4K 120 FPS output in real time', keys: ['Compare'] },
    ],
  };

  const shortcutList = document.getElementById('shortcut-list');
  function renderTab(tabKey) {
    if (!shortcutList) return;
    document.querySelectorAll('.shortcut-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.tab === tabKey);
    });
    const rows = ENGINE_TABS[tabKey] || [];
    shortcutList.innerHTML = rows
      .map(
        (r) => `
      <div class="shortcut-row">
        <div>
          <div class="shortcut-action">${r.action}</div>
          <div class="shortcut-sub">${r.sub}</div>
        </div>
        <div class="kbd-group">${r.keys.map((k) => `<kbd class="key">${k}</kbd>`).join('')}</div>
      </div>`
      )
      .join('');
  }

  document.querySelectorAll('.shortcut-tab').forEach((btn) => {
    btn.addEventListener('click', () => renderTab(btn.dataset.tab));
  });
  renderTab('rife');

  // 7. Live GitHub Repo & Latest Release Hydration
  async function loadGitHubMeta() {
    try {
      const [repoRes, relRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${REPO}`, { headers: { Accept: 'application/vnd.github+json' } }),
        fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } }),
      ]);

      if (repoRes.ok) {
        const repo = await repoRes.json();
        const starsEl = document.getElementById('repo-stars');
        if (starsEl && typeof repo.stargazers_count === 'number') {
          starsEl.textContent = repo.stargazers_count.toLocaleString();
        }
      }

      if (relRes.ok) {
        const latest = await relRes.json();
        const tag = latest.tag_name || FALLBACK_VERSION;
        const exe = (latest.assets || []).find((a) => /\.exe$/i.test(a.name || ''));
        const url = exe?.browser_download_url || latest.html_url;

        document.querySelectorAll('[data-latest-version]').forEach((el) => {
          el.textContent = tag;
        });
        if (url) {
          document.querySelectorAll('[data-download-exe]').forEach((a) => a.setAttribute('href', url));
        }
        if (exe) {
          document.querySelectorAll('[data-download-label]').forEach((el) => {
            el.textContent = 'Download for Windows';
          });
        }
        const dateEl = document.getElementById('latest-date');
        if (dateEl && latest.published_at) {
          dateEl.textContent = new Date(latest.published_at).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          });
        }
      }
    } catch {
      // Keep graceful static fallbacks
    }
  }

  loadGitHubMeta();
})();
