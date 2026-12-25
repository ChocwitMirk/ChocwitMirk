// The throwaway server of a load test, in its own process so the bots don't slow it down. Its database is a temporary folder.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { parseConfig } from '../../src/config.mjs';
import { createLog } from '../../src/log.mjs';
import { loadPieces, startServer } from '../../src/main.mjs';
import { change, classChanged, becomeClass, inventoryOf, sendStats } from '../../src/inventory.mjs';
import { place } from '../../src/players.mjs';
import { LIMITS } from '../../src/ws.mjs';
import { openDb } from '../../src/db/index.mjs';
import { createWorld } from '../../src/world/index.mjs';
import { loadGameModules } from '../../shared/game-modules.mjs';
import { house, spots } from '../months.mjs';
import { percentile } from './index.mjs';

let ticks = [], cost = {}, kills = 0, server, worst = { ms: 0 }, now = {};

/** every piece's tick, timed: the first of them starts the clock and the last one stops it */
function timed(pieces) {
  let n = -1;
  for (const [name, piece] of pieces) {
    if (!piece.tick) continue;
    pieces.set(name, { ...piece, tick(ctx) {
      const t = performance.now();
      try { return piece.tick(ctx); } finally {
        const ms = performance.now() - t;
        cost[name] = (cost[name] || 0) + ms;
        if (ctx.tick.n !== n) now = {};
        now[name] = ms;
        if (ctx.tick.n === n) ticks[ticks.length - 1] += ms; else { ticks.push(ms); n = ctx.tick.n; }
        if (ticks.at(-1) > worst.ms) worst = { ms: ticks.at(-1), pieces: now };
      }
    } });
  }
  return pieces;
}

/** houses where new players arrive on the Home Island, for the bots to walk into and round */
const HOUSES = 8, SHORE = { x: -27, z: -325 };
async function village(file) {
  const world = await createWorld({ game: loadGameModules().modules, startArea: 'island', keys: ['island'] }), db = openDb(file), at = spots(world, 'island', SHORE, 6, 16);
  const owner = db.characters.create({ accountId: db.accounts.create({ name: 'builder', passHash: '-' }).id, name: 'Old builder', vocation: 'knight', level: 8, xp: 0, area: 'island', ...world.spawnPoint('island'), hp: 100, mana: 0, look: {}, data: {} }).id;
  db.transaction(() => { for (let i = 0; i < HOUSES; i++) for (const data of house(at.next().value, Date.now())) db.worldObjects.create({ area: 'island', kind: 'build', ownerId: owner, data }); });
  await db.close();
}

async function start(count, houses) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-bots-'));
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  process.on('SIGTERM', () => process.exit(0));
  process.on('disconnect', () => process.exit(0));
  const { config } = parseConfig(`[server]\nport = 0\nmax_players = ${Math.max(count, 1)}`);
  config.database.file = path.join(dir, 'world.db');
  if (houses) await village(config.database.file);
  const quiet = createLog({ quiet: true }), log = { ...quiet, warn: (m, e) => console.error('server warning:', m, e ?? ''), error: (m, e) => console.error('server error:', m, e ?? '') };
  server = await startServer({ config, log, pieces: timed(await loadPieces()), limits: { ...LIMITS, waitingPerIp: 1000, webConnectionsPerIp: 3000, apiPer10Seconds: 1e6 } });   // all from one address
  // Logins straight into the database: over the network they are limited to 10 new accounts an hour, and slow on purpose.
  const { accounts, sessions } = server.ctx.db, logins = [];
  for (let i = 0; i < count; i++) {
    const a = accounts.create({ name: `loadbot_${i + 1}`, passHash: '-', email: null }), token = crypto.randomBytes(32).toString('base64url');
    sessions.create({ token, accountId: a.id, expiresAt: Date.now() + 3600_000, ip: '' });
    logins.push(token);
  }
  return { url: `http://localhost:${server.port}`, logins };
}

// ---------- hunting

const LEVEL = 45, SKILL = 70, AREA = 'rookgaard', APART = 60, ARROW = 2544, IDLE_MS = 6000;
const GEAR = {   // decent things for their level, so they hold out
  knight: ['two handed sword', 'plate armor', 'plate legs', 'steel helmet', 'leather boots'],
  paladin: ['bow', 'plate armor', 'plate legs', 'steel helmet', 'leather boots'],
  sorcerer: ['wand of starstorm', 'plate armor', 'leather boots'],
  druid: ['hailstorm rod', 'plate armor', 'leather boots'],
};

/** hunting places on the Mainland with something to fight */
const withPrey = (ctx) => ctx.creatures.get(AREA).slots.filter((s) => !s.inCave && !s.spread && s.alive[0]?.def.experience >= 20 && !ctx.world.inSafeZone(AREA, s.x, s.z));
/** and each as far from the others as it gets */
function places(ctx, count) {
  const out = [], free = withPrey(ctx).map((s) => ({ s, far: Infinity }));
  let next = free[0];
  while (next && out.length < count) {
    out.push(next.s);
    for (const f of free) f.far = Math.min(f.far, Math.hypot(f.s.x - next.s.x, f.s.z - next.s.z));
    next = free.reduce((a, b) => (b.far > a.far ? b : a));
    if (next.far < APART) for (const f of free) f.far = Infinity;   // more hunters than places: they share
  }
  return out;
}

/** the bots get a class, a level and gear, and each its own hunting place. They're healed every second, so they keep on hunting.
 *  Who has killed nothing for a while is put next to another creature: some places have only one, in a hollow a bot doesn't find its way out of (L116). */
function hunt() {
  const { ctx } = server, { expForLevel, findItem } = ctx.game['app/game/inventory.js'], all = [...ctx.players.values()], spots = places(ctx, all.length);
  all.forEach((s, i) => {
    const cls = Object.keys(GEAR)[i % 4], at = spots[i], inv = inventoryOf(ctx, s);
    change(ctx, [s], () => {
      becomeClass(ctx, s, cls);
      inv.addExp(expForLevel(LEVEL) - inv.L.exp);
      inv.L.mlvl = cls === 'knight' ? 5 : cls === 'paladin' ? 12 : 40;
      for (const k of ['sword', 'distance', 'shielding']) inv.L.skills[k] = SKILL;
      inv.L.equip = {};
      for (const name of GEAR[cls]) { const it = findItem(name); if (!it) throw new Error(`no ${name}`); inv.L.equip[it.slot] = it.id; }
      inv.L.bag = []; inv.L.stack = {};
      if (cls === 'paladin') inv.give(ARROW, 100);
      inv.changed();
    });
    classChanged(ctx, s);
    s.spot = { area: AREA, ...ctx.world.standSpot(AREA, at.x, at.z) };
    place(ctx, s, s.spot);
  });
  const last = new Map(all.map((s) => [s, Date.now()]));
  ctx.on('creature:death', (r, killer) => { kills++; if (last.has(killer)) last.set(killer, Date.now()); });
  ctx.on('player:died', (s) => { setTimeout(() => { if (ctx.players.get(s.character.id) === s) place(ctx, s, s.spot); }, 500); });
  setInterval(() => {
    for (const [s, t] of last) if (Date.now() - t > IDLE_MS && !s.dead && ctx.players.get(s.character.id) === s) {
      const free = withPrey(ctx), at = free[Math.floor(Math.random() * free.length)]; last.set(s, Date.now());
      if (at) { s.spot = { area: AREA, ...ctx.world.standSpot(AREA, at.alive[0].x, at.alive[0].z) }; place(ctx, s, s.spot); }
    }
    for (const s of ctx.players.values()) {
      const c = s.character, inv = inventoryOf(ctx, s);
      if (s.dead || !s.spot) continue;
      if (inv.L.bag.length > 12 || (c.vocation === 'paladin' && inv.coins(ARROW) < 30)) change(ctx, [s], () => { inv.L.bag = []; inv.L.stack = {}; if (c.vocation === 'paladin') inv.give(ARROW, 100); inv.changed(); });
      c.hp = 1e9; c.mana = 1e9; sendStats(ctx, s);   // cut down to their most
    }
  }, 1000);
}

/** everybody in the middle of one town */
const TOWN = { x: 0, z: 0 };   // the Mainland town
function gather() {
  const { ctx } = server;
  [...ctx.players.values()].forEach((s, i) => place(ctx, s, { area: AREA, ...ctx.world.standSpot(AREA, TOWN.x + (i % 8) * 2 - 8, TOWN.z + Math.floor(i / 8) * 2 - 6) }));
}

/** everyone is put somewhere in the same instant: the worst tick of the next 3 seconds, and the pieces that took longest in it */
async function put(m) {
  worst = { ms: 0 };
  const loop = monitorEventLoopDelay({ resolution: 1 }); loop.enable();
  if (m.town) gather(); else hunt();
  await new Promise((r) => setTimeout(r, 3000));
  loop.disable();
  return { put: { ms: worst.ms, stall: loop.max / 1e6, pieces: Object.entries(worst.pieces || {}).sort((a, b) => b[1] - a[1]).slice(0, 3) } };
}

async function measure(seconds) {
  ticks = []; cost = {}; kills = 0;
  const loop = monitorEventLoopDelay({ resolution: 1 }); loop.enable();
  const cpu = process.cpuUsage(), t = performance.now();
  await new Promise((r) => setTimeout(r, seconds * 1000));
  loop.disable();
  const took = performance.now() - t, used = process.cpuUsage(cpu), all = ticks.sort((a, b) => a - b);
  return {
    tick: { median: percentile(all, 0.5), p99: percentile(all, 0.99), max: all.at(-1) ?? 0 }, stall: loop.max / 1e6, kills, pieces: Object.entries(cost).map(([name, ms]) => [name, ms / all.length]).sort((a, b) => b[1] - a[1]).slice(0, 4), ticksPerSecond: all.length / took * 1000,
    cpu: (used.user + used.system) / 1000 / took, memory: process.memoryUsage().rss / 1048576,
  };
}

process.on('message', async (m) => {
  try { process.send(m.start ? await start(m.start, m.village) : m.hunt || m.town ? await put(m) : m.kills ? { kills } : await measure(m.measure)); } catch (e) { process.send({ error: e.stack }); }
});
