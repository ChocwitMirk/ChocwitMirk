// M15: demolishing a piece that holds up others says so first, and does it when asked again. In build mode (hold, or a tap within 30 s of
// placing it) and outside it (hold the interact key). Online plays the same page: only what `demolish` does is different there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { Build } = loadGameModules().modules['app/game/build.js'];
let touch = false;
// the page's own code for the button, with a screen that is touched or not
const at = Build.prototype.update.toString(), from = at.indexOf('if (this.gHold >= 0) {'), holding = at.slice(from, at.indexOf('if (this.onPad && this.onPad() !== this.pad)', from));
const buttons = new Function('touchUi', 'keyOf', 'BY_K', `return { ${['gDown', 'gUp', 'removeKey', 'inHand'].map((k) => Build.prototype[k]).join(',\n')}, holding(dt) { ${holding} } };`)(() => touch, (b, a) => b[a][0].slice(3), { foundation: { name: 'Foundation' } });

/** a foundation with three walls, a ceiling, a door in its frame and a table (which only comes down, so it isn't lost) */
function hut() {
  const said = [], b = Object.assign(Object.create(Build.prototype), buttons), p = (kind, x, y, z, a = 0, more) => ({ id: b.pieces.length + 1, kind, tier: 'wood', x, y, z, a, owner: 'me', ...more });
  Object.assign(b, { key: 'island', world: { terrainHeight: () => 1 }, fx: null, owner: 'me', free: true, active: true, gHold: -1, pieces: [], cost: () => ({}), save() {}, said,
    toast: (t) => said.push(t), status() {}, bindings: () => ({ buildDemolish: ['KeyG'], talk: ['KeyE'] }), glyph: () => '<kbd>E</kbd>',
    removePiece(q) { b.pieces.splice(b.pieces.indexOf(q), 1); }, addPiece(q) { b.pieces.push(q); return q; } });
  for (const q of [['foundation', 0, 1.3, 0], ['wall', 0, 1.3, 1.5], ['wall', 1.5, 1.3, 0, Math.PI / 2], ['doorframe', 0, 1.3, -1.5], ['door', 0, 1.3, -1.5]]) b.pieces.push(p(...q));
  const wall = b.pieces[1], top = [2.5, 2.8, 3, 3.2].map((h) => p('ceiling', 0, 1.3 + h, 0)).find((q) => b.supported(q));
  assert.ok(wall && top, 'a ceiling that rests on the walls');
  b.pieces.push(top);
  b.floor = b.pieces[0];
  b.aimed = () => b.pick || b.floor; b.aimedOwn = b.aimed;
  return b;
}

test('it counts just what falls, and changes nothing', () => {
  for (let i = 0; i < 6; i++) {
    const b = hut(), q = b.pieces[i], all = [...b.pieces], falls = b.fallsWith(q);
    assert.deepEqual(b.pieces, all);
    b.demolish(q, 0.5);
    assert.deepEqual(new Set(all.filter((x) => !b.pieces.includes(x))), falls, q.kind);
  }
});

test('a tap on a piece just placed: a warning first, then it goes', () => {
  const b = hut(); b.floor.t = performance.now() / 1000;
  b.gDown();
  assert.equal(b.pieces.length, 6);
  assert.match(b.said[0], /^5 pieces stand on this and will be lost\. Press G again to demolish$/);
  b.gDown();
  assert.equal(b.pieces.length, 0);
  assert.match(b.said[1], /5 pieces collapsed/);
});

test('later: hold the button, let go, and hold it again', () => {
  const b = hut(), hold = () => { b.gDown(); b.holding(0.7); b.holding(0.7); b.holding(0.7); b.gUp(); };
  hold();
  assert.equal(b.pieces.length, 6);
  assert.deepEqual(b.said, ['5 pieces stand on this and will be lost. Hold G again to demolish']);
  hold();
  assert.equal(b.pieces.length, 0);
});

test('a piece that holds up nothing goes at once, as before', () => {
  const b = hut(); b.pick = b.pieces.at(-1); b.pick.t = performance.now() / 1000;
  b.gDown();
  assert.equal(b.pieces.length, 5);
});

test('the warning is for that piece, for 10 seconds, and for no more than it said', () => {
  const b = hut(), frame = b.pieces[3];
  assert.equal(b.sure(b.floor, 'Hold G'), false);
  assert.equal(b.sure(frame, 'Hold G'), false, 'another piece');
  assert.match(b.said[1], /^1 piece stands on this/);
  assert.equal(b.sure(b.floor, 'Hold G'), false);
  b.warned.at -= 10001;
  assert.equal(b.sure(b.floor, 'Hold G'), false, 'too long ago');
  b.warned.n = 2;
  assert.equal(b.sure(b.floor, 'Hold G'), false, 'more stands on it now');
  assert.equal(b.sure(b.floor, 'Hold G'), true);
});

test('it names the button you have: X on a controller, Remove by touch', () => {
  const b = hut(), said = () => { b.warned = null; b.floor.t = performance.now() / 1000; b.gDown(); return b.said.at(-1); };
  b.onPad = () => true;
  assert.match(said(), /Press X again to demolish$/);
  b.onPad = () => false; touch = true;
  try { assert.match(said(), /Tap Remove again to demolish$/); } finally { touch = false; }
});

test('outside build mode: hold the interact key, let go, and hold it again', () => {
  const b = hut(); b.active = false;
  let edge = true;
  const input = { peekEdge: () => edge, swallow() { edge = false; } }, pos = { x: 0, y: 1, z: 0 };
  const hold = () => { edge = true; b.demoFrame(input, () => true, pos); b.demo.at -= 1300; b.demoFrame(input, () => true, pos); };
  hold();
  assert.equal(b.pieces.length, 6);
  assert.match(b.said[0], /Hold E again to demolish$/);
  assert.equal(b.demoFrame(input, () => true, pos), false, 'the key still down does not count as the second time');
  hold();
  assert.equal(b.pieces.length, 0);
});

test('by touch only build mode demolishes: no button for it while you walk through your house (M19)', () => {
  const b = hut(), pos = { x: 0, y: 1, z: 0 }; b.active = false;
  let took = 0; const input = { peekEdge: () => true, swallow() { took++; } };
  assert.ok(b.inHand(pos), 'with keys you still can');
  touch = true;
  try {
    assert.equal(b.inHand(pos), null);
    assert.equal(b.demoFrame(input, () => true, pos), false); assert.ok(!b.demo); assert.equal(took, 0, 'the tap stays the door\'s');
    b.onPad = () => true; assert.ok(b.inHand(pos), 'with a controller too');
  } finally { touch = false; }
});

test("on a friend's piece the button says at once that it isn't yours (M31)", () => {
  const b = hut(); b.pick = { ...b.floor, owner: 'other' };
  b.gDown(); b.holding(0.7); b.holding(0.7); b.gUp();
  assert.deepEqual(b.said, ['That belongs to someone else']); assert.equal(b.pieces.length, 6);
});
