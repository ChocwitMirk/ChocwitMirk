// S39: the utility spells on the server: levitate lets you leave the ground for a moment near where you cast it, the
// magic rope and shapeshift spend their mana, Hunter's Eye needs its ability rank, and the beacon needs your body (S58).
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

test('utility spells: levitate lifts you, the rope and Hunter\'s Eye are taken', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-util-'));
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
  await post('/api/register', { account: 'floater', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'floater', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Levita', look: {} }, token), 'sorcerer');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character;
  session.motion && (session.motion.first = false);
  const P = session.pos, inv = inventoryOf(ctx, session);

  const { checkMove } = await import('../src/players.mjs'), sys = (re) => p.of('sys').some((m) => re.test(m.text));
  change(ctx, [session], () => { inv.L.exp = 1e6; inv.changed(); });
  c.level = inv.level; c.mana = 1000;
  const up = () => { session.motion.at = Date.now() - 500; return checkMove(ctx, session, { area: session.area, x: P.x, y: P.y + 2.5, z: P.z, yaw: 0 }, Date.now()); };
  assert.ok(up(), 'without the spell you can\'t float up');
  const mana0 = c.mana;
  p.send({ t: 'cast', spell: 'levitate' });
  await until('levitating', () => p.of('buff').some((m) => m.kind === 'levitate'));
  assert.ok(c.mana < mana0, 'mana spent');
  assert.equal(up(), null, 'now you can');
  // S43: but not through a wall
  { const W = ctx.world.get(session.area).world, h = { ...session.pos }, go = (dx) => { session.motion.at = Date.now() - 500; return checkMove(ctx, session, { area: session.area, x: h.x + dx, y: h.y, z: h.z, yaw: 0 }, Date.now()); };
    const wall = W.addBox(h.x + 0.5, h.y - 3, h.z - 2, h.x + 0.7, h.y + 3, h.z + 2, { color: 'none', tag: 'build' }); W._grid = null;
    assert.equal(go(1.2), 'wall', 'a wall stops you, also in the air');
    W.boxes.splice(W.boxes.indexOf(wall), 1); W._grid = null;
    assert.equal(go(1.2), null, 'without the wall you float there'); }
  p.send({ t: 'cast', spell: 'levitate' });
  await until('once at a time', () => sys(/already levitating|exhausted/i));
  // Hunter's Eye needs rank 3 in the tree
  const eye = Object.entries(ctx.game['app/data/spells.js'].SPELLS).find(([, s]) => s.utility === 'huntEye')[0];
  session.magic = { cd: {}, group: {} };
  p.send({ t: 'cast', spell: eye });
  await until('needs the rank', () => sys(/rank 3/));
  // the Beacon of the Fallen (S58): only with a body lying on this map, from the last hour
  const { BEACON_SECS, BODY_MS } = await import('../src/spells.mjs'), { die } = await import('../src/combat.mjs');
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes(`const BEACON_SECS = ${BEACON_SECS};`) && page.includes(`decayMs: ${BODY_MS / 60e3} * 60e3,`));
  p.send({ t: 'cast', spell: 'beacon' });
  await until('no body yet', () => sys(/no body lying anywhere/));
  const fell = { ...session.pos };
  die(ctx, session, 'a test');
  assert.equal(inv.L.body.area, session.area);
  assert.ok(Math.abs(inv.L.body.x - fell.x) < 0.01);
  c.mana = 1000;
  p.send({ t: 'cast', spell: 'beacon' });
  await until('the beam', () => p.of('buff').some((m) => m.kind === 'beacon' && m.secs === BEACON_SECS));
  inv.L.body.area = 'lootalulu';
  session.magic = { cd: {}, group: {} };
  p.send({ t: 'cast', spell: 'beacon' });
  await until('another map', () => sys(/Your body lies on the Lootalulu\. Cast it there\./));
  ws.close();
});
