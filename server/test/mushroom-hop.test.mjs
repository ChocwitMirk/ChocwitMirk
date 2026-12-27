// Springy mushrooms (updateBouncers in the game's main script) throw you higher than a jump: the server lets you, and nobody flies by them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { checkMove } from '../src/players.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, startArea: 'island', keys: ['island', 'lootalulu', 'homestead'] }), ctx = { game, world };
const M = game['app/sim/config.js'].MOVE, page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const body = (area, x, y, z) => ({ area, character: { level: 3, vocation: 'none', look: {}, data: {} }, topSpeed: 7, topLevel: 3, pos: { x, y, z, yaw: 0 }, motion: { at: 0, since: 0, budget: 5, groundY: y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 } });

/** run onto a mushroom, hop on it a few times and off again, sending `hz` moves a second. Returns the refusals */
function hop(area, b, hz, hops, phase) {
  const w = world.get(area).world, ground = (z) => w.groundUnder(b.x, z, 0.3, b.top + 0.4).h, z0 = b.z - 1.2, s = body(area, b.x, ground(z0), z0), out = [];
  let y = s.pos.y, z = z0, vy = M.jumpSpeed, n = 0, next = phase / hz;
  for (let t = 0; t < 8; t += 1 / 60) {
    if (z < b.z || n >= hops) z += 2.6 / 60;
    vy -= (vy > 0 ? M.gravityUp : M.gravityDown) / 60; y += vy / 60;
    if (vy < -0.8 && Math.abs(z - b.z) < b.r + 0.15 && y < b.top + 0.25 && y > b.top - 0.45) { y = b.top + 0.02; vy = b.power; n++; }
    const g = ground(z); if (y <= g) { y = g; vy = 0; if (!n) vy = M.jumpSpeed; }
    if (t >= next) { next += 1 / hz; const why = checkMove(ctx, s, { area, x: b.x, y, z, yaw: 0 }, t * 1000); if (why) out.push(why); }
    if (z > b.z + 3) break;
  }
  return { out, n };
}

test('hopping on springy mushrooms is never pulled back', () => {
  assert.ok(page.includes('ctrl.vel.y = b.power') && page.includes('Math.hypot(b.x - P.x, b.z - P.z) < b.r + 0.15'), 'the page still throws you up like this');
  let tried = 0, flying = 0;
  for (const area of ['island', 'lootalulu', 'homestead']) for (const b of world.get(area).world.bouncers) for (const hz of [6, 10, 20]) for (const phase of [0, 0.5]) {
    const { out, n } = hop(area, b, hz, 4, phase); if (n < 2) continue;
    tried++; if (out.includes('flying')) flying++;
  }
  assert.ok(tried > 300, `${tried} runs`);
  assert.equal(flying, 0, `${flying} of ${tried} runs pulled back`);
});

test('a mushroom is no way to fly', () => {
  const b = world.get('island').world.bouncers[0], up = (dx, high) => {
    const s = body('island', b.x + dx, b.top, b.z); let top = -Infinity;
    for (let t = 0; t < 6000; t += 100) { const y = Math.min(b.top + high, s.pos.y + 0.5); if (!checkMove(ctx, s, { area: 'island', x: b.x + dx, y, z: b.z, yaw: 0 }, t)) top = Math.max(top, y); }
    return top - b.top;
  };
  assert.ok(up(0, 8) < 2.4, 'no higher than it throws you');
  // off to the side, up there: refused before long
  const s = body('island', b.x, b.top, b.z); let refused = 0;
  for (let t = 0, x = b.x; t < 5000; t += 100) { x += 0.3; if (checkMove(ctx, s, { area: 'island', x, y: Math.min(b.top + 1.9, s.pos.y + 0.6), z: b.z, yaw: 0 }, t)) refused++; }
  assert.ok(refused > 5, 'nobody glides away from it');
});
