// iosBottomGap() in next/index.html: iOS 26.1+ home-screen apps get a page area shorter than the screen by the
// status-bar height, with a blank strip below it (WebKit bug 301994). The page then blends the tab bar into it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../next/index.html', import.meta.url), 'utf8');
const src = /function iosBottomGap\([\s\S]*?\n      \}/.exec(html);
assert.ok(src, 'iosBottomGap found');
const ctx = {}; vm.runInNewContext(src[0] + '; this.f = iosBottomGap;', ctx);
const f = ctx.f;

test('iPhone with Dynamic Island: page 793 of 852, still drawn under the status bar → gap 59', () => {
  assert.equal(f(793, 393, 393, 852, true, true, 59), 59);
});
test('notch iPhone: page 797 of 844 → gap 47', () => {
  assert.equal(f(797, 390, 390, 844, true, true, 47), 47);
});
test('no bug (full height) → 0', () => {
  assert.equal(f(852, 393, 393, 852, true, true, 59), 0);
});
test('band-at-top variant (page below the status bar, safe area 0) needs nothing → 0', () => {
  assert.equal(f(793, 393, 393, 852, true, true, 0), 0);
});
test('Safari tab, Android and desktop → 0', () => {
  assert.equal(f(659, 393, 393, 852, true, false, 59), 0);
  assert.equal(f(700, 412, 412, 915, false, true, 24), 0);
  assert.equal(f(900, 1440, 1440, 900, false, false, 0), 0);
});
test('keyboard or split view (big difference) is not the bug → 0', () => {
  assert.equal(f(500, 393, 393, 852, true, true, 59), 0);
});
