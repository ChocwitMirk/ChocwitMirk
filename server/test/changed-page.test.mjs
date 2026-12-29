// L65: what somebody can do with a changed page. Every kind of message, asking for what the page itself would never ask: somebody
// else's things, things you don't have, too far, too many, too soon. Nothing may change hands, and nobody else's page may suffer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { CLIENT_TYPES, check } from '../shared/protocol.mjs';
import { loadGameModules } from '../shared/game-modules.mjs';
import { loadConfig } from '../src/config.mjs';
import { change, dropAt, inventoryOf } from '../src/inventory.mjs';
import { HQ_CAVE } from '../src/hq.mjs';
import { startServer } from '../src/main.mjs';
import { place, present } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

const { cleanFx } = loadGameModules().modules['app/net/effects.js'];

test('effects: what the game itself sends stays as it is, anything else is brought back to that or dropped', () => {
  const at = [1, 2, 3], same = (n, a) => assert.deepEqual(JSON.parse(JSON.stringify(cleanFx(n, a))), JSON.parse(JSON.stringify(a)), n);
  same('missile', [at, [4, 5, 6], 'fire', 22, { style: 'lmm', arc: 0.3, spin: 14, align: true, burst: false }]);
  same('burst', [at, 'ice', 34, 1.4, 'plain']); same('zaps', [at, 5, 0.3, [1, 2]]); same('heal', [at, { color: 0x7ef0ff, area: 3 }]);
  same('wave', [at, 1.5, 6, 'fire']); same('blast', [[[1, 2, 0], [2, 2, 1]], 'fire']); same('shot', ['arrow', at, [50, 3, 1], 5.39]);
  same('sound', ['healing.big', 1, 2, 0.8, 1, 0]); same('swing', ['jab1', 0.2]); same('draw', [1, 0]); same('smoke', [at, 1, 0.5]); same('whirlwind', [at, 2]);
  assert.equal(cleanFx('burst', [at, 'fire', null, null, null])[2], undefined, 'left out: the usual number');

  const b = cleanFx('burst', [at, 'fire', 1e9, 1e9]); assert.ok(b[2] <= 60 && b[3] <= 3);
  assert.ok(cleanFx('zaps', [at, 1e12, 1e9, 'x'])[1] <= 40); assert.ok(cleanFx('darkPuff', [at, 1e12, 1e9])[1] <= 60);
  assert.ok(cleanFx('missile', [at, [9, 9, 9], 'fire', 1e-9, {}])[3] >= 3, 'it gets there one day');
  assert.ok(cleanFx('heal', [at, { area: 1e9 }])[1].area <= 10); assert.ok(cleanFx('wave', [at, 0, 1e9, 'fire'])[2] <= 20);
  assert.equal(cleanFx('burst', [at, 'constructor', 5, 1])[1], '');
  assert.ok(cleanFx('sound', ['x', 1, 2, 1e9, 1e9, 1e9])[3] <= 1.5); assert.ok(cleanFx('draw', [1e9, 1e9])[0] <= 20);
  for (const [n, a] of [['burst', []], ['burst', [[1, 2, null], 'fire']], ['burst', [[1, 2, 1e300], 'fire']], ['blast', [[], 'fire']], ['blast', [[[1]], 'fire']], ['blast', [Array(201).fill([1, 1, 0]), 'fire']],
    ['shot', ['arrow', at, [1e4, 0, 0], 1]], ['tool', ['x']], ['toString', [at]], ['sound', [{}, 1, 2]], ['missile', [at]], ['heal', null]]) assert.equal(cleanFx(n, a), null, `${n} ${JSON.stringify(a)?.slice(0, 60)}`);
});

test('whoever does something in the world has arrived there', () => {
  const s = { motion: { first: true } }, ran = [];
  present('move', () => ran.push(1))(s); present('ping', () => ran.push(2))(s); assert.equal(s.motion.first, true);
  present('fish', (who) => ran.push(who.motion.first))(s);
  assert.deepEqual(ran, [1, 2, false]);
});

test('on a server: impossible messages of every kind', { timeout: 240000 }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'changed-')), errors = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', 'rookgaard', 'homestead', 'lootalulu'], log: { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e?.stack ?? ''}`) } }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const url = `http://localhost:${server.port}`, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (what, fn) => { for (const end = Date.now() + 20000; Date.now() < end;) { const v = fn(); if (v) return v; await wait(15); } throw new Error('never happened: ' + what); };
  const post = async (where, body, token) => (await fetch(url + where, { method: 'POST', body: JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {} })).json();
  const join = async (name) => {
    await post('/api/register', { account: name, password: 'a long password' });
    const { token } = await post('/api/login', { account: name, password: 'a long password' });
    const { character } = asClass(ctx, await post('/api/characters', { name, look: {} }, token), 'knight'), p = { ws: new WebSocket(url.replace('http', 'ws') + '/ws'), got: [] };
    p.ws.on('message', (d) => p.got.push(JSON.parse(d)));
    await new Promise((r) => p.ws.on('open', r));
    p.send = (m) => p.ws.send(JSON.stringify(m));
    p.send({ t: 'enter', token, characterId: character.id, protocol: 1, gameVersion: '1' });
    p.me = await until('entering', () => ctx.players.get(character.id)); p.id = character.id; p.inv = () => inventoryOf(ctx, p.me);
    /** the server has dealt with everything sent so far */
    p.done = async () => { const n = Math.floor(Math.random() * 1e9); p.send({ t: 'ping', n }); await until('an answer', () => p.got.some((m) => m.t === 'pong' && m.n === n)); };
    p.go = (area, x, z) => { place(ctx, p.me, { area, ...ctx.world.standSpot(area, x, z) }); p.me.motion.first = false; };
    return p;
  };
  const owner = await join('Owner'), cheat = await join('Cheat');
  const calm = () => { for (const C of ctx.creatures.values()) for (const r of [...C.all]) if (!r.pet && !r.hqCamp) C.remove(r); };

  // the owner has a house with a door, a bed, a field, a pet, a chest and something on the ground
  ctx.game['app/game/build.js'].Build.prototype.anywhere = true;   // no house may go there any more (F163)
  owner.go('rookgaard', -120, -160);
  change(ctx, [owner.me], () => { const inv = owner.inv(); inv.L.exp = 200000; for (const [id, n] of [[5901, 900], [90010, 300], [90011, 300], [90012, 300], [2552, 1]]) inv.give(id, n); inv.L.pets = [{ id: 'p1abc', kind: 'Wolf', exp: 100, skill: 10, tries: 0 }]; inv.data.chest.push(2400); inv.changed(); });
  const P = owner.me.pos;
  owner.send({ t: 'build', kind: 'foundation', tier: 'wood', x: P.x, y: P.y, z: P.z + 4, yaw: 0 });
  const floor = await until('a foundation', () => ctx.buildings.pieces('rookgaard').find((q) => q.owner === owner.id));
  owner.send({ t: 'build', kind: 'sleepbag', tier: 'thatch', x: floor.x, y: floor.y, z: floor.z, yaw: 0 });
  const bed = await until('a bed', () => ctx.buildings.pieces('rookgaard').find((q) => q.kind === 'sleepbag'));
  const pet = await until('the pet', () => ctx.creatures.get('rookgaard').all.find((r) => r.pet));
  let gid; change(ctx, [owner.me], () => {}, () => dropAt(ctx, 'rookgaard', 2400, 1, { x: P.x + 30, y: P.y, z: P.z }))(); await until('it lies there', () => (gid = ctx.db.worldObjects.forArea('rookgaard').find((r) => r.kind === 'item')?.id));

  // the cheat stands beside it, with nothing much, and asks for everything
  cheat.go('rookgaard', P.x + 1.5, P.z);
  change(ctx, [cheat.me], () => { const inv = cheat.inv(); inv.L.exp = 200000; inv.L.points = 0; inv.L.bag.length = 0; inv.changed(); });
  await wait(300); calm(); await cheat.done();
  const C0 = cheat.me.pos, theirs = () => JSON.stringify({ ...owner.inv().data, raids: null }), chest = theirs(),   // raids: it counts the seconds played
    mine = () => { const { L, data } = cheat.inv(); return JSON.stringify([L.bag, L.stack, L.equip, L.gold, L.exp, L.points, L.attackSkill, L.skills, L.mlvl, L.stars, L.constellation, L.pets ?? [], L.shardPets ?? [], L.homeQuest?.step ?? 0, L.upg, data.sewn, data.chest, data.chestStack, data.constellation, data.kitno?.m ?? 0]); }, had = mine();
  const rows = () => JSON.stringify(ctx.db.worldObjects.forArea('rookgaard').map((r) => [r.id, r.kind, r.ownerId]).sort((a, b) => a[0] - b[0])), stood = rows();
  const tries = {
    move: [{ seq: 1, x: C0.x + 60, y: C0.y, z: C0.z, yaw: 0, vx: 0, vz: 0, anim: '', area: 'rookgaard' }, { seq: 2, x: C0.x, y: C0.y + 40, z: C0.z, yaw: 0, vx: 0, vz: 0, anim: '', area: 'rookgaard' }, { seq: 3, x: C0.x, y: C0.y, z: C0.z, yaw: 0, vx: 0, vz: 0, anim: '', area: 'homestead' }],
    travel: [{ to: 'homestead' }, { to: 'underwater' }, { to: 'arena' }, { to: 'nowhere' }],
    look: [{ look: { outfit: 'necromancer', height: 50, dress: { style: 'x', hat: 'crown', addons: ['1', '2'] }, skin: '<b>' } }],
    attack: [{ target: { nid: pet.nid }, kind: 'melee' }, { target: { player: cheat.id }, kind: 'melee' }, { target: { nid: 999999 }, kind: 'wand' }],
    shoot: [{ move: 'bowShot', x: 4000, z: 4000 }, { move: 'stoneThrow' }, { move: 'constructor' }], chop: [{ x: C0.x, z: C0.z }],
    cast: [{ spell: 'constructor' }, { spell: 'conjureArrow' }, { spell: 'beacon' }, { spell: 'shapeshift' }], makerune: [{ rune: 'sd' }, { rune: 'constructor' }], rune: [{ rune: 'suddenDeath' }, { rune: 'chameleon' }, { rune: 'magicWall', x: P.x, z: P.z }],
    star: [{ id: 'stride' }, { id: 'constructor' }], point: [{}, {}], playas: [{ vocation: 'druid' }, { vocation: 'monk' }, { vocation: 'constructor' }], card: [{ d: 'constructor' }], falcon: [{}], noticed: [{ id: 'classes999' }, { id: 'constructor' }],
    hq: [{ act: 'chart' }, { act: 'light' }, { act: 'cave' }, { act: 'helmet' }], chest: [{}], bridge: [{ i: 0 }, { i: 999 }], airdrop: [{}], pluck: [{ yaw: 0 }],
    dis: [{ d: { k: 'l', n: 'Demon' } }, { d: { k: 'i', id: 2400, n: 1e9 } }],
    decor: [{ d: 'c_iron', x: C0.x, y: C0.y, z: C0.z + 1, yaw: 0 }, { d: 'stand', x: C0.x, y: C0.y, z: C0.z + 1, yaw: 0, it: 2400 }, { d: 'constructor', x: C0.x, y: C0.y, z: C0.z, yaw: 0 }],
    craft: [{ id: 40301 }, { slot: 'weapon' }, {}], sew: [{ part: 'shirt' }, { part: 'constructor' }], train: [{ station: 'melee', on: true }, { station: 'magic', on: true }],
    fish: [{ caught: true, kind: 2669, x: C0.x, z: C0.z }], block: [{ on: true, held: true }, { on: false }],
    inv: [{ op: 'equip', from: 'bag:99', item: 2400 }, { op: 'move', from: 'chest:0', to: 'bag', item: 2400 }, { op: 'drop', from: 'bag:0', item: 2148, count: 1000000 }, { op: 'use', from: 'slot:constructor', item: 1 }, { op: 'drop', from: 'chest:0', item: 2400 }],
    pickup: [{ gid }, { gid: floor.id }, { gid: 999999 }],
    build: [{ kind: 'wall', tier: 'stone', x: floor.x, y: floor.y, z: floor.z + 1.5, yaw: 0 }, { kind: 'foundation', tier: 'stone', x: C0.x + 5, y: C0.y, z: C0.z, yaw: 0 }, { kind: 'foundation', tier: 'thatch', x: 4000, y: 0, z: 4000, yaw: 0 }],
    piece: ['remove', 'repair', 'open', 'close', 'sleep'].flatMap((op) => [{ op, id: floor.id }, { op, id: bed.id }, { op, id: gid }]),
    gather: [{ yaw: 0, axe: true }], douse: [{}],
    farm: [{ op: 'till', yaw: 0 }, { op: 'water', yaw: 0 }, { op: 'reap', yaw: 0 }, { op: 'mine', yaw: 0 }, { op: 'pan', yaw: 0 }, { op: 'grave', yaw: 0 }, { op: 'milk' }, { op: 'plant', id: '1_1', item: 2684 }, { op: 'harvest', id: '1_1' }, { op: 'clear', id: '1_1' }],
    loot: [{ corpse: pet.nid, all: true }, { corpse: 999999, slot: 0 }],
    pet: [{ op: 'ride', nid: pet.nid }, { op: 'feed', nid: pet.nid }, { op: 'catch', nid: pet.nid, item: 2552 }, { op: 'shard', nid: pet.nid }, { op: 'off' }, { op: 'order', order: 'name', nids: [pet.nid], val: 'Stolen' }, { op: 'order', order: 'attack', nids: [pet.nid], foe: pet.nid }, { op: 'order', order: 'recall' }],
    npc: [{ npc: 'Durgan Ironbeard', buy: { item: 2400, n: 1000000 } }, { npc: 'The Oracle', say: 'hi' }, { npc: 'constructor', say: 'hi' }, { npc: 'Cipfried', sell: { item: 2400, all: true } }],
    party: [{ op: 'accept', id: owner.id }, { op: 'kick', id: owner.id }, { op: 'ff', on: true }, { op: 'invite', id: cheat.id }], pin: [{ x: 0, y: 0, z: 0, kind: 'enemy' }],
    chat: [{ ch: 'say', text: '/give me 2400' }, { ch: 'say', text: '/kick Owner' }, { ch: 'party', text: 'hello' }, { ch: 'pm', to: 999999, text: 'hello' }], emote: [{ id: '__proto__' }],
    fx: [{ ar: 'rookgaard', o: 's', n: 'burst', a: [[C0.x, C0.y, C0.z], 'fire', 1e9, 1e9] }, { ar: 'rookgaard', o: 's', n: 'burst', a: [] }],
    ping: [{ n: 0 }], pong: [{ n: 9 }],
  };
  assert.deepEqual(CLIENT_TYPES.filter((k) => !tries[k]), ['enter', 'bye'], 'a new message? Try impossible ones of it here');
  owner.got.length = 0;
  for (const [k, list] of Object.entries(tries)) for (const m of list) {
    const msg = { t: k, ...m };
    cheat.send(msg); await cheat.done(); owner.send({ t: 'ping', n: 0 });   // who says nothing for long is let go
    if (check(msg).ok) await wait(260);   // not refused only because it came too soon after the last
    assert.equal(mine(), had, `${JSON.stringify(msg)} changed what the cheat has`);
    assert.equal(rows(), stood, `${JSON.stringify(msg)} changed what stands or lies there`);
    assert.ok(cheat.me.area === 'rookgaard' && Math.hypot(cheat.me.pos.x - C0.x, cheat.me.pos.z - C0.z) < 2, `${JSON.stringify(msg)} moved the cheat`);
  }
  assert.equal(theirs(), chest, 'the owner has what they had');
  assert.deepEqual([!!pet.dead, pet.petRec.name ?? null, ctx.players.has(owner.id), owner.inv().L.pets.length], [false, null, true, 1]);
  const fx = owner.got.filter((m) => m.t === 'fx');
  assert.equal(fx.length, 1); assert.ok(fx[0].a[2] <= 60, 'others get no more sparks than the game draws');

  // once the area is full, your own things go first
  const items = () => ctx.db.worldObjects.forArea('rookgaard').filter((r) => r.kind === 'item');
  for (let i = items().length; i < 199; i++) dropAt(ctx, 'rookgaard', 2148, 1, C0, { who: owner.id })();
  for (let i = 0; i < 30; i++) dropAt(ctx, 'rookgaard', 2148, 1, C0, { who: cheat.id })();
  assert.equal(items().length, 200); assert.equal(items().filter((r) => r.data.who === cheat.id).length, 1); assert.ok(items().some((r) => r.id === gid));

  // the lighthouse cave's chest and its guards
  const cave = ctx.world.standSpot('homestead', HQ_CAVE.x, HQ_CAVE.z, { y: HQ_CAVE.y + 0.3, keepY: true, inCave: true, allowRoof: true, maxR: 4 });
  change(ctx, [cheat.me], () => { cheat.inv().L.homeQuest = { step: 5, boss: true, chart: true, camps: {}, lit: true }; });
  place(ctx, cheat.me, { area: 'homestead', ...cave });
  cheat.send({ t: 'hq', act: 'cave' }); await cheat.done();
  assert.ok(!cheat.inv().L.homeQuest.cave, 'not past its guards');
  assert.deepEqual(errors, []);
});
