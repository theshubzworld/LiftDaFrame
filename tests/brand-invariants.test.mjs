import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

test('package.json follows LiftDaFrame Shubz World metadata & NSIS invariants', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'liftdaframe');
  assert.equal(pkg.license, 'Apache-2.0');
  assert.equal(pkg.funding, 'https://buymeacoffee.com/shubzworld');
  assert.equal(pkg.build.appId, 'com.liftdaframe.studio');
  assert.equal(pkg.build.productName, 'LiftDaFrame');
  assert.equal(pkg.build.win.artifactName, 'LiftDaFrame-Setup-${version}.exe');
  assert.equal(pkg.build.nsis.oneClick, false);
  assert.equal(pkg.build.nsis.allowToChangeInstallationDirectory, true);
  assert.equal(pkg.build.nsis.shortcutName, 'LiftDaFrame');
});

test('electron/main.mjs enforces Windows AppUserModelId & single-instance lock', () => {
  const mainJs = fs.readFileSync(path.join(ROOT, 'electron', 'main.mjs'), 'utf8');
  assert.match(mainJs, /app\.setAppUserModelId\(['"]com\.liftdaframe\.studio['"]\)/);
  assert.match(mainJs, /app\.requestSingleInstanceLock\(\)/);
  assert.doesNotMatch(mainJs, /OmniScale/i);
});

test('multi-layer liftdaframe.ico has 7 PNG layers (16..256) and required brand assets exist', () => {
  const icoPath = path.join(ROOT, 'public', 'icons', 'liftdaframe.ico');
  assert.ok(fs.existsSync(icoPath), 'public/icons/liftdaframe.ico missing');
  const buf = fs.readFileSync(icoPath);
  assert.equal(buf.readUInt16LE(0), 0);
  assert.equal(buf.readUInt16LE(2), 1);
  assert.equal(buf.readUInt16LE(4), 7, 'ICO should contain 7 layers (16, 24, 32, 48, 64, 128, 256)');

  for (const rel of [
    'public/icons/liftdaframe-mark.svg',
    'public/icons/liftdaframe-128.png',
    'public/icons/liftdaframe-256.png',
    'public/icons/liftdaframe-512.png',
    'public/brand/liftdaframe-logo.svg',
    'public/brand/liftdaframe-logo.png',
    'public/brand/readme-banner.png',
    'build/icon.ico',
    'LICENSE',
    'THIRD_PARTY_NOTICES.md',
    'AGENTS.md'
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing required asset: ${rel}`);
  }
});

test('src/index.css defines all 4 Cozy Studio Themes and src/ contains zero heuristic Est. size labels', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src', 'index.css'), 'utf8');
  for (const theme of ['dark', 'espresso', 'paper', 'matcha']) {
    assert.ok(css.includes(`[data-theme="${theme}"]`), `Missing theme selector: ${theme}`);
  }

  const srcDir = path.join(ROOT, 'src');
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        assert.doesNotMatch(text, /Est\.\s*size/i, `Found forbidden heuristic "Est. size" in ${full}`);
      }
    }
  }
  walk(srcDir);
});

test('docs/ website passes single-line header invariant and has 0 missing local refs', () => {
  const htmlPath = path.join(ROOT, 'docs', 'index.html');
  assert.ok(fs.existsSync(htmlPath), 'docs/index.html missing');
  const html = fs.readFileSync(htmlPath, 'utf8');

  const navMatch = html.match(/<nav[^>]*class="nav-links"[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(navMatch, 'Missing .nav-links in docs/index.html');
  const linkCount = (navMatch[1].match(/<a\b/g) || []).length;
  assert.ok(linkCount <= 6, `Single-line header invariant violated: ${linkCount} nav links (max 6)`);

  const refRegex = /(?:src|href)="(\.\/[^"?#]+)/g;
  let m;
  while ((m = refRegex.exec(html)) !== null) {
    const resolved = path.resolve(path.join(ROOT, 'docs'), m[1]);
    assert.ok(fs.existsSync(resolved), `Missing local ref in docs/index.html: ${m[1]}`);
  }
});
