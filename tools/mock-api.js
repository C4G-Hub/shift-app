/* tools/mock-api.js — PREVIEW ONLY. Made-up shifts so screens can be checked without a real login.
 * In the browser console of http://localhost:8787/next/ :
 *   var s=document.createElement('script');s.src='/tools/mock-api.js';document.head.appendChild(s);
 * Replaces Net.call in that tab only (nothing is sent anywhere) and opens the app as "ทดสอบ ธีม".
 * window.__calls lists the API calls the page made. Never loaded by the app itself. */
(function () {
  var DAY = 864e5, base = new Date(); base.setHours(0, 0, 0, 0);
  var KINDS = [['16:00', '24:00', 'CT เวรบ่าย', 1100], ['08:00', '16:00', 'U/S เวรเช้า', 800],
    ['00:00', '08:00', 'เวรดึก', 1700], ['16:00', '20:00', 'คลินิก OR (เย็น)', 1000]];
  var ME = 'ทดสอบ ธีม', all = [];
  for (var d = -40; d < 80; d += 3) {
    var t = base.getTime() + d * DAY, dt = new Date(t), k = KINDS[((d % 4) + 4) % 4], hm = k[0].split(':');
    all.push({ startMs: t + (+hm[0]) * 36e5 + (+hm[1]) * 6e4, endMs: t + (+hm[0]) * 36e5 + 8 * 36e5,
      date: dt.toLocaleDateString('th-TH'), dateKey: dt.toISOString().slice(0, 10),
      dateLabel: dt.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }),
      start: k[0], end: k[1], note: k[2], fee: k[3], category: 'General', shiftCode: 'X', person: ME,
      isError: d === 7, status: d === 7 ? 'ซ้อนทับเวลา' : 'ปกติ', reason: d === 7 ? ['overlap'] : [] });
  }
  function pd(s) { var p = String(s).split('/'); return new Date(+p[2] > 2500 ? +p[2] - 543 : +p[2], +p[1] - 1, +p[0]).getTime(); }
  window.__calls = [];
  window.Net.call = function (fn, args) {
    window.__calls.push(fn + ' ' + (args[1] || '') + ' ' + (args[2] || ''));
    if (fn === 'searchShiftsWeb') {
      var a = args[1] ? pd(args[1]) : -Infinity, b = args[2] ? pd(args[2]) + DAY : Infinity;
      var rows = all.filter(function (r) { return r.startMs >= a && r.startMs < b; });
      var res = rows.length ? { success: true, data: rows, totalFee: rows.reduce(function (x, y) { return x + y.fee; }, 0), warnings: [],
        isSelf: String(args[0]).trim() === ME, dataAsOf: Date.now() - 5 * 6e4 } : { success: false, message: 'ไม่พบเวรในช่วงเวลาที่เลือกครับ' };
      return new Promise(function (r) { setTimeout(function () { r(res); }, 400); });
    }
    return Promise.resolve({ success: true, data: [], unchanged: true, mine: [], incoming: [] });
  };
  window.AUTH = { v: 2, name: ME, t: 'mock', admin: false };
  try { AUTH = window.AUTH; } catch (e) {}
  showApp();
})();
