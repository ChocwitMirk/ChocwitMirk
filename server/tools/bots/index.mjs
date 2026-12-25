// Load test: test players ("bots") log in, walk, jump and chat, and a report says how the server coped.
//
//   npm run bots                            50 bots for 30 seconds against a throwaway server started just for this
//   npm run bots -- --count 200 --seconds 60
//   npm run bots -- --hunt --count 25       they hunt: level 45, every class, spread over the Mainland's hunting places
//   npm run bots -- --lag --count 10        over a bad connection: 200 to 600 ms there and back, lost bits and breaks (tools/lag.mjs)
//   npm run bots -- --arrive --hunt --count 50   everyone signs off and all come back in the same instant, as after a restart
//   npm run bots -- --town --count 50       everybody is in the middle of one town (also with --arrive)
//   npm run bots -- --village --count 10    there are houses where they arrive, as in a world that people have played in
//   npm run bots -- --url http://localhost:7171 --count 5
//
// With --url it plays on a server that's already running, with real accounts named loadbot_1, loadbot_2, ... that stay in its
// database. That server allows 10 new accounts an hour from one address, so 10 bots is the most. Only use it on your own server.
//
// Every bot moves with the game's own character code, so the server should never have to correct one.

import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { startLag } from '../lag.mjs';

const PER_PROCESS = 40;
const REMOTE_MAX = 10;
const SETTLE_MS = 4000;   // hunters all arrive in the same instant, which real players don't, so that isn't measured
const file = (name) => fileURLToPath(new URL(name, import.meta.url));

/** runs one of the two programs next to this file; ask(message) resolves with its next answer */
function child(name) {
  const p = fork(file(name), [], { execArgv: ['--disable-warning=ExperimentalWarning'] });
  let next = null;
  const died = new Promise((_, no) => p.once('exit', (code) => no(new Error(`${name} stopped too early (exit code ${code})`))));
  died.catch(() => {});
  p.on('message', (m) => next(m));
  return {
    ask: (m) => Promise.race([died, new Promise((yes) => { next = yes; p.send(m); })]).then((r) => { if (r.error) throw new Error(r.error); return r; }),
    kill: () => { p.removeAllListeners('exit'); p.kill(); },
  };
}

export const percentile = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0);

/** one test run; returns the numbers. all: hunters go on after `seconds` until every class has landed a blow, for so many seconds at most */
export async function loadTest({ count = 50, seconds = 30, url = null, hunt = false, lag = false, town = false, arrive = false, village = false, all = 0 } = {}) {
  if (url && (hunt || town || arrive || village)) throw new Error('--hunt, --town, --arrive and --village only work on its own server: it puts the bots and houses where they should be');
  if (url && count > REMOTE_MAX) throw new Error(`With --url at most ${REMOTE_MAX} bots`);
  const children = [], start = (name) => { const c = child(name); children.push(c); return c; };
  let bad = null;
  try {
    let server = null, logins = null;
    if (!url) {
      server = start('server.mjs');
      ({ url, logins } = await server.ask({ start: count, village }));
    }
    if (lag) { bad = await startLag({ to: url, ...(lag === true ? { every: [6, 12] } : lag) }); url = bad.url; }
    const groups = [];
    for (let i = 0; i < count; i += PER_PROCESS) groups.push({ p: start('players.mjs'), first: i + 1, n: Math.min(PER_PROCESS, count - i) });
    await Promise.all(groups.map((g) => g.p.ask({ enter: { url, first: g.first, n: g.n, logins: logins && logins.slice(g.first - 1, g.first - 1 + g.n), hunt } })));
    let arrived = null;
    if (hunt || town) { arrived = (await server.ask({ hunt, town })).put; await new Promise((r) => setTimeout(r, SETTLE_MS)); }
    if (arrive) await Promise.all(groups.map((g) => g.p.ask({ away: true })));
    const measured = server && server.ask({ measure: seconds });
    if (arrive) { await new Promise((r) => setTimeout(r, 500)); await Promise.all(groups.map((g) => g.p.ask({ again: true }))); }
    const got = await Promise.all(groups.map((g) => g.p.ask({ play: seconds, all })));
    const srv = measured ? await measured : null;
    if (srv && all) srv.kills = (await server.ask({ kills: true })).kills;
    await Promise.all(groups.map((g) => g.p.ask({ leave: true })));

    const sum = (k) => got.reduce((t, g) => t + g[k], 0), pings = got.flatMap((g) => g.pings).sort((a, b) => a - b);
    return {
      arrived, count, seconds, online: sum('online'), dropped: sum('dropped'), sent: sum('sent'), corrected: sum('corrected'),
      kbPerPlayer: sum('bytesIn') / 1024 / seconds / count, updatesPerSecond: sum('updates') / seconds / count,
      chatHeard: sum('chat'), refused: Object.entries(got.reduce((all, g) => { for (const [text, n] of Object.entries(g.refused)) all[text] = (all[text] || 0) + n; return all; }, {})), hits: sum('hits'), hitsBy: got.reduce((o, g) => { for (const [k, n] of Object.entries(g.hitsBy)) o[k] = (o[k] || 0) + n; return o; }, {}), blows: sum('blows'), casts: sum('casts'), kills: srv ? srv.kills : 0, ping: { median: percentile(pings, 0.5), p99: percentile(pings, 0.99) }, server: srv,
    };
  } finally { for (const c of children) c.kill(); await bad?.stop(); }
}

export function report(r) {
  const f = (v, d = 1) => v.toFixed(d), s = r.server;
  return [
    `${r.count} players for ${r.seconds} seconds`,
    `  stayed connected   ${r.online} of ${r.count}${r.dropped ? ` (${r.dropped} were dropped)` : ''}`,
    ...(r.arrived ? [`  all put at once    ${f(r.arrived.ms)} ms for the longest tick (${r.arrived.pieces.map(([name, ms]) => `${name} ${f(ms)} ms`).join(', ')}), ${f(r.arrived.stall)} ms for the longest wait`] : []),
    ...(s ? [
      `  tick time          ${f(s.tick.median, 2)} ms usually, ${f(s.tick.p99, 2)} ms at the 99th percentile, ${f(s.tick.max, 2)} ms at worst (must stay under 50)`,
      `  most of it         ${s.pieces.map(([name, ms]) => `${name} ${f(ms, 2)} ms`).join(', ')} (average)`,
      `  ticks              ${f(s.ticksPerSecond)} a second (should be 20)`,
      `  worst wait         ${f(s.stall)} ms in which the server could do nothing else (ticks, sign-ins and everything between them)`,
      `  processor          ${f(s.cpu * 100, 0)}% of one core, ${f(s.memory, 0)} MB of memory`,
    ] : []),
    `  answer time        ${f(r.ping.median)} ms usually, ${f(r.ping.p99)} ms at the 99th percentile`,
    `  updates            ${f(r.updatesPerSecond)} a second for each player (should be 15)`,
    `  download           ${f(r.kbPerPlayer)} KB a second for each player, ${f(r.kbPerPlayer * r.count * 8 / 1024)} Mbit a second in all`,
    `  corrected moves    ${r.corrected} of ${r.sent}`,
    ...(r.hits ? [`  fighting           ${r.hits} hits, ${r.casts} spells and ${r.kills} kills (${r.blows} blows and shots)`] : []),
    ...(r.refused.length ? [`  told               ${r.refused.map(([text, n]) => `"${text}" ${n}`).join(', ')}`] : []),
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: o } = parseArgs({ options: { count: { type: 'string', default: '50' }, seconds: { type: 'string', default: '30' }, url: { type: 'string' }, hunt: { type: 'boolean', default: false }, lag: { type: 'boolean', default: false }, town: { type: 'boolean', default: false }, arrive: { type: 'boolean', default: false }, village: { type: 'boolean', default: false } } });
  const count = Number(o.count), seconds = Number(o.seconds);
  if (!Number.isInteger(count) || count < 1 || count > 1000 || !(seconds >= 1)) { console.error('--count is 1 to 1000 and --seconds at least 1'); process.exit(1); }
  try { console.log(report(await loadTest({ count, seconds, url: o.url?.replace(/\/$/, ''), hunt: o.hunt, lag: o.lag, town: o.town, arrive: o.arrive, village: o.village }))); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
