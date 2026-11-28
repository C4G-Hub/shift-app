/* tools/mock-api.js — PREVIEW ONLY. Made-up shifts so screens can be checked without a real login.
 * In the browser console of http://localhost:8787/next/ :
 *   var s=document.createElement('script');s.src='/tools/mock-api.js';document.head.appendChild(s);
 * Replaces Net.call in that tab only (nothing is sent anywhere) and opens the app as "ทดสอบ ธีม".
 * window.__calls lists the API calls the page made. Never loaded by the app itself. */
(function () {
  var DAY = 864e5, base = new Date(); base.setHours(0, 0, 0, 0);
  // [start, end, note, fee, category] — names as the real rosters produce them; covers all 6 shift types
  // co = co-workers as the server sends them (none for solo clinics U/S and OR, [] when nobody else is on)
  var KINDS = [['16:00', '24:00', 'Portable1 (บ่าย)', 1100, 'CRT', [{ n: 'มานี', s: 'Portable2 (บ่าย)' }, { n: 'ปิติ', s: 'Portable3 (บ่าย)' }]],
    ['08:00', '12:00', 'คลินิกพิเศษ U/S (เช้า)', 800, 'General'],
    ['00:00', '08:00', 'Portable2 (ดึก)', 1700, 'CRT', []], ['16:00', '20:00', 'คลินิก OR (เย็น)', 1000, 'OR'],
    ['08:00', '16:00', 'Gen ER1 (เช้า)', 1200, 'CRT', [{ n: 'วิชัย', s: 'Gen ER2 (เช้า)' }]],
    ['16:00', '24:00', 'Gen IPD1 (On-call)', 600, 'CRT', [{ n: 'ชูใจ', s: 'Gen IPD2 (On-call)' }]]];
  var ME = 'ทดสอบ ธีม', all = [];
  for (var d = -40, i = 0; d < 80; d += 3, i++) {
    var t = base.getTime() + d * DAY, dt = new Date(t), k = KINDS[i % KINDS.length], hm = k[0].split(':');
    all.push({ startMs: t + (+hm[0]) * 36e5 + (+hm[1]) * 6e4, endMs: t + (+hm[0]) * 36e5 + 8 * 36e5,
      date: dt.toLocaleDateString('th-TH'), dateKey: lk(dt),
      dateLabel: dt.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }),
      start: k[0], end: k[1], note: k[2], fee: k[3], category: k[4], shiftCode: k[2], person: ME, co: k[5],
      isError: d === 7, status: d === 7 ? 'ซ้อนทับเวลา' : 'ปกติ', reason: d === 7 ? ['overlap'] : [] });
  }
  function lk(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  // a second shift on some days, so the calendar shows several dots
  [5, 14, 23, 32].forEach(function (d) {   // days that already have a shift (d ≡ 2 mod 3)
    var t = base.getTime() + d * DAY, dt = new Date(t);
    all.push({ startMs: t + 8 * 36e5, endMs: t + 16 * 36e5, date: dt.toLocaleDateString('th-TH'), dateKey: lk(dt),
      dateLabel: dt.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }),
      start: '08:00', end: '16:00', note: 'Premium (เช้า)', fee: 1000, category: 'Premium', shiftCode: 'P', person: ME, co: [{ n: 'ธนา', s: 'Premium (เช้า)' }], isError: d === 14, status: d === 14 ? 'ซ้อนทับเวลา' : 'ปกติ', reason: [] });
  });
  all.sort(function (a, b) { return a.startMs - b.startMs; });
  function pd(s) { var p = String(s).split('/'); return new Date(+p[2] > 2500 ? +p[2] - 543 : +p[2], +p[1] - 1, +p[0]).getTime(); }
  var now = Date.now();
  window.__reqStore = [
    { id: 'R1', timeMs: now - 25 * 6e4, time: '', requester: 'มานี', partner: ME, giveNote: 'เวรดึก CRT', giveDate: 'วันศุกร์ที่ 4 ธ.ค. 2569',
      takeSummary: 'U/S เวรเช้า (วันอังคารที่ 8 ธ.ค. 2569)', feeGive: 1700, feeTake: 800, status: 'เสนอ' },
    { id: 'R2', timeMs: now - 3 * 36e5, time: '', requester: 'ปิติ', partner: ME, giveNote: 'คลินิก OR (เย็น)', giveDate: 'วันพุธที่ 9 ธ.ค. 2569',
      takeSummary: '(ฝากทางเดียว)', feeGive: 1000, feeTake: 0, status: 'เสนอ' },
    { id: 'R3', timeMs: now - 26 * 36e5, time: '', requester: ME, partner: 'ชูใจ', giveNote: 'CT เวรบ่าย', giveDate: 'วันเสาร์ที่ 12 ธ.ค. 2569',
      takeSummary: 'CT เวรบ่าย (วันอาทิตย์ที่ 13 ธ.ค. 2569)', feeGive: 1100, feeTake: 1100, status: 'เสนอ' },
    { id: 'R4', timeMs: now - 50 * 36e5, time: '', requester: 'วิชัย', partner: ME, giveNote: 'U/S เวรเช้า', giveDate: 'วันจันทร์ที่ 30 พ.ย. 2569',
      takeSummary: '(ฝากทางเดียว)', feeGive: 800, feeTake: 0, status: 'ตกลง', rosterStatus: 'pending' },
    { id: 'R5', timeMs: 0, time: '20 พ.ย. 2569', requester: ME, partner: 'ธนา', giveNote: 'เวรดึก', giveDate: 'วันเสาร์ที่ 21 พ.ย. 2569',
      takeSummary: '(ฝากทางเดียว)', feeGive: 1700, feeTake: 0, status: 'ปฏิเสธ' }];
  window.__mockReqs = function () {
    var copy = JSON.parse(JSON.stringify(window.__reqStore));
    return { success: true, mine: copy.filter(function (x) { return x.requester === ME; }), incoming: copy.filter(function (x) { return x.partner === ME; }) };
  };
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
    if (fn === 'getSwapRequests') return new Promise(function (r) { setTimeout(function () { r(window.__mockReqs()); }, 300); });
    if (fn === 'updateSwapRequest') {
      var all2 = window.__reqStore, hit = all2.filter(function (x) { return x.id === args[0]; })[0];
      if (hit) hit.status = args[1];
      return new Promise(function (r) { setTimeout(function () { r({ success: true }); }, 500); });
    }
    if (fn === 'findSwapCandidates') {
      var t = args[0], sh = function (d, note, st, en, fee) { var dt = new Date(base.getTime() + d * DAY); return { date: dt.toLocaleDateString('th-TH'), dateKey: lk(dt),
        dateLabel: dt.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }), note: note, start: st, end: en, fee: fee, category: 'General', shiftCode: note }; };
      var give = { date: t.date, dateKey: t.dateKey, dateLabel: t.dateLabel || t.date, note: t.note, start: t.start, end: t.end, fee: t.fee, category: t.category, shiftCode: t.shiftCode };
      var c = [
        { name: 'มานี', swapType: 'twoway', swapTypeLabel: 'แลกเวร (ประเภทเดียวกัน)', mutualFix: true, hasShiftThatDay: false, give: give, takes: [sh(9, 'เวรดึก', '00:00', '08:00', 1700)], feeGive: t.fee, feeTake: 1700 },
        { name: 'ปิติ', swapType: 'twoway', swapTypeLabel: 'แลกเวร (ช่วงเวลาเดียวกัน)', mutualFix: false, hasShiftThatDay: true, give: give, takes: [sh(11, 'CT เวรบ่าย', '16:00', '24:00', 1100)], feeGive: t.fee, feeTake: 1100 },
        { name: 'ชูใจ', swapType: 'bundle', swapTypeLabel: 'แลก 1 ต่อ 2 เวร', mutualFix: false, hasShiftThatDay: false, give: give, takes: [sh(15, 'U/S เวรเช้า', '08:00', '16:00', 800), sh(18, 'Premium (เช้า)', '08:00', '12:00', 1000)], feeGive: t.fee, feeTake: 1800 },
        { name: 'วิชัย', swapType: 'oneway', swapTypeLabel: 'ยกเวร (ให้อีกฝ่ายรับแทน)', mutualFix: false, hasShiftThatDay: false, give: give, takes: [], feeGive: t.fee, feeTake: 0 },
        { name: 'ธนา', swapType: 'oneway', swapTypeLabel: 'ยกเวร (ให้อีกฝ่ายรับแทน)', mutualFix: false, hasShiftThatDay: true, give: give, takes: [], feeGive: t.fee, feeTake: 0 }];
      return new Promise(function (r) { setTimeout(function () { r({ success: true, candidates: c }); }, 700); });
    }
    if (fn === 'logSwapRequest') {
      window.__sentReqs = window.__sentReqs || {}; var k = args[0].partner + '|' + args[0].giveShift.dateKey;
      var dup = !!window.__sentReqs[k]; window.__sentReqs[k] = true;
      return new Promise(function (r) { setTimeout(function () { r(dup ? { success: false, duplicate: true, message: 'มีคำขอแลกเวรนี้กับคุณ' + args[0].partner + ' ค้างอยู่แล้ว' } : { success: true, id: 'SWX' }); }, 500); });
    }
    if (fn === 'poll') {
      var pend = window.__reqStore.filter(function (x) { return x.partner === ME && x.status === 'เสนอ'; }).length;
      return Promise.resolve({ success: true, ver: 'v' + pend, summary: { success: true, totalUnread: 2, threads: [], pendingIn: pend } });
    }
    return Promise.resolve({ success: true, data: [], unchanged: true, mine: [], incoming: [] });
  };
  window.AUTH = { v: 2, name: ME, t: 'mock', admin: false };
  try { AUTH = window.AUTH; } catch (e) {}
  showApp();
})();
