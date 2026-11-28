// One-off port of the Apps Script page (backend/Index.html) to a first-party page (next/index.html).
// Every edit must match exactly once, so the script refuses to run against a file it does not expect.
// Usage: node tools/port-next.mjs ../backend/Index.html next/index.html
import fs from 'node:fs';

const [, , src, dst] = process.argv;
if (!src || !dst) { console.error('usage: node tools/port-next.mjs <backend/Index.html> <next/index.html>'); process.exit(2); }
let s = fs.readFileSync(src, 'utf8');

function once(label, find, replace) {
  const n = typeof find === 'string' ? s.split(find).length - 1 : (s.match(find) || []).length;
  if (n !== 1) throw new Error(`${label}: expected 1 match, found ${n}`);
  s = s.replace(find, typeof replace === 'function' ? replace : () => replace);
}

// 1. <base target="_top"> only made sense inside Google's iframe.
once('base', '    <base target="_top">\n', '');

// 2. Icons, manifest and early connections to the API hosts.
once('icon', /    <link rel="apple-touch-icon" href="data:image\/png;base64,[^"]+">\n/,
  '    <link rel="apple-touch-icon" href="../icon180.png">\n' +
  '    <link rel="icon" href="../icon180.png">\n' +
  '    <link rel="preconnect" href="https://script.google.com">\n' +
  '    <link rel="preconnect" href="https://script.googleusercontent.com" crossorigin>\n');

// 3. Load the transport before the page script (it defines google.script.run).
once('scripts', '    <script src="https://cdn.jsdelivr.net/npm/flatpickr@4.6.13/dist/flatpickr.min.js"',
  '    <script src="config.js"></script>\n    <script src="js/net.js"></script>\n    <script src="https://cdn.jsdelivr.net/npm/flatpickr@4.6.13/dist/flatpickr.min.js"');

// 4. Session shape: a per-device token instead of the PIN.
once('auth-comment', 'var AUTH=null;   // {name, pin} ของผู้ที่ล็อกอินด้วยรหัส PIN',
  'var AUTH=null;   // {v:2, name, t: กุญแจประจำเครื่อง, admin} — ไม่เก็บ PIN ในเครื่อง');
once('login-call', '.verifyPin(name,pin);', '.login(name,pin,deviceLabel());');
once('login-auth', 'AUTH={name:res.name||name,pin:pin};', 'AUTH={v:2,name:res.name||name,t:res.token,admin:!!res.admin};Net.newEpoch();');

// 5. Logout also revokes this device on the server (best effort) and drops late answers.
once('logout', 'function logout(){stopNotif();',
  'function logout(){try{if(AUTH&&AUTH.t)google.script.run.withFailureHandler(function(){}).logout(AUTH);}catch(e){}Net.newEpoch();stopNotif();');

// 6. Changing the PIN keeps this device's token (the server signs out the other devices).
once('changepin', 'AUTH.pin=res.pin;saveAuth(AUTH);', 'saveAuth(AUTH);toast(\'✅ เปลี่ยนรหัสแล้ว — เครื่องอื่นต้องเข้าสู่ระบบใหม่\');');

// 7. Boot: open straight into the app with a saved token, then check the session in the background.
once('boot-guard', "if(!AUTH||!AUTH.pin){showLogin();return;}", "if(!AUTH||!AUTH.t){clearAuth();AUTH=null;showLogin();return;}");
once('boot-check',
  /\.withSuccessHandler\(function\(res\)\{\n\s+if\(res&&res\.success\)\{AUTH\.name=res\.name\|\|AUTH\.name;setMyAvatar\(res\.avatar\);saveAuth\(AUTH\);refreshAvatars\(\);\}\n\s+else if\(res&&res\.locked\)\{[^\n]*\n\s+else if\(res\)\{clearAuth\(\);AUTH=null;stopNotif\(\);showLogin\(\);\}[^\n]*\n\s+\}\)\n\s+\.withFailureHandler\(function\(\)\{\}\)[^\n]*\n\s+\.verifyPin\(AUTH\.name,AUTH\.pin\);/,
  ".withSuccessHandler(function(res){\n" +
  "            if(res&&res.success){AUTH.name=res.name||AUTH.name;AUTH.admin=!!res.admin;setMyAvatar(res.avatar);saveAuth(AUTH);refreshAvatars();}\n" +
  "            else if(res&&res.authRequired){clearAuth();AUTH=null;stopNotif();showLogin();toast('กรุณาเข้าสู่ระบบอีกครั้ง');}   // เครื่องถูกยกเลิก/หมดอายุ\n" +
  "          })\n" +
  "          .withFailureHandler(function(){})   // เน็ตมีปัญหา → คงสถานะล็อกอินไว้\n" +
  "          .validateSession(AUTH);");

fs.mkdirSync(new URL('.', 'file:///' + dst.replace(/\\/g, '/')).pathname.replace(/^\/([A-Za-z]:)/, '$1'), { recursive: true });
fs.writeFileSync(dst, s);
console.log('wrote', dst, s.length, 'chars');
