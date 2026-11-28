// tools/promote.mjs — publish the tested app in next/ as the main app at the repo root (/shift-app/).
//   node tools/promote.mjs        (then: node tools/release.mjs .  → new VERSION for the root copy)
// Copies index.html, js/, sw.js and manifest.webmanifest from next/ to the root, rewriting the one-level-up
// asset paths (../icons/ → icons/). config.js at the root keeps its own VERSION but takes ENDPOINTS from next/.
// legacy.html (the old Apps Script wrapper, kept for rollback) is never touched.
// Rollback: copy legacy.html over index.html and replace sw.js with tools/sw-kill.js (see backend/docs/RUNBOOK.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'next');
const fail = msg => { console.error('✖ ' + msg); process.exit(1); };
if (!fs.existsSync(path.join(ROOT, 'legacy.html'))) fail('legacy.html is missing — keep the old page for rollback before promoting');

const up = s => s.replace(/(["'(])\.\.\/icons\//g, '$1icons/').replace(/(["'(])\.\.\/icon180\.png/g, '$1icon180.png');
const copied = [];
function put(rel, text) {
  const dst = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, text);
  copied.push(rel);
}
for (const rel of ['index.html', 'sw.js', 'manifest.webmanifest']) {
  const text = up(fs.readFileSync(path.join(SRC, rel), 'utf8'));
  if (/\.\.\//.test(text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '')) && rel !== 'index.html') fail(rel + ' still has ../ paths');
  put(rel, text);
}
for (const f of fs.readdirSync(path.join(SRC, 'js')).filter(f => f.endsWith('.js'))) put('js/' + f, fs.readFileSync(path.join(SRC, 'js', f), 'utf8'));

// config.js: endpoints from next/, VERSION stays the root's own (release.mjs bumps it)
const nextCfg = fs.readFileSync(path.join(SRC, 'config.js'), 'utf8');
const rootCfgPath = path.join(ROOT, 'config.js');
const rootVer = fs.existsSync(rootCfgPath) ? (/VERSION:\s*'([^']+)'/.exec(fs.readFileSync(rootCfgPath, 'utf8')) || [])[1] : null;
put('config.js', rootVer ? nextCfg.replace(/VERSION:\s*'[^']+'/, "VERSION: '" + rootVer + "'") : nextCfg.replace(/VERSION:\s*'[^']+'/, "VERSION: 'web0'"));

const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (/\.\.\/icons\//.test(idx)) fail('index.html still points at ../icons/');
console.log('✔ promoted next/ → root: ' + copied.join(', ') + '\n  next: node tools/release.mjs .');
