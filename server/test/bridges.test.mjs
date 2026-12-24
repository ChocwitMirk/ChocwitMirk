// S36 gap: the drawbridge toll on the server. A raised bridge's deck can't be stepped onto; paying lowers it for everyone,
// and it goes up again after its time once nobody is on it.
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

test('a drawbridge is a gap until someone pays its toll, then comes down for everyone', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-bridge-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['newisland'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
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
  const { checkMove, place } = await import('../src/players.mjs'), inv = inventoryOf(ctx, session);
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes('cost: +o.metadata.drawbridge.cost || 50,') && page.includes('stay: +o.metadata.drawbridge.stay || 300'));
  const sys = (re) => p.of('sys').some((m) => re.test(m.text));
  const [b] = ctx.world.get('newisland').meta.drawbridges, fx = Math.sin(b.facing), fz = Math.cos(b.facing);
  const end = ctx.world.standSpot('newisland', b.x - fx * 1.2, b.z - fz * 1.2, { y: b.y + 0.5 });
  place(ctx, session, { area: 'newisland', ...end });
  session.motion.first = false;
  const step = () => { session.pos = { ...end, yaw: 0 }; session.motion.at = Date.now() - 600; session.motion.budget = 3;
    return checkMove(ctx, session, { area: 'newisland', x: b.x + fx * 1.5, y: b.y + 0.3, z: b.z + fz * 1.5, yaw: 0 }, Date.now()); };
  assert.equal(step(), 'bridge', 'raised: no stepping onto the deck');
  change(ctx, [session], () => { inv.spendGold(inv.gold); inv.changed(); });
  p.send({ t: 'bridge', i: 0 });
  await until('too poor', () => sys(/wants 50 gold/));
  change(ctx, [session], () => { inv.addGold(80); inv.changed(); });
  p.send({ t: 'bridge', i: 0 });
  await until('down', () => p.of('bridge').some((m) => m.i === 0 && m.down));
  assert.equal(inv.gold, 30);
  assert.equal(step(), null, 'down: walk across');
  // after its time it goes up again, but not with someone on it
  const { bridgesOf, tick } = await import('../src/bridges.mjs'), br = bridgesOf(ctx, 'newisland')[0];
  session.pos = { x: b.x + fx * 4, y: b.y + 0.3, z: b.z + fz * 4, yaw: 0 };
  br.until = Date.now() - 1;
  tick(ctx);
  assert.ok(br.until > 0, 'not raised under someone');
  session.pos = { ...end, yaw: 0 };
  tick(ctx);
  await until('up again', () => p.of('bridge').some((m) => m.i === 0 && !m.down));
  assert.equal(step(), 'bridge');
  ws.close();
});
