// S53: the Home Island map's quest chests on the server: the soul shard and the cave supplies, once per character, opened
// from where you stand.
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
import { asClass } from './as-class.mjs';

test('the quest chests: once each, from where you stand', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-chest-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', 'lootalulu'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'opener', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'opener', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Pandora', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character;
  session.motion && (session.motion.first = false);
  const { questChests, HUNT_CHEST, CAVE_SUPPLY_CHEST, CAVE_SUPPLIES } = await import('../src/chests.mjs'), { place } = await import('../src/players.mjs');
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes(`const HUNT_CHEST = { x: ${HUNT_CHEST.x}, z: ${HUNT_CHEST.z} };`));
  assert.ok(page.includes(`const CAVE_SUPPLY_CHEST = [${CAVE_SUPPLY_CHEST.slice(0, 3).join(', ')}, QUEST_CHEST, 'cave-supplies',`));
  assert.ok(page.includes(`const CAVE_SUPPLIES = [${CAVE_SUPPLIES.map(([id, n, w]) => `[${id}, ${n}, '${w}']`).join(', ')}];`));
  const sys = (re) => p.of('sys').some((m) => re.test(m.text)), inv = inventoryOf(ctx, session);
  const { SOUL_SHARD } = ctx.game['app/data/capture.js'];
  const [shard, cave] = ['soul-shard', 'cave-supplies'].map((q) => questChests(ctx).find((c) => c.quest === q));
  p.send({ t: 'chest' });
  await until('none here', () => sys(/no chest here/));
  place(ctx, session, { area: 'island', x: shard.x + 1, y: shard.y, z: shard.z });
  p.send({ t: 'chest' });
  await until('a soul shard', () => inv.L.bag.includes(SOUL_SHARD));
  p.send({ t: 'chest' });
  await until('once', () => sys(/The chest is empty/));
  place(ctx, session, { area: 'island', x: cave.x + 1, y: cave.y, z: cave.z });
  p.send({ t: 'chest' });
  await until('rope and torch', () => inv.L.bag.includes(2120) && inv.L.bag.includes(2050));
  assert.ok(inv.L.caveSupplies);
  // the deep levels' treasure chests: gold and loot, then that level's slots refill after a while
  const { KAZ_CHESTS, KAZ_TIERS } = await import('../src/chests.mjs');
  for (const [key, , tier, n, min] of KAZ_CHESTS) assert.ok(page.includes(`['${key}', `) && page.includes(`, ${tier}, ${n}, ${min}, [`), key);
  assert.ok(page.includes(`  1: { gold: [${KAZ_TIERS[1].gold.join(', ')}], from: ['Cave Rat', 'Dwarf', 'Dwarf Soldier'], items: [1, 2] },`));
  const [x, z, y] = KAZ_CHESTS[0][5][0], spot = ctx.world.standSpot('lootalulu', x, z, { y: y + 0.5, keepY: true, inCave: true, allowRoof: true, maxR: 5 });
  place(ctx, session, { area: 'lootalulu', ...spot });
  const gold0 = inv.gold;
  for (let i = 0; i < 2; i++) { const k = p.of('sys').length; p.send({ t: 'chest' }); await until('opened', () => p.of('sys').length > k); }
  assert.ok(inv.gold >= gold0 + 2 * KAZ_TIERS[1].gold[0], 'two chests of gold');
  p.send({ t: 'chest' });
  await until('both taken', () => sys(/Another turns up/));
  void change;
  ws.close();
});
