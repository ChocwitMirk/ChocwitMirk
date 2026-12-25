// S36: lava on the server burns a third of your health every quarter second, as in the game; swamp water and tar don't
// hurt, but slow you as in the game (S57). The game page has the same zone test.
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

test('lava kills, swamp water doesn\'t', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-lava-'));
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
  await post('/api/register', { account: 'walker', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'walker', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Cinder', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character;
  session.motion && (session.motion.first = false);
  const { hazardAt } = await import('../src/hazards.mjs'), sys = (re) => p.of('sys').some((m) => re.test(m.text));
  const { place } = await import('../src/players.mjs');
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes("hurt(Math.ceil(health.max * 0.34), null, { noShield: true, what: 'lava' });") && page.includes('hazards.lavaAt = t + 0.25;'), 'the game burns as fast');
  const a = ctx.world.areas.get('newisland'), H = a.meta.hazards, lava = H.find((h) => h.kind === 'lava' && !h.path && !h.poly);
  const ground = (x, z) => a.world.terrainHeight(x, z);
  assert.equal(hazardAt(H, { x: lava.x, y: lava.level, z: lava.z }, ground), lava);
  assert.equal(hazardAt(H, { x: lava.x, y: lava.level + 5, z: lava.z }, ground), null, 'not above it');
  // F90: a stream burns whoever is in it, and nobody in a cave below it: one runs down the hill 59 m above the Dragon Lords' cave
  const streams = H.filter((h) => h.kind === 'lava' && h.path);   // without the lake they start in
  const own = page.slice(page.indexOf('function hazardAt(P) {'), page.indexOf('function tarTexture()'));
  const inPage = new Function('hazardsHere', 'world', own + '\nreturn hazardAt;')(() => streams, a.world);
  assert.ok(streams.length);
  for (const h of streams) for (const [x, , z] of h.path.slice(1, -1)) {
    const g = ground(x, z);
    for (const at of [(P) => hazardAt(streams, P, ground), inPage]) {
      assert.equal(at({ x, y: g, z })?.kind, 'lava', 'in the stream');
      assert.equal(at({ x, y: g + 2, z }), null, 'above it');
      assert.equal(at({ x, y: g - 6, z }), null, 'in a cave below it');
    }
  }
  const lair = { area: 'newisland', x: -404.5, y: 0.2, z: 186 };
  assert.ok(ground(lair.x, lair.z) > 50);
  place(ctx, session, lair);
  const whole = c.hp;
  await new Promise((r) => setTimeout(r, 700));   // three burns' time
  assert.ok(!session.dead && !p.of('hit').some((m) => m.kind === 'lava') && c.hp >= whole - 1, 'the lava on the hill leaves the cave alone');
  place(ctx, session, { area: 'newisland', x: lava.x, y: lava.level, z: lava.z });
  const hp0 = c.hp;
  await until('it burns', () => c.hp < hp0 || session.dead, 100);
  await until('dead in about a second', () => session.dead || p.of('died').length, 100);
  assert.ok(sys(/LAVA/));
  // swamp water and tar: the game's slowdown, and a step at full speed through them is too fast (S57)
  const { SLOW, slowAt } = await import('../src/hazards.mjs');
  assert.ok(page.includes(`h && h.kind === 'tar' ? ${SLOW.tar} : h && h.kind === 'swamp' ? ${SLOW.swamp} : 1`));
  let found = false;
  for (const [key, A] of ctx.world.areas) for (const sw of (A.meta?.hazards || []).filter((h) => h.kind !== 'lava' && !h.path)) {
    if (found) break;
    const at = { x: sw.x, y: sw.level, z: sw.z };
    if (slowAt(ctx, key, at) === 1) continue;   // an outline whose middle is outside it
    assert.equal(slowAt(ctx, key, at), SLOW[sw.kind], key);
    assert.equal(slowAt(ctx, key, { ...at, y: sw.level + 5 }), 1);
    // a step that's fine on land is too fast in there
    const { checkMove } = await import('../src/players.mjs');
    const spot = ctx.world.standSpot(key, sw.x, sw.z, { y: sw.level + 0.3, maxR: 0.5 });
    if (slowAt(ctx, key, spot) === 1) continue;
    place(ctx, session, { area: key, ...spot });
    session.motion.first = false;
    checkMove(ctx, session, { area: key, ...spot, yaw: 0 }, Date.now());   // works out your top speed
    assert.ok(session.topSpeed > 1);
    const step = () => { session.pos = { ...spot, yaw: 0 }; session.motion.at = Date.now() - 500; session.motion.budget = 0;
      return checkMove(ctx, session, { area: key, x: spot.x + session.topSpeed * 0.5 * 0.8, y: spot.y, z: spot.z, yaw: 0 }, Date.now()); };
    assert.equal(step(), 'speed', 'too fast for ' + sw.kind);
    const slow = ctx.slowAt; ctx.slowAt = null;
    assert.equal(step(), null, 'fine on land');
    ctx.slowAt = slow;
    found = true;
  }
  assert.ok(found, 'a swamp or tar pit to try');
  ws.close();
});
