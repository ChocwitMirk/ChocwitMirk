// L208: narrow pits and gaps between rocks that nobody gets out of. The page helps you out after a few seconds, and the server lets it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { checkMove } from '../src/players.mjs';

const game = loadGameModules().modules, { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'], cm = (v) => Math.round(v * 100) / 100;
const session = (area, p) => ({ area, character: { level: 30, vocation: 'knight', look: {}, data: {} }, topLevel: -1, pos: { ...p, yaw: 0 }, motion: { at: 0, since: 0, budget: 5, groundY: p.y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 } });
/** somebody pushes this way and that, as one does when stuck; what the server says to each place */
function push(world, area, p, secs, { turn = 1.5, stop = true } = {}) {
  const w = world.get(area).world, b = new Controller(w, MOVE), me = session(area, p), ctx = { game, world }, no = []; b.reset(p, 0);
  let out = 0, slow = 0;
  for (let i = 1; i <= secs * 60; i++) {
    const a = Math.floor(i / 60 / turn) * 1.7; const t0 = performance.now();
    b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'run', jumpHeld: true, jumpPressed: false }, 1 / 60); slow = Math.max(slow, performance.now() - t0);
    if (b.events.some((e) => e.type === 'climbOutEnd')) out = i / 60;
    if (i % 4 === 0) { const why = checkMove(ctx, me, { area, x: cm(b.pos.x), y: cm(b.pos.y), z: cm(b.pos.z), yaw: 0 }, i * 1000 / 60); if (why) { no.push(why); b.reset(me.pos, 0); } }
    if (out && stop) break;
  }
  return { out, no, slow, far: Math.hypot(b.pos.x - p.x, b.pos.z - p.z), body: b, me };
}
const PITS = { island: [[49.59, 2.99, -124.23], [-46.73, 6.15, 8.34], [52.42, 5.71, -128.32], [6.07, 28.83, -64.12], [-101.87, 38.59, -36.84], [-39.67, 35.31, -92.98]], lootalulu: [[71.89, -11.49, 144.51]], newisland: [[-92.24, -47.78, 13.35]] };
const worlds = {}, worldOf = (area) => (worlds[area] ??= createWorld({ game, startArea: area, keys: [area] }));

for (const area in PITS) test(`${area}: whoever is caught in a pit gets out after some seconds, and the server lets them`, async () => {
  const world = await worldOf(area);
  for (const [x, y, z] of PITS[area]) {
    const r = push(world, area, { x, y, z }, 20), at = `${x}, ${y}, ${z}`;
    assert.ok(r.out > 4 && r.out < 12, `${at}: out after ${r.out}`);
    assert.deepEqual(r.no, [], at);
    const go = new Controller(world.get(area).world, MOVE); go.probing = true;
    assert.ok([0, 1, 2, 3, 4, 5, 6, 7].some((k) => go.pitWay({ ...r.body.pos, y: r.body.pos.y + 0.02 }, k)), at + ': and can walk on from there');
  }
});

// L214: the walls of rocks fit the rocks now, and with that the six pits that L208 found on the Home Island, and two rooms that were open before, let you get away
test('the old pits between the rocks are open', async () => {
  for (const [area, x, y, z, far, help] of [['island', -37.05, 8.62, -15.52], ['island', 40.11, 3.31, -76.48], ['island', -106.8, 34.73, -136.17], ['island', 78.85, 27.14, -106.02, 5, true], ['island', -75.48, 65.31, -83.43], ['island', 115.66, 18.79, -107.6],
    ['island', -130.9, 1.3, 1.4, 9], ['island', -131.3, 0.9, 2, 9], ['lootalulu', 143.46, 4.51, 125.65, 9], ['lootalulu', 143.85, 4.52, 124.35, 9]]) {
    const w = (await worldOf(area)).get(area).world; let s = 9, best = 0; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let n = 0; n < 80 && best < (far ?? 5); n++) {
      const b = new Controller(w, MOVE); b.probing = !help; b.reset({ x, y: y + 0.02, z }, 0); let a = 0;   // help: still a pit from most sides, the game lifts you out
      for (let t = 0; t < 900; t++) { if (t % [25, 60, 100, 200][n % 4] === 0) a = rnd() * 7; b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'sprint', jumpPressed: n % 2 === 1 && t % 20 === 4, jumpHeld: true }, 1 / 60); }
      best = Math.max(best, Math.hypot(b.pos.x - x, b.pos.z - z));
    }
    assert.ok(best >= (far ?? 5), `${area} ${x}, ${z}: gets ${best.toFixed(1)} m away`);
  }
});

test('pushing against a wall, a tree or a hill on open ground moves nobody', async () => {
  const world = await worldOf('island'), w = world.get('island').world; let n = 0;
  for (const b of w.boxes.filter((q) => q.tag === 'trunk' || q.tag === 'editor')) {
    if (n >= 40) break;
    const x = b.min[0] - 0.5, z = (b.min[2] + b.max[2]) / 2, y = w.terrainHeight(x, z); if (!(y > 1) || world.blocked('island', x, y + 0.02, z, { r: 0.35 })) continue;
    const c = new Controller(w, MOVE); c.reset({ x, y: y + 0.02, z }, 0); if (c.inPit(c.toCm(c.pos))) continue; n++;
    for (let i = 0; i < 540; i++) { c.step({ moveX: 1, moveZ: 0, gait: 'run', jumpHeld: false }, 1 / 60); assert.ok(!c.climbOut || c.trapT !== undefined && w.waterAt(c.pos.x, c.pos.z) > c.pos.y - 1.3, `${x}, ${z}`); }
  }
  assert.equal(n, 40);
});

test('the server lifts nobody who is not in a pit, and only to where the way out ends', async () => {
  const world = await worldOf('island'), ctx = { game, world }, [x, y, z] = PITS.island[0], wait = (me) => { for (let t = 0; t <= 6000; t += 66) assert.equal(checkMove(ctx, me, { ...me.pos, area: 'island' }, t), null); };
  const s = world.spawnPoint('island'), free = session('island', { x: cm(s.x), y: cm(s.y), z: cm(s.z) }); wait(free);
  assert.ok(checkMove(ctx, free, { area: 'island', x: free.pos.x, y: free.pos.y + 4, z: free.pos.z, yaw: 0 }, 6100));
  const body = new Controller(world.get('island').world, MOVE), to = body.pitExit({ x, y, z });
  const caught = session('island', { x, y, z }); wait(caught);
  assert.ok(checkMove(ctx, caught, { area: 'island', x: cm(2 * x - to.x), y: cm(to.y + 6), z: cm(2 * z - to.z), yaw: 0 }, 8000), 'not the other way');
});

test('a slope over the water with the guard all round lets go', async () => {
  const world = await worldOf('island'), w = world.get('island').world, p = { x: -118.00334659511861, y: 2.0726351912583274, z: 190.1280608363764 }, b = new Controller(w, MOVE); b.reset(p, 0);
  let far = 0; for (let i = 0; i < 900; i++) { const a = Math.floor(i / 60) * 1.9; b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'run' }, 1 / 60); far = Math.max(far, Math.hypot(b.pos.x - p.x, b.pos.z - p.z)); }
  assert.ok(far > 3, `got ${far.toFixed(2)} m away`);
});
