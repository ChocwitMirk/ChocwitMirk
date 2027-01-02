// M38: where a cave's wall bends over into its roof one could walk up into the rock (Lootalulu, 116, 190). With your middle in the rock you no longer
// counted as in a cave, so near the sea's level the game took you for somebody in the water, and lifted you up through the roof onto the land.
// `node tools/edges.mjs --area lootalulu --kind cave` told of bodies under the ground there. Measured on every map: handoff/M38.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const world = await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu'] }), w = world.get('lootalulu').world, C = w.caves;

/** bodies that run and jump about in that cave: how many got into the rock, came out on the land, or had to be fetched out of a pit */
function run(bodies, old) {
  let s = 7920; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, got = { rock: 0, land: 0, pit: 0 };
  for (let n = 0; n < bodies;) {
    const x = 116 + (rnd() * 2 - 1) * 12, z = 189 + (rnd() * 2 - 1) * 8, y = C.inBox(x, z) ? C.floorBelow(x, z, -rnd() * 8, 8) : NaN;
    if (!Number.isFinite(y) || !C.under(x, y + 1.2, z) || world.blocked('lootalulu', x, y + 0.02, z, { r: 0.3 })) continue;
    const b = new Controller(w, MOVE); b.reset({ x, y: y + 0.02, z }, 0); n++; let a = rnd() * 7, rock = 0, pit = 0;
    if (old) { b.inCaveRock = () => false; b.slipDown = () => {}; b.inCave = () => C.under(b.pos.x, b.pos.y + 0.9, b.pos.z); }      // as it was
    for (let i = 0; i < 300; i++) {
      if (i % 50 === 49) a += (rnd() - 0.5) * 4;
      b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'sprint', jumpPressed: rnd() < 0.03, jumpHeld: true, dodgePressed: false }, 1 / 60);
      const p = b.pos, land = w.terrainHeight(p.x, p.z); if (b.climbOut?.pit) pit = 1;
      if (p.y > land - 0.3) { got.land++; break; }
      if (C.solid(p.x, p.y + 0.9, p.z)) rock++;
    }
    if (rock > 10) got.rock++; got.pit += pit;
  }
  return got;
}

test('nobody gets into the rock of the roof, or through it onto the land', () => {
  const was = run(250, true), is = run(250, false);
  assert.ok(was.rock >= 3 && was.land >= 3, `before it happened here: ${JSON.stringify(was)}`);
  assert.equal(is.rock, 0); assert.equal(is.land, 0); assert.ok(is.pit <= 5, `and hardly anybody is held there: ${is.pit}`);
});

test('whoever was saved in that rock still gets out of it', () => {
  for (const [x, y, z] of [[117.05, 1.58, 189.22], [116.95, 1.55, 189.36], [116.46, 1.37, 189.72], [113.88, 1.41, 191.71]]) {
    let out = false;
    for (let k = 0; k < 16 && !out; k++) {
      const b = new Controller(w, MOVE), a = k * Math.PI / 8; b.reset({ x, y, z }, 0);
      for (let i = 0; i < 240 && !out; i++) { b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'run', jumpPressed: i % 30 === 9, jumpHeld: true }, 1 / 60); out = Math.hypot(b.pos.x - x, b.pos.z - z) > 1.5 && !b.inCaveRock(b.pos.x, b.pos.y, b.pos.z); }
    }
    assert.ok(out, `${x}, ${y}, ${z}`);
  }
});

test('with your waist at a slanting wall below the level of the sea you are in the cave, not in the water', () => {
  const b = new Controller(w, MOVE); let n = 0;
  for (let x = 105; x < 120; x += 0.4) for (let z = 183; z < 193; z += 0.4) {
    const y = C.floorBelow(x, z, 0, 6); if (!Number.isFinite(y) || y > 0 || !C.under(x, y + 0.2, z) || !C.solid(x, y + 0.9, z)) continue;
    n++; b.reset({ x, y, z }, 0); assert.ok(b.inCave()); assert.equal(b.waterHere(), C.waterAt(x, z));
  }
  assert.ok(n > 3, `such places: ${n}`);
});
