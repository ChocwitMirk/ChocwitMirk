// The map's cave level (app/ui/automap.js and hasFloor in app/sim/cave-volume.js): the quick way finds the same cave floors as
// going down every metre of the area, and it can be made a little at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules;
const { buildAutomap } = game['app/ui/automap.js'] || Object.entries(game).find(([k]) => k.endsWith('/automap.js'))[1];
const world = (await createWorld({ game, keys: ['island'], startArea: 'island' })).get('island').world;

test('the cave map marks the metres where a body can stand in a cave', () => {
  const C = world.caves, L = buildAutomap(world).cave, y0 = C.box.min[1] - 1, y1 = C.box.max[1] + 1;
  const slow = (x, z) => { for (let y = y1; y > y0; y -= 0.3) if (!C.solid(x, y, z) && C.solid(x, y - 0.3, z) && C.under(x, y + 0.6, z)) return 1; return 0; };
  let floors = 0;
  for (let k = 0; k < L.floor.length; k += 13) {
    const x = L.x0 + (k % L.w) + 0.5, z = L.z0 + Math.floor(k / L.w) + 0.5;
    assert.equal(L.floor[k], C.inBox(x, z, 0.5) ? slow(x, z) : 0, `at ${x}, ${z}`);
    floors += L.floor[k];
  }
  assert.ok(floors > 100, 'there are caves');
});

test('made a little at a time it ends up the same', () => {
  const all = buildAutomap(world).cave, L = buildAutomap(world, {}, null, true).cave;
  assert.ok(L.work && !L.floor.includes(1), 'nothing yet');
  let n = 0; while (L.work) { L.work(5); n++; }
  assert.ok(n > 2, 'in several goes');
  assert.deepEqual(L.floor, all.floor);
  assert.deepEqual(L.rgb, all.rgb);
});

test('each metre of land gets the commonest paint round it, also where a patch ends', () => {
  const n = 40, H = new Float32Array(n * n).fill(2), colors = new Float32Array(n * n * 3), GRASS = [112, 176, 80], SAND = [208, 208, 144], ROCK = [144, 144, 144];
  const of = (i, j) => (j > 25 ? ROCK : i > 17 + (j % 3) ? SAND : GRASS), at = (i, j) => (i === 5 && j === 5 ? SAND : of(i, j));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { colors.set(at(i, j), (j * n + i) * 3); if (i < 3 && j < 9) H[j * n + i] = -1; }
  const { rgb } = buildAutomap({ terrain: { n, cs: 1, x0: 0, z0: 0, heights: H, waterLevel: 0 } }, { colors }), hex = (i, j) => rgb.slice((j * n + i) * 3, (j * n + i) * 3 + 3).join();
  const look = new Map([[GRASS, hex(10, 12)], [SAND, hex(30, 12)], [ROCK, hex(20, 35)]]), wet = hex(0, 0);
  assert.equal(new Set([...look.values(), wet]).size, 4, 'four colours');
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (H[j * n + i] < 0) { assert.equal(hex(i, j), wet); continue; }
    const count = new Map([[GRASS, 0], [SAND, 0], [ROCK, 0]]);
    for (let b = j - 2; b <= j + 2; b++) for (let a = i - 2; a <= i + 2; a++) if (a >= 0 && b >= 0 && a < n && b < n && H[b * n + a] >= 0) count.set(at(a, b), count.get(at(a, b)) + 1);
    const most = Math.max(...count.values()), can = [...count].filter(([, c]) => c === most).map(([p]) => look.get(p));
    assert.ok(can.includes(hex(i, j)), `at ${i}, ${j}`);
  }
});

// L254: signs for temples, banks and shops on the big map
const { Automap } = game['app/game/automap.js'];
const mapWith = (signs, { pins = [], places = [], pos = { x: 50, z: 50 }, seen = () => 0 } = {}) => Object.assign(new Automap(), {
  signs: () => signs, pins: () => pins, places, cur: { pos, map: { x0: 0, z0: 0 }, surf: { w: 50, h: 50, seen: Uint8Array.from({ length: 2500 }, (_, k) => seen(k)) } },
});
const at = (M, scale = 2) => M.signsAt(scale, 50, 50, 400, 400);

test('a sign stands on its spot, and moves aside for the gold mark, a name and you', () => {
  const bank = { x: 80, z: 80, kind: 'bank' }, spot = { kind: 'bank', px: 260, pz: 260, been: false };
  assert.deepEqual(at(mapWith([bank])), [spot]);
  assert.equal(at(mapWith([bank], { seen: () => 1 }))[0].been, true);
  for (const o of [{ pins: [{ x: 80, z: 81, kind: 'step' }] }, { pins: [{ x: 80, z: 80, kind: 'step' }] }, { places: [{ name: 'Carlin', x: 80, z: 81 }] }, { pos: { x: 80, z: 81 } }]) {
    const [g] = at(mapWith([bank], o)), what = JSON.stringify(o);
    assert.ok(g, what);
    assert.ok(g.pz <= 262 - 14 || Math.abs(g.px - 260) >= 14, what + ' ' + JSON.stringify(g));
  }
});

test('no two signs lie on each other, shops side by side get one, and the temple comes first where it is tight', () => {
  const town = [[0, 'shop'], [4, 'shop'], [6, 'bank'], [9, 'temple'], [30, 'shop']].map(([d, kind]) => ({ x: 80 + d, z: 80, kind }));
  for (const scale of [1, 2, 3, 4, 6]) {
    const got = at(mapWith(town), scale);
    for (const a of got) for (const b of got) assert.ok(a === b || Math.abs(a.px - b.px) >= 16 || Math.abs(a.pz - b.pz) >= 16, `scale ${scale}`);
    if (scale < 5) assert.ok(got.some((g) => g.kind === 'temple') && got.some((g) => g.kind === 'bank'), `scale ${scale}`);
  }
  assert.equal(at(mapWith(town)).filter((g) => g.kind === 'shop').length, 2);
  assert.deepEqual(at(mapWith([{ x: 900, z: 80, kind: 'bank' }])), [], 'off the map');
});
