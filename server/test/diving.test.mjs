// F170: the sea floor you dive to: what looks solid is solid, the way up can be seen and found, and no spawn stands inside a stone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules;
const U = game['app/sim/underwater.js'], { LANDMARKS } = game['app/view/landmarks.js'], w = U.buildUnderwater();
const THINGS = [...U.SEA_HEADS, ...U.SEA_STONES];
const inBox = (x, y, z) => w.boxes.some((b) => x > b.min[0] && x < b.max[0] && y > b.min[1] && y < b.max[1] && z > b.min[2] && z < b.max[2]);

test('the big corals, stones and anchors stop you, as large as they are drawn', () => {
  assert.ok(THINGS.length >= 18, `${THINGS.length} big things`);
  for (const [id, x, z, , scale] of THINGS) {
    const L = LANDMARKS[id], [h, half] = U.SEA_SOLID[id] || [];
    assert.equal(h, L.h, `${id} ${L.name}: height`);
    assert.ok(Math.abs(half - Math.max(...L.foot) * 0.35) < 1e-9, `${id} ${L.name}: width`);
    assert.ok(inBox(x, U.seabedHeight(x, z) + h * scale * 0.5, z), `${id} ${L.name} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});

test('the anchor line and the place you arrive at stay clear, and the map names the way up', () => {
  for (let a = 0; a < 32; a++) for (const r of [0, 1, 2]) {
    const x = U.ANCHOR.x + Math.sin(a / 32 * Math.PI * 2) * r, z = U.ANCHOR.z + Math.cos(a / 32 * Math.PI * 2) * r;
    assert.ok(!inBox(x, U.seabedHeight(x, z) + 0.6, z), `${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  const P = game['app/data/npcs.js'].MAP_PLACES.filter(([area]) => area === 'underwater');
  assert.deepEqual(P.map(([, , at]) => at), [[U.ANCHOR.x, U.ANCHOR.z]]);
});

test('the rock ring is as high in the corners as between them', () => {
  for (let x = -48; x <= 48; x += 4) for (const z of [-48, 48]) assert.ok(U.seabedHeight(x, z) > 12 && U.seabedHeight(x, z) < 24, `${x}, ${z}: ${U.seabedHeight(x, z)}`);
});

test('the diving screen ends when you are killed, and says "Could not" only when nothing else was said (L163)', async () => {
  const { Diving, DIVE_SECS } = game['app/game/diving.js'], said = [];
  const dive = (go) => {
    const d = Object.assign(Object.create(Diving.prototype), { key: 'lootalulu', trip: null, marks: null, el: {}, toast: (m) => said.push(m), wearing: () => true });
    d.trip = { dir: 'down', start: performance.now() - DIVE_SECS * 1000, dur: DIVE_SECS, go, done: false, html: '' };
    return d;
  };
  const done = () => new Promise((r) => setTimeout(r, 0));
  let d = dive(async () => false); d.frame(); await done();
  assert.deepEqual([said.splice(0), d.trip, d.el.hidden], [['Could not dive here.'], null, true]);
  d = dive(async () => false); d.failed = () => {}; d.frame(); await done();                 // online the server's reason is on the screen
  assert.deepEqual([said.splice(0), d.trip], [[], null]);
  let answer; d = dive(() => new Promise((r) => { answer = r; })); d.frame(); d.stop(); assert.equal(d.el.hidden, true);
  const next = d.trip = { dir: 'up' }; answer(true); await done();
  assert.deepEqual([said.splice(0), d.trip], [[], next], 'an answer that comes later changes nothing');
  d.trip = null; assert.equal(d.frame(), false);
});
