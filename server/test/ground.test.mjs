// S62: what the ground is made of (ground.mjs), the snow piles on snowy ground (plants.mjs) and digging in sand with a shovel
// (tools.mjs), with the game's own sums.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { inventoryOf, change } from '../src/inventory.mjs';
import { weights } from '../src/ground.mjs';
import { asClass } from './as-class.mjs';

const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');

test('ground: the painted colours mean what they mean in the game', () => {
  const at = page.indexOf('function weights(r, g, b, y, water) {');
  assert.ok(at > 0, 'the page has weights()');
  const src = page.slice(at, page.indexOf('\n}\n', at) + 2), theirs = vm.runInNewContext(`(${src.replace('function weights', 'function')})`);
  for (let i = 0; i < 4000; i++) {
    const r = Math.floor(Math.random() * 256), g = Math.floor(Math.random() * 256), b = Math.floor(Math.random() * 256), y = Math.random() * 4 - 1;
    assert.equal(JSON.stringify(weights(r, g, b, y, 0)), JSON.stringify(theirs(r, g, b, y, 0)), `${r},${g},${b} at ${y}`);
  }
  // groundMixAt and scatterSnowPiles: the parts repeated on the server
  assert.ok(page.includes('const snow = sat < 28 && mx > 220 ? 1 : 0;        // white ground: snow'));
  assert.ok(page.includes("world.gatherables.push({ id: 'snowpile', name: 'snow pile', verb: 'Make snowballs', give: [[2111, 3 + Math.floor(s.b * 3)]]"));
  assert.ok(page.includes('const size = (t.n - 1) * t.cs, CELLS = 7, spots = [];') && page.includes('if (roll > 0.22) continue;'));
  assert.ok(page.includes("if (roll < 0.0001) return 'gold';") && page.includes("else if (got) giveFind(got === 'bone' ? 2230 : 3976,1);"));
});

test('ground: snow piles give snowballs, and a shovel in the sand finds things now and then', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-ground-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', 'lootalulu'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  const random = Math.random;
  t.after(async () => { Math.random = random; await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 1000) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'digger', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'digger', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Sandy', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0];
  const { place } = await import('../src/players.mjs'), inv = inventoryOf(ctx, session);
  const answers = () => p.of('sys').length, next = async (what, k) => until(what, () => p.of('sys').length > k), last = () => p.of('sys').at(-1).text;

  // snow piles: Lootalulu has snowy ground
  const piles = ctx.world.get('lootalulu').world.gatherables.filter((g) => g.id === 'snowpile');
  assert.ok(piles.length > 0, 'Lootalulu has snow piles');
  const pile = piles[0];
  place(ctx, session, { area: 'lootalulu', ...ctx.world.standSpot('lootalulu', pile.x, pile.z, { y: pile.y }) });
  session.pos.x = pile.x; session.pos.z = pile.z; session.pos.y = pile.y;
  let k = answers(); p.send({ t: 'pluck', yaw: 0 }); await next('snowballs', k);
  assert.match(last(), /snowball/);
  assert.ok(inv.count(2111) >= 3, 'snowballs in the bag');

  // sand: the Home Island's beach
  const W = ctx.world.get('island').world;
  let sand = null;
  for (let i = 0; i < 20000 && !sand; i++) {
    const x = (random() - 0.5) * 600, z = (random() - 0.5) * 600, h = W.terrainHeight(x, z), fx = x, fz = z + 0.75;
    if (!Number.isFinite(h) || h < 0.4 || W.isDeepWater(fx, fz) || ctx.ground.sand('island', fx, fz) < 0.9 || ctx.ground.sand('island', x, z) < 0.9) continue;
    if (Math.abs(W.terrainHeight(fx, fz) - h) > 0.3 || W.near(x, z).length || W.near(fx, fz).length) continue;
    sand = { x, z, y: h };
  }
  assert.ok(sand, 'a sandy spot on the Home Island');
  place(ctx, session, { area: 'island', ...sand });
  // stand there, whole, before each dig: nothing that wanders by (or a slow machine) should change what this checks
  const ready = () => { Object.assign(session.pos, sand); session.character.hp = Math.max(session.character.hp, 1); session.dead = false; };
  ready();
  k = answers(); p.send({ t: 'farm', op: 'grave', yaw: 0 }); await next('no shovel', k);
  assert.match(last(), /need a shovel/);
  change(ctx, [session], () => { inv.give(2554, 1); inv.changed(); });
  const gold = inv.gold;
  Math.random = () => 0;                     // the rarest find: a gold coin
  ready(); k = answers(); p.send({ t: 'farm', op: 'grave', yaw: 0 }); await next('gold', k);
  Math.random = random;
  assert.match(last(), /gold coin/);
  assert.equal(inv.gold, gold + 1);
  await new Promise((r) => setTimeout(r, 650));
  ready(); k = answers(); p.send({ t: 'farm', op: 'grave', yaw: 0 }); await next('nothing', k);
  assert.match(last(), /sift through the sand|You found/);
  ws.close();
});
