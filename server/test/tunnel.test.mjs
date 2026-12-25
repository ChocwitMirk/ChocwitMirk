// L106: friends from other homes all come in through one tunnel (tools/tunnel.mjs does what Cloudflare Tunnel and Caddy do).
// Each is counted by their own address, nobody locks the others out, and the page isn't sent again when nothing changed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { clientIp } from '../src/http.mjs';
import { startServer } from '../src/main.mjs';
import { startTunnel } from '../tools/tunnel.mjs';

const PASSWORD = 'a long password', HOMES = { anna: '203.0.113.1', ben: '203.0.113.2', cleo: '2001:db8:1:2::3' };

/** a server with a tunnel in front. t.from(who) says whose browser asks next */
async function open(t, { proxied = true, host = null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-tunnel-')), said = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.server.behind_proxy = proxied; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info() {}, warn: (m) => said.push(m), error: (m, e) => said.push(`${m} ${e?.stack ?? ''}`) } });
  let who = 'anna';
  const tunnel = await startTunnel({ to: `http://127.0.0.1:${server.port}`, host, who: () => HOMES[who] ?? who });
  t.after(async () => { await tunnel.stop(); await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const w = { server, ctx: server.ctx, tunnel, said, from(name) { who = name; return w; } };
  w.get = (at, headers) => fetch(tunnel.url + at, { headers });
  w.post = async (at, body, headers) => { const r = await fetch(tunnel.url + at, { method: 'POST', headers, body: JSON.stringify(body) }); return { status: r.status, ...await r.json() }; };
  w.login = (account, password = PASSWORD, headers) => w.post('/api/login', { account, password }, headers);
  w.line = async () => {
    const ws = new WebSocket(`${tunnel.url.replace('http', 'ws')}/ws`, { origin: tunnel.url }), got = [];
    ws.on('message', (d) => got.push(JSON.parse(d)));
    const status = await new Promise((r) => { ws.on('open', () => r(101)); ws.on('unexpected-response', (q, a) => { r(a.statusCode); ws.terminate(); }); ws.on('error', () => {}); });
    return { ws, got, status, until: async (kind) => { for (let i = 0; i < 300; i++) { const m = got.find((q) => q.t === kind); if (m) return m; await new Promise((r) => setTimeout(r, 20)); } throw new Error(`no ${kind}`); } };
  };
  w.join = async (name) => {   // makes an account and a character, and enters
    w.from(name); await w.post('/api/register', { account: name, password: PASSWORD });
    const { token } = await w.login(name), made = await w.post('/api/characters', { name: name[0].toUpperCase() + name.slice(1), look: {} }, { authorization: `Bearer ${token}` });
    w.token = token; w.id = made.character?.id ?? (await (await w.get('/api/characters', { authorization: `Bearer ${token}` })).json()).characters[0].id;
    const p = await w.line(); p.enter = (gameVersion) => p.ws.send(JSON.stringify({ t: 'enter', token, characterId: w.id, protocol: 1, gameVersion }));
    return p;
  };
  return w;
}

test('three friends through one tunnel each have their own address', { timeout: 60000 }, async (t) => {
  const w = await open(t), version = await w.ctx.pageVersion();
  for (const name of Object.keys(HOMES)) { const p = await w.join(name); p.enter(version); await p.until('welcome'); }
  assert.deepEqual([...w.ctx.players.values()].map((s) => [s.character.name, s.ip, s.page]), [['Anna', HOMES.anna, 'here'], ['Ben', HOMES.ben, 'here'], ['Cleo', HOMES.cleo, 'here']]);
  assert.deepEqual(w.said, []);
});

test('one friend\'s wrong passwords and half-open lines don\'t shut the others out', { timeout: 60000 }, async (t) => {
  const w = await open(t);
  await w.post('/api/register', { account: 'anna', password: PASSWORD });
  for (let i = 0; i < 5; i++) assert.equal((await w.from('ben').login('anna', 'not the password')).status, 401);
  // whatever address Ben's own browser claims to come from, the one the tunnel saw counts
  assert.equal((await w.login('anna', PASSWORD, { 'x-forwarded-for': '198.51.100.7' })).status, 429);
  assert.equal((await w.from('anna').login('anna')).status, 200);

  w.from('ben'); const lines = await Promise.all(Array.from({ length: 10 }, () => w.line()));
  assert.ok(lines.every((l) => l.status === 101)); assert.equal((await w.line()).status, 429);
  w.from('anna'); assert.equal((await w.line()).status, 101);
  // a home with IPv6 has many addresses, and is still one home
  for (let i = 0; i < 10; i++) { w.from(`2001:db8:1:2::${i + 10}`); assert.equal((await w.line()).status, 101); }
  w.from('cleo'); assert.equal((await w.line()).status, 429);
});

test('a page the browser already has isn\'t sent again, though the tunnel gave it a name of its own', { timeout: 60000 }, async (t) => {
  const w = await open(t), first = await w.get('/'), name = first.headers.get('etag'); await first.arrayBuffer();
  assert.match(name, /^W\/"/);
  for (const names of [name, name.slice(2), `"something", ${name}`]) { const r = await w.get('/', { 'if-none-match': names }); assert.equal(r.status, 304, names); }
  const other = await w.get('/', { 'if-none-match': 'W/"something"' }); assert.equal(other.status, 200); await other.arrayBuffer();
  const r = await fetch(`http://127.0.0.1:${w.server.port}/api/info`); assert.equal(r.headers.get('keep-alive'), 'timeout=120', 'lines stay open longer than a tunnel wants to use them'); await r.arrayBuffer();
});

test('an old page is told to reload, also when the proxy asks for the server by another name', { timeout: 60000 }, async (t) => {
  const w = await open(t, { host: 'localhost:7171' }), p = await w.join('anna');
  p.enter('0.7.447'); assert.equal((await p.until('refuse')).code, 'old_version');
});

test('a tunnel without behind_proxy: the server window says what to change, once', { timeout: 60000 }, async (t) => {
  const w = await open(t, { proxied: false });
  await (await fetch(`http://127.0.0.1:${w.server.port}/api/info`)).arrayBuffer(); assert.deepEqual(w.said, []);
  for (let i = 0; i < 2; i++) await (await w.get('/api/info')).arrayBuffer();
  assert.equal(w.said.length, 1); assert.match(w.said[0], /behind_proxy = true/);
});

test('the address comes from the proxy only when a proxy at home is calling', () => {
  const ip = (from, on = true, says = '198.51.100.7, 203.0.113.1') => clientIp({ socket: { remoteAddress: from }, headers: says ? { 'x-forwarded-for': says } : {} }, on);
  for (const home of ['127.0.0.1', '::1', '::ffff:127.0.0.1', '192.168.1.20', '::ffff:10.0.0.4', '172.17.0.2', 'fd00::5']) assert.equal(ip(home), '203.0.113.1', home);
  for (const away of ['203.0.113.9', '172.32.0.1', '2001:db8::9', '::ffff:203.0.113.9']) assert.equal(ip(away), away.replace('::ffff:', ''), away);
  assert.equal(ip('127.0.0.1', false), '127.0.0.1');
  assert.equal(ip('127.0.0.1', true, ''), '127.0.0.1');
});

// L118: people from different homes who drop out
test('a second window is told that somebody plays, and a lost line that the server keeps the place', { timeout: 60000 }, async (t) => {
  const w = await open(t), version = await w.ctx.pageVersion(), ben = await w.join('ben'); ben.enter(version); await ben.until('welcome');
  const anna = await w.join('anna'); anna.enter(version); await anna.until('welcome');
  const second = async () => { const p = await w.from('198.51.100.9').line(); p.ws.send(JSON.stringify({ t: 'enter', token: w.token, characterId: w.id, protocol: 1, gameVersion: version })); return p; };
  let no = await (await second()).until('refuse');
  assert.deepEqual([no.code, no.playing], ['in_use', true]); assert.match(no.message, /^Anna is being played right now, in another window or on another device/);
  const s = w.ctx.players.get(w.id); s.lineAt -= 6000;      // no answer for 6 seconds
  no = await (await second()).until('refuse');
  assert.deepEqual([no.code, no.playing], ['in_use', undefined]); assert.match(no.message, /^Anna's connection was cut a moment ago/);
  assert.equal(w.ctx.players.get(w.id), s, 'and Anna still stands there');
  for (let i = 0; i < 200 && !s.character.data.inv.legends.none.homeQuest; i++) await new Promise((r) => setTimeout(r, 20));   // hq.mjs adds it once a second: not between the two looks
  // her line breaks: Ben reads that, and gets her back with everything
  // her empty quest record is added a moment after she comes in (src/hq.mjs)
  for (let i = 0; i < 300 && !s.character.data.inv.legends.none?.homeQuest; i++) await new Promise((r) => setTimeout(r, 20));
  assert.ok(s.character.data.inv.legends.none?.homeQuest);
  const lines = () => ben.got.filter((m) => m.t === 'sys').map((m) => m.text), before = JSON.stringify(s.character.data.inv.legends);
  anna.ws.terminate(); for (let i = 0; i < 200 && !lines().includes('Anna lost the connection.'); i++) await new Promise((r) => setTimeout(r, 20));
  assert.ok(lines().includes('Anna lost the connection.'), lines().join('\n'));
  const back = await second(); const hi = await back.until('welcome'); assert.equal(hi.you, w.id); assert.equal(w.ctx.players.get(w.id).ip, '198.51.100.9');
  assert.equal(JSON.stringify(w.ctx.players.get(w.id).character.data.inv.legends), before);
  back.ws.close(1000); for (let i = 0; i < 200 && !lines().includes('Anna left the game.'); i++) await new Promise((r) => setTimeout(r, 20));
  assert.ok(lines().includes('Anna left the game.'), 'who closes the page isn\'t said to have lost the connection');
  assert.deepEqual(w.said, []);
});
