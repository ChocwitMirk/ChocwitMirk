// L25: a server that dies badly. A real server is killed (SIGKILL) again and again while two players trade, die, are raided,
// build, change class, shoot and move things about, and is started again on the same database. After every kill the database
// must be sound, with nothing in it lost or doubled, and what a finished action did must be there.
//
//   CRASHES=100 node --test test/crash.test.mjs      more kills than the few of the normal run
//
// The same file is the server that gets killed: `node test/crash.test.mjs child <folder>`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { messages as houses } from '../src/build.mjs';
import { SAVE_MS } from '../src/characters.mjs';
import { die, messages as fight, reward } from '../src/combat.mjs';
import { loadConfig } from '../src/config.mjs';
import { loadGameModules } from '../shared/game-modules.mjs';
import { becomeClass, change, classChanged, inventoryOf, messages as things } from '../src/inventory.mjs';
import { messages as bodies } from '../src/loot.mjs';
import { startServer } from '../src/main.mjs';
import { messages as people, npcsIn } from '../src/npcs.mjs';
import { messages as doors, place } from '../src/players.mjs';
import { boatTrip } from '../src/quests.mjs';
import { messages as magic } from '../src/spells.mjs';

const SPEAR = 2389, ARROW = 2544, STONE = 1294, BOW = 2456, PACK = 1988, WOOD = 5901, THATCH = 90010, FIBER = 90011, STONES = 90012;
const TREASURE = [2400, 2472, 2514, 2470];   // single things: a magic sword, magic plate armor, a mastermind shield, golden legs
const POTION = 7620, ORE = 5880, COINS = { 2148: 1, 2152: 100, 2160: 10000 };
const ORE_PRICE = loadGameModules().modules['app/data/npcs.js'].NPCS.Pickle.sellList.find((r) => r.item === ORE).price;   // what Pickle pays, whatever it is today
const { RUNES, BLANK_RUNE, makesRune } = loadGameModules().modules['app/data/runes.js'], MADE = ['sd', 'lmm', 'uh', 'chameleon', 'destroywall'].map((id) => RUNES.find((q) => q.id === id));   // made from blank ones (L158). The last is item 0
const CLASSES = ['knight', 'paladin', 'sorcerer', 'druid'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function serve(dir, log) {
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  Object.assign(config.server, { port: 0 });
  config.database.file = path.join(dir, 'world.db');
  config.world.start_area = 'island';
  const server = await startServer({ config, areas: ['island'], log });
  // a shop and a buyer by the campfire: the real ones are in areas this test doesn't load
  const all = npcsIn(server.ctx, 'island'), at = all.get("Farmer's Catalog");
  all.set('Xodet', { ...at }); all.set('Pickle', { ...at });
  return server;
}

/** a player without a browser: what the server sends goes nowhere */
async function enter(ctx, name) {
  let account = ctx.db.accounts.byName(name);
  if (!account) {
    account = ctx.db.accounts.create({ name, passHash: 'x' });
    ctx.db.sessions.create({ token: name, accountId: account.id, expiresAt: Date.now() + 1e10 });
  }
  let c = ctx.db.characters.listForAccount(account.id)[0];
  const fresh = !c;
  if (fresh) c = ctx.db.characters.create({ accountId: account.id, name, vocation: 'none', level: 1, xp: 0, area: 'island', ...ctx.world.spawnPoint(), hp: 100, mana: 10, look: {}, data: {} });
  const s = { id: c.id, ip: '', account: null, character: null, area: null, pos: null, got: [], send(m) { s.got.push(m); if (s.got.length > 50) s.got.shift(); }, close() { ctx.emit('session:close', s); } };
  await doors.enter(s, { t: 'enter', token: name, characterId: c.id, protocol: ctx.protocolVersion }, ctx);
  assert.ok(s.character, `${name} is in the world: ${JSON.stringify(s.got.at(-1))}`);
  if (s.motion) s.motion.first = false;
  if (fresh) change(ctx, [s], () => {
    const { expForLevel } = ctx.game['app/game/inventory.js'];
    let inv;
    for (const cls of CLASSES) {
      becomeClass(ctx, s, cls); inv = inventoryOf(ctx, s);
      inv.L.exp = expForLevel(60); inv.L.mlvl = 30; inv.L.equip = { pack: PACK }; inv.L.bag = []; inv.L.stack = {};
      for (const [id, n] of [[SPEAR, 20], [ARROW, 80], [STONE, 50], [POTION, 2], [ORE, 200], [2152, 40], [WOOD, 300], [BLANK_RUNE, 60], [THATCH, 300], [FIBER, 300], [STONES, 300]]) assert.ok(inv.give(id, n));
      for (const id of TREASURE) assert.ok(inv.give(id, 1));
    }
    inv.data.chest = [2492, 2466]; inv.changed();
  });
  return s;
}

/** one random thing a player does, through the same functions as a message from a browser */
const pick = (list) => list[Math.floor(Math.random() * list.length)];
function act(ctx, s, what, W) {
  const inv = inventoryOf(ctx, s), C = ctx.creatures.get('island'), P = s.pos, c = s.character, say = (npc, m) => people.npc(s, { t: 'npc', npc, ...m }, ctx);
  const ground = () => ctx.db.worldObjects.forArea('island').filter((o) => o.kind === 'item' && !o.data.unseen);
  const steady = (fn) => { const r = Math.random; Math.random = () => 0.5; try { fn(); } finally { Math.random = r; } };   // arrows and stones aren't lost by chance
  const i = Math.floor(Math.random() * inv.L.bag.length), item = inv.L.bag[i], go = (at) => place(ctx, s, { area: 'island', x: at.x, y: at.y, z: at.z });
  if (what === 'drop') { if (ground().length < 60 && item !== undefined) { go(W.field); things.inv(s, { op: 'drop', from: `bag:${i}`, item, ...(Math.random() < 0.5 && { count: 1 + Math.floor(Math.random() * 5) }) }, ctx); } }
  else if (what === 'empty') { go(W.field); for (let k = 0; k < 12 && inv.L.bag.length; k++) things.inv(s, { op: 'drop', from: 'bag:0', item: inv.L.bag[0] }, ctx); }
  else if (what === 'gather') for (const it of ground().slice(0, 12)) { go(it.data); things.pickup(s, { gid: it.id }, ctx); }
  else if (what === 'pickup') { const it = pick(ground()); if (it) { go(it.data); things.pickup(s, { gid: it.id }, ctx); } }
  else if (what === 'chest') {
    go(W.chest);
    if (item !== undefined && Math.random() < 0.5) things.inv(s, { op: 'move', from: `bag:${i}`, to: 'chest:0', item }, ctx);
    else if (inv.data.chest.length) { const k = Math.floor(Math.random() * inv.data.chest.length); things.inv(s, { op: 'move', from: `chest:${k}`, to: 'bag:0', item: inv.data.chest[k] }, ctx); }
  } else if (what === 'wear' && item) things.inv(s, { op: 'equip', from: `bag:${i}`, item }, ctx);
  else if (what === 'buy') { go(W.shop); say('Xodet', { say: 'hi' }); say('Xodet', { buy: { item: POTION } }); }
  else if (what === 'sell') { go(W.shop); say('Pickle', { say: 'hi' }); say('Pickle', { sell: { item: ORE } }); }
  else if (what === 'death') { place(ctx, s, { area: 'island', ...W.field }); die(ctx, s, 'a test'); }
  else if (what === 'rune') {   // twice in the same moment: the second is refused, or takes a blank one of its own
    const mine = MADE.filter((q) => makesRune(q, c.vocation)); s.magic = null; c.mana = 1500;
    for (let k = 0; k < 2 && mine.length; k++) { magic.makerune(s, { rune: pick(mine).id }, ctx); if (Math.random() < 0.3) s.magic = null; }
  }
  else if (what === 'class') { change(ctx, [s], () => becomeClass(ctx, s, pick(CLASSES))); classChanged(ctx, s); }
  else if (what === 'build') {
    const mine = ctx.buildings.pieces('island').filter((q) => q.owner === c.id), young = mine.filter((q) => Date.now() - (q.placedAt ?? -1e9) < 30000);
    if (young.length && Math.random() < 0.5) { const q = pick(young); go({ x: q.x, y: q.y, z: q.z - 4 }); houses.piece(s, { op: 'remove', id: q.id }, ctx); }   // an old one gives only half back
    else if (mine.length < 20) { go(pick(W.beach)); houses.build(s, { kind: 'foundation', tier: 'thatch', x: s.pos.x, y: s.pos.y, z: s.pos.z + 4, yaw: 0 }, ctx); }
  } else if (what === 'shot') {
    if (ground().length > 60) return;
    const id = pick([SPEAR, ARROW, STONE]), at = inv.L.bag.indexOf(id);
    if (at < 0 || inv.L.bag.length + 2 > inv.bagSize()) return;   // what they hold must fit in the backpack first
    let r = W.bear;
    if (!r || r.dead || r.stuck?.length > 4) { if (r && !r.dead) { r.hp = 0; r.dead = true; } r = W.bear = C.add('Bear', W.field.x + 5, W.field.z, 0, W.field.y); r.hp = r.maxHp = 1e6; return; }
    go(W.field);
    change(ctx, [s], () => { inv.L.spearWear = {}; const w = inv.L.equip.weapon; if (w && w !== STONE) { delete inv.L.equip.weapon; inv.give(w, 1); } if (id === SPEAR) inv.equipFromBag(inv.bagIndex(SPEAR)); inv.changed(); });
    const real = inv.L.equip.weapon;
    if (id === ARROW) inv.L.equip.weapon = BOW;   // lent for the shot
    s.lastShot = s.shotFree = -1e9;
    const move = { [SPEAR]: 'spearThrow', [ARROW]: 'bowShot', [STONE]: 'stoneThrow' }[id];
    steady(() => {
      if (Math.random() < 0.3 || W.air++ % 3 === 0) fight.shoot(s, { move, x: W.field.x + 6, z: W.field.z + 1 }, ctx);
      else fight.attack(s, { target: { nid: r.nid }, kind: 'ranged', move, power: 1 }, ctx);
    });
    if (id === ARROW) change(ctx, [s], () => { if (real) inv.L.equip.weapon = real; else delete inv.L.equip.weapon; });
  } else if (what === 'sleep') return asleep(ctx, s, W);
  else if (what === 'raid') {
    if (W.who.indexOf(s) > 1) return;   // the others can be killed in their sleep
    const { live, pending } = ctx.raids.of(s);
    if (!live) { if (!pending) ctx.raids.start(s, 'goblin'); else pending.at = 0; return; }
    for (const r of live.list) {
      if (r.dead) continue;
      if (!r.carrying) Object.assign(r, { x: W.chest.x + 0.6, y: W.chest.y, z: W.chest.z, bumped: null, breach: null });
      else { C.sim.hit(r, 1e6, r.x, r.z, { by: s, blockArmor: false }); reward(ctx, s, r, {}); W.bodies.push([s, r, r.loot.findIndex((l) => l.taken)]); }
    }
  }
  W.bodies = W.bodies.filter(([{ id }, r, slot]) => { const who = ctx.players.get(id); if (!who) return true; place(ctx, who, { area: 'island', x: r.x, y: r.y, z: r.z }); bodies.loot(who, { corpse: r.nid, slot }, ctx); return r.loot.some((l) => l.taken); });
}

/** where things happen: a field, the chest by the fire, the shop, the building shore */
function places(ctx, who) {
  const stash = ctx.world.get('island').world.plan.coop;
  const W = { air: 0, who, slain: 0, bear: null, bodies: [], field: ctx.world.standSpot('island', 61, -180), chest: ctx.world.standSpot('island', stash.x + 3.6, stash.z + 7.8), shop: npcsIn(ctx, 'island').get('Xodet'), beach: [] };
  for (let i = 0; i < 100; i++) {   // the building shore, as in raids.test.mjs
    const x = -60 + (i % 20) * 6, z = -260 - Math.floor(i / 20) * 6, at = ctx.world.standSpot('island', x, z);
    if (at.z <= -240 && Math.hypot(at.x - x, at.z - z) < 2 && !ctx.world.get('island').world.isDeepWater(at.x, at.z + 4)) W.beach.push(at);
  }
  return W;
}

/** they close the game outside, and someone who walks by kills them in their sleep before they are back */
async function asleep(ctx, s, W) {
  if (ctx.raids.of(s).live) return;   // leaving ends a raid, and what was stolen by then is gone: CM's rule
  const foe = W.who.find((o) => o !== s), C = ctx.creatures.get('island'), i = W.who.indexOf(s), { name } = s.character;
  place(ctx, s, { area: 'island', ...W.field });
  s.battleAt = Date.now();   // straight out of a battle a bed doesn't help yet, and the island is safe without one
  const { bedNear } = ctx.buildings;
  ctx.buildings.bedNear = () => W.field;
  try { s.close(); } finally { ctx.buildings.bedNear = bedNear; }
  const r = [...C.all].find((o) => o.asleep?.name === name && !o.dead);
  if (r && Math.random() < 0.7) { place(ctx, foe, { area: 'island', ...W.field }); C.sim.hit(r, 1e6, r.x, r.z, { by: foe, blockArmor: false }); reward(ctx, foe, r, {}); W.slain++; await sleep(60); }
  W.who[i] = await enter(ctx, name);
}

async function child(dir) {
  const real = Date.now;
  let skip = 0;
  const server = await serve(dir, { info() {}, warn() {}, error(m, e) { fs.appendFileSync(path.join(dir, 'errors.txt'), `${m} ${e?.stack ?? ''}\n`); } }), { ctx } = server;
  const who = [await enter(ctx, 'anna'), await enter(ctx, 'bertil')], W = places(ctx, who);
  for (const s of who) if (inventoryOf(ctx, s).L.equip.weapon === BOW) change(ctx, [s], () => { delete inventoryOf(ctx, s).L.equip.weapon; });   // killed in the middle of a shot: the bow was only lent, so it mustn't end up in a backpack
  const done = fs.openSync(path.join(dir, 'done.txt'), 'w'), kinds = ['drop', 'pickup', 'pickup', 'chest', 'wear', 'buy', 'sell', 'death', 'class', 'rune', 'rune', 'build', 'build', 'shot', 'shot', 'raid', 'raid'];
  Date.now = () => real() + skip;   // the limits on how fast a person may do things count real time
  for (const s of who) { ctx.raids.start(s, 'goblin'); ctx.raids.of(s).pending.at = 0; }
  process.stdout.write('ready\n');
  for (;;) {
    for (const s of who) {
      const what = pick(kinds), rev = s.character.rev;
      skip += 60;
      act(ctx, s, what, W);
      const n = what === 'raid' ? inventoryOf(ctx, s).data.raids?.held?.length || 0 : s.character.rev - rev;
      fs.writeSync(done, `${what} ${n} ${s.character.id} ${s.character.rev}\n`);
    }
    await sleep(Math.random() * 4);
  }
}

/**
 * Every moment the power could have gone: the database as it was after each save since `from`, one after another. SQLite adds what
 * it saves to the end of world.db-wal, a page of 4096 bytes at a time; the last page of a save says how long the database is then,
 * and whatever comes after the last whole save is thrown away at the next start.
 */
function* everySave(file, from) {
  const wal = fs.readFileSync(`${file}-wal`), salt = wal.subarray(16, 24), size = wal.readUInt32BE(8), pages = [], base = fs.readFileSync(file), one = `${file}-then`;
  for (let i = 0; i < base.length; i += size) pages.push(base.subarray(i, i + size));
  for (let at = 32; at + 24 + size <= wal.length && wal.subarray(at + 8, at + 16).equals(salt); at += 24 + size) {
    const page = wal.readUInt32BE(at), whole = wal.readUInt32BE(at + 4);
    pages[page - 1] = wal.subarray(at + 24, at + 24 + size);
    if (!whole || at < from) continue;
    const all = Buffer.concat(pages.slice(0, whole));
    all[18] = all[19] = 1;   // one plain file, without a -wal next to it
    fs.writeFileSync(one, all);
    yield one;
  }
}

/** everything there is, in every backpack and chest, worn, on the ground, in the raiders' hands: what the database says */
function ledger(file, cost) {
  const db = new DatabaseSync(file), sum = {}, add = (id, n) => { sum[id] = (sum[id] || 0) + n; }, revs = {}, problems = [];
  let held = 0;
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  const list = (ids, counts = {}) => { for (const id of new Set(ids)) add(id, counts[id] ?? ids.filter((x) => x === id).length); };
  for (const row of db.prepare('SELECT * FROM characters').all()) {
    const { inv } = JSON.parse(row.data);
    revs[row.id] = row.rev;
    if (!(row.hp > 0)) problems.push(`${row.name} has no health`);
    list(inv.chest, inv.chestStack);
    for (const g of inv.raids?.held || []) { add(g.id, g.n); held++; }
    for (const L of Object.values(inv.legends)) {
      list(L.bag, L.stack);
      for (const [slot, id] of Object.entries(L.equip)) if (![STONE, ARROW, BOW].includes(id)) add(id, L.safeN?.[slot] ?? 1);
      add('gold', L.bank || 0);
    }
  }
  for (const o of db.prepare('SELECT * FROM world_objects').all()) {
    const d = JSON.parse(o.data);
    if (o.kind === 'item') { add(d.item, d.n); for (const [id, n] of d.inside || []) add(id, n); }
    else for (const [id, n] of Object.entries(cost)) add(id, n);   // a piece of a building: what it was made of
  }
  db.close();
  for (const [id, n] of [...Object.entries(COINS), [POTION, 50], [ORE, ORE_PRICE]]) { add('gold', (sum[id] || 0) * n); delete sum[id]; }   // what they were bought for and are sold for
  for (const q of MADE) { add(BLANK_RUNE, (sum[q.item] || 0) / Math.max(1, q.charges)); delete sum[q.item]; }   // each made from one blank rune
  sum[BLANK_RUNE] = Math.round(sum[BLANK_RUNE] * 1e6) / 1e6;
  return { sum, revs, problems, held };
}

if (process.argv[2] === 'child') await child(process.argv[3]);
else {
  const temp = (t) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-crash-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 })); return dir; };

  test('what a dying server only had in its head comes back: spears in creatures, what raiders carry, a death, your place', { timeout: 60000 }, async (t) => {
    const dir = temp(t), log = { info() {}, warn() {}, error(m, e) { throw e || new Error(m); } };
    let server = await serve(dir, log), { ctx } = server;
    t.after(() => server.stop());
    let s = await enter(ctx, 'anna'), inv = inventoryOf(ctx, s);
    const until = async (what, fn) => { for (let i = 0; i < 500; i++) { const v = fn(); if (v) return v; await sleep(20); } throw new Error('never happened: ' + what); };
    /** the database as it is this moment, in a folder of its own, and a server started on it: the other one never closed it */
    const crash = async () => {
      const next = temp(t);
      for (const f of fs.readdirSync(dir)) if (f.startsWith('world.db')) fs.copyFileSync(path.join(dir, f), path.join(next, f));
      const again = await serve(next, log);
      const started = (sv) => { t.after(() => sv.stop()); return { ctx: sv.ctx, stop: sv.stop, me: sv.ctx.db.characters.byName('anna'), again: async () => started(await serve(next, log)) }; };
      return started(again);
    };
    const lying = (c, id) => c.db.worldObjects.forArea('island').filter((o) => o.kind === 'item' && o.data.item === id);

    // a spear stuck in a bear: nobody sees it on the ground until the server has died, or the bear
    const field = ctx.world.standSpot('island', 61, -180), C = ctx.creatures.get('island'), bear = C.add('Bear', field.x + 4, field.z, 0, field.y);
    bear.hp = bear.maxHp = 1e6;
    place(ctx, s, { area: 'island', ...field });
    change(ctx, [s], () => { becomeClass(ctx, s, 'paladin'); inv.equipFromBag(inv.bagIndex(SPEAR)); inv.changed(); });
    s.lastShot = -1e9;
    const { random } = Math; Math.random = () => 0.5;
    try { fight.attack(s, { target: { nid: bear.nid }, kind: 'ranged', move: 'spearThrow', power: 1 }, ctx); } finally { Math.random = random; }
    assert.equal(bear.stuck?.length, 1); assert.equal(lying(ctx, SPEAR).length, 1);
    await sleep(400);
    assert.ok(!s.got.some((m) => m.t === 'items' && m.add.some((it) => it[1] === SPEAR)), 'nobody sees it lying there while it is in the bear');
    let after = await crash(), her = await enter(after.ctx, 'anna');
    await until('it lies there', () => her.got.some((m) => m.t === 'items' && m.add.some((it) => it[1] === SPEAR)));
    await after.stop();
    bear.hp = 0; bear.dead = true;
    await until('it falls', () => !bear.stuck);
    assert.equal(lying(ctx, SPEAR).length, 1, 'one spear, not two'); assert.ok(!lying(ctx, SPEAR)[0].data.unseen);

    // a raider with your things: they are yours again when the server dies, and only his when it doesn't
    change(ctx, [s], () => { inv.data.chest = [2492, 2148]; inv.data.chestStack = { 2148: 500 }; inv.changed(); });
    ctx.raids.start(s, 'goblin'); ctx.raids.of(s).pending.at = 0;
    const stash = ctx.world.get('island').world.plan.coop, chest = ctx.world.standSpot('island', stash.x + 3.6, stash.z + 7.8);
    place(ctx, s, { area: 'island', ...ctx.world.standSpot('island', chest.x + 8, chest.z) });
    const thief = await until('raiders', () => ctx.raids.of(s).live?.list[0]);
    const thieves = () => ctx.raids.of(s).live?.list.filter((r) => r.carrying) || [];
    await until('they stole', () => { if (thieves().length < 2) for (const r of ctx.raids.of(s).live?.list || []) if (!r.carrying) Object.assign(r, { x: chest.x + 0.6, y: chest.y, z: chest.z, bumped: null, breach: null }); return thieves().length >= 2; });
    assert.ok(thief);
    after = await crash(); her = await enter(after.ctx, 'anna');
    await until('it is back', () => her.got.some((m) => /back in your chest/.test(m.text)));
    const back = her.character.data.inv;
    assert.deepEqual([[...back.chest].filter((id) => id !== 2148), back.chestStack[2148], back.raids.held], [[2492], 500, undefined]);
    assert.equal(back.chest.filter((id) => id === 2148).length, 5, 'a slot for each hundred');
    // a server that is stopped the usual way in the middle of a raid gives it back too: nobody chose to leave (L62)
    change(after.ctx, [her], () => { her.character.data.inv.chest = [2492]; her.character.data.inv.chestStack = {}; });
    after.ctx.raids.start(her, 'goblin'); after.ctx.raids.of(her).pending.at = 0;
    place(after.ctx, her, { area: 'island', ...after.ctx.world.standSpot('island', chest.x + 8, chest.z) });
    const robber = await until('another raid', () => after.ctx.raids.of(her).live?.list[0]);
    await until('it stole', () => { if (!robber.carrying) Object.assign(robber, { x: chest.x + 0.6, y: chest.y, z: chest.z, bumped: null, breach: null }); return robber.carrying; });
    assert.deepEqual(her.character.data.inv.chest, []);
    after.ctx.stopping = true; her.close(); await after.stop();
    after = await after.again(); her = await enter(after.ctx, 'anna');
    await until('it is back again', () => her.got.some((m) => /back in your chest/.test(m.text)));
    assert.deepEqual([her.character.data.inv.chest, her.character.data.inv.raids.held], [[2492], undefined]);
    await after.stop();
    // one is killed and what it had is taken back: from then on a crash gives nothing twice
    const [dead] = thieves(), had = { ...dead.carrying }, n = s.character.data.inv.raids.held.length;
    C.sim.hit(dead, 1e6, dead.x, dead.z, { by: s, blockArmor: false }); reward(ctx, s, dead, {});
    place(ctx, s, { area: 'island', x: dead.x, y: dead.y, z: dead.z });
    const before = ledger(path.join(dir, 'world.db'), {}).sum;
    bodies.loot(s, { corpse: dead.nid, slot: dead.loot.findIndex((l) => l.taken) }, ctx);
    assert.deepEqual(ledger(path.join(dir, 'world.db'), {}).sum, before, JSON.stringify(had));
    assert.equal(s.character.data.inv.raids.held?.length || 0, n - 1);

    // dead: awake where you wake, healthy, and your body where you fell, all in the save that took your things
    place(ctx, s, { area: 'island', ...field });
    const { save } = ctx.db.characters, saves = [];
    ctx.db.characters.save = (c) => { const ok = save(c); saves.push([c.hp, c.x, c.z]); return ok; };
    die(ctx, s, 'a test');
    ctx.db.characters.save = save;
    const wake = ctx.world.spawnPoint('island'), row = ctx.db.characters.byId(s.character.id), { body } = row.data.inv.legends[row.vocation];
    assert.ok(row.hp > 100 && Math.hypot(row.x - wake.x, row.z - wake.z) < 0.1, `${row.hp} ${row.x} ${row.z}`);
    assert.ok(Math.hypot(body.x - field.x, body.z - field.z) < 0.1);
    for (const [hp, x, z] of saves) assert.ok(hp > 100 && Math.hypot(x - wake.x, z - wake.z) < 0.1);

    // where you walked is saved while you walk
    s.pos.x += 3;
    const x = s.pos.x;
    await until('saved', () => Math.abs(ctx.db.characters.byId(s.character.id).x - x) < 0.01);
    assert.ok(SAVE_MS <= 5000);
  });

  test('the power goes after any one of a thousand saves of four players: nothing is lost or doubled', { timeout: 600000 }, async (t) => {
    const dir = temp(t), file = path.join(dir, 'world.db'), server = await serve(dir, { info() {}, warn() {}, error(m, e) { throw e || new Error(m); } }), { ctx } = server, real = Date.now;
    let skip = 0;
    t.after(async () => { Date.now = real; await server.stop(); });
    const who = [], did = {}, kinds = ['drop', 'pickup', 'empty', 'gather', 'gather', 'chest', 'wear', 'buy', 'sell', 'death', 'class', 'rune', 'rune', 'build', 'build', 'shot', 'shot', 'raid', 'raid', 'raid', 'sleep'];
    for (const name of ['anna', 'bertil', 'cleo', 'dora']) who.push(await enter(ctx, name));
    const W = places(ctx, who), { Build, BUILD_MATERIALS } = ctx.game['app/game/build.js'], cost = Object.fromEntries(Object.entries(Build.prototype.cost.call({}, 'foundation', 0)).map(([m, n]) => [BUILD_MATERIALS[m], n]));
    const start = ledger(file, cost).sum, from = fs.statSync(`${file}-wal`).size, reader = new DatabaseSync(file);
    reader.exec('BEGIN; SELECT COUNT(*) FROM accounts');   // while someone reads the oldest, SQLite keeps every save after it in world.db-wal
    const K = ctx.game['app/game/raids.js'].RAID_CONFIG, { liveSecs } = K;
    K.liveSecs = 1e9;   // a raider that gets away keeps what it has, so here none does
    t.after(() => { K.liveSecs = liveSecs; });
    Date.now = () => real() + skip;
    for (let n = 0; n < (Number(process.env.SAVES) || 1000);) {
      const s = pick(who), what = pick(kinds), { rev } = s.character;
      skip += 60;
      await act(ctx, s, what, W);
      if (s.character.rev > rev || what === 'sleep') did[what] = (did[what] || 0) + 1;
      n += Math.max(0, s.character.rev - rev);
      for (const o of who) for (const r of ctx.raids.of(o).live?.list || []) if (r.carrying && !r.dead) Object.assign(r, { x: W.chest.x + 0.6, y: W.chest.y, z: W.chest.z, exitStall: 0 });
      await sleep(Math.random() * 6);   // the raiders need a moment too
    }
    reader.exec('COMMIT');
    let n = 0, stolen = 0;
    for (const then of everySave(file, from)) {
      const { sum, problems, held } = ledger(then, cost);
      stolen += held > 0;
      assert.deepEqual(sum, start, `after save ${++n}`);
      assert.deepEqual(problems, []);
    }
    reader.close();
    t.diagnostic(`${n} saves, ${stolen} of them with loot in raiders' hands, ${W.slain} players killed asleep: ${JSON.stringify(did)}`);
  });

  test('killed in the middle of everything, again and again: nothing is lost, doubled or damaged', { timeout: 3600000 }, async (t) => {
    const dir = temp(t), file = path.join(dir, 'world.db'), errors = path.join(dir, 'errors.txt'), did = {};
    const server = await serve(dir, { info() {}, warn() {}, error(m, e) { throw e || new Error(m); } }), { Build, BUILD_MATERIALS } = server.ctx.game['app/game/build.js'];
    for (const name of ['anna', 'bertil']) await enter(server.ctx, name);
    const cost = Object.fromEntries(Object.entries(Build.prototype.cost.call({}, 'foundation', 0)).map(([m, n]) => [BUILD_MATERIALS[m], n]));
    await server.stop();
    const start = ledger(file, cost).sum;
    for (let k = 0, n = Number(process.env.CRASHES) || 6; k < n; k++) {
      const p = spawn(process.execPath, ['--no-warnings', fileURLToPath(import.meta.url), 'child', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
      let err = '';
      p.stderr.on('data', (d) => { err += d; });
      const gone = new Promise((r) => p.on('exit', (code) => r(code)));
      const ready = await Promise.race([new Promise((r) => p.stdout.once('data', () => r(true))), gone.then(() => false)]);
      assert.ok(ready, `round ${k}: it didn't start again\n${err}`);
      await sleep(k % 5 === 3 ? 5000 : 100 + Math.random() * 900);   // now and then long enough for raiders to get at the chest
      p.kill('SIGKILL');
      assert.equal(await gone, null, `round ${k}: it stopped by itself\n${err}`);
      const last = {};
      for (const line of fs.readFileSync(path.join(dir, 'done.txt'), 'utf8').split('\n').slice(0, -1)) { const [what, n, id, rev] = line.split(' '); if (n > 0) did[what] = (did[what] || 0) + 1; last[id] = Number(rev); }
      const { sum, revs, problems } = ledger(file, cost);
      assert.deepEqual(sum, start, `round ${k}`);
      assert.deepEqual(problems, []);
      for (const [id, rev] of Object.entries(last)) assert.ok(revs[id] >= rev, `round ${k}: a finished action is missing (${revs[id]} < ${rev})`);
      assert.ok(!fs.existsSync(errors), fs.existsSync(errors) && fs.readFileSync(errors, 'utf8'));
    }
    for (const what of ['buy', 'sell', 'death', 'class', 'rune', 'build', 'shot', 'drop', 'pickup']) assert.ok(did[what], `no ${what} happened`);
    t.diagnostic(JSON.stringify(did));
  });
}
