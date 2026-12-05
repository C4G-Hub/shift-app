/* tools/mock-api.js — PREVIEW ONLY. Made-up shifts so screens can be checked without a real login.
 * In the browser console of http://localhost:8787/next/ :
 *   var s=document.createElement('script');s.src='/tools/mock-api.js';document.head.appendChild(s);
 * Replaces Net.call in that tab only (nothing is sent anywhere) and opens the app as "ทดสอบ ธีม".
 * window.__calls lists the API calls the page made. Never loaded by the app itself.
 * Admin screens: open the page with ?admin=1, or run window.__mockAdmin(true). */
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
  for (var d = -190, i = 0; d < 80; d += 3, i++) {
    if (d < -40 && (d * 7 + 3) % 11 === 0) continue;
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
  // a Premium package on day +9: night off before Premium (500) + Premium morning + afternoon (1,000 each)
  var PK = 9;
  [['00:00', '08:00', 'Portable1 (ดึก)', 500, 'CRT', 'P1 N', []], ['08:00', '12:00', 'Premium (เช้า)', 1000, 'Premium', 'Premium (เช้า)', [{ n: 'สมจิตร', s: 'Premium (เช้า)' }]],
   ['12:00', '16:00', 'Premium (บ่าย)', 1000, 'Premium', 'Premium (บ่าย)', [{ n: 'สมจิตร', s: 'Premium (บ่าย)' }]]].forEach(function (k) {
    var t = base.getTime() + PK * DAY, dt = new Date(t), h0 = +k[0].split(':')[0], h1 = +k[1].split(':')[0];
    all.push({ startMs: t + h0 * 36e5, endMs: t + h1 * 36e5, date: dt.toLocaleDateString('th-TH'), dateKey: lk(dt),
      dateLabel: dt.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }),
      start: k[0], end: k[1], note: k[2], fee: k[3], category: k[4], shiftCode: k[5], person: ME, co: k[6], isError: false, status: 'ปกติ', reason: [] });
  });
  all.sort(function (a, b) { return a.startMs - b.startMs; });
  function pd(s) { var p = String(s).split('/'); return new Date(+p[2] > 2500 ? +p[2] - 543 : +p[2], +p[1] - 1, +p[0]).getTime(); }
  var now = Date.now();
  window.__reqStore = [
    { id: 'R1', timeMs: now - 25 * 6e4, time: '', requester: 'มานี', partner: ME, giveNote: 'เวรดึก CRT', giveDate: 'วันศุกร์ที่ 4 ธ.ค. 2569',
      takeSummary: 'U/S เวรเช้า (วันอังคารที่ 8 ธ.ค. 2569)', feeGive: 1700, feeTake: 800, status: 'เสนอ', expiresMs: now + 47 * 36e5 },
    { id: 'R2', timeMs: now - 3 * 36e5, time: '', requester: 'ปิติ', partner: ME, giveNote: 'คลินิก OR (เย็น)', giveDate: 'วันพุธที่ 9 ธ.ค. 2569',
      takeSummary: '(ฝากทางเดียว)', feeGive: 1000, feeTake: 0, status: 'เสนอ', expiresMs: now + 69 * 36e5 },
    { id: 'R3', timeMs: now - 26 * 36e5, time: '', requester: ME, partner: 'ชูใจ', giveNote: 'CT เวรบ่าย', giveDate: 'วันเสาร์ที่ 12 ธ.ค. 2569',
      takeSummary: 'CT เวรบ่าย (วันอาทิตย์ที่ 13 ธ.ค. 2569)', feeGive: 1100, feeTake: 1100, status: 'เสนอ' },
    { id: 'R4', timeMs: now - 50 * 36e5, time: '', requester: 'วิชัย', partner: ME, giveNote: 'U/S เวรเช้า', giveDate: 'วันจันทร์ที่ 30 พ.ย. 2569',
      takeSummary: '(ฝากทางเดียว)', feeGive: 800, feeTake: 0, status: 'ตกลง', rosterStatus: 'pending' },
    { id: 'R5', timeMs: 0, time: '20 พ.ย. 2569', requester: ME, partner: 'ธนา', giveNote: 'เวรดึก', giveDate: 'วันเสาร์ที่ 21 พ.ย. 2569',
      takeSummary: '(ฝากทางเดียว)', feeGive: 1700, feeTake: 0, status: 'ปฏิเสธ', reason: 'วันนั้นต้องไปต่างจังหวัด ขอโทษด้วยครับ' },
    { id: 'R6', timeMs: now - 30 * 36e5, time: '', requester: ME, partner: 'มานี', giveNote: 'CT เวรบ่าย', giveDate: 'วันเสาร์ที่ 12 ธ.ค. 2569',
      takeSummary: '(ฝากทางเดียว)', feeGive: 1100, feeTake: 0, status: 'ยกเลิกอัตโนมัติ' }];
  window.__mockReqs = function () {
    var copy = JSON.parse(JSON.stringify(window.__reqStore));
    return { success: true, mine: copy.filter(function (x) { return x.requester === ME; }), incoming: copy.filter(function (x) { return x.partner === ME; }) };
  };
  // unavailable days (own) and the give-away board — window.__mockNewPost() simulates someone else posting
  window.__off = {}; window.__off[lk(new Date(base.getTime() + 3 * DAY))] = 'ติดธุระ';
  function bshift(d, note, st, en, fee, cat) { var dt = new Date(base.getTime() + d * DAY), h = +st.split(':')[0];
    return { dateKey: lk(dt), date: dt.toLocaleDateString('th-TH'), category: cat, shiftCode: note, note: note, start: st, end: en,
      startMs: dt.getTime() + h * 36e5, endMs: dt.getTime() + h * 36e5 + 8 * 36e5, fee: fee }; }
  var bv = 1;
  window.__board = [
    { id: 'GV1', author: 'มานี', timeMs: now - 40 * 6e4, note: 'ติดธุระด่วน ขอบคุณมากค่ะ', shift: bshift(5, 'Gen ER2 (เช้า)', '08:00', '16:00', 1200, 'CRT'), status: 'open' },
    { id: 'GV2', author: 'ปิติ', timeMs: now - 5 * 36e5, note: '', shift: bshift(6, 'คลินิกพิเศษ EX-OPD3 (เช้า)', '07:30', '12:00', 900, 'General'), status: 'open' },
    { id: 'GV3', author: 'วิชัย', timeMs: now - 26 * 36e5, note: 'ไปต่างจังหวัด', shift: bshift(3, 'Portable3 (บ่าย)', '16:00', '24:00', 1100, 'CRT'), status: 'open' },
    (function () { var p = [bshift(13, 'Portable3 (ดึก)', '00:00', '08:00', 500, 'CRT'), bshift(13, 'Premium (เช้า)', '08:00', '12:00', 1000, 'Premium'), bshift(13, 'Premium (บ่าย)', '12:00', '16:00', 1000, 'Premium')];
      p[1].startMs = p[0].endMs; p[1].endMs = p[1].startMs + 4 * 36e5; p[2].startMs = p[1].endMs; p[2].endMs = p[2].startMs + 4 * 36e5;
      var s0 = Object.assign({}, p[0], { category: 'Premium', note: 'แพ็ค Premium (ดึก + เช้า + บ่าย)', end: '16:00', endMs: p[2].endMs, fee: 2500, parts: p });
      return { id: 'GV5', author: 'ธนา', timeMs: now - 15 * 6e4, note: 'ขอแลกเป็นยกให้เลย', shift: s0, status: 'open' }; })(),
    { id: 'GV4', author: ME, timeMs: now - 2 * 36e5, note: '', shift: bshift(10, 'Gen IPD1 (On-call)', '16:00', '24:00', 600, 'CRT'), status: 'claimed', claimedBy: 'ชูใจ' }];
  function brief(p) { return { id: p.id, author: p.author, timeMs: p.timeMs, note: p.note, shift: p.shift }; }
  function boardOpen() { return window.__board.filter(function (p) { return p.status === 'open' && p.shift.startMs > Date.now(); }).map(brief); }
  function clashOf(p) { return all.some(function (r) { return r.dateKey === p.shift.dateKey; }); }
  window.__mockNewPost = function () {
    window.__board.push({ id: 'GV' + Date.now(), author: 'ธนา', timeMs: Date.now(), note: 'ลูกไม่สบาย', shift: bshift(8, 'CT ER1 (ดึก)', '00:00', '08:00', 1700, 'CRT'), status: 'open' });
    bv++; scheduleNotif(0);
  };
  function later(v, ms) { return new Promise(function (r) { setTimeout(function () { r(v); }, ms || 400); }); }
  window.__calls = [];
  /* ---- เฟส 5 + ผู้ดูแลระบบ: กระดิ่ง · หน้าผู้ดูแล · แผนอยู่เวรกับ… · แดชบอร์ด (ชื่อสมมติทั้งหมด) ---- */
  var ADMIN = /[?&]admin=1/.test(location.search);
  window.__mockAdmin = function (on) { ADMIN = !!on; AUTH.admin = ADMIN; applyAdmin(); };
  var STAFF = ['กมล', 'ขวัญ', 'จิรา', 'ชูใจ', 'ฐิติ', 'ธนา', 'ปิติ', 'มานี', 'วิชัย', 'ศิริ', 'สมจิตร', 'สมหญิง'];
  function dk(off) { return lk(new Date(base.getTime() + off * DAY)); }
  var NF_SEEN = now - 25 * 36e5, ANNS = [{ id: 'A1', time: now - 20 * 6e4, text: 'คืนวันจันทร์นี้ 22:00–22:30 ระบบปิดปรับปรุงชั่วคราว ระหว่างนั้นเปิดแอปไม่ได้ ขออภัยในความไม่สะดวกครับ' }];
  function nfItems() {
    var x = ANNS.map(function (a) { return { id: a.id, kind: 'announce', time: a.time, icon: '📣', title: 'ประกาศจากผู้ดูแลระบบ', sub: a.text, go: null }; }).concat([
      { id: 'R1', kind: 'roster', time: now - 42 * 6e4, icon: '📅', title: 'ตารางเวรของคุณเปลี่ยน 2 รายการ', sub: '➕ ' + thd(8) + ': ได้เวร Portable1 (บ่าย) 16:00–24:00\n🔁 ' + thd(12) + ': Gen ER1 (เช้า) 08:00–16:00 → CT ER1 (บ่าย) 16:00–24:00', go: { tab: 'cal', dateKey: dk(8) } },
      { id: 'q1', kind: 'req_in', time: now - 25 * 6e4, icon: '📨', title: 'คุณมานี ขอแลกเวรกับคุณ', sub: 'เวรดึก CRT วันศุกร์ที่ 4 ธ.ค. 2569', go: { tab: 'req' } },
      { id: 'a1', kind: 'req_ok', time: now - 26 * 36e5, icon: '✅', title: 'คุณปิติ ตกลงแลกเวรแล้ว', sub: 'CT เวรบ่าย วันเสาร์ที่ 12 ธ.ค. 2569 · อย่าลืมแก้ตารางเวรจริง', go: { tab: 'req' } },
      { id: 'a2', kind: 'req_no', time: now - 28 * 36e5, icon: '❌', title: 'คุณธนา ปฏิเสธคำขอแลกเวร', sub: 'เหตุผล: วันนั้นต้องไปต่างจังหวัด ขอโทษด้วยครับ', go: { tab: 'req' } },
      { id: 'b1', kind: 'board', time: now - 50 * 36e5, icon: '📢', title: 'คุณวิชัย ยกเวรให้ทุกคน', sub: 'Gen ER2 (เช้า) ' + thd(5), go: { tab: 'req' } },
      { id: 'a3', kind: 'req_exp', time: now - 74 * 36e5, icon: '⌛', title: 'คำขอแลกเวรกับคุณชูใจ หมดอายุ', sub: 'U/S เวรเช้า วันอังคารที่ 8 ธ.ค. 2569', go: { tab: 'req' } },
      { id: 'P1', kind: 'published', time: now - 6 * 864e5, icon: '🗓️', title: 'ตารางเวรเดือน ม.ค. 2570 ออกแล้ว · คุณมี 14 เวร', sub: 'แตะเพื่อดูในตารางเวร', go: { tab: 'cal', dateKey: dk(27) } }]);
    x.sort(function (a, b) { return b.time - a.time; });
    return x;
  }
  function thd(off) { var d = new Date(base.getTime() + off * DAY); return ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'][d.getDay()] + ' ' + d.getDate() + ' ' + THAI_MON[d.getMonth()]; }
  function nfCount() {
    var u = 0, r = 0, ann = null;
    nfItems().forEach(function (i) { if (i.time <= NF_SEEN || i.kind === 'board') return; u++; if (i.kind === 'roster' || i.kind === 'published') r++; if (i.kind === 'announce' && !ann) ann = { id: i.id, text: i.sub.slice(0, 80) }; });
    var o = { unread: u, roster: r }; if (ann) o.ann = ann; return o;
  }
  function pairPlan(X, days) {
    var mineAt = function (off) { return all.filter(function (r) { return r.dateKey === dk(off); })[0]; };
    var sh = function (off, note, st, en, fee, cat, co) { var dt = new Date(base.getTime() + off * DAY), a = dt.getTime() + (+st.split(':')[0]) * 36e5, b = dt.getTime() + (+en.split(':')[0]) * 36e5; if (b <= a) b += DAY;
      return { date: dt.toLocaleDateString('th-TH'), dateKey: lk(dt), dateLabel: dt.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }), note: note, start: st, end: en, fee: fee, category: cat || 'CRT', shiftCode: note, startMs: a, endMs: b, co: co }; };
    var g1 = mineAt(5) || all[all.length - 1], g2 = mineAt(17) || g1, g3 = mineAt(11) || g1;
    function cd(name, give, take, label, extra) { return Object.assign({ name: name, swapType: 'twoway', swapTypeLabel: label, give: give, gives: [give], takes: [take], feeGive: give.fee, feeTake: take.fee, mutualFix: false, hasShiftThatDay: false }, extra || {}); }
    var plans = [
      { xShift: sh(6, 'Portable1 (บ่าย)', '16:00', '24:00', 1100), group: 'Portable', already: false, options: [
        cd('ปิติ', g1, sh(6, 'Portable2 (บ่าย)', '16:00', '24:00', 1100, 'CRT', [{ n: X, s: 'Portable1 (บ่าย)' }, { n: 'วิชัย', s: 'Portable3 (บ่าย)' }]), 'แลกเวร (ช่วงเวลาเดียวกัน)', { fixesMine: true }),
        cd('ศิริ', g3, sh(6, 'Portable3 (บ่าย)', '16:00', '24:00', 1100, 'CRT', [{ n: X, s: 'Portable1 (บ่าย)' }, { n: 'ปิติ', s: 'Portable2 (บ่าย)' }]), 'แลกเวร (ประเภทเดียวกัน)', { pendingAsks: 1 })] },
      { xShift: sh(10, 'Gen ER1 (ดึก)', '00:00', '08:00', 1700), group: 'GEN ER', already: true, mine: sh(10, 'Portable4 (ดึก)', '00:00', '08:00', 1700), options: [] },
      { xShift: sh(15, 'Premium (เช้า)', '08:00', '12:00', 1000, 'Premium'), group: 'Premium', already: false, options: [] },
      { xShift: sh(19, 'CT ER1 (เช้า)', '08:00', '16:00', 1200), group: 'CT ER', already: false, options: [
        cd('จิรา', g2, sh(19, 'CT ER2 (เช้า)', '08:00', '16:00', 1200, 'CRT', [{ n: X, s: 'CT ER1 (เช้า)' }]), 'แลกเวร (ค่าเวรใกล้กัน)', { hasShiftThatDay: true, sameDayShifts: ['Portable1 (ดึก)'] })] }];
    var n = days === 14 ? 2 : plans.length;
    plans = plans.slice(0, n);
    return { success: true, target: X, days: days, total: n, shown: n, reachable: plans.filter(function (p) { return p.already || p.options.length; }).length, plans: plans, asOf: Date.now() - 4 * 6e4 };
  }
  // แดชบอร์ดผู้ดูแล: ตัวเลขสมมติ (การเข้าใช้ · คำขอแลกเวร · เวรต่อคน · ต้องดูแล)
  function admDash(ym) {
    var m0 = lk(new Date()).slice(0, 7); ym = /^d{4}-d{2}$/.test(ym || '') ? ym : m0;
    var sd = +ym.slice(5, 7), nx = lk(new Date(base.getFullYear(), base.getMonth() + 1, 1)).slice(0, 7);
    var PPL = STAFF.concat(['สมชาย', ME, 'นภา', 'อรุณ', 'พิมพ์', 'เกศ']), NEVER = ['ขวัญ', 'ฐิติ', 'อรุณ', 'เกศ', 'นภา', 'พิมพ์', 'สมจิตร'];
    var per = PPL.map(function (n, i) { var c = 7 + ((i * 7 + sd * 3) % 10); return { n: n, count: c, fee: c * 1050 + ((i * 37) % 9) * 100, nights: (i * 3 + sd) % 5, weekend: (i + sd) % 6, pin: true }; });
    per.push({ n: 'นศ.ฝึกงาน', count: 6, fee: 4800, nights: 0, weekend: 2, pin: false });
    per.sort(function (a, b) { return (b.count - a.count) || a.n.localeCompare(b.n, 'th'); });
    function avg(f) { return Math.round(per.reduce(function (t, p) { return t + p[f]; }, 0) / per.length * 10) / 10; }
    var used = PPL.filter(function (n) { return NEVER.indexOf(n) < 0; });
    var uper = used.map(function (n, i) { return { n: n, visits: Math.max(1, 34 - i * 3), days: Math.max(1, 13 - i), last: now - (i * 5 + 1) * 36e5 }; });
    var DAYS = [9, 11, 14, 10, 8, 13, 15, 14, 12, 16, 15, 11, 13, 12], days = DAYS.map(function (v, i) { return { d: lk(new Date(base.getTime() - (13 - i) * DAY)), n: v }; });
    return { success: true, ym: ym, at: Date.now(), build: '2026-12-05.p13',
      status: { indexMode: 'on', monthAgeMin: 7, partial: false, tickAt: now - 7 * 6e4, notifyOn: true, halted: [nx] },
      usage: { people: per.length, active7: 13, online: [{ n: ME, at: Date.now() - 5e3 }, { n: 'มานี', at: Date.now() - 40e3 }, { n: 'ปิติ', at: Date.now() - 100e3 }],
        recent: [{ n: 'วิชัย', at: Date.now() - 9 * 6e4 }, { n: 'ชูใจ', at: Date.now() - 22 * 6e4 }], days: days, since: now - 12 * DAY, per: uper, never: NEVER },
      swaps: { total: 42, prev: 35, by: { 'ตกลง': 27, 'ปฏิเสธ': 6, 'หมดอายุ': 5, 'เสนอ': 3, 'ยกเลิกอัตโนมัติ': 1 }, avgReplyH: 9.2, board: { posted: 6, taken: 4 } },
      shifts: { per: per, avg: { count: avg('count'), fee: Math.round(avg('fee')), nights: avg('nights'), weekend: avg('weekend') }, asOf: now - 7 * 6e4, warnings: [] },
      problems: { total: 3, list: [{ n: 'มานี', dateKey: ym + '-14', note: 'Portable1 (ดึก)', start: '00:00', flags: ['n2d'], text: '⚠️ ดึกต่อเช้า' },
        { n: 'ปิติ', dateKey: ym + '-19', note: 'CT ER1 (บ่าย)', start: '16:00', flags: ['overlap'], text: '⚠️ ซ้อนทับเวลา' },
        { n: 'ชูใจ', dateKey: ym + '-22', note: 'Gen ER1 (ดึก)', start: '00:00', flags: ['n2d'], text: '⚠️ ดึกต่อเช้า' }] },
      unknownNames: [{ n: 'นศ.ฝึกงาน', count: 6 }], locked: ['มานี'] };
  }
  function adminOnly() { return ADMIN ? null : { success: false, message: 'เฉพาะผู้ดูแลระบบ' }; }
  window.Net.call = function (fn, args) {
    window.__calls.push(fn + ' ' + (args[1] || '') + ' ' + (args[2] || ''));
    if (fn === 'searchShiftsWeb') {
      var a = args[1] ? pd(args[1]) : -Infinity, b = args[2] ? pd(args[2]) + DAY : Infinity;
      var rows = all.filter(function (r) { return r.startMs >= a && r.startMs < b; });
      var res = rows.length ? { success: true, data: rows, totalFee: rows.reduce(function (x, y) { return x + y.fee; }, 0), warnings: [],
        isSelf: String(args[0]).trim() === ME, dataAsOf: Date.now() - 5 * 6e4 } : { success: false, message: 'ไม่พบเวรในช่วงเวลาที่เลือกครับ' };
      if (String(args[0]).trim() === ME) { var off = {}; Object.keys(window.__off).forEach(function (k) { var t = new Date(k + 'T00:00:00').getTime(); if (t >= a && t < b) off[k] = window.__off[k]; }); if (Object.keys(off).length) res.daysOff = off; }
      if (String(args[0]).trim() !== ME && !ADMIN && res.success) { res.data = res.data.map(function (x) { var y = Object.assign({}, x); delete y.fee; return y; }); res.totalFee = null; res.feeHidden = true; }
      return new Promise(function (r) { setTimeout(function () { r(res); }, 400); });
    }
    if (fn === 'getSwapRequests') return new Promise(function (r) { setTimeout(function () { r(window.__mockReqs()); }, 300); });
    if (fn === 'updateSwapRequest') {
      var all2 = window.__reqStore, hit = all2.filter(function (x) { return x.id === args[0]; })[0];
      if (hit && hit.id === 'R1' && args[1] === 'ตกลง')   // preview: the roster changed since มานี asked
        return new Promise(function (r) { setTimeout(function () { r({ success: false, stale: true, message: 'ตารางล่าสุดเปลี่ยนไปแล้ว ถ้าแลกตอนนี้คุณ' + ME + ' จะติดปัญหา "เวลาทับซ้อน" ที่ คลินิกพิเศษ U/S (เช้า) วันที่ 8 ธ.ค. 2569' }); }, 500); });
      if (hit) { hit.status = args[1]; if (args[1] === 'ปฏิเสธ' && args[3]) hit.reason = String(args[3]).slice(0, 200); }
      return new Promise(function (r) { setTimeout(function () { r({ success: true }); }, 500); });
    }
    if (fn === 'findSwapCandidates') {
      var t = args[0], sh = function (d, note, st, en, fee) { var dt = new Date(base.getTime() + d * DAY); return { date: dt.toLocaleDateString('th-TH'), dateKey: lk(dt),
        dateLabel: dt.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }), note: note, start: st, end: en, fee: fee, category: 'General', shiftCode: note }; };
      var give = { date: t.date, dateKey: t.dateKey, dateLabel: t.dateLabel || t.date, note: t.note, start: t.start, end: t.end, fee: t.fee, category: t.category, shiftCode: t.shiftCode };
      var pkDay = lk(new Date(base.getTime() + PK * DAY));
      if (t.dateKey === pkDay && (t.category === 'Premium' || t.start === '00:00')) {   // Premium package: whole-package options only
        var pk = all.filter(function (r) { return r.dateKey === pkDay; }).map(function (r) { return { date: r.date, dateKey: r.dateKey, dateLabel: r.dateLabel, note: r.note, start: r.start, end: r.end, fee: r.fee, category: r.category, shiftCode: r.shiftCode }; });
        var prem = pk.filter(function (r) { return r.category === 'Premium'; }), on = sh(12, 'Gen IPD1 (On-call)', '16:00', '24:00', 2400); on.category = 'CRT';
        var other = [sh(16, 'Portable2 (ดึก)', '00:00', '08:00', 500), sh(16, 'Premium (เช้า)', '08:00', '12:00', 1000), sh(16, 'Premium (บ่าย)', '12:00', '16:00', 1000)];
        var pc = [
          { name: 'มานี', swapType: 'pack', swapTypeLabel: 'แลกแพ็ค Premium ↔ แพ็ค Premium', give: pk[0], gives: pk, takes: other, feeGive: 2500, feeTake: 2500 },
          { name: 'ปิติ', swapType: 'pack', swapTypeLabel: 'แลกแพ็ค Premium ↔ On-call', give: pk[0], gives: pk, takes: [on], feeGive: 2500, feeTake: 2400 },
          { name: 'วิชัย', swapType: 'oneway', swapTypeLabel: 'ยกทั้งแพ็ค Premium (ให้อีกฝ่ายรับแทน)', give: pk[0], gives: pk, takes: [], feeGive: 2500, feeTake: 0 },
          { name: 'วิชัย', swapType: 'oneway', variant: 'premiumOnly', swapTypeLabel: 'ยกเฉพาะ Premium เช้า+บ่าย (คุณยังอยู่เวรดึก)', give: prem[0], gives: prem, takes: [], feeGive: 2000, feeTake: 0 },
          { name: 'ชูใจ', swapType: 'twoway', variant: 'nightOnly', swapTypeLabel: 'แลกเฉพาะดึก off (ประเภทเดียวกัน)', give: pk[0], gives: [pk[0]], takes: [sh(20, 'Portable3 (ดึก)', '00:00', '08:00', 500)], feeGive: 500, feeTake: 500 },
          { name: 'ธนา', swapType: 'oneway', variant: 'nightOnly', swapTypeLabel: 'ยกเฉพาะดึก off (คุณยังอยู่ Premium)', give: pk[0], gives: [pk[0]], takes: [], feeGive: 500, feeTake: 0 }];
        return new Promise(function (r) { setTimeout(function () { r({ success: true, candidates: pc, pack: { shifts: pk, fee: 2500, premiumFee: 2000, hasNight: true } }); }, 700); });
      }
      var c = [
        { name: 'มานี', swapType: 'twoway', swapTypeLabel: 'แลกเวร (ประเภทเดียวกัน)', mutualFix: true, fixesMine: true, hasShiftThatDay: false, sameDayShifts: [], give: give,
          partnerFixes: [{ flag: 'night_morning', flagText: 'ห้ามดึกต่อเช้า', date: give.date, notes: ['Portable2 (ดึก)', 'Portable1 (เช้า)'] }],
          takes: [Object.assign(sh(9, 'Portable2 (ดึก)', '00:00', '08:00', 1700), { co: [{ n: 'วิชัย', s: 'Portable1 (ดึก)' }, { n: 'ธนา', s: 'Portable3 (ดึก)' }] })], feeGive: t.fee, feeTake: 1700 },
        { name: 'มานี', swapType: 'twoway', swapTypeLabel: 'แลกเวร (ประเภทเดียวกัน)', mutualFix: false, hasShiftThatDay: false, give: give,
          takes: [sh(13, 'Portable3 (ดึก)', '00:00', '08:00', 1700)], feeGive: t.fee, feeTake: 1700 },
        { name: 'มานี', swapType: 'oneway', swapTypeLabel: 'ยกเวร (ให้อีกฝ่ายรับแทน)', mutualFix: false, hasShiftThatDay: false, give: give, takes: [], feeGive: t.fee, feeTake: 0 },
        { name: 'ปิติ', swapType: 'twoway', swapTypeLabel: 'แลกเวร (ช่วงเวลาเดียวกัน)', mutualFix: true, fixesMine: false, hasShiftThatDay: true, pendingAsks: 2,
          sameDayShifts: ['ในเวลาปกติ (08:00 - 16:00)'], give: give,
          partnerFixes: [{ flag: 'overlap', flagText: 'เวลาทับซ้อน', date: give.date, notes: ['CT ER1 (บ่าย)', 'คลินิก OR (เย็น)'] }],
          takes: [Object.assign(sh(11, 'CT ER1 (บ่าย)', '16:00', '24:00', 1100), { co: [] })], feeGive: t.fee, feeTake: 1100 },
        { name: 'ชูใจ', swapType: 'bundle', swapTypeLabel: 'แลก 1 ต่อ 2 เวร', mutualFix: false, hasShiftThatDay: false, give: give, takes: [sh(15, 'คลินิกพิเศษ U/S (เช้า)', '08:00', '16:00', 800), Object.assign(sh(18, 'Premium (เช้า)', '08:00', '12:00', 1000), { co: [{ n: 'มานี', s: 'Premium (เช้า)' }] })], feeGive: t.fee, feeTake: 1800 },
        { name: 'วิชัย', swapType: 'oneway', swapTypeLabel: 'ยกเวร (ให้อีกฝ่ายรับแทน)', mutualFix: false, hasShiftThatDay: false, give: give, takes: [], feeGive: t.fee, feeTake: 0 },
        { name: 'ธนา', swapType: 'oneway', swapTypeLabel: 'ยกเวร (ให้อีกฝ่ายรับแทน)', mutualFix: false, hasShiftThatDay: true, sameDayShifts: ['Portable1 (เช้า)'], give: give, takes: [], feeGive: t.fee, feeTake: 0 },
        // ค่าเวรต่าง 400–800฿: ซ่อนไว้จนกว่าจะกดปุ่ม (feeWide)
        { name: 'ธนา', swapType: 'twoway', swapTypeLabel: 'แลกเวร (ช่วงเวลาเดียวกัน)', feeWide: true, feeDelta: -600, mutualFix: false, hasShiftThatDay: true, sameDayShifts: ['Portable1 (เช้า)'], give: give,
          takes: [sh(14, 'Gen ER1 (บ่าย)', '16:00', '20:00', Math.max(0, (t.fee || 0) - 600))], feeGive: t.fee, feeTake: Math.max(0, (t.fee || 0) - 600) },
        { name: 'สมหญิง', swapType: 'twoway', swapTypeLabel: 'แลกเวร (ประเภทเดียวกัน)', feeWide: true, feeDelta: 700, mutualFix: false, hasShiftThatDay: false, give: give,
          takes: [sh(19, 'GEN IPD (On-call)', '16:00', '24:00', (t.fee || 0) + 700)], feeGive: t.fee, feeTake: (t.fee || 0) + 700 }];
      return new Promise(function (r) { setTimeout(function () { r({ success: true, candidates: c, targetFlagged: !!t.isError }); }, 700); });
    }
    if (fn === 'logSwapRequest') {
      window.__sentReqs = window.__sentReqs || {}; var k = args[0].partner + '|' + args[0].giveShift.dateKey;
      var dup = !!window.__sentReqs[k]; window.__sentReqs[k] = true;
      return new Promise(function (r) { setTimeout(function () { r(dup ? { success: false, duplicate: true, message: 'มีคำขอแลกเวรนี้กับคุณ' + args[0].partner + ' ค้างอยู่แล้ว' } : { success: true, id: 'SWX' }); }, 500); });
    }
    if (fn === 'poll') {
      var pend = window.__reqStore.filter(function (x) { return x.partner === ME && x.status === 'เสนอ'; }).length;
      var pr = { success: true, ver: 'v' + pend, summary: { success: true, totalUnread: 2, threads: [], pendingIn: pend }, bv: 'b' + bv };
      if (String(args[2]) !== pr.bv) pr.board = { v: pr.bv, open: boardOpen() };
      pr.notif = nfCount();
      return Promise.resolve(pr);
    }
    if (fn === 'getSwapMessages') {
      window.__msgs = window.__msgs || [
        { mine: false, sender: 'มานี', text: 'สวัสดีค่ะ เวรดึกวันศุกร์ยังแลกได้ไหมคะ', time: '19:02', avatar: '' },
        { mine: true, text: 'ได้ครับ ผมรับ U/S เช้าวันอังคารแทนได้', time: '19:05' },
        { mine: false, sender: 'มานี', text: 'ขอบคุณมากค่ะ เดี๋ยวกดตกลงในแอปนะคะ 🙏', time: '19:06', avatar: '' }];
      if (args[2] === window.__msgs.length) return later({ success: true, unchanged: true, count: window.__msgs.length }, 200);
      return later({ success: true, messages: window.__msgs.slice(), count: window.__msgs.length }, 300);
    }
    if (fn === 'sendSwapMessage') { window.__msgs.push({ mine: true, text: args[2], time: 'เมื่อสักครู่' }); return later({ success: true }, 300); }
    if (fn === 'setDayOff') { if (args[2]) window.__off[args[1]] = args[2]; else delete window.__off[args[1]]; return later({ success: true }, 500); }
    if (fn === 'getBoard') {
      var open = boardOpen().filter(function (p) { return p.author !== ME; }).map(function (p) { p.clash = clashOf(p); p.dayOff = window.__off[p.shift.dateKey] || ''; return p; });
      var mine = window.__board.filter(function (p) { return p.author === ME && (p.status === 'open' || p.status === 'claimed'); })
        .map(function (p) { var b = brief(p); b.status = p.status; b.claimedBy = p.claimedBy || ''; return b; });
      return later({ success: true, open: open, mine: mine, v: 'b' + bv }, 350);
    }
    if (fn === 'postGiveaway') {
      var sh0 = args[1], src = all.filter(function (r) { return r.dateKey === sh0.dateKey && r.shiftCode === sh0.shiftCode; })[0];
      var pday = all.filter(function (r) { return r.dateKey === sh0.dateKey && (r.category === 'Premium' || r.start === '00:00'); });
      if (pday.some(function (r) { return r.category === 'Premium'; }) && pday.indexOf(src) > -1) {   // package post (whole or Premium only)
        var parts = args[3] === 'premium' ? pday.filter(function (r) { return r.category === 'Premium'; }) : args[3] === 'night' ? pday.filter(function (r) { return r.category !== 'Premium'; }) : pday;
        var sl = function (r) { return { dateKey: r.dateKey, date: r.date, category: r.category, shiftCode: r.shiftCode, note: r.note, start: r.start, end: r.end, startMs: r.startMs, endMs: r.endMs, fee: r.fee }; };
        var ps = sl(parts[0]);
        if (parts.length > 1) { ps.category = 'Premium'; ps.note = parts.length === 3 ? 'แพ็ค Premium (ดึก + เช้า + บ่าย)' : 'Premium เช้า + บ่าย';
        ps.end = parts[parts.length - 1].end; ps.endMs = parts[parts.length - 1].endMs; ps.fee = parts.reduce(function (t, r) { return t + r.fee; }, 0); ps.parts = parts.map(sl); }
        window.__board.push({ id: 'GV' + Date.now(), author: ME, timeMs: Date.now(), note: String(args[2] || '').slice(0, 120), status: 'open', shift: ps });
        bv++; return later({ success: true, id: window.__board[window.__board.length - 1].id }, 500);
      }
      if (window.__board.some(function (p) { return p.author === ME && p.status === 'open' && p.shift.dateKey === sh0.dateKey && p.shift.shiftCode === sh0.shiftCode; }))
        return later({ success: false, duplicate: true, message: 'ประกาศเวรนี้ไว้แล้ว' });
      window.__board.push({ id: 'GV' + Date.now(), author: ME, timeMs: Date.now(), note: String(args[2] || '').slice(0, 120), status: 'open',
        shift: { dateKey: src.dateKey, date: src.date, category: src.category, shiftCode: src.shiftCode, note: src.note, start: src.start, end: src.end, startMs: src.startMs, endMs: src.endMs, fee: src.fee } });
      bv++; return later({ success: true, id: window.__board[window.__board.length - 1].id }, 500);
    }
    if (fn === 'claimGiveaway') {
      var p = window.__board.filter(function (x) { return x.id === args[1]; })[0];
      if (!p || p.status !== 'open') return later({ success: false, taken: true, message: 'มีคนรับเวรนี้ไปแล้ว' });
      p.status = 'claimed'; p.claimedBy = ME; bv++;
      window.__reqStore.unshift({ id: 'SW' + Date.now(), timeMs: Date.now(), time: '', requester: p.author, partner: ME, giveNote: p.shift.note, giveDate: p.shift.date,
        takeSummary: '(ยกเวร ไม่มีเวรคืน)', feeGive: p.shift.fee, feeTake: 0, status: 'ตกลง', rosterStatus: 'pending' });
      return later({ success: true, requestId: 'SWY', author: p.author, warning: clashOf(p) ? 'เวรนี้ชนหรือต่อกับเวรของคุณ' : '' }, 600);
    }
    if (fn === 'cancelGiveaway') { var q = window.__board.filter(function (x) { return x.id === args[1]; })[0]; if (q) q.status = 'cancelled'; bv++; return later({ success: true }, 400); }
    if (fn === 'getStaffNames') return later({ success: true, names: STAFF.map(function (n) { return { name: n, avatar: '' }; }) }, 300);
    if (fn === 'getNotifications') { var it = nfItems().map(function (i) { i.unread = i.time > NF_SEEN; return i; }), c0 = nfCount(); return later({ success: true, items: it, unread: c0.unread, roster: c0.roster, seenAt: NF_SEEN }, 450); }
    if (fn === 'markNotificationsRead') { NF_SEEN = Date.now(); return later({ success: true }, 300); }
    if (fn === 'myDashboard') return later({ success: true, ym: lk(new Date()).slice(0, 7), swaps: { sent: { total: 3, by: { 'เสนอ': 1, 'ปฏิเสธ': 1, 'ยกเลิกอัตโนมัติ': 1 } },
      got: { total: 3, by: { 'เสนอ': 2, 'ตกลง': 1 } } }, board: { posted: 1, postedTaken: 1, claimed: 0 } }, 700);
    if (/^admin|^planPairWith$/.test(fn)) { var no = adminOnly(); if (no) return later(no, 300); }
    if (fn === 'planPairWith') return later(pairPlan(args[1], args[2]), 900);
    if (fn === 'adminHealth') {
      var m0 = new Date(); var ym = function (k) { var d = new Date(m0.getFullYear(), m0.getMonth() + k, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
      return later({ success: true, build: '2026-12-06.p12', at: Date.now(), pinCount: 64, devices: 41, people: 37,
        index: { mode: 'on', months: [{ ym: ym(0), asOf: now - 7 * 6e4, count: 1180, warn: [] }, { ym: ym(1), asOf: now - 7 * 6e4, count: 1012, warn: [] }, { ym: ym(2), asOf: now - 7 * 6e4, count: 0, warn: [] }, { ym: ym(3), missing: true }],
          tick: { at: now - 7 * 6e4, ms: 8400, months: [ym(0), ym(1)] } },
        unknownNames: [{ n: 'นศ.ฝึกงาน', count: 6 }],
        nameFolds: [{ raw: 'ปิติ (โอ๊ต)', canon: 'ปิติ', count: 4 }], pinClashes: [],
        notify: { on: true, last: { at: now - 7 * 6e4 }, months: [{ ym: ym(0), asOf: now, count: 980, halt: null }, { ym: ym(1), asOf: now, count: 640, halt: { halt: true, at: now - 7 * 6e4, oldN: 640, newN: 212, added: 30, removed: 458 } }] },
        announcements: ANNS.slice().reverse() }, 500);
    }
    if (fn === 'adminRefresh') { var m1 = new Date(); return later({ success: true, cache: 'ok', months: [lk(m1).slice(0, 7), lk(new Date(m1.getFullYear(), m1.getMonth() + 1, 1)).slice(0, 7)], asOf: Date.now(), warnings: [] }, 1200); }
    if (fn === 'adminDevices') return later({ success: true, name: args[1], devices: [{ label: 'iPhone · Safari (แอป)', createdAt: now - 20 * 864e5, lastSeenAt: now - 2 * 36e5 }], fails: args[1] === 'มานี' ? 5 : 0, locked: args[1] === 'มานี' }, 400);
    if (fn === 'adminUnlock') return later({ success: true, name: args[1], wasLocked: args[1] === 'มานี', fails: args[1] === 'มานี' ? 5 : 0 }, 400);
    if (fn === 'adminResetPin') return /^[0-9]{4,8}$/.test(String(args[2])) ? later({ success: true, name: args[1], revokedDevices: args[3] ? 1 : 0 }, 500) : later({ success: false, message: 'รหัสใหม่ต้องเป็นตัวเลข 4–8 หลัก' });
    if (fn === 'adminBroadcast') { var na = { id: 'A' + Date.now(), time: Date.now(), text: String(args[1]).slice(0, 300) }; ANNS.push(na); return later({ success: true, id: na.id }, 500); }
    if (fn === 'adminDeleteBroadcast') { ANNS = ANNS.filter(function (a) { return a.id !== args[1]; }); return later({ success: true }, 400); }
    if (fn === 'adminAcceptNotifyBaseline') return later({ success: true, ym: args[1] }, 500);
    if (fn === 'adminDashboard') return later(admDash(args[1]), 800);
    return Promise.resolve({ success: true, data: [], unchanged: true, mine: [], incoming: [] });
  };
  window.AUTH = { v: 2, name: ME, t: 'mock', admin: ADMIN };
  try { AUTH = window.AUTH; } catch (e) {}
  showApp();
})();
