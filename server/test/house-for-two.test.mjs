import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { check, checkServer } from '../shared/protocol.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { createWorld } from '../src/world/index.mjs';
import { openInventory } from '../src/characters.mjs';
import * as bags from '../src/inventory.mjs';
import * as build from '../src/build.mjs';

const game = loadGameModules().modules, { Build, PIECES, BUILD_MATERIALS: MAT, DECAY_HOURS } = game['app/game/build.js'];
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


/** Anna's hut with Bertil in it; they are not in a party (any more) */
async function two(t) {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil', { x: PLOT.x + 2, z: PLOT.z });
  a.give(LOTS);
  const h = hut(s, a);
  Object.assign(b.pos, { x: h.x, y: h.top, z: h.z });
  return { s, a, b, h };
}

test('L233: whoever is inside a house gets out through its door, and nobody gets in with that', async (t) => {
  const { s, b, h } = await two(t), open = () => s.ctx.buildings.near('rookgaard', { x: h.x, y: h.top, z: h.z - 1.5 }, 0.5).open;
  Object.assign(b.pos, { z: h.z - 2.6 });
  assert.match(b.piece('open', h.door), /belongs to someone else/, 'from outside it stays shut');
  Object.assign(b.pos, { z: h.z });
  assert.equal(b.piece('open', h.door), undefined);
  assert.ok(s.rows().find((r) => r.id === h.door.id).data.open, 'it is open');
  assert.match(b.piece('close', h.door), /belongs to someone else/);
  assert.match(b.piece('remove', h.wall), /belongs to someone else/, 'and nothing else is theirs');
});

test('L233: two friends sleep in two beds, and a third lies down beside them', async (t) => {
  const { s, a, h } = await two(t), B = s.ctx.buildings, at = { x: h.x, y: h.top, z: h.z };
  assert.equal(B.bedNear('rookgaard', at), null);
  assert.equal(a.build('foundation', h.x + 3, h.top, h.z), undefined);
  const put = (x) => { assert.equal(a.build('sleepbag', h.x + x, h.top, h.z), undefined); return B.near('rookgaard', { x: h.x + x, y: h.top, z: h.z }, 0.3); };
  const far = put(2.5), near = put(-0.6);
  assert.equal(near.kind, 'sleepbag'); assert.equal(B.bedNear('rookgaard', at), near, 'the nearest, not the oldest');
  const lie = (who, q) => s.db.sleepers.put({ characterId: who.character.id, area: 'rookgaard', x: q.x, y: q.y + 0.36, z: q.z });
  const [anna, bertil] = s.ctx.players.values();
  lie(anna, near); assert.equal(B.bedNear('rookgaard', at), far, 'the one nobody lies in');
  lie(bertil, far); const q = B.bedNear('rookgaard', at);
  assert.ok(q.taken); assert.equal(q.x, near.x);
  s.db.sleepers.remove(anna.character.id); assert.equal(B.bedNear('rookgaard', at), near);
});

test('L233: whose house wore out while they were away hears it once when they are back', async (t) => {
  const { s, a } = await two(t), HOURS = (DECAY_HOURS + 1) * HOUR;
  s.ctx.players.delete(a.character.id);
  s.clock.now += HOURS; s.look(100);
  assert.equal(s.rows().length, 0);
  a.got.length = 0; s.ctx.players.set(a.character.id, a); s.ctx.emit('player:enter', a);
  const said = () => a.got.filter((m) => m.t === 'sys' && /While you were away/.test(m.text)).map((m) => m.text);
  assert.equal(said().length, 1); assert.match(said()[0], /^While you were away, 5 of your building pieces on .+ wore out and fell down\./);
  a.got.length = 0; s.ctx.emit('player:enter', a);
  assert.equal(said().length, 0);
});
