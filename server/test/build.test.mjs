import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { check, checkServer, PIECE_KINDS } from '../shared/protocol.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { createWorld } from '../src/world/index.mjs';
import { openInventory } from '../src/characters.mjs';
import * as bags from '../src/inventory.mjs';
import * as build from '../src/build.mjs';

const game = loadGameModules().modules, { Build, PIECES, KIND_HP, BUILD_MATERIALS: MAT, DECAY_HOURS } = game['app/game/build.js'];
// these try how building works, on the old Mainland's flat ground, where no house may go any more (F163)
Build.prototype.anywhere = true;
const HOUR = 3600e3, PLOT = { x: -120, z: -160 };   // the wolf woods clearing
const HATCHET = game['app/game/inventory.js'].CATALOG.find((i) => i.weaponType === 'axe').id;

async function server(t, db = openDb(':memory:'), clock = { now: 1.7e12 }, area = 'rookgaard') {
  t.mock.method(Date, 'now', () => clock.now);
  const errors = [], log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e && e.stack}`) };
  const world = await createWorld({ game, keys: [], startArea: area });   // its own: buildings change it
  const ctx = { db, game, world, players: new Map(), config: { world: { start_area: 'rookgaard' } }, tick: { n: 0, dt: 0.05 }, log, ...createEvents(log) };
  bags.start(ctx); build.start(ctx);
  t.after(() => { assert.deepEqual(errors, []); });
  const look = (n = 5) => { for (let i = 0; i < 5; i++) { ctx.tick.n = n + i; build.tick(ctx); } };
  const player = (name, at = PLOT) => {
    const account = db.accounts.create({ name, passHash: 'x' }), data = { inv: {} };
    openInventory(ctx, data.inv, 'knight').L.exp = 4200;
    const pos = { ...world.standSpot(area, at.x, at.z), yaw: 0 };
    const { id } = db.characters.create({ accountId: account.id, name, vocation: 'knight', level: 8, xp: 4200, area, ...pos, hp: 100, mana: 10, look: {}, data });
    const s = { account, character: db.characters.byId(id), area, pos, seq: 0, sees: new Set(), got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(structuredClone(m)); } };
    ctx.players.set(id, s); ctx.emit('player:enter', s);
    s.inv = bags.inventoryOf(ctx, s);
    s.give = (o) => bags.change(ctx, [s], () => { for (const [m, n] of Object.entries(o)) assert.ok(s.inv.give(MAT[m] ?? Number(m), n)); });
    s.have = (m) => (s.inv.bagIndex(MAT[m]) >= 0 ? s.inv.count(MAT[m]) : 0);
    s.say = (m) => { const r = check(m); assert.ok(r.ok, r.error); clock.now += 1000; s.got.length = 0; build.messages[m.t](s, r.msg, ctx); const e = s.got.find((x) => x.t === 'sys'); return e?.kind === 'warn' ? e.text : undefined; };
    s.build = (kind, x, y, z, yaw = 0, tier = 'wood') => s.say({ t: 'build', kind, tier, x, y, z, yaw });
    s.piece = (op, p) => s.say({ t: 'piece', op, id: p.id });
    return s;
  };
  const rows = () => db.worldObjects.forArea(area).filter((r) => r.kind === 'build');
  const last = () => { const r = rows().at(-1); return { id: r.id, owner: r.ownerId, ...r.data }; };
  return { ctx, db, world, player, look, rows, last, clock };
}
const LOTS = { wood: 2000, thatch: 1000, fiber: 1000, stone: 1000 };
/** a foundation, a doorframe with a door on its south edge, a wall on the north and a ceiling over it */
function hut(s, a, { x, z } = { x: PLOT.x, z: PLOT.z + 5 }) {
  assert.equal(a.build('foundation', x, a.pos.y, z), undefined);
  const f = s.last(), top = f.y;
  assert.equal(a.build('doorframe', x, top, z - 1.5, Math.PI), undefined); const frame = s.last();
  assert.equal(a.build('door', x, top, z - 1.5, Math.PI), undefined); const door = s.last();
  assert.equal(a.build('wall', x, top, z + 1.5), undefined); const wall = s.last();
  assert.equal(a.build('ceiling', x, top + 3, z), undefined); const ceiling = s.last();
  return { f, frame, door, wall, ceiling, x, z, top };
}

test('the list of pieces in the protocol is the game\'s', () => assert.deepEqual([...PIECE_KINDS].sort(), Object.keys(KIND_HP).filter((k) => k !== 'decor').sort()));

test('a hut: paid for, saved, solid, and seen by others', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil', { x: PLOT.x + 20, z: PLOT.z });
  assert.match(a.build('foundation', PLOT.x, a.pos.y, PLOT.z + 5), /^Needs 40 more wood, 10 more thatch, 8 more fiber\.$/);
  assert.equal(s.rows().length, 0);
  a.give(LOTS);
  const h = hut(s, a);
  assert.equal(a.have('wood'), 2000 - 40 - 15 - 10 - 20 - 10);
  assert.equal(s.db.characters.byId(a.character.id).data.inv.legends.knight.stack[MAT.wood], a.have('wood'), 'the payment is in the database');
  assert.equal(h.f.owner, a.character.id);
  s.look();
  const seen = b.got.find((m) => m.t === 'pieces').add;
  assert.deepEqual(seen.map((r) => [r[1], r[7], r[8], r[9]]), ['foundation', 'doorframe', 'door', 'wall', 'ceiling'].map((k) => [k, 100, false, false]));
  assert.ok(a.got.find((m) => m.t === 'pieces').add.every((r) => r[9]), 'they are Anna\'s');
  const at = (z) => ({ x: h.x, y: h.top, z: h.z + z });
  assert.equal(s.world.step('rookgaard', at(1), at(2)), 'wall');
  assert.equal(s.world.step('rookgaard', at(-1), at(-2)), 'wall', 'the door is shut');
  assert.equal(s.world.hidden('rookgaard', { ...at(0), y: h.top + 1.5 }, { ...at(4), y: h.top + 1.5 }), true);
  a.pos = { ...at(-2.5), yaw: 0 };
  assert.equal(a.piece('open', h.door), undefined);
  assert.equal(s.world.step('rookgaard', at(-1), at(-2)), null, 'and open');
  assert.equal(s.last().kind, 'ceiling'); assert.equal(s.rows().find((r) => r.id === h.door.id).data.open, true);
  s.look();
  assert.deepEqual(b.got.filter((m) => m.t === 'pieces').at(-1).add.map((r) => [r[1], r[8]]), [['door', true]], 'only what changed');
  a.pos = { ...at(-1.5), yaw: 0 };
  assert.match(a.piece('close', h.door), /in the doorway/);
});

test('what the game refuses, the server refuses, whatever the client says', async (t) => {
  const s = await server(t), a = s.player('Anna'); a.give(LOTS);
  const { x, z } = { x: PLOT.x, z: PLOT.z + 5 }, y = a.pos.y;
  assert.match(a.build('wall', x, y, z), /Snap it/); assert.match(a.build('ceiling', x, y + 3, z), /Ceilings need/); assert.match(a.build('door', x, y, z), /doorframe/);
  assert.match(a.build('foundation', x, y, z + 40), /too far/);
  assert.match(a.build('fence', x, y + 5, z), /Snap it/, 'not in the air');
  assert.equal(a.build('foundation', x, y + 9, z), undefined, 'the height is the server\'s own');
  assert.ok(Math.abs(s.last().y - s.world.heightAt('rookgaard', x + 5, z)) < 1.5);
  assert.match(a.build('foundation', x, y, z), /already built/); assert.match(a.build('foundation', x + 1, y, z), /already built/);
  const before = a.have('wood');
  assert.match(a.build('wall', x, s.last().y, z + 1.1), /Snap it/);
  assert.equal(a.have('wood'), before);
  const town = s.player('Tom', { x: 0, z: -8 }); town.give(LOTS);
  assert.match(town.build('foundation', town.pos.x, town.pos.y, town.pos.z + 4), /town|protection zone/);
  a.character.hp = 0; assert.match(a.build('foundation', x + 3, y, z), /dead/);
});

test('your building is yours', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil'); a.give(LOTS); b.give(LOTS);
  b.pos = { ...b.pos, x: b.pos.x + 4 };
  const h = hut(s, a);
  for (const op of ['open', 'remove', 'repair']) assert.match(b.piece(op, h.door), /someone else/);
  assert.match(b.build('foundation', h.x + 3, h.top, h.z), /someone else/);
  assert.match(b.build('foundation', h.x + 9, b.pos.y, h.z), /someone else/);
  assert.match(b.piece('remove', { id: 999 }), /not there/);
  assert.equal(s.rows().length, 5);
  b.pos = { ...b.pos, x: h.x, y: h.top, z: h.z - 2.5 };
  s.ctx.party = { same: () => true };                           // friends use the door, and that's all (F163)
  assert.equal(b.piece('open', h.door), undefined); assert.match(b.piece('remove', h.door), /someone else/);
  assert.match(b.build('foundation', h.x + 3, h.top, h.z), /Only they can build on it/); assert.equal(s.rows().length, 5);
  s.ctx.party = { same: () => false, atHome: (o, id) => o === a.character.id && id === b.character.id };   // and while the owner is away
  assert.equal(b.piece('close', h.door), undefined); assert.match(b.build('wall', h.x + 1.5, h.top, h.z, Math.PI / 2), /someone else/);
  s.ctx.party = null; assert.match(b.piece('open', h.door), /someone else/);
});

test('nobody gets walled in or lifted by someone else; your own foundation lifts you', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil'); a.give(LOTS);
  a.pos = { ...a.pos, x: a.pos.x + 4 };
  assert.match(a.build('foundation', b.pos.x, b.pos.y, b.pos.z), /standing in the way/);
  b.pos = { ...b.pos, x: b.pos.x + 30 };
  assert.equal(a.build('foundation', a.pos.x, a.pos.y, a.pos.z), undefined);
  assert.ok(a.pos.y > s.last().y && a.pos.y < s.last().y + 0.05); assert.ok(a.got.some((m) => m.t === 'fix'));
});

test('removing: all back when fresh, half later, and what it held up falls', async (t) => {
  const s = await server(t), a = s.player('Anna'); a.give(LOTS);
  const h = hut(s, a), wood = a.have('wood');
  assert.equal(a.piece('remove', h.ceiling), undefined);
  assert.equal(a.have('wood'), wood + 10);
  assert.equal(a.build('ceiling', h.x, h.top + 3, h.z), undefined);
  s.clock.now += 60000;
  const boxes = s.world.get('rookgaard').world.boxes.length;
  assert.equal(a.piece('remove', h.f), undefined);
  assert.equal(a.have('wood'), wood + 20, 'half of the foundation, nothing for the rest');
  assert.match(a.got.find((m) => m.t === 'sys').text, /Demolished foundation: 20 wood.*4 pieces collapsed/);
  assert.equal(s.rows().length, 0);
  assert.ok(boxes - s.world.get('rookgaard').world.boxes.length >= 7);
  assert.equal(s.world.get('rookgaard').world.boxes.some((b) => b.tag === 'build'), false);
  s.look();
  assert.match(a.piece('remove', h.f), /not there/, 'and never twice');
});

test('no room for the materials: nothing happens', async (t) => {
  const s = await server(t), a = s.player('Anna'); a.give({ wood: 40, thatch: 10, fiber: 8 });
  assert.equal(a.build('foundation', PLOT.x, a.pos.y, PLOT.z + 5), undefined);
  const { CATALOG } = game['app/game/inventory.js'];
  bags.change(s.ctx, [a], () => { for (const it of CATALOG) if (it.slot && !Object.values(MAT).includes(it.id) && !a.inv.give(it.id, 1)) break; });
  const had = JSON.stringify(a.inv.L.bag);
  assert.match(a.piece('remove', s.last()), /Make room/);
  assert.equal(JSON.stringify(a.inv.L.bag), had); assert.equal(s.rows().length, 1);
});

test('a database error undoes the payment', async (t) => {
  const s = await server(t), a = s.player('Anna'); a.give(LOTS);
  const real = s.db.worldObjects.create, errors = []; s.ctx.log.error = (m) => errors.push(m);
  s.db.worldObjects.create = () => { throw new Error('disk full'); };
  assert.match(a.build('foundation', PLOT.x, a.pos.y, PLOT.z + 5), /didn't work/);
  s.db.worldObjects.create = real;
  assert.equal(a.have('wood'), 2000); assert.equal(s.rows().length, 0); assert.equal(errors.length, 1);
  s.look(); assert.equal(a.got.some((m) => m.t === 'pieces'), false);
});

test('wear counts only while the server runs; repairing; falling apart; a restart keeps it all', async (t) => {
  const db = openDb(':memory:'), clock = { now: 1.7e12 };
  let s = await server(t, db, clock), a = s.player('Anna'); a.give(LOTS);
  const h = hut(s, a);
  clock.now += DECAY_HOURS / 2 * HOUR; s.look(100);
  assert.ok(Math.abs(a.got.findLast((m) => m.t === 'pieces').add[0][7] - 50) <= 1);
  s.ctx.buildings.damage('rookgaard', h.wall.id, 100, {});
  const wood = a.have('wood');
  assert.equal(a.piece('repair', h.f), undefined);
  assert.equal(a.have('wood'), wood - 11, 'just over half worn: a quarter of its cost, rounded up');
  await s.ctx.emit('save');
  t.mock.restoreAll();
  clock.now += 1000 * HOUR;                                     // the server is off for weeks
  s = await server(t, db, clock);
  const wall = s.ctx.buildings.near('rookgaard', { x: h.x, y: h.top, z: h.z + 1.5 }, 0.5);
  assert.equal(s.rows().length, 5); assert.equal(wall.kind, 'wall'); assert.ok(Math.abs(wall.hp - 400) < 3, String(wall.hp));
  assert.equal(s.world.step('rookgaard', { x: h.x, y: h.top, z: h.z + 1 }, { x: h.x, y: h.top, z: h.z + 2 }), 'wall');
  clock.now += DECAY_HOURS / 2 * HOUR + 60000; s.look(100);
  assert.deepEqual(s.rows().map((r) => r.data.kind), ['foundation'], 'only the repaired one stands');
  db.close();
});

test('damage: material and creature rules, collapse, and the owner hears it', async (t) => {
  const s = await server(t), a = s.player('Anna'); a.give(LOTS);
  const h = hut(s, a), hit = (p, d, how) => s.ctx.buildings.damage('rookgaard', p.id, d, how);
  assert.equal(hit(h.wall, 50, { smasher: 0 }), 0, 'a rat does nothing to a wooden wall'); assert.ok(hit(h.door, 50, { smasher: 0 }) > 0);
  assert.equal(hit(h.wall, 1e6, { smasher: 3 }) > 0, true);
  assert.deepEqual(s.rows().map((r) => r.data.kind), ['foundation', 'doorframe', 'door', 'ceiling'], 'the doorframe still holds the ceiling');
  a.got.length = 0; hit(h.frame, 1e6, { smasher: 3 });
  assert.deepEqual(s.rows().map((r) => r.data.kind), ['foundation']);
  assert.match(a.got.find((m) => m.t === 'sys').text, /Your doorframe was smashed, and 2 more pieces fell/);
  assert.equal(hit({ id: 12345 }, 5), 0);
  // a hunting creature that bumps into it
  const rat = { x: h.x, y: h.top, z: h.z, bumped: { x: h.x, z: h.z }, aggro: true, def: { attacks: [{ name: 'melee', skill: 100, attack: 100 }] }, type: { smasher: 3 } };
  s.ctx.creatures = new Map([['rookgaard', { sim: { list: [rat] } }]]);
  const was = s.ctx.buildings.near('rookgaard', h.f).hp; s.look(1);
  assert.equal(was - s.ctx.buildings.near('rookgaard', h.f).hp, 250 * 2 * 2); assert.equal(rat.bumped, null);
});

test('gathering: an axe fells a tree, everyone hears, and it grows back', async (t) => {
  const s = await server(t), tree = s.world.get('rookgaard').world.boxes.filter((b) => b.tag === 'trunk' && Math.abs(b.min[1]) < 1).map((b) => ({ x: (b.min[0] + b.max[0]) / 2, z: (b.min[2] + b.max[2]) / 2 })).find((q) => Math.hypot(q.x, q.z) > 60);
  const a = s.player('Anna', tree), yaw = Math.atan2(tree.x - a.pos.x, tree.z - a.pos.z);
  let perf = 1000; t.mock.method(performance, 'now', () => perf);
  a.give({ [HATCHET]: 1 }); bags.change(s.ctx, [a], () => { a.inv.equipToSlot(a.inv.bagIndex(HATCHET), 'weapon'); });
  for (let i = 0; i < 8; i++) a.say({ t: 'gather', yaw });
  assert.ok(a.have('wood') >= 48 && a.have('wood') <= 80, String(a.have('wood')));
  assert.match(a.got.at(-1).text, /Timber/); a.got.length = 0; s.look();
  assert.equal(a.got.find((m) => m.t === 'nodes').down.length, 1);
  const wood = a.have('wood'); a.say({ t: 'gather', yaw }); assert.equal(a.have('wood'), wood, 'only a stump');
  assert.equal(Number(/about (\d+) min/.exec(a.got.at(-1).text)[1]), Math.ceil(build.TREE_BACK / 60));
  const other = s.player('Bo', tree), bo = Math.atan2(tree.x - other.pos.x, tree.z - other.pos.z); a.got.length = other.got.length = 0;
  for (let i = 0; i < 50; i++) build.messages.gather(other, { t: 'gather', yaw: bo }, s.ctx);   // all at once
  assert.equal(other.got.filter((m) => m.t === 'sys').length, 2, 'two swings a second');
  perf += 3601e3; a.got.length = 0; s.look(100);
  assert.equal(a.got.find((m) => m.t === 'nodes').up.length, 1);
});

test('the Home Island: rocks only on the hunting side, and home is a building zone', async (t) => {
  const s = await server(t, undefined, undefined, 'island'), page = fs.readFileSync(GAME_PAGE, 'utf8');
  assert.match(page, /const CROSSING_Z = -235;/); assert.match(page, /const starterShore = \(z\) => areaKey === 'island' && \(!world\.home \|\| z < CROSSING_Z\);/);
  const rocks = s.world.get('island').world.boxes.filter((b) => b.tag === 'rock').map((b) => ({ x: (b.min[0] + b.max[0]) / 2, z: (b.min[2] + b.max[2]) / 2 })), home = rocks.find((r) => r.z < -235), hunt = rocks.find((r) => r.z > -235);
  const mine = (at, name) => { const a = s.player(name, at); a.say({ t: 'gather', yaw: Math.atan2(at.x - a.pos.x, at.z - a.pos.z) }); return [a.have('stone') > 0, a.got.find((m) => m.t === 'sys')?.text]; };
  if (home) assert.match(mine(home, 'Anna')[1], /Hunting Island/);
  if (hunt) assert.equal(mine(hunt, 'Bertil')[0], true);
  assert.ok(home || hunt);
  const c = s.player('Cecilia', { x: -23, z: -348 }); c.give(LOTS);
  let built; for (let i = 0; i < 24 && !built; i++) built = c.build('foundation', c.pos.x + 7 * Math.cos(i / 4), c.pos.y, c.pos.z + 7 * Math.sin(i / 4)) === undefined;
  assert.ok(built, 'there is room for a house at home');
  assert.equal(s.ctx.buildings.damage('island', s.last().id, 10, { smasher: 3 }), 20, 'a giant does double to wood, and only outside a building zone three times that');
});

test('fire (S63): a fire creature sets wood alight, it spreads and burns, a bucket puts it out', async (t) => {
  const s = await server(t), a = s.player('Anna'); a.give(LOTS);
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  assert.ok(page.includes('if (r.type.igniter) build.ignite(p);'), 'main.js updateCreatureStructures still ignites');
  assert.ok(page.includes("const n = build.extinguishNear(ctrl.pos, 4, 1);"), 'the bucket: 4 m, all of it');
  const h = hut(s, a);
  // a creature that bumps into the wall: the game's own chewing, with an igniter
  const r = { x: h.x, z: h.z + 2.2, y: h.top, aggro: true, bumped: { x: h.x, z: h.z + 1.6 }, def: { attacks: [] }, type: { igniter: true } };
  s.ctx.creatures = { get: () => ({ sim: { list: [r] } }) };
  s.look();
  const burning = () => s.ctx.buildings.pieces('rookgaard').filter((p) => p.fire);
  assert.equal(burning().length, 1, 'the piece it bumped is alight');
  assert.ok(a.got.filter((m) => m.t === 'pieces').some((m) => m.add.some((row) => row[10] === true)), 'pieces say it burns');
  const lit = burning()[0], hp = lit.hp;
  for (let i = 0; i < 40; i++) { s.ctx.tick.n = 20 + i; build.tick(s.ctx); }
  assert.ok(lit.hp < hp, 'it loses health while it burns');
  // the bucket
  assert.match(a.say({ t: 'douse' }), /need a bucket/);
  a.give({ 2005: 1 });
  a.pos = { x: h.x + 30, y: h.top, z: h.z, yaw: 0 };
  assert.match(a.say({ t: 'douse' }), /Nothing burning close enough/);
  a.pos = { x: h.x, y: h.top, z: h.z, yaw: 0 };
  const n = burning().length;
  assert.equal(a.say({ t: 'douse' }), undefined);
  assert.match(a.got.find((m) => m.t === 'sys').text, n > 1 ? /put out \d+ fires/ : /put out the fire/);
  assert.equal(burning().length, 0);
  // saved: the hurt is kept; a fire left burning comes back after a restart
  s.ctx.buildings.ignite('rookgaard', h.wall.id);
  s.ctx.emit('save');
  const row = s.rows().find((q) => q.id === h.wall.id);
  assert.ok(row.data.fire && row.data.fire.left > 0, 'the fire is in the database');
  // burning out leaves it charred
  const w = s.ctx.buildings.pieces('rookgaard').find((p) => p.id === h.wall.id);
  w.fire.left = 0.01; w.hp = w.maxHp;
  for (let i = 0; i < 25; i++) { s.ctx.tick.n = 200 + i; build.tick(s.ctx); }
  assert.equal(w.fire, null); assert.equal(w.burnt, true);
  assert.equal(s.ctx.buildings.ignite('rookgaard', h.wall.id), false, 'a charred piece does not burn again');
});

test('fire burns thatch down and chars wood, however short the frames are', (t) => {
  t.mock.method(Math, 'random', () => 0.99);   // no spreading
  for (const dt of [1, 1 / 20, 1 / 60, 1 / 144]) {
    const burn = (tier) => {
      const b = Object.create(Build.prototype), maxHp = { thatch: 250, wood: 1000 }[tier], p = { id: 1, kind: 'wall', tier, x: 0, y: 0, z: 0, hp: maxHp, maxHp };
      const gone = [];
      Object.assign(b, { pieces: [p], save() {}, restyle() {}, destroyPiece(q, why) { b.pieces = []; gone.push(why); } });
      assert.ok(b.ignite(p));
      let s = 0; while (p.fire && b.pieces.length && s < 200) { b.updateFire(dt); s += dt; }
      return { p, s, gone };
    };
    const thatch = burn('thatch'), wood = burn('wood');
    assert.deepEqual(thatch.gone, ['burnt down']); assert.ok(Math.abs(thatch.s - 250 / 14) < 1.2, `thatch after ${thatch.s} s at ${dt}`);
    assert.ok(wood.p.burnt && !wood.gone.length); assert.ok(Math.abs(wood.p.hp - 400) <= 9, `wood has ${wood.p.hp} left at ${dt}`);
  }
});

test('what build mode shows is what the server builds: every piece, every way it snaps', async (t) => {
  const KINDS = ['foundation', 'tri', 'wall', 'doorframe', 'door', 'window', 'ceiling', 'triceil', 'pillar', 'stairs', 'roof', 'fence', 'gate', 'sleepbag', 'bed'], TIERS = ['thatch', 'wood', 'stone'];
  const s = await server(t), a = s.player('Anna'), world = s.world.get('rookgaard').world, built = {};
  a.give({ wood: 60000, thatch: 60000, fiber: 60000, stone: 60000 });
  let seed = 4; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const page = Object.assign(Object.create(Build.prototype), { world, key: 'rookgaard', nodes: [], free: true, inv: a.inv });      // build mode, as the page has it
  for (let n = 0; n < 700; n++) {
    page.pieces = s.ctx.buildings.pieces('rookgaard');
    page.sel = n < 6 ? [0, 0, 1, 2, 3, 0][n] : Math.floor(rnd() * KINDS.length); page.rot = Math.floor(rnd() * 4); page.tier = Math.floor(rnd() * 3);
    let aim = { x: PLOT.x + (rnd() - 0.5) * 24, z: PLOT.z + (rnd() - 0.5) * 24 }; aim.y = world.terrainHeight(aim.x, aim.z);
    if (page.pieces.length && rnd() < 0.8) {
      const q = page.pieces[Math.floor(rnd() * page.pieces.length)];
      aim = { x: q.x + (rnd() - 0.5) * 4, y: q.y + (rnd() - 0.1) * 3.4, z: q.z + (rnd() - 0.5) * 4 };
      if (rnd() < 0.4) aim.y = Math.max(world.terrainHeight(aim.x, aim.z), ...page.pieces.filter((c) => page.isCell(c) && Math.hypot(c.x - aim.x, c.z - aim.z) < 0.9).map((c) => page.top(c)));
    }
    a.pos = { x: aim.x + (rnd() - 0.5) * 14, z: aim.z + (rnd() - 0.5) * 14, yaw: 0 }; a.pos.y = world.terrainHeight(a.pos.x, a.pos.z);
    const pos = { ...a.pos }, p = Object.assign(page.plan_(aim), { tier: TIERS[page.tier] });
    if (page.check(p, pos)) continue;
    const no = a.build(p.kind, p.x, p.y, p.z, Math.atan2(Math.sin(p.a), Math.cos(p.a)), p.tier), at = `${p.kind} ${JSON.stringify(aim)}`;
    assert.equal(no, undefined, at);
    const made = s.last();
    assert.deepEqual([made.kind, made.tier], [p.kind, p.tier]);
    assert.ok(Math.hypot(made.x - p.x, made.y - p.y, made.z - p.z) < 0.01 && Math.abs(Math.sin((made.a - p.a) / 2)) < 0.005, `${at} is somewhere else`);
    built[p.kind] = (built[p.kind] || 0) + 1;
  }
  assert.deepEqual(Object.keys(built).sort(), [...KINDS].sort(), 'each kind was built');
});

test('repairing says so and takes the soot off; blows are shown; a raider keeps to its own way of breaking in', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil'); a.give(LOTS);
  const h = hut(s, a); s.look();
  const wall = s.ctx.buildings.near('rookgaard', { x: h.x, y: h.top, z: h.z + 1.5 }, 0.5), note = () => a.got.find((m) => m.t === 'sys')?.text;
  a.piece('repair', wall); assert.equal(note(), 'Wall is in good repair.');
  wall.burnt = true; b.got.length = 0;
  assert.equal(s.ctx.buildings.damage('rookgaard', wall.id, 300, {}), 300); s.look(1);
  assert.deepEqual(b.got.find((m) => m.hits)?.hits, [[wall.id, 300]], 'everyone near sees the blow');
  a.piece('repair', wall); assert.equal(note(), 'Repaired wall: 4 wood, 1 thatch, 1 fiber.');
  assert.equal(wall.burnt, false); assert.equal(s.rows().find((r) => r.id === wall.id).data.burnt, undefined);
  const raider = (raidOwner) => ({ x: h.x, y: h.top, z: h.z, bumped: { x: h.x, z: h.z }, aggro: true, raid: {}, raidOwner, def: { attacks: [] }, type: { smasher: 3 } });
  const mine = raider(a.character.id), theirs = raider(b.character.id);
  s.ctx.creatures = new Map([['rookgaard', { sim: { list: [mine] } }]]);
  const f = s.ctx.buildings.near('rookgaard', h.f), was = f.hp; s.look(1);
  assert.equal(f.hp, was); assert.ok(mine.bumped, 'left for the raid');
  s.ctx.creatures.get('rookgaard').sim.list = [theirs]; s.look(1);
  assert.ok(f.hp < was, 'somebody else\'s wall in its way'); assert.equal(theirs.bumped, null);
  s.ctx.creatures = null; b.got.length = 0;
  s.ctx.buildings.damage('rookgaard', wall.id, 1e6, { smasher: 3 }); s.look(1);
  assert.ok(b.got.some((m) => m.hits?.some(([id, d]) => id === wall.id && d === 0)), 'and that it broke');
  assert.equal(a.build('sleepbag', h.x, h.top, h.z), undefined); assert.match(note(), /^Your new sleeping bag is home now/);
});

/** hands a piece to somebody else, as if they had built it, back when friends could (F163) */
const give = (s, id, to) => { const p = s.ctx.buildings.pieces('rookgaard').find((q) => q.id === id); p.owner = to.character.id; return p; };

test('friends who built together before: whoever has most of the floor builds on, each keeps their own, and hears when it falls', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil'); a.give(LOTS); b.give(LOTS);
  s.ctx.party = { same: () => true };
  const x = PLOT.x, z = PLOT.z + 5; b.pos = { ...b.pos, x: b.pos.x + 4 };
  assert.equal(a.build('foundation', x, a.pos.y, z), undefined); const f = s.last();
  assert.equal(a.build('wall', x, f.y, z + 1.5), undefined); const wall = s.last();
  assert.equal(a.build('ceiling', x, f.y + 3, z), undefined); const top = s.last();
  give(s, wall.id, b); give(s, top.id, b);
  assert.match(b.build('wall', x, f.y, z - 1.5), /Only they can build on it/, 'one floor each: the first one counts');
  assert.match(a.build('wall', x, f.y, z + 1.5), /already built/); assert.equal(a.build('wall', x, f.y, z - 1.5), undefined, 'your own house, with a piece of a friend in it');
  assert.match(a.piece('remove', wall), /someone else/); assert.match(b.piece('repair', f), /someone else/);
  const wood = b.have('wood');
  s.clock.now += 60000; b.got.length = 0;
  assert.match(a.piece('remove', f) ?? '', /^$/);
  assert.equal(s.rows().length, 0, 'nothing hangs in the air');
  assert.equal(b.have('wood'), wood); assert.equal(b.got.find((m) => m.t === 'sys').text, '2 of your building pieces fell: what held them up is gone.');
});

test('the page hears which pieces are a friend\'s, and again when that changes (L137); and which stand in your own house (F163)', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil', { x: PLOT.x + 6, z: PLOT.z }); a.give(LOTS);
  let party = [], away = []; s.ctx.party = { same: (x, y) => party.includes(x) && party.includes(y), atHome: (o, id) => away.includes(o) && id === b.character.id };
  assert.equal(a.build('foundation', PLOT.x, a.pos.y, PLOT.z + 5), undefined); const hers = s.last();
  const heard = (p = b) => { p.got.length = 0; s.look(); return p.got.filter((m) => m.t === 'pieces').flatMap((m) => m.add).map((r) => [r[0], r[9], r[12], r[13]]); };
  assert.deepEqual(heard(), [[hers.id, false, false, false]]); assert.deepEqual(heard(), [], 'nothing new');
  party = [a, b].map((p) => p.character.id); assert.deepEqual(heard(), [[hers.id, false, true, false]], 'a friend\'s');
  party = []; assert.deepEqual(heard(), [[hers.id, false, false, false]]);
  away = [a.character.id]; assert.deepEqual(heard(), [[hers.id, false, true, false]], 'and while she is away');
  assert.equal(a.build('wall', PLOT.x, hers.y, PLOT.z + 6.5), undefined); const wall = s.last(); give(s, wall.id, b);
  heard(a); s.ctx.buildings.damage('rookgaard', wall.id, 30, { smasher: 3 });
  assert.deepEqual(heard(a), [[wall.id, false, false, true]], 'his wall in her house');
});

test('houses go on your own island only, and what stands elsewhere stays (F163)', async (t) => {
  Build.prototype.anywhere = false; t.after(() => { Build.prototype.anywhere = true; });
  const s = await server(t), a = s.player('Anna'); a.give(LOTS);
  assert.match(a.build('foundation', PLOT.x, a.pos.y, PLOT.z + 5), /^You can only build on your own island/);
  assert.equal(a.build('sleepbag', PLOT.x, a.pos.y, PLOT.z + 3), undefined, 'a night in the woods is no house');
  Build.prototype.anywhere = true; const h = hut(s, a, { x: PLOT.x, z: PLOT.z + 8 }); Build.prototype.anywhere = false;
  assert.match(a.build('wall', h.x + 1.5, h.top, h.z, Math.PI / 2), /your own island/);
  a.pos = { ...a.pos, x: h.x, y: h.top, z: h.z - 2.5 }; assert.equal(a.piece('open', h.door), undefined); assert.equal(a.piece('repair', h.wall) ?? '', '');
  const b = Object.create(Build.prototype); for (const [key, z, may] of [['homestead', 0, true], ['island', 5, true], ['island', 500, false], ['rookgaard', 0, false], ['lootalulu', 0, false], ['newisland', 0, false]]) {
    b.key = key; b.homeBuildAllowed = (at) => key === 'island' && at < 100; assert.equal(b.ownLand(z), may, `${key} ${z}`);
  }
});

test('a sleeping bag comes down with the floor under it (L51)', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil'); a.give(LOTS); b.give(LOTS);
  s.ctx.party = { same: () => true };
  const x = PLOT.x, z = PLOT.z + 5, ground = s.world.get('rookgaard').world.terrainHeight(x, z);
  for (const how of ['smashed', 'removed']) {
    assert.equal(a.build('foundation', x, a.pos.y, z), undefined); const f = s.last();
    assert.ok(f.y > ground + 0.05 && f.y < ground + 0.5, `${f.y - ground} above the ground`);
    assert.equal(a.build('sleepbag', x, f.y, z), undefined); const bag = s.last(); give(s, bag.id, b);
    s.look(); b.got.length = 0;
    if (how === 'smashed') s.ctx.buildings.damage('rookgaard', f.id, 1e6, {}); else a.piece('remove', f);
    b.got.length = 0; s.look();
    assert.deepEqual(s.rows().map((r) => [r.id, r.data.y]), [[bag.id, +ground.toFixed(3)]], how);
    const m = b.got.find((q) => q.t === 'pieces' && q.gone.length);
    assert.ok(m, JSON.stringify(b.got)); assert.ok(m.gone.includes(bag.id) && m.add.some((r) => r[0] === bag.id && r[4] === +ground.toFixed(3)), 'and everyone sees it there');
    assert.equal(b.piece('remove', bag), undefined);
  }
  // one that stands on two floors' worth of support stays: only its own floor counts
  assert.equal(a.build('foundation', x, a.pos.y, z), undefined); const f = s.last();
  assert.equal(a.build('foundation', x + 3, f.y, z), undefined); const g = s.last();
  assert.equal(a.build('sleepbag', x, f.y, z), undefined); const bag = s.last(); give(s, bag.id, b);
  a.piece('remove', g);
  assert.equal(s.rows().find((r) => r.id === bag.id).data.y, bag.y);
});

test('single player: a sleeping bag comes down when its floor is smashed, demolished, or lost while you were away (L51)', () => {
  const make = () => {
    const b = Object.create(Build.prototype);
    Object.assign(b, { key: 'island', world: { terrainHeight: () => 1 }, fx: null, owner: 'me', free: true, save() {}, toast() {}, cost: () => ({}),
      removePiece(p) { b.pieces.splice(b.pieces.indexOf(p), 1); }, addPiece(p) { b.pieces.push(p); return p; } });
    const floor = { kind: 'foundation', tier: 'wood', x: 0, y: 1.3, z: 0, a: 0 }, bag = { kind: 'sleepbag', tier: 'wood', x: 0, y: 1.3, z: 0, a: 0 }, wall = { kind: 'wall', tier: 'wood', x: 0, y: 1.3, z: 1.5, a: 0 };
    b.pieces = [floor, bag, wall];
    return { b, floor, bag };
  };
  for (const [how, go] of [['smashed', (b, f) => b.destroyPiece(f)], ['demolished', (b, f) => b.demolish(f, 1, true)], ['away', (b) => { b.pieces.shift(); assert.equal(b.settle(), 1); }]]) {
    const { b, floor, bag } = make();
    b.settle(); assert.equal(bag.y, 1.3, 'stays on its floor');
    go(b, floor);
    assert.deepEqual(b.pieces.map((p) => [p.kind, p.y]), [['sleepbag', 1]], how);
  }
});

test('single player: what stands on the ground is still there after a reload (H19)', () => {
  const make = (ground) => {
    const saved = [['stairs', 'thatch'], ['pillar', 'wood'], ['fence', 'wood'], ['sleepbag', 'thatch'], ['foundation', 'wood']].map(([kind, tier], i) => ({ id: 'p' + i, kind, tier, x: i * 20, y: 5, z: 0, a: 0, rep: Date.now() }));
    const b = Object.create(Build.prototype); let stored = null;
    Object.assign(b, { data: { island: saved }, pieces: [], fx: null, owner: 'local', setActive() {}, seedNodes() {}, plotMarks() {}, toast() {}, save() { stored = this.pieces.length; },
      removePiece(p) { this.pieces.splice(this.pieces.indexOf(p), 1); }, addPiece(p) { this.pieces.push({ maxHp: 100, hp: 100, ...p }); return p; } });
    return { b, world: { terrainHeight: () => ground }, group: { add() {} }, stored: () => stored };
  };
  // the page starts on the stand-in island, whose ground there is the sea's: nothing falls, and nothing is saved over
  const { b, world, group, stored } = make(-2.4);
  b.attach(world, group, 'island', true);
  assert.equal(b.pieces.length, 5); assert.equal(b.fell, 0); assert.equal(stored(), null);
  assert.equal(b.decayAt, Infinity, 'and nothing wears down there');
  // then the map's land comes
  b.attach({ terrainHeight: () => 5 }, group, 'island');
  assert.equal(b.pieces.length, 5); assert.equal(b.fell, 0); assert.ok(b.decayAt < Infinity);
  // on the real land, what has nothing under it still falls
  const other = make(-2.4); other.b.attach(other.world, other.group, 'island');
  assert.deepEqual(other.b.pieces.map((p) => p.kind), ['foundation']);
  // the page says so at every place where buildings are put on a world
  const calls = fs.readFileSync(GAME_PAGE, 'utf8').match(/\bbuild\.attach\([^\n]*?\);/g);
  assert.equal(calls.length, 3); for (const c of calls) assert.match(c, /, onStandIn\(\)\);$/);
});

test('single player: the Oracle and the chest stay on the ground under a roof somebody built (H19)', () => {
  const { groundUnderRoof } = game['app/game/zones.js'];
  const box = (lo, hi, tag) => ({ min: [0, lo, 0], max: [3, hi, 3], tag });
  const at = (...boxes) => groundUnderRoof({ terrain: {}, terrainHeight: () => 10, surfaceAt: (x, z, max) => [{ h: 10, src: { kind: 'terrain' } }, ...boxes.map((b) => ({ h: b.max[1], src: b }))]
    .filter((s) => s.h <= max).reduce((a, s) => (s.h > a.h ? s : a), { h: -Infinity, src: null }) }, 1, 1);
  assert.equal(at(), 10);
  assert.equal(at(box(14, 14.25, 'build')), 10, 'a ceiling');
  assert.equal(at(box(14, 14.25, 'build'), box(17, 17.25, 'build')), 10, 'two of them');
  assert.equal(at(box(8, 10.3, 'build'), box(14, 14.25, 'build')), 10.3, 'the floor of the house, not its roof');
  assert.equal(at(box(10, 11, 'rock')), 11, 'a rock, as before');
  // the campfire, the incubator and the grinder ask the same
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  assert.equal(page.match(/(?:= |\.)groundUnderRoof\((?:world|this\.world), /g).length, 3); assert.doesNotMatch(page, /surfaceAt\([^)]*, 50\)/);
});

test('the bed you slept in last is home, until you build a newer one (L26)', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil'), home = () => s.ctx.buildings.bed(a.area, a.character.id).id; a.give(LOTS);
  const bag = (dx) => { assert.equal(a.build('sleepbag', PLOT.x + dx, a.pos.y, PLOT.z + 1.5, 0, 'thatch'), undefined); return s.last(); };
  const one = bag(-1.5), two = bag(1.5);
  assert.equal(home(), two.id);
  assert.equal(a.piece('sleep', one), undefined); assert.match(a.got.find((m) => m.t === 'sys').text, /is home now/); assert.equal(home(), one.id);
  assert.ok(s.rows().find((r) => r.id === one.id).data.home > two.home, 'saved');
  assert.equal(b.piece('sleep', two), undefined); assert.match(b.got.find((m) => m.t === 'sys').text, /someone else's/); assert.equal(home(), one.id);
  a.pos = { ...a.pos, x: a.pos.x + 12 }; assert.match(a.piece('sleep', two), /Go closer/); a.pos = { ...a.pos, x: a.pos.x - 12 };
  const three = bag(4); assert.equal(home(), three.id);
});

/** a hut of n × m cells with a ceiling, and a page in build mode beside it (H2/M1: what Freddy ran into in a big house) */
async function floorAbove(t, kinds) {
  const s = await server(t), page = Object.assign(Object.create(Build.prototype), { world: s.world.get('rookgaard').world, key: 'rookgaard', nodes: [], free: true, rot: 0, tier: 1 });
  const y = 20, at = (kind, x, up, z, a = 0) => ({ kind, tier: 'wood', x: PLOT.x + x, y: y + up, z: PLOT.z + z, a });
  page.pieces = kinds.map((k) => at(...k));
  const plan = (kind, x, up, z, rot = 0) => { page.sel = PIECES.findIndex((q) => q.k === kind); page.rot = rot; const p = page.plan_({ x: PLOT.x + x, y: y + up, z: PLOT.z + z }); return { p, why: page.check(p, { x: 0, y: 0, z: 0 }), at: [p.x - PLOT.x, p.y - y, p.z - PLOT.z].map((v) => +v.toFixed(2)) }; };
  return { s, page, plan };
}

test('upstairs every wall stands on the floor, also where there is a wall below', async (t) => {
  const { page, plan } = await floorAbove(t, [['foundation', 0, 0, 0], ['foundation', 3, 0, 0], ['wall', 0, 0, 1.5], ['wall', -1.5, 0, 0, Math.PI / 2], ['wall', 3, 0, 1.5], ['ceiling', 0, 3, 0], ['ceiling', 3, 3, 0]]);
  const floor = page.top(page.pieces.at(-1)) - 20;
  for (const up of [2.9, 3.3, 4, 5]) { const w = plan('wall', 0, up, 1.4); assert.deepEqual([w.at, w.why], [[0, +floor.toFixed(2), 1.5], null], 'aimed at ' + up); }
  assert.equal(plan('wall', 1.5, 3.3, 0).at[1], +floor.toFixed(2), 'and the one in the middle of the room');
  // a wall from before, straight on the wall below: still taken, no second one 25 cm higher
  page.pieces.push({ kind: 'wall', tier: 'wood', x: PLOT.x, y: 23, z: PLOT.z + 1.5, a: 0 });
  assert.equal(page.slotTaken({ kind: 'wall', x: PLOT.x, y: 20 + floor, z: PLOT.z + 1.5, a: 0 }), true);
  page.pieces = page.pieces.filter((q) => q.kind !== 'ceiling' && q.y < 21);
  assert.deepEqual(plan('wall', 0, 4, 1.4).at, [0, 3.25, 1.5], 'just as high without a floor there, over a stairwell');
});

test('the walls and pillars round a stairwell are as high as the rest, with a strip where the ceiling would be', async (t) => {
  const s = await server(t), a = s.player('Anna'); a.give(LOTS); a.give(LOTS);
  const x = PLOT.x, z = PLOT.z + 5, all = () => s.ctx.buildings.pieces('rookgaard'), at = (kind, dx, up, dz) => all().find((q) => q.kind === kind && Math.hypot(q.x - x - dx, q.y - top - up, q.z - z - dz) < 0.05);
  const put = (...k) => assert.equal(a.build(...k), undefined, k.join());
  put('foundation', x, a.pos.y, z); const top = s.last().y; put('foundation', x + 3, top, z);
  // two squares: a floor upstairs on the right, a stairwell on the left
  put('wall', x, top, z + 1.5); put('wall', x + 3, top, z + 1.5); put('pillar', x - 1.5, top, z - 1.5); put('ceiling', x + 3, top + 3, z);
  a.pos.y = top + 3.25;
  for (const [kind, dx, dz] of [['window', 0, 1.5], ['wall', 3, 1.5], ['pillar', -1.5, -1.5]]) { put(kind, x + dx, top + 3.25, z + dz); assert.ok(at(kind, dx, 3.25, dz), kind + ' upstairs'); }
  const well = at('window', 0, 3.25, 1.5), post = at('pillar', -1.5, 3.25, -1.5), foot = (q) => +(Math.min(...q.boxes.map((b) => b.min[1])) - top).toFixed(2);
  assert.deepEqual([well, post, at('wall', 3, 3.25, 1.5)].map(foot), [3, 3, 3.25], 'only over the stairwell is there a gap to fill');
  assert.match(a.build('window', x, top + 3.25, z + 1.5), /already built/);
  put('ceiling', x, top + 6.25, z); assert.deepEqual([well, post].map(foot), [3, 3], 'a roof over them changes nothing');
  // the stairwell is closed: the strips go. It's opened again: they're back, and nothing falls
  put('ceiling', x, top + 3, z); assert.deepEqual([well, post].map(foot), [3.25, 3.25]);
  a.piece('remove', at('ceiling', 0, 3, 0)); assert.deepEqual([well, post].map(foot), [3, 3]); assert.ok(!well.gone && !post.gone);
  assert.ok(!('sill' in s.rows().find((r) => r.id === well.id).data), 'worked out, not saved');
  // the wall below goes: the one over the stairwell comes down
  a.piece('remove', at('wall', 0, 0, 1.5)); assert.ok(well.gone && !post.gone);
});

test('walls built before straight on the wall below stay where they are; a fence still goes right on a wall', async (t) => {
  const { page, plan } = await floorAbove(t, [['foundation', 0, 0, 0], ['wall', 0, 0, 1.5], ['wall', 0, 3, 1.5], ['wall', 0, 0, -1.5], ['pillar', -1.5, 0, -1.5], ['pillar', -1.5, 3, -1.5]]);
  for (const q of page.pieces) { assert.ok(page.supported(q)); assert.equal(page.sill(q), false); }
  assert.equal(plan('pillar', -1.5, 4, -1.5).why, 'Something is already built there');
  assert.deepEqual(plan('fence', 0, 3.1, -1.5).at, [0, 3, -1.5]);
});

test('a piece takes the nearest free spot; with none it says the spot is taken', async (t) => {
  const { page, plan } = await floorAbove(t, [['foundation', 0, 0, 0], ['foundation', 0, 0, 3], ['wall', 0, 0, -1.5], ['roof', 0, 3, 0]]);
  const second = plan('roof', 0, 3.75, 0); assert.deepEqual([second.at, second.why], [[0, 4.5, 3], null], 'the second row, aimed at the middle of the first');
  page.pieces.push({ ...second.p, tier: 'wood' });
  page.pieces = page.pieces.filter((q) => q.kind !== 'roof'); page.pieces.push({ kind: 'ceiling', tier: 'wood', x: PLOT.x, y: 23, z: PLOT.z, a: 0 });
  const up = plan('roof', 0, 3.1, -0.8); assert.equal(up.why, null); assert.ok(up.at[1] > 3.2, 'on the ceiling over an outer wall, not in it');
  page.pieces = [page.pieces.find((q) => q.kind === 'foundation'), { kind: 'doorframe', tier: 'wood', x: PLOT.x, y: 20, z: PLOT.z - 1.5, a: 0 }, { kind: 'door', tier: 'wood', x: PLOT.x, y: 20, z: PLOT.z - 1.5, a: 0 }];
  assert.equal(plan('door', 0, 1.2, -1.4).why, 'Something is already built there');
});

test('on a corner a roof slopes up from the wall you aim at, whichever was built first (M16)', async (t) => {
  const north = ['wall', 0, 0, -1.5], west = ['wall', -1.5, 0, 0, Math.PI / 2], up = (p) => [Math.sin(p.a), Math.cos(p.a)].map((v) => Math.round(v) + 0);
  for (const walls of [[north, west], [west, north]]) {
    const { plan } = await floorAbove(t, [['foundation', 0, 0, 0], ...walls]);
    const n = plan('roof', 0, 2.9, -1.4), w = plan('roof', -1.4, 2.9, 0);
    assert.deepEqual([n.at, n.why, up(n.p)], [[0, 3, 0], null, [0, 1]], 'aimed at the north wall it rises to the south');
    assert.deepEqual([w.at, w.why, up(w.p)], [[0, 3, 0], null, [1, 0]], 'aimed at the west wall it rises to the east');
  }
});

/** floorAbove, with its pieces standing in the world of the page */
async function standing(t, kinds) {
  const { page, plan } = await floorAbove(t, kinds), solid = () => page.pieces.flatMap((q) => q.boxes);
  for (const q of page.pieces) q.boxes = page.aabbs(q).map(([min, max]) => ({ min, max }));
  page.world = Object.assign(Object.create(page.world), { nearRect: solid, near: solid });
  return { page, says(...where) { const { p, why } = plan(...where); assert.equal(why, null, 'it may go there'); return page.advice(p); } };
}
const FLOOR = [-3, 0, 3].flatMap((x) => [-3, 0, 3].map((z) => ['foundation', x, 0, z])), EAST = Math.PI / 2, TURN = 'No room to step on: turn it';

test('a staircase with its foot against a wall says there is no room to step on, and may still go there (M18)', async (t) => {
  const says = async (...extra) => { const { says } = await standing(t, [...FLOOR, ...extra]); return [0, 1, 2, 3].map((turn) => says('stairs', 0, 0, 0, turn)); };
  assert.deepEqual(await says(), ['', '', '', '']);
  const n = await says(['wall', 0, 0, -1.5]), w = await says(['wall', -1.5, 0, 0, EAST]);
  for (const s of [n, w]) assert.deepEqual([...s].sort(), ['', '', '', TURN], 'only with the foot to the wall');
  assert.notEqual(n.indexOf(TURN), w.indexOf(TURN));
  // through a doorway you get on, also when the door is closed
  assert.deepEqual(await says(['doorframe', 0, 0, -1.5], ['door', 0, 0, -1.5]), ['', '', '', '']);
  assert.match(fs.readFileSync(GAME_PAGE, 'utf8'), /status\(why \|\| note \|\| cond/);
});

test('a staircase with its foot over the edge of a high floor says so too (M22)', async (t) => {
  const { says } = await standing(t, [['foundation', 0, 0, 0], ['foundation', 3, 0, 0]]);
  assert.deepEqual([0, 1, 2, 3].map((turn) => says('stairs', 0, 0, 0, turn)).sort(), ['', TURN, TURN, TURN], 'only one side has a floor in front of it');
});

test('what would shut off stairs that stand already says so, and may still go there (M22)', async (t) => {
  const shut = 'This blocks the stairs', stairs = ['stairs', 0, 0, 0, 0], sides = [[0, -1.4], [0, 1.4], [-1.4, 0], [1.4, 0]];
  const { says } = await standing(t, [...FLOOR, stairs]);
  const front = (kind) => sides.map(([x, z]) => says(kind, x, 1.5, z));
  assert.deepEqual(front('wall'), [shut, '', '', ''], 'only the side with the lowest step'); assert.deepEqual(front('window'), [shut, '', '', '']);
  assert.deepEqual(front('doorframe'), ['', '', '', ''], 'a doorway leaves room');
  assert.equal(says('pillar', -1.5, 1, -1.5), '', 'and so does a pillar at the corner');
  const old = await standing(t, [...FLOOR, stairs, ['wall', 0, 0, -1.5]]);
  assert.equal(old.says('wall', 0, 1.5, -4.4), '', 'nothing more to say about stairs that were shut off before');
});

test('a door goes in the doorway you look through, however far behind it the dot lands (M26)', async (t) => {
  const { page, plan } = await floorAbove(t, [['foundation', 0, 0, 0], ['foundation', 0, 0, 3], ['doorframe', 0, 0, -1.5], ['doorframe', 0, 0, 4.5]]);
  const from = (x, up, z) => { page.camera = { getWorldPosition: (v) => v.set(PLOT.x + x, 20 + up, PLOT.z + z) }; };
  assert.equal(plan('door', 0, 0, -6).why, 'Doors go in a doorframe', 'no camera, nothing to look through');
  from(0, 1.6, 2); const d = plan('door', 0, 0, -6); assert.deepEqual([d.at, d.why], [[0, 0, -1.5], null]);
  assert.deepEqual(plan('door', 0.5, 0, 9).at, [0, 0, 4.5], 'the other way');
  assert.equal(plan('door', 7, 0, -6).why, 'Doors go in a doorframe', 'past the side of it');
  from(0, 1.6, 9); page.pieces.push({ kind: 'door', tier: 'wood', x: PLOT.x, y: 20, z: PLOT.z + 4.5, a: 0 });
  assert.deepEqual(plan('door', 0, 0, -6).at, [0, 0, -1.5], 'two in a row: the one without a door');
});

test('two players on one spot: the second is refused, and nothing is built beside it', async (t) => {
  const s = await server(t), a = s.player('Anna'); a.give(LOTS); const h = hut(s, a), n = s.rows().length;
  assert.match(a.build('wall', h.x, h.top, h.z + 1.5), /already built/); assert.match(a.build('ceiling', h.x, h.top + 3, h.z), /already built/);
  assert.equal(s.rows().length, n);
});

test('furniture stands on the floor into the corners of a room, on the page and on the server', async (t) => {
  const { page } = await floorAbove(t, [['foundation', 0, 0, 0, 0.4], ['ceiling', 0, 3, 0, 0.4], ['triceil', 10, 3, 0, 0.4]]);
  Object.assign(page, { decorSel: () => ({ id: 'f_table' }), drot: 0 });
  for (const q of page.pieces) for (const c of page.corners(q)) for (const [k, on] of [[0.97, true], [1.4, false]]) {
    const p = page.planDecor({ x: q.x + (c.x - q.x) * k, y: page.top(q) + 0.01, z: q.z + (c.z - q.z) * k });
    assert.equal(Math.abs(p.y - page.top(q)) < 0.01, on, `${q.kind}, ${k} of the way to a corner`);
  }
});

test('furniture comes down with its floor: to the floor below, or the ground (M1)', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil'); a.give(LOTS);
  const h = hut(s, a), bench = (x, y, z) => { assert.equal(a.say({ t: 'decor', d: 'w_bench', x, y, z, yaw: 0 }), undefined); return s.last(); }, yOf = (p) => s.rows().find((r) => r.id === p.id)?.data.y;
  const ground = +s.world.get('rookgaard').world.terrainHeight(h.x + 0.3, h.z + 0.4).toFixed(3);
  a.pos = { ...a.pos, y: h.top }; const up = bench(h.x + 0.3, h.top + 3.25, h.z + 0.4);
  assert.ok(Math.abs(up.y - h.top - 3.25) < 0.01, 'on the ceiling');
  s.look(); b.got.length = 0;
  assert.equal(a.piece('remove', h.ceiling), undefined); s.look();
  assert.equal(yOf(up), +h.top.toFixed(3), 'on the floor below');
  const m = b.got.find((q) => q.t === 'pieces' && q.gone.includes(up.id)); assert.ok(m, 'everyone is told');
  assert.equal(b.got.filter((q) => q.t === 'decor').at(-1).add.find((r) => r[0] === up.id)[3], +h.top.toFixed(3));
  s.ctx.buildings.damage('rookgaard', h.f.id, 1e6, {});
  assert.equal(yOf(up), ground, 'and then on the ground'); assert.ok(s.world.blocked('rookgaard', h.x + 0.3, ground + 0.5, h.z + 0.4), 'where it is solid');
  // one that was left hanging before this was fixed
  s.db.worldObjects.update(up.id, { ...s.rows()[0].data, y: ground + 3 });
  const again = await server(t, s.db, s.clock); again.look();
  assert.equal(again.rows()[0].data.y, ground);
});

test('a bed goes where you aim, square with the floor, and not through furniture or a wall (M1)', async (t) => {
  const { s, page, plan } = await floorAbove(t, [['foundation', 0, 0, 0], ['foundation', 3, 0, 0], ['wall', 0, 0, 1.5], ['wall', 3, 0, 1.5]]);
  assert.deepEqual([plan('bed', 1.2, 0, -0.3).at, plan('bed', 1.2, 0, -0.3).why], [[1.2, 0, -0.3], null], 'also across two squares');
  const near = plan('bed', 0.2, 0, 1.3); assert.equal(near.why, null); assert.ok(near.at[2] < 0.5 && near.at[2] > 0, `beside the wall, not in it: ${near.at}`);
  const edge = plan('bed', -1.4, 0, -1.4); assert.equal(edge.why, null); assert.ok(edge.at[0] > -1.1 && edge.at[2] > -0.6, `with all its feet on the floor: ${edge.at}`);
  // a table where you aim: beside it on the way to the middle, and with no room there, a word about it
  const table = { kind: 'decor', d: 'f_table', tier: 'wood', x: PLOT.x + 3, y: 20, z: PLOT.z - 0.3, a: 0 };
  page.pieces.push(table);
  assert.equal(plan('bed', 3, 0, -0.3).why, 'Something is in the way'); assert.equal(plan('sleepbag', 3, 0, -0.3).why, 'Something is in the way');
  page.pieces.push({ ...plan('bed', 0, 0, 0).p, tier: 'wood' });
  assert.ok(plan('bed', 0.3, 0, 0).why, 'nor through another bed');
  // the server puts it where the page showed it, and refuses one in the furniture
  const a = s.player('Anna'); a.give(LOTS); const h = hut(s, a);
  assert.equal(a.say({ t: 'decor', d: 'w_bench', x: h.x - 0.4, y: h.top, z: h.z + 1, yaw: 0 }), undefined);
  assert.match(a.build('bed', h.x, h.top, h.z), /in the way/);
  assert.equal(a.build('bed', h.x + 0.2, h.top, h.z - 0.75, Math.PI / 2), undefined);
  const made = s.last(); assert.deepEqual([made.kind, made.x, made.z], ['bed', +(h.x + 0.2).toFixed(3), +(h.z - 0.75).toFixed(3)]);
});

test('two decorations don\'t stand in one spot, but a chair goes under a table and a rug under both (M1)', async (t) => {
  const { page } = await floorAbove(t, [['foundation', 0, 0, 0], ['wall', 0, 0, 1.5]]), put = (d, x, z, y = 0) => ({ kind: 'decor', d, tier: 'wood', x: PLOT.x + x, y: 20 + y, z: PLOT.z + z, a: 0 }), way = (...p) => page.inTheWay(put(...p));
  page.pieces.push(put('f_plant', -1, -1), put('f_table', 0.4, 0));
  assert.equal(way('f_plant', -0.93, -1), true); assert.equal(way('f_plant', -0.4, -1), false);
  assert.equal(way('f_chair', 0.4, 0.55), false, 'pushed under the table'); assert.equal(way('f_chair', 0.4, 0.1), true, 'in the middle of it');
  assert.equal(way('f_rug', 0.4, 0), false); page.pieces.push(put('f_rug', 0.4, 0)); assert.equal(way('f_rug', 0.5, 0), true); assert.equal(way('f_plant', 0.4, -0.8), false, 'on the rug');
  assert.equal(way('f_plant', -1, -1, 3.25), false, 'a floor higher');
  page.pieces.push(put('t_rat', 0, 1.37, 1.5)); assert.equal(way('t_orc', 0.1, 1.37, 1.5), true); assert.equal(way('t_orc', 0.9, 1.37, 1.5), false);
  assert.equal(page.checkDecor(put('f_plant', -1, -1)), 'Something is in the way');
});

test('a trophy aimed through a window says why it doesn\'t go there (M1)', async (t) => {
  const { page } = await floorAbove(t, [['foundation', 0, 0, 0], ['window', 0, 0, 1.5], ['wall', 1.5, 0, 0, Math.PI / 2]]), from = { x: PLOT.x, y: 21.6, z: PLOT.z - 1 };
  Object.assign(page, { decorSel: () => ({ id: 't_rat', wall: true, h: 0.9 }), drot: 0, camera: { getWorldPosition: (v) => v.set(from.x, from.y, from.z) } });
  const why = (x, up, z) => page.planDecor({ x: PLOT.x + x, y: 20 + up, z: PLOT.z + z }).needSnap;
  assert.match(why(0, 1.2, 5), /beside the opening/); assert.equal(why(-4, 0, -1), 'Aim at a wall you built'); assert.equal(why(1.45, 1.5, 0), undefined);
});

test('what lies in a house stays, up to 100 things for each owner, and what lies outside still crumbles', async (t) => {
  const s = await server(t), a = s.player('Anna'); a.give(LOTS);
  const h = hut(s, a), RUBY = 2147, items = () => s.db.worldObjects.forArea('rookgaard').filter((r) => r.kind === 'item');
  const lay = (x, z, y, more) => bags.dropAt(s.ctx, 'rookgaard', RUBY, 1, { x, y, z }, more)();
  const inside = lay(h.x, h.z, h.top), arrow = lay(h.x + 0.5, h.z, h.top, { shot: true }), upstairs = lay(h.x, h.z, h.top + 3.25), pack = lay(h.x - 0.5, h.z, h.top, { inside: [[RUBY, 1]], until: s.clock.now + 1000, by: 'Anna' });
  const outside = lay(h.x + 20, h.z, a.pos.y), high = lay(h.x, h.z, h.top + 12);
  for (let i = 0; i < 230; i++) lay(h.x + 30, h.z, a.pos.y);
  const has = (gid) => items().some((r) => r.id === gid);
  assert.deepEqual([inside, upstairs, pack].map(has), [true, true, true], 'in the house, on its upper floor, and a backpack');
  assert.deepEqual([outside, arrow, high].map(has), [false, false, false], 'outside, a spent arrow, and far above the house');
  assert.equal(items().length, 200 + 3, 'and they take nobody\'s room');
  s.clock.now += 3600e3; s.ctx.tick.n = 100; bags.tick(s.ctx);
  assert.ok(has(pack), 'the backpack stays after its days');
  for (let i = 0; i < 150; i++) lay(h.x, h.z, h.top);
  for (let i = 0; i < 205; i++) lay(h.x + 30, h.z, a.pos.y);
  assert.equal(items().filter((r) => Math.abs(r.data.x - h.x) < 2).length, 100, 'the oldest hundred in the house');
  assert.ok(has(inside));
  for (const p of [...s.ctx.buildings.pieces('rookgaard')]) if (p.kind === 'foundation' || p.kind === 'ceiling') s.ctx.buildings.damage('rookgaard', p.id, 1e9);
  for (let i = 0; i < 205; i++) lay(h.x + 30, h.z, a.pos.y);
  assert.ok(!has(inside), 'without the house it is like anything else');
});

test('L83: what lay on a floor falls when that goes, where everyone sees it and can pick it up', async (t) => {
  const db = openDb(':memory:'), clock = { now: 1.7e12 };
  let s = await server(t, db, clock);
  const a = s.player('Anna'); a.give(LOTS);
  const h = hut(s, a), RUBY = 2147, up = h.top + 3.25, row = (gid) => db.worldObjects.forArea('rookgaard').find((r) => r.id === gid)?.data;
  const lay = (x, y, z, more) => bags.dropAt(s.ctx, 'rookgaard', RUBY, 1, { x, y, z }, more)(), see = () => { a.got.length = 0; s.ctx.tick.n = 5; bags.tick(s.ctx); return a.got.filter((m) => m.t === 'items'); };
  const high = lay(h.x, up, h.z), wall = lay(h.x, up, h.z + 1.5), low = lay(h.x + 0.6, h.top, h.z), far = lay(h.x + 6, h.top + 2, h.z), pack = lay(h.x - 0.6, up, h.z, { inside: [[RUBY, 3]], until: clock.now + 1e9, by: 'Anna' });
  see();
  s.ctx.buildings.damage('rookgaard', h.ceiling.id, 1e9);
  assert.ok(Math.abs(row(high).y - h.top) < 0.02, `on the floor below: ${row(high).y - h.top}`);
  assert.ok(row(wall).y < h.top + 0.1 && Math.abs(row(wall).z - h.z - 1.5) > 0.3, 'beside the wall, not on top of it');
  assert.deepEqual([row(pack).inside, row(pack).by], [[[RUBY, 3]], 'Anna'], 'a backpack with everything in it');
  assert.deepEqual([row(low).y, row(far).y].map((y) => Math.round((y - h.top) * 10) / 10), [0, 2], 'and nothing else moves');
  const [m] = see(); assert.deepEqual(m.gone.sort(), [high, wall, pack].sort()); assert.ok(m.add.some(([gid, , , , y]) => gid === high && Math.abs(y - h.top) < 0.02)); assert.equal(m.packs[0][0], pack);
  a.pos = { ...a.pos, x: h.x, y: h.top, z: h.z - 0.8 }; clock.now += 1000;
  assert.ok(a.inv.bagIndex(RUBY) < 0); bags.messages.pickup(a, { t: 'pickup', gid: high }, s.ctx); assert.ok(a.inv.bagIndex(RUBY) >= 0 && !row(high), 'picked up');
  // the foundation goes, with everything on it, and the server starts again
  s.ctx.buildings.damage('rookgaard', h.f.id, 1e9);
  assert.ok(Math.abs(row(low).y - s.world.heightAt('rookgaard', h.x + 0.6, h.z)) < 0.05 && row(low).y < h.top - 0.02, 'on the land');
  await s.ctx.emit('save'); t.mock.restoreAll(); s = await server(t, db, clock);
  const b = s.player('Bertil'); s.ctx.tick.n = 5; bags.tick(s.ctx);
  assert.deepEqual(b.got.find((x) => x.t === 'items').add.map(([gid, , , , y]) => [gid, y]).sort(), [wall, low, far, pack].map((gid) => [gid, row(gid).y]).sort());
});

test('a turned roof hangs on the wall and slopes down over a balcony, online too (F134)', async (t) => {
  const up = (p) => [Math.sin(p.a), Math.cos(p.a)].map((v) => Math.round(v) + 0);
  for (const kind of ['wall', 'doorframe', 'window']) {
    const { page, plan } = await floorAbove(t, [['foundation', 0, 0, 0], ['foundation', 0, 0, 3], [kind, 0, 0, 1.5]]);
    for (const turn of [0, 2]) { const p = plan('roof', 0, 2.8, 1.3, turn); assert.deepEqual([p.at, p.why, up(p.p)], [[0, 3, 0], null, [0, -1]], 'as before: it rises away from the wall'); }
    for (const turn of [1, 3]) {
      const out = plan('roof', 0, 2.8, 1.3, turn), back = plan('roof', 0, 2.8, 1.7, turn);
      assert.deepEqual([out.at, out.why, up(out.p)], [[0, 1.5, 0], null, [0, 1]], 'its upper edge is on top of the wall');
      assert.deepEqual([back.at, back.why, up(back.p)], [[0, 1.5, 3], null, [0, -1]], 'on the other side of the wall');
    }
    const { p } = plan('roof', 0, 2.8, 1.3, 1); page.pieces.push(p);
    assert.equal(plan('roof', 0, 2.8, 1.3, 1).p.z > PLOT.z + 1, true, 'taken on this side'); assert.ok(page.supported(p));
    page.pieces = page.pieces.filter((q) => q.kind !== kind); assert.equal(page.supported(p), false, 'without the wall it falls');
  }
  // nothing but a wall holds it by that edge
  const { page } = await floorAbove(t, [['foundation', 0, 0, 0], ['fence', 0, 0, 1.5]]);
  assert.equal(page.supported({ kind: 'roof', x: PLOT.x, y: 21.5, z: PLOT.z, a: 0 }), false);
  // the server builds it where the page shows it, and it comes down with its wall
  const s = await server(t), a = s.player('Anna'); a.give(LOTS); a.give(LOTS);
  const x = PLOT.x, z = PLOT.z + 5, all = () => s.ctx.buildings.pieces('rookgaard'), roofs = () => all().filter((q) => q.kind === 'roof');
  assert.equal(a.build('foundation', x, a.pos.y, z), undefined); const top = s.last().y;
  assert.equal(a.build('wall', x, top, z + 1.5), undefined); const wall = s.last();
  assert.ok(a.build('roof', x, top + 1, z, 0), 'not halfway down the wall');
  assert.equal(a.build('roof', x, top + 1.5, z, 0), undefined);
  assert.deepEqual(roofs().map((q) => [+(q.y - top).toFixed(2), up(q)]), [[1.5, [0, 1]]]);
  assert.equal(a.build('roof', x, top + 3, z + 3, 0), undefined, 'the roof of the house goes on from it');
  assert.equal(a.piece('remove', wall), undefined); assert.equal(roofs().length, 0);
});
