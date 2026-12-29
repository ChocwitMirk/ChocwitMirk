// L91: nothing is lost and nothing is doubled. Everything there is (what players carry, wear and have in their chests and at the
// bank, and what lies on the ground) is counted in the database and in the server's memory after every single thing they do, also
// when somebody leaves in the middle, two reach for the same thing at once, or a save fails. Losing the line around the answer to
// each kind of change is test/lost-line.test.mjs, a server that is killed is test/crash.test.mjs.
//
//   ROUNDS=20000 SEED=7 node --test test/nothing-doubled.test.mjs      longer, and another evening
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { openInventory } from '../src/characters.mjs';
import { die, reward } from '../src/combat.mjs';
import { parseConfig } from '../src/config.mjs';
import { becomeClass, change, classChanged, giveOrChest, inventoryOf, messages as things } from '../src/inventory.mjs';
import { messages as bodies } from '../src/loot.mjs';
import { startServer } from '../src/main.mjs';
import { messages as people, npcsIn } from '../src/npcs.mjs';
import { messages as doors, place } from '../src/players.mjs';
import { ISLE, settle } from './settled.mjs';

const FULL = 'the disk is full (only a try)', PACK = 1988, SWORD = 2376, MACE = 2398, ARROW = 2544, GOLD = 2148;
const HAVE = [[MACE], [MACE], [ARROW, 250], [2389, 3], [2389], [SWORD], [2671, 5], [PACK], [PACK], [2461], [2512], [GOLD, 430], [2152, 30], [2160, 2], [1294, 120], [1294, 40], [2120], [13173], [3976, 4], [2407], [40310, 2], [7618, 6]];

async function world(t, area) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-doubled-')), { config } = parseConfig('[server]\nport = 0'), errors = [];
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: [area], log: { info() {}, warn() {}, error(m, e) { if (e?.message !== FULL) errors.push(`${m} ${e?.stack ?? ''}`); } } }), { ctx } = server;
  const quiet = setInterval(() => { for (const C of ctx.creatures.values()) for (const r of [...C.all]) if (!r.dead && !r.raid && !r.ours) C.remove(r); }, 50);
  t.after(async () => { clearInterval(quiet); await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); assert.deepEqual(errors, []); });
  /** a player without a browser */
  const enter = async (name, level = 20) => {
    let account = ctx.db.accounts.byName(name);
    if (!account) { account = ctx.db.accounts.create({ name, passHash: '-' }); ctx.db.sessions.create({ token: name, accountId: account.id, expiresAt: Date.now() + 1e12 }); }
    let c = ctx.db.characters.listForAccount(account.id)[0];
    if (!c) {
      const data = { inv: {} }, inv = openInventory(ctx, data.inv, 'knight'), exp = inv.L.exp = ctx.game['app/game/inventory.js'].expForLevel(level);
      c = ctx.db.characters.create({ accountId: account.id, name, vocation: 'knight', level, xp: exp, area, ...ctx.world.spawnPoint(area), yaw: 0, hp: 100, mana: 10, look: {}, data });
    }
    const s = { id: c.id, ip: '', account: null, character: null, area: null, pos: null, got: [], send(m) { s.got.push(m); if (s.got.length > 50) s.got.shift(); }, close() { ctx.emit('session:close', s); } };
    await doors.enter(s, { t: 'enter', token: name, characterId: c.id, protocol: ctx.protocolVersion }, ctx);
    assert.ok(s.character, JSON.stringify(s.got.at(-1)));
    s.motion.first = false; s.safeUntil = Infinity;
    return s;
  };
  const at = (s, p, yaw = 0) => { place(ctx, s, { area, x: p.x, y: p.y, z: p.z, yaw }); s.motion.first = false; };
  /** the next thing written down of this kind fails, just before or just after; or, 'all', the whole of it at the last moment */
  const { characters, worldObjects, transaction } = ctx.db, trap = { on: null, sprung: 0 };
  const spring = () => { trap.on = null; trap.sprung++; throw new Error(FULL); };
  for (const [table, name] of [[characters, 'saveMany'], [worldObjects, 'create'], [worldObjects, 'remove'], [worldObjects, 'update']]) {
    const real = table[name];
    table[name] = (...a) => { if (trap.on === `before ${name}`) spring(); const r = real(...a); if (trap.on === `after ${name}`) spring(); return r; };
  }
  let depth = 0;
  ctx.db.transaction = (fn) => { depth++; try { return transaction(() => { const r = fn(); if (depth === 1 && trap.on === 'all') spring(); return r; }); } finally { depth--; } };
  return { ctx, enter, at, trap };
}
const until = async (what, fn) => { for (let i = 0; i < 1500; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error(`never happened: ${what}`); };

/** everything there is, as text. Coins count for what they are worth: they may be changed. memory: as the server has it in its head */
function everything(ctx, ids, area, memory) {
  const { itemById, isHundreds, COIN_VALUE } = ctx.game['app/game/inventory.js'], out = { money: 0 };
  const add = (id, n) => { if (COIN_VALUE[id]) out.money += n * COIN_VALUE[id]; else out[id] = (out[id] || 0) + n; };
  for (const id of ids) {
    const c = (memory && ctx.players.get(id)?.character) || ctx.db.characters.byId(id), inv = openInventory(ctx, structuredClone(c.data.inv), c.vocation), { L } = inv, { chest } = inv.data;
    L.bag.forEach((item, i) => add(item, inv.slotCount(i)));
    for (const [slot, item] of Object.entries(L.equip)) if (item != null && /^safe/.test(slot)) add(item, inv.pocketCount(slot)); else if (item && !isHundreds(item)) add(item, 1);   // stones in hand are still in the backpack
    chest.forEach((item, i) => { if (itemById(item).stack && !isHundreds(item)) assert.equal(chest.indexOf(item), i, 'one stack of each in the chest'); add(item, inv.chestSlotCount(i)); });
    out.money += L.bank || 0;
    for (const [k, O] of Object.entries(inv.data.legends)) if (O !== L) {   // the classes they don't play have only what each wears (L203)
      assert.deepEqual([O.bag, O.bank || 0, O.gold || 0, O.equip.pack, O.equip.safe, O.equip.safe2], [[], 0, 0, undefined, undefined, undefined], k);
      for (const item of Object.values(O.equip)) if (item && !isHundreds(item)) add(item, 1);
    }
  }
  for (const { kind, data } of ctx.db.worldObjects.forArea(area)) if (kind === 'item') for (const [item, n] of [[data.item, data.n], ...(data.inside || [])]) add(item, n);
  return JSON.stringify(out, Object.keys(out).sort());
}

test('three players move, drop, take, wear and bank things at random, leave, and saves fail: nothing is lost or doubled', { timeout: 600000 }, async (t) => {
  const area = 'rookgaard', { ctx, enter, at, trap } = await world(t, area), names = ['Anna', 'Bertil', 'Cleo'], who = [], real = Date.now;
  let later = 0, seed = Number(process.env.SEED) || 91;
  Date.now = () => real() + later;   // nobody can do more than a few things a second: each comes a little later
  t.after(() => { Date.now = real; });
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; }, pick = (list) => list[Math.floor(random() * list.length)];
  const { SLOTS, itemById } = ctx.game['app/game/inventory.js'], { NPCS } = ctx.game['app/data/npcs.js'];
  const { meta } = ctx.world.get(area), depot = (meta.depots || [])[0] ?? (meta.props || []).filter((q) => /locker|depot/i.test(String(q[3] || ''))).map((q) => ({ x: q[0], z: q[1] }))[0] ?? ctx.world.spawnPoint(area), spot = ctx.world.standSpot(area, depot.x, depot.z, { maxR: 2 });
  const [bank, desk] = [...npcsIn(ctx, area)].find(([name]) => NPCS[name].banker);
  for (const [k, name] of names.entries()) {   // the first has a small backpack that is always full
    const s = who[k] = await enter(name, k ? 20 : 3), inv = inventoryOf(ctx, s);
    at(s, spot);
    change(ctx, [s], () => { if (k) inv.L.equip.pack = PACK; for (const [id, n = 1] of HAVE) giveOrChest(ctx, inv, id, n); });
  }
  const ids = who.map((s) => s.character.id), all = everything(ctx, ids, area), did = {};
  for (let n = 0; n < (Number(process.env.ROUNDS) || 2500); n++) {
    later += 300;
    const k = Math.floor(random() * who.length), s = who[k] = ctx.players.get(ids[k]) ?? await enter(names[k]), inv = inventoryOf(ctx, s), { L } = inv, { chest } = inv.data;
    at(s, spot, random() * 6);
    const i = Math.floor(random() * L.bag.length), item = L.bag[i], slot = pick(SLOTS).key, c = Math.floor(random() * chest.length), lies = pick(ctx.db.worldObjects.forArea(area).filter((r) => r.kind === 'item'));
    const [what, fn] = pick([
      ['drop', () => things.inv(s, { t: 'inv', op: 'drop', from: `bag:${i}`, item, ...(random() < 0.6 && { count: 1 + Math.floor(random() * 120) }) }, ctx)],
      ['put down the backpack', () => things.inv(s, { t: 'inv', op: 'drop', from: 'slot:pack', item: L.equip.pack }, ctx)],
      ...Array(3).fill(['pick up', () => { if (lies) things.pickup(s, { t: 'pickup', gid: lies.id }, ctx); }]),
      ['wear', () => things.inv(s, { t: 'inv', op: 'move', from: `bag:${i}`, to: `slot:${itemById(item)?.slot ?? slot}`, item }, ctx)],
      ['into a slot', () => things.inv(s, { t: 'inv', op: 'move', from: `bag:${i}`, to: `slot:${pick(['safe', slot])}`, item }, ctx)],
      ['take off', () => things.inv(s, { t: 'inv', op: 'unequip', from: `slot:${slot}`, item: L.equip[slot] }, ctx)],
      ['into the chest', () => things.inv(s, { t: 'inv', op: 'move', from: `bag:${i}`, to: 'chest:0', item }, ctx)],
      ['out of the chest', () => things.inv(s, { t: 'inv', op: 'move', from: `chest:${c}`, to: 'bag:0', item: chest[c] }, ctx)],
      ['bank', () => { at(s, { x: desk.x + 0.5, y: desk.y, z: desk.z }); for (const say of ['hi', `${pick(['deposit', 'withdraw'])} ${pick(['all', 77, 640])}`, 'yes', `change ${pick(['gold', 'platinum', 'crystal'])}`, pick(['1', 'gold', 'all'])]) people.npc(s, { t: 'npc', npc: bank, say, ...(say === 'hi' && { open: true }) }, ctx); }],
      ['leave', () => s.close()],
    ]);
    if (random() < 0.15 && what !== 'leave') trap.on = pick(['all', 'before saveMany', 'after saveMany', 'after create', 'after remove', 'after update']);
    const before = JSON.stringify(s.character.data.inv), sprung = trap.sprung;
    fn();
    trap.on = null;
    const say = `${what}, number ${n}${trap.sprung > sprung ? ', not saved' : ''}`;
    if (trap.sprung > sprung && what !== 'bank') assert.equal(JSON.stringify(s.character.data.inv), before, say);
    else if (JSON.stringify(s.character.data.inv) !== before || what === 'leave') did[what] = (did[what] || 0) + 1;
    assert.equal(everything(ctx, ids, area), all, say);
    assert.equal(everything(ctx, ids, area, true), all, `${say}, in memory`);
    assert.equal(ctx.db.characters.byId(ids[k]).rev, s.character.rev, `${say}: the next save works`);
  }
  assert.equal(Object.keys(did).length, 10, `everything was done: ${JSON.stringify(did)}`);
  assert.ok(trap.sprung > 50);
  t.diagnostic(`${JSON.stringify(did)}, ${trap.sprung} not saved`);
});

test('one backpack for all classes: switch, wear, shop, bank, put down for a friend, die, leave, and saves fail: nothing is lost, doubled or in the wrong hands (L203)', { timeout: 600000 }, async (t) => {
  const area = 'newisland', { ctx, enter, at, trap } = await world(t, area), names = ['Anna', 'Bertil', 'Cleo'], who = [], real = Date.now, CLASSES = ['none', 'knight', 'paladin', 'sorcerer', 'druid'];
  let later = 0, seed = Number(process.env.SEED) || 203;
  Date.now = () => real() + later; t.after(() => { Date.now = real; });
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; }, pick = (list) => list[Math.floor(random() * list.length)];
  const { SLOTS, itemById, expForLevel, COIN_VALUE } = ctx.game['app/game/inventory.js'], { NPCS } = ctx.game['app/data/npcs.js'], npc = npcsIn(ctx, area), beside = (n) => ({ x: npc.get(n).x + 0.6, y: npc.get(n).y, z: npc.get(n).z });
  const spot = ctx.world.standSpot(area, 36, 180, { maxR: 2 }), temple = beside('The Oracle'), BANK = 'Horace Halfpenny', SHOPS = ['Coralie Tidecaller', 'Scarlet Anne'];
  for (const [k, name] of names.entries()) {
    const s = who[k] = await enter(name, 40), inv = inventoryOf(ctx, s);
    at(s, spot);
    for (const key of CLASSES) change(ctx, [s], () => { becomeClass(ctx, s, key); inv.L.exp = Math.max(inv.L.exp, expForLevel(k ? 40 : 12)); });
    change(ctx, [s], () => { inv.L.equip.pack = PACK; for (const [id, n = 1] of [...HAVE, [2173], [2456], [2190], [2182], [2263, 3], [2509], [1781, 60]]) giveOrChest(ctx, inv, id, n); });
  }
  const ids = who.map((s) => s.character.id), did = {}, total = (memory) => JSON.parse(everything(ctx, ids, area, memory));
  let all = total();
  for (let n = 0; n < (Number(process.env.ROUNDS) || 2500); n++) {
    later += 1500;
    const k = Math.floor(random() * who.length), s = who[k] = ctx.players.get(ids[k]) ?? await enter(names[k]), inv = inventoryOf(ctx, s), { L } = inv, { chest } = inv.data;
    s.dead = false; s.battleAt = s.foughtAt = 0; at(s, spot, random() * 6);
    const i = Math.floor(random() * L.bag.length), item = L.bag[i], slot = pick(SLOTS).key, c = Math.floor(random() * chest.length), lies = pick(ctx.db.worldObjects.forArea(area).filter((r) => r.kind === 'item'));
    const by = (o) => { at(s, { x: o.x, y: o.y, z: o.z }); };
    let trade = null;   // what a shop may change
    const [what, fn] = pick([
      ...Array(4).fill(['switch', () => { at(s, temple); people.playas(s, { t: 'playas', vocation: pick(CLASSES) }, ctx); }]),
      ['drop', () => things.inv(s, { t: 'inv', op: 'drop', from: `bag:${i}`, item, ...(random() < 0.6 && { count: 1 + Math.floor(random() * 120) }) }, ctx)],
      ['put down the backpack', () => things.inv(s, { t: 'inv', op: 'drop', from: 'slot:pack', item: L.equip.pack }, ctx)],
      ...Array(4).fill(['pick up', () => { if (lies) { by(lies.data); things.pickup(s, { t: 'pickup', gid: lies.id }, ctx); } }]),
      ['wear', () => things.inv(s, { t: 'inv', op: 'move', from: `bag:${i}`, to: `slot:${itemById(item)?.slot ?? slot}`, item }, ctx)],
      ['into a slot', () => things.inv(s, { t: 'inv', op: 'move', from: `bag:${i}`, to: `slot:${pick(['safe', 'safe2', slot])}`, item }, ctx)],
      ['take off', () => things.inv(s, { t: 'inv', op: 'unequip', from: `slot:${slot}`, item: L.equip[slot] }, ctx)],
      ['into the chest', () => things.inv(s, { t: 'inv', op: 'move', from: `bag:${i}`, to: 'chest:0', item }, ctx)],
      ['out of the chest', () => things.inv(s, { t: 'inv', op: 'move', from: `chest:${c}`, to: 'bag:0', item: chest[c] }, ctx)],
      ['bank', () => { at(s, beside(BANK)); for (const say of ['hi', `${pick(['deposit', 'withdraw'])} ${pick(['all', 77, 640])}`, 'yes', `change ${pick(['gold', 'platinum', 'crystal'])}`, pick(['1', 'gold', 'all'])]) people.npc(s, { t: 'npc', npc: BANK, say, ...(say === 'hi' && { open: true }) }, ctx); }],
      ...Array(2).fill(['shop', () => {
        const shop = pick(SHOPS), d = NPCS[shop]; at(s, beside(shop)); people.npc(s, { t: 'npc', npc: shop, say: 'hi', open: true }, ctx);
        const sold = d.sellList.filter((r) => L.bag.includes(r.item)), sell = random() < 0.5 && sold.length, row = pick(sell ? sold : d.shopList);
        trade = { item: row.item, sell, price: row.price, n: row.n || 1 };
        people.npc(s, { t: 'npc', npc: shop, ...(sell ? { sell: { item: row.item, all: random() < 0.3 } } : { buy: { item: row.item, n: row.n || 1 } }) }, ctx);
      }]),
      ['die', () => { die(ctx, s, 'a Rat'); }],
      ['leave', () => s.close()],
    ]);
    if (random() < 0.12 && what !== 'leave') trap.on = pick(['all', 'before saveMany', 'after saveMany', 'after create', 'after remove', 'after update']);
    const before = JSON.stringify(s.character.data.inv), friends = () => JSON.stringify(ids.filter((id) => id !== ids[k]).map((id) => ctx.db.characters.byId(id).data.inv)), theirs = friends();
    fn();
    trap.on = null;
    assert.equal(friends(), theirs, `${what}, number ${n}: nobody else's things`);
    if (JSON.stringify(s.character.data.inv) !== before || what === 'leave') did[what] = (did[what] || 0) + 1;
    const say = `${what}, number ${n}`, now = total();
    if (trade) {   // paid for what they got, and the other way round
      const got = (now[trade.item] || 0) - (all[trade.item] || 0), paid = now.money - all.money;
      if (trade.sell) { assert.ok(got <= 0 && paid === -got * trade.price, `${say}: ${JSON.stringify(trade)} ${got} for ${paid}`); } else assert.ok(got === 0 ? paid === 0 : got === trade.n && paid < 0 && paid >= -trade.price, `${say}: ${JSON.stringify(trade)} ${got} for ${paid}`);
      if (now[trade.item]) all[trade.item] = now[trade.item]; else delete all[trade.item]; all.money = now.money;
    }
    assert.deepEqual(now, all, say);
    assert.deepEqual(total(true), all, `${say}, in memory`);
    assert.equal(ctx.db.characters.byId(ids[k]).rev, s.character.rev, `${say}: the next save works`);
  }
  assert.equal(Object.keys(did).length, 13, `everything was done: ${JSON.stringify(did)}`);
  assert.ok(trap.sprung > 50);
  t.diagnostic(`${JSON.stringify(did)}, ${trap.sprung} not saved`);
});

test('small stones held for throwing by one class, put down by another: the hand is empty, on the page too (L203)', async (t) => {
  const area = 'newisland', { ctx, enter, at } = await world(t, area), s = await enter('Anna', 20), inv = inventoryOf(ctx, s), STONE = 1294, o = [...npcsIn(ctx, area)].find(([n]) => n === 'The Oracle')[1];
  const as = (key) => { change(ctx, [s], () => becomeClass(ctx, s, key)); classChanged(ctx, s); }, told = () => s.got.map((m) => (m.t === 'class' ? m.legend.equip : m.t === 'invset' && m.slots.mine?.equip)).filter(Boolean).at(-1);
  at(s, { x: o.x + 0.6, y: o.y, z: o.z }); change(ctx, [s], () => { inv.L.equip.pack = PACK; giveOrChest(ctx, inv, STONE, 5); inv.changed(); });
  as('knight'); delete inv.L.equip.weapon;
  things.inv(s, { t: 'inv', op: 'equip', from: `bag:${inv.L.bag.indexOf(STONE)}`, item: STONE }, ctx); assert.equal(told().weapon, STONE);
  as('druid'); things.inv(s, { t: 'inv', op: 'drop', from: `bag:${inv.L.bag.indexOf(STONE)}`, item: STONE }, ctx); assert.ok(!inv.L.bag.includes(STONE));
  as('knight'); assert.equal(inv.L.equip.weapon, undefined); assert.equal(told().weapon, undefined);
  // and as one class
  change(ctx, [s], () => giveOrChest(ctx, inv, STONE, 5)); things.inv(s, { t: 'inv', op: 'equip', from: `bag:${inv.L.bag.indexOf(STONE)}`, item: STONE }, ctx); assert.equal(told().weapon, STONE);
  things.inv(s, { t: 'inv', op: 'drop', from: `bag:${inv.L.bag.indexOf(STONE)}`, item: STONE }, ctx); assert.equal(told().weapon, undefined);
});

test('two reach for the same thing at the same moment: one has it, the other hears so', async (t) => {
  const area = 'rookgaard', { ctx, enter, at } = await world(t, area), a = await enter('Anna'), b = await enter('Bertil'), spot = ctx.world.spawnPoint(area), ids = [a, b].map((s) => s.character.id);
  const heard = (s) => s.got.some((m) => m.t === 'sys' && /Someone else was faster|nothing left to take/.test(m.text));
  const both = async (what, one) => {
    const all = everything(ctx, ids, area), order = Math.random() < 0.5 ? [a, b] : [b, a];
    for (const s of order) { at(s, spot); s.got.length = 0; }
    await Promise.all(order.map(async (s) => one(s)));
    assert.deepEqual(order.map(heard), [false, true], what);
    return all;
  };
  const lying = () => ctx.db.worldObjects.forArea(area).filter((r) => r.kind === 'item');
  for (let k = 0; k < 6; k++) {
    for (const s of [a, b]) { const inv = inventoryOf(ctx, s); change(ctx, [s], () => { inv.L.bag = []; inv.L.stack = {}; inv.L.equip = s === a ? { pack: PACK } : {}; inv.data.chest = []; if (s === a) { inv.give(MACE); inv.give(ARROW, 60); } inv.changed(); }); }
    at(a, spot);
    const yaw = [0, 1, 2, 3, 4, 5].find((y) => { at(a, spot, y); things.inv(a, { t: 'inv', op: 'drop', from: 'bag:1', item: ARROW, count: 25 }, ctx); return lying().length; });
    assert.ok(yaw !== undefined, 'dropped');
    const [arrows] = lying();
    assert.equal(await both('arrows', (s) => things.pickup(s, { t: 'pickup', gid: arrows.id }, ctx)), everything(ctx, ids, area));
    at(a, spot, yaw);
    things.inv(a, { t: 'inv', op: 'drop', from: 'slot:pack', item: PACK }, ctx);
    const [pack] = lying();
    assert.ok(pack.data.inside.length);
    assert.equal(await both('a full backpack', (s) => things.pickup(s, { t: 'pickup', gid: pack.id }, ctx)), everything(ctx, ids, area));
    assert.equal(lying().length, 0);
    await new Promise((r) => setTimeout(r, 400));   // (only so many a second)
  }
  // a body, open to everyone
  const C = ctx.creatures.get(area), r = Object.assign(C.add('Rat', spot.x + 1, spot.z, 0, spot.y), { ours: true });
  ctx.on('creature:loot', (q, killer, loot) => { if (q === r) loot.splice(0, loot.length, { id: SWORD, n: 1 }); });
  C.sim.hit(r, 1e6, spot.x, spot.z, {});
  ctx.emit('creature:death', r, null);
  await both('a body', (s) => bodies.loot(s, { t: 'loot', corpse: r.nid, all: true }, ctx));
  assert.equal([a, b].flatMap((s) => inventoryOf(ctx, s).L.bag).filter((id) => id === SWORD).length, 1);
});

test('what raiders carried off, with a save that fails: one of each, and everybody goes on', { timeout: 90000 }, async (t) => {
  const area = ISLE, { ctx, enter, at, trap } = await world(t, area), anna = await enter('Anna', 60), cleo = await enter('Cleo', 60), C = ctx.creatures.get(area);
  settle(ctx, anna);
  const chest = ctx.raids.chest(anna), inv = inventoryOf(ctx, anna), ids = [anna, cleo].map((s) => s.character.id);
  const swords = (memory) => Object.entries(JSON.parse(everything(ctx, ids, area, memory))).find(([id]) => id === '2400')?.[1] || 0;
  for (const leaves of [false, true]) {
    change(ctx, [anna], () => { inv.data.chest = [2400]; inv.data.chestStack = {}; delete inv.data.raids?.held; inv.changed(); });
    change(ctx, [cleo], () => { const { L } = inventoryOf(ctx, cleo); L.bag = []; L.equip = { pack: PACK }; inventoryOf(ctx, cleo).changed(); });
    for (const s of [anna, cleo]) at(s, ctx.world.standSpot(area, chest.x + 8, chest.z));
    assert.equal(ctx.raids.start(anna, 'goblin'), null);
    ctx.raids.of(anna).pending.at = 0;
    const thief = await until('raiders', () => ctx.raids.of(anna).live?.list[0]);
    await until('it stole', () => { if (!thief.carrying) Object.assign(thief, { x: chest.x + 0.6, y: chest.y, z: chest.z, bumped: null, breach: null, way: null }); return thief.carrying; });
    const held = () => ctx.db.characters.byId(ids[0]).data.inv.raids.held?.length || 0;
    assert.deepEqual([swords(), held()], [0, 1]);
    C.sim.hit(thief, 1e6, thief.x, thief.z, { by: cleo, blockArmor: false });
    if (!thief.loot) reward(ctx, cleo, thief, {});
    const take = () => { at(cleo, thief); cleo.got.length = 0; bodies.loot(cleo, { t: 'loot', corpse: thief.nid, all: true }, ctx); };
    if (leaves) {
      const { saveMany } = ctx.db.characters;
      ctx.db.characters.saveMany = () => { throw new Error(FULL); };   // she goes, and that can't be written down
      anna.close();
      ctx.db.characters.saveMany = saveMany;
      take();
      const back = await enter('Anna');
      await until('her raids are looked at', () => !held());
      assert.deepEqual([swords(), swords(true)], [1, 1]);
      back.close();
      return;
    }
    trap.on = 'all';
    take();
    assert.equal(trap.on, null, 'it was not saved');
    assert.deepEqual([swords(), swords(true), held()], [0, 0, 1], 'still on the raider');
    change(ctx, [anna], () => { inv.addGold(5); });   // what she does from now on is saved
    assert.equal(ctx.db.characters.byId(ids[0]).rev, anna.character.rev);
    take();
    assert.deepEqual([swords(), swords(true), held()], [1, 1, 0]);
    // the raid is over
    for (const r of ctx.raids.of(anna).live?.list || []) if (!r.gone) C.remove(r);
    await until('the raid is over', () => { const L = ctx.raids.of(anna).live; if (L) L.waves = L.wave; return !L; });
  }
});

test('part of a stack for a friend: they read what you put down, nobody else does, and the rest stays yours (M35)', async (t) => {
  const area = 'rookgaard', { ctx, enter, at } = await world(t, area), [a, b, c] = [await enter('Anna'), await enter('Bertil'), await enter('Cid')], spot = ctx.world.spawnPoint(area);
  const real = ctx.party.same; t.after(() => { ctx.party.same = real; });
  ctx.party.same = (x, y) => [x, y].every((id) => id === a.character.id || id === b.character.id);
  const inv = inventoryOf(ctx, a); change(ctx, [a], () => { inv.L.bag = []; inv.L.stack = {}; inv.give(ARROW, 60); inv.changed(); });
  const lying = () => ctx.db.worldObjects.forArea(area).filter((r) => r.kind === 'item'), read = (s) => s.got.filter((m) => m.t === 'sys' && /put/.test(m.text)).map((m) => m.text);
  for (const s of [a, b, c]) at(s, spot);
  const yaw = [0, 1, 2, 3, 4, 5].find((y) => { at(a, spot, y); things.inv(a, { t: 'inv', op: 'drop', from: 'bag:0', item: ARROW, count: 25 }, ctx); return lying().length; });
  assert.ok(yaw !== undefined, 'dropped');
  assert.deepEqual([lying()[0].data.n, inv.L.stack[ARROW]], [25, 35]);
  assert.match(read(a)[0], /^You put down 25 × .*arrow\.$/);
  assert.match(read(b)[0], /^Anna puts down 25 × .*arrow\.$/);
  assert.deepEqual(read(c), []);
});

test('the options of a stack: some of it or all, and one thing is just dropped (M35)', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), method = (name) => { const i = page.indexOf(`\n  ${name}(`); assert.ok(i > 0, name); return page.slice(i, page.indexOf('\n  }', i) + 4); };
  const ui = (n, ask = {}) => { const dropped = []; const u = new (new Function('itemById', 'isHundreds', 'isCoin', `return class {${method('itemOptions')}${method('itemOption')}}`)(() => ({ name: 'arrow', kind: 'ammo' }), () => true, () => false))();
    return Object.assign(u, { inv: { L: { bag: [ARROW] }, slotCount: () => n }, ask: { item: 0, id: ARROW, ...ask }, onDrop: (...a) => { dropped.push(a); return null; }, dropped }); };
  const labels = (u) => u.itemOptions(0).map(([, l]) => l);
  assert.deepEqual(labels(ui(1)), ['Use', 'Drop', 'Cancel']);
  assert.deepEqual(labels(ui(40)), ['Use', 'Drop some', 'Drop all 40', 'Cancel']);
  assert.deepEqual(labels(ui(40, { some: true })), ['1', '5', '10', '25', 'All 40', 'Cancel']);
  const u = ui(40, { some: true }); u.itemOption('some25'); u.itemOption('drop'); u.itemOption('no');
  assert.deepEqual(u.dropped, [[0, 25], [0]]);
});
