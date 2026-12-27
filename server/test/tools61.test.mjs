// S61: milking a cow, digging up a Lootalulu grave and working an ore vein go through the server (`farm` ops), with the
// game's numbers.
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

test('the milk pail, the shovel at a grave and the pick at a vein', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-tools61-'));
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
  const { ctx } = server, session = [...ctx.players.values()][0];
  const { place } = await import('../src/players.mjs'), inv = inventoryOf(ctx, session), sys = (re) => p.of('sys').some((m) => re.test(m.text));
  const T = await import('../src/tools.mjs');
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes(`const GRAVE = { digs: ${T.GRAVE.digs}, cooldown: 20 * 60 * 1000, loot: ${T.GRAVE.loot}, skeleton: ${T.GRAVE.skeleton}, key:`));
  assert.ok(page.includes(`const GRAVE_LOOT = ${JSON.stringify(T.GRAVE_LOOT).replace(/,/g, ', ')};`));
  assert.ok(page.includes(`const VEIN = { blows: ${T.VEIN.blows}, back: 10 * 60 * 1000 };`));
  assert.ok(page.includes(`const VEIN_SMALL = ${JSON.stringify(T.VEIN_SMALL).replace(/,/g, ', ')};`) && page.includes(`const VEIN_BIG = ${JSON.stringify(T.VEIN_BIG).replace(/,/g, ', ')};`));
  assert.ok(page.includes("cow.milkAt = now + 600;") && page.includes('inv.giveOrStore(40205, n)'));
  const answers = () => p.of('sys').length, next = async (what, k) => until(what, () => p.of('sys').length > k);
  // milk: needs the pail, then a cow, then once per 10 minutes
  const spot = ctx.world.spawnPoint('island');
  place(ctx, session, { area: 'island', ...spot });
  let k = answers(); p.send({ t: 'farm', op: 'milk' }); await next('no pail', k);
  assert.ok(sys(/need a milk pail/));
  change(ctx, [session], () => { inv.give(40203, 1); inv.give(2554, 1); inv.give(2553, 1); inv.changed(); });
  k = answers(); p.send({ t: 'farm', op: 'milk' }); await next('no cow', k);
  assert.ok(sys(/next to a cow/));
  const C = ctx.creatures.get('island'), cow = C.add('Cow', spot.x + 1, spot.z, 0, spot.y);
  assert.ok(cow, 'a cow');
  k = answers(); p.send({ t: 'farm', op: 'milk' }); await next('milked', k);
  assert.ok(inv.L.bag.includes(40205), 'milk');
  k = answers(); p.send({ t: 'farm', op: 'milk' }); await next('again', k);
  assert.ok(sys(/no milk right now/));
  // a grave: three goes, then it's open for a while
  const g = T.gravesOf(ctx, 'lootalulu')[0];
  assert.ok(g, 'Lootalulu has graves');
  place(ctx, session, { area: 'lootalulu', x: g.x, y: g.y, z: g.z - 0.75 });
  for (let i = 0; i < 3; i++) { await new Promise((r) => setTimeout(r, 650)); k = answers(); p.send({ t: 'farm', op: 'grave', yaw: 0 }); await next('dig ' + i, k); }
  assert.ok(sys(/start digging/) && sys(/Deeper/));
  assert.ok(sys(/skeleton claws|You dig up \d+ gold|Nothing but dirt/), 'an end');
  await new Promise((r) => setTimeout(r, 650));
  k = answers(); p.send({ t: 'farm', op: 'grave', yaw: 0 }); await next('open', k);
  assert.ok(sys(/dug up not long ago/));
  // a vein: six blows, then it's worked out
  const v = T.veinsIn(ctx, 'lootalulu')[0];
  assert.ok(v, 'Lootalulu has veins');
  place(ctx, session, { area: 'lootalulu', x: v.x, y: v.y, z: v.z - 0.5 });
  for (let i = 0; i < 7; i++) { await new Promise((r) => setTimeout(r, 750)); k = answers(); p.send({ t: 'farm', op: 'mine', yaw: 0 }); await next('blow ' + i, k); }
  assert.ok(sys(/worked out/), 'worked out after six blows');
  void change;
  ws.close();
});
