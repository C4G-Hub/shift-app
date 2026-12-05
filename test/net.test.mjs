// Tests for next/js/net.js with a fake fetch. Run: node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const SRC = fs.readFileSync(new URL('../next/js/net.js', import.meta.url), 'utf8');
const A = 'https://primary.example/exec', B = 'https://standby.example/exec';

function load(handler, endpoints = [A]) {
  const calls = [];
  const win = {
    APP_CONFIG: { ENDPOINTS: endpoints },
    crypto: webcrypto,
    console,
    navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Safari', standalone: false },
    matchMedia: () => ({ matches: false }),
    AbortController,
    setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 5)),   // keep retries fast
    clearTimeout,
    fetch: async (url, init) => {
      calls.push({ url, init, body: init.body ? JSON.parse(init.body) : null });
      const r = await handler(url, init, calls.length);
      return { text: async () => (typeof r === 'string' ? r : JSON.stringify(r)) };
    },
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(SRC, win);
  return { win, calls };
}
const ok = (body, data, meta = { build: 't', mode: 'rw' }) => ({ ok: true, data, rid: body.rid, meta });

test('sends {fn,args,rid,v} as text/plain without cookies and resolves data', async () => {
  const { win, calls } = load((url, init) => ok(JSON.parse(init.body), { success: true, n: 1 }));
  const d = await win.Net.call('searchShiftsWeb', ['ก', '1/12/2026', '31/12/2026', { t: 'x' }]);
  assert.deepEqual(JSON.parse(JSON.stringify(d)), { success: true, n: 1 });
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.credentials, 'omit');
  assert.equal(calls[0].init.headers['Content-Type'], 'text/plain;charset=utf-8');
  assert.equal(calls[0].body.fn, 'searchShiftsWeb');
  assert.equal(calls[0].body.v, 1);
  assert.match(calls[0].body.rid, /^[A-Za-z0-9_-]{22}$/);
});

test('an HTML page (Google error or the old app) is retried; all attempts share one rid', async () => {
  const { win, calls } = load((url, init, n) => (n < 2 ? '<html>error</html>' : ok(JSON.parse(init.body), 'fine')));
  assert.equal(await win.Net.call('getChatSummary', [{}]), 'fine');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].body.rid, calls[1].body.rid);
});

test('writes get three attempts, reads two', async () => {
  let r = load(() => '<html>');
  await assert.rejects(r.win.Net.call('sendSwapMessage', [{}, 'x', 'hi']), e => e.code === 'GOOGLE_ERROR');
  assert.equal(r.calls.length, 3);
  r = load(() => '<html>');
  await assert.rejects(r.win.Net.call('poll', [{}, null]), e => e.code === 'GOOGLE_ERROR');
  assert.equal(r.calls.length, 2);
});

test('an answer carrying another request\'s rid is not accepted', async () => {
  const { win, calls } = load((url, init, n) => (n === 1 ? { ok: true, data: 'stale', rid: 'someone-else' } : ok(JSON.parse(init.body), 'mine')));
  assert.equal(await win.Net.call('poll', [{}, null]), 'mine');
  assert.equal(calls.length, 2);
});

test('a server refusal is not retried and keeps its code and message', async () => {
  const { win, calls } = load((url, init) => ({ ok: false, error: { code: 'BAD_REQUEST', message: 'ไม่รู้จักคำสั่ง' }, rid: JSON.parse(init.body).rid }));
  await assert.rejects(win.Net.call('poll', []), e => e.code === 'BAD_REQUEST' && e.message === 'ไม่รู้จักคำสั่ง');
  assert.equal(calls.length, 1);
});

test('after retries fail it moves to the next endpoint whose health check passes', async () => {
  const { win, calls } = load((url, init) => {
    if (url.startsWith(A)) return '<html>down</html>';
    if (url === B + '?health=1') return { ok: true, mode: 'ro' };
    return ok(JSON.parse(init.body), 'from standby', { mode: 'ro' });
  }, [A, B]);
  const metas = [];
  win.Net.onMeta(m => metas.push(m.mode));
  assert.equal(await win.Net.call('getChatSummary', [{}]), 'from standby');
  assert.equal(win.Net.url(), B);
  assert.deepEqual(metas, ['ro']);
  assert.ok(calls.some(c => c.url === B + '?health=1'));
});

test('google.script.run keeps the Apps Script calling style and passes JSON-only args', async () => {
  const { win, calls } = load((url, init) => ok(JSON.parse(init.body), { echo: JSON.parse(init.body).args }));
  const got = await new Promise((res, rej) => win.google.script.run
    .withSuccessHandler(res).withFailureHandler(rej)
    .searchShiftsWeb('ก', undefined, { a: 1, f() {} }));
  assert.deepEqual(JSON.parse(JSON.stringify(got.echo)), ['ก', null, { a: 1 }]);
  assert.equal(calls[0].body.fn, 'searchShiftsWeb');
});

test('answers that arrive after a logout (new epoch) are dropped', async () => {
  let release;
  const gate = new Promise(r => { release = r; });
  const { win } = load(async (url, init) => { await gate; return ok(JSON.parse(init.body), 'late'); });
  let called = false;
  win.google.script.run.withSuccessHandler(() => { called = true; }).getChatSummary({});
  win.Net.newEpoch();
  release();
  await new Promise(r => setTimeout(r, 30));
  assert.equal(called, false);
});

test('deviceLabel names the device and browser', () => {
  const { win } = load(() => ({}));
  assert.equal(win.deviceLabel(), 'iPhone · Safari');
});

// The backend repo sits next to this one on the developer machine (it is not part of this public repo).
const API_GS = new URL('../../backend/Api.gs', import.meta.url);
test('google.script.run offers exactly the functions in API_ (Api.gs)', { skip: !fs.existsSync(API_GS) && 'backend/Api.gs not found' }, () => {
  const src = fs.readFileSync(API_GS, 'utf8');
  const block = src.slice(src.indexOf('var API_ = {'), src.indexOf('};', src.indexOf('var API_ = {')));
  const api = [...block.matchAll(/^\s{2}(\w+):\s*\{/gm)].map(m => m[1]).sort();
  const { win } = load(() => ({}));
  assert.ok(api.length > 20);
  assert.deepEqual([...win.Net.fns].sort(), api);
});
