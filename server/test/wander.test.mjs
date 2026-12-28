// Bodies of the game's own run, jump, roll and swim over every map, and the server must let them (tools/wander.mjs). A refusal is a player pulled back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { wander } from '../tools/wander.mjs';

const game = loadGameModules().modules, { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const keys = ['island', 'rookgaard', 'lootalulu', 'newisland', 'homestead'], world = await createWorld({ game, startArea: 'island', keys });
const cm = (v) => Math.round(v * 100) / 100;

test('swimming along the edge of where you may swim, nobody is pulled back', () => {
  const w = world.get('homestead').world, zone = w.swimZones[0], out = [];
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12, b = new Controller(w, MOVE), x = zone.x + Math.sin(a) * (zone.r - 1), z = zone.z + Math.cos(a) * (zone.r - 1);
    if (!w.isDeepWater(x, z, -0.95)) continue;
    b.reset({ x, y: -0.95, z }, 0);
    let from = { x: cm(x), y: -0.95, z: cm(z) };
    for (let i = 1; i <= 60 * 12; i++) {
      const way = a + (k % 2 ? 1 : -1) * 1.2 + i / 400;
      b.step({ moveX: Math.sin(way), moveZ: Math.cos(way), gait: 'sprint' }, 1 / 60);
      if (i % 4) continue;
      const to = { x: cm(b.pos.x), y: cm(b.pos.y), z: cm(b.pos.z) }, why = world.step('homestead', from, to);
      if (why) out.push([why, from, to]);
      from = to;
    }
  }
  assert.deepEqual(out, []);
  const far = { x: zone.x, y: -0.95, z: zone.z + zone.r }, off = { ...far, z: far.z + 0.3 };
  assert.equal(world.step('homestead', far, off), 'water', 'and further out is still no place to swim');
});

for (const area of keys) test(`${area}: whoever runs, jumps and swims about is not pulled back`, () => {
  const { out, moves } = wander({ game, world, area, bodies: 60, seconds: 20, seed: 2 });
  assert.ok(moves > 15000);
  assert.equal(out.length, 0, out.slice(0, 5).map((o) => `${o.why}, ${o.doing}: ${o.from} -> ${o.to}`).join('; '));
});

// L142
const roofed = (rise) => {   // a slope up toward +x between two walls, under a roof that hangs level
  const w = new (game['app/sim/world.js'].World)(), n = 65, heights = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) heights[j * n + i] = Math.max(0, (i - 32) * rise);
  w.setTerrain({ heights, n, x0: -32, z0: -32, cs: 1, waterLevel: -1000, seaLimit: -Infinity });
  w.addBox(-4, 2.1, -3, 12, 2.5, 3, { tag: 'editor' });
  w.addBox(-4, 0, 1.5, 12, 5, 1.7, { tag: 'editor' }); w.addBox(-4, 0, -1.7, 12, 5, -1.5, { tag: 'editor' });
  return w;
};
test('where the ground rises under a low roof, you stop, and are not pushed out through the wall', () => {
  for (const rise of [0.1, 0.3, 0.6]) for (const side of [0, 0.4, -0.4, 1]) for (const jump of [false, true]) {
    const b = new Controller(roofed(rise), MOVE); b.reset({ x: -2, y: 0, z: 0 }, 0);
    for (let i = 0; i < 300; i++) {
      const { x, z } = b.pos;
      b.step({ moveX: Math.cos(side), moveZ: Math.sin(side), gait: 'sprint', jumpPressed: jump && i % 40 === 9, jumpHeld: true }, 1 / 60);
      const at = `rise ${rise}, side ${side}, jump ${jump}, step ${i}: ${JSON.stringify(b.pos)}`;
      assert.ok(Math.hypot(b.pos.x - x, b.pos.z - z) < 0.25, 'pushed ' + at);
      assert.ok(Math.abs(b.pos.z) < 1.25 && b.pos.y > -0.05, 'outside ' + at);
    }
    for (let i = 0; i < 120; i++) b.step({ moveX: -1, moveZ: 0, gait: 'run' }, 1 / 60);
    assert.ok(b.pos.x < 0, 'and you can walk back out');
  }
});

test('pressed against a wall you may go along it and away from it, never into it', () => {
  const w = world.get('homestead').world, y = 200; w.addBox(0, y, 0, 6, y + 3, 0.2, { tag: 'editor' });
  const at = (x, z) => ({ x, y, z }), go = (a, b) => world.step('homestead', a, b);
  assert.equal(go(at(3, 0.5), at(3, 0.32)), null, 'a little nearer than half a body');
  assert.equal(go(at(3, 0.32), at(3.4, 0.32)), null, 'along it');
  assert.equal(go(at(3, 0.32), at(3, 0.6)), null, 'away from it');
  for (const z of [0.28, 0.1, -0.2, -0.5]) assert.equal(go(at(3, 0.32), at(3, z)), 'wall', 'into it, to ' + z);
  w.addBox(0, y, 0.44, 6, y + 3, 0.6, { tag: 'editor' });
  assert.equal(go(at(-0.6, 0.32), at(1, 0.32)), 'wall', 'and a slit between two walls stays closed');
});

for (const area of ['island', 'rookgaard']) test(`${area}: nor on the walks that used to end in a pull back`, () => {   // climbing out after a jump, off a rock, under a low roof
  const { out } = wander({ game, world, area, bodies: 150, seconds: 20, seed: 4 });
  assert.equal(out.length, 0, out.slice(0, 5).map((o) => `${o.why}, ${o.doing}: ${o.from} -> ${o.to}`).join('; '));
});

// L143
const plain = () => { const w = new (game['app/sim/world.js'].World)(), n = 65; w.setTerrain({ heights: new Float32Array(n * n), n, x0: -32, z0: -32, cs: 1, waterLevel: -1000, seaLimit: -Infinity }); return w; };
const dice = (q) => () => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const own = (key, w) => { world.areas.set(key, { ...world.get('homestead'), key, name: key, world: w, rides: [], jumps: [], trips: [], levels: null, spawn: { x: 0, y: 0, z: 0 } }); return key; };

test('a closed room stays closed, in and out, whatever small moves somebody sends', () => {
  let tried = 0;
  for (const [thick, high, y0] of [[0.2, 3, 0], [0.3, 2.5, 0], [0.2, 3, -0.5], [1, 1.75, 0], [2, 1.6, -1], [0.3, 2, 0.9]]) {
    const w = plain(), R = 2, o = R + thick, wall = (a, b, c, d) => {
      w.addBox(a, y0, b, c, high, d, { tag: 'editor' });
      w.addBox(a, 0, b, c, 0.35, d, { tag: 'editor' });              // and a skirting board in it
    };
    wall(-o, -o, o, -R); wall(-o, R, o, o); wall(-o, -R, -R, R); wall(R, -R, o, R);
    const area = own('room', w);
    for (let k = 0; k < 40; k++) {
      const rnd = dice(k * 977 + 1), into = k % 2, side = k % 4 < 2 ? 1 : -1, out = (p) => Math.max(Math.abs(p.x), Math.abs(p.z)) > (into ? R : o);
      let at = { x: side * (into ? o + 0.4 : R - 0.4), y: 0, z: 0 };
      for (let i = 0; i < 400; i++) {
        const to = { x: at.x + (rnd() - 0.5) * 1.2 * rnd(), y: rnd() < 0.5 ? 0 : rnd() * 1.29, z: at.z + (rnd() - 0.5) * 1.2 * rnd() }; tried++;
        if (rnd() < 0.5) to.x = at.x + (into ? -1 : 1) * Math.sign(at.x) * rnd() * 0.6;
        if (world.step(area, at, to) === null) at = to;
        const solid = Math.max(Math.abs(at.x), Math.abs(at.z)) > R + 0.02 && Math.max(Math.abs(at.x), Math.abs(at.z)) < o - 0.02;
        assert.ok(!solid && out(at) === !!into, `${into ? 'in' : 'out'}, wall ${thick} thick and ${high} high, move ${i}: ${JSON.stringify(at)}`);
      }
    }
  }
  assert.ok(tried > 90000);
});

test('among walls, doorways, crates, sills, beams and stairs nobody is pulled back', () => {
  for (let seed = 1; seed <= 4; seed++) {
    const w = plain(), rnd = dice(seed), box = (x, y, z, dx, dy, dz) => w.addBox(x, y, z, x + dx, y + dy, z + dz, { tag: 'editor' });
    for (let i = -28; i < 28; i += 7) for (let j = -28; j < 28; j += 7) {
      const t = 0.2 + rnd() * 0.2, L = 5, d = 1 + rnd() * 2;
      box(i, 0, j, L, 3, t); box(i, 0, j, t, 3, L); box(i, 0, j + L, d, 3, t); box(i + d + 1.1, 0, j + L, L - d - 1.1, 3, t); box(i + d, 2.1, j + L, 1.1, 0.9, t);   // a room with a doorway
      box(i + L, 0, j, t, 0.3 + rnd() * 0.9, L); box(i + L, 2.2, j, t, 0.8, L);                                                                                     // a sill with a beam over it
      for (let k = 0; k < 5; k++) box(i + 0.5 + rnd() * 3.5, 0, j + 0.5 + rnd() * 3.5, 0.3 + rnd(), 0.2 + rnd() * 1.3, 0.3 + rnd());                                // crates
      for (let k = 0; k < 6; k++) box(i + L + 0.3 + k * 0.25, 0, j + 1, 0.25, (k + 1) * 0.35, 1.2);                                                               // steps
    }
    for (const hz of [15, 6]) {
      const { out, moves } = wander({ game, world, area: own('houses', w), bodies: 60, seconds: 20, seed, hz });
      assert.ok(moves > 5000);
      assert.equal(out.length, 0, `seed ${seed}, ${hz} a second: ${out.length} of ${moves}: ` + out.slice(0, 5).map((o) => `${o.why}, ${o.doing}: ${o.from} -> ${o.to}`).join('; '));
    }
  }
});
