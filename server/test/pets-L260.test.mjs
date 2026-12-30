// L260: a dead pet's body outlives the server being started again, lines call a pet by its own name, the button by the body,
// and where soul shards really come from.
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
import { loadGameModules } from '../shared/game-modules.mjs';
import { checkServer } from '../shared/protocol.mjs';

const G = loadGameModules().modules, K = G['app/data/capture.js'], SHARD = 5944, DEAD = 40140;

test('who is told to have soul shards really leaves them behind', () => {
  const { MONSTERS } = G['app/data/monsters.js'];
  const has = Object.keys(MONSTERS).filter((k) => (MONSTERS[k].loot || []).some((l) => l.id === SHARD));
  assert.ok(has.length);
  for (const kind of has) assert.match(K.SHARD_FROM, new RegExp(`\\b${kind}s\\b`, 'i'));
  assert.equal(K.SHARD_FROM.match(/\w+s\b/g).filter((w) => !/^(sometimes)$/i.test(w)).length, has.length, 'and nobody else');
});

test("a line calls a pet by its name, and the button by its body says what to do", () => {
  const wolf = { kind: 'Wolf' }, fang = { kind: 'Wolf', name: 'Fang' };
  assert.deepEqual([K.petWord(wolf), K.petWord(wolf, true), K.petWord(fang), K.petWord(fang, true)], ['your wolf', 'Your wolf', 'Fang', 'Fang']);
  assert.equal(K.petBodyLabel(wolf, true, 500), "Keep your wolf's soul in a soul shard");
  assert.equal(K.petBodyLabel(fang, false, 500), "Fang's body (needs a soul shard, 9 minutes left)");
  assert.equal(K.petBodyLabel(wolf, false, 40), "Your wolf's body (needs a soul shard, about a minute left)");
});

test("a dead pet's body still lies there after the server was started again", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-body-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.world.start_area = 'rookgaard'; config.database.file = path.join(dir, 'world.db');
  const errors = [], log = { info() {}, warn() {}, error(m, e) { errors.push(m); console.error(m, e); } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (what, fn) => { for (let i = 0; i < 300; i++) { const v = fn(); if (v) return v; await wait(20); } throw new Error('never happened: ' + what); };
  let server, characterId;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const start = async () => {
    server = await startServer({ config, areas: ['island', 'rookgaard'], log });
    const post = async (url, body, token) => (await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } })).json();
    const who = { account: 'anna', password: 'a long password' };
    if (!characterId) await post('/api/register', who);
    const { token } = await post('/api/login', who);
    characterId ??= (await post('/api/characters', { name: 'Anna', look: {} }, token)).character.id;
    const got = [], ws = new WebSocket(`ws://localhost:${server.port}/ws`), send = (m) => ws.send(JSON.stringify(m));
    ws.on('message', (d) => { const m = JSON.parse(d), r = checkServer(m); if (r && !r.ok) errors.push(r.error); got.push(m); });
    ws.on('open', () => send({ t: 'enter', token, characterId, protocol: 1, gameVersion: '0.7.374' }));
    await until('welcome', () => got.some((m) => m.t === 'welcome'));
    const { ctx } = server, s = ctx.players.get(characterId), C = ctx.creatures.get('rookgaard');
    s.motion.first = false;
    for (const q of C.slots) { for (const r of [...q.alive]) C.remove(r); q.alive = []; }
    C.slots.length = 0;
    const inv = () => inventoryOf(ctx, s);
    return { ctx, s, C, got, inv, send, said: (re) => until(String(re), () => got.some((m) => m.t === 'sys' && re.test(m.text))) };
  };
  let A = await start();
  const pet = (id, name) => ({ id, kind: 'Wolf', name, exp: 4200, skill: 14, tries: 0 });
  change(A.ctx, [A.s], () => { A.inv().L.pets = [pet('pfang', 'Fang'), pet('pgone', 'Shade')]; A.inv().changed(); });
  const here = (id) => [...A.C.sim.petsHere].find((r) => r.petRec.id === id);
  await until('two wolves', () => here('pfang') && here('pgone'));
  for (const id of ['pfang', 'pgone']) { const r = here(id); A.C.sim.hit(r, 9999, r.x, r.z, { blockArmor: false }); }
  await A.said(/^Fang died\. .*Only a soul shard.* sometimes leave one behind\.$|^Fang died\. Only a soul shard.* sometimes leave one behind\.$/);
  assert.deepEqual(A.inv().L.petBodies.map((b) => b.rec.name).sort(), ['Fang', 'Shade']);
  change(A.ctx, [A.s], () => { A.inv().L.petBodies.find((b) => b.rec.name === 'Shade').until = Date.now() - 1; A.inv().changed(); });   // this one's time is up meanwhile
  const at = A.inv().L.petBodies.find((b) => b.rec.name === 'Fang');
  await server.stop();

  A = await start();
  const body = await until('its body', () => A.got.find((m) => m.t === 'soul'));
  assert.deepEqual([body.id, body.kind, body.name], ['pfang', 'Wolf', 'Fang']);
  assert.ok(Math.abs(body.x - at.x) < 0.01 && Math.abs(body.z - at.z) < 0.01 && body.secs > 500 && body.secs <= 600);
  await A.said(/^Shade's body has crumbled away\. Its soul is gone\.$/);
  assert.equal(A.got.filter((m) => m.t === 'soul').length, 1);
  Object.assign(A.s.pos, { x: at.x, y: at.y, z: at.z });
  change(A.ctx, [A.s], () => { A.inv().L.equip.pack = 1988; A.inv().give(SHARD, 1); });
  A.send({ t: 'inv', op: 'use', from: `bag:${A.inv().bagIndex(SHARD)}`, item: SHARD });
  await A.said(/^You seal Fang's soul in the soul shard/);
  assert.ok(A.inv().bagIndex(DEAD) >= 0);
  assert.deepEqual([A.inv().L.deadShards.map((r) => [r.name, r.exp]), A.inv().L.petBodies], [[['Fang', 4200]], []], 'one soul, and no body left to take it from again');
  const talk = change(A.ctx, [A.s], () => A.ctx.npcInfo(A.s, 'Necromancer Mortis', 'necro-revive'));
  assert.match(talk.text, /^Fang, level 8\. .* 2,600 gold/);
  assert.deepEqual(errors, []);
});
