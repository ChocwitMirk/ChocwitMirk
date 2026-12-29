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
import { kitnoOf } from '../../src/quests.mjs';
import { npcsIn } from '../../src/npcs.mjs';
import { place } from '../../src/players.mjs';
import { LIMITS } from '../../src/ws.mjs';

const LEVEL = 45, SKILL = 70, ARROW = 2544, GOLD = 2148, CLASSES = ['knight', 'paladin', 'sorcerer', 'druid'];
const HOME = 'homestead';   // Settler's Isle: houses and raids belong there now (Q3, F163). For a version older than 0.7.519: 'island'
const GEAR = {
  knight: ['two handed sword', 'plate armor', 'plate legs', 'steel helmet', 'leather boots', 'backpack'],
  paladin: ['bow', 'plate armor', 'plate legs', 'steel helmet', 'leather boots', 'backpack'],
  sorcerer: ['wand of starstorm', 'plate armor', 'leather boots', 'backpack'],
  druid: ['hailstorm rod', 'plate armor', 'leather boots', 'backpack'],
};
const WEAK = { sorcerer: 'wand of decay', druid: 'necrotic rod' };   // below level 40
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
const fell = new Map();    // character id -> when they last died
const hunts = new Map();   // the first of a party -> its hunt together (L160)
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

const spared = new Map();
const who = (id) => ctx.players.get(id);
const put = (s, area, at, r = 4) => { place(ctx, s, { area, ...ctx.world.standSpot(area, at.x + (Math.random() - 0.5) * r, at.z + (Math.random() - 0.5) * r, at.y === undefined ? {} : { y: at.y }) }); };

/** a class, a level, its gear, an almost empty backpack, and no marks or battle from before */
function ready(s, cls, extra = [], level = LEVEL) {
  frail.delete(s.character.id);
  const { expForLevel, findItem } = ctx.game['app/game/inventory.js'], inv = inventoryOf(ctx, s);
  change(ctx, [s], () => {
    if (s.character.vocation !== cls) becomeClass(ctx, s, cls);
    inv.L.exp = expForLevel(level); inv.L.mlvl = cls === 'knight' ? 5 : cls === 'paladin' ? 12 : 40;
    for (const k of ['sword', 'distance', 'shielding']) inv.L.skills[k] = SKILL;
    inv.L.equip = {}; inv.L.bag = []; inv.L.stack = {};
    for (const name of level < 40 && WEAK[cls] ? [WEAK[cls], ...GEAR[cls].slice(1)] : GEAR[cls]) { const it = findItem(name); inv.L.equip[it.slot] = it.id; }
    if (cls === 'paladin') inv.give(ARROW, 100);
    for (const [id, n] of extra) inv.give(id, n);
    if (!inv.L.pets?.length) inv.L.pets = [{ id: `p${s.character.id}${cls}`, kind: 'Wolf', exp: 100, skill: 10, tries: 0 }];
    if (HOME === 'island') inv.data.leftTutorial = false;            // whoever has sailed for good is never raided again
    else { inv.data.leftTutorial = inv.data.mainlandReached = true; inv.L.homeQuest = { ...inv.L.homeQuest, step: 6 }; }   // sailed, and finished A Home of Your Own
    inv.changed();
  });
  classChanged(ctx, s);
  s.battleAt = s.fightAt = 0; s.dead = false;
}

let shores = null, room = 2;
/** two spots (more for a crowd) by the Home Island's shore, flat and dry, with room for a house of 4 x 3 floors, far enough from each other */
function shore(i) {
  if (shores) return shores[i % shores.length];   // a very big crowd shares them
  shores = [];
  const w = ctx.world.get(HOME).world;
  if (HOME === 'homestead') {
    const up = (x, z) => { const h = w.terrainHeight(x, z); return w.isDeepWater(x, z) || (w.waterAt?.(x, z) ?? -1e9) > h - 0.3 || w.near(x, z).some((q) => q.tag !== 'ceiling' && q.max[1] > h + 0.4 && q.min[0] < x + 1 && q.max[0] > x - 1 && q.min[2] < z + 1 && q.max[2] > z - 1) ? NaN : h; };
    for (let z = -140; z < 140; z += 2) for (let x = -140; x < 140; x += 2) {
      const hs = []; for (let a = -2; a <= 11; a += 2) for (let b = -3; b <= 6; b += 2) hs.push(up(x + a, z + b));
      if (shores.length < room && Math.max(...hs) - Math.min(...hs) < 1.3 && shores.every((q) => Math.hypot(q.x - x, q.z - z) > 20) && Math.hypot(x + 12.5, z - 9) > 24) shores.push({ x, z });   // (not round the house chest)
    }
  } else  for (let k = 0; k < (room > 2 ? 20000 : 1500) && shores.length < room; k++) {
    const x = room > 2 ? -300 + (k % 150) * 4 : -90 + (k % 40) * 5, z = room > 2 ? 270 - Math.floor(k / 150) * 4 : -245 - Math.floor(k / 40) * 5, hs = [];
    for (let a = -3; a <= 14; a += 2) for (let b = -3; b <= 9; b += 2) hs.push(w.isDeepWater(x + a, z + b) || (w.waterAt?.(x + a, z + b) ?? -1e9) > w.terrainHeight(x + a, z + b) - 0.3 || w.near(x + a, z + b).some((q) => q.tag !== 'ceiling' && q.max[1] > w.terrainHeight(x + a, z + b) + 0.4) || ctx.world.inSafeZone(HOME, x + a, z + b) ? NaN : w.terrainHeight(x + a, z + b));
    if (Math.max(...hs) - Math.min(...hs) < 1.3 && shores.every((q) => Math.hypot(q.x - x, q.z - z) > (room > 2 ? 18 : 35))) shores.push({ x, z });
  }
  if (shores.length < 2) throw new Error(`only ${shores.length} places to build`);
  return shores[i % shores.length];
}

/** what crumbled because more than 200 things lay on a map (dropAt in inventory.mjs): the row goes in the same breath as a new one comes. Scenes that count things add it */
let crumbled = [];
Error.stackTraceLimit = 25;   // who put a thing there is read from the stack
/** and what somebody else took from the ground or put there (`n` below zero): the pages and the traders are near too */
const others = [], dropped = [], asking = () => [...ctx.players.values()].find((s) => s.asking)?.character.id;
function watchCrumbling() {
  const W = ctx.db.worldObjects, { remove, create, update } = W, near = new Map(); let row = [];
  W.remove = (id) => { const r = near.get(id); near.delete(id); if (r) { if (/\bdropAt\b/.test(new Error().stack)) { if (!row.length) queueMicrotask(() => { row = []; }); row.push(r); } const by = asking(); if (by) others.push({ ...r, by, t: Date.now(), sign: 1 }); else if (r.data.until < Date.now()) crumbled.push({ ...r, t: Date.now() }); } return remove(id); };
  // a backpack somebody took a part of (takePack)
  W.update = (id, data) => {
    const r = near.get(id), by = asking();
    if (r && r.data.inside && by) {
      const left = new Map(); for (const [k, n] of r.data.inside) left.set(k, (left.get(k) || 0) + n); for (const [k, n] of data.inside || []) left.set(k, (left.get(k) || 0) - n);
      for (const [item, n] of left) if (n) others.push({ area: r.area, data: { item, n, x: data.x, z: data.z }, by, t: Date.now(), sign: 1 });
    }
    if (r) near.set(id, { ...r, data }); return update(id, data);
  };
  W.create = (o) => {
    const id = create(o); if (o.kind !== 'item') return id;
    if (row.length && row[0].area === o.area && [...near.values()].filter((q) => q.area === o.area).length > 150) { if (asking()) others.length = Math.max(0, others.length - row.length); crumbled.push(...row.map((q) => ({ ...q, t: Date.now() }))); if (crumbled.length > 2000) crumbled = crumbled.slice(-1000); }
    { const by = asking(); const fell = /\bat (die|killed)\b/.test(new Error().stack); if (by || fell) { const q = { area: o.area, data: o.data, by, t: Date.now(), sign: -1 }; others.push(q); if (fell) dropped.push(q); } }
    row = []; near.set(id, { area: o.area, data: o.data }); return id;
  };
  for (const area of ctx.world.areas.keys()) for (const o of W.forArea(area)) if (o.kind === 'item') near.set(o.id, o);
}
/** nothing in the chest: raiders of the scene before may still be carrying it off */
const bare = (ids) => { for (const id of ids) { const s = who(id); if (s) change(ctx, [s], () => { const inv = inventoryOf(ctx, s); inv.data.chest = []; delete inv.data.chestStack; inv.changed(); }); } };

/** places on a map with something worth fighting, never the same twice in a row */
let turn = 0;
function wild(area) {
  const free = ctx.creatures.get(area).slots.filter((s) => !s.inCave && !s.spread && s.alive[0]?.def.experience >= 20 && !ctx.world.inSafeZone(area, s.x, s.z));
  if (!free.length) free.push(...ctx.creatures.get(area).slots.filter((s) => !s.inCave && s.alive[0]));   // Settler's Isle only has peaceful ones
  return free[(turn += 37) % free.length] ?? ctx.world.spawnPoint(area);   // (everything there is dead just now)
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

/** L191: the quests from level 25 on, Grizzly's missions and the townspeople's hunts, with what comes before each. prey: [where it is counted, the creatures, how many] */
let QUESTS = null;
function quests() {
  if (QUESTS) return QUESTS;
  const { MISSIONS, PREY } = ctx.game['app/game/kitno.js'], { TOWN_HUNTS } = ctx.game['app/game/town-hunts.js'], later = MISSIONS.filter((m) => m.id);
  QUESTS = [...later.map((m, i) => ({ id: m.id, lvl: m.lvl, exp: m.exp, gold: m.gold, npc: 'Grizzly Adams', area: ['cyclops', 'demon'].includes(m.id) ? 'lootalulu' : 'newisland', did: later.slice(0, i).map((q) => q.id), take: ['mission', 'yes'], pay: ['mission', 'yes'], prey: m.kill.map(([k, n]) => [k, PREY[k].names, n]) })),
    ...Object.entries(TOWN_HUNTS).map(([id, H]) => ({ id, town: true, lvl: H.lvl, exp: H.exp, gold: H.gold, npc: H.who, area: H.area, did: [], take: [H.word, 'yes'], pay: [H.word], prey: H.hunt.map(([name, , n]) => [name, [name], n]) }))];
  return QUESTS;
}
/** how far somebody is with one of them */
function questOf(s, Q) {
  const { data } = inventoryOf(ctx, s);
  if (Q.town) { const h = data.townHunts?.[Q.id]; return h ? { on: h.s === 1, paid: h.s === 2, count: h.k } : {}; }
  const k = data.kitno ?? {}; return { on: k.active && k.on === Q.id, paid: !!k.did?.includes(Q.id), count: k.count };
}
const purse = (s) => { const inv = inventoryOf(ctx, s); return { exp: inv.L.exp, gold: inv.gold, m: inv.data.kitno?.m ?? 0 }; };
const beside = (s, area, p, i) => place(ctx, s, { area, ...ctx.world.standSpot(area, p.x + (i % 2 ? 1 : -1), p.z + (i > 1 ? 1 : -1), { y: p.y, allowRoof: true, keepY: true }) });

const DO = {
  stranger: ({ n }) => login(`stranger_${n}`),
  /** logins straight into the database: over the network they are limited to 10 new accounts an hour */
  async start({ count, crowd, together, dir: given, port = 0, healed: before = [], crumbled: fallen = [] }) {
    room = crowd || together ? Math.ceil(count / 4) : 2; for (const id of before) healed.add(id); crumbled = fallen;
    dir = given ?? fs.mkdtempSync(path.join(os.tmpdir(), 'll-evening-'));
    if (!given) process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
    const { config } = parseConfig(`[server]\nport = ${port}\nmax_players = ` + (crowd ? count : together ? count + 5 : 20));
    config.database.file = path.join(dir, 'world.db');
    const quiet = createLog({ quiet: true, dir: path.join(dir, 'logs') });
    server = await startServer({ config, log: { ...quiet, warn: (m, e) => { quiet.warn(m, e); note('warn', m, e); }, error: (m, e) => { quiet.error(m, e); note('ERROR', m, e); } }, pieces: timed(await loadPieces()), limits: { ...LIMITS, waitingPerIp: 1000, webConnectionsPerIp: 3000, apiPer10Seconds: 1e6 } });
    ctx = server.ctx; watchCrumbling();
    ctx.on('player:leave', (s) => { if (s.character) spared.set(s.character.id, !!ctx.game['app/game/zones.js'].noFightAt(s.area, s.pos)); });
    const logins = before.length ? [] : Array.from({ length: count }, (_, i) => login(`evening_${i + 1}`));
    // L177: what somebody drops when they die, awake or asleep, was their own, whoever killed them
    const theirs = (id) => { for (const q of dropped.splice(0)) q.by = id; };
    ctx.on('creature:death', (r) => { if (r.asleep) theirs(r.asleep.id); }); ctx.on('player:died', (s) => theirs(s.character.id));
    ctx.on('creature:death', (creature, killer) => { kills++; for (const M of hunts.values()) M.seen(creature, killer); });
    ctx.on('player:died', (s) => { deaths++; fell.set(s.character.id, Date.now()); frail.delete(s.character.id); });
    setInterval(() => {
      for (const s of ctx.players.values()) if (!s.dead && healed.has(s.character.id)) {
        s.character.hp = s.character.mana = 1e9; sendStats(ctx, s);
        const inv = inventoryOf(ctx, s);
        if (s.character.vocation === 'paladin' && inv.coins(ARROW) < 30) change(ctx, [s], () => { inv.give(ARROW, 70); inv.changed(); });
      }
      for (const s of ctx.players.values()) if (!s.dead && frail.has(s.character.id) && s.character.hp > 60) { s.character.hp = 60; sendStats(ctx, s); }
      if (watcher) { const w = [...ctx.players.values()].find((s) => s.character.name === watcher); if (w) { healed.add(w.character.id); } }
    }, 1000).unref();
    shore(0);   // two seconds of looking for places, before anybody plays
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
    ids.forEach((id, i) => { const s = who(id); if (s) { ready(s, CLASSES[i % 4]); healed.add(id); put(s, HOME, { x: at.x + 5, z: at.z + 4 }, HOME === 'island' ? 14 : 10); } });
    if (!owner) return 'the owner is away';
    change(ctx, [owner], () => { const inv = inventoryOf(ctx, owner); inv.data.chest = [2400, 2376, 2461, 2398]; inv.changed(); });
    ctx.game['app/game/raids.js'].RAID_CONFIG.on = true;   // off in the game for now (P6), but played here
    const no = ctx.raids.start(owner, type);
    if (!no) setTimeout(() => { const on = ctx.players.get(ids[0]) && ctx.raids.of(owner).pending; if (on) on.at = 0; }, 3000);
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
      if (HOME !== 'island' && !sails.length) { const q = ctx.world.get('homestead').meta.sails[0]; place(ctx, s, { area: 'homestead', x: q.x, y: q.y, z: q.z }); continue; }
      if (s.area === 'island' || !sails.length) {   // the captain sails from the Home Island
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
  // ---------- L160, everything together
  /** everything these players have, and what lies about there. `blank`: a rune counts as the part of a blank one it is; `cook`: raw food as what comes off the fire */
  ledger({ ids, at, blank, cook }) {
    const sum = {}, { RUNES, BLANK_RUNE } = ctx.game['app/data/runes.js'], runes = new Map(RUNES.filter((r) => r.kind !== 'blank').map((r) => [r.item, r.charges])), raw = new Map(ctx.game['app/game/inventory.js'].COOK.map((q) => [q.from, q]));
    const COIN = { 2148: 1, 2152: 100, 2160: 10000 };
    const add = (id, n) => { if (+id === ARROW) return; if (COIN[id]) { n *= COIN[id]; id = 'gold'; } else if (blank && runes.has(+id)) { n /= Math.max(1, runes.get(+id)); id = BLANK_RUNE; } else if (cook && raw.has(+id)) { const q = raw.get(+id); n *= q.n || 1; id = q.id; } sum[id] = (sum[id] || 0) + n; };
    const list = (l = [], st = {}) => { for (const id of new Set(l)) add(id, st[id] ?? l.filter((x) => x === id).length); };
    for (const id of ids) {
      const s = who(id), data = s ? inventoryOf(ctx, s).data : ctx.db.characters.byId(id).data.inv;
      if (blank || cook) list(data.chest, data.chestStack);   // (not in a player fight: raiders of the scene before may still carry things in and out of it)
      for (const L of Object.values(data.legends)) { list(L.bag, L.stack); for (const [slot, q] of Object.entries(L.equip)) if (q !== null) add(q, L.safeN?.[slot] ?? 1); if (L.gold) add('gold', L.gold); if (L.bank) add('gold', L.bank); }
    }
    for (const o of ctx.db.worldObjects.forArea(at.area)) if (o.kind === 'item' && Math.hypot(o.data.x - at.x, o.data.z - at.z) < 60) { add(o.data.item, o.data.n); for (const [id, n] of o.data.inside || []) add(id, n); }
    for (const o of [...crumbled, ...others.filter((q) => !ids.includes(q.by))]) if (o.t >= at.from && o.area === at.area && Math.hypot(o.data.x - at.x, o.data.z - at.z) < 60) { add(o.data.item, o.data.n * (o.sign ?? 1)); for (const [id, n] of o.data.inside || []) add(id, n * (o.sign ?? 1)); }
    return Object.fromEntries(Object.entries(sum).filter(([, n]) => Math.abs(n) > 1e-6).map(([k, n]) => [k, +n.toFixed(4)]).sort());
  },
  runes({ ids }) {
    const w = wild('lootalulu'), { RUNES, BLANK_RUNE, makesRune } = ctx.game['app/data/runes.js'], can = {};
    for (const cls of ['sorcerer', 'druid']) can[cls] = RUNES.filter((r) => makesRune(r, cls) && r.lvl <= LEVEL && r.maglv <= 40 && ['sd', 'lmm', 'hmm', 'gfb', 'firebomb', 'uh', 'ih', 'destroywall', 'avalanche', 'icicle'].includes(r.id)).map((r) => r.id);
    ids.forEach((id, i) => { const s = who(id); if (!s) return; ready(s, i % 2 ? 'druid' : 'sorcerer', [[BLANK_RUNE, 30]]); healed.add(id); put(s, 'lootalulu', w, 5); });
    const at = { area: 'lootalulu', x: w.x, z: w.z, from: Date.now() }; bare(ids);
    return { at, can, was: DO.ledger({ ids, at, blank: true }) };
  },
  /** Grizzly's fourth mission, 20 trolls and 10 orcs. Who should have what is counted here from where everybody stood */
  mission({ ids }) {
    const w = wild('rookgaard'), at = ctx.world.standSpot('rookgaard', w.x, w.z), { PREY } = ctx.game['app/game/kitno.js'], { PARTY_NEAR } = ctx.game['app/net/party.js'];
    ids.forEach((id, i) => { const s = who(id); if (!s) return; ready(s, CLASSES[i % 4]); healed.add(id); put(s, 'rookgaard', at, 5); change(ctx, [s], () => { const inv = inventoryOf(ctx, s); inv.data.kitno = { m: 3, active: true, count: {} }; inv.changed(); }); });
    for (let i = 0; i < 14; i++) { const p = ctx.world.standSpot('rookgaard', at.x + Math.cos(i) * 7, at.z + Math.sin(i) * 7); bring('rookgaard', i % 3 ? 'Troll' : 'Orc', p); }
    const M = { least: {}, most: {}, kills: 0 };
    hunts.set(ids[0], M);
    for (const id of ids) { M.least[id] = {}; M.most[id] = {}; }
    M.seen = (creature, killer) => {
      const k = killer?.character?.id, prey = ['troll', 'orc'].find((q) => PREY[q].names.includes(creature.def?.name));
      if (!ids.includes(k) || !prey || creature.friend) return;
      M.kills++;
      for (const id of ids) { const s = who(id), d = id === k ? 0 : s && s.area === killer.area && ctx.party.same(k, id) ? Math.hypot(s.pos.x - killer.pos.x, s.pos.z - killer.pos.z) : Infinity; if (d <= PARTY_NEAR + 0.5) M.most[id][prey] = (M.most[id][prey] || 0) + 1; if (d <= PARTY_NEAR - 0.5) M.least[id][prey] = (M.least[id][prey] || 0) + 1; }
    };
  },
  missionDone({ ids }) {
    const M = hunts.get(ids[0]), wrong = []; hunts.delete(ids[0]);
    if (!M) return { kills: 0, wrong };
    for (const id of ids) { const s = who(id); if (!s) continue; const has = kitnoOf(ctx, s).s.count; for (const [q, need] of [['troll', 20], ['orc', 10]]) if ((has[q] || 0) < Math.min(need, M.least[id][q] || 0) || (has[q] || 0) > (M.most[id][q] || 0)) wrong.push([id, q, has[q] || 0, M.least[id][q] || 0, M.most[id][q] || 0]); }
    return { kills: M.kills, wrong };
  },
  /** L191: one of the quests from level 25 to 60, for a whole party beside whoever gives it. Nobody has it yet, and everything that comes before it is done */
  quest({ ids, n }) {
    const Q = quests()[n % quests().length], { TOWN_HUNTS } = ctx.game['app/game/town-hunts.js'];
    const area = [...ctx.world.areas.keys()].find((a) => npcsIn(ctx, a)?.get(Q.npc)), p = npcsIn(ctx, area).get(Q.npc);
    ids.forEach((id, i) => {
      const s = who(id); if (!s) return;
      ready(s, CLASSES[i % 4], [[GOLD, 30]], Q.lvl); healed.add(id);
      change(ctx, [s], () => { const inv = inventoryOf(ctx, s); inv.data.kitno = { m: 5 + Q.did.length, did: Q.did, active: false, count: {} }; inv.data.townHunts = TOWN_HUNTS[Q.id]?.after ? { [TOWN_HUNTS[Q.id].after]: { s: 2, k: {} } } : {}; inv.changed(); });
      beside(s, area, p, i);
    });
    hunts.set(ids[0], { Q, area, p, seed: {}, least: {}, most: {}, kills: 0, seen() {} });
    return { npc: Q.npc, take: Q.take, pay: Q.pay, id: Q.id };
  },
  /** who has it now; they go where its creatures live, a few short of what is asked. Those are weak here, or a scene would be over before the hunt */
  questHunt({ ids }) {
    const M = hunts.get(ids[0]); if (!M) return null;
    const { Q } = M, C = ctx.creatures.get(Q.area), { PARTY_NEAR } = ctx.game['app/net/party.js'], names = Q.prey.map((q) => q[1][0]), lairs = C.slots.filter((s) => names.includes(s.kind)), at = lairs[(turn += 37) % lairs.length], has = [];
    for (const [i, id] of ids.entries()) {
      const s = who(id), taken = s && questOf(s, Q); if (!taken?.on) continue;
      has.push(id); healed.add(id); M.seed[id] = {}; M.least[id] = {}; M.most[id] = {};
      change(ctx, [s], () => { for (const [key, , need] of Q.prey) { const seed = M.seed[id][key] = Math.max(0, need - 2 - i); if (seed) taken.count[key] = seed; } inventoryOf(ctx, s).changed(); });
      place(ctx, s, { area: Q.area, ...ctx.world.standSpot(Q.area, at.x + (i % 2) * 1.5, at.z + (i >> 1) * 1.5, { y: at.y }) });
    }
    for (const q of Q.prey) for (let i = 0; i < 6; i++) bring(Q.area, q[1][i % q[1].length], ctx.world.standSpot(Q.area, at.x + Math.cos(i) * 5, at.z + Math.sin(i) * 5, { y: at.y }));
    for (const c of C.all) if (names.includes(c.kind) && Math.hypot(c.x - at.x, c.z - at.z) < 40) c.hp = Math.min(c.hp, 150);
    M.seen = (creature, killer) => {
      const k = killer?.character?.id, prey = Q.prey.find((q) => q[1].includes(creature.def?.name))?.[0];
      if (!ids.includes(k) || !prey || creature.friend || killer.area !== Q.area) return;
      M.kills++;
      for (const id of has) { const s = who(id), d = id === k ? 0 : s && s.area === killer.area && ctx.party.same(k, id) ? Math.hypot(s.pos.x - killer.pos.x, s.pos.z - killer.pos.z) : Infinity; if (d <= PARTY_NEAR + 0.5) M.most[id][prey] = (M.most[id][prey] || 0) + 1; if (d <= PARTY_NEAR - 0.5) M.least[id][prey] = (M.least[id][prey] || 0) + 1; }
    };
    return has;
  },
  /** the hunt is over: does everybody have what they should? What is still missing is given, and they are back beside whoever pays */
  questBack({ ids }) {
    const M = hunts.get(ids[0]); if (!M) return null;
    const { Q } = M, wrong = [], before = {}; let full = 0; M.seen = () => {};
    for (const [i, id] of ids.entries()) {
      const s = who(id), st = s && questOf(s, Q); if (!st?.on || !M.seed[id]) continue;
      for (const [key, , need] of Q.prey) { const n = st.count[key] || 0, a = Math.min(need, M.seed[id][key] + (M.least[id][key] || 0)), b = Math.min(need, M.seed[id][key] + (M.most[id][key] || 0)); if (n < a || n > b) wrong.push([Q.id, id, key, n, a, b]); }
      full += Q.prey.every(([key, , need]) => st.count[key] >= need);
      ready(s, s.character.vocation, [[GOLD, 30]], Q.lvl); healed.add(id);
      change(ctx, [s], () => { const now = questOf(s, Q); for (const [key, , need] of Q.prey) now.count[key] = need; inventoryOf(ctx, s).changed(); });
      beside(s, M.area, M.p, i); before[id] = purse(s);
    }
    M.before = before;
    return { wrong, kills: M.kills, full, there: Object.keys(before).map(Number) };
  },
  /** paid exactly once? `sure`: they have asked again on a good line, so everybody must have it */
  questPaid({ ids, sure }) {
    const M = hunts.get(ids[0]); if (!M?.before) return null;
    const wrong = []; let paid = 0;
    for (const [id, a] of Object.entries(M.before)) {
      const s = who(+id); if (!s) { if (sure) wrong.push([M.Q.id, +id, 'away']); continue; }
      const b = purse(s), got = [b.exp - a.exp, b.gold - a.gold, b.m - a.m], all = [M.Q.exp, M.Q.gold, M.Q.town ? 0 : 1], st = questOf(s, M.Q);
      if (st.paid && got.join() === all.join()) paid++; else if (sure || st.paid || got.some(Boolean)) wrong.push([M.Q.id, +id, got, all, st.paid, s.character.vocation, s.character.level]);
    }
    if (sure) hunts.delete(ids[0]);
    return { paid, wrong };
  },
  /** the two pages have the same quest, still to do, so what they count can be compared */
  pageQuest({ names, id }) {
    const M = [...hunts.entries()].find(([k]) => k === id)?.[1]; if (!M?.Q) return;
    for (const s of ctx.players.values()) if (names.includes(s.character.name)) change(ctx, [s], () => { const { data } = inventoryOf(ctx, s), { Q } = M; if (Q.town) (data.townHunts ||= {})[Q.id] = { s: 1, k: {} }; else data.kitno = { m: 5 + Q.did.length, did: Q.did, on: Q.id, active: true, count: {} }; inventoryOf(ctx, s).changed(); });
  },
  /** L177: in Svargrond's temple, each with every class behind them. `apart`: what belongs to each class alone */
  classes({ ids }) {
    const [, x, y, z] = ctx.game['app/game/zones.js'].TEMPLES.lootalulu.find((t) => t[0] === 'Svargrond');
    ids.forEach((id, i) => {
      const s = who(id); if (!s) return;
      for (let k = 1; k <= 4; k++) ready(s, CLASSES[(i + k) % 4], k === 4 ? [[2666, 5], [2400, 1], [2461, 2], [GOLD, 137]] : []);
      healed.add(id); place(ctx, s, { area: 'lootalulu', ...ctx.world.standSpot('lootalulu', x + i - 1.5, z, { y, allowRoof: true, keepY: true }) });
    });
    const at = { area: 'lootalulu', x, z, from: Date.now() }; bare(ids);
    return { at, was: DO.ledger({ ids, at, blank: true }), apart: DO.apart({ ids }) };
  },
  apart({ ids }) { return Object.fromEntries(ids.map((id) => { const s = who(id); return [id, s && Object.fromEntries(Object.entries(inventoryOf(ctx, s).data.legends).map(([k, L]) => { const { safe, safe2, pack, ...worn } = L.equip; return [k, [L.exp, L.mlvl ?? null, L.skills?.sword ?? null, worn]]; }))]; })); },
  /** L177: round Lootalulu's southern campfire, with raw food */
  cook({ ids }) {
    const { COOK, COOK_FIRES } = ctx.game['app/game/inventory.js'], [x, z] = COOK_FIRES.lootalulu[0], raw = COOK.map((q) => q.from);
    ids.forEach((id, i) => { const s = who(id); if (!s) return; ready(s, CLASSES[i % 4], raw.map((q) => [q, 12])); healed.add(id); put(s, 'lootalulu', { x: x + Math.cos(i * 1.6) * 1.3, z: z + Math.sin(i * 1.6) * 1.3 }, 0); });
    const at = { area: 'lootalulu', x, z, from: Date.now() }; bare(ids);
    return { at, raw, food: [...new Set(COOK.map((q) => q.id))], was: DO.ledger({ ids, at, cook: true }), hot: DO.hot({ ids }) };
  },
  hot({ ids }) { const { COOK } = ctx.game['app/game/inventory.js'], out = {}; for (const id of ids) for (const q of new Set(COOK.map((c) => c.id))) out[q] = (out[q] || 0) + (who(id) ? inventoryOf(ctx, who(id)).coins(q) : 0); return out; },
  /** in the streets of Carlin, where players may fight, each with things worth having */
  duel({ ids }) {
    DO.wash();
    const at = { area: 'lootalulu', x: CARLIN.x, z: CARLIN.z, from: Date.now() }; bare(ids);
    ids.forEach((id, i) => { const s = who(id); if (!s) return; ready(s, CLASSES[i % 4], [[2400, 1], [2472, 1], [GOLD, 137]]); healed.delete(id); s.character.hp = maxHp(s.character, ctx); s.character.mana = maxMana(s.character, ctx); sendStats(ctx, s); for (let k = 0; k < 20; k++) { put(s, 'lootalulu', CARLIN, 10); if (!ctx.game['app/game/zones.js'].noFightAt('lootalulu', s.pos)) break; } });
    return { at, was: DO.ledger({ ids, at }) };
  },
  /** every mark from a fight is forgotten: they run on play time */
  wash() { ctx.game['app/game/clock.js'].clock.play += 90000; },
  /** `spared`: left where nobody may fight, such as a temple. Whoever closes the game there needn't stay (L157) */
  stands({ id }) { const s = who(id); return s ? { stays: !!s.stays, dead: !!s.dead, hp: s.character.hp, fight: Date.now() - Math.min(s.fightAt ?? 0, s.battleAt ?? 0) < 55000, at: [s.area, s.pos.x, s.pos.z], fell: fell.get(id) } : { gone: true, spared: spared.get(id), fell: fell.get(id) }; },
  things({ ids }) { return Object.fromEntries(ids.map((id) => [id, who(id) && !who(id).stays ? inventoryOf(ctx, who(id)).L : null])); },
  /** everything a page should show its player now */
  view({ name }) {
    const s = [...ctx.players.values()].find((q) => q.character.name === name);
    if (!s) return null;
    const { L, data } = inventoryOf(ctx, s), P = s.pos, near = (q, r) => Math.hypot(q.x - P.x, q.z - P.z) < r;
    return { seq: s.seq, refused: s.motion?.refused, area: s.area, dead: !!s.dead, pos: [P.x, P.y, P.z], hp: Math.min(s.character.hp, maxHp(s.character, ctx)), L, chest: data.chest, kitno: data.kitno, hunts: data.townHunts,
      pieces: ctx.buildings.pieces(s.area).filter((q) => near(q, 80)).map((q) => [q.id, q.kind, !!q.open]), asleep: [...ctx.creatures.get(s.area).all].filter((c) => c.asleep).map((c) => c.nid), allPieces: ctx.buildings.pieces(s.area).map((q) => q.id),
      wild: [...ctx.creatures.get(s.area).all].filter((c) => !c.dead && c.hp > 0 && !c.asleep && near(c, 100)).map((c) => [c.nid, c.kind, c.x, c.y, c.z, 100 * c.hp / c.maxHp]),
      items: ctx.db.worldObjects.forArea(s.area).filter((o) => o.kind === 'item' && !o.data.unseen && near(o.data, 25)).map((o) => [o.id, o.data.item, o.data.n]),
      others: [...ctx.players.values()].filter((q) => q !== s && q.area === s.area).map((q) => [q.character.id, q.pos.x, q.pos.y, q.pos.z, !!q.dead]), party: ctx.party?.same ? [...ctx.players.values()].filter((q) => q !== s && ctx.party.same(q.character.id, s.character.id)).map((q) => q.character.id) : [] };
  },
  state(ids) {
    const all = [...ctx.world.areas.keys()], rows = all.flatMap((k) => ctx.db.worldObjects.forArea(k));
    return { pieces: all.flatMap((k) => ctx.buildings.pieces(k).map((q) => [q.id, JSON.stringify([k, q.kind, q.owner, q.x, q.y, q.z, Math.round(q.hp)])])), items: rows.filter((o) => o.kind === 'item').map((o) => [o.id, JSON.stringify([o.area, o.data.item, o.data.n, o.data.inside ?? null])]), plots: rows.filter((o) => o.kind !== 'item' && o.data.crop !== undefined).map((o) => [o.id, JSON.stringify([o.area, o.data.crop])]),
      players: Object.fromEntries(ids.map((id) => { const s = who(id), c = s ? s.character : ctx.db.characters.byId(id), P = s ? s.pos : c, inv = s ? inventoryOf(ctx, s).data : c.data.inv; return [id, JSON.parse(JSON.stringify({ area: s ? s.area : c.area, x: +P.x.toFixed(1), z: +P.z.toFixed(1), vocation: c.vocation, hp: Math.round(c.hp), legends: inv.legends, chest: inv.chest ?? null, chestStack: inv.chestStack ?? null, kitno: inv.kitno ?? null, pets: inv.legends[c.vocation]?.pets ?? null }))]; })) };
  },
  saved({ ids }) { return DO.state(ids); },
  async shut() { const was = { ...DO.state([...ctx.players.keys()]), healed: [...healed], crumbled }; await server.stop(); return was; },
  calm({ ids }) { for (const id of ids) { const s = who(id); if (s) s.battleAt = 0; } },
  body({ id }) { return [...ctx.creatures.get('rookgaard').all].find((r) => r.asleep?.id === id && !r.dead)?.nid ?? null; },
  party({ names }) { return names.map((n) => [...ctx.players.values()].find((s) => s.character.name === n)?.character.id); },
  watch({ name, id, cls = 'knight' }) {
    watcher = name;
    const w = [...ctx.players.values()].find((s) => s.character.name === name), s = who(id);
    if (!w || !s || w.dead) return false;
    if (inventoryOf(ctx, w).level < LEVEL) ready(w, cls);
    if (cls === 'sorcerer' && inventoryOf(ctx, w).coins(2260) < 3) change(ctx, [w], () => { inventoryOf(ctx, w).give(2260, 12); inventoryOf(ctx, w).changed(); });
    healed.add(w.character.id);
    if (w.area !== s.area || Math.hypot(w.pos.x - s.pos.x, w.pos.z - s.pos.z) > 25) put(w, s.area, s.pos, 6);
    return true;
  },
  /** the watcher alone, always at the same spot, to compare the page with itself */
  home({ name }) { const w = [...ctx.players.values()].find((s) => s.character.name === name); if (w) place(ctx, w, { area: HOME, ...ctx.world.spawnPoint(HOME) }); return !!w; },
  async measure({ seconds }) {
    ticks = []; cost = {}; kills = deaths = 0; loads = []; between = 0; asked = {};
    const loop = monitorEventLoopDelay({ resolution: 5 }); loop.enable();
    // the longest pause, and how much of it this program worked: little means that the computer was busy with something else (L177)
    let last = performance.now(), had = process.cpuUsage(), gap = { ms: 0, cpu: 0 };
    const watch = setInterval(() => { const n = performance.now(), c = process.cpuUsage(had); if (n - last > gap.ms) gap = { ms: Math.round(n - last), cpu: Math.round((c.user + c.system) / 1000) }; last = n; had = process.cpuUsage(); }, 5);
    const cpu = process.cpuUsage(), t = performance.now();
    await new Promise((r) => setTimeout(r, seconds * 1000));
    loop.disable(); clearInterval(watch);
    const took = performance.now() - t, used = process.cpuUsage(cpu), all = [...ticks].sort((a, b) => a - b), at = (p, L = all) => +(L[Math.min(L.length - 1, Math.floor(L.length * p))] ?? 0).toFixed(2), full = [...loads].sort((a, b) => a - b);
    return { n: all.length, mean: +(all.reduce((a, b) => a + b, 0) / (all.length || 1)).toFixed(2), p50: at(0.5), p99: at(0.99), max: at(1), slow: all.filter((v) => v > 50).length, stall: +(loop.max / 1e6).toFixed(0), gap, cpu: +((used.user + used.system) / 10 / took).toFixed(1), kills, deaths,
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
