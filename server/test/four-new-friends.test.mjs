// L216: four friends who all start new together. How it played with four real pages is in handoff/L216.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { place } from '../src/players.mjs';
import { cutPlants, tick } from '../src/plants.mjs';
import { CROSSING_Z } from '../src/world/ways.mjs';

const FIBER = 90011, MEAT = 2666, BAG = 1987;

test('four new friends: each has a place to stand, their own ferns for a shirt, and room off the captain\'s boat', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-four-')), { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => (await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } })).json();
  const until = async (what, fn) => { for (let i = 0; i < 300; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  const four = [];
  for (const name of ['Anna', 'Bert', 'Cora', 'Dirk']) {
    const who = { account: name.toLowerCase() + 'acct', password: 'a long password' };
    await post('/api/register', who);
    const { token } = await post('/api/login', who), made = await post('/api/characters', { name, look: {} }, token);
    const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { name, got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
    ws.on('message', (d) => p.got.push(JSON.parse(d)));
    ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.542' }));
    p.at = (await until('welcome', () => p.of('welcome')[0])).pos;
    p.s = ctx.players.get(made.character.id); p.inv = inventoryOf(ctx, p.s);
    four.push(p);
  }
  const apart = (what) => { for (const a of four) for (const b of four) if (a !== b) assert.ok(Math.hypot(a.s.pos.x - b.s.pos.x, a.s.pos.z - b.s.pos.z) >= 0.8, `${what}: ${a.name} stands in ${b.name}`); };
  apart('at the start');
  const start = ctx.world.spawnPoint('island');
  for (const p of four) { assert.deepEqual([p.at.x, p.at.z], [p.s.pos.x, p.s.pos.z], 'and their page knows'); assert.ok(Math.hypot(p.at.x - start.x, p.at.z - start.z) < 3); }

  const G = ctx.world.get('island').world.gatherables, ferns = G.filter((g) => g.z < CROSSING_Z && g.give.some(([id]) => id === FIBER)), at = (g) => [Math.round(g.x * 100) / 100, Math.round(g.z * 100) / 100];
  assert.ok(ferns.reduce((n, g) => n + g.give.find(([id]) => id === FIBER)[1], 0) >= 10, 'enough for a shirt');
  const pluck = async (p, g) => { place(ctx, p.s, { area: 'island', x: g.x + 0.3, y: g.y, z: g.z }); p.s.pluckAt = 0; const k = p.of('sys').length; p.send({ t: 'pluck', yaw: 0, at: at(g) }); return (await until('answered', () => p.of('sys')[k])).text; };
  for (const p of four) change(ctx, [p.s], () => { p.inv.L.equip.pack = BAG; p.inv.changed(); });
  for (const p of four) for (const g of ferns) assert.match(await pluck(p, g), /You gather/, `${p.name}, ${g.name}`);
  for (const p of four) {
    assert.ok(p.inv.count(FIBER) >= 10, p.name);
    for (const g of ferns) assert.equal(p.of('plants').filter((m) => m.down.some(([x, z]) => x === at(g)[0] && z === at(g)[1])).length, 1, 'only your own hands take it off your screen');
  }
  assert.doesNotMatch(await pluck(four[0], ferns[0]), /You gather/, 'once each until it is back');
  assert.equal(cutPlants(ctx, four[0].s, (g) => ferns.includes(g)), 0, 'not with a scythe either');
  // it's back for each after its five minutes, also on the page
  const now = Date.now; let later = 0; Date.now = () => now() + later;
  try { later = 301000; tick(ctx); } finally { Date.now = now; }
  for (const p of four) await until('grown back', () => p.of('plants').reduce((n, m) => n + m.up.length, 0) >= ferns.length);
  assert.match(await pluck(four[0], ferns[0]), /You gather/);

  // a stone, and everything on the Hunting Island, is gone for all as before
  for (const g of [G.find((q) => q.id === 'stone' && q.z < CROSSING_Z), G.find((q) => q.z > CROSSING_Z && q.give.some(([id]) => id === FIBER))]) { assert.match(await pluck(four[1], g), /You gather/); assert.ok(g.back > Date.now()); await until('gone for Cora', () => four[2].of('plants').some((m) => m.down.some(([x, z]) => x === at(g)[0] && z === at(g)[1]))); }

  // the captain's boat: the page of each goes ashore at the same place
  const boat = ctx.world.get('island').jumps.find((j) => j.boat === 'hunt');
  for (const p of four) {
    change(ctx, [p.s], () => { p.inv.data.voyageQuest = { rats: 3, completed: false }; p.inv.give(MEAT, 5); p.inv.changed(); });
    place(ctx, p.s, { area: 'island', ...ctx.world.standSpot('island', boat.a.x, boat.a.z, { y: boat.a.y }) });
    p.send({ t: 'move', seq: p.s.seq + 1, area: 'island', x: boat.b.x, y: boat.b.y, z: boat.b.z, yaw: 1, vx: 0, vz: 0, anim: '' });
    await until('ashore', () => p.s.pos.z > CROSSING_Z);
    assert.ok(p.inv.data.voyageQuest.completed && Math.hypot(p.s.pos.x - boat.b.x, p.s.pos.z - boat.b.z) < 3);
  }
  apart('off the boat');
});
