// S56: disguises the others can see. Shapeshift (and the chameleon rune) let you send `dis`; the server tells everyone
// who sees you, again every few seconds, and that it's over when it ends.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';
import { place } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

test('a shapeshift shows to the others while it lasts, and only after the spell', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-disguise-'));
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
  const until = async (what, fn) => { for (let i = 0; i < 200; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  async function account(name, character) {
    await post('/api/register', { account: name, password: 'a long password' });
    const { token } = await post('/api/login', { account: name, password: 'a long password' });
    const made = asClass(server.ctx, await post('/api/characters', { name: character, look: {} }, token), 'sorcerer');
    return async () => {
      const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], closed: false, send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
      ws.on('message', (d) => p.got.push(JSON.parse(d)));
      ws.on('close', () => { p.closed = true; });
      ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.371' }));
      p.welcome = await until('welcome', () => p.of('welcome')[0]);
      return p;
    };
  }
  const joinA = await account('first', 'Anna'), joinB = await account('second', 'Bertil');
  const a = await joinA(), b = await joinB();
  await until('they see each other', () => a.of('join').some((m) => m.name === 'Bertil'));
  const { ctx } = server, A = [...ctx.players.values()].find((s) => s.character.name === 'Anna'), sys = (re) => a.of('sys').some((m) => re.test(m.text));
  const wolf = { k: 'l', n: 'Wolf' };
  a.send({ t: 'dis', d: wolf });
  await until('not without the spell', () => sys(/Cast Shapeshift/));
  const inv = inventoryOf(ctx, A);
  change(ctx, [A], () => { inv.L.exp = 1e6; inv.changed(); });
  A.character.level = inv.level; A.character.mana = 1000;
  const spell = Object.entries(ctx.game['app/data/spells.js'].SPELLS).find(([, s]) => s.utility === 'shapeshift')[0];
  a.send({ t: 'cast', spell });
  await until('cast', () => a.of('buff').some((m) => m.kind === 'shapeshift'));
  a.send({ t: 'dis', d: { k: 'l', n: 'Not A Creature' } });
  await until('no such creature', () => sys(/can't turn into that/));
  a.send({ t: 'dis', d: { k: 'l', n: 'constructor' } });
  await until('nor that', () => a.of('sys').filter((m) => /can't turn into that/.test(m.text)).length === 2);
  a.send({ t: 'dis', d: { ...wolf, more: 'things' } });
  const seen = await until('Bertil sees a wolf', () => b.of('dis').find((m) => m.id === A.character.id && m.d));
  assert.deepEqual(seen.d, wolf);
  assert.ok(seen.l <= 30 && seen.l >= 29);
  // it ends on time (here: at once) and Bertil hears so
  A.disguise.until = Date.now();
  await until('over', () => b.of('dis').some((m) => m.id === A.character.id && m.d === null));
  a.send({ t: 'dis', d: wolf });
  await until('once per spell', () => a.of('sys').filter((m) => /Cast Shapeshift/.test(m.text)).length === 2);
});
