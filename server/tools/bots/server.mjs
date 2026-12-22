// The throwaway server of a load test, in its own process so the bots don't slow it down. Its database is a temporary folder.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseConfig } from '../../src/config.mjs';
import { createLog } from '../../src/log.mjs';
import { loadPieces, startServer } from '../../src/main.mjs';
import { percentile } from './index.mjs';

let ticks = [], server;

/** every piece's tick, timed: the first of them starts the clock and the last one stops it */
function timed(pieces) {
  let n = -1;
  for (const [name, piece] of pieces) {
    if (!piece.tick) continue;
    pieces.set(name, { ...piece, tick(ctx) {
      const t = performance.now();
      try { return piece.tick(ctx); } finally {
        const ms = performance.now() - t;
        if (ctx.tick.n === n) ticks[ticks.length - 1] += ms; else { ticks.push(ms); n = ctx.tick.n; }
      }
    } });
  }
  return pieces;
}

async function start(count) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-bots-'));
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  process.on('SIGTERM', () => process.exit(0));
  process.on('disconnect', () => process.exit(0));
  const { config } = parseConfig(`[server]\nport = 0\nmax_players = ${Math.max(count, 1)}`);
  config.database.file = path.join(dir, 'world.db');
  const quiet = createLog({ quiet: true }), log = { ...quiet, warn: (m, e) => console.error('server warning:', m, e ?? ''), error: (m, e) => console.error('server error:', m, e ?? '') };
  server = await startServer({ config, log, pieces: timed(await loadPieces()) });
  // Logins straight into the database: over the network they are limited to 10 new accounts an hour, and slow on purpose.
  const { accounts, sessions } = server.ctx.db, logins = [];
  for (let i = 0; i < count; i++) {
    const a = accounts.create({ name: `loadbot_${i + 1}`, passHash: '-', email: null }), token = crypto.randomBytes(32).toString('base64url');
    sessions.create({ token, accountId: a.id, expiresAt: Date.now() + 3600_000, ip: '' });
    logins.push(token);
  }
  return { url: `http://localhost:${server.port}`, logins };
}

async function measure(seconds) {
  ticks = [];
  const cpu = process.cpuUsage(), t = performance.now();
  await new Promise((r) => setTimeout(r, seconds * 1000));
  const took = performance.now() - t, used = process.cpuUsage(cpu), all = ticks.sort((a, b) => a - b);
  return {
    tick: { median: percentile(all, 0.5), p99: percentile(all, 0.99), max: all.at(-1) ?? 0 }, ticksPerSecond: all.length / took * 1000,
    cpu: (used.user + used.system) / 1000 / took, memory: process.memoryUsage().rss / 1048576,
  };
}

process.on('message', async (m) => {
  try { process.send(m.start ? await start(m.start) : await measure(m.measure)); } catch (e) { process.send({ error: e.stack }); }
});
