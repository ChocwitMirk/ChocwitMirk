// L146: what moves you other than your own feet (tools/page-moves.mjs, the page's own code) and the server's check of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { checkMove } from '../src/players.mjs';
import { pageMoves } from '../tools/page-moves.mjs';
import { wander } from '../tools/wander.mjs';

const game = loadGameModules().modules, { Controller, outOfWorldY } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const world = await createWorld({ game, startArea: 'island', keys: ['island', 'rookgaard', 'lootalulu', 'newisland', 'homestead'] });
const body = (area, p, more = {}) => ({ area, character: { level: 30, vocation: 'knight', look: {}, data: {} }, topLevel: -1, pos: { ...p, yaw: 0 },
  motion: { at: 0, since: 0, budget: 5, groundY: p.y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 }, ...more });
const go = (area, from, to, more, ctx) => checkMove({ game, world, ...ctx }, body(area, from, more), { area, ...to, yaw: 0 }, 1000 / 15);
const P = (x, y, z) => ({ x, y, z });

for (const [area, only, what] of [['lootalulu', 'cart', 'cart'], ['newisland', 'turtle', 'turtle'], ['rookgaard', 'ladder', 'ladder'], ['newisland', 'hole', 'down a hole'], ['island', 'mushroom', 'mushroom']])
  test(`${area}: nobody is pulled back who starts at a ${only}`, () => {
    const { out, used } = wander({ game, world, area, only, bodies: only === 'cart' ? 160 : 60, seconds: only === 'cart' ? 8 : 20, seed: 6 });
    assert.ok(used[what] >= 5, `they use it: ${JSON.stringify(used)}`);
    assert.ok(used.mount > 5 && used.levitate > 5, 'and mounts and Levitate');
    assert.equal(out.length, 0, out.slice(0, 5).map((o) => `${o.why}, ${o.doing}: ${o.from} -> ${o.to}`).join('; '));
  });

test('into a cave and up its stairs at full speed: the last place the server heard may be metres off', () => {
  assert.equal(go('newisland', P(335.09, 1.59, 20.32), P(288.99, 11.58, -4.23)), null, 'down, 4.5 m from the middle of the mouth');
  assert.equal(go('lootalulu', P(72.18, 21.61, 57.06), P(48.61, 35, 30.26)), null, 'up, 3 m from the stairs');
  assert.ok(go('newisland', P(336, 1.6, 24), P(288.99, 11.58, -4.23)), 'but not from 8 m');
});

test('who fell out of the world comes back at the start, and nobody else does', () => {
  const w = world.get('rookgaard').world, end = outOfWorldY(w, MOVE.respawnY), s = w.spawnPoint || P(0, 0, 2), home = P(s.x, s.y || 0, s.z);
  assert.equal(go('rookgaard', P(2000, end + 2, 2000), home), null, 'falling, with nothing below');
  assert.ok(go('rookgaard', P(2000, end + 2, 2000), P(home.x + 40, home.y, home.z)), 'only to the start');
  assert.ok(go('rookgaard', P(home.x + 80, home.y, home.z), home), 'not from up here');
});

test('back at the start you stand on the ground, on every island (L205)', () => {
  for (const area of ['rookgaard', 'island', 'lootalulu', 'newisland', 'homestead']) {
    const w = world.get(area).world, end = outOfWorldY(w, MOVE.respawnY), b = new Controller(w, MOVE); let fell = 0;
    b.reset(P(5000, end + 1, 5000), 0);   // nothing below
    for (let i = 0; i < 600; i++) { b.step({ moveX: 0, moveZ: 0, gait: 'run' }, 1 / 60); fell += b.events.splice(0).filter((e) => e.type === 'respawn').length; }
    const s = world.spawnPoint(area), away = Math.hypot(b.pos.x - s.x, b.pos.z - s.z);
    assert.deepEqual([area, fell, b.grounded], [area, 1, true]);
    if (area !== 'rookgaard') assert.ok(away < 3, `${area}: ${away} m from its start`);
    assert.equal(go(area, P(5000, end + 2, 5000), P(b.pos.x, b.pos.y, b.pos.z)), null, `${area}: the server agrees`);
  }
});

test('levitating may cross deep water, but not a wall of runes', () => {
  const from = P(15.08, 0.76, -282.14), to = P(14.94, 0.76, -282.04), lev = { levitate: { until: 5000, ...from } };
  assert.equal(go('island', from, to), 'water');
  assert.equal(go('island', from, to, lev), null);
  assert.equal(go('island', from, to, lev, { wallAt: (area, x) => x < 15 }), 'wall');
});

test('climbing on a turtle from the water', () => {
  assert.equal(go('newisland', P(374.22, -1.1, -214.62), P(373.89, -0.56, -214.94)), null);
});

const flat = () => { const x = 0, z = 0, y = 300, w = world.get('homestead').world; w.addBox(-6, y - 1, -6, 6, y, 6, { tag: 'editor' }); return { w, x, y, z }; };
const rider = (at) => {
  let t = 100; const M = pageMoves({ game, world, area: 'homestead', now: () => (t += 1 / 60), rnd: () => 0.5 }), b = new Controller(world.get('homestead').world, MOVE);
  b.reset(at, 0); M.ctrl = b; M.reset(); assert.ok(M.mount({ ...at, yaw: 0 }, 1.4), 'you climb on');
  const step = (input = {}) => { M.step({ moveX: 0, moveZ: 0, gait: 'run', ...input }, 1 / 60); M.frame(1 / 60); };
  for (let i = 0; i < 10; i++) step();
  return { M, b, step };
};
test('getting off beside a thin wall, you stay on your side of it', () => {
  const { w, y } = flat(); w.addBox(-0.45, y, -2, -0.4, y + 3, 2, { tag: 'editor' }); w.addBox(0.4, y, -2, 0.45, y + 3, 2, { tag: 'editor' });
  const { M, b } = rider(P(0, y, 0));
  M.dismount();
  assert.ok(Math.abs(b.pos.x) < 0.4, `at ${JSON.stringify(b.pos)}`);
});
test('getting off in the middle of a jump, you cannot jump again in the air', () => {
  const y = 300, { M, b, step } = rider(P(-3, y, -3.5));
  step({ jumpPressed: true, jumpHeld: true }); for (let i = 0; i < 12; i++) step({ jumpHeld: true });
  assert.ok(b.pos.y > y + 0.5, 'in the air');
  M.dismount(); const from = b.pos.y; let top = from;
  for (let i = 0; i < 20; i++) { step({ jumpPressed: i === 0, jumpHeld: true }); top = Math.max(top, b.pos.y); }
  assert.ok(top < from + 0.1, `up another ${(top - from).toFixed(2)} m`);
});
