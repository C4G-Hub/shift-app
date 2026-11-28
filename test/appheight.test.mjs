// calcAppHeight() in next/index.html: iPhone home-screen apps that report the height short by the status bar.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../next/index.html', import.meta.url), 'utf8');
const src = /function calcAppHeight\([\s\S]*?\n      \}/.exec(html);
assert.ok(src, 'calcAppHeight found');
const ctx = {}; vm.runInNewContext(src[0] + '; this.f = calcAppHeight;', ctx);
const f = ctx.f;

test('iPhone 15 Pro home-screen app reporting 793 of 852 → full 852 (Dynamic Island status bar 59px)', () => {
  assert.equal(f(793, 393, 393, 852, true, true), 852);
});
test('notch iPhone reporting 797 of 844 → 844', () => {
  assert.equal(f(797, 390, 390, 844, true, true), 844);
});
test('correct height is kept', () => {
  assert.equal(f(852, 393, 393, 852, true, true), 852);
});
test('Safari (not home-screen) is never changed, even with toolbars taking space', () => {
  assert.equal(f(659, 393, 393, 852, true, false), 659);
});
test('Android / desktop are never changed', () => {
  assert.equal(f(700, 412, 412, 915, false, true), 700);
  assert.equal(f(900, 1440, 1440, 900, false, false), 900);
});
test('a big difference (keyboard, split view) is not treated as the status-bar bug', () => {
  assert.equal(f(500, 393, 393, 852, true, true), 500);
});
test('landscape uses the short side of the screen', () => {
  assert.equal(f(372, 852, 393, 852, true, true), 393);
});
