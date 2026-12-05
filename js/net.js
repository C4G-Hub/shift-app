/* =====================================================================
 * js/net.js — talks to the Apps Script JSON API (Api.gs) → window.Net, window.google.script.run
 *
 *  Net.call(fn, args) → Promise<data>       data = the server function's own result (unchanged)
 *     rejects with Error{code}: NETWORK | GOOGLE_ERROR | BAD_RESPONSE (transient, retried)
 *                               BAD_REQUEST | INTERNAL | SERVER   (the server answered no)
 *  Net.newEpoch()          call on login/logout: answers to older requests are dropped
 *  Net.onMeta(fn)          fn(meta) after every answer ({build, role, env, mode})
 *  Net.health(url)         → Promise<{ok, ...}> (GET ?health=1)
 *  Net.down + window events "net:down" / "net:up"   reachability of the backend (for an outage banner)
 *  google.script.run       the same API as inside Apps Script (withSuccessHandler / withFailureHandler /
 *                          <function>(...args)), so the page's existing call sites keep working
 *  deviceLabel()           a short human label for this device ("iPhone · Safari (แอป)")
 *
 * Transport: POST with Content-Type text/plain (a "simple" CORS request: no preflight, which Apps Script
 * cannot answer), no cookies. Body {fn, args, rid, v}. Every attempt of one call shares its rid, and the
 * server replays writes by rid, so retrying a write whose answer was lost does not write twice.
 * Pattern adapted from the IPD-Shift app's js/api.js (same account, same transport).
 * ===================================================================== */
(function (global) {
  'use strict';

  var CFG = global.APP_CONFIG || {};
  var MSG = {
    NETWORK: 'เชื่อมต่อระบบไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ต',
    GOOGLE_ERROR: 'ระบบของ Google ขัดข้องชั่วคราว กรุณาลองใหม่',
    BAD_RESPONSE: 'ระบบตอบกลับผิดพลาดชั่วคราว กรุณาลองใหม่',
    NOT_CONFIGURED: 'ยังไม่ได้ตั้งค่าที่อยู่ของระบบ'
  };
  var TRANSIENT = ['NETWORK', 'GOOGLE_ERROR', 'BAD_RESPONSE'];
  // Functions the page may call (must match API_ in Api.gs). Writes get 3 attempts, reads 2.
  var READS = ['verifyPin', 'validateSession', 'listDevices', 'bootstrap', 'poll', 'searchShiftsWeb', 'findSwapCandidates',
    'getSwapRequests', 'getSwapMessages', 'getChatSummary', 'getStaffNames', 'startDirectChat', 'getMyProfile', 'getBoard',
    'refreshIndex', 'indexStatus', 'getNotifications', 'planPairWith', 'adminHealth', 'adminDevices', 'myDashboard',
    'adminDashboard'];
  var WRITES = ['login', 'logout', 'logoutAll', 'revokeDevice', 'logSwapRequest', 'updateSwapRequest', 'sendSwapMessage',
    'markChatRead', 'changePin', 'saveProfile', 'setDayOff', 'postGiveaway', 'claimGiveaway', 'cancelGiveaway',
    'markNotificationsRead', 'adminRefresh', 'adminResetPin', 'adminUnlock', 'adminBroadcast', 'adminDeleteBroadcast',
    'adminAcceptNotifyBaseline'];
  var FNS = READS.concat(WRITES);
  var READ_POLICY = { timeoutMs: 40000, waits: [1500] };
  var WRITE_POLICY = { timeoutMs: 45000, waits: [2000, 5000] };
  var HEALTH_TIMEOUT_MS = 8000;

  function NetError(code, message) { var e = new Error(message || MSG[code] || code); e.code = code; return e; }
  function isTransient(e) { return !!e && TRANSIENT.indexOf(e.code) >= 0; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function newRid() {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', b = new Uint8Array(22), s = '';
    global.crypto.getRandomValues(b);
    for (var i = 0; i < b.length; i++) s += chars[b[i] & 63];
    return s;
  }

  function fetchText(url, init, timeoutMs) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    if (ctrl) init.signal = ctrl.signal;
    var timer;
    var timeout = new Promise(function (_, reject) {
      timer = setTimeout(function () { try { if (ctrl) ctrl.abort(); } catch (e) {} reject(NetError('NETWORK')); }, timeoutMs);
    });
    var req = global.fetch(url, init).then(function (res) { return res.text(); });
    return Promise.race([req, timeout]).then(function (t) { clearTimeout(timer); return t; }, function (e) {
      clearTimeout(timer);
      throw (e && e.code) ? e : NetError('NETWORK');
    });
  }

  var listeners = [];
  var Net = {
    endpoints: (CFG.ENDPOINTS || []).slice(),
    fns: FNS.slice(),   // what google.script.run offers; test/net.test.mjs compares it with API_ in Api.gs
    active: 0,
    epoch: 0,
    lastMeta: null,
    isTransient: isTransient,
    newRid: newRid,
    newEpoch: function () { Net.epoch++; },
    onMeta: function (fn) { if (typeof fn === 'function') listeners.push(fn); },
    url: function () { return Net.endpoints[Net.active] || ''; },

    health: function (url) {
      return fetchText((url || Net.url()) + '?health=1', { method: 'GET', credentials: 'omit', redirect: 'follow' }, HEALTH_TIMEOUT_MS)
        .then(function (t) { var j = JSON.parse(t); if (typeof j.ok !== 'boolean') throw NetError('GOOGLE_ERROR'); return j; });
    },

    /** One attempt → resolves the envelope's data, rejects NetError. */
    send: function (url, fn, args, rid, timeoutMs) {
      if (!url) return Promise.reject(NetError('NOT_CONFIGURED'));
      var body = JSON.stringify({ fn: fn, args: args, rid: rid, v: 1 });
      return fetchText(url, { method: 'POST', credentials: 'omit', redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }, timeoutMs)
        .then(function (text) {
          var env = null;
          try { env = JSON.parse(text); } catch (e) { /* Google error page or the HTML app */ }
          if (!env || typeof env !== 'object' || typeof env.ok !== 'boolean') throw NetError('GOOGLE_ERROR');
          if (env.rid !== rid && env.rid !== '') throw NetError('BAD_RESPONSE');
          if (env.meta) { Net.lastMeta = env.meta; listeners.forEach(function (f) { try { f(env.meta); } catch (e) {} }); }
          if (!env.ok) throw NetError((env.error && env.error.code) || 'SERVER', env.error && env.error.message);
          return env.data;
        });
    },

    /** Retries transient failures, then tries the next healthy endpoint once. */
    call: function (fn, args) {
      var policy = WRITES.indexOf(fn) >= 0 ? WRITE_POLICY : READ_POLICY;
      var rid = newRid();
      function run(attempt) {
        return Net.send(Net.url(), fn, args || [], rid, policy.timeoutMs).catch(function (err) {
          if (!isTransient(err)) throw err;
          if (attempt <= policy.waits.length) return sleep(policy.waits[attempt - 1]).then(function () { return run(attempt + 1); });
          return Net.failover().then(function (moved) {
            if (!moved) throw err;
            return Net.send(Net.url(), fn, args || [], rid, policy.timeoutMs);
          });
        });
      }
      return run(1).then(function (d) { setDown(false); return d; }, function (err) {
        setDown(isTransient(err) || err.code === 'NOT_CONFIGURED');   // a refusal still means the server answered
        throw err;
      });
    },
    /** true while the last call could not reach any endpoint */
    down: false,

    /** Switch to the first other endpoint whose health check passes. → Promise<boolean> */
    failover: function () {
      var others = [];
      for (var i = 0; i < Net.endpoints.length; i++) if (i !== Net.active) others.push(i);
      function next() {
        if (!others.length) return Promise.resolve(false);
        var i = others.shift();
        return Net.health(Net.endpoints[i]).then(function (h) {
          if (h && h.ok) { Net.active = i; return true; }
          return next();
        }, next);
      }
      return next();
    }
  };

  /** Fires window events "net:down" / "net:up" when reachability changes. */
  function setDown(v) {
    if (Net.down === v) return;
    Net.down = v;
    try { global.dispatchEvent(new global.Event(v ? 'net:down' : 'net:up')); } catch (e) {}
  }

  /** google.script.run stand-in: same chaining API, results come from Net.call. */
  function runner(ok, fail) {
    var r = {
      withSuccessHandler: function (f) { return runner(f, fail); },
      withFailureHandler: function (f) { return runner(ok, f); },
      withUserObject: function () { return r; }
    };
    FNS.forEach(function (fn) {
      r[fn] = function () {
        var args = JSON.parse(JSON.stringify(Array.prototype.slice.call(arguments)));   // JSON-only, like Apps Script
        var ep = Net.epoch;
        Net.call(fn, args).then(function (d) {
          if (ep === Net.epoch && ok) ok(d);
        }, function (e) {
          if (ep !== Net.epoch) return;
          if (fail) fail(e); else if (global.console) console.error(fn, e);
        });
      };
    });
    return r;
  }

  function deviceLabel() {
    var u = (global.navigator && navigator.userAgent) || '';
    var os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android'
      : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'อุปกรณ์';
    var br = /Line\//.test(u) ? 'LINE' : /CriOS|Chrome/.test(u) ? 'Chrome' : /FxiOS|Firefox/.test(u) ? 'Firefox' : /Safari/.test(u) ? 'Safari' : '';
    var app = (global.matchMedia && matchMedia('(display-mode: standalone)').matches) || (global.navigator && navigator.standalone);
    return os + (br ? ' · ' + br : '') + (app ? ' (แอป)' : '');
  }

  global.Net = Net;
  global.deviceLabel = deviceLabel;
  if (!(global.google && global.google.script && global.google.script.run)) {
    global.google = global.google || {};
    global.google.script = { run: runner() };
  }
})(window);
