// L113: a friend who loads the game doesn't make it jerky for those who already play: files wait for the game's own messages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { atHome, createPace, FIRST } from '../src/pace.mjs';
import { startTunnel } from '../tools/tunnel.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), soon = setImmediate, FRIEND = '203.0.113.1', HOME = '192.168.1.20';

/** An upload of so many megabits with a long queue in the router: whatever is written waits in it, and so do the pings of the players.
 *  With a clock of its own, so a busy computer changes nothing: pass() lets time go by */
function upload(t, mbit) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const speed = mbit * 125, u = { bytes: 0, free: 0, players: [] };   // bytes a millisecond
  const wait = () => Math.max(0, u.free - Date.now());
  u.pace = createPace(() => u.players, { now: () => Date.now() });
  u.res = () => ({ destroyed: false, ended: false, on() {}, off() {}, write(b) { u.bytes += b.length; u.free = Date.now() + wait() + b.length / speed; return true; }, end() { this.ended = true; } });
  let n = 0;
  u.player = (ip, { late = () => 0, answers = true } = {}) => {
    const s = { ip, ping() { const name = `f${++n}`, ms = 20 + late() + wait(); if (answers) setTimeout(() => u.pace.heard(s, ms, name), ms); return name; } };
    u.players.push(s); return s;
  };
  u.pass = async (ms) => {
    const from = u.bytes, waits = [];
    for (let i = 0; i < ms; i++) { t.mock.timers.tick(1); await new Promise((r) => soon(r)); waits.push(wait()); }
    return { mbit: (u.bytes - from) / ms / 125, usual: waits.sort((a, b) => a - b)[ms >> 1] };
  };
  return u;
}
const FILE = Buffer.alloc(40_000_000);

test('files go as fast as the upload takes them, and no queue grows in front of the game\'s messages', async (t) => {
  const u = upload(t, 20), s = u.player(FRIEND), res = u.res();
  u.pace.heard(s, 20);
  void u.pace.send(res, FILE);
  await u.pass(2000);
  const r = await u.pass(3000);
  assert.ok(r.usual < 80, `a message waits ${r.usual.toFixed()} ms`); assert.ok(r.mbit > 12, `${r.mbit.toFixed(1)} megabit of 20`);
  u.players.length = 0; await u.pass(300);   // the last player leaves: nobody to wait for
  assert.equal(res.ended, true); assert.equal(u.bytes, FILE.length); assert.equal(u.pace.rate, Infinity);
});

test('nothing waits when nobody plays, when they all play at home, or for who loads at home', async (t) => {
  for (const [ip, to] of [[null, FRIEND], [HOME, FRIEND], [FRIEND, HOME]]) {
    t.mock.timers.reset(); const u = upload(t, 20), res = u.res(); if (ip) u.player(ip);
    await u.pace.send(res, FILE, to); assert.equal(res.ended, true); assert.equal(u.bytes, FILE.length);
  }
  assert.deepEqual(['127.0.0.1', '::ffff:10.0.0.4', '172.20.0.1', 'fd12::1', FRIEND, '172.40.0.1', '2001:db8::1'].map(atHome), [true, true, true, true, false, false, false]);
});

test('somebody comes in half-way: the files under way wait too, and loading always goes on', async (t) => {
  let k = 0;
  const u = upload(t, 1000), res = u.res(), parts = async function* () { for (let i = 0; i < 400; i++) { yield Buffer.alloc(100_000); await sleep(5); } };
  void u.pace.send(res, parts()); await u.pass(100); assert.equal(u.pace.rate, Infinity);
  u.player(FRIEND, { late: () => 400 + (k++ * 7919) % 600 });   // a very bad line of their own
  await u.pass(1500);
  assert.ok(u.pace.rate < 3_000_000, String(u.pace.rate)); const r = await u.pass(1500); assert.ok(r.mbit > 3, `${r.mbit} megabit`);
  // someone with a good line tells that the upload has room; one whose line is broken tells nothing
  u.player('203.0.113.2'); u.player('203.0.113.3', { answers: false }); const before = u.pace.rate; await u.pass(1500);
  assert.ok(u.pace.rate > before, 'faster again');
  res.destroyed = true; await u.pass(300); assert.equal(u.pace.rate, Infinity, 'who went away is forgotten');
});

test('eight friends at once: the page first, then one after the other what they need to walk, and nothing stands still (L123)', async (t) => {
  const run = async (order) => {
    t.mock.timers.reset(); const u = upload(t, 10), s = u.player(FRIEND), at = {}, half = {}, L = []; u.pace.heard(s, 20);
    const load = (name, to, mb, first) => { const res = { ...u.res(), n: 0, write(b) { this.n += b.length; half[name] ??= Date.now(); u.bytes += b.length; u.free = Math.max(u.free, Date.now()) + b.length / 1250; return true; }, end() { at[name] = Date.now(); } }; L.push(u.pace.send(res, Buffer.alloc(mb * 1e6), to, order ? first : FIRST.see)); };
    const t0 = Date.now(); load('music', '203.0.113.9', 6, FIRST.last);
    for (let i = 0; i < 8; i++) { load(`hero${i}`, `203.0.113.1${i}`, 1, FIRST.walk); u.player(`203.0.113.1${i}`); await u.pass(20); }
    load('page', '203.0.113.20', 0.3, FIRST.page); await u.pass(2000);
    if (order) { assert.ok(at.page, 'the page is there within 2 seconds'); for (let i = 0; i < 8; i++) assert.ok(half[`hero${i}`], `friend ${i} has got something`); }
    await u.pass(13000); return Array.from({ length: 8 }, (_, i) => (at[`hero${i}`] - t0) / 1000);
  };
  const now = await run(true), before = await run(false), sum = (L) => L.reduce((a, b) => a + b);
  assert.ok(now.every((x) => x > 0), `${now}`); assert.ok(sum(now) < 0.7 * sum(before), `${now} was ${before}`); assert.ok(Math.max(...now) < Math.max(...before) + 0.5, `${now} was ${before}`);
  t.mock.timers.reset(); const u = upload(t, 10), s = u.player(FRIEND), ends = []; u.pace.heard(s, 20); for (const [k, first] of [['song', FIRST.last], ['deer', FIRST.see], ['map', FIRST.map]]) void u.pace.send({ ...u.res(), end() { ends.push(k); } }, Buffer.alloc(2e6), '203.0.113.30', first);
  await u.pass(8000); assert.deepEqual(ends, ['map', 'deer', 'song']);
  // a player who goes into a cave doesn't wait for eight newcomers' characters
  let cave = 0; for (let i = 0; i < 8; i++) void u.pace.send(u.res(), Buffer.alloc(5e6), `203.0.113.4${i}`, FIRST.walk);
  await u.pass(500); const from = Date.now(); void u.pace.send({ ...u.res(), end() { cave = Date.now() - from; } }, Buffer.alloc(1e6), FRIEND, FIRST.map); await u.pass(2500); assert.ok(cave > 0 && cave < 2000, `${cave} ms`);
  assert.deepEqual([...now].sort((a, b) => a - b), now, 'in the order they came');
});

test('on a real server every file arrives whole while a friend plays, and who stops half-way holds nobody up', { timeout: 60000 }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-pace-')), said = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.server.behind_proxy = true; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info() {}, warn: (m) => { if (!/^Slow tick/.test(m)) said.push(m); }, error: (m, e) => said.push(`${m} ${e?.stack ?? ''}`) } });
  let who = FRIEND;
  const tunnel = await startTunnel({ to: `http://127.0.0.1:${server.port}`, who: () => who });
  t.after(async () => { await tunnel.stop(); await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (at, body, token) => (await fetch(tunnel.url + at, { method: 'POST', body: JSON.stringify(body), headers: token ? { authorization: `Bearer ${token}` } : {} })).json();
  await post('/api/register', { account: 'anna', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'anna', password: 'a long password' }), { character } = await post('/api/characters', { name: 'Anna', look: {} }, token);
  const ws = new WebSocket(`${tunnel.url.replace('http', 'ws')}/ws`, { origin: tunnel.url }), got = [];
  ws.on('message', (d) => got.push(JSON.parse(d))); await new Promise((r) => ws.on('open', r));
  ws.send(JSON.stringify({ t: 'enter', token, characterId: character.id, protocol: 1, gameVersion: await server.ctx.pageVersion() }));
  for (let i = 0; i < 200 && !server.ctx.players.size; i++) await sleep(20);
  const [anna] = server.ctx.players.values(); assert.equal(anna.ip, FRIEND);

  who = '203.0.113.2';
  const game = path.dirname(GAME_PAGE), stone = fs.readFileSync(path.join(game, 'assets/tex/stone.jpg')), glb = 'assets/characters/leafling/leafling.glb', model = fs.readFileSync(path.join(game, glb));
  const get = async (at, headers) => { const r = await fetch(`${tunnel.url}/${at}`, { headers }); return [r.status, Buffer.from(await r.arrayBuffer())]; };
  const paces = [], look = setInterval(() => paces.push(server.ctx.pace.rate), 5);
  const gone = await new Promise((r) => http.get(`${tunnel.url}/${glb}`, { agent: false }, (a) => a.once('data', () => { a.destroy(); r(true); })));
  const all = await Promise.all([get('assets/tex/stone.jpg'), get('assets/tex/stone.jpg', { range: 'bytes=1000-200999' }), get(glb), get(glb, { 'accept-encoding': 'identity' })]);
  clearInterval(look);
  assert.ok(gone); assert.deepEqual(all.map((a) => a[0]), [200, 206, 200, 200]);
  for (const [i, whole] of [stone, stone.subarray(1000, 201000), model, model].entries()) assert.ok(all[i][1].equals(whole), String(i));
  assert.ok(paces.some((p) => p < Infinity), 'files waited for Anna');
  assert.ok(anna.line.last.length && !anna.pings?.some((p) => Number.isNaN(p)));
  await sleep(400); assert.equal(server.ctx.pace.rate, Infinity); assert.equal(ws.readyState, ws.OPEN); assert.deepEqual(said, []);
  ws.close();
});
