// tools/release.mjs — prepare a release of an app folder (default next/) before commit + push.
//   node tools/release.mjs [folder]
// 1. sets the same new VERSION in <folder>/config.js and <folder>/sw.js: YYYY.MM.DD-<folder><n>, n counting up
//    within the same day (so the service worker drops the old cache and open pages show "มีเวอร์ชันใหม่")
// 2. refuses to continue if any published file contains a spreadsheet link or id (this repo is public)
// 3. checks that the inline scripts, js/*.js and sw.js parse, and that every file sw.js pre-caches exists
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const folder = (process.argv[2] || 'next').replace(/[\\/]+$/, '');
const DIR = path.join(ROOT, folder);
const fail = msg => { console.error('✖ ' + msg); process.exit(1); };
if (!fs.existsSync(path.join(DIR, 'config.js')) || !fs.existsSync(path.join(DIR, 'sw.js'))) fail('no config.js / sw.js in ' + folder);

// --- 2. no spreadsheet ids or links in anything that gets published
const SHEET_PATTERNS = [/docs\.google\.com\/spreadsheets/i, /\b1[A-Za-z0-9_-]{43}\b/];
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'test') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(html|js|mjs|json|webmanifest|css|md|yml)$/i.test(e.name)) out.push(p);
  }
  return out;
}
const leaks = [];
for (const f of walk(ROOT)) {
  const text = fs.readFileSync(f, 'utf8');
  for (const re of SHEET_PATTERNS) { const m = re.exec(text); if (m) leaks.push(path.relative(ROOT, f) + ': ' + m[0].slice(0, 60)); }
}
if (leaks.length) fail('spreadsheet id/link found (public repo):\n  ' + leaks.join('\n  '));

// --- 3. syntax + pre-cache list
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
let n = 0;
for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) { try { new vm.Script(m[1]); n++; } catch (e) { fail('inline script ' + (n + 1) + ': ' + e.message); } }
const jsFiles = [path.join(DIR, 'sw.js'), path.join(DIR, 'config.js')]
  .concat(fs.existsSync(path.join(DIR, 'js')) ? fs.readdirSync(path.join(DIR, 'js')).filter(f => f.endsWith('.js')).map(f => path.join(DIR, 'js', f)) : []);
for (const f of jsFiles) { try { new vm.Script(fs.readFileSync(f, 'utf8')); } catch (e) { fail(path.relative(ROOT, f) + ': ' + e.message); } }
const sw = fs.readFileSync(path.join(DIR, 'sw.js'), 'utf8');
const shell = /const SHELL = \[([\s\S]*?)\];/.exec(sw);
if (shell) for (const m of shell[1].matchAll(/'([^']+)'/g)) {
  const rel = m[1] === './' ? 'index.html' : m[1];
  if (!fs.existsSync(path.resolve(DIR, rel))) fail('sw.js pre-caches a missing file: ' + m[1]);
}

// --- 1. version
const d = new Date();
const day = d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
const cfgPath = path.join(DIR, 'config.js'), swPath = path.join(DIR, 'sw.js');
const cfg = fs.readFileSync(cfgPath, 'utf8');
const cur = (/VERSION:\s*'([^']+)'/.exec(cfg) || [])[1] || '';
const tag = path.basename(folder) === '.' ? 'web' : path.basename(folder);
const m = new RegExp('^' + day.replace(/\./g, '\\.') + '-' + tag + '(\\d+)$').exec(cur);
const next = day + '-' + tag + (m ? Number(m[1]) + 1 : 1);
const cfg2 = cfg.replace(/VERSION:\s*'[^']+'/, "VERSION: '" + next + "'");
const sw2 = sw.replace(/const VERSION = '[^']+';/, "const VERSION = '" + next + "';");
if (cfg2 === cfg || sw2 === sw) fail('could not find VERSION in config.js / sw.js');
fs.writeFileSync(cfgPath, cfg2);
fs.writeFileSync(swPath, sw2);
console.log('✔ ' + folder + ': ' + cur + ' → ' + next + ' · ' + n + ' inline scripts ok · no spreadsheet ids');
