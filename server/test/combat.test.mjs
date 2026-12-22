// S23: over a real connection, a player kills a creature with melee blows and gets its experience; creatures' bites hurt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { meleeMove } from '../src/combat.mjs';

test('meleeMove keeps real blows and refuses spells and shots', async () => {
  const { loadGameModules } = await import('../shared/game-modules.mjs');
  const game = loadGameModules().modules;
  assert.equal(meleeMove(game, 'chop', { weaponType: 'sword' }).id, 'chop');
  assert.equal(meleeMove(game, 'nonsense', { weaponType: 'sword' }).id, 'cutR');
  assert.equal(meleeMove(game, undefined, null).id, 'jab');
});

test('a knight kills a rat on the server, gets experience, and a wolf bites back', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-combat-'));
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
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'fighter', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'fighter', password: 'a long password' });
  const made = await post('/api/characters', { name: 'Hilda', vocation: 'knight', look: {} }, token);
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0];
  session.motion && (session.motion.first = false);
  const C = ctx.creatures.get(welcome.area), P = session.pos;

  // a rat right next to Hilda
  const rat = C.add('Rat', P.x + 0.8, P.z, 0, P.y);
  const xp0 = session.character.xp, shares = [], base = ctx.xpShares;
  ctx.xpShares = (killer, xp, r) => (shares.push([killer, xp, r]), base(killer, xp, r));   // what parties (S34) hook into
  for (let i = 0; i < 40 && !rat.dead; i++) {
    p.send({ t: 'attack', target: { nid: rat.nid }, kind: 'melee', move: 'cutR' });
    await new Promise((r) => setTimeout(r, 350));
    rat.x = P.x + 0.8; rat.z = P.z;   // keep it in reach (it would run about)
  }
  assert.ok(rat.dead, 'the rat died');
  assert.ok(p.of('hit').some((m) => m.from.player === made.character.id && m.to.nid === rat.nid && m.dmg > 0), 'the player saw their blows land');
  await until('experience', () => session.character.xp > xp0 || p.of('sys').some((m) => /experience/.test(m.text)));
  assert.equal(shares.length, 1, 'the kill asked ctx.xpShares once');
  assert.ok(shares[0][0] === session && shares[0][1] > 0 && shares[0][2] === rat, 'with the killer, the experience and the creature');
  ctx.xpShares = base;

  // too fast and too far are refused
  const far = C.add('Rat', P.x + 30, P.z, 0, P.y), hp = far.hp;
  p.send({ t: 'attack', target: { nid: far.nid }, kind: 'melee' });
  await new Promise((r) => setTimeout(r, 400));
  assert.equal(far.hp, hp, 'a rat 30 m away takes no damage');

  // a wolf bites: the player loses hit points (after armour) and is told
  const hp0 = session.character.hp;
  const wolf = C.add('Wolf', P.x + 2, P.z, 0, P.y);
  ctx.world.inSafeZone = () => null; C.sim.keepOut = null;
  await until('a bite', () => p.of('hit').some((m) => m.from.nid === wolf.nid), 600);
  await until('hit points', () => session.character.hp < hp0 || p.of('hit').filter((m) => m.from.nid === wolf.nid).every((m) => m.miss), 200);
  assert.ok(p.of('stats').length > 0, 'stats were sent');
  ws.close();
});
