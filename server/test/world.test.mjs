import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGameModules, GAME_PAGE } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { AREAS } from '../src/world/areas.mjs';

const game = loadGameModules().modules;
const W = await createWorld({ game, keys: ['rookgaard'] });
const A = 'rookgaard', rook = W.get(A).world, LV = W.get(A).levels;

test('Rookgaard is built with its land, walls, floors and caves', () => {
  assert.ok(rook.boxes.length > 30000);
  assert.ok(LV.trans.length > 300);
  assert.ok(W.creatureSpawns(A).some((s) => s.name === 'Rat'));
  assert.equal(W.startArea, A);
  assert.ok(W.has(A) && !W.has('nowhere'));
  assert.throws(() => W.get('nowhere'));
});

test('an unknown start area says which ones there are', async () => {
  await assert.rejects(createWorld({ game, startArea: 'thais' }), /rookgaard/);
});

test('the spawn point is clear, on the ground, and a fresh copy each time', () => {
  const s = W.spawnPoint();
  assert.equal(W.blocked(A, s.x, s.y, s.z), null);
  assert.ok(Math.abs(W.heightAt(A, s.x, s.z, s.y) - s.y) < 0.05);
  assert.equal(typeof s.yaw, 'number');
  s.x = 999;
  assert.notEqual(W.spawnPoint(A).x, 999);
});

test('walls stop you from both sides, trees only when asked', () => {
  const b = rook.boxes.find((q) => q.tag === 'wall_stone' && q.min[1] < 1 && q.max[1] > 2);
  const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2, y = Math.max(0, b.min[1]);
  assert.ok(W.blocked(A, x, y, z));
  assert.equal(W.step(A, { x: x - 1.5, y, z }, { x: x + 1.5, y, z }), 'wall');
  assert.equal(W.step(A, { x, y, z: z + 1.5 }, { x, y, z: z - 1.5 }), 'wall');
  assert.ok(rook.wallBetween({ x: x - 1, y, z }, { x: x + 1, y, z }) && rook.wallBetween({ x, y, z: z + 1 }, { x, y, z: z - 1 }), 'and no looting through them');
  const t = rook.boxes.find((q) => q.tag === 'trunk' && Math.max(...q.min.map(Math.abs)) < 250), tx = (t.min[0] + t.max[0]) / 2, tz = (t.min[2] + t.max[2]) / 2;
  assert.ok(W.blocked(A, tx, t.min[1], tz));
  assert.equal(W.blocked(A, tx, t.min[1], tz, { soft: false }), null);
});

test('you cannot sink through the land or an upper floor', () => {
  const s = W.spawnPoint();
  assert.equal(W.step(A, s, { ...s, y: s.y - 2 }), 'floor');
  const slab = rook.boxes.find((q) => q.tag === 'slab' && q.max[1] === 3.5);
  const p = { x: (slab.min[0] + slab.max[0]) / 2, z: (slab.min[2] + slab.max[2]) / 2 };
  assert.equal(W.step(A, { ...p, y: 3.5 }, { ...p, y: 0.5 }), 'floor');
  assert.equal(W.step(A, { ...p, y: 0.5 }, { ...p, y: 3.5 }), 'ceiling');
});

test('ladders and trapdoors work from close by, both ways, and only there', () => {
  let up = 0, down = 0;
  const zs = game['app/game/zones.js'];
  for (const t of LV.trans) {
    if (t.type !== 'use-up' && t.type !== 'use-down') continue;
    const z = t.type === 'use-up' ? t.z - 1 : t.z + 1, y = LV.fy(z);
    const s = zs.findStandSpot(rook, t.x, t.zz + (t.type === 'use-up' ? LV.T : 0), { y, keepY: true, allowRoof: true, maxR: 4 });
    if (s.fallback) continue;
    const from = { x: t.x, y: t.y, z: t.zz };
    if (W.ladder(A, from, s)) { if (t.type === 'use-up') up++; else down++; }
    assert.equal(W.ladder(A, { ...from, x: from.x + 40, z: from.z + 40, y: 90 }, s), false);
  }
  assert.ok(up > 80 && down > 100, `${up} up, ${down} down`);
});

test('line of sight: open ground is clear, a wall hides', () => {
  const b = rook.boxes.find((q) => q.tag === 'wall_stone' && q.min[1] < 1 && q.max[1] > 2);
  const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2;
  assert.equal(W.hidden(A, { x: x - 2, y: 1.2, z }, { x: x + 2, y: 1.2, z }), true);
  const s = W.spawnPoint();
  assert.equal(W.hidden(A, { ...s, y: s.y + 1.2 }, { ...s, x: s.x + 0.5, y: s.y + 1.2 }), false);
});

test("the swimming areas are the game's", () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  const line = /^const SWIM_DEFAULTS = \{[\s\S]*?^\s*rookgaard: (\[.*\]),$/m.exec(page);
  assert.ok(line, 'SWIM_DEFAULTS has moved: check AREAS.rookgaard.swim');
  const pts = [...line[1].matchAll(/pts: (\[\[.*?\]\])/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(AREAS.rookgaard.swim, pts);
  assert.ok(rook.inSwimZone(60, 30));
});

// The real check: the game's own character, walking, sprinting, jumping and rolling at random all over the map, must not be
// told it did something impossible. (Very rarely the game itself squeezes you into a wall where two walls cross; the server
// is right to refuse that, so a few in ten thousand are allowed.)
test("the game's own movement is not refused", () => {
  const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const c = new Controller(rook, MOVE), starts = [W.spawnPoint()];
  for (let i = 0; i < 25; i++) starts.push(W.standSpot(A, rnd() * 400 - 200, rnd() * 400 - 200));
  for (const t of LV.trans.filter((q) => q.walk && q.type === 'up').slice(0, 25)) starts.push({ x: t.x, y: t.y + 1.75, z: t.zz });
  for (const s of W.creatureSpawns(A).filter((q) => q.y < -2).slice(0, 25)) starts.push({ x: s.x, y: s.y, z: s.z });
  const wrong = {}; let moves = 0;
  for (const s of starts) {
    c.reset(s, 0);
    for (let i = 0; i < 30; i++) c.step({ moveX: 0, moveZ: 0, gait: 'run' }, 1 / 60);     // settle, out of any wall
    let last = { ...c.pos }, a = 0, gait = 'run';
    for (let k = 0; k < 1200; k++) {
      if (k % 40 === 0) { a = rnd() * 7; gait = rnd() < 0.5 ? 'sprint' : 'run'; }
      c.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait, jumpPressed: rnd() < 0.02, jumpHeld: true, dodgePressed: rnd() < 0.005 }, 1 / 60);
      if (c.events.some((e) => e.type === 'respawn')) { last = { ...c.pos }; continue; }
      if (k % 4) continue;
      const to = { x: Math.round(c.pos.x * 100) / 100, y: Math.round(c.pos.y * 100) / 100, z: Math.round(c.pos.z * 100) / 100 };
      const why = W.step(A, last, to); moves++;
      if (why) (wrong[why] ||= []).push([last, to]);
      last = to;
    }
  }
  const n = Object.values(wrong).flat().length;
  assert.ok(n <= moves / 2000, `${n} of ${moves}: ` + JSON.stringify(Object.fromEntries(Object.entries(wrong).map(([k, v]) => [k, [v.length, ...v.slice(0, 4)]]))));
});

test("Kyra's lava rocks: the model drawn in code is as big as the one it replaced, and you walk up to it and not into it", async () => {
  const { scene, collide } = await game['app/view/library-objects.js'].libraryInfo({ id: 'newisland_lava_rock' });
  const size = (list) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { min, max } of list) [min, max].forEach((p) => [p.x, p.y, p.z].forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); })); return hi.map((v, i) => v - lo[i]); };
  const drawn = size(scene.children.map((m) => m.geometry.boundingBox)), solid = size(collide.map((c) => c.geo.boundingBox));
  [3.36, 2.24, 2.8].forEach((v, i) => { assert.ok(Math.abs(drawn[i] - v) < 0.2, `drawn ${drawn}`); assert.ok(solid[i] <= drawn[i] && solid[i] > drawn[i] - 0.5, `solid ${solid}`); });
  let faces = 0; for (const m of scene.children) faces += m.geometry.attributes.position.count / 3;
  assert.ok(faces < 2500, `${faces} faces, and there are 44 of them`);
});
