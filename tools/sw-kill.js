/* =====================================================================
 * tools/sw-kill.js — EMERGENCY ONLY: a service worker that removes itself.
 *
 * Use when a bad release is stuck on phones because of the service worker:
 *   copy this file over next/sw.js (or the root sw.js after the cut-over), commit, push.
 * Every open or reopened copy of the app then picks it up (browsers re-check sw.js on each visit), and it:
 *   1. deletes only this app's caches (prefix tc-<folder>, the same rule as the real sw.js; IPD-Shift and the
 *      other apps on c4g-hub.github.io are untouched),
 *   2. unregisters itself,
 *   3. reloads open windows, which then load straight from the network.
 * Afterwards put the real sw.js back (with a new VERSION) when the page is fixed.
 * Details: backend/docs/RUNBOOK.md, section "ถอน service worker".
 * ===================================================================== */
const SCOPE_PATH = new URL('./', self.location).pathname;
const PREFIX = 'tc:' + SCOPE_PATH + ':', OLD_PREFIX = 'tc-' + SCOPE_PATH.replace(/[^a-z0-9]+/gi, '-');
const isMine = n => (n.indexOf(PREFIX) === 0) || (n.indexOf(OLD_PREFIX) === 0 && /^\d/.test(n.slice(OLD_PREFIX.length)));

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(isMine).map(n => caches.delete(n)));
    await self.registration.unregister();
    const wins = await self.clients.matchAll({ type: 'window' });
    wins.forEach(w => { try { w.navigate(w.url); } catch (e) { /* ignore */ } });
  })());
});
