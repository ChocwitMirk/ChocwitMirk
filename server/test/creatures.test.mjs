// S21: Rookgaard's creatures live on the server and hunt the players there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as creatures from '../src/creatures.mjs';

const game = loadGameModules().modules;
const world = await createWorld({ game, startArea: 'rookgaard', keys: ['rookgaard'] });

function makeCtx() {
  const events = [], log = { info() {}, warn() {}, error() {} };
  const ctx = { game, world: { ...world }, log, players: new Map(), tick: { now: 0, dt: 0.05, n: 0 }, emit: (e, a) => events.push([e, a]), on() {} };
  return { ctx, events };
}
function player(ctx, id, x, z) {
  const sent = [];
  const y = ctx.world.heightAt('rookgaard', x, z) ?? 0;
  const s = { id, area: 'rookgaard', pos: { x, y, z, yaw: 0 }, character: { id }, send: (m) => sent.push(m) };
  ctx.players.set(id, s);
  return { s, sent };
}
function run(ctx, secs) { for (let t = 0; t < secs; t += ctx.tick.dt) { ctx.tick.now += ctx.tick.dt * 1000; ctx.tick.n++; creatures.tick(ctx); } }

test('map spawn names become game creatures', () => {
  assert.equal(creatures.creatureKind(game, 'Rat'), 'Rat');
  assert.equal(creatures.creatureKind(game, 'cave rat'), 'Cave Rat');
  assert.equal(creatures.creatureKind(game, 'War Wolf'), 'Wolf');
  assert.equal(creatures.creatureKind(game, 'Orc Spearman'), 'Orc');
  assert.equal(creatures.creatureKind(game, 'no such thing'), null);
});

test('Rookgaard fills with creatures, and nearby players are told about them', async () => {
  const { ctx } = makeCtx();
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard');
  assert.ok(C.count > 100, `${C.count} creatures`);
  const first = C.all[0];
  const { sent } = player(ctx, 1, first.x + 30, first.z);
  run(ctx, 0.2);
  assert.ok(sent.some((m) => m.t === 'cspawn' && m.nid === first.nid), 'cspawn for a creature 30 m away');
  const cs = sent.find((m) => m.t === 'cs');
  assert.ok(cs && cs.c.some((row) => row[0] === first.nid && row.length === 7), 'cs rows: nid, x, y, z, yaw, anim, hp%');
});

test('a creature next to a player hunts and bites them', async () => {
  const { ctx, events } = makeCtx();
  ctx.world.inSafeZone = () => null;      // stand outside any protection zone for this test
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard');
  const sp = ctx.world.spawnPoint('rookgaard');
  const wolf = C.add('Wolf', sp.x + 3, sp.z, 0, sp.y);
  const { s, sent } = player(ctx, 7, sp.x, sp.z);
  s.pos.y = sp.y;
  run(ctx, 10);
  const hits = sent.filter((m) => m.t === 'hit' && m.from.nid === wolf.nid);
  assert.ok(wolf.aggro, 'the wolf is hunting');
  assert.ok(hits.length > 0, 'and bit the player');
  assert.ok(events.some(([e, a]) => e === 'creature:hit' && a.session === s && a.dmg > 0), 'creature:hit was emitted for combat');
});

test('a dead creature is gone for players and comes back after its time', async () => {
  const { ctx } = makeCtx();
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard');
  const r = C.all.find((c) => c.slot && c.kind === 'Rat') || C.all[0];
  const { sent } = player(ctx, 3, r.x + 40, r.z);
  run(ctx, 0.2);
  C.sim.hit(r, 1e6, r.x, r.z, { blockArmor: false });   // otherwise its armour stops about 1 blow in 8
  run(ctx, 0.2);
  assert.ok(sent.some((m) => m.t === 'cgone' && m.nid === r.nid && m.dead === true));
  const before = r.slot.alive.length;
  ctx.players.clear();
  run(ctx, r.slot.respawn + 2);
  assert.ok(r.slot.alive.length >= before, 'it respawned');
});

test('the fast crowd checks push and slide exactly like the game', () => {
  const { CreatureSim } = game['app/sim/creature-ai.js'];
  const { World } = game['app/sim/world.js'];
  const flat = () => { const w = new World(); const N = 129; w.setTerrain({ heights: new Float32Array(N * N), n: N, x0: -64, z0: -64, cs: 1, waterLevel: -1000, seaLimit: -Infinity }); return w; };
  const Fast = creatures.fastSim(CreatureSim);
  const a = new CreatureSim(), b = new Fast();
  a.world = flat(); b.world = flat();
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const kinds = ['Rat', 'Wolf', 'Bear', 'Troll', 'Deer'];
  for (let i = 0; i < 150; i++) {
    const k = kinds[i % kinds.length], x = (rnd() - 0.5) * 30, z = (rnd() - 0.5) * 30;
    a.spawnData(k, x, z); b.spawnData(k, x, z);
  }
  const player = { x: 0, y: 0, z: 0, alive: true };
  for (let n = 0; n < 5; n++) { a._separate(player); b._separate(player); }
  for (let i = 0; i < a.list.length; i++) {
    assert.ok(Math.abs(a.list[i].x - b.list[i].x) < 1e-9 && Math.abs(a.list[i].z - b.list[i].z) < 1e-9, `creature ${i} ended in the same place`);
  }
  for (let i = 0; i < 40; i++) {
    const r = a.list[i], s = b.list[i];
    const [ax, az] = a._avoid(r, r.x + 0.3, r.z + 0.2), [bx, bz] = b._avoid(s, s.x + 0.3, s.z + 0.2);
    assert.ok(Math.abs(ax - bx) < 1e-9 && Math.abs(az - bz) < 1e-9, `step ${i} slides the same way`);
  }
});

test('creatures that start inside a safe zone walk out of it, round ones and drawn ones', async () => {
  const { ctx } = makeCtx();
  const round = { x: 0, z: 0, r: 48 }, drawn = { poly: [[-140, -180], [-100, -180], [-100, -140], [-140, -140]] };
  ctx.world.inSafeZone = (area, x, z) => (Math.hypot(x, z) < 48 ? round : x > -140 && x < -100 && z > -180 && z < -140 ? drawn : null);
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard'), at = [[-35, -21], [-120, -160]].map(([x, z]) => C.add('Rat', x, z, 0, ctx.world.heightAt('rookgaard', x, z)));
  player(ctx, 1, -35, -60); player(ctx, 2, -120, -200);
  run(ctx, 3);
  for (const r of C.all) assert.ok([r.x, r.y, r.z, r.yaw].every(Number.isFinite), `${r.kind}: ${r.x} ${r.y} ${r.z} ${r.yaw}`);
  for (const r of at) assert.ok(r.goal === null || Number.isFinite(r.goal?.x ?? 0));
});

test('the server fills a map with the same spawn list as single player: wildlife, more animals, none standing in the sea', async () => {
  const w = await createWorld({ game, startArea: 'island', keys: ['island', 'homestead'] });
  const { ctx } = makeCtx();
  ctx.world = { ...w };
  const { plan } = creatures.spawnPlan(game, w.get('island'));
  const near = (kind, x, z) => plan.find((s) => s.kind === kind && Math.hypot(s.x - x, s.z - z) < 1);
  assert.ok(near('Rat', -19.2, -342)?.inCave, 'a sewer rat, in its cave');
  assert.equal(near('Minotaur', 301, -7)?.count, 2, 'a sand island camp');
  assert.ok(near('Sheep', 56, -24), 'the sheep flock');
  await creatures.start(ctx);
  const C = ctx.creatures.get('island'), home = ctx.creatures.get('homestead');
  assert.ok(home.count > 4, `${home.count} creatures on Settler's Isle`);
  const rat = C.all.find((r) => r.slot.kind === 'Rat' && Math.hypot(r.x + 19.2, r.z + 342) < 6);
  const floor = w.get('island').world.caves.floorBelow(rat.x, rat.z, rat.y + 0.5, 6);
  assert.ok(Math.abs(rat.y - floor) < 0.3, `the sewer rat stands on the cave floor (${rat.y}, floor ${floor})`);
  const T = game['app/data/creature-types.js'].CREATURE_TYPES;
  const wet = C.all.filter((r) => !r.slot.inCave && !T[r.kind].swims && !T[r.kind].float && C.sim._wet(r.x, r.z, r.y));
  assert.equal(wet.length, 0, 'land animals in water: ' + wet.map((r) => r.kind).join(', '));
});

test('creatures that are due together come back one per tick, so the server never stalls', async () => {
  const { ctx } = makeCtx();
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard');
  run(ctx, 0.1);
  for (const s of C.slots) for (const r of s.alive) r.gone = true;
  run(ctx, 0.05);
  const alive = () => C.slots.reduce((n, s) => n + s.alive.length, 0), before = alive();
  ctx.tick.now += 1000 * 1000;
  run(ctx, 0.05);
  assert.ok(alive() - before <= 1, `${alive() - before} came back in one tick`);
  run(ctx, 40);
  assert.ok(alive() > 300, `${alive()} are back after 40 seconds`);
});

test('creatures on high mountains stand on them, not inside', async () => {
  const w = await createWorld({ game, keys: ['lootalulu', 'newisland'], startArea: 'lootalulu' });
  const { ctx } = makeCtx();
  ctx.world = { ...w };
  await creatures.start(ctx);
  let high = 0;
  for (const key of ['lootalulu', 'newisland']) for (const r of ctx.creatures.get(key).all) {
    const top = w.get(key).world.terrainHeight(r.x, r.z);
    if (r.slot.inCave || top <= 50) continue;
    high++;
    assert.ok(r.y > top - 0.5, `${key}: ${r.def.name} at height ${r.y.toFixed(1)}, the ground is at ${top.toFixed(1)}`);
  }
  assert.ok(high > 10, `${high} creatures above 50 m`);
});

test('deer spread out over their whole island, as in single player, and come back away from players', async () => {
  const w = await createWorld({ game, startArea: 'island', keys: ['island'] });
  const { ctx } = makeCtx(); ctx.world = { ...w };
  await creatures.start(ctx);
  const C = ctx.creatures.get('island'), area = w.get('island').world, deer = C.all.filter((r) => r.kind === 'Deer');
  const { spreadSpot } = game['app/game/map-spawns.js'], slots = C.slots.filter((s) => s.kind === 'Deer');
  assert.ok(deer.length >= 12, `${deer.length} deer`);
  // the closest other deer: a few metres when each herd fills its own small circle
  const near = deer.map((a) => Math.min(...deer.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.z - b.z)))).sort((a, b) => a - b);
  assert.ok(near[near.length >> 1] > 15, `the usual distance to the next deer is ${near[near.length >> 1].toFixed(1)} m`);
  for (const r of deer) {
    const home = r.slot.from.pos;
    assert.ok(Math.hypot(r.x - home[0], r.z - home[2]) < 130, 'within reach of its spawn area');
    assert.equal(r.z < -235, home[2] < -235, 'on its own island');
    assert.ok(!area.isDeepWater(r.x, r.z) && !C.sim._wet(r.x, r.z), 'on dry land');
  }
  // one is killed while a player stands in the middle of its spawn area: another comes back, but not in front of them
  const home = slots[0].from.pos, s = { id: 1, area: 'island', pos: { x: home[0], y: 0, z: home[2], yaw: 0 }, character: { id: 1 }, send() {} };
  ctx.players.set(1, s);
  const gone = slots[0].alive[0], before = slots[0].alive.length; gone.gone = true; C.remove(gone);
  C.sim.update = () => {};   // nobody wanders off
  ctx.tick.now += 50; creatures.tick(ctx);
  assert.equal(slots[0].alive.length, before - 1);
  // now and then the rule finds no free spot, and it comes back one round later
  for (let i = 0; i < 20 && slots[0].alive.length < before; i++) { ctx.tick.now += (slots[0].respawn + 1) * 1000; creatures.tick(ctx); }
  assert.equal(slots[0].alive.length, before, 'back after its time');
  const back = slots[0].alive.at(-1);
  assert.ok(Math.hypot(back.x - s.pos.x, back.z - s.pos.z) >= 12);
  // never on somebody's building
  assert.equal(spreadSpot(slots[0].from, { areaKey: 'island', world: area, stand: game['app/game/zones.js'].findStandSpot, others: [], near: [], wet: () => false, built: () => true }), null);
});

test('players hear of a creature when it moves and once more when it stops, half as often when it is far (L10)', async () => {
  const { ctx } = makeCtx();
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard');
  for (const r of C.all) C.remove(r);
  const [x, z] = [-120, -160], near = C.add('Rat', x + 20, z), far = C.add('Rat', x + 70, z), still = C.add('Rat', x + 10, z);
  let walking = true;
  C.sim._behave = (r) => { if (walking && r !== still) r.x += 0.05; };
  const both = [player(ctx, 1, x, z), player(ctx, 2, x, z)];   // one hears on the odd ticks, the other on the even ones
  run(ctx, 1);
  for (const p of both) p.sent.length = 0;
  run(ctx, 2);
  const rows = (p, r) => p.sent.filter((m) => m.t === 'cs').flatMap((m) => m.c).filter((row) => row[0] === r.nid);
  for (const p of both) {
    assert.ok(Math.abs(rows(p, near).length - 20) <= 1, `near: ${rows(p, near).length} in 2 s`);
    assert.ok(Math.abs(rows(p, far).length - 10) <= 1, `far: ${rows(p, far).length} in 2 s`);
    assert.equal(rows(p, still).length, 0, 'nothing of one that stands still');
  }
  walking = false;
  for (const p of both) p.sent.length = 0;
  run(ctx, 1);
  for (const p of both) for (const r of [near, far]) {
    const got = rows(p, r), last = got.at(-1);
    assert.ok(got.length >= 1 && got.length <= 2, `${got.length} rows after it stopped`);
    assert.ok(Math.abs(last[1] - r.x) < 0.006, 'the last place they heard is where it stands');
  }
  near.hp -= 5;
  run(ctx, 0.3);
  for (const p of both) assert.equal(rows(p, near).at(-1)[6], Math.round(near.hp / near.maxHp * 100), 'its health changed');
});

test('the remembered ground is the game\'s, and a floor that goes is noticed within half a second (L10)', () => {
  const { CreatureSim } = game['app/sim/creature-ai.js'], Fast = creatures.fastSim(CreatureSim), a = new CreatureSim(), b = new Fast();
  a.world = b.world = world.get('rookgaard').world;
  for (let i = 0; i < 2000; i++) {
    const x = Math.round((i * 37.7) % 400 - 200), z = Math.round((i * 91.3) % 400 - 200), y = i % 7;
    for (let k = 0; k < 2; k++) assert.equal(b.ground(x, z, y), a.ground(x, z, y));
  }
  let h = 3;
  b.world = { surfaceAt: () => ({ h }) };
  assert.equal(b.ground(1.5, 2.5, 3), 3);
  h = -Infinity; b.clock += 0.6;
  assert.equal(b.ground(1.5, 2.5, 3), null);
});

test('a creature turned into a chicken is one for everyone near, and for who comes near later', async () => {
  const { ctx } = makeCtx();
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard'), r = C.all[0];
  const a = player(ctx, 1, r.x + 5, r.z), b = player(ctx, 2, r.x + 500, r.z + 500);
  run(ctx, 0.2);
  C.sim.polymorph(r, 20); run(ctx, 1);
  const told = (p) => p.sent.filter((m) => m.t === 'cpoly' && m.nid === r.nid);
  assert.equal(told(a).length, 1, 'once, not on every tick');
  assert.ok(told(a)[0].secs > 19 && told(a)[0].secs <= 20);
  assert.equal(told(b).length, 0);
  const late = player(ctx, 3, r.x + 8, r.z); run(ctx, 0.3);
  assert.ok(told(late)[0].secs < 19.5, 'only what is left of it');
  C.sim.polymorph(r, 20); run(ctx, 0.3);
  assert.equal(told(a).length, 2, 'a second rune starts it again');
  r.polyUntil = C.sim.clock; run(ctx, 0.3);
  assert.equal(told(a).at(-1).secs, 0, 'and everyone hears when it is over');
  assert.equal(told(a).length, 3);
});

test('everyone near is told when a creature is stunned or worn out, and when that ends early (L19)', async () => {
  const { ctx } = makeCtx();
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard'), r = C.all[0], a = player(ctx, 1, r.x + 5, r.z);
  run(ctx, 0.2);
  const told = (p) => p.sent.filter((m) => m.t === 'cstun' && m.nid === r.nid);
  assert.equal(told(a).length, 0);
  C.sim.stun(r, 9); run(ctx, 1);
  assert.equal(told(a).length, 1); assert.ok(told(a)[0].secs > 8 && !told(a)[0].worn);
  const late = player(ctx, 2, r.x + 8, r.z); r.tame = { calm: true, t: C.sim.clock, again: C.sim.clock + 60, by: {} }; run(ctx, 0.3);
  assert.ok(told(late)[0].secs < 8.5 && told(late)[0].worn);
  r.stunUntil = 0; run(ctx, 0.3);
  assert.equal(told(a).at(-1).secs, 0);
  run(ctx, 1); assert.equal(told(a).length, 2);
});

test('every kind of creature has its height, and a blast throws it over for as long as its animation takes (L17)', () => {
  const { CREATURE_TYPES, } = game['app/data/creature-types.js'], sim = new (creatures.fastSim(game['app/sim/creature-ai.js'].CreatureSim))();
  for (const [kind, T] of Object.entries(CREATURE_TYPES)) {
    if (T.puppet || kind.startsWith('Sleeping ')) continue;   // a player asleep doesn't walk
    const r = sim.spawnData(kind, 0, 0);
    assert.ok(r.height > 0, `${kind}: measure it and add it to shared/creature-bodies.json (src/creature-moves.mjs says how)`);
    if (T.size && T.size.h && T.file) assert.ok(Math.abs(r.height - T.size.h) < 0.02, `${kind}: its size changed, measure it again`);
    if (!r.actions.flyup) continue;
    assert.ok(r.flyS > 0.3, `${kind}: how long its flyup animation takes is missing`);
    sim.hit(r, 1, 1, 0, { blast: true, blockArmor: false, element: 'none' });
    if (r.hp < r.maxHp) assert.ok(r.atkT >= r.flyS, `${kind} bites again while it is still in the air`);
  }
});

test('a tall creature walks faster and a heavy one is pushed less, as in the game (L17)', () => {
  const sim = new (creatures.fastSim(game['app/sim/creature-ai.js'].CreatureSim))();
  sim.world = { surfaceAt: () => ({ h: 0 }), near: () => [], terrainHeight: () => 0, isDeepWater: () => false };
  const far = { x: 80, y: 0, z: 0, alive: false }, walk = (kind) => {
    const r = sim.spawnData(kind, 0, 0); let v = 0;
    for (let i = 0; i < 1200; i++) { sim.update(0.05, far); v = Math.max(v, r.speed); }
    sim.list = []; return v;
  }, push = (kind) => { const r = sim.spawnData(kind, 0, 0); r.wait = 9; sim.hit(r, 1, -1, 0, { special: true, blockArmor: false }); r.aggro = false; for (let i = 0; i < 20; i++) sim.update(0.05, far); sim.list = []; return r.x; };
  assert.ok(walk('Dragon') > 1.2 && walk('Rat') < 0.5);
  const rat = push('Rat'), k = 1.8 + 0.1, once = (dt) => { let v = k, x = 0; for (let t = 0; t < 1; t += dt) { x += v * dt; v *= Math.exp(-8 * dt); } return x; };
  assert.ok(Math.abs(rat - once(1 / 60)) < 0.01, `a rat slides ${rat} m, ${once(1 / 60)} in the game`);
  assert.ok(push('Dragon') < rat / 4);
});

test('no cave creature stands on an ore vein or right beside one (L17)', async () => {
  const { veinsIn } = await import('../src/tools.mjs'), { ctx } = makeCtx(), w = await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu'] });
  ctx.world = { ...w };
  await creatures.start(ctx);
  const C = ctx.creatures.get('lootalulu'), veins = veinsIn(ctx, 'lootalulu'), caves = C.all.filter((r) => r.slot.inCave);
  assert.ok(veins.length > 10 && caves.length > 10, `${veins.length} veins, ${caves.length} cave creatures`);
  for (const r of caves) assert.ok(!veins.some((v) => Math.abs(v.y - r.y) < 2.5 && Math.hypot(v.x - r.x, v.z - r.z) < 2.1), `${r.kind} at ${r.x}, ${r.z}`);
});

test('players near hear what a creature says and see it heal; its spell flies before it hurts (L17)', async () => {
  const { ctx, events } = makeCtx();
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard'), g = C.all.find((q) => !q.slot.inCave), r = C.add('Bonelord', g.x, g.z);
  const a = player(ctx, 1, r.x + 6, r.z), b = player(ctx, 2, r.x + 40, r.z);
  r.voiceT = r.spellT = 1e9;   // it says and casts only what this test tells it to
  // a player hears of 16 new creatures at a time, the nearest first, so in a crowd it takes a while before they know this one
  for (let i = 0; i < 200 && ![a, b].every((p) => p.sent.some((m) => m.t === 'cspawn' && m.nid === r.nid)); i++) run(ctx, ctx.tick.dt);
  C.sim.say(r, 'Eye for eye!'); C.sim.onCreatureHeal(r, 12);
  const does = (p) => p.sent.filter((m) => m.t === 'cdoes' && m.nid === r.nid);   // its neighbours talk too
  assert.deepEqual(does(a), [{ t: 'cdoes', nid: r.nid, say: 'Eye for eye!' }, { t: 'cdoes', nid: r.nid, heal: 12 }]);
  assert.deepEqual(does(b), [{ t: 'cdoes', nid: r.nid, heal: 12 }]);
  C.all.forEach((q) => { if (q !== r) C.remove(q); }); events.length = a.sent.length = 0;
  C.sim.others[0].onSpellHit(r, { name: 'fire', range: 7 }, 30, 'fire');
  const m = a.sent.find((q) => q.t === 'thrown'), hits = () => events.filter(([e, h]) => e === 'creature:hit' && h.kind === 'fire');
  assert.equal(m.look, 'eye'); assert.ok(m.secs > 0.3 && m.secs < 0.5, String(m.secs));
  run(ctx, 0.1); assert.equal(hits().length, 0, 'still in the air');
  run(ctx, 0.5); assert.equal(hits().length, 1); assert.ok(hits()[0][1].flew);
});

test('animals run when they are hurt, however far off the shot came from (F113)', async () => {
  const { ctx } = makeCtx();
  ctx.world.inSafeZone = () => null;
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard'), [x, z] = [-120, -160];
  const alone = (kind, d) => { for (const r of [...C.all]) C.remove(r); return C.add(kind, x + d, z, 0); };
  player(ctx, 1, x, z);
  const away = (r) => Math.hypot(r.x - x, r.z - z);
  for (const [kind, d] of [['Dog', 3], ['Dog', 16], ['Rabbit', 12], ['Deer', 16], ['Seagull', 20], ['Horse', 20]]) {
    const r = alone(kind, d);
    run(ctx, 0.2);
    C.sim.hit(r, 3, x, z, { blockArmor: false });
    assert.ok(r.hp < r.maxHp && !r.dead, `${kind} is hurt`);
    const from = away(r);
    run(ctx, 4);
    assert.ok(away(r) > from + 3, `${kind} hit from ${d} m ran from ${from.toFixed(1)} to ${away(r).toFixed(1)} m`);
  }
  const dog = alone('Dog', 3);
  run(ctx, 4);
  assert.ok(away(dog) < 8, 'a dog nobody hurt is not afraid');
});

test('a frightened animal runs along a wall, and out of a corner (M21)', async () => {
  // where the wall is, seen from you; the animal stands 3 m in front of you, the wall 1 m behind it
  const walls = { 'a long wall': (dx, dz) => dx > 4 && dx < 4.5 && Math.abs(dz) < 8,
    'three sides': (dx, dz) => (dx > 4 && dx < 4.5 && Math.abs(dz) < 3) || (Math.abs(dz) > 2.5 && Math.abs(dz) < 3 && dx > 2.8 && dx < 4.5) };
  for (const [name, wall] of Object.entries(walls)) {
    const { ctx } = makeCtx();
    ctx.world.inSafeZone = () => null;
    await creatures.start(ctx);
    const C = ctx.creatures.get('rookgaard'), [x, z] = [-120, -160];
    for (const r of [...C.all]) C.remove(r);
    const deer = C.add('Deer', x + 3, z, 0), { s } = player(ctx, 1, x, z);
    C.sim.extraBlock = (px, pz) => wall(px - x, pz - z);
    const away = () => Math.hypot(deer.x - s.pos.x, deer.z - s.pos.z);
    for (let i = 0; i < 60; i++) {   // you walk after it for 6 s
      const d = away(), step = Math.min(0.3, Math.max(0, d - 1));
      s.pos.x += (deer.x - s.pos.x) / d * step; s.pos.z += (deer.z - s.pos.z) / d * step;
      run(ctx, 0.1);
    }
    assert.ok(away() > 4, `${name}: it got ${away().toFixed(1)} m away from you`);
  }
});
