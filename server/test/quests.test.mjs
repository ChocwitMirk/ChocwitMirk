// Quests and the skill tree on the server: Grizzly Adams' mission counts kills and pays out; stars need ability points.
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
import { kitnoOf, missionsDone, missionReward } from '../src/quests.mjs';
import { npcsIn } from '../src/npcs.mjs';
import { place, checkMove } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

test('missions and the skill tree', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-quests-'));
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
  await post('/api/register', { account: 'hunter', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'hunter', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Artemis', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], inv = inventoryOf(ctx, session);
  const sys = (re) => p.of('sys').some((m) => re.test(m.text));

  // the skill tree: no points, no star; a point, a star
  p.send({ t: 'star', id: 'stride' });
  await until('refused', () => sys(/ability point/i));
  change(ctx, [session], () => { inv.data.treePoints = 1; inv.changed(); });
  p.send({ t: 'star', id: 'stride' });
  await until('learned', () => sys(/You learned Trail Stride/));
  assert.ok(inv.data.constellation.includes('stride'));
  assert.ok(inv.perks.stride > 0, 'the perk works at once');
  assert.ok(ctx.db.characters.byId(session.character.id).data.inv.constellation.includes('stride'), 'and is saved');

  // a level point goes into the attack skill (L26), and the answer says what it answers
  const base = { points: inv.L.points, skill: inv.L.attackSkill || 0 };
  change(ctx, [session], () => { inv.L.points = 1; inv.changed(); });
  p.send({ t: 'point' });
  await until('spent', () => sys(/^Attack skill /));
  assert.deepEqual([inv.L.points, inv.L.attackSkill], [0, base.skill + 1]);
  assert.equal(ctx.db.characters.byId(session.character.id).data.inv.legends.knight.attackSkill, base.skill + 1, 'and is saved');
  p.send({ t: 'point' });
  await until('no more', () => sys(/^No skill points/));
  assert.equal(inv.L.attackSkill, base.skill + 1);
  assert.equal(p.of('sys').find((m) => /You learned/.test(m.text)).re, 'star');
  assert.equal(p.of('sys').find((m) => /^Attack skill/.test(m.text)).re, 'point');
  session.send({ t: 'sys', kind: 'info', text: 'bertil joined the game.' });
  await until('told', () => sys(/bertil/));
  assert.equal(p.of('sys').find((m) => /bertil/.test(m.text)).re, undefined, 'news is no answer');

  // Grizzly Adams' first mission: 10 rats and 5 spiders, counted when you kill them
  const k0 = kitnoOf(ctx, session), first = k0.mission;
  const [[prey1, n1], [prey2, n2]] = k0.mission.kill;
  const { PREY } = ctx.game['app/game/kitno.js'];
  // talk to Grizzly Adams on the new island: hi, mission, yes
  const g = npcsIn(ctx, 'newisland').get('Grizzly Adams');
  place(ctx, session, { area: 'newisland', x: g.x + 1, y: g.y, z: g.z });
  const said = () => p.of('npcsay').map((m) => m.text).join(' | ');
  for (const say of ['hi', 'mission', 'yes']) { p.send({ t: 'npc', npc: 'Grizzly Adams', say }); await new Promise((r) => setTimeout(r, 300)); }
  await until('the mission is taken', () => /come back when you killed them/i.test(said()));
  assert.ok(kitnoOf(ctx, session).s.active, 'the mission is on');
  for (let i = 0; i < n1; i++) ctx.emit('creature:death', { def: { name: PREY[prey1].names[0] } }, session);
  for (let i = 0; i < n2; i++) ctx.emit('creature:death', { def: { name: PREY[prey2].names[0] } }, session);
  await until('progress told', () => sys(/^Mission: /));
  const k = kitnoOf(ctx, session);
  assert.ok(k.done(), 'the mission is done');
  // and Grizzly pays: the game's talk says yes and the reward comes
  const gold0 = inv.gold, exp0 = inv.L.exp;
  const reward = { exp: first.exp, gold: first.gold };
  for (const say of ['mission', 'yes']) { p.send({ t: 'npc', npc: 'Grizzly Adams', say }); await new Promise((r) => setTimeout(r, 300)); }
  await until('paid', () => sys(/Mission reward/));
  assert.ok(/here is your reward/i.test(said()));
  assert.deepEqual(p.of('npcsay').find((m) => /^I have a mission/.test(m.text)).voice.slice(0, 2), ['grizzly_mission_kill', 'grizzly_ten'], 'F227: his recorded words come along');
  assert.deepEqual(p.of('npcsay').at(-1).voice, ['grizzly_reward']);
  assert.equal(inv.L.exp, exp0 + reward.exp);
  assert.equal(inv.gold, gold0 + reward.gold);
  void missionReward;
  // what the page needs to show it, and the calling card: 15 creatures, and the design they picked
  const told = () => Object.assign({}, ...p.of('invset').map((m) => m.slots.shared || {}));
  await until('the page is told', () => told().kitno?.m === 1);
  assert.deepEqual(told().card, { k: n1 + n2, p: 0, d: 'driftwood' });
  p.send({ t: 'card', d: 'hunter' });
  await until('the design is kept', () => told().card.d === 'hunter');
  assert.equal(ctx.db.characters.byId(session.character.id).data.inv.card.k, n1 + n2, 'saved with the character');
  assert.equal(missionsDone(ctx, session), 1, 'one mission done: one more ability point');
  assert.equal(ctx.game['app/data/constellation.js'].questPointBalance(inv.data, missionsDone(ctx, session)), 1);
  // F215: after the fifth the next one waits for level 25, and the page hears which ones are finished
  const { expForLevel } = ctx.game['app/game/inventory.js'], sayTo = async (...words) => { for (const say of words) { p.send({ t: 'npc', npc: 'Grizzly Adams', say }); await new Promise((r) => setTimeout(r, 300)); } };
  change(ctx, [session], () => { inv.data.kitno = { m: 5, active: false, count: {} }; inv.L.exp = expForLevel(24); inv.changed(); });
  await sayTo('hi', 'mission', 'yes'); await until('too low', () => /my next mission is for level 25, and you are level 24/.test(said())); assert.equal(inv.data.kitno.active, false);
  change(ctx, [session], () => { inv.L.exp = expForLevel(25); inv.changed(); });
  await sayTo('mission', 'yes'); await until('taken', () => inv.data.kitno.on === 'tarantula');
  for (let i = 0; i < 21; i++) ctx.emit('creature:death', { def: { name: 'Tarantula' } }, session);
  for (let i = 0; i < 10; i++) ctx.emit('creature:death', { def: { name: 'Carrion Worm' } }, session);
  await sayTo('mission', 'yes'); await until('paid', () => told().kitno?.did?.includes('tarantula')); assert.deepEqual([inv.data.kitno.m, inv.L.exp], [6, expForLevel(25) + 10000]);
  void npcsIn;

  // Professor Nullius' MIRN ring: the quest, the ring, 90% less magic while it's worn and charged, and the charge runs down
  const M = ctx.game['app/game/mirn.js'], ask = (topic) => ctx.npcInfo(session, 'Professor Nullius', topic);
  assert.ok(ask('mirn').ask, 'he offers the quest');
  assert.equal(ctx.npcInfo(session, 'Captain Seahorse', 'nonsense'), null, 'other NPCs still fall through');
  ask('mirn-yes');
  assert.match(ask('mirn').text, /Still waiting/);
  change(ctx, [session], () => { for (const [id, n] of M.MIRN_QUEST) inv.give(id, n); });
  assert.match(ask('mirn').text, /MIRN ring/);
  assert.ok(inv.L.bag.includes(M.MIRN) || inv.data.chest.includes(M.MIRN), 'the ring is given');
  assert.equal(M.mirnState(inv.L).left, M.MIRN_FULL);
  const { mirnCut } = await import('../src/quests.mjs');
  assert.equal(mirnCut(ctx, session, 100, 'fire'), 100, 'not worn: full damage');
  change(ctx, [session], () => { inv.L.equip.ring = M.MIRN; const i = inv.L.bag.indexOf(M.MIRN); if (i >= 0) inv.L.bag.splice(i, 1); inv.changed(); });
  assert.equal(mirnCut(ctx, session, 100, 'fire'), 10, 'worn: 90% less magic');
  assert.equal(mirnCut(ctx, session, 100, 'physical'), 100, 'not blows');
  await until('the charge runs down', () => M.mirnState(inv.L).left < M.MIRN_FULL);
  const ring = () => p.got.filter((m) => m.t === 'sys' && /MIRN ring is/.test(m.text)).map((m) => m.text.replace(/[:.].*/, ''));
  change(ctx, [session], () => { inv.L.mirn.left = 600.2; inv.changed(); });
  await until('it runs low', () => ring().length);
  change(ctx, [session], () => { inv.L.mirn.left = 0.3; inv.changed(); });
  await until('it is empty', () => ring().length > 1);
  assert.deepEqual(ring(), ['Your MIRN ring is running low', 'Your MIRN ring is drained'], 'each said once');

  // the voyage supplies: Captain Seahorse's boat to the Hunting Island needs 3 rats on the starter island and 5 meat
  const W = ctx.world, { HUNT_PORT } = ctx.game['app/sim/island.js'];
  const { x, y, z } = W.get('island').jumps.find((j) => j.boat === 'hunt').a, dock = { x, y, z },   // at his helm, not at the map's marker
    hunt = W.standSpot('island', HUNT_PORT.arrive.x, HUNT_PORT.arrive.z, { y: 1.2 });
  const sail = () => { place(ctx, session, { area: 'island', ...dock }); session.motion.at = Date.now() - 100; return checkMove(ctx, session, { area: 'island', ...hunt, yaw: 0 }, Date.now()); };
  assert.deepEqual(ctx.npcInfo(session, 'Captain Seahorse', 'supplies'), { ask: false, text: 'Before your first trip I need supplies: kill 3 rats (0/3) and bring me 5 pieces of meat (0/5). Rats drop meat when you loot them. ' + ctx.game['app/sim/island.js'].RAT_HINT });
  const start = W.spawnPoint('island'), land = W.get('island').world;   // L29: a new hero faces the island, not the sea
  for (const d of [4, 10, 20, 40]) assert.ok(land._hf(start.x + Math.sin(start.yaw) * d, start.z + Math.cos(start.yaw) * d) > 0, `dry land ${d} m ahead`);
  const { Controller } = ctx.game['app/sim/controller.js'], { MOVE } = ctx.game['app/sim/config.js'], walker = new Controller(land, MOVE);   // L29: the sea says why you stop
  const walk = (angle, secs) => { let told = 0; walker.reset(start, angle); for (let k = 0; k < secs * 60; k++) { walker.step({ moveX: Math.sin(angle), moveZ: Math.cos(angle) }, 1 / 60); told += walker.events.some((e) => e.type === 'seaEdge'); } return told; };
  assert.ok(walk(Math.PI, 12) > 60, 'held back by the deep water, and told so'); assert.equal(walk(start.yaw, 5), 0, 'nothing on land');
  assert.equal(sail(), 'boat', 'no supplies, no trip');
  await until('he says why', () => sys(/kill 3 rats/));
  place(ctx, session, { area: 'island', ...dock });
  const rat = (nid) => ({ nid, def: { name: 'Rat', loot: [] } });
  for (let i = 0; i < 4; i++) { const r = rat(9000 + i); ctx.emit('creature:loot', r, session, r.loot = []); assert.deepEqual(r.loot, [{ id: 2666, n: 2 }], 'a voyage rat has meat'); ctx.emit('creature:death', r, session); }
  assert.equal(inv.data.voyageQuest.rats, 3, 'three count');
  assert.doesNotMatch(ctx.npcInfo(session, 'Captain Seahorse', 'supplies').text, /sewer/, 'no more rats needed');
  change(ctx, [session], () => { inv.give(2666, 6); });
  assert.match(ctx.npcInfo(session, 'Captain Seahorse', 'supplies').text, /You have everything/);
  assert.equal(sail(), null, 'now he sails');
  assert.ok(inv.data.voyageQuest.completed);
  assert.equal(inv.count(2666), 1, 'five meat taken');
  assert.equal(sail(), null, 'and sails any time after');
  ws.close();
});

test('the calling card goes by your highest level, whatever class you play', () => {   // F205: back as a level 8 human, the Legend card was gone, and every switch to the Knight "unlocked" it again
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  const line = (start) => { const i = page.indexOf(start); assert.ok(i > 0, start); return page.slice(i, page.indexOf('\n', i)); };
  const inv = { level: 8, data: { legends: { none: { exp: 8 }, knight: { exp: 40 } } } };
  const stats = new Function('inv', 'levelFor', 'allowedClass', 'cardData', 'questsDone', line('function maxLevel()') + line('function cardStats()') + 'return cardStats();');
  const lv = () => stats(inv, (exp) => exp, () => true, () => ({}), () => 0).lv;
  assert.equal(lv(), 40); inv.level = 41; assert.equal(lv(), 41);
});
