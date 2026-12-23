// S64: poison on players, with the game's numbers (main.js poisonPlayer, updatePoison, curePoison).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { bite } from '../src/poison.mjs';
import { loadGameModules } from '../shared/game-modules.mjs';
import { asClass } from './as-class.mjs';

test('poison: the game\'s sums', () => {
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes('const d = Math.max(1, Math.min(poison.left, Math.ceil(poison.left / 6)));'));
  assert.ok(page.includes('health.hp = Math.max(1, health.hp - d);   // poison alone never kills'));
  assert.ok(page.includes("if (element === 'earth' && dmg > 0 && Math.random() < 0.5) poisonPlayer(Math.max(3, Math.round(dmg / 3)));"));
  assert.ok(page.includes("if (f.kind === 'poison') poisonPlayer(8);"));
  assert.deepEqual([30, 12, 5, 1].map(bite), [5, 2, 1, 1]);
});

test('poison: an earth spell poisons, it bites every 2 s, never kills, and the Antidote cures it', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-poison-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  const random = Math.random;
  t.after(async () => { Math.random = random; await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 1000) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'spider', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'spider', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Venna', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character;
  // a fire spell doesn't poison; an earth one does, half the time
  Math.random = () => 0.1;
  ctx.emit('creature:hit', { session, dmg: 30, kind: 'fire', creature: { nid: 1 } });
  assert.equal(ctx.poison.left(session), 0);
  ctx.emit('creature:hit', { session, dmg: 30, kind: 'earth', creature: { nid: 1 } });
  Math.random = random;
  assert.equal(ctx.poison.left(session), 10, 'a third of the hit');
  await until('told', () => p.of('buff').some((m) => m.kind === 'poison' && m.secs > 0));
  assert.ok(p.of('sys').some((m) => /You are poisoned/.test(m.text)));
  // bites: never below 1 health
  c.hp = 3;
  await until('a bite', () => p.of('hit').some((m) => m.kind === 'poison'), 300);
  await until('worn down', () => ctx.poison.left(session) <= 7, 300);
  assert.ok(c.hp >= 1);
  ctx.poison.give(session, 40);
  await until('more bites', () => ctx.poison.left(session) < 40, 300);
  assert.equal(c.hp, 1, 'poison alone never kills');
  // the cure
  ctx.emit('player:cure', session);
  assert.equal(ctx.poison.left(session), 0);
  await until('cured', () => p.of('buff').some((m) => m.kind === 'poison' && m.secs === 0));
  assert.ok(p.of('sys').some((m) => /You feel better/.test(m.text)));
  // a poisonous creature's bite: half of those that draw blood, for the poison in its file
  const def = (k) => ctx.game['app/data/monsters.js'].MONSTERS[k];
  const biteBy = (d, roll, dmg = 40) => {
    ctx.emit('player:cure', session); c.hp = 100;
    Math.random = () => roll;
    ctx.emit('creature:hit', { session, dmg, kind: 'melee', creature: { nid: 1, def: d } });
    Math.random = random;
    return ctx.poison.left(session);
  };
  assert.equal(biteBy(def('Scorpion'), 0.1), 80);
  assert.equal(biteBy(def('Scorpion'), 0.6), 0, 'the other half');
  assert.equal(biteBy(def('Rat'), 0.1), 0, 'a rat is not poisonous');
  assert.equal(biteBy(def('Scorpion'), 0.1, 0), 0, 'a bite that misses');
  session.dead = true;
  assert.equal(biteBy(def('Scorpion'), 0.1), 0, 'the dead');
  session.dead = false;
  ws.close();
});

test('poison: the ten poisonous creatures, half their bites', () => {
  const G = loadGameModules().modules, { bitePoison } = G['app/sim/combat-rules.js'], { MONSTERS } = G['app/data/monsters.js'];
  const want = { 'Poison Spider': 30, 'Giant Spider': 160, Necromancer: 160, Wasp: 20, Snake: 15, Scorpion: 80, Centipede: 30, Tarantula: 40, Toad: 20, 'Swamp Troll': 1 };
  const got = {};
  for (const [k, def] of Object.entries(MONSTERS)) {
    const m = (def.attacks || []).find((a) => a.name === 'melee' && a.poison > 0);
    if (m) got[k] = m.poison;
  }
  assert.deepEqual(got, want);
  let n = 0; for (let i = 0; i < 4000; i++) if (bitePoison(MONSTERS['Poison Spider']) === 30) n++;
  assert.ok(n > 1800 && n < 2200, `${n} of 4000`);
  // single player's bite uses the same rule, after armour, shield and magic shield
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes('health.hp < before ? COMBAT_RULES.bitePoison(r.def) : 0'));
});
