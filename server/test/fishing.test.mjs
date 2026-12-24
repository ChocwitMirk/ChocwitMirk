// S47: fishing on the server. A caught fish goes into the backpack and trains fishing; no rod, no water or too soon is refused.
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
import { place } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

test('fishing: a catch, a fish that got away, and the refusals', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-fish-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'angler', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'angler', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Simon', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], inv = inventoryOf(ctx, session), area = welcome.area;
  const have = (id) => (inv.L.bag.includes(id) ? inv.count(id) : 0);   // count() alone says 1 for something you don't have
  const sys = (re) => p.of('sys').some((m) => re.test(m.text));

  // find water deep enough to fish, and dry land a few metres from it
  const { Fishing } = ctx.game['app/view/fishing.js'], W = ctx.world.get(area).world;
  const wet = (x, z) => Fishing.prototype.water.call({ world: W }, x, z, 0.3) !== null;
  let spot = null;
  const S = ctx.world.spawnPoint(area);
  for (let r = 4; r < 400 && !spot; r += 3) for (let a = 0; a < 6.28 && !spot; a += 0.2) {
    const x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r;
    if (!wet(x, z)) continue;
    for (let d = 2; d <= 6 && !spot; d += 1) {
      const lx = x - Math.cos(a) * d, lz = z - Math.sin(a) * d, h = ctx.world.heightAt(area, lx, lz);
      if (h !== null && !wet(lx, lz)) spot = { water: { x, z }, land: { x: lx, y: h, z: lz } };
    }
  }
  assert.ok(spot, 'there is somewhere to fish');
  place(ctx, session, { area, ...spot.land });
  const W0 = spot.water;

  // no rod: refused
  p.send({ t: 'fish', caught: true, kind: 2667, x: W0.x, z: W0.z });
  await until('no rod', () => sys(/fishing rod/));

  change(ctx, [session], () => { inv.L.equip.weapon = 2580; inv.give(3976, 2); inv.changed(); });
  // on dry land: refused
  p.send({ t: 'fish', caught: true, kind: 2667, x: spot.land.x, z: spot.land.z });
  await until('no water', () => sys(/no water/));
  // a catch: the fish in the backpack, a worm used up
  const worms = have(3976), fish0 = have(2667);
  p.send({ t: 'fish', caught: true, kind: 2667, x: W0.x, z: W0.z, bait: true });
  await until('caught', () => sys(/You caught a fish/));
  assert.equal(have(2667), fish0 + 1);
  assert.equal(have(3976), worms - 1);
  // at once again: ignored
  p.send({ t: 'fish', caught: true, kind: 2667, x: W0.x, z: W0.z });
  await new Promise((r) => setTimeout(r, 400));
  assert.equal(have(2667), fish0 + 1, 'not another fish so soon');

  // M11: water too shallow for any fish (Tim found three such ponds on Lootalulu): the game says so when you cast, the server gives nothing
  const shallow = { waterAt: () => 0, terrainHeight: () => -0.45 }, deep = { waterAt: () => 0, terrainHeight: () => -0.6 };
  assert.equal(Fishing.prototype.fishable.call({ world: shallow }, 0, 0), false, '0.45 m deep everywhere: no fish');
  assert.equal(Fishing.prototype.fishable.call({ world: deep }, 0, 0), true);
  const edge = { waterAt: () => 0, terrainHeight: (x) => (x > 6 ? -1 : -0.4) };
  assert.equal(Fishing.prototype.fishable.call({ world: edge }, 0, 0), true, 'deep water 6 m away: a fish can come');
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes("if (!this.fishable(L.x, L.z)) { this.cancel('The water is too shallow for fish here."), 'the game tells you when you cast');
  const th = W.terrainHeight;
  W.terrainHeight = (x, z) => (Math.hypot(x - W0.x, z - W0.z) < 12 && W.waterAt(x, z) != null ? W.waterAt(x, z) - 0.45 : th.call(W, x, z));
  try {
    session.fishedAt = 0;
    p.send({ t: 'fish', caught: true, kind: 2667, x: W0.x, z: W0.z });
    await until('too shallow', () => sys(/too shallow for fish/));
    assert.equal(have(2667), fish0 + 1, 'no fish from shallow water');
  } finally { W.terrainHeight = th; }
  ws.close();
});
