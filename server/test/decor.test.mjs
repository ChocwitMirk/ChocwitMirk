// Decorations and the crafting bench on the server (S52): the catalogue is the game's, a bench is placed with materials,
// kits are crafted there and placed for free, locked ones are refused, picking one up gives everything back,
// upgrades raise attack in the server's own sums, and a loot chest opens your chest storage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { check, checkServer } from '../shared/protocol.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { createWorld } from '../src/world/index.mjs';
import { openInventory } from '../src/characters.mjs';
import * as bags from '../src/inventory.mjs';
import * as build from '../src/build.mjs';
import * as decor from '../src/decor.mjs';
import { toolTalk } from '../src/tools.mjs';

const game = loadGameModules().modules, { BUILD_MATERIALS: MAT } = game['app/game/build.js'];
// these try how building works, on the old Mainland's flat ground, where no house may go any more (F163)
game['app/game/build.js'].Build.prototype.anywhere = true;
const PLOT = { x: -120, z: -160 };

test('the catalogue and the bench are the game\'s', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), src = fs.readFileSync(new URL('../src/decor.mjs', import.meta.url), 'utf8');
  for (const line of src.split('\n')) {
    const m = /^(F|K)\((.*)\);$/.exec(line.trim()) || /^\s*\{ tab: .*\},$/.exec(line) || /^export const UPGRADE = (.*);$/.exec(line);
    if (!m) continue;
    const want = line.trim().replace(/^export const UPGRADE = /, 'const UPGRADE = ');
    assert.ok(page.includes(want), `the game changed: ${want}`);
  }
  for (const D of decor.DECOR) assert.ok(page.includes(`'${D.id.replace(/^t_/, '')}'`) || page.includes(`'${D.id}'`), D.id);
  assert.ok(page.includes("const benchNear = (P) => decorNear(P, ['w_bench'], 2.3);") && page.includes("const lootChestNear = (P) => decorNear(P, ['c_wood', 'c_iron'], 2.0);"));
  assert.ok(page.includes("D.push({ id: 'w_bench', cat: 'Workshop', name: 'Crafting bench', box: [1.9, 1.05, 0.95], cost: { wood: 25, stone: 10, fiber: 5 }"));
});

test('a bench, kits, unlocks, upgrades and a loot chest', async (t) => {
  const clock = { now: 1.7e12 };
  t.mock.method(Date, 'now', () => clock.now);
  const errors = [], log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e && e.stack}`) }, db = openDb(':memory:');
  const world = await createWorld({ game, keys: [], startArea: 'rookgaard' });
  const ctx = { db, game, world, players: new Map(), config: { world: { start_area: 'rookgaard' } }, tick: { n: 0, dt: 0.05 }, log, ...createEvents(log) };
  bags.start(ctx); decor.start(ctx); build.start(ctx);
  t.after(() => { assert.deepEqual(errors, []); });
  const account = db.accounts.create({ name: 'Dee', passHash: 'x' }), data = { inv: {} };
  openInventory(ctx, data.inv, 'knight').L.exp = 4200;
  const pos = { ...world.standSpot('rookgaard', PLOT.x, PLOT.z), yaw: 0 };
  const { id } = db.characters.create({ accountId: account.id, name: 'Dee', vocation: 'knight', level: 8, xp: 4200, area: 'rookgaard', ...pos, hp: 100, mana: 10, look: {}, data });
  const s = { account, character: db.characters.byId(id), area: 'rookgaard', pos, seq: 0, sees: new Set(), got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(structuredClone(m)); } };
  ctx.players.set(id, s); ctx.emit('player:enter', s);
  const inv = bags.inventoryOf(ctx, s), M = { ...MAT, iron: 5880, gold: 2157 };
  const give = (o) => bags.change(ctx, [s], () => { for (const [m, n] of Object.entries(o)) assert.ok(inv.give(M[m] ?? Number(m), n)); });
  const say = (m, pieces = build.messages) => { const r = check(m); assert.ok(r.ok, r.error); clock.now += 1000; s.got.length = 0; (pieces[m.t] || decor.messages[m.t])(s, r.msg, ctx); const e = s.got.find((x) => x.t === 'sys'); return e?.kind === 'warn' ? e.text : undefined; };
  const mine = () => ctx.buildings.pieces('rookgaard').filter((q) => q.kind === 'decor');
  const has = (item) => inv.L.bag.includes(item);

  // no bench, no crafting; a bench costs materials
  assert.match(say({ t: 'craft', id: 40310 }), /crafting bench/);
  const at = { x: pos.x + 2, y: pos.y, z: pos.z, yaw: 0 };
  assert.match(say({ t: 'decor', d: 'w_bench', ...at }), /^Needs /);
  give({ wood: 300, stone: 100, fiber: 100, thatch: 50, iron: 20, gold: 2 });
  assert.equal(say({ t: 'decor', d: 'w_bench', ...at }), undefined);
  assert.equal(mine().length, 1);
  assert.ok(world.blocked('rookgaard', at.x, mine()[0].y + 0.5, at.z), 'a bench is solid');
  // furniture isn't unlocked yet, but a kit from the bench is
  assert.match(say({ t: 'decor', d: 'f_table', x: pos.x - 2, y: pos.y, z: pos.z, yaw: 0 }), /isn't unlocked/);
  s.pos = { ...pos, x: at.x - 1.5 };
  assert.equal(say({ t: 'craft', id: 40310 }), undefined);
  assert.ok(has(40310), 'the table kit');
  // a full backpack: whoever uses up the last of a material has room for what they made, and nobody else
  {
    const L = inv.L, keep = structuredClone({ bag: L.bag, stack: L.stack }), size = inv.bagSize(), cost = decor.CRAFT.find((r) => r.id === 40310).cost, mats = Object.keys(cost), full = (more) => {
      L.bag = [...mats.map((m) => M[m]), ...Array(size - mats.length).fill(2376)]; L.stack = Object.fromEntries(mats.map((m) => [M[m], cost[m] + more])); };
    full(1); assert.match(say({ t: 'craft', id: 40310 }), /backpack is full/); assert.equal(inv.count(M[mats[0]]), cost[mats[0]] + 1, 'and nothing is taken');
    full(0); assert.equal(say({ t: 'craft', id: 40310 }), undefined); assert.ok(has(40310) && !has(M[mats[0]]) && L.bag.length <= size);
    L.bag = keep.bag; L.stack = keep.stack;
  }
  assert.equal(say({ t: 'decor', d: 'f_table', x: pos.x - 2, y: pos.y, z: pos.z + 2, yaw: 0 }), undefined);
  assert.ok(!has(40310), 'the kit is used up');
  // what other players are told
  s.got.length = 0;
  for (let i = 0; i < 5; i++) { ctx.tick.n = 5 + i; build.tick(ctx); }
  assert.ok(s.got.some((m) => m.t === 'decor' && m.add.some((r) => r[1] === 'f_table')), 'told in `decor`');
  // everyone sees that it burns, and that it's charred (L60)
  const table = mine().find((q) => q.d === 'f_table'), told = () => { s.got.length = 0; for (let i = 0; i < 5; i++) { ctx.tick.n += 1; build.tick(ctx); } return s.got.filter((m) => m.t === 'decor').flatMap((m) => m.add).findLast((r) => r[0] === table.id)?.slice(9); };
  assert.ok(ctx.buildings.ignite('rookgaard', table.id)); assert.deepEqual(told(), [true, false, false, false]);
  table.fire = null; table.burnt = true; assert.deepEqual(told(), [false, true, false, false]);
  table.burnt = false; assert.deepEqual(told(), [false, false, false, false]);
  // picking it up gives the kit back
  assert.equal(say({ t: 'piece', op: 'remove', id: table.id }), undefined);
  assert.ok(has(40310), 'the kit came back');
  // a trophy needs a mission
  assert.match(say({ t: 'decor', d: 't_rat', ...at }), /isn't unlocked/);
  // the glider, once
  assert.equal(say({ t: 'craft', id: 40301 }), undefined);
  assert.match(say({ t: 'craft', id: 40301 }), /already have/);
  // an upgrade raises the sword's attack where the server works it out
  const sword = game['app/game/inventory.js'].CATALOG.find((i) => i.weaponType === 'sword' && !i.twoHanded).id;
  bags.change(ctx, [s], () => { inv.L.equip.weapon = sword; inv.changed(); });
  const atk0 = inv.equipped('weapon').attack;
  assert.equal(say({ t: 'craft', slot: 'weapon' }), undefined);
  assert.equal(inv.L.upg[sword], 1);
  assert.equal(inv.equipped('weapon').attack, atk0 + 2, 'upgrades count on the server');
  // a loot chest opens your chest storage (room in the bag first)
  bags.change(ctx, [s], () => { for (const x of [40301, 40310]) { const i = inv.L.bag.indexOf(x); if (i >= 0) inv.L.bag.splice(i, 1); } inv.changed(); });
  assert.equal(say({ t: 'craft', id: 40320 }), undefined);
  const spot = { x: pos.x - 3, y: pos.y, z: pos.z - 2, yaw: 0 };
  assert.equal(say({ t: 'decor', d: 'c_wood', ...spot }), undefined);
  const chest = mine().find((q) => q.d === 'c_wood');
  s.pos = { ...pos, x: chest.x + 1.2, z: chest.z };
  assert.ok(ctx.homeChest(s, 2.6), 'it opens your chest storage');
  s.pos = { ...pos, x: chest.x + 6, z: chest.z };
  assert.ok(!ctx.homeChest(s, 2.6));
  // saved with its kind
  assert.ok(db.worldObjects.forArea('rookgaard').some((r) => r.data.d === 'c_wood' && r.data.kit === 40320));
});

test('F162: a furnace, unlocked at level 20, turns ore into ingots', async (t) => {
  const clock = { now: 1.7e12 };
  t.mock.method(Date, 'now', () => clock.now);
  const errors = [], log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e && e.stack}`) }, db = openDb(':memory:'), FT = game['app/game/farm-tools.js'];
  const world = await createWorld({ game, keys: [], startArea: 'rookgaard' });
  const ctx = { db, game, world, players: new Map(), config: { world: { start_area: 'rookgaard' } }, tick: { n: 0, dt: 0.05 }, log, ...createEvents(log) };
  bags.start(ctx); decor.start(ctx); build.start(ctx);
  const { id: did, name, box, cost, reach } = FT.FURNACE, D = decor.decorDef(did);
  assert.deepEqual([D.name, D.box, D.cost], [name, box, cost], 'the same furnace on both sides');
  const account = db.accounts.create({ name: 'Smith', passHash: 'x' }), data = { inv: {} };
  openInventory(ctx, data.inv, 'knight').L.exp = 4200;
  const pos = { ...world.standSpot('rookgaard', PLOT.x, PLOT.z), yaw: 0 };
  const { id } = db.characters.create({ accountId: account.id, name: 'Smith', vocation: 'knight', level: 8, xp: 4200, area: 'rookgaard', ...pos, hp: 100, mana: 10, look: {}, data });
  const s = { account, character: db.characters.byId(id), area: 'rookgaard', pos, seq: 0, sees: new Set(), got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(structuredClone(m)); } };
  ctx.players.set(id, s); ctx.emit('player:enter', s);
  const inv = bags.inventoryOf(ctx, s), M = { ...MAT, iron: 5880, gold: 2157 };
  const give = (o) => bags.change(ctx, [s], () => { for (const [m, n] of Object.entries(o)) assert.ok(inv.give(M[m] ?? Number(m), n)); });
  const say = (m) => { const r = check(m); assert.ok(r.ok, r.error); clock.now += 1000; s.got.length = 0; (build.messages[m.t] || decor.messages[m.t])(s, r.msg, ctx); const e = s.got.find((x) => x.t === 'sys'); return e?.kind === 'warn' ? e.text : undefined; };
  const talk = (topic) => { let a; bags.change(ctx, [s], () => { a = toolTalk(ctx, s, topic); }); return a.text; };
  const n = (item) => (inv.L.bag.includes(item) ? inv.count(item) : 0);

  // locked until level 20
  const at = { x: pos.x + 2, y: pos.y, z: pos.z, yaw: 0 };
  give({ stone: 80, wood: 60, iron: 20, gold: 13, 40202: 1, 2553: 1 }); FT.toolState(inv.L, 'pan');
  assert.match(say({ t: 'decor', d: did, ...at }), /isn't unlocked/);
  bags.change(ctx, [s], () => inv.addGold(10000));
  assert.match(talk('tool-up-yes:pan'), /pieces of iron.*smelted from ore in a furnace.*from level 20/);
  assert.match(talk('tool-up-yes:pick'), /a furnace to smelt ore in.*from level 20/); assert.match(say({ t: 'decor', d: did, ...at }), /isn't unlocked/, 'an upgrade is not enough');
  bags.change(ctx, [s], () => { inv.L.exp = game['app/game/inventory.js'].expForLevel(20) - 1; }); assert.equal(FT.furnaceKnown(inv), false); bags.change(ctx, [s], () => { inv.L.exp++; });
  assert.match(talk('tool-up-yes:pick'), /pieces of iron.*build one in build mode/);
  assert.equal(n(5880), 15);
  // P2: the highest level of all your classes counts, so a low class of somebody who got to 20 builds one too
  bags.change(ctx, [s], () => { inv.L.exp = 4200; }); assert.match(say({ t: 'decor', d: did, ...at }), /isn't unlocked/);
  bags.change(ctx, [s], () => { inv.data.legends.druid = { ...structuredClone(inv.L), exp: game['app/game/inventory.js'].expForLevel(20), bag: [], stack: {}, equip: {} }; });
  assert.equal(say({ t: 'decor', d: did, ...at }), undefined);
  assert.equal(n(M.stone), 40);

  // smelting only at the furnace, and nothing else there
  s.pos = { ...pos, x: at.x - 6 };
  assert.match(say({ t: 'craft', id: 2225 }), /Stand at your furnace/);
  s.pos = { ...pos, x: at.x - reach + 0.4 };
  assert.match(say({ t: 'craft', id: 40310 }), /crafting bench/);
  for (let i = 0; i < 5; i++) assert.equal(say({ t: 'craft', id: 2225 }), undefined);
  assert.deepEqual([n(2225), n(5880)], [5, 0]);
  assert.match(say({ t: 'craft', id: 2225 }), /3 more iron ore/);
  assert.equal(say({ t: 'craft', id: 9971 }), undefined); assert.equal(say({ t: 'craft', id: 9971 }), undefined);
  assert.match(say({ t: 'craft', id: 9971 }), /5 more gold nugget/);
  assert.deepEqual([n(9971), n(2157)], [2, 1]);
  // a full backpack takes nothing
  const keep = structuredClone({ bag: inv.L.bag, stack: inv.L.stack });
  inv.L.bag = [5880, 5901, ...Array(inv.bagSize() - 2).fill(2376)]; inv.L.stack = { 5880: 10, 5901: 10 };
  assert.match(say({ t: 'craft', id: 2225 }), /backpack is full/); assert.deepEqual([n(5880), n(5901)], [10, 10]);
  Object.assign(inv.L, keep);
  // and the steel step goes on
  assert.match(talk('tool-up-yes:pick'), /steel pickaxe/); assert.equal(n(2225), 0);
  assert.deepEqual(errors, []);
});

test('F162: smelting never earns gold at a shop', () => {
  const FT = game['app/game/farm-tools.js'], page = fs.readFileSync(GAME_PAGE, 'utf8'), price = (id) => +(new RegExp(`\\[${id}, (\\d+), \\d+, '`).exec(page) || [0, 0])[1];
  assert.ok(price(9971) > 0 && price(2157) > 0);
  for (const r of FT.SMELT) assert.ok(price(r.id) <= Object.entries(r.cost).reduce((a, [m, k]) => a + k * price(decor.MAT[m]), 0), String(r.id));
});
