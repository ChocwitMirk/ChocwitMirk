// A server that has run for months (L38): fills a throwaway world with players, buildings, farm plots, full chests and half a year of
// logs, then measures starting, saving, a backup, signing in, memory and disk.
//
//   npm run months                                   200 characters, 5,000 building pieces, 1,000 farm plots
//   npm run months -- --characters 1000 --pieces 20000 --plots 5000
//   npm run months -- --characters 1 --pieces 0 --plots 0 --chest 0 --days 0      a new world, to compare with
//   npm run months -- --keep D:\old-world            leaves the world there, to start a server on (its data folder)

import { fork } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import WebSocket from 'ws';
import { loadGameModules } from '../shared/game-modules.mjs';
import { hashPassword } from '../src/accounts.mjs';
import { openInventory } from '../src/characters.mjs';
import { parseConfig } from '../src/config.mjs';
import { openDb } from '../src/db/index.mjs';
import { createLog } from '../src/log.mjs';
import { loadPieces, startServer } from '../src/main.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { createWorld } from '../src/world/index.mjs';

const DAY = 86400000, PASSWORD = 'long-ago-1', ONLINE = 50, LOGINS_A_DAY = 300;
const HOMES = { island: { x: 0, z: -330 }, homestead: null, rookgaard: { x: -120, z: -160 }, newisland: null };   // where people build; null: round the spawn
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- filling

/** flat dry spots at least `apart` metres from each other, nearest first */
export function* spots(world, key, home, size, apart) {
  const w = world.get(key).world, c = home ?? world.get(key).spawn;
  for (let ring = 1; ring < 60; ring++) for (let i = 0; i < ring * 6; i++) {
    const a = i / (ring * 6) * Math.PI * 2, x = Math.round(c.x + Math.cos(a) * ring * apart), z = Math.round(c.z + Math.sin(a) * ring * apart), hs = [];
    for (const dx of [-size, 0, size]) for (const dz of [-size, 0, size]) { const h = w.terrainHeight(x + dx, z + dz), sea = w.waterAt?.(x + dx, z + dz) ?? null; hs.push(sea != null && sea > h - 0.05 ? NaN : h); }
    if (Math.max(...hs) - Math.min(...hs) < 2.5 && !world.inSafeZone(key, x, z)) yield { x, z, y: Math.max(...hs) + 0.3 };   // NaN: water, never true
  }
}

/** a house of 4 x 4 floors: walls round it with a door, a ceiling, a bed. 16 + 16 + 1 + 16 + 1 pieces */
export function* house({ x, y, z }, rep) {
  const N = 4, at = (i) => (i - (N - 1) / 2) * 3, piece = (kind, dx, h, dz, a = 0) => ({ kind, tier: 'wood', x: x + dx, y: +(y + h).toFixed(3), z: z + dz, a, rep });
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) yield piece('foundation', at(i), 0, at(j));
  for (let i = 0; i < N; i++) for (const [dx, dz, a] of [[at(i), -6, Math.PI], [at(i), 6, 0], [-6, at(i), Math.PI * 1.5], [6, at(i), Math.PI / 2]]) {
    const door = i === 1 && a === 0;
    yield piece(door ? 'doorframe' : 'wall', dx, 0, dz, a);
    if (door) yield piece('door', dx, 0, dz, a);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) yield piece('ceiling', at(i), 3, at(j));
  yield { ...piece('bed', at(0), 0, at(0)), home: rep };
}

async function fill(dir, { characters, pieces, plots, chest, days }) {
  const game = loadGameModules().modules, world = await createWorld({ game, startArea: 'island', keys: Object.keys(HOMES) }), ctx = { game };
  const { CATALOG, expForLevel } = game['app/game/inventory.js'], { CropWorld, CROPS } = game['app/game/crops-core.js'], vocations = ['knight', 'paladin', 'sorcerer', 'druid'];
  const things = CATALOG.filter((it) => it.slot || it.stack), passHash = await hashPassword(PASSWORD), file = path.join(dir, 'world.db');
  const db = openDb(file), who = [], now = Date.now();
  db.transaction(() => {
    for (let i = 0; i < characters; i++) {
      const account = db.accounts.create({ name: `player_${i + 1}`, passHash }), inv = openInventory(ctx, {}, vocations[i % 4]), letters = [...String(i)].map((d) => 'abcdefghij'[d]).join('');
      for (const v of vocations) {
        inv.setLegend(v); inv.L.exp = expForLevel(40);
        inv.L.equip.pack = things.find((it) => it.slot === 'pack')?.id;
        for (let k = 0; k < 30; k++) inv.give(things[(i * 7 + k * 13) % things.length].id, 1);
      }
      inv.setLegend(vocations[i % 4]);
      for (let k = 0; k < chest; k++) inv.data.chest.push(things[(i * 11 + k) % things.length].id);
      const area = Object.keys(HOMES)[i % 4], at = world.spawnPoint(area), data = { inv: structuredClone(inv.data) };
      who.push(db.characters.create({ accountId: account.id, name: `Old ${letters}`, vocation: vocations[i % 4], level: 40, xp: inv.L.exp, area, ...at, hp: 300, mana: 100, look: {}, data }).id);
    }
    const homes = Object.keys(HOMES), left = Object.fromEntries(homes.map((k) => [k, spots(world, k, HOMES[k], 6, 30)]));
    const next = (n) => { for (let i = 0; i < homes.length; i++) { const area = homes[(n + i) % homes.length], at = left[area].next().value; if (at) return { area, at }; } throw new Error('no more room to build'); };
    for (let n = 0, h = 0; n < pieces; h++) {
      const { area, at } = next(h);
      for (const data of house(at, now)) { if (n++ >= pieces) break; db.worldObjects.create({ area, kind: 'build', ownerId: who[h % who.length], data }); }
    }
    const crops = new CropWorld(null), kinds = Object.keys(CROPS).map(Number);
    for (let n = 0, f = 0; n < plots; f++) {   // fields of 10 x 5
      const { area, at } = next(f), owner = who[f % who.length];
      for (let i = 0; i < 50 && n < plots; i++, n++) {
        const { plot } = crops.act({ type: 'till', area, by: owner, x: at.x - 5 + i % 10, z: at.z - 2 + Math.floor(i / 10) }, now);
        crops.act({ type: 'plant', area, by: owner, id: plot.id, item: kinds[n % kinds.length] }, now);
        const { owner: _, ...data } = plot;
        db.worldObjects.create({ area, kind: 'plot', ownerId: owner, data });
      }
    }
  });
  await db.close();
  // half a year of people coming and going, and a log file a day
  const sql = new DatabaseSync(file), add = sql.prepare('INSERT INTO audit_log (at, account_id, character_id, kind, detail) VALUES (?, ?, NULL, ?, ?)');
  sql.exec('BEGIN');
  for (let d = days; d > 0; d--) for (let i = 0; i < LOGINS_A_DAY; i++) add.run(now - d * DAY + i * 1000, 1 + i % characters, 'login', JSON.stringify({ ip: '192.168.1.20' }));
  sql.exec('COMMIT'); sql.close();
  fs.mkdirSync(path.join(dir, 'logs'), { recursive: true });
  for (let d = days; d > 0; d--) { const day = new Date(now - d * DAY); fs.writeFileSync(path.join(dir, 'logs', `server-${day.toISOString().slice(0, 10)}.log`), 'x'.repeat(100000)); }
}

// ---------- measuring

const size = (p) => { const s = fs.statSync(p); return s.isDirectory() ? fs.readdirSync(p).reduce((n, f) => n + size(path.join(p, f)), 0) : s.size; };
const MB = (n) => `${(n / 1048576).toFixed(1)} MB`, ms = (n) => (n < 10 ? `${n.toFixed(1)} ms` : `${Math.round(n)} ms`);
async function timed(fn) {   // how long it took, and the longest the server stood still meanwhile
  const loop = monitorEventLoopDelay({ resolution: 1 }); loop.enable();
  await wait(20); loop.reset();
  const t = performance.now(); await fn(); const took = performance.now() - t;
  await wait(20); loop.disable();
  return { took, stall: loop.max / 1e6 };
}

/** the player's side of signing in: account and password, the list, and into the world */
async function signIn(url, name) {
  const t0 = performance.now(), ask = (p, o) => fetch(url + p, o).then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.message); return j; });
  const { token, characters } = await ask('/api/login', { method: 'POST', body: JSON.stringify({ account: name, password: PASSWORD }), headers: { 'Content-Type': 'application/json' } });
  const t1 = performance.now(), { protocol } = await ask('/api/info'), ws = new WebSocket(url.replace('http', 'ws') + '/ws');
  await new Promise((yes, no) => { ws.once('open', yes); ws.once('error', no); });
  const t2 = performance.now();
  ws.send(JSON.stringify({ t: 'enter', token, characterId: characters[0].id, protocol, gameVersion: 'months' }));
  await new Promise((yes, no) => { ws.on('message', (m) => { const { t, message } = JSON.parse(m); if (t === 'welcome') yes(); if (t === 'refused' || t === 'kick') no(new Error(message)); }); ws.once('close', (code, why) => no(new Error(`the server hung up: ${code} ${why}`))); });
  return { ws, login: t1 - t0, enter: performance.now() - t2 };
}

async function measure(dir, { characters }) {
  const out = [], say = (what, value) => out.push([what, value]), { config } = parseConfig(`[server]\nport = 0\nmax_players = ${ONLINE}`);
  config.database.file = path.join(dir, 'world.db');
  // the pieces that take longest to start
  const pieces = await loadPieces(), took = [], cost = {};
  let turn = -1, tick = 0, ticks = [];
  for (const [name, p] of pieces) pieces.set(name, {
    ...p, ...(p.start && { async start(ctx) { const t = performance.now(); await p.start(ctx); took.push([name, performance.now() - t]); } }),
    ...(p.tick && { tick(ctx) { const t = performance.now(); try { return p.tick(ctx); } finally { const d = performance.now() - t; cost[name] = (cost[name] || 0) + d; if (ctx.tick.n !== turn) { ticks.push(tick); tick = 0; turn = ctx.tick.n; } tick += d; } } }),
  });
  const quiet = createLog({ quiet: true, dir: path.join(dir, 'logs') }), log = { ...quiet, error: (m, e) => { console.error(m, e ?? ''); } };
  const t = performance.now(), server = await startServer({ config, log, pieces }), { ctx } = server, url = `http://localhost:${server.port}`;
  say('Starting', ms(performance.now() - t));
  say('  of it', took.sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, d]) => `${n} ${ms(d)}`).join(', '));
  await wait(3000); await ctx.db.backup();   // the one of the start is done
  say('Memory, nobody on', MB(process.memoryUsage().rss));
  const standing = [...ctx.world.areas.keys()].reduce((n, k) => n + ctx.buildings.pieces(k).length, 0), growing = [...ctx.world.areas.keys()].reduce((n, k) => n + ctx.crops.list(k).length, 0);
  say('Building pieces and plots', `${standing} and ${growing}`);

  const first = await signIn(url, 'player_1');
  say('Signing in: name and password', ms(first.login)); say('Signing in: into the world', ms(first.enter));
  // the rest come in straight through the server, as only a few may sign in from one address
  const enter = pieces.get('players').messages.enter;
  for (let i = 2; i <= Math.min(ONLINE, characters); i++) {
    const token = crypto.randomBytes(32).toString('base64url'); ctx.db.sessions.create({ token, accountId: i, expiresAt: Date.now() + DAY, ip: '' });
    const s = { id: 1000 + i, ip: '', account: null, character: null, area: null, pos: null, send() {}, close() { ctx.emit('session:close', s); } };
    await enter(s, { t: 'enter', token, characterId: ctx.db.characters.listForAccount(i)[0].id, protocol: ctx.protocolVersion }, ctx);
  }
  say('Players on', ctx.players.size);
  await wait(1000);
  ticks = []; for (const k of Object.keys(cost)) delete cost[k];
  await wait(5000);
  ticks.sort((a, b) => a - b);
  say('A tick (of 50 ms): usual, slowest', `${ms(ticks[ticks.length >> 1])}, ${ms(ticks.at(-1))}`);
  say('  of it', Object.entries(cost).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, d]) => `${n} ${(d / ticks.length).toFixed(2)} ms`).join(', '));

  const save = await timed(() => ctx.emit('save'));
  say('Saving everyone', ms(save.took));
  const s = [...ctx.players.values()][0], one = [];
  for (let i = 0; i < 50; i++) { const t = performance.now(); change(ctx, [s], () => inventoryOf(ctx, s).changed()); one.push(performance.now() - t); }
  say('One change in a backpack', ms(one.sort((a, b) => a - b)[25]));
  say('One character', `${(JSON.stringify(s.character.data).length / 1024).toFixed(1)} kB`);
  const copy = await timed(() => ctx.db.backup());
  say('A backup', `${ms(copy.took)}, the server stands still for at most ${ms(copy.stall)}`);
  say('Memory, players on', MB(process.memoryUsage().rss));
  first.ws.close();
  const bye = performance.now(); await server.stop(); say('Stopping', ms(performance.now() - bye));
  const db = size(config.database.file), logs = path.join(dir, 'logs'), { n, old } = (() => { const q = new DatabaseSync(config.database.file); try { return q.prepare('SELECT COUNT(*) AS n, (? - MIN(at)) / 86400000 AS old FROM audit_log').get(Date.now()); } finally { q.close(); } })();
  say('The database', MB(db)); say('All backups, once there are 48 + 14', MB(db * 62));
  say('The log of logins', `${n} lines, the oldest ${Math.floor(old ?? 0)} days old`); say('Log files', `${fs.readdirSync(logs).length}, ${MB(size(logs))}`);
  return out;
}

// ---------- the program: each half in a process of its own, so filling doesn't count as the server's memory

export async function months(opts, { keep = null } = {}) {
  const dir = keep ? path.resolve(keep) : fs.mkdtempSync(path.join(os.tmpdir(), 'll-months-'));
  if (keep && fs.existsSync(path.join(dir, 'world.db'))) throw new Error(`There is a world in ${dir} already. Pick an empty folder.`);
  fs.mkdirSync(dir, { recursive: true });
  const half = (job) => new Promise((yes, no) => {
    const p = fork(fileURLToPath(import.meta.url), ['--child'], { execArgv: ['--disable-warning=ExperimentalWarning'] });
    p.once('message', (m) => { if (m.error) no(new Error(m.error)); else yes(m.done); p.disconnect(); });
    p.once('exit', (code) => no(new Error(`it stopped too early (exit code ${code})`)));
    p.send({ job, dir, opts });
  });
  try { await half('fill'); return await half('measure'); } finally { if (!keep) fs.rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[2] === '--child') {
  process.once('message', async ({ job, dir, opts }) => {
    try { process.send({ done: (await (job === 'fill' ? fill : measure)(dir, opts)) ?? null }, () => process.exit(0)); } catch (e) { process.send({ error: e.stack }, () => process.exit(1)); }
  });
} else if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const number = (d) => ({ type: 'string', default: String(d) });
  const { values: { keep, ...v } } = parseArgs({ options: { characters: number(200), pieces: number(5000), plots: number(1000), chest: number(300), days: number(180), keep: { type: 'string' } } });
  for (const [what, value] of await months(Object.fromEntries(Object.entries(v).map(([k, n]) => [k, Number(n)])), { keep })) console.log(`${what.padEnd(38)} ${value}`);
}
