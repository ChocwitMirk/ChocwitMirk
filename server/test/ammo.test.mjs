// L1: special arrows and bolts online do what they do in single player (shotLands and blastAt in the game's main script).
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

test('special arrows and bolts: venom, blast, ember, rime, storm, bodkin and heavy', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-ammo-'));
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
  const until = async (what, fn, n = 500) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'archer', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'archer', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Robina', look: {} }, token), 'paladin');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.417' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], inv = inventoryOf(ctx, session), C = ctx.creatures.get(welcome.area), P = session.pos;
  const { AMMO_BY_ID, FX, poisonTotal } = ctx.game['app/data/ammo.js'], { expForLevel } = ctx.game['app/game/inventory.js'];
  C.sim._behave = () => {};                       // everybody stands still
  // nobody but the creatures of this test: now and then one of the island's Deer stood beside the target, and the storm's arrow jumped to that one (L134)
  for (const r of [...C.all]) C.remove(r);
  for (const s of C.slots) s.due.length = 0;
  change(ctx, [session], () => { inv.L.exp = expForLevel(60); inv.changed(); });
  /** a strong creature `x` metres off, so nothing here dies unless it should */
  const bear = (x, z = 0, hp = 5000) => { const r = C.add('Bear', P.x + x, P.z + z, 0, P.y); r.hp = r.maxHp = hp; return r; };
  const clear = async (...rs) => { for (const r of rs) C.remove(r); session.lastShot = -1e9; p.got.length = 0; };
  const awake = (...rs) => until('awake', () => rs.every((r) => C.sim.list.includes(r)));
  const shoot = async (id, r) => {
    const ammo = AMMO_BY_ID.get(id);
    change(ctx, [session], () => { inv.L.equip.weapon = ammo.ammo === 'bolt' ? 2455 : 2456; inv.give(id, 5); (inv.L.ammoPick ||= {})[ammo.ammo] = id; inv.changed(); });
    const had = inv.coins(id);
    session.lastShot = -1e9;
    Math.random = () => 0.3;                       // it hits
    p.send({ t: 'attack', target: { nid: r.nid }, kind: 'ranged', move: 'bowShot' });
    const hit = await until(`${ammo.name} lands`, () => p.of('hit').find((m) => m.to.nid === r.nid && m.kind === 'ranged'));
    Math.random = random;
    assert.ok(hit.dmg > 0, `${ammo.name} hurts`);
    assert.equal(inv.coins(id), had - 1, `${ammo.name}: one used up`);
    return hit;
  };

  {   // project chat, 2026-12-24: a bow above your level doesn't shoot, at a creature or at nothing, and uses no arrow. Swords have no level
    const { bowCheck, BOW_LEVEL } = ctx.game['app/data/ammo.js'], { itemById } = ctx.game['app/game/inventory.js'], r = bear(4); await awake(r);
    const hold = (id) => change(ctx, [session], () => { inv.L.equip.weapon = id; inv.give(2543, 5); inv.give(2544, 5); inv.L.ammoPick = {}; inv.changed(); });
    for (const [id, what, ammo] of [[5803, 'crossbow', 2543], [8854, 'bow', 2544]]) {
      hold(id); const had = inv.coins(ammo), hp = r.hp; session.lastShot = -1e9;
      const no = `You need level ${BOW_LEVEL[id]} to use this ${what}.`;
      assert.equal(bowCheck(itemById(id), 60), no); assert.equal(bowCheck(itemById(id), BOW_LEVEL[id]), ''); assert.equal(itemById(id).level, BOW_LEVEL[id]);
      p.got.length = 0; p.send({ t: 'attack', target: { nid: r.nid }, kind: 'ranged', move: 'bowShot' });
      await until('told why', () => p.of('sys').find((m) => m.text === no));
      await new Promise((ok) => setTimeout(ok, 1500));
      p.got.length = 0; p.send({ t: 'shoot', move: 'bowShot', x: P.x + 3, z: P.z });
      await until('told why at nothing too', () => p.of('sys').find((m) => m.text === no));
      assert.deepEqual([inv.coins(ammo), r.hp], [had, hp], itemById(id).name);
      await new Promise((ok) => setTimeout(ok, 1500));
    }
    for (const id of [2456, 2455, 2377, 2430]) assert.equal(bowCheck(itemById(id), 1), '', 'the plain bow and crossbow, and swords and axes, have no level');
    await clear(r);
  }
  for (const id of [2545, 90801]) {   // venom: fading bites every 2 s
    const r = bear(4); await awake(r);
    const hit = await shoot(id, r), hp = r.hp, left = inv.coins(id), all = poisonTotal(60);
    assert.equal(hit.fx, 'poisoned');
    assert.equal(ctx.poison.beasts.get(r).left, all);
    const bite = await until('a bite', () => p.of('hit').find((m) => m.to.nid === r.nid && m.kind === 'poison'));
    assert.equal(hp - r.hp >= bite.dmg && bite.dmg > 0, true);
    assert.equal(inv.coins(id), left, 'the poison costs no more arrows');
    await clear(r);
  }
  {   // poison can kill, and the archer is paid
    const r = bear(4); await awake(r);
    await shoot(2545, r);
    const xp = inv.L.exp; r.hp = 1;
    await until('dead', () => r.dead);
    assert.ok(inv.L.exp > xp);
    await clear(r);
  }
  for (const id of [2546, 90802]) {   // blast: everything within about 1.6 m of the target, nothing further
    const r = bear(6), near = bear(7.2), far = bear(12); await awake(r, near, far);
    const hit = await shoot(id, r);
    assert.equal(hit.fx, undefined);
    assert.ok(near.hp < near.maxHp, 'the one beside it is hurt');
    assert.equal(far.hp, far.maxHp);
    await clear(r, near, far);
  }
  for (const id of [7840, 90806]) {   // ember
    const r = bear(4); await awake(r);
    assert.equal((await shoot(id, r)).fx, 'burning');
    assert.ok(r.burn && r.burn.left <= FX.emberBurn(60) && r.burnBy === session);
    await until('it burns', () => p.of('hit').some((m) => m.to.nid === r.nid && m.kind === 'burn'));
    await clear(r);
  }
  for (const id of [7839, 90805]) {   // rime
    const r = bear(4); await awake(r);
    assert.equal((await shoot(id, r)).fx, 'slowed');
    assert.equal(C.sim.slowOf(r), FX.rime.slow);
    await until('it wears off', () => C.sim.slowOf(r) === 1);
    await clear(r);
  }
  for (const id of [7838, 90804]) {   // storm: jumps to the nearest other one, and only that one
    const r = bear(6), second = bear(8.5), third = bear(6, 3.2); await awake(r, second, third);
    await shoot(id, r);
    assert.ok(second.hp < second.maxHp && third.hp === third.maxHp, `${second.hp} ${third.hp}`);
    await clear(r, second, third);
  }
  {   // the blast's other kills are paid too
    const r = bear(6), weak = bear(7.2, 0, 1); await awake(r, weak);
    const xp = inv.L.exp;
    await shoot(2546, r);
    assert.ok(weak.dead && inv.L.exp > xp);
    await clear(r, weak);
  }
  // a player's arrow doesn't touch pets and summons
  {
    const r = bear(6), pet = bear(7.2); pet.pet = pet.friend = true; pet.friendUntil = Infinity; await awake(r, pet);
    await shoot(2546, r);
    assert.equal(pet.hp, pet.maxHp);
    await clear(r, pet);
  }
});

test('the page leaves what special arrows do to the server', () => {
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes('if (!c.dead && !ONLINE) damageCreature(c, Math.max(1, Math.round(elem * DIST_FX.stormMul))'), "a storm's jump isn't a second shot");
  assert.ok(page.includes('  poisonCreature = () => {};\n'), "venom's bites aren't shots");
});
