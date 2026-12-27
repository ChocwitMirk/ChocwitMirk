// The freeze finder names the step the game stood still in, without telling its worker about every short one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { FreezeMarks } = loadGameModules().modules['app/game/freeze-marks.js'];
const FRAME = ['frame start', ...Array.from({ length: 20 }, (_, i) => 'small ' + i), 'creatures.update', ...Array.from({ length: 30 }, (_, i) => 'creature: ' + i), 'copying model x.glb', 'drawing the frame', 'between frames (loading or async work)'];
const run = (fine, list = FRAME) => { const told = []; const m = new FreezeMarks((s) => told.push(s), fine); for (const s of list) m.step(s); return told; };

test('short steps are told a few at a time, the big ones each by name', () => {
  const told = run(false);
  assert.ok(told.length < 14, String(told.length));
  for (const s of ['frame start', 'creatures.update', 'copying model x.glb', 'drawing the frame', 'between frames (loading or async work)']) assert.ok(told.includes(s), s);
});

test('wherever it stops, the last thing told is that step or at most seven before it', () => {
  for (let i = 0; i < FRAME.length; i++) {
    const last = run(false, FRAME.slice(0, i + 1)).at(-1), from = FRAME.indexOf(last.replace(/ \(or one of the 7 steps after it\)$/, ''));
    assert.ok(from >= 0 && i - from <= (last.includes('or one of') ? 7 : 0), `stopped in ${FRAME[i]}, told ${last}`);
  }
});

test('after a freeze every step is told, and loading between frames always is', () => {
  assert.deepEqual(run(true), FRAME);
  const loads = ['between frames (loading or async work)', 'something small', 'something else'];
  assert.deepEqual(run(false, loads), loads);
});
