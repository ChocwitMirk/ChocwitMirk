// "A Home of Your Own" on the server: the chapters through the game's talk, the chart's guardian and chest, the camps,
// the lighthouse, Old Hester's tasks and the house chest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { inventoryOf, change } from '../src/inventory.mjs';
import { HQ, HQ_NPCS, HQ_CAMPS, HQ_CHART, HQ_LIGHT, HQ_CAVE, HQ_HOUSE_CHEST, hqState } from '../src/hq.mjs';
import { place } from '../src/players.mjs';
import { npcsIn } from '../src/npcs.mjs';
import { asClass } from './as-class.mjs';

test('the game has the same home island quest', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  assert.ok(page.includes(`var HQ = { lvl: [${HQ.lvl.join(', ')}], deed: ${HQ.deed}, missions: ${HQ.missions} };`), 'HQ');
  for (const [area, name, x, z] of HQ_NPCS) assert.ok(page.includes(`['${area}', '${name}', ${x}, ${z},`), name);
  assert.ok(page.includes(`var HQ_CHART = { x: ${HQ_CHART.x}, z: ${HQ_CHART.z}, y: ${HQ_CHART.y}, boss: '${HQ_CHART.boss}', bx: ${HQ_CHART.bx}, bz: ${HQ_CHART.bz} };`), 'HQ_CHART');
  assert.ok(page.includes(`var HQ_LIGHT = { x: ${HQ_LIGHT.x}, z: ${HQ_LIGHT.z} };`), 'HQ_LIGHT');
  assert.ok(page.includes(`var HQ_HOUSE_CHEST = { x: ${HQ_HOUSE_CHEST.x}, z: ${HQ_HOUSE_CHEST.z} };`), 'HQ_HOUSE_CHEST');
  assert.ok(page.includes(`guards: [${HQ_CAVE.guards.map((g) => `['${g[0]}', ${g.slice(1).join(', ')}]`).join(', ')}]`), 'HQ_CAVE');
  for (const c of HQ_CAMPS) assert.ok(page.includes(`['${c[0]}', ${c[1].includes("'") ? JSON.stringify(c[1]) : `'${c[1]}'`}, [${c[2].map(([k, n]) => `['${k}', ${n}]`).join(', ')}], ${c[3]}, ${c[4]}]`), c[0]);
});

test('a home of your own, chapter by chapter', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-hq-'));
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
  await post('/api/register', { account: 'settler', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'settler', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Hestia', look: {} }, token), 'knight');
  await post('/api/register', { account: 'helper', password: 'a long password' });
  const { token: token2 } = await post('/api/login', { account: 'helper', password: 'a long password' });
  const ada = asClass(server.ctx, await post('/api/characters', { name: 'Ada', look: {} }, token2), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], inv = inventoryOf(ctx, session), s = () => hqState(inv);
  const ask = (name, topic) => ctx.npcInfo(session, name, topic);
  const sys = (re) => p.of('sys').some((m) => re.test(m.text));

  // the people stand where the game puts them
  for (const [area, name] of HQ_NPCS) assert.ok(npcsIn(ctx, area).has(name), name);
  assert.equal(ask('Captain Seahorse', 'nonsense'), null, 'other topics still fall through');

  // chapter 1 needs level 10
  assert.match(ask('Registrar Quill', 'hq-reg').text, /level 10/);
  const { levelFor } = ctx.game['app/game/inventory.js'];
  const expAt = (n) => { let e = 0; while (levelFor(e) < n) e += 100; return e; };
  const toLevel = (n) => change(ctx, [session], () => { inv.L.exp = expAt(n); inv.changed(); });
  toLevel(10);
  assert.ok(ask('Registrar Quill', 'hq-reg').ask);
  ask('Registrar Quill', 'hq-reg-yes');
  assert.equal(s().step, 1);
  // chapter 2: level 15, 2 missions, the trial, 5,000 gold
  assert.match(ask('Registrar Quill', 'hq-reg').text, /Not yet/);
  toLevel(15);
  change(ctx, [session], () => { inv.data.kitno = { ...(inv.data.kitno || {}), m: 2 }; (inv.data.train ||= {}).q = 'done'; inv.addGold?.(6000) ?? inv.give(2152, 60); inv.changed(); });
  assert.ok(ask('Registrar Quill', 'hq-reg').ask, 'record in order');
  const g0 = inv.gold;
  ask('Registrar Quill', 'hq-reg-yes');
  assert.equal(s().step, 2);
  assert.equal(inv.gold, g0 - HQ.deed);
  // chapter 3: Gully, level 20, the chart
  toLevel(20);
  ask('First Mate Gully', 'hq-gully-yes');
  assert.equal(s().step, 3);
  const chartAt = ctx.world.standSpot('newisland', HQ_CHART.x, HQ_CHART.z, { y: HQ_CHART.y + 0.3, keepY: true, inCave: true, allowRoof: true, maxR: 6 });
  place(ctx, session, { area: 'newisland', ...chartAt });
  const C = ctx.creatures.get('newisland');
  const boss = await until('the guardian wakes', () => C.all.find((r) => r.hqBoss === session.character.id));
  assert.equal(boss.def.name, 'Giant Spider');
  // CM: "so they are not instantly killed": its nest is well away from the chest, and it doesn't come for you there
  assert.ok(Math.hypot(boss.x - chartAt.x, boss.z - chartAt.z) > 20);
  await until('three seconds', ((t0) => () => ctx.tick.now - t0 > 3000)(ctx.tick.now));
  assert.ok(!boss.aggro && Math.hypot(boss.x - session.pos.x, boss.z - session.pos.z) > 15, 'it stays in its nest');
  p.send({ t: 'hq', act: 'chart' });
  await until('the chart, with the spider alive', () => s().chart);
  // a friend who isn't on this quest comes along and gives the last blows, here and in the camps: it counts for her all the same
  const ws2 = new WebSocket(`ws://localhost:${server.port}/ws`);
  ws2.on('open', () => ws2.send(JSON.stringify({ t: 'enter', token: token2, characterId: ada.character.id, protocol: 1, gameVersion: '0.7.374' })));
  const friend = await until('her friend', () => [...ctx.players.values()].find((q) => q.character?.id === ada.character.id));
  ctx.emit('creature:death', boss, friend);
  assert.ok(!s().boss, 'not from another island');
  place(ctx, friend, { area: 'newisland', ...chartAt });
  ctx.emit('creature:death', boss, friend);
  assert.ok(s().boss, 'killing it still counts');
  ask('First Mate Gully', 'hq-gully');
  assert.equal(s().step, 4);
  // chapter 4: level 25, sail, the camps, the lighthouse
  assert.match(ask('First Mate Gully', 'hq-sail').text, /Come back at level 25|You're ready/);
  toLevel(25);
  assert.ok(ask('First Mate Gully', 'hq-sail').ask);
  ask('First Mate Gully', 'hq-sail-yes');
  await until('he sails you over', () => session.area === 'homestead', 200);
  const H = ctx.creatures.get('homestead');
  const camp = await until('the camps wake', () => { const l = H.all.filter((r) => r.hqFor === session.character.id && r.hqCamp !== 'cave'); return l.length === 8 && l; });
  place(ctx, session, { area: 'homestead', ...ctx.world.standSpot('homestead', HQ_LIGHT.x, HQ_LIGHT.z, { maxR: 5 }) });
  p.send({ t: 'hq', act: 'light' });
  await until('clear it first', () => sys(/Clear the island first/));
  place(ctx, friend, { area: 'homestead', ...ctx.world.standSpot('homestead', HQ_LIGHT.x, HQ_LIGHT.z, { maxR: 5 }) });
  // L234: her friend's own creatures count for her too: what is left of hers goes with the last one, on an island that is called clear
  const extra = camp[0], as = { dead: false, hqFor: session.character.id, hqCamp: extra.hqCamp, def: extra.def };
  camp.slice(1).forEach((r, i) => { r.dead = true; ctx.emit('creature:death', r, i % 2 ? friend : session); });
  assert.deepEqual(hqState(inventoryOf(ctx, friend)).camps, {}, 'and not for her friend, who is at another chapter');
  assert.ok(H.all.includes(extra) && !extra.dead);
  ctx.emit('creature:death', { ...as, dead: true }, friend);
  await until('clear', () => sys(/The island is clear/));
  await until('nobody is left', () => !H.all.includes(extra));
  p.send({ t: 'hq', act: 'light' });
  await until('lit', () => s().step === 5);
  assert.ok(s().lit);
  // chapter 5: Hester counts this character's own building and crops
  assert.match(ask('Old Hester', 'hq-care').text, /a foundation 0\/1/);
  const pieces = ctx.buildings.pieces('homestead'), me = session.character.id;
  const fake = ['foundation', 'wall', 'wall', 'window', 'door', 'bed'].map((kind, i) => ({ id: 9e6 + i, kind, owner: me, x: 0, z: 0 }));
  pieces.push(...fake);
  const list0 = ctx.crops.list;
  ctx.crops.list = () => [1, 2, 3, 4].map((i) => ({ id: i, crop: 1, owner: me }));
  assert.match(ask('Old Hester', 'hq-care').text, /put down roots/);
  ctx.crops.list = list0;
  pieces.splice(pieces.length - fake.length, fake.length);
  assert.equal(s().step, 6);
  // the house chest is a depot for you
  const home = ctx.world.standSpot('homestead', HQ_HOUSE_CHEST.x, HQ_HOUSE_CHEST.z, { maxR: 4 });
  place(ctx, session, { area: 'homestead', ...home });
  assert.ok(ctx.homeChest(session, 2.6));
  // the lighthouse cave's chest: its guards first
  const cave = ctx.world.standSpot('homestead', HQ_CAVE.x, HQ_CAVE.z, { y: HQ_CAVE.y + 0.3, keepY: true, inCave: true, allowRoof: true, maxR: 4 });
  place(ctx, session, { area: 'homestead', ...cave });
  const guards = await until('the cave guards wake', () => { const l = H.all.filter((r) => r.hqFor === me && r.hqCamp === 'cave'); return l.length === 5 && l; });
  p.send({ t: 'hq', act: 'cave' });
  await until('guards first', () => sys(/creatures in the cave first/));
  for (const r of guards) H.remove(r);
  p.send({ t: 'hq', act: 'cave' });
  await until('the keeper\'s chest', () => s().cave);
  assert.ok(ctx.db.characters.byId(me).data.inv.legends.knight.homeQuest.cave, 'saved');
  ws.close(); ws2.close();
});
