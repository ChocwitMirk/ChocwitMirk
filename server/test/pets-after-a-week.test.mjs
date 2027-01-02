// M42: pets after a week away. Who was ridden, told to stay or left on another island is where it was, once, and the game says where.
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
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { checkServer } from '../shared/protocol.mjs';



test('online: three pets after a week, one ridden, one told to stay, one left on another island', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-body-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.world.start_area = 'rookgaard'; config.database.file = path.join(dir, 'world.db');
  const errors = [], log = { info() {}, warn() {}, error(m, e) { errors.push(m); console.error(m, e); } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (what, fn) => { for (let i = 0; i < 300; i++) { const v = fn(); if (v) return v; await wait(20); } throw new Error('never happened: ' + what); };
  let server, characterId;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const start = async (running) => {
    if (!running) server = await startServer({ config, areas: ['island', 'rookgaard'], log });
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
    return { ctx, s, C, got, inv, send, close: () => ws.close(), said: (re) => until(String(re), () => got.some((m) => m.t === 'sys' && re.test(m.text))) };
  };
  const DAY = 864e5, real = Date.now; t.after(() => { Date.now = real; });
  let A = await start(); const P = { ...A.s.pos };
  const pet = (id, kind, name, cmd) => ({ id, kind, name, exp: 4200, skill: 14, tries: 0, ...(cmd && { cmd: { combat: 'neutral', dist: 1, wander: 10, group: '', ...cmd } }) });
  change(A.ctx, [A.s], () => { A.inv().L.pets = [pet('p1', 'Wolf', 'Fang'), pet('p2', 'Bear', 'Bo', { move: 'stay', stay: { area: 'rookgaard', x: P.x + 3, y: P.y, z: P.z } }), pet('p3', 'Sheep', 'Wool', { move: 'stay', stay: { area: 'island', x: 0, y: 3, z: 0 } })]; A.inv().changed(); });
  const list = () => [...A.C.sim.petsHere], here = (id) => list().find((r) => r.petRec.id === id);
  const fang = await until('the wolf and the bear', () => here('p2') && here('p1'));
  Object.assign(A.s.pos, { x: fang.x, y: fang.y, z: fang.z }); A.send({ t: 'pet', op: 'ride', nid: fang.nid }); await until('in the saddle', () => here('p1').ridden);
  const before = JSON.parse(JSON.stringify(A.inv().L.pets)), bear = { x: here('p2').x, z: here('p2').z };
  const check = async () => {
    await until('both again', () => here('p1') && here('p2')); await wait(300);
    assert.deepEqual(list().map((r) => r.petRec.name).sort(), ['Bo', 'Fang'], 'nobody doubled, nobody gone');
    assert.ok(!here('p1').ridden); assert.ok(Math.hypot(here('p1').x - A.s.pos.x, here('p1').z - A.s.pos.z) < 6, 'the mount stands beside you');
    assert.ok(Math.hypot(here('p2').x - bear.x, here('p2').z - bear.z) < 4, 'who was told to stay is there');
    for (const r of list()) { assert.equal(r.hp, r.maxHp); assert.ok(!r.dead); }
    assert.deepEqual(A.inv().L.pets.map(({ id, kind, name, exp, skill, cmd }) => [id, kind, name, exp, skill, cmd?.move, cmd?.stay?.area]), before.map(({ id, kind, name, exp, skill, cmd }) => [id, kind, name, exp, skill, cmd?.move, cmd?.stay?.area]));
  };
  // the server ran on meanwhile
  A.close(); await until('signed out', () => !A.ctx.players.has(characterId) || A.ctx.players.get(characterId).asleep); await wait(200); assert.equal(list().length, 0, 'they are not left behind');
  Date.now = () => real() + 7 * DAY; A = await start(true); await check();
  // and once it was started again
  await server.stop(); Date.now = () => real() + 14 * DAY; A = await start(); await check();
  assert.deepEqual(errors, []);
});

const page = fs.readFileSync(GAME_PAGE, 'utf8'), cut = (a, b) => page.slice(page.indexOf(a), page.indexOf(b, page.indexOf(a)));

test('alone: bodies that crumbled meanwhile are told together, once you can see the place', async () => {
  const code = cut('function petBodyGone(rec) {', 'let petsSpawning = false;'), run = async (names) => {
    const now = Date.now(), inv = { L: { petBodies: [...names.map((name, i) => ({ rec: { id: 'g' + i, name, kind: 'Wolf' }, area: 'here', until: now - 1 })), { rec: { id: 'x', kind: 'Bear' }, area: 'elsewhere', until: now + 1e5 }] }, save() {} }, said = [];
    await new Function('inv', 'hud', 'petWord', 'listOf', 'ONLINE', 'areaKey', 'creatures', 'world', 'corpses', 'PET', `${code}; return petBodies();`)(inv, { toastIn: (m) => said.push(m) }, (r) => r.name, (a) => a.join(' and '), false, 'here', { list: [] }, {}, {}, { bodySecs: 600 });
    assert.deepEqual(inv.L.petBodies.map((b) => b.rec.id), ['x'], 'the one with time left stays'); return said;
  };
  assert.deepEqual(await run(['Fang', 'Shade']), ['While you were away the bodies of Fang and Shade crumbled away. Their souls are gone.']);
  assert.deepEqual(await run(['Fang']), ["Fang's body has crumbled away. Its soul is gone."]); assert.deepEqual(await run([]), []);
});

test('the backpack names the pets you left on another island', () => {
  const line = cut('invUI.petsAway = () => ', ';   // M42'), invUI = {};
  new Function('invUI', 'petList', 'petHere', 'petLabel', 'petSpot', 'AREAS', line)(invUI, () => [{ name: 'Bo', at: 'newisland' }, { name: 'Fang' }, { name: 'Odd', at: 'gone' }], (r) => !r.at, (r) => r.name, (r) => ({ area: r.at }), { newisland: { name: 'Kyra' } });
  assert.deepEqual(invUI.petsAway(), ['Bo on Kyra', 'Odd on another island']);
});
