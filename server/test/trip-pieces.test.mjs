// L244: how long a piece of work on the next island may take, between two pictures of the one you're still on (handoff/L244.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), at = page.indexOf('\nfunction pieceMs() {'), code = page.slice(at, page.indexOf('\npieceMs.over = 0;', at) + 18);
/** the pieces that `picture` ms long pictures get, one after another */
function pieces(picture, { voyage = null, hidden = false, veil = false, started = true, n = 12 } = {}) {
  const T = { t: 1e6 }, v = voyage && { start: T.t - voyage * 1000, dur: 5 };
  const pieceMs = new Function('document', 'hud', 'performance', 'covered', 'onStandIn', 'voyage', `${code}\nreturn pieceMs;`)({ hidden }, { started }, { now: () => T.t }, () => veil, () => false, v);
  return Array.from({ length: n }, () => { const ms = pieceMs(); T.t += ms + picture; return ms; });
}
const share = (picture, how) => { const ms = pieces(picture, how).at(-1); return ms / (ms + picture); };

test('a quick computer keeps its short pieces, walking and at sea', () => {
  assert.deepEqual([...new Set([...pieces(16), ...pieces(16, { voyage: 1 }), ...pieces(16, { voyage: 60 })])], [9]);
});

test('on a slow computer the next island gets a fair share of the time', () => {
  assert.ok(share(100) > 0.25 && share(100) < 0.34, 'walking about: about a third');
  assert.ok(share(100, { voyage: 1 }) > 0.45, 'at sea: about half');
  assert.ok(share(100, { voyage: 60 }) > 0.6, 'the boat is across and waits');
});

test('no piece holds the picture up for long, however slow the computer is', () => {
  assert.ok(Math.max(...pieces(1500)) <= 60); assert.ok(Math.max(...pieces(1500, { voyage: 1, n: 3 })) <= 120); assert.ok(Math.max(...pieces(1500, { voyage: 60 })) <= 200);
  assert.equal(pieces(100)[0], 9, 'the first piece of a trip');
});

test('behind a screen that hides the picture, and in a hidden tab, it is as before', () => {
  assert.deepEqual([...new Set(pieces(16, { veil: true }).slice(1))], [40]); assert.equal(pieces(100, { veil: true }).at(-1), 100);
  assert.equal(pieces(100, { hidden: true })[0], Infinity);
});
