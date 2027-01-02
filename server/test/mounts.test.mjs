// L8: every mount and every creature a net can hold, on the server; what is kept after a new login and a class change;
// and the creatures you convinced or raised.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { asClass } from './as-class.mjs';

const { place } = await import('../src/players.mjs');

test('catching, taming and riding every kind, and keeping them', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-druid-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', 'rookgaard'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'druid', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'druid', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Petra', look: {} }, token), 'druid');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.429' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character, inv = inventoryOf(ctx, session), C = ctx.creatures.get(welcome.area), P = session.pos;
  const { CATCHABLE, NET, SOUL_SHARD, MAX_FOLLOWERS } = ctx.game['app/data/capture.js'], { MONSTERS } = ctx.game['app/data/monsters.js'], { expForLevel, itemById } = ctx.game['app/game/inventory.js'];
  const { MOUNTS } = await import('../src/pets.mjs'), { becomeClass, classChanged, inventoryOf: invOf } = await import('../src/inventory.mjs');
  const changeClass = (key) => { change(ctx, [session], () => becomeClass(ctx, session, key)); classChanged(ctx, session); };
  const wild = (r) => { for (const s of C.slots) s.alive = s.alive.filter((q) => q !== r); C.remove(r); };
  for (const s of C.slots) { for (const r of [...s.alive]) wild(r); s.due = []; } C.slots.length = 0;
  session.motion.first = false;
  const pets = () => invOf(ctx, session).L.pets || [], mine = () => C.sim.petsHere.filter((r) => r.owner?.session === session), told = (re) => until(String(re), () => p.of('sys').some((m) => re.test(m.text)));
  const pet = (m) => { p.got.length = 0; p.send({ t: 'pet', ...m }); }, ready = () => new Promise((r) => setTimeout(r, 130));   // (8 a second at most)
  const empty = () => change(ctx, [session], () => { const v = invOf(ctx, session); v.L.pets = []; v.L.bag = []; v.changed(); });
  const give = (...ids) => change(ctx, [session], () => { const v = invOf(ctx, session); for (const id of ids) assert.ok(v.give(id, 1), `room for ${id}`); v.changed(); });
  const add = (kind) => { const r = C.add(kind, P.x + 1.2, P.z, 0, P.y); C.sim._behave = () => {}; return r; };

  // the net: into a soul shard, or following you; then let out of the shard
  for (const [kind, { filled }] of Object.entries(CATCHABLE)) {
    if (!MONSTERS[kind]) continue;   // not in the game yet
    empty(); give(NET, SOUL_SHARD); await until('none', () => !mine().length);
    invOf(ctx, session).L.netUses = 0;
    const r = add(kind); await ready();
    pet({ op: 'catch', nid: r.nid, item: NET }); await told(/too lively/);
    r.hp = Math.max(1, Math.floor(r.maxHp * 0.25)); Object.assign(r, { x: P.x + 1.2, z: P.z, kx: 0, kz: 0 }); await ready();
    pet({ op: 'catch', nid: r.nid, item: NET }); await told(/sealed in a soul shard/); assert.ok(r.gone, kind);
    const at = invOf(ctx, session).bagIndex(filled); assert.ok(at >= 0, kind);
    p.got.length = 0; p.send({ t: 'inv', op: 'use', from: `bag:${at}`, item: filled }); await told(/bursts out/);
    await until(`${kind} follows`, () => mine()[0]?.def.name === kind); assert.equal(pets()[0].kind, kind);
  }

  // mounts: each with each of its foods, wild ones only when worn out; then riding
  for (const [kind, M] of Object.entries(MOUNTS)) {
    if (!MONSTERS[kind]) continue;
    for (const food of M.food) {
      if (!itemById(food)) continue;
      const feeds = food === M.food[0] ? M.feeds : 1;   // all the way with its favourite; of the others, one bite is enough
      empty(); await until('none', () => !mine().length); give(...Array(feeds).fill(food));
      const r = add(kind); await until('awake', () => C.sim.list.includes(r));
      if (M.wild) { await ready(); pet({ op: 'feed', nid: r.nid }); await told(/too wild/); r.hp = Math.floor(r.maxHp * 0.25); await until('worn out', () => r.tame?.calm && r.stunUntil > C.sim.clock); }
      for (let i = 1; i <= feeds; i++) { Object.assign(r, { x: P.x + 1.2, z: P.z }); await ready(); pet({ op: 'feed', nid: r.nid }); await told(i < M.feeds ? new RegExp(`\\(${i}/${M.feeds}\\)`) : /You tamed/); }
      if (feeds < M.feeds) { assert.equal(invOf(ctx, session).bagIndex(food), -1, 'eaten'); wild(r); continue; }
      assert.ok(r.pet && pets()[0].kind === kind, `${kind} with ${itemById(food).name}`); assert.equal(invOf(ctx, session).bagIndex(food), -1, 'eaten');
      Object.assign(r, { x: P.x + 1, z: P.z }); await ready();
      pet({ op: 'ride', nid: r.nid }); await until(`riding a ${kind}`, () => r.ridden); assert.equal(session.swift.mul, M.speed);
      await ready(); pet({ op: 'off' }); await until('off', () => !r.ridden);
    }
  }

  // L263: a wolf that dies in one blow of a weapon: a hint, once; not for fists, not for a second blow, not for a rat
  const kill = (kind, first = 0) => { const r = add(kind); if (first) C.sim.hit(r, first, P.x, P.z, { blockArmor: false, by: session }); C.sim.hit(r, 9999, P.x, P.z, { blockArmor: false, by: session }); assert.ok(r.dead); };
  const hints = () => p.of('sys').filter((m) => /^Put your weapon away to tame a wolf: your fists hit softer\.$/.test(m.text)).length;
  const { equip } = invOf(ctx, session).L, held = equip.weapon;
  p.got.length = 0; equip.weapon = null; kill('Wolf'); equip.weapon = 2376; kill('Rat'); kill('Wolf', 3); assert.equal(session.character.data.notices?.tameTip, undefined);
  kill('Wolf'); kill('Wolf'); await until('the hint', hints); equip.weapon = held;
  await new Promise((r) => setTimeout(r, 200)); assert.equal(hints(), 1);
  // three follow you, and no more; a new class has its own, and yours are there when you change back
  empty(); await until('none', () => !mine().length);
  change(ctx, [session], () => { const v = invOf(ctx, session); v.L.pets = ['Rat', 'Wolf', 'Sheep'].map((kind, i) => ({ id: `pet${i}`, kind, exp: kind === 'Wolf' ? expForLevel(5) : 0, skill: 12, tries: 3, name: kind === 'Wolf' ? 'Fang' : undefined, hp: 9 })); v.changed(); });
  await until('all three', () => mine().length === MAX_FOLLOWERS);
  const wolf = mine().find((r) => r.def.name === 'Wolf'); assert.equal(wolf.petLevel, 5); assert.ok(wolf.hp >= 9 && wolf.hp <= 10, `kept its health: ${wolf.hp}`);   // 9, and it may have healed 1 by now
  give(NET); const rat = add('Rat'); rat.hp = 1; await ready(); pet({ op: 'catch', nid: rat.nid, item: NET }); await told(/already have 3 pets/);
  // badly hurt: you're told
  C.sim.onPetHurt(wolf, rat, 1); await told(/Fang is badly hurt!/);
  const kinds = () => mine().map((r) => r.def.name).sort().join();
  changeClass('knight'); await until('they come along with the knight', () => kinds() === 'Rat,Sheep,Wolf'); assert.equal(pets().length, 3);
  changeClass('druid'); await until('they are back', () => kinds() === 'Rat,Sheep,Wolf');
  assert.deepEqual([pets()[1].name, pets()[1].skill, pets()[1].tries], ['Fang', 12, 3]);

  // straight back on after getting off, and asking again while the server has you up there already: you're told that you ride (L63)
  Object.assign(wolf2(), { x: P.x + 1, z: P.z });
  function wolf2() { return mine().find((r) => r.def.name === 'Wolf'); }
  const riding = () => p.of('pet').at(-1)?.ride === true;
  await ready(); pet({ op: 'ride', nid: wolf2().nid }); await until('up', riding);
  await ready(); p.got.length = 0; p.send({ t: 'pet', op: 'off' }); p.send({ t: 'pet', op: 'ride', nid: wolf2().nid }); await until('up again', riding); assert.ok(wolf2().ridden);
  await ready(); pet({ op: 'ride', nid: wolf2().nid }); await until('told again', riding);
  // M63: another class while you ride (you may, on a town's square): you stay in the saddle, as fast as before, and there is still one wolf
  const swift = session.swift.mul;
  for (const key of ['knight', 'none', 'druid']) { await ready(); changeClass(key); await new Promise((r) => setTimeout(r, 300)); assert.ok(wolf2()?.ridden, key); assert.equal(session.swift?.mul, swift, key); assert.equal(mine().filter((r) => r.def.name === 'Wolf').length, 1, key); }
  await ready(); pet({ op: 'off' }); await until('down', () => !wolf2().ridden);
  // an empty shard takes the nearest that fits, not a wolf that stands closer
  give(SOUL_SHARD); Object.assign(wolf2(), { x: P.x + 0.5, z: P.z }); C.sim._petThink = () => {};
  const using = () => { p.got.length = 0; p.send({ t: 'inv', op: 'use', from: `bag:${invOf(ctx, session).bagIndex(SOUL_SHARD)}`, item: SOUL_SHARD }); };
  Object.assign(mine().find((r) => r.def.name === 'Rat'), { x: P.x + 2, z: P.z }); await ready(); using(); await told(/goes into the soul shard/); assert.equal(kinds(), 'Sheep,Wolf'); delete C.sim._petThink;
  // a pet dies: whoever comes back sees its body, and a shard takes it away for everyone
  const fallen = wolf2(), was = { area: session.area, ...P }; Object.assign(fallen, { x: P.x + 1, z: P.z });
  C.sim.hit(fallen, 9999, P.x, P.z, { blockArmor: false }); await told(/Fang died/);
  const other = session.area === 'rookgaard' ? 'island' : 'rookgaard';
  place(ctx, session, { area: other, ...ctx.world.spawnPoint(other) }); session.motion.first = false; await ready();
  p.got.length = 0; place(ctx, session, was); session.motion.first = false;
  const body = await until('its body', () => p.of('soul')[0]); assert.equal(body.nid, fallen.nid); assert.equal(body.kind, 'Wolf'); assert.ok(body.secs > 500 && body.secs <= 600);
  give(SOUL_SHARD); await ready(); using(); await told(/You seal Fang's soul/); assert.deepEqual(p.of('soul').at(-1), { t: 'soul', nid: fallen.nid, secs: 0, taken: true });

  // raised or convinced: marked as yours, gone when their time is up or when you go to another area
  const { rune } = await import('../src/spells.mjs');
  const raise = async () => {
    change(ctx, [session], () => { const v = invOf(ctx, session); v.L.exp = expForLevel(60); v.L.mlvl = 30; v.give(2316, 1); v.changed(); });
    const body = add('Rat'); C.sim.hit(body, 999, P.x, P.z, { blockArmor: false }); session.magic = null; p.got.length = 0;
    rune(session, { t: 'rune', rune: 'animatedead' }, ctx);
    const m = await until('marked', () => p.of('pet').find((q) => q.summon)); return [m, C.byNid(m.nid)];
  };
  const [m, bones] = await raise();
  assert.deepEqual([m.owner, m.name], [session.character.id, 'Skeleton']); assert.ok(m.summon > 175 && m.summon <= 180, String(m.summon));
  bones.friendUntil = 0; await told(/Your skeleton is gone/); assert.ok(bones.gone);
  // nor does it come along to another of your classes
  const [, bony] = await raise(); ctx.emit('player:class', session); assert.ok(bony.gone);
  const [, second] = await raise();
  place(ctx, session, { area: session.area === 'rookgaard' ? 'island' : 'rookgaard', ...ctx.world.standSpot(session.area === 'rookgaard' ? 'island' : 'rookgaard', 0, 0) });
  await until('left behind', () => second.gone); assert.ok(!C.sim.petsHere.length);
});
