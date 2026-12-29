// Loses the line in the middle of every kind of change (L76): buying, handing things over, the chest, crafting, robbing a sleeper, taming,
// quests, building and more, on a throwaway server of its own. After each cut everything both players have, what lies on the ground
// and what stands there is counted in the database: the change must have happened once or not at all. Then the player comes back,
// their page must be told exactly what the database says, and what didn't happen must work the next time.
//
//   node tools/lost-line.mjs                        every change, 50 times each way
//   node tools/lost-line.mjs --times 5 --only trade,rob
//
// The ways:   before   the server did it, but the line went before its answer came
//             after    the line goes the moment the first word of the answer is there
//             silent   nothing gets through any more and nobody hangs up: the server finds out by itself, the player tries again meanwhile
//             failed   the line holds, but the server can't write it down (a full disk, say): nothing may have happened (L91)
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import WebSocket from 'ws';
import { openInventory } from '../src/characters.mjs';
import { parseConfig } from '../src/config.mjs';
import { NEWS_EVERY, change, classChanged, inventoryOf } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';
import { npcsIn } from '../src/npcs.mjs';
import { place } from '../src/players.mjs';
import { LIMITS } from '../src/ws.mjs';

const AREA = 'rookgaard', ISLE = 'newisland', SHOPS = 'lootalulu', SHOP = 'Fickle', WAYS = ['before', 'after', 'silent', 'failed'], FULL = 'the disk is full (only a try)', SILENT_MS = 900, NEAR = 13;
const GOLD = 2148, MACE = 2398, ARROW = 2544, SPEAR = 2389, BAG = 1988, HAM = 2671, WHEAT = 2694, NET = 13173, KIT = 40310, LOOT_CHEST = 40320, SWORD = 2376;
const MAT = { wood: 5901, thatch: 90010, fiber: 90011, stone: 90012, iron: 5880 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, fn, ms = 8000) { for (const end = Date.now() + ms; Date.now() < end; await sleep(8)) { const v = fn(); if (v) return v; } throw new Error(`never happened: ${what}`); }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const tidy = (o) => Object.fromEntries(Object.entries(o).filter(([, n]) => n).sort(([a], [b]) => (a < b ? -1 : 1)));
const minus = (a, b) => tidy(Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, typeof a[k] === 'string' || typeof b[k] === 'string' ? (a[k] === b[k] ? 0 : `${b[k]} > ${a[k]}`) : +((a[k] ?? 0) - (b[k] ?? 0)).toFixed(3)])));

const GROUPS = 3;   // so many players do the same change at the same time, each in a place of their own
const ALL = ['shop', 'bank', 'trade', 'pack', 'chest', 'house', 'wear', 'craft', 'build', 'rob', 'tame', 'quest', 'loot', 'spear', 'oracle', 'helmet', 'dear'];

/** Everything a character has, counted. data: character.data */
export function countAll(ctx, vocation, data) {
  const inv = openInventory(ctx, structuredClone(data.inv), vocation), { L } = inv, out = {}, add = (k, n = 1) => { out[k] = (out[k] || 0) + n; };
  L.bag.forEach((id, i) => { if (id != null) add(id, inv.slotCount(i)); });
  for (const [slot, id] of Object.entries(L.equip)) if (id) { add(id); add(`${slot}: ${id}`); }
  const { itemById } = ctx.game['app/game/inventory.js'];
  const chest = inv.data.chest || [];
  for (const id of new Set(chest)) add(`chest ${id}`, itemById(id)?.stack ? inv.data.chestStack?.[id] || 1 : chest.filter((x) => x === id).length);
  out.class = vocation; out.bank = L.bank || 0; out.exp = L.exp || 0; out.missions = inv.data.kitno?.m || 0; out.helmet = inv.data.oldHelmet?.s || 0; out.stars = inv.data.constellation.length; out.food = L.fullUntil > Date.now() ? 1 : 0;
  for (const key of ['pets', 'shardPets', 'deadShards']) for (const p of L[key] || []) add(`${key} ${p.kind}`);
  for (const [id, n] of Object.entries(L.upg || {})) add(`upgrade ${id}`, n);
  return out;
}

export async function loseTheLine({ times = 50, only = null, ways = WAYS, say = () => {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-lost-line-')), wrong = [], table = {};
  const { config } = parseConfig('[server]\nport = 0\nmax_players = 400');
  config.database.file = path.join(dir, 'world.db');
  // (a slow tick says how busy this computer is, not that something was lost)
  const log = { info() {}, warn: (m) => { if (!m.startsWith('Slow tick')) wrong.push(`the server warned: ${m}`); }, error: (m, e) => e?.message !== FULL && wrong.push(`the server's error: ${m} ${e?.stack ?? ''}`) };
  const server = await startServer({ config, areas: ['island', AREA, ISLE, SHOPS], log, limits: { ...LIMITS, waitingPerIp: 1000, silentMs: SILENT_MS } }), { ctx } = server;
  ctx.game['app/game/build.js'].Build.prototype.anywhere = true;   // the places are on the old Mainland, where no house may go any more (F163)
  const { transaction } = ctx.db, fails = new Map();   // character id -> called when what they asked for next is not saved, at the very last moment
  let inside = 0;
  ctx.db.transaction = (fn) => {
    const who = inside ? null : [...fails.keys()].find((id) => ctx.players.get(id)?.asking);
    inside++;
    try { return transaction(() => { const r = fn(); if (who) throw new Error(FULL); return r; }); } finally { inside--; if (who) { fails.get(who)(); fails.delete(who); } }
  };
  const all = [...ctx.creatures.values()], beasts = (spot) => ctx.creatures.get(spot.area ?? AREA), url = `ws://localhost:${server.port}/ws`;
  ctx.on('creature:loot', (r, killer, loot) => { if (r.carries) loot.splice(0, loot.length, ...r.carries); });

  // ---------- players
  let n = 0, pings = 1;   // (1: the beat in try())
  class Player {
    constructor(level) {
      const name = `Line ${String.fromCharCode(97 + Math.floor(n / 26))}${String.fromCharCode(97 + n++ % 26)}`, a = ctx.db.accounts.create({ name: name.replace(' ', '_'), passHash: '-', email: null });
      this.token = crypto.randomBytes(32).toString('base64url');
      ctx.db.sessions.create({ token: this.token, accountId: a.id, expiresAt: Date.now() + 86400_000, ip: '' });
      const data = { inv: {} }, inv = openInventory(ctx, data.inv, 'knight'), exp = ctx.game['app/game/inventory.js'].expForLevel(level); inv.L.exp = exp;
      this.id = ctx.db.characters.create({ accountId: a.id, name, vocation: 'knight', level, xp: exp, area: AREA, ...ctx.world.spawnPoint(AREA), yaw: 0, hp: 100, mana: 10, look: {}, data }).id;
      this.exp = exp;
    }
    get s() { return ctx.players.get(this.id); }
    get inv() { return inventoryOf(ctx, this.s); }
    /** come in, trying again as the page does while the server still counts the old line */
    async enter() {
      for (const end = Date.now() + 12000; Date.now() < end; await sleep(100)) {
        const why = await this.try();
        if (!why) { this.s.safeUntil = Infinity; this.s.motion.first = false; return; }
        if (why !== 'in_use' && why !== 'closed') throw new Error(`can't come back: ${why}`);
      }
      throw new Error("can't come back: still in use after 12 s");
    }
    try() {
      return new Promise((yes) => {
        const ws = this.ws = new WebSocket(url);
        this.heard = []; this.ground = new Map(); this.pieces = new Map(); this.hear = null;
        ws.on('error', () => yes('closed')); ws.on('close', () => { clearInterval(ws.beat); yes('closed'); });
        ws.on('open', () => { this.send({ t: 'enter', token: this.token, characterId: this.id, protocol: 1, gameVersion: 'lost line' }); ws.beat = setInterval(() => this.send({ t: 'ping', n: 1 }), 200); });
        ws.on('message', (d) => {
          if (ws !== this.ws || ws.deaf) return;
          const m = JSON.parse(d);
          if (m.t === 'refuse') return yes(m.code);
          if (m.t === 'welcome') { this.told = { vocation: m.character.vocation, data: m.character.data }; yes(null); return; }
          const D = this.told?.data.inv;
          if (m.t === 'invset') { for (const [to, now] of [[D.legends[this.told.vocation], m.slots.mine], [D, m.slots.shared]]) for (const [k, v] of Object.entries(now || {})) if (v === null) delete to[k]; else to[k] = v; }
          if (m.t === 'class') { this.told.vocation = m.vocation; D.legends[m.vocation] = m.legend; for (const [k, O] of Object.entries(D.legends)) if (k !== m.vocation) ctx.game['app/game/inventory.js'].Inventory.prototype.handedOver(O); }
          if (m.t === 'items') { for (const g of m.gone) this.ground.delete(g); for (const [gid, item, k, x, , z] of m.add) this.ground.set(gid, { item, n: k, x, z, inside: m.packs?.find((p) => p[0] === gid)?.[1] || 0 }); }   // gone first, as in the page: a number may be used again
          if (m.t === 'pieces' || m.t === 'decor') { for (const g of m.gone || []) this.pieces.delete(g); for (const p of m.add) this.pieces.set(p[0], m.t === 'decor' ? { kind: p[1], x: p[2], z: p[4] } : { kind: p[1], x: p[3], z: p[5] }); }
          this.heard.push(m); this.hear?.(m);
        });
      });
    }
    send(m) { if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }
    /** they have exactly this now, and nothing else */
    set({ bag = [], wears = {}, chest = [], gold = 0, more = {} }) {
      const { s } = this, c = s.character;
      change(ctx, [s], () => {
        if (c.vocation !== 'knight') { c.vocation = 'knight'; this.inv.setLegend('knight'); }
        const { inv } = this, d = inv.data;
        d.legends = { knight: d.legends.knight }; inv.L.exp = this.exp; d.chest = []; d.chestStack = {}; d.constellation = []; delete d.kitno; delete d.treePoints; delete d.oldHelmet;
        for (const k of ['pets', 'shardPets', 'deadShards', 'upg', 'fullUntil', 'spearWear', 'netUses', 'bank']) delete inv.L[k];
        Object.assign(inv.L, { bag: [], stack: {}, equip: { pack: BAG, ...wears } }, more.mine); Object.assign(d, more.shared);
        for (const [id, k = 1] of bag) if (!inv.give(id, k)) throw new Error(`no room for ${id}`);
        if (gold) inv.addGold(gold);
        for (const id of chest) d.chest.push(id);
        inv.changed();
      });
      classChanged(ctx, s);
      s.battleAt = 0; s.lastShot = 0; s.safeUntil = Infinity; c.hp = 1e9;
    }
    at(p, dx = 0, dz = 0) { const area = p.area ?? AREA; place(ctx, this.s, { area, ...ctx.world.standSpot(area, p.x + dx, p.z + dz, { y: p.y, keepY: true, allowRoof: true }), yaw: 0 }); this.s.motion.first = false; }
    slot(id) { return this.inv.L.bag.indexOf(id); }
    async talk(npc, ...words) {
      for (const [i, word] of ['hi', ...words].entries()) { const k = this.heard.length; this.send({ t: 'npc', npc, say: word, ...(!i && { open: true }) }); await until(`${npc} answers "${word}"`, () => this.heard.slice(k).some((m) => m.t === 'npcsay')); }
    }
    /** What the server had to say about anything older has arrived: it tells what you have at every fifth tick (NEWS_EVERY), and a busy
     *  computer is slow to read it. So the next of those, then a ping. What comes after this is the answer to what is asked next.
     *  (Two ticks of any kind weren't enough: whoever had just come back was told about their stamina a moment later, and now and then
     *  that was taken for the answer, and the line cut before the server had heard what was asked. L134) */
    async caughtUp() {
      const news = () => Math.floor(ctx.tick.n / NEWS_EVERY), was = news(); await until('the server tells what is new', () => news() !== was);
      const n = ++pings; this.send({ t: 'ping', n }); await until('the server answers a ping', () => this.heard.some((m) => m.t === 'pong' && m.n === n));
    }
    async gone() { await until('the server lets go', () => !ctx.players.has(this.id), 6000); }
  }

  // ---------- what is there, in the database
  const items = (add, item, k, inside) => { add(`ground ${item}`, k); for (const [id, m] of inside || []) add(`ground ${id}`, m); };
  function inTheDatabase(job) {
    const out = {}, add = (k, v = 1) => { out[k] = (out[k] || 0) + v; };
    for (const [i, p] of job.who.entries()) { const c = ctx.db.characters.byId(p.id); for (const [k, v] of Object.entries(countAll(ctx, c.vocation, c.data))) out[`${'AB'[i]} ${k}`] = v; }
    for (const r of ctx.db.worldObjects.forArea(job.spot.area ?? AREA)) {
      if (Math.hypot(r.data.x - job.spot.x, r.data.z - job.spot.z) > NEAR) continue;
      if (r.kind === 'item') items(add, r.data.item, r.data.n, r.data.inside); else if (r.kind === 'build') add(`built ${r.data.d || r.data.kind}`);
    }
    return tidy(out);
  }
  /** what differs between what this player's page was told and the database, or null */
  function mistold(job, p) {
    const c = ctx.db.characters.byId(p.id), a = tidy(countAll(ctx, p.told.vocation, p.told.data)), b = tidy(countAll(ctx, c.vocation, c.data)), here = (o) => Math.hypot(o.x - job.spot.x, o.z - job.spot.z) <= NEAR;
    if (!same(a, b)) return `their page and the database differ: ${JSON.stringify(minus(a, b))}`;
    const rows = ctx.db.worldObjects.forArea(job.spot.area ?? AREA).filter((r) => here(r.data) && !r.data.unseen), list = (l) => l.sort().join();
    const lies = [list([...p.ground.values()].filter(here).map((o) => `${o.item}x${o.n}+${o.inside}`)), list(rows.filter((r) => r.kind === 'item').map(({ data: d }) => `${d.item}x${d.n}+${d.inside?.length || 0}`))];
    if (lies[0] !== lies[1]) return `on the ground their page has ${lies[0] || 'nothing'}, the database ${lies[1] || 'nothing'}`;
    const stands = [list([...p.pieces.values()].filter(here).map((o) => o.kind)), list(rows.filter((r) => r.kind === 'build').map(({ data: d }) => d.d || d.kind))];
    return stands[0] === stands[1] ? null : `their page has built ${stands[0] || 'nothing'}, the database ${stands[1] || 'nothing'}`;
  }

  const names = (only ?? ALL), need = names.length * ways.length * Math.min(GROUPS, times);
  // ---------- places far from each other, flat enough to build on
  const spots = [];
  for (const area of [AREA, SHOPS, ISLE]) for (let k = 0, { world } = ctx.world.get(area); k < 90000 && spots.length < need; k++) {
    const x = -450 + (k % 300) * 3, z = -450 + Math.floor(k / 300) * 3, hs = [];
    if (spots.some((q) => q.area === area && Math.hypot(q.x - x, q.z - z) < 28)) continue;
    for (let a = -6; a <= 6; a += 2) for (let b = -6; b <= 6; b += 2) hs.push(ctx.world.inSafeZone(area, x + a, z + b) || (world.waterAt?.(x + a, z + b) ?? -1e9) > world.terrainHeight(x + a, z + b) - 0.3 || world.near(x + a, z + b).some((q) => q.max[1] > world.terrainHeight(x + a, z + b) + 0.3) ? NaN : world.terrainHeight(x + a, z + b));
    if (Math.max(...hs) - Math.min(...hs) < 0.8) spots.push({ area, x, y: world.terrainHeight(x, z), z });
  }
  // nothing wild may take part
  const quiet = setInterval(() => { for (const C of all) for (const r of [...C.all]) if (!r.ours && !r.pet && !r.asleep && !r.dead) C.remove(r); }, 50);

  const free = () => { const s = spots.shift(); if (!s) throw new Error('not enough places'); return s; };
  const npc = (name, area = AREA) => { const q = npcsIn(ctx, area).get(name); return { area, x: q.x + 1, y: q.y, z: q.z }; };
  const wild = (kind, spot, more) => Object.assign(beasts(spot).add(kind, spot.x + 1.2, spot.z, 0, spot.y), { ours: true, ...more });
  const { NPCS } = ctx.game['app/data/npcs.js'];
  const shop = SHOP, bank = [...npcsIn(ctx, AREA).keys()].find((k) => NPCS[k].keywords.some((w) => /bank/.test(w.action || '')));
  const old = ctx.game['app/game/old-helmet.js'], GULLY = 'First Mate Gully', CAPTAIN = 'Captain Seahorse';
  const oracle = [AREA, ISLE, 'island'].find((a) => npcsIn(ctx, a).has('The Oracle'));
  const drop = (id, more) => (p) => ({ t: 'inv', op: 'drop', from: `bag:${p.slot(id)}`, item: id, ...more });
  const take = (item) => async (p, job) => ({ t: 'pickup', gid: await until('they see it lying there', () => [...p.ground].find(([, o]) => o.item === item && Math.hypot(o.x - job.spot.x, o.z - job.spot.z) < NEAR)?.[0]) });
  const mine = async (p, kind, spot) => (await until(`they see the ${kind}`, () => [...p.pieces].find(([, o]) => o.kind === kind && Math.hypot(o.x - spot.x, o.z - spot.z) < NEAR)))[0];

  /** name: { level?, two?: a second player, spot, ready(job): before each round, steps: [[name, who does it (0), message(p, job), before?(p, job)]] } */
  const JOBS = {
    shop: { spot: () => npc(shop, SHOPS), ready: ({ who: [a], spot }) => { a.set({ gold: 5000 }); a.at(spot); }, steps: () => {
      const buy = NPCS[shop].shopList.find((r) => NPCS[shop].sellList?.some((q) => q.item === r.item)) ?? NPCS[shop].shopList[0], open = (p) => p.talk(shop, 'trade');
      return [['buy', 0, () => ({ t: 'npc', npc: shop, buy: { item: buy.item, n: buy.n || 1 } }), open], ...(NPCS[shop].sellList?.some((q) => q.item === buy.item) ? [['sell', 0, () => ({ t: 'npc', npc: shop, sell: { item: buy.item, all: true } }), open]] : [])];
    } },
    bank: { spot: () => npc(bank), ready: ({ who: [a], spot }) => { a.set({ gold: 5000 }); a.at(spot); }, steps: [
      ['put money in the bank', 0, () => ({ t: 'npc', npc: bank, say: 'yes' }), (p) => p.talk(bank, 'deposit 1234')],
      ['take money out of the bank', 0, () => ({ t: 'npc', npc: bank, say: 'yes' }), (p) => p.talk(bank, 'withdraw 1000')]] },
    trade: { two: true, ready: ({ who: [a, b], spot }) => { a.set({ bag: [[MACE], [ARROW, 60]] }); b.set({}); a.at(spot); b.at(spot, 0, 2.2); }, steps: [
      ['hand something over: put it down', 0, drop(MACE)], ['hand something over: take it', 1, take(MACE)],
      ['hand 25 of 60 arrows over: put them down', 0, drop(ARROW, { count: 25 })], ['hand 25 of 60 arrows over: take them', 1, take(ARROW)]] },
    pack: { two: true, ready: ({ who: [a, b], spot }) => { a.set({ bag: [[MACE], [ARROW, 60], [HAM, 3]], gold: 77 }); b.set({}); delete b.inv.L.equip.pack; b.inv.changed(); change(ctx, [b.s], () => {}); a.at(spot); b.at(spot, 0, 2.2); }, steps: [
      ['put down a full backpack', 0, () => ({ t: 'inv', op: 'drop', from: 'slot:pack', item: BAG })], ['take a full backpack', 1, take(BAG)]] },
    chest: { spot: () => depot(), ready: ({ who: [a], spot }) => { a.set({ bag: [[MACE], [ARROW, 60]] }); a.at(spot); }, steps: [
      ['into the depot chest', 0, (p) => ({ t: 'inv', op: 'move', from: `bag:${p.slot(MACE)}`, to: 'chest:0', item: MACE })],
      ['60 arrows into the chest', 0, (p) => ({ t: 'inv', op: 'move', from: `bag:${p.slot(ARROW)}`, to: 'chest:0', item: ARROW })],
      ['out of the depot chest', 0, (p) => ({ t: 'inv', op: 'move', from: `chest:${p.inv.data.chest.indexOf(MACE)}`, to: 'bag:0', item: MACE })],
      ['60 arrows out of the chest', 0, (p) => ({ t: 'inv', op: 'move', from: `chest:${p.inv.data.chest.indexOf(ARROW)}`, to: 'bag:0', item: ARROW })]] },
    house: { two: true, ready: async ({ who, spot }) => {   // two friends in one house, each with a loot chest there: what is in it is only theirs
      const [a, b] = who, chestOf = (p) => ctx.buildings.pieces(spot.area).some((q) => q.d === 'c_wood' && q.owner === p.id);
      a.at(spot); b.at(spot, 0, 0.8);
      if (!ctx.party.same(a.id, b.id)) { a.send({ t: 'party', op: 'invite', id: b.id }); await until('the invitation', () => b.heard.some((m) => m.t === 'pinv')); b.send({ t: 'party', op: 'accept' }); await until('the party', () => ctx.party.same(a.id, b.id)); }
      // friends can't build together any more (F163): while the second one sets theirs down, the first chest is theirs too
      for (const [k, p] of who.entries()) if (!chestOf(p)) { const mine = k ? ctx.buildings.pieces(spot.area).filter((q) => q.owner === a.id && Math.hypot(q.x - spot.x, q.z - spot.z) < 13) : []; for (const q of mine) q.owner = p.id; p.set({ bag: [[LOOT_CHEST]] }); p.send({ t: 'decor', d: 'c_wood', x: spot.x + (k ? -1.4 : 1.4), y: spot.y, z: spot.z + 0.4, yaw: 0 }); await until('a loot chest', () => ctx.buildings.pieces(spot.area).some((q) => q.d === 'c_wood' && q.owner === p.id && !mine.includes(q))); for (const q of mine) q.owner = a.id; }
      a.set({ bag: [[MACE], [ARROW, 60]], chest: [SWORD] }); b.set({ chest: [MACE, SWORD] });
    }, steps: [
      ['into your chest in a shared house', 0, (p) => ({ t: 'inv', op: 'move', from: `bag:${p.slot(MACE)}`, to: 'chest:0', item: MACE })],
      ['a friend, out of theirs beside it', 1, (p) => ({ t: 'inv', op: 'move', from: `chest:${p.inv.data.chest.indexOf(MACE)}`, to: 'bag:0', item: MACE })],
      ['60 arrows into it', 0, (p) => ({ t: 'inv', op: 'move', from: `bag:${p.slot(ARROW)}`, to: 'chest:0', item: ARROW })]] },
    wear: { ready: ({ who: [a], spot }) => { a.set({ bag: [[MACE], [HAM, 3]] }); a.at(spot); }, steps: [
      ['take a weapon in hand', 0, (p) => ({ t: 'inv', op: 'equip', from: `bag:${p.slot(MACE)}`, item: MACE })], ['put it away', 0, () => ({ t: 'inv', op: 'unequip', from: 'slot:weapon', item: MACE })],
      ['eat', 0, (p) => ({ t: 'inv', op: 'use', from: `bag:${p.slot(HAM)}`, item: HAM })]] },
    craft: { ready: async ({ who: [a], spot }) => {
      a.set({ bag: [[MAT.wood, 90], [MAT.stone, 90], [MAT.fiber, 90], [MAT.iron, 9]], wears: { weapon: SWORD } }); a.at(spot);
      if (!ctx.buildings.pieces(spot.area).some((q) => q.d === 'w_bench' && q.owner === a.id)) { a.send({ t: 'decor', d: 'w_bench', x: spot.x + 1.6, y: spot.y, z: spot.z, yaw: 0 }); await mine(a, 'w_bench', spot); a.set({ bag: [[MAT.wood, 90], [MAT.stone, 90], [MAT.fiber, 90], [MAT.iron, 9]], wears: { weapon: SWORD } }); }
    }, steps: [['craft a kit', 0, () => ({ t: 'craft', id: KIT })], ['upgrade a sword', 0, () => ({ t: 'craft', slot: 'weapon' })],
      ['place a decoration', 0, (p, { spot }) => ({ t: 'decor', d: 'f_table', x: spot.x - 2, y: spot.y, z: spot.z + 2, yaw: 0 })],
      ['take a decoration down', 0, async (p, { spot }) => ({ t: 'piece', op: 'remove', id: await mine(p, 'f_table', spot) })]] },
    build: { ready: ({ who: [a], spot }) => { a.set({ bag: [[MAT.wood, 90], [MAT.thatch, 90], [MAT.fiber, 90], [MAT.stone, 90]] }); a.at(spot); }, steps: [
      ['place a piece', 0, (p, { spot }) => ({ t: 'build', kind: 'foundation', tier: 'wood', x: spot.x, y: spot.y, z: spot.z + 4, yaw: 0 })],
      ['take a piece down', 0, async (p, { spot }) => ({ t: 'piece', op: 'remove', id: await mine(p, 'foundation', spot) })]] },
    rob: { two: true, level: 30, ready: async ({ who: [a, b], spot }) => {
      if (!b.s) await b.enter();
      a.set({ wears: { weapon: SWORD } }); delete a.inv.L.equip.pack; change(ctx, [a.s], () => { a.inv.changed(); }); b.set({ bag: [[MACE], [HAM, 3]], gold: 50, wears: { head: 2461 } }); a.at(spot); b.at(spot, 0, 1.2);
      b.ws.terminate(); await b.gone(); await until('the body lies there', () => body(b)); body(b).ours = true;
    }, steps: [['rob a sleeper: the blow', 0, async (p, job) => { const r = await until('the body', () => body(job.who[1])); r.hp = 0.01; job.body = r.nid; return { t: 'attack', target: { nid: r.nid }, kind: 'melee' }; }, null, { answer: (m, job) => m.t === 'hit' && m.dmg > 0 && m.to.nid === job.body, again: 700 }],
      ['rob a sleeper: take the backpack', 0, take(BAG)]] },
    tame: { ready: ({ who: [a], spot }) => { a.set({ bag: [[WHEAT, 5], [NET], [MACE]] }); a.at(spot); for (const r of [...beasts(spot).all]) if (r.ours && Math.hypot(r.x - spot.x, r.z - spot.z) < NEAR) beasts(spot).remove(r); }, steps: [
      ['tame a sheep: the first bite', 0, feed], ['tame a sheep: the last bite', 0, feed],
      ['catch a rat in a net', 0, (p, { spot }) => { const r = beast('Rat', spot); r.hp = 1; return { t: 'pet', op: 'catch', nid: r.nid, item: NET }; }]] },
    quest: { spot: () => npc('Grizzly Adams', ISLE), ready: ({ who: [a], spot }) => { const k = ctx.game['app/game/kitno.js'].MISSIONS[0]; a.set({ more: { shared: { kitno: { m: 0, active: true, count: Object.fromEntries(k.kill) } } } }); a.at(spot); }, steps: [
      ['hand in a quest', 0, () => ({ t: 'npc', npc: 'Grizzly Adams', say: 'yes' }), (p) => p.talk('Grizzly Adams', 'mission')],
      ['learn a star', 0, () => ({ t: 'star', id: 'stride' })]] },
    loot: { ready: ({ who: [a], spot }) => { a.set({}); a.at(spot); const r = wild('Troll', spot, { carries: [{ id: MACE, n: 1 }, { id: GOLD, n: 40 }] }); a.prey = r; beasts(spot).sim.hit(r, 1e6, spot.x, spot.z, { by: a.s, blockArmor: false }); ctx.emit('creature:death', r, a.s); a.set({}); }, steps: [
      ['loot a body', 0, async (p) => { await until('what the body holds', () => p.heard.some((m) => m.t === 'body' && m.corpse === p.prey.nid && m.items.length)); return { t: 'loot', corpse: p.prey.nid, all: true }; }]] },
    spear: { ready: ({ who: [a], spot }) => { a.set({ wears: { weapon: SPEAR }, bag: [[SPEAR]] }); a.at(spot); }, steps: [
      ['throw a spear', 0, (p, { spot }) => ({ t: 'shoot', move: 'spearThrow', power: 0.5, x: spot.x, z: spot.z + 5 })], ['pick the spear up', 0, take(SPEAR), (p, { spot }) => p.at(spot, 0, 4)]] },
    helmet: { spot: () => { const { area, x, z } = old.OLD_HELMET; return { area, ...ctx.world.standSpot(area, x, z, { maxR: 6 }) }; }, ready: ({ who: [a], spot }) => {   // L161: the captain's old helmet
      a.set({ more: { shared: { oldHelmet: { s: 1, k: Object.fromEntries(old.OLD_HELMET.hunt.map(([who, , n]) => [who, n])) } } } }); a.at(spot, 1);
    }, steps: [
      ['open the pirates\' chest', 0, () => ({ t: 'hq', act: 'helmet' }), (p, { spot }) => p.at(spot, 1)],
      ['tell Gully about the helmet', 0, () => ({ t: 'npc', npc: GULLY, say: 'helmet' }), async (p) => { p.at(npc(GULLY, ISLE)); await p.talk(GULLY); }]] },
    dear: { spot: () => npc(CAPTAIN, SHOPS), ready: ({ who: [a], spot }) => { a.set({ gold: 250000 }); a.at(spot); }, steps: [
      ['buy the helmet of the deep', 0, () => ({ t: 'npc', npc: CAPTAIN, buy: { item: old.OLD_HELMET.item } }), (p) => p.talk(CAPTAIN, 'shop')]] },
    oracle: { spot: () => npc('The Oracle', oracle), ready: ({ who: [a], spot }) => { a.set({ bag: [[MACE]] }); a.s.foughtAt = 0; a.at(spot); }, steps: [
      ['another class from the Oracle', 0, () => ({ t: 'npc', npc: 'The Oracle', say: 'yes' }), (p) => p.talk('The Oracle', 'sorcerer')]] },
  };
  function depot() {
    const list = (ctx.world.get(AREA).meta.depots || []).concat((ctx.world.get(AREA).meta.props || []).filter((q) => /locker|depot/i.test(String(q[3] || ''))).map((q) => ({ x: q[0], z: q[1] }))), d = list[0] ?? ctx.world.spawnPoint(AREA);
    return ctx.world.standSpot(AREA, d.x, d.z, { maxR: 2 });
  }
  function body(p) { return all.flatMap((C) => [...C.all]).find((r) => r.asleep?.id === p.id && !r.dead); }
  function beast(kind, spot) {
    const near = [...beasts(spot).all].find((r) => r.ours && !r.pet && !r.dead && r.def.name === kind && Math.hypot(r.x - spot.x, r.z - spot.z) < NEAR), r = near ?? wild(kind, spot);
    return Object.assign(r, { x: spot.x + 1.2, z: spot.z, y: spot.y, aggro: false });
  }
  function feed(p, { spot }) { return { t: 'pet', op: 'feed', nid: beast('Sheep', spot).nid }; }

  /** their page is told what the database says. A complaint if it isn't within 2 seconds */
  async function knows(job, p) { let why; for (let k = 0; k < 200 && (why = mistold(job, p)); k++) await sleep(10); return why; }

  // ---------- one change, with or without losing the line
  const ANSWERS = new Set(['invset', 'sys', 'npcsay', 'class']);
  async function ask(job, [, i, message, before], line) {
    const p = job.who[i];
    await knows(job, p);
    if (before && job.line === 'failed') await sleep(2500);   // they never left, and nobody listens to more than a few words a second
    await before?.(p, job);
    const m = await message(p, job), extra = job.step[4], isAnswer = extra?.answer ?? ((a) => ANSWERS.has(a.t) && (a.t !== 'sys' || !!a.re));
    await p.caughtUp();
    if (line === 'before') {
      const { ws } = p;
      ws.deaf = true;
      ws.send(JSON.stringify(m), () => { if (job.round % 5 < 4) ws._socket.end(); else ws.terminate(); });   // closed in good order, or torn off, and then what was sent may be lost too
      await p.gone(); ws.terminate();
    } else if (line === 'failed') {
      await new Promise((yes, no) => {
        let timer = null; const stop = () => { clearTimeout(to); clearInterval(timer); fails.delete(p.id); };
        const to = setTimeout(() => { stop(); no(new Error(`nothing was saved for ${JSON.stringify(m)}`)); }, 5000);
        fails.set(p.id, () => { stop(); yes(); });
        p.send(m);
        if (extra?.again) timer = setInterval(async () => { const more = await message(p, job); if (fails.has(p.id)) p.send(more); }, extra.again);   // a blow can come too soon after the last one
      });
      await p.caughtUp();
    } else if (line === 'silent') {
      const { ws } = p;
      ws.send(JSON.stringify(m)); ws.deaf = true; ws._socket.pause(); clearInterval(ws.beat); ws.on('close', () => {});
      job.old = ws;
    } else {
      await new Promise((yes, no) => {
        let timer = null; const stop = () => { clearTimeout(to); clearInterval(timer); p.hear = null; };
        const to = setTimeout(() => { stop(); no(new Error(`no answer to ${JSON.stringify(m)}; heard ${JSON.stringify(p.heard.slice(-4)).slice(0, 500)}`)); }, 5000);
        p.hear = (a) => { if (!isAnswer(a, job)) return; stop(); if (line === 'after') { p.ws.deaf = true; p.ws.terminate(); } p.answer = a; yes(); };
        p.send(m);
        if (extra?.again) timer = setInterval(async () => p.send(await message(p, job)), extra.again);
      });
      if (line === 'after') await p.gone(); else await sleep(20);
    }
  }
  const settle = async (job, want) => { let d; for (let k = 0; k < 120; k++) { d = minus(inTheDatabase(job), job.base); if (same(d, want)) return d; await sleep(10); } return d; };

  async function play(job, line, rounds) {
    job.line = line;
    job.spot = typeof job.spot === 'function' ? job.spot() : job.spot ?? free();
    job.who = [new Player(job.level ?? 8), ...(job.two ? [new Player(job.level ?? 8)] : [])];
    const steps = typeof job.steps === 'function' ? job.steps() : job.steps, normal = [];
    for (const p of job.who) await p.enter();
    // once without losing anything: what this change does
    await job.ready(job);
    for (const step of steps) {
      job.step = step; job.base = inTheDatabase(job); await ask(job, step, null);
      await sleep(400);
      const d = minus(inTheDatabase(job), job.base);
      if (!Object.keys(d).length) throw new Error(`"${step[0]}" changes nothing: ${JSON.stringify(job.who[step[1]].answer)}`);
      normal.push(d); say(`${step[0]}: ${JSON.stringify(d)}`);
    }
    for (job.round = 0; job.round < rounds; job.round++) {
      for (const p of job.who) if (!p.s) await p.enter();
      await job.ready(job);
      for (const [k, step] of steps.entries()) {
        const row = (table[step[0]] ??= Object.fromEntries(WAYS.map((w) => [w, { did: 0, not: 0, bad: 0 }])))[line], p = job.who[step[1]], bad = (text) => { row.bad++; wrong.push(`${step[0]}, ${line}, round ${job.round + 1}: ${text}`); };
        job.step = step; job.base = inTheDatabase(job);
        try {
          await ask(job, step, line);
          const from = Date.now();
          if (line !== 'failed') await p.enter();
          job.old?.terminate(); job.old = null;
          row.slowest = Math.max(row.slowest || 0, Date.now() - from);
          const now = minus(inTheDatabase(job), job.base), did = same(now, normal[k]);
          if (did) row.did++; else if (!Object.keys(now).length) row.not++; else bad(`it changed ${JSON.stringify(now)} instead of ${JSON.stringify(normal[k])}`);
          if (line === 'failed' && did) bad('it was not saved, but it happened');
          if (line === 'after' && !did) bad(`the answer came, but it was not kept: ${JSON.stringify(p.answer).slice(0, 700)}`);
          const told = await knows(job, p);
          if (told) bad(told);
          if (!did) { await ask(job, step, null); const then = await settle(job, normal[k]); if (!same(then, normal[k])) bad(`the second try gave ${JSON.stringify(then)} instead of ${JSON.stringify(normal[k])}`); }
        } catch (e) { bad(`stuck: ${e.message}`); if (!p.s) await p.enter().catch(() => {}); break; }
      }
    }
    for (const p of job.who) { p.ws.deaf = true; p.ws.terminate(); }
  }

  await Promise.all(names.flatMap((k) => ways.flatMap((line) => Array.from({ length: Math.min(GROUPS, times) }, (_, g) =>
    play({ ...JOBS[k] }, line, Math.floor((times + g) / Math.min(GROUPS, times))).catch((e) => wrong.push(`${k} could not be played: ${e.stack}`))))));
  clearInterval(quiet);
  await server.stop();
  fs.rmSync(dir, { recursive: true, force: true });
  return { table, wrong };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: o } = parseArgs({ options: { times: { type: 'string', default: '50' }, only: { type: 'string' }, ways: { type: 'string' }, talk: { type: 'boolean', default: false } } });
  const { table, wrong } = await loseTheLine({ times: +o.times, only: o.only?.split(','), ways: o.ways?.split(','), say: o.talk ? console.log : undefined });
  const cell = (r) => `${String(r.did).padStart(3)} done, ${String(r.not).padStart(2)} not, ${r.bad} wrong${r.slowest ? `, back in ${(r.slowest / 1000).toFixed(1)} s` : ''}`;
  for (const [name, r] of Object.entries(table)) console.log(`${name.padEnd(42)} ${WAYS.map((w) => cell(r[w]).padEnd(42)).join('')}`);
  const kinds = {}; for (const w of wrong) { const k = w.replace(/round \d+/, 'round #'); (kinds[k] ??= []).push(w); }
  console.log(wrong.length ? `\n${wrong.length} things went wrong:\n${Object.entries(kinds).slice(0, 60).map(([k, l]) => `${l.length} x ${k}`).join('\n')}` : '\nNothing was lost, doubled or stuck.');
  process.exit(wrong.length ? 1 : 0);
}
