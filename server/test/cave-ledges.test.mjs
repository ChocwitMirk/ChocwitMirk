// F91: where a cave's roof hangs just over your head, every shot, spell and rune was refused with "Something is in the way":
// the game took the mountain above you for land in between. The rock itself must go on stopping them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu', 'newisland'] });
const { boltReaches, clearShot } = game['app/sim/combat-rules.js'];
const EYE = 1.4;

/** places to stand in an area's caves, with the height of the roof over your feet */
function* spots(area, step) {
  const W = world.get(area).world, C = W.caves, { min, max } = C.box;
  for (let x = min[0]; x < max[0]; x += step) for (let z = min[2]; z < max[2]; z += step) {
    for (let y = W.terrainHeight(x, z) - 1, i = 0; i < 14 && y > min[1]; i++) {
      const f = C.floorBelow(x, z, y, 12);
      if (f === null || f === -Infinity) { y -= 12; continue; }
      const roof = C.ceilingAbove(x, z, f + 0.05);
      if (roof !== null && roof - f >= 1.5) yield { x, y: f, z, room: roof - f };
      y = f - 0.7;
    }
  }
}

test('from the two ledges on Kyra where a mage could do nothing (F70)', () => {
  const hid = (a, b) => world.hidden('newisland', a, b);
  for (const [P, r] of [
    [{ x: -422.106, y: 3.266, z: 183.575 }, { x: -420.9, y: 1.6, z: 184.3, height: 3.5, radius: 1 }],     // a Dragon Lord, 1.4 m away
    [{ x: 276.35, y: 43.02, z: -149.05 }, { x: 273.9, y: 41.5, z: -148.6, height: 2.2, radius: 0.9 }],    // a Wyrm
  ]) {
    assert.ok(boltReaches(hid, P, r), JSON.stringify(P));
    assert.ok(clearShot(hid, P, r), 'arrows too');
  }
});

test('under every low roof you can shoot at what stands in the open beside you', () => {
  for (const area of ['newisland', 'lootalulu']) {
    const W = world.get(area).world;
    let low = 0;
    for (const p of spots(area, 2.3)) {
      if (p.room >= 1.9) continue;
      const a = { x: p.x, y: p.y + EYE, z: p.z };
      for (const [dx, dz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) {
        const b = { x: p.x + dx, y: a.y - 0.4, z: p.z + dz };
        if (W.raycast([a.x, a.y, a.z], [dx, -0.4, dz].map((v) => v / Math.hypot(1.2, 0.4)), 2) < 2) continue;   // rock or a thing there
        low++;
        assert.ok(!world.hidden(area, a, b), `${area} ${JSON.stringify(p)}`);
      }
    }
    assert.ok(low > 20, `${area}: ${low} looked at`);
  }
});

test('the rock between two places in the caves still stops everything', () => {
  for (const area of ['newisland', 'lootalulu']) {
    const C = world.get(area).world.caves, all = [...spots(area, 2.3)];
    let walls = 0;
    for (const p of all) for (const q of all) {
      if (p === q || Math.abs(p.x - q.x) > 7 || Math.abs(p.z - q.z) > 7 || Math.abs(p.y - q.y) > 6) continue;
      const a = { x: p.x, y: p.y + EYE, z: p.z }, b = { x: q.x, y: q.y + 1, z: q.z };
      let rock = 0;
      for (let t = 0.05; t < 1; t += 0.05) if (C.solid(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t)) rock++;
      if (rock < 4) continue;   // only what is plainly rock
      walls++;
      assert.ok(world.hidden(area, a, b), `${area} ${JSON.stringify([p, q])}`);
    }
    assert.ok(walls > 100, `${area}: ${walls} looked at`);
  }
});

test('outside, a hill is still in the way, also above a cave', () => {
  for (const area of ['newisland', 'lootalulu']) {
    const W = world.get(area).world, { min, max } = W.caves.box;
    let hills = 0;
    for (let x = min[0]; x < max[0]; x += 7) for (let z = min[2]; z < max[2]; z += 7) for (const [dx, dz] of [[9, 0], [0, 9]]) {
      const a = { x, y: W.terrainHeight(x, z) + EYE, z }, b = { x: x + dx, y: W.terrainHeight(x + dx, z + dz) + 1, z: z + dz };
      const len = Math.hypot(dx, b.y - a.y, dz);
      let over = false;
      for (let t = 1; t < len; t++) if (W.terrainHeight(x + dx * t / len, z + dz * t / len) > a.y + (b.y - a.y) * t / len) over = true;
      if (!over) continue;
      hills++;
      assert.ok(world.hidden(area, a, b), `${area} ${x} ${z}`);
    }
    assert.ok(hills > 20, `${area}: ${hills} looked at`);
  }
});
