// A click in the server's window on Windows marked text, and that stopped the whole server (src/window.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepRunning } from '../src/window.mjs';

/** Windows' console, as far as it's asked here */
function console_(mode, { settable = true } = {}) {
  const K = { mode, asked: [], GetStdHandle(n) { K.asked.push(n); return 80n; }, GetConsoleMode(h, b) { assert.equal(h, 80n); if (K.mode === null) return 0; b.writeUInt32LE(K.mode, 0); return 1; }, SetConsoleMode(h, m) { if (settable) K.mode = m; return +settable; } };
  return K;
}
/** what the program does when it ends, without ending the tests */
const ending = (fn) => { const before = new Set(process.listeners('exit')), out = fn(), mine = process.listeners('exit').filter((f) => !before.has(f)); for (const f of mine) process.removeListener('exit', f); return [out, () => mine.forEach((f) => f())]; };

test('a click no longer marks text in the window, typing stays as it was, and the window gets its own way back at the end', () => {
  const K = console_(0x1f7), [ok, end] = ending(() => keepRunning(K));
  assert.equal(ok, true); assert.deepEqual(K.asked, [0xfffffff6], 'the input, not the output'); assert.equal(K.mode, 0x1b7);
  assert.equal(K.mode & 7, 7, 'lines are typed, seen, and Ctrl+C works'); end(); assert.equal(K.mode, 0x1f7);
  const old = console_(0x67); ending(() => keepRunning(old)); assert.equal(old.mode, 0xa7, 'Windows only listens with the extended flag');
});

test('no window, or one that refuses: the server starts all the same', () => {
  assert.equal(keepRunning(console_(null)), null); assert.equal(keepRunning(console_(0x1f7, { settable: false })), false);
  assert.equal(keepRunning({ GetStdHandle() { throw new Error('no'); } }), false);
  if (process.platform !== 'win32') assert.equal(keepRunning(), null);
});
