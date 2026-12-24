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
import { meleeMove, deathLosses, die, bitten } from '../src/combat.mjs';
import { openInventory } from '../src/characters.mjs';
import { asClass } from './as-class.mjs';

test('meleeMove keeps real blows and refuses spells and shots', async () => {
  const { loadGameModules } = await import('../shared/game-modules.mjs');
  const game = loadGameModules().modules;
  const sword = { id: 2376, name: 'sword', weaponType: 'sword' };
  assert.equal(meleeMove(game, 'swordHeavy', sword, 'knight').id, 'swordHeavy');
  assert.equal(meleeMove(game, 'nonsense', sword, 'knight').id, 'swordCut');
  assert.equal(meleeMove(game, undefined, null, 'knight').id, 'jab1');
  // only what your class has for what you hold (L11): no slams with a fist or a sword, no combos for a Ranger
  assert.equal(meleeMove(game, 'club2Slam', null, 'knight').id, 'jab1');
  assert.equal(meleeMove(game, 'clubSlam', sword, 'knight').id, 'swordCut');
  assert.equal(meleeMove(game, 'swordThrust', sword, 'paladin').id, 'swordCut');
});

test('the death penalty is the game\'s: nothing below level 8, then experience, backpack and worn items, blessings used up', async () => {
  const { loadGameModules } = await import('../shared/game-modules.mjs');
  const game = loadGameModules().modules, ctx = { game }, { expForLevel } = game['app/game/inventory.js'];
  const young = openInventory(ctx, {}, 'knight');
  young.L.exp = expForLevel(5);
  assert.deepEqual(deathLosses(ctx, young, { random: () => 0 }), { exp: 0, items: [], blessings: 0, protectedLevel: true });
  assert.equal(young.L.exp, expForLevel(5));

  const inv = openInventory(ctx, {}, 'knight');
  inv.L.exp = expForLevel(20) + 10;
  inv.L.bag = [3031]; inv.L.stack = { 3031: 7 };
  inv.L.equip.weapon = 3264; inv.L.equip.pack = 2854; inv.L.gold = 55; inv.L.bless = ['a', 'b'];
  const exp0 = inv.L.exp, want = game['app/game/pvp.js'].deathPenalty({ level: 20, exp: exp0, blessings: 2 });
  const lost = deathLosses(ctx, inv, { random: () => 0 });   // every roll loses
  assert.equal(lost.exp, want.exp);
  assert.equal(inv.L.exp, exp0 - want.exp);
  assert.equal(lost.blessings, 2);
  assert.deepEqual(inv.L.bless, []);
  assert.ok(lost.backpack && inv.L.bag.length === 0 && !inv.L.equip.pack && !inv.L.gold && !inv.L.equip.weapon);
  for (const id of [2854, 2148, 3264]) assert.ok(lost.items.some((it) => it.id === id), `lost item ${id}`);

  const lucky = openInventory(ctx, {}, 'knight');
  lucky.L.exp = expForLevel(20); lucky.L.equip.weapon = 3264; lucky.L.bless = ['a', 'b', 'c', 'd', 'e'];
  const kept = deathLosses(ctx, lucky, { random: () => 0.999 });   // every roll keeps
  assert.deepEqual(kept.items, []);
  assert.equal(lucky.L.equip.weapon, 3264);
});

test('a knight kills a rat on the server, gets experience, and a wolf bites back', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-combat-'));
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
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'fighter', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'fighter', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Hilda', look: {} }, token), 'knight');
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

  // a bow: one arrow per shot, from 10 m away, trains distance fighting
  {
    const { inventoryOf, change } = await import('../src/inventory.mjs'), inv = inventoryOf(ctx, session);
    change(ctx, [session], () => { inv.L.equip.weapon = 2456; inv.give(2544, 5); inv.changed(); });
    const voc = session.character.vocation;
    const far = C.add('Rat', P.x + 10, P.z, 0, P.y);
    far.hp = 1;
    const arrows = inv.coins(2544);
    // a Knight has no way to shoot a bow; a Ranger has (L11)
    p.send({ t: 'attack', target: { nid: far.nid }, kind: 'ranged', move: 'bowShot' });
    await until('no', () => p.of('sys').some((m) => /You need a bow/.test(m.text)));
    assert.equal(inv.coins(2544), arrows);
    session.character.vocation = 'paladin';
    for (let i = 0; i < 5 && !far.dead; i++) {
      p.send({ t: 'attack', target: { nid: far.nid }, kind: 'ranged', move: 'bowShot' });
      await new Promise((r) => setTimeout(r, 700));
      far.x = P.x + 10; far.z = P.z;
    }
    assert.ok(inv.coins(2544) < arrows, 'arrows were used up');
    assert.ok(p.of('hit').some((m) => m.to.nid === far.nid && m.kind === 'ranged'), 'the shot was told');
    session.character.vocation = voc;
    // a rod: only for druids, and each bolt costs mana
    const near = C.add('Rat', P.x + 2, P.z, 0, P.y), hp = near.hp;
    change(ctx, [session], () => { inv.L.equip.weapon = 2182; inv.changed(); });
    p.send({ t: 'attack', target: { nid: near.nid }, kind: 'wand' });
    await until('a refusal', () => p.of('sys').some((m) => /druids can use rods/i.test(m.text)));
    session.character.vocation = 'druid';
    const { expForLevel } = ctx.game['app/game/inventory.js'];
    change(ctx, [session], () => { inv.L.exp = Math.max(inv.L.exp, expForLevel(10)); inv.changed(); });
    session.character.mana = 50;
    await new Promise((r) => setTimeout(r, 700));
    p.send({ t: 'attack', target: { nid: near.nid }, kind: 'wand', move: 'rodBolt' });
    await until('the bolt', () => near.hp < hp || near.dead);
    assert.ok(session.character.mana >= 48 && session.character.mana <= 50, 'the bolt cost 2 mana (plus a little natural regeneration)');
    session.character.vocation = voc;
    change(ctx, [session], () => { inv.L.equip.weapon = undefined; delete inv.L.equip.weapon; inv.changed(); });
  }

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

  // a raised shield: just raised it parries (no damage, the wolf reels); later it stops most of the blow; from behind, nothing
  {
    const { inventoryOf, change } = await import('../src/inventory.mjs'), inv = inventoryOf(ctx, session);
    change(ctx, [session], () => { inv.L.equip.shield = 2509; inv.changed(); });
    session.character.hp = 5000;
    const front = { nid: 999001, x: P.x, y: P.y, z: P.z + 1, def: { name: 'Test' } };
    P.yaw = 0;   // facing +z, toward it
    const hp = () => session.character.hp;
    p.send({ t: 'block', on: true });
    await until('guard up', () => session.guard);
    let h0 = hp();
    bitten(ctx, { session, dmg: 1000, kind: 'melee', creature: front });
    assert.equal(hp(), h0, 'parried: no damage');
    assert.ok(front.atkT >= 1.2, 'the attacker reels');
    session.guard.since -= 5;
    h0 = hp();
    bitten(ctx, { session, dmg: 1000, kind: 'melee', creature: front });
    const lostBlocking = h0 - hp();
    assert.ok(lostBlocking > 0 && lostBlocking < 500, `blocked: most of the blow stopped (lost ${lostBlocking})`);
    const behind = { ...front, nid: 999002, z: P.z - 1 };
    h0 = hp();
    bitten(ctx, { session, dmg: 1000, kind: 'melee', creature: behind });
    assert.ok(h0 - hp() > lostBlocking, 'from behind the shield does nothing');
    p.send({ t: 'block', on: false });
    await until('guard down', () => !session.guard);
    await until('blocked hits told', () => p.of('hit').some((m) => m.blocked === 'parried') && p.of('hit').some((m) => m.blocked === 'blocked'));
  }

  // dying at level 20 costs experience, is saved, and wakes you with full health
  wolf.hp = 0; C.sim.hit(wolf, 9999, P.x, P.z, { blockArmor: false });
  const { inventoryOf, change } = await import('../src/inventory.mjs'), inv = inventoryOf(ctx, session);
  const { expForLevel } = ctx.game['app/game/inventory.js'];
  change(ctx, [session], () => { inv.L.exp = expForLevel(20); inv.changed(); });
  die(ctx, session, 'a test');
  const died = await until('died', () => p.of('died')[0]);
  assert.equal(died.by, 'a test');
  await until('area after death', () => p.got.slice(p.got.indexOf(died)).some((m) => m.t === 'area'));
  assert.ok(died.lost.exp > 0 && inv.L.exp === expForLevel(20) - died.lost.exp, 'lost experience');
  assert.equal(ctx.db.characters.byId(session.character.id).xp, inv.L.exp, 'and it was saved');
  assert.ok(session.character.hp > 0, 'back up with health');

  // someone who dies with a full backpack leaves it whole: one thing on the ground, and whoever takes it has everything back
  {
    const { dropAll } = await import('../src/inventory.mjs'), { area } = session, at = { ...session.pos };
    const lost = [{ id: 2376, n: 1 }, { id: 2383, n: 1 }, { id: 1988, n: 1, pack: true }, { id: 2148, n: 55 }, { id: 2509, n: 1, worn: 'shield' }];
    change(ctx, [session], () => { inv.L.bag = []; inv.L.stack = {}; delete inv.L.equip.pack; inv.L.gold = 0; inv.changed(); }, () => dropAll(ctx, area, lost, 'Someone', at))();
    const lies = await until('the backpack on the ground', () => p.of('items').flatMap((m) => m.packs || []).find((k) => k[2] === 'Someone'));
    assert.deepEqual([lies[1], lies[2]], [3, 'Someone'], 'two swords and the gold are in it');
    p.send({ t: 'pickup', gid: lies[0] });
    await until('the backpack is worn', () => inv.L.equip.pack === 1988);
    assert.equal(inv.L.stack[2148], 55);
    for (const id of [2376, 2383]) assert.ok(inv.L.bag.includes(id), `item ${id} is back`);
    assert.ok(!inv.L.bag.includes(2509), 'what was worn lies beside it');
  }
  ws.close();
});
