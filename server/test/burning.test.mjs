// S39: a burn from a fire rune hurts the creature every 2 seconds, and a creature that burns to death pays its caster
// (experience, loot, missions), as the game's creatures.onBurn does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { inventoryOf } from '../src/inventory.mjs';
import { asClass } from './as-class.mjs';

test('burning: the damage and the kill are the burner\'s', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-burn-'));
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
  await post('/api/register', { account: 'burner', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'burner', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Ignatia', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  // the server signs off a player who says nothing for 30 seconds, which this test can take on a busy computer; then nobody is
  // near the rat, it falls asleep and never burns. The game's page pings too.
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => clearInterval(alive));
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character;
  session.motion && (session.motion.first = false);
  const C = ctx.creatures.get(welcome.area), P = session.pos, inv = inventoryOf(ctx, session);
  ctx.world.inSafeZone = () => null; C.sim.keepOut = null;
  const sys = (re) => p.of('sys').some((m) => re.test(m.text));

  const rat = C.add('Rat', P.x + 2, P.z, 0, P.y);
  const xp0 = inv.L.exp, hp0 = rat.hp;
  rat.burnBy = session;
  C.sim.burn(rat, 10);
  await until('it burns', () => rat.hp < hp0, 200);
  await until('told', () => p.of('hit').some((m) => m.kind === 'burn' && m.to.nid === rat.nid));
  // a burn that kills: experience and the death for loot and missions
  let died = null;
  ctx.on('creature:death', (r, by) => { if (r === rat) died = by; });
  rat.hp = 5;
  C.sim.burn(rat, 10);
  await until('burnt to death', () => rat.dead, 200);
  await until('paid', () => died === session);
  assert.ok(inv.L.exp > xp0, 'experience');
  await until('told of the kill', () => sys(/You killed Rat/));
  // a burn with nobody behind it still hurts, and pays nobody
  const rat2 = C.add('Rat', P.x - 2, P.z, 0, P.y), h2 = rat2.hp;
  C.sim.burn(rat2, 10);
  await until('it burns too', () => rat2.hp < h2, 200);
  ws.close();
});
