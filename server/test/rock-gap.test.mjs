// L211: a pocket between the big rocks on the Home Island, 3 metres deep, that hardly anybody got out of. The Cliff Rock on its east side now lies 2 metres farther off, so one walks out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { arrival } from '../src/players.mjs';

const game = loadGameModules().modules, { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'], { resumeSpot } = game['app/game/zones.js'];
const world = await createWorld({ game, startArea: 'island', keys: ['island'] }), w = world.get('island').world;
/** does somebody who runs, or runs and jumps, get 4 metres away? */
const leaves = (x, y, z) => { for (let k = 0; k < 24; k++) { const b = new Controller(w, MOVE), a = k / 12 * Math.PI * 2; b.probing = true; b.reset({ x, y: y + 0.02, z }, a); for (let t = 0; t < 120; t++) { b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'sprint', jumpPressed: k >= 12 && t % 20 === 4, jumpHeld: true }, 1 / 60); if (Math.hypot(b.pos.x - x, b.pos.z - z) > 4) return true; } } return false; };

test('from everywhere between and on these rocks one gets away', () => {
  let n = 0, low = 0;
  for (let x = -35; x <= -21; x += 0.25) for (let z = -97; z <= -86; z += 0.25) {
    const y = w.surfaceAt(x, z, 99).h; if (world.blocked('island', x, y + 0.02, z, { r: 0.28 })) continue;
    n++; if (y < 34 && x < -30) low++; assert.ok(leaves(x, y, z), `${x}, ${y}, ${z}`);
  }
  assert.ok(n > 900 && low > 50, `${n}, ${low}`);
});

// alone, one comes back on the nearest flat spot: since L214 that is up to 1.5 metres away, as the ground there is no longer hidden under a wall of air
test('whoever left the game down there is still there, and can walk away now, on a server and alone', () => {
  for (const [x, y, z] of [[-32.72, 34.12, -91.15], [-32, 33.47, -92.5], [-31, 33.47, -90.5], [-31, 33.47, -92]]) {
    const p = arrival({ world, game }, { area: 'island', x, y, z, data: {} }); assert.ok(Math.hypot(p.x - x, p.z - z) < 0.01 && leaves(p.x, p.y, p.z), `online ${x}, ${z}: ${JSON.stringify(p)}`);
    const s = resumeSpot(w, { x, y, z }, 'island'); assert.ok(s && Math.hypot(s.x - x, s.z - z) < 2 && leaves(s.x, s.y, s.z), `alone ${x}, ${z}: ${JSON.stringify(s)}`);
  }
});
