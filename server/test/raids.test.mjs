// S66: home raids on the server (the game's raids.js), only while the base's owner is signed in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { inventoryOf, change } from '../src/inventory.mjs';

async function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-raids-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 1500) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  const join = async (name) => {
    await post('/api/register', { account: name.toLowerCase(), password: 'a long password' });
    const { token } = await post('/api/login', { account: name.toLowerCase(), password: 'a long password' });
    const made = await post('/api/characters', { name, vocation: 'knight', look: {} }, token);
    const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { ws, got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
    ws.on('message', (d) => p.got.push(JSON.parse(d)));
    ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
    await until('welcome', () => p.of('welcome')[0]);
    p.session = [...server.ctx.players.values()].find((s) => s.character.name === name);
    return p;
  };
  return { server, ctx: server.ctx, until, join };
}

/** a foundation of Anna's on the Home Island's building shore (south of the crossing), with her standing on it */
async function base(ctx, p, until) {
  const { place } = await import('../src/players.mjs'), s = p.session, inv = inventoryOf(ctx, s);
  const { BUILD_MATERIALS: MAT } = ctx.game['app/game/build.js'];
  change(ctx, [s], () => { for (const [m, n] of Object.entries({ wood: 2000, thatch: 1000, fiber: 1000, stone: 1000 })) inv.give(MAT[m], n); inv.changed(); });
  const W = ctx.world.get('island').world;
  for (let i = 0; i < 400; i++) {
    const x = -60 + (i % 20) * 6, z = -260 - Math.floor(i / 20) * 6, spot = ctx.world.standSpot('island', x, z);
    if (spot.z > -240 || Math.abs(spot.x - x) > 2 || Math.abs(spot.z - z) > 2 || W.isDeepWater(spot.x, spot.z)) continue;
    place(ctx, s, { area: 'island', ...spot, yaw: 0 });
    const k = p.got.length;
    p.send({ t: 'build', kind: 'foundation', tier: 'thatch', x: spot.x, y: spot.y, z: spot.z + 4, yaw: 0 });
    await until('answer', () => p.got.slice(k).some((m) => m.t === 'pieces' || m.t === 'sys'));
    await new Promise((r) => setTimeout(r, 300));
    const mine = ctx.buildings.pieces('island').filter((q) => q.owner === s.character.id);
    if (mine.length) return { spot, piece: mine[0] };
  }
  throw new Error('nowhere to build on the Home Island');
}

test('raids: the game\'s rules are the ones the server runs', () => {
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes("fire: { name: 'Emberfang fire-raiders', creature: 'Emberfang', wants: 'burn', level: 10, weight: 1.5 },"));
  assert.ok(page.includes('raids.update = adventurers.update = () => {};'), 'the page turns its own raids off online');
});

test('raids: a fire raid at home burns your base; signing off ends it', async (t) => {
  const { ctx, until, join } = await setup(t);
  const a = await join('Anna');
  const { piece } = await base(ctx, a, until);
  const k = a.got.length;
  assert.equal(ctx.raids.start(a.session, 'fire'), null);
  await until('warned', () => a.got.slice(k).some((m) => m.t === 'sys' && /spotted approaching/.test(m.text)));
  // the warning is 25 s in the game: make it now
  ctx.raids.of(a.session).pending.at = 0;
  const S = ctx.raids.of(a.session);
  void S;
  await until('the raid starts', () => a.got.some((m) => m.t === 'sys' && /RAID!/.test(m.text)), 300);
  await until('raiders arrive', () => ctx.raids.of(a.session).live?.list.length > 0, 600);
  const raiders = ctx.raids.of(a.session).live.list;
  assert.ok(raiders.every((r) => r.kind === 'Emberfang' || r.def?.name === 'Emberfang'), 'Emberfang');
  // walk one up to the base: it sets it alight
  const r = raiders[0];
  r.x = piece.x + 1.8; r.z = piece.z;
  await until('alight', () => piece.fire || piece.burnt || piece.gone, 1500);
  // signing off: the raid ends and the raiders go
  a.ws.close();
  await until('raiders gone', () => raiders.every((q) => q.gone || q.dead), 300);
});

test('raids: an away raid is called off when you sign off before it comes', async (t) => {
  const { ctx, until, join } = await setup(t);
  const a = await join('Bertil');
  await base(ctx, a, until);
  const { place } = await import('../src/players.mjs');
  place(ctx, a.session, { area: 'rookgaard', ...ctx.world.spawnPoint('rookgaard') });
  assert.equal(ctx.raids.start(a.session, 'goblin', { away: true }), null);
  await until('warned', () => a.got.some((m) => m.t === 'sys' && /15 minutes/.test(m.text)));
  const inv = inventoryOf(ctx, a.session);
  a.ws.close();
  await until('saved', () => !ctx.players.size);
  assert.equal(inv.data.raids.pending, null, 'no raid waits for when you come back');
});
