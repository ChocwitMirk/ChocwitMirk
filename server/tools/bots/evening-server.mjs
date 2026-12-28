// The server of an evening with eight players (evening.mjs), in a process of its own so that the players don't slow it down.
// It puts players where the next thing happens and gives them what they need for it; everything else they do over their connections.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import v8 from 'node:v8';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { DatabaseSync } from 'node:sqlite';
import { parseConfig } from '../../src/config.mjs';
import { createLog } from '../../src/log.mjs';
import { loadPieces, startServer } from '../../src/main.mjs';
import { becomeClass, change, classChanged, inventoryOf, sendStats } from '../../src/inventory.mjs';
import { maxHp, maxMana } from '../../src/characters.mjs';
import { npcsIn } from '../../src/npcs.mjs';
import { place } from '../../src/players.mjs';
import { LIMITS } from '../../src/ws.mjs';

const LEVEL = 45, SKILL = 70, ARROW = 2544, GOLD = 2148, CLASSES = ['knight', 'paladin', 'sorcerer', 'druid'], HOME = 'island';
const GEAR = {
  knight: ['two handed sword', 'plate armor', 'plate legs', 'steel helmet', 'leather boots', 'backpack'],
  paladin: ['bow', 'plate armor', 'plate legs', 'steel helmet', 'leather boots', 'backpack'],
  sorcerer: ['wand of starstorm', 'plate armor', 'leather boots', 'backpack'],
  druid: ['hailstorm rod', 'plate armor', 'leather boots', 'backpack'],
};
const CARLIN = { x: -84, z: -221 };   // the square with the fountain
/** the runes each class throws in a brawl, with the magic level it has here; the first one is for itself */
const BRAWL = {
  knight: ['ih', 'firefield', 'firebomb', 'poisonfield', 'hmm'],
  paladin: ['uh', 'firebomb', 'gfb', 'firewall', 'energywall', 'explosion', 'magicwall'],
  sorcerer: ['uh', 'gfb', 'firebomb', 'sd', 'energybomb', 'firewall', 'thunderstorm', 'magicwall'],
  druid: ['uh', 'avalanche', 'firebomb', 'icicle', 'poisonbomb', 'energywall', 'paralyze', 'wildgrowth'],
};
const FARMING = [2552, 7734, 2553, 2550], WHEAT = 2694;

let ctx, server, dir, watcher = null, ticks = [], cost = {}, kills = 0, deaths = 0, messages = 0;
let loads = [], between = 0, asked = {};   // L149: each tick together with the messages answered since the one before; and what each kind of message took
const said = {}, healed = new Set(), frail = new Set();
const note = (level, m, e) => { const text = `${level}: ${m}${e ? ' ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ') : ''}`, k = text.replace(/\d+/g, '#'); if (!said[k]) { said[k] = { n: 0, first: text }; console.error(text); } said[k].n++; };

/** every piece's tick, timed: the first of them starts the clock and the last one stops it */
function timed(pieces) {
  let n = -1;
  for (const [name, was] of pieces) {
    const piece = !was.messages ? was : { ...was, messages: Object.fromEntries(Object.entries(was.messages).map(([t, fn]) => [t, (...a) => {
      const from = performance.now();
      try { return fn(...a); } finally { const ms = performance.now() - from, k = t === 'rune' || t === 'cast' ? `${t} ${a[1].rune ?? a[1].spell}` : t, q = asked[k] ||= { n: 0, ms: 0, max: 0 }; between += ms; q.n++; q.ms += ms; q.max = Math.max(q.max, ms); }
    }])) };
    pieces.set(name, piece);
    if (!piece.tick) continue;
    pieces.set(name, { ...piece, tick(c) {
      const t = performance.now();
      try { return piece.tick(c); } finally {
        const ms = performance.now() - t;
        cost[name] = (cost[name] || 0) + ms;
        if (c.tick.n === n) { ticks[ticks.length - 1] += ms; loads[loads.length - 1] += ms; } else { ticks.push(ms); loads.push(ms + between); between = 0; n = c.tick.n; }
      }
    } });
  }
  return pieces;
}

const who = (id) => ctx.players.get(id);
const put = (s, area, at, r = 4) => { place(ctx, s, { area, ...ctx.world.standSpot(area, at.x + (Math.random() - 0.5) * r, at.z + (Math.random() - 0.5) * r, at.y === undefined ? {} : { y: at.y }) }); };

/** a class, a level, its gear, an almost empty backpack, and no marks or battle from before */
function ready(s, cls, extra = []) {
  frail.delete(s.character.id);
  const { expForLevel, findItem } = ctx.game['app/game/inventory.js'], inv = inventoryOf(ctx, s);
  change(ctx, [s], () => {
    if (s.character.vocation !== cls) becomeClass(ctx, s, cls);
    inv.L.exp = expForLevel(LEVEL); inv.L.mlvl = cls === 'knight' ? 5 : cls === 'paladin' ? 12 : 40;
    for (const k of ['sword', 'distance', 'shielding']) inv.L.skills[k] = SKILL;
    inv.L.equip = {}; inv.L.bag = []; inv.L.stack = {};
    for (const name of GEAR[cls]) { const it = findItem(name); inv.L.equip[it.slot] = it.id; }
    if (cls === 'paladin') inv.give(ARROW, 100);
    for (const [id, n] of extra) inv.give(id, n);
    if (!inv.L.pets?.length) inv.L.pets = [{ id: `p${s.character.id}${cls}`, kind: 'Wolf', exp: 100, skill: 10, tries: 0 }];
    inv.data.leftTutorial = false;            // whoever has sailed for good is never raided again
    inv.changed();
  });
  classChanged(ctx, s);
  s.battleAt = 0; s.dead = false;
}

let shores = null, room = 2;
/** two spots (more for a crowd) by the Home Island's shore, flat and dry, with room for a house of 4 x 3 floors, far enough from each other */
function shore(i) {
  if (shores) return shores[i % shores.length];   // a very big crowd shares them
  shores = [];
  const w = ctx.world.get(HOME).world;
  for (let k = 0; k < (room > 2 ? 20000 : 1500) && shores.length < room; k++) {
    const x = room > 2 ? -300 + (k % 150) * 4 : -90 + (k % 40) * 5, z = room > 2 ? 270 - Math.floor(k / 150) * 4 : -245 - Math.floor(k / 40) * 5, hs = [];
    for (let a = -3; a <= 14; a += 2) for (let b = -3; b <= 9; b += 2) hs.push(w.isDeepWater(x + a, z + b) || (w.waterAt?.(x + a, z + b) ?? -1e9) > w.terrainHeight(x + a, z + b) - 0.3 || w.near(x + a, z + b).some((q) => q.tag !== 'ceiling' && q.max[1] > w.terrainHeight(x + a, z + b) + 0.4) || ctx.world.inSafeZone(HOME, x + a, z + b) ? NaN : w.terrainHeight(x + a, z + b));
    if (Math.max(...hs) - Math.min(...hs) < 1.3 && shores.every((q) => Math.hypot(q.x - x, q.z - z) > (room > 2 ? 18 : 35))) shores.push({ x, z });
  }
  if (shores.length < 2) throw new Error(`only ${shores.length} places to build`);
  return shores[i % shores.length];
}

/** places on a map with something worth fighting, never the same twice in a row */
let turn = 0;
function wild(area) {
  const free = ctx.creatures.get(area).slots.filter((s) => !s.inCave && !s.spread && s.alive[0]?.def.experience >= 20 && !ctx.world.inSafeZone(area, s.x, s.z));
  if (!free.length) free.push(...ctx.creatures.get(area).slots.filter((s) => !s.inCave && s.alive[0]));   // Settler's Isle only has peaceful ones
  return free[(turn += 37) % free.length];
}

const login = (name) => {
  const a = ctx.db.accounts.create({ name, passHash: '-', email: null }), token = crypto.randomBytes(32).toString('base64url');
  ctx.db.sessions.create({ token, accountId: a.id, expiresAt: Date.now() + 7 * 86400_000, ip: '' });
  return token;
};

/** a creature for a scene. Whatever nobody killed goes after six minutes, or a long day fills up with them */
const brought = [];
function bring(area, kind, p) {
  while (brought[0]?.until < Date.now()) { const { r, area: a } = brought.shift(); if (!r.dead && !r.gone) ctx.creatures.get(a).remove(r); }
  brought.push({ r: ctx.creatures.get(area).add(kind, p.x, p.z, 0, p.y), area, until: Date.now() + 360_000 });
}

const DO = {
  stranger: ({ n }) => login(`stranger_${n}`),
  /** logins straight into the database: over the network they are limited to 10 new accounts an hour */
  async start({ count, crowd }) {
    room = crowd ? Math.ceil(count / 4) : 2;
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-evening-'));
    process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
    const { config } = parseConfig('[server]\nport = 0\nmax_players = ' + (crowd ? count : 20));
    config.database.file = path.join(dir, 'world.db');
    const quiet = createLog({ quiet: true, dir: path.join(dir, 'logs') });
    server = await startServer({ config, log: { ...quiet, warn: (m, e) => { quiet.warn(m, e); note('warn', m, e); }, error: (m, e) => { quiet.error(m, e); note('ERROR', m, e); } }, pieces: timed(await loadPieces()), limits: { ...LIMITS, waitingPerIp: 1000, webConnectionsPerIp: 3000, apiPer10Seconds: 1e6 } });
    ctx = server.ctx;
    const logins = Array.from({ length: count }, (_, i) => login(`evening_${i + 1}`));
    ctx.on('creature:death', () => { kills++; });
    ctx.on('player:died', (s) => { deaths++; frail.delete(s.character.id); });
    setInterval(() => {
      for (const s of ctx.players.values()) if (!s.dead && healed.has(s.character.id)) {
        s.character.hp = s.character.mana = 1e9; sendStats(ctx, s);
        const inv = inventoryOf(ctx, s);
        if (s.character.vocation === 'paladin' && inv.coins(ARROW) < 30) change(ctx, [s], () => { inv.give(ARROW, 70); inv.changed(); });
      }
      for (const s of ctx.players.values()) if (!s.dead && frail.has(s.character.id) && s.character.hp > 60) { s.character.hp = 60; sendStats(ctx, s); }
      if (watcher) { const w = [...ctx.players.values()].find((s) => s.character.name === watcher); if (w) { healed.add(w.character.id); } }
    }, 1000).unref();
    return { url: `http://localhost:${server.port}`, logins };
  },
  /** ids: who; mortal: who isn't healed */
  fight({ ids, area, mortal = [] }) {
    const at = wild(area), first = ids.length === 3 ? turn % 4 : 0;   // three take turns, so that every class plays
    ids.forEach((id, i) => { const s = who(id); if (!s) return; ready(s, CLASSES[(i + first) % 4]); if (mortal.includes(id)) healed.delete(id); else healed.add(id); put(s, area, at, 8); });
    // whoever isn't healed stays nearly dead until they die, with something strong beside them, so that somebody dies in most rounds
    for (const id of mortal) { const s = who(id); if (!s) continue; frail.add(id); const p = ctx.world.standSpot(area, s.pos.x + 3, s.pos.z); bring(area, 'Demon', p); }
  },
  /** all in one square, with creatures that come for them */
  square({ ids }) {
    const at = wild('rookgaard');
    ids.forEach((id, i) => { const s = who(id); if (s) { ready(s, CLASSES[i % 4]); healed.add(id); put(s, 'rookgaard', at, 10); } });
    for (let i = 0; i < 12; i++) { const p = ctx.world.standSpot('rookgaard', at.x + Math.cos(i) * 12, at.z + Math.sin(i) * 12); bring('rookgaard', ['Troll', 'Orc', 'Cyclops', 'Minotaur'][i % 4], p); }
  },
  /** L149: everybody against everybody in the middle of Carlin, with runes. Nobody is healed; whoever dies is back after three seconds */
  brawl({ ids }) {
    const { RUNES } = ctx.game['app/data/runes.js'], item = (id) => RUNES.find((r) => r.id === id).item;
    const again = (id) => { const s = who(id); if (!s) return; ready(s, s.character.vocation, BRAWL[s.character.vocation].map((r) => [item(r), 30])); s.character.hp = maxHp(s.character, ctx); s.character.mana = maxMana(s.character, ctx); sendStats(ctx, s); for (let i = 0; i < 20; i++) { put(s, 'lootalulu', CARLIN, 24); if (!ctx.game['app/game/zones.js'].noFightAt('lootalulu', s.pos)) break; } };   // (not in the temple or a house)
    ids.forEach((id, i) => { const s = who(id); if (s) { ready(s, CLASSES[i % 4]); again(id); } });
    ctx.on('player:died', (s) => setTimeout(() => again(s.character.id), 3000));
    setInterval(() => {
      for (const id of ids) {
        const s = who(id); if (!s || s.dead) continue;
        s.character.mana = maxMana(s.character, ctx); sendStats(ctx, s);
        const inv = inventoryOf(ctx, s), short = [...BRAWL[s.character.vocation].map(item), ...(s.character.vocation === 'paladin' ? [ARROW] : [])].filter((i) => inv.coins(i) < 5);
        if (short.length) change(ctx, [s], () => { for (const i of short) inv.give(i, 30); inv.changed(); });
      }
    }, 1000).unref();
    return BRAWL;
  },
  trade({ ids, n }) {
    const sellers = ['rookgaard', 'lootalulu'].flatMap((area) => [...npcsIn(ctx, area)].filter(([name]) => { const d = ctx.game['app/data/npcs.js'].NPCS[name]; return d.shopList || d.sellList || d.shop; }).map(([name, at]) => ({ area, name, at })));
    const out = {};
    ids.forEach((id, i) => {
      const s = who(id), q = sellers[(n * 3 + (i >> 1)) % sellers.length];
      if (!s) return;
      ready(s, CLASSES[i % 4], [[GOLD, 500], [2398, 3], [2461, 2], [2666, 5]]); healed.add(id);
      place(ctx, s, { area: q.area, ...ctx.world.standSpot(q.area, q.at.x + 1 - (i % 2) * 2, q.at.z + 1, { y: q.at.y, allowRoof: true, keepY: true }) });
      out[id] = q.name;
    });
    return out;
  },
  build({ ids, party }) {
    const at = shore(party), { BUILD_MATERIALS: M } = ctx.game['app/game/build.js'];
    ids.forEach((id, i) => { const s = who(id); if (s) { ready(s, CLASSES[i % 4], [...Object.values(M).map((m) => [m, i ? 400 : 1500]), ...FARMING.map((t) => [t, 1]), [WHEAT, 5]]); healed.add(id); put(s, HOME, { x: at.x + i * 3, z: at.z - 3 }, 0); } });
    return at;
  },
  raid({ ids, party, type }) {
    const at = shore(party), owner = who(ids[0]);
    ids.forEach((id, i) => { const s = who(id); if (s) { ready(s, CLASSES[i % 4]); healed.add(id); put(s, HOME, { x: at.x + 5, z: at.z + 4 }, 14); } });
    if (!owner) return 'the owner is away';
    change(ctx, [owner], () => { const inv = inventoryOf(ctx, owner); inv.data.chest = [2400, 2376, 2461, 2398]; inv.changed(); });
    const no = ctx.raids.start(owner, type);
    if (!no) setTimeout(() => { if (ctx.players.get(ids[0])) ctx.raids.of(owner).pending.at = 0; }, 3000);
    return no;
  },
  raidOver({ ids }) {
    const s = who(ids[0]), L = s && ctx.raids.of(s).live, C = ctx.creatures.get(HOME);
    if (!L) return false;
    L.waves = L.wave; for (const r of [...L.list]) if (!r.dead && !r.gone) C.sim.hit(r, 1e6, s.pos.x, s.pos.z, { by: s, blockArmor: false });
    return true;
  },
  /** where the ships of a map leave; answers where to */
  ship({ ids, n }) {
    const out = {};
    for (const id of ids) {
      const s = who(id);
      if (!s) continue;
      s.battleAt = 0; healed.add(id);
      const { sails = [] } = ctx.world.get(s.area).meta;
      if (s.area === HOME || !sails.length) {   // the captain sails from the Home Island
        if (s.area !== HOME) { put(s, HOME, ctx.world.spawnPoint(HOME), 0); continue; }
        const c = npcsIn(ctx, HOME).get('Captain Seahorse'), at = [c, ...(c.also || [])].find((q) => ctx.world.trip(HOME, 'lootalulu', q)) ?? c;
        place(ctx, s, { area: HOME, x: at.x, y: at.y, z: at.z }); out[id] = 'lootalulu';
      } else {
        const q = sails[n % sails.length];
        place(ctx, s, { area: s.area, x: q.x, y: q.y, z: q.z }); out[id] = q.area;
      }
    }
    return out;
  },
  /** the last two in the wild, the others in their house */
  sleep({ ids, party }) {
    const at = shore(party), w = wild('rookgaard'), bed = ctx.buildings.pieces(HOME).find((p) => p.kind === 'bed' && ids.includes(p.owner));
    ids.forEach((id, i) => {
      const s = who(id);
      if (!s) return;
      ready(s, CLASSES[i % 4], [[GOLD, 30]]); healed.add(id);
      if (i < Math.max(1, ids.length - 2)) { if (bed) place(ctx, s, { area: HOME, x: bed.x + i, y: bed.y + 0.05, z: bed.z + 1.2 }); else put(s, HOME, at); } else put(s, 'rookgaard', w, 3);
      s.battleAt = 0;
    });
  },
  calm({ ids }) { for (const id of ids) { const s = who(id); if (s) s.battleAt = 0; } },
  body({ id }) { return [...ctx.creatures.get('rookgaard').all].find((r) => r.asleep?.id === id && !r.dead)?.nid ?? null; },
  watch({ name, id }) {
    watcher = name;
    const w = [...ctx.players.values()].find((s) => s.character.name === name), s = who(id);
    if (!w || !s || w.dead) return false;
    if (inventoryOf(ctx, w).level < LEVEL) ready(w, 'knight');
    if (w.area !== s.area || Math.hypot(w.pos.x - s.pos.x, w.pos.z - s.pos.z) > 25) put(w, s.area, s.pos, 6);
    return true;
  },
  /** the watcher alone, always at the same spot, to compare the page with itself */
  home({ name }) { const w = [...ctx.players.values()].find((s) => s.character.name === name); if (w) place(ctx, w, { area: HOME, ...ctx.world.spawnPoint(HOME) }); return !!w; },
  async measure({ seconds }) {
    ticks = []; cost = {}; kills = deaths = 0; loads = []; between = 0; asked = {};
    const loop = monitorEventLoopDelay({ resolution: 5 }); loop.enable();
    const cpu = process.cpuUsage(), t = performance.now();
    await new Promise((r) => setTimeout(r, seconds * 1000));
    loop.disable();
    const took = performance.now() - t, used = process.cpuUsage(cpu), all = [...ticks].sort((a, b) => a - b), at = (p, L = all) => +(L[Math.min(L.length - 1, Math.floor(L.length * p))] ?? 0).toFixed(2), full = [...loads].sort((a, b) => a - b);
    return { n: all.length, mean: +(all.reduce((a, b) => a + b, 0) / (all.length || 1)).toFixed(2), p50: at(0.5), p99: at(0.99), max: at(1), slow: all.filter((v) => v > 50).length, stall: +(loop.max / 1e6).toFixed(0), cpu: +((used.user + used.system) / 10 / took).toFixed(1), kills, deaths,
      load: { mean: +(full.reduce((a, b) => a + b, 0) / (full.length || 1)).toFixed(2), p99: at(0.99, full), max: at(1, full), slow: full.filter((v) => v > 50).length },
      asked: Object.fromEntries(Object.entries(asked).sort((a, b) => b[1].ms - a[1].ms).slice(0, 12).map(([k, q]) => [k, { n: q.n, ms: +(q.ms / q.n).toFixed(2), max: +q.max.toFixed(1), tick: +(q.ms / (all.length || 1)).toFixed(3) }])),
      lies: { fields: [...(ctx.fields?.values() ?? [])].reduce((a, L) => a + L.length, 0), walls: [...(ctx.walls?.values() ?? [])].reduce((a, L) => a + L.length, 0) },
      pieces: Object.fromEntries(Object.entries(cost).map(([name, ms]) => [name, +(ms / (all.length || 1)).toFixed(3)]).sort((a, b) => b[1] - a[1]).slice(0, 8)) };
  },
  /** after clearing out the memory, and how much there is of everything */
  memory({ snapshot }) {
    for (let i = 0; i < 3; i++) global.gc?.();
    const m = process.memoryUsage(), sum = (f) => [...ctx.world.areas.keys()].reduce((n, k) => n + f(k), 0);
    if (snapshot) v8.writeHeapSnapshot(snapshot);
    return { heap: +(m.heapUsed / 1e6).toFixed(1), buffers: +(m.arrayBuffers / 1e6).toFixed(1), rss: +(m.rss / 1e6).toFixed(0), players: ctx.players.size, creatures: sum((k) => ctx.creatures.get(k)?.all.length ?? [...(ctx.creatures.get(k)?.all ?? [])].length), pieces: sum((k) => ctx.buildings.pieces(k).length), rows: sum((k) => ctx.db.worldObjects.forArea(k).length), db: +(fs.statSync(path.join(dir, 'world.db')).size / 1e6).toFixed(2) };
  },
  /** what is on the disk: megabytes, how many of each, and how many rows in every table */
  disk() {
    const size = (...f) => { try { return fs.statSync(path.join(dir, ...f)).size / 1e6; } catch { return 0; } }, all = (d) => { try { return fs.readdirSync(path.join(dir, d)); } catch { return []; } };
    const copies = all('backups'), sql = new DatabaseSync(path.join(dir, 'world.db'), { readOnly: true }), get = (q) => Object.values(sql.prepare(q).get())[0];
    try {
      const tables = Object.fromEntries(sql.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(({ name }) => [name, get(`SELECT COUNT(*) FROM ${name}`)]));
      return { db: +size('world.db').toFixed(3), wal: +size('world.db-wal').toFixed(3), backups: copies.length, backupsMB: +copies.reduce((n, f) => n + size('backups', f), 0).toFixed(2), logs: +all('logs').reduce((n, f) => n + size('logs', f), 0).toFixed(3),
        characters: +(get('SELECT TOTAL(LENGTH(data)) FROM characters') / 1e6).toFixed(3), biggest: get('SELECT MAX(LENGTH(data)) FROM characters'), tables };
    } finally { sql.close(); }
  },
  said: () => said,
  async stop() { await server.stop(); return said; },
};

process.on('message', async ({ n, name, args }) => {
  try { process.send({ n, r: (await DO[name](args ?? {})) ?? null }); } catch (e) { process.send({ n, error: `${name}: ${e.stack}` }); }
});
process.on('disconnect', () => process.exit(0));
