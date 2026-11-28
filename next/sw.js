/* =====================================================================
 * sw.js — service worker for the shift app (this folder only)
 *
 *  - Same-origin GET (the page, config.js, js/, icons): network first, always revalidated with the server
 *    (no 10-minute browser cache), with a 3 s timeout, the cached copy as fallback, and the cache refreshed on
 *    every successful answer. Online users therefore always run the latest release; offline users still get
 *    the app shell. A page left open learns about a new release from config.js (the "มีเวอร์ชันใหม่" bar).
 *  - Fonts / CDN (fonts.googleapis.com, fonts.gstatic.com, cdn.jsdelivr.net): network first, cache fallback.
 *  - Never intercepted: the Apps Script API (POST, and any script.google.com / googleusercontent.com URL),
 *    and everything else.
 *  - Cache Storage is shared by every app on c4g-hub.github.io (IPD-Shift, premium-shift-demo …), so only
 *    caches named with this app's prefix are ever deleted.
 *  - Emergency rollback: replace this file with one that unregisters itself (see backend/docs/RUNBOOK.md).
 * ===================================================================== */
const VERSION = '2026.11.28-next19';
const PREFIX = 'tc-' + new URL('./', self.location).pathname.replace(/[^a-z0-9]+/gi, '-');   // e.g. tc--shift-app-next-
const CACHE = PREFIX + VERSION;
const SHELL = ['./', './config.js', './js/net.js', './manifest.webmanifest',
  '../icons/icon-192.png', '../icons/icon-512.png', '../icons/favicon-32.png', '../icons/apple-touch-180.png'];
const CDN_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];
const TIMEOUT_MS = 3000;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // best effort: one missing file must not block the install (and therefore updates)
    await Promise.all(SHELL.map(u => cache.add(new Request(u, { cache: 'reload' })).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.indexOf(PREFIX) === 0 && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin === self.location.origin || CDN_HOSTS.indexOf(url.hostname) >= 0) {
    event.respondWith(networkFirst(event));
  }
});

async function networkFirst(event) {
  const req = event.request;
  const cache = await caches.open(CACHE);
  let timer;
  // Own files: revalidate with the server every time (a cheap 304 when unchanged), so a new release is not hidden
  // behind GitHub Pages' 10-minute browser cache. A navigation Request cannot be copied with new options, hence the URL.
  const own = new URL(req.url).origin === self.location.origin;
  const network = (own ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req)).then(res => {
    if (res && (res.ok || res.type === 'opaque')) {
      const copy = res.clone();
      event.waitUntil(cache.put(req, copy).catch(() => {}));
    }
    return res;
  });
  network.catch(() => {});
  const timeout = new Promise(resolve => { timer = setTimeout(() => resolve('timeout'), TIMEOUT_MS); });
  try {
    const first = await Promise.race([network, timeout]);
    if (first !== 'timeout') return first;
  } catch (e) { /* offline → cache below */ } finally { clearTimeout(timer); }
  const cached = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
  if (cached) return cached;
  if (req.mode === 'navigate') { const shell = await cache.match('./'); if (shell) return shell; }
  try { return await network; } catch (e) { return Response.error(); }
}
