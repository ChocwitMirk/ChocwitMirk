// S65: a held snowball is thrown online (no harm, a distance try on a hit), and `shoot` throws or shoots at nothing: one
// stone, snowball or arrow used up.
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

test('snowballs: thrown at a creature they do no harm and train distance; shoot uses one up', async (t) => {
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  // the game's own rule (one distance try, no harm), and what it sends online
  assert.ok(page.includes("function snowballHit() { const up = inv.addSkillTry('distance', 1);") && page.includes('const SNOWBALL = 2111;'));
  assert.ok(page.includes("snowballHit = (c) => net.attack(c, 'ranged', 'stoneThrow', drawnTo());") && page.includes("shotAtNothing = (move, at) => net.request({ t: 'shoot', move, "));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-snow-'));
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
  const until = async (what, fn, n = 1000) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'thrower', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'thrower', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Flake', look: {} }, token), 'paladin');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], inv = inventoryOf(ctx, session), P = session.pos;
  change(ctx, [session], () => { inv.give(2111, 5); inv.L.equip.weapon = 2111; inv.changed(); });
  assert.equal(inv.equipped('weapon')?.id, 2111, 'holding a snowball');
  const C = ctx.creatures.get(session.area), rat = C.add('Rat', P.x + 3, P.z, 0, P.y);
  assert.ok(rat, 'a rat');
  const hp = rat.hp, tries = () => `${inv.L.skills.distance}:${inv.L.tries?.distance || 0}`;
  const before = tries();
  p.send({ t: 'attack', target: { nid: rat.nid }, kind: 'ranged', move: 'stoneThrow' });
  await until('thrown', () => p.of('hit').some((m) => m.kind === 'snowball'));
  assert.equal(rat.hp, hp, 'no harm');
  assert.equal(inv.count(2111), 4, 'one used up');
  assert.notEqual(tries(), before, 'a distance try');
  assert.ok(!p.of('sys').some((m) => /small stones/.test(m.text)));
  // at nothing: one more used up, nothing hit
  await new Promise((r) => setTimeout(r, 1500));
  p.send({ t: 'shoot', move: 'stoneThrow' });
  await until('used', () => inv.count(2111) === 3);
  // small stones when no snowball is held
  change(ctx, [session], () => { delete inv.L.equip.weapon; inv.give(1294, 2); inv.changed(); });
  await new Promise((r) => setTimeout(r, 1500));
  p.send({ t: 'shoot', move: 'stoneThrow' });
  await until('a stone', () => inv.count(1294) === 1);
  assert.equal(inv.count(2111), 3);
  ws.close();
});
