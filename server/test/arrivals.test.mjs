// L15: 50 players arriving in the same instant. Creatures wake up and are told of over a few ticks, the nearest first, and so are the
// other players, so no single tick is much longer than the ones after it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { createAreaCreatures, SEE } from '../src/creatures.mjs';
import * as players from '../src/players.mjs';

test('50 at once: a little news in every tick, the nearest first, and all of it soon', async () => {
  const game = loadGameModules().modules, world = await createWorld({ game, keys: ['rookgaard'] });
  const ctx = { game, world, players: new Map(), tick: { now: Date.now(), dt: 0.05, n: 0 }, emit() {}, on() {}, log: console, characters: { playerLook: (s) => ({ id: s.character.id }) } };
  const C = createAreaCreatures(ctx, 'rookgaard'), all = [], wild = C.slots.filter((s) => !s.inCave);
  C.sim._behave = () => {};
  const step = () => { ctx.tick.now += 50; ctx.tick.n++; for (const s of all) s.now = []; players.tick(ctx); C.tick(0.05, ctx.tick.now / 1000, all); };
  step();
  for (let i = 0; i < 50; i++) {
    const p = i < 25 ? { x: (i % 5) * 2, z: Math.floor(i / 5) * 2 } : wild[(i * 37) % wild.length];   // half of them in town, half all over
    const s = { character: { id: i + 1, name: `T${i}`, data: {}, hp: 100, level: 45 }, area: 'rookgaard', pos: { ...world.standSpot('rookgaard', p.x, p.z), yaw: 0 }, motion: { first: true }, sees: new Set(), anim: '', now: [], got: [], send(m) { this.now.push(m); this.got.push(m); } };
    all.push(s); ctx.players.set(i + 1, s);
  }
  let awake = C.sim.list.length;
  for (let n = 0; n < 60; n++) {
    step();
    for (const s of all) {
      assert.ok(s.now.filter((m) => m.t === 'cspawn').length <= 16); assert.ok(s.now.filter((m) => m.t === 'join').length <= 10);
      for (const m of s.now) if (m.t === 'cs') for (const [nid] of m.c) assert.ok(s.got.some((q) => q.t === 'cspawn' && q.nid === nid), 'nothing moves before you know what it is');
    }
    assert.ok(C.sim.list.length - awake <= 150); awake = C.sim.list.length;
  }
  for (const s of all) {
    const known = s.got.filter((m) => m.t === 'cspawn'), far = (r) => Math.hypot(r.x - s.pos.x, r.z - s.pos.z);
    assert.equal(known.length, C.sim.list.filter((r) => !r.dead && far(r) <= SEE).length, s.character.name);
    assert.equal(s.sees.size, all.filter((o) => o !== s && far({ x: o.pos.x, z: o.pos.z }) <= players.SEE).length, s.character.name);
  }
  // someone who comes when everything there is awake already hears of the nearest first
  const late = { ...all[0], character: { id: 51, name: 'Late', data: {}, hp: 100, level: 45 }, motion: { first: true }, sees: new Set(), got: [] };
  all.push(late); ctx.players.set(51, late);
  while (!late.got.some((m) => m.t === 'cspawn')) step();
  const d = (r) => Math.hypot(r.x - late.pos.x, r.z - late.pos.z);
  const near = C.sim.list.filter((r) => !r.dead).sort((a, b) => d(a) - d(b)).slice(0, 16).map((r) => r.nid);
  assert.deepEqual(late.got.filter((m) => m.t === 'cspawn').map((m) => m.nid), near);
});
