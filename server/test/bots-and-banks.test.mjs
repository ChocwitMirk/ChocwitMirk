// L117: a player climbing out of the water isn't pulled back, and the bots know the houses players built.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { checkMove } from '../src/players.mjs';
import { createWorld } from '../src/world/index.mjs';
import { Houses } from '../tools/bots/houses.mjs';
import { house } from '../tools/months.mjs';
import { loadTest } from '../tools/bots/index.mjs';

const game = loadGameModules().modules, { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const world = await createWorld({ game, startArea: 'island', keys: ['island'] }), W = world.get('island').world;
const swim = (x, z) => W.waterAt(x, z) - 0.8;

/** the game's own body and the server's check, side by side, as a page and a server are */
function player({ x, y, z }) {
  const ctx = { game, world, tick: { now: 100000 }, players: new Map() }, body = new Controller(W, MOVE);
  body.reset({ x, y, z }, 0);
  const s = { area: 'island', pos: { x, y, z, yaw: 0 }, character: { id: 1, data: {} }, buffs: {}, motion: { at: 100000, since: 0, budget: 5, groundY: y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 } };
  const ask = (p, ms = 67) => { ctx.tick.now += ms; return checkMove(ctx, s, { area: 'island', yaw: 0, ...p }, ctx.tick.now); };
  const walk = (dir, seconds) => {
    const why = [];
    let climbed = false;
    for (let i = 0; i < seconds * 15; i++) {
      for (let k = 0; k < 4; k++) body.step({ moveX: Math.sin(dir), moveZ: Math.cos(dir), gait: 'run', jumpPressed: false, jumpHeld: false }, 1 / 60);
      climbed ||= !!body.climbOut;
      const w = ask({ x: body.pos.x, y: body.pos.y, z: body.pos.z });
      if (w) { why.push(w); body.reset({ ...s.pos }, body.facing); }
    }
    return { why, climbed };
  };
  return { s, body, ask, walk };
}

test('climbing out of the water onto a steep bank is never corrected', () => {
  let climbs = 0;
  for (const [x, z] of [[42, -336], [36, -123], [-72, 87], [18, -282]]) for (let i = 0; i < 12; i++) {
    const p = player({ x, y: Math.max(W.terrainHeight(x, z), swim(x, z)), z }), { why, climbed } = p.walk(i / 12 * Math.PI * 2, 6);
    assert.deepEqual(why, [], `from ${x}, ${z}, way ${i}`);
    climbs += climbed;
  }
  assert.ok(climbs >= 20, `${climbs} climbs`);
});

test('the way out of the water is no way to fly, to pass a wall or to be quicker', () => {
  // a place from where the page would bring you ashore
  let from, to;
  for (let i = 0; i < 48 && !to; i++) {
    const p = player({ x: 42, y: swim(42, -336), z: -336 }), dir = i / 48 * Math.PI * 2;
    for (let k = 0; k < 360 && !p.body.climbOut; k++) p.body.step({ moveX: Math.sin(dir), moveZ: Math.cos(dir), gait: 'run' }, 1 / 60);
    if (p.body.climbOut && p.body.climbOut.to.y - p.body.climbOut.from.y > 2) ({ from, to } = p.body.climbOut);
  }
  assert.ok(to, 'a bank to climb');
  const start = () => { const p = player(from); for (let i = 0; i < 8; i++) assert.equal(p.ask(from), null); return p; };
  const up = (h) => ({ ...from, y: from.y + h }), rise = to.y - from.y;
  let p = start();
  for (let i = 1; i <= 10; i++) assert.equal(p.ask(up(rise * i / 10)), null, `up, ${i}`);
  assert.equal(p.ask(to, 1000), null, 'over the top');
  p = start(); assert.ok(p.ask(up(rise + 3)), 'higher than the bank');
  p = start(); assert.ok(p.ask({ x: from.x - (to.x - from.x) * 4, y: to.y, z: from.z - (to.z - from.z) * 4 }), 'the other way');
  p = start(); assert.ok(p.ask({ x: from.x + (to.x - from.x) * 8, y: to.y, z: from.z + (to.z - from.z) * 8 }), 'far past the top');
  // the same rise with dry feet
  const dry = world.standSpot('island', -27.5, -316);
  p = player(dry); for (let i = 0; i < 40; i++) p.ask(dry);
  assert.ok(p.ask({ ...dry, y: dry.y + 4 }), 'on dry land');
});

test('the bots build what the server tells them of, and take it away again', () => {
  const H = new Houses(game, world), at = world.standSpot('island', -27.5, -316), one = { area: 'island' }, two = { area: 'island' }, boxes = W.boxes.length, ramps = W.ramps.length;
  const add = [...house(at, 0)].map((p, i) => [i + 1, p.kind, p.tier, p.x, p.y, p.z, p.a, 100, false, false, false, false]), door = add.find((r) => r[1] === 'door');
  H.hear(one, { t: 'pieces', add, gone: [] }); H.hear(two, { t: 'pieces', add, gone: [] });
  const full = W.boxes.length;
  assert.ok(full > boxes + 40);
  H.hear(one, { t: 'pieces', add: [door.with(8, true)], gone: [] });
  assert.ok(W.boxes.length < full, 'an open door lets you through');
  H.hear(two, { t: 'pieces', add: [door], gone: [] });
  assert.equal(W.boxes.length, full);
  H.hear(one, { t: 'decor', add: [[900, 'f_table', at.x, at.y + 0.3, at.z, 0, 0, 100, false, false, false]] });
  assert.ok(W.boxes.length > full, 'furniture stands in the way too');
  H.forget(one);
  assert.equal(W.boxes.length, full, 'the other one still sees the house');
  H.hear(two, { t: 'pieces', add: [], gone: add.map((r) => r[0]) });
  assert.deepEqual([W.boxes.length, W.ramps.length], [boxes, ramps]);
});

test('ten bots among houses on the Home Island: nobody is put back', async () => {
  const r = await loadTest({ count: 10, seconds: 8, village: true });
  assert.equal(r.online, 10);
  assert.ok(r.corrected <= 2, `${r.corrected} of ${r.sent} corrected`);
});
