/**
 * Secret Scanner — blocks leaked API keys/tokens (gsk_*, sk-*, gh[pousr]_*, AKIA*)
 * in git tracked/staged files, or falls back to scanning workspace source files
 * when run before git init.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const SECRET_REGEX = /\b(gsk_[A-Za-z0-9]{20,}|sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/;
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'release',
  'engine',
  'outputs',
  'uploads',
  'temp_video_jobs',
  'temp_thumbs'
]);
const SCAN_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.json', '.html', '.css', '.md', '.txt', '.yml', '.yaml', '.bat', '.ps1', '.env']);

function isGitRepo() {
  try {
    execFileSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: ROOT, stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

function collectFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, acc);
    } else if (SCAN_EXTS.has(path.extname(entry.name).toLowerCase()) || entry.name.startsWith('.env')) {
      if (path.relative(ROOT, full).replace(/\\/g, '/') === 'tests/secret-scan.mjs') continue;
      acc.push(full);
    }
  }
  return acc;
}

const hits = [];

if (isGitRepo()) {
  for (const args of [
    ['grep', '-nE', 'gsk_[A-Za-z0-9]{20,}|sk-(proj-|live-|test-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}'],
    ['grep', '--cached', '-nE', 'gsk_[A-Za-z0-9]{20,}|sk-(proj-|live-|test-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}']
  ]) {
    try {
      const out = execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      for (const line of out.split(/\r?\n/).filter(Boolean)) {
        if (!line.startsWith('tests/secret-scan.mjs:')) hits.push(line);
      }
    } catch (err) {
      if (err.status !== 1) throw err;
    }
  }
} else {
  for (const file of collectFiles(ROOT)) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (SECRET_REGEX.test(lines[i])) {
        hits.push(`${path.relative(ROOT, file)}:${i + 1}: potential secret token detected`);
      }
    }
  }
}

if (hits.length > 0) {
  console.error('Secret scan FAILED — potential credentials found:');
  for (const h of hits) console.error('  ' + h);
  process.exit(1);
}

console.log('Secret scan passed (0 leaked tokens detected).');
