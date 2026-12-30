// S37: catching, taming, orders, fighting, soul shards and riding, over real connections with a second player watching.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import * as THREE from 'three';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { inventoryOf, change } from '../src/inventory.mjs';
import { place } from '../src/players.mjs';
import { MOUNTS, MOUNT, PET, NECRO, CROSSING_Z, homeIsland } from '../src/pets.mjs';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { asClass } from './as-class.mjs';

test("the numbers are the game's", () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  const value = (name) => { const at = page.indexOf(`\nconst ${name} = {`), from = page.indexOf('{', at); assert.ok(at > 0, `${name} moved in the game page`); return new Function(`return ${page.slice(from, /\}\s*;/g.exec(page.slice(from)).index + from + 1)}`)(); };
  assert.deepEqual(value('MOUNTS'), MOUNTS);
  const mount = value('MOUNT');
  for (const k in MOUNT) assert.equal(MOUNT[k], mount[k], `MOUNT.${k}`);
  assert.deepEqual(value('PET'), PET);
  assert.deepEqual(value('NECRO'), NECRO);
  assert.match(page, new RegExp(`\\nconst CROSSING_Z = ${CROSSING_Z};`));
});

const NET = 13173, TRAINING_NET = 40062, SHARD = 5944, DEAD = 40140, RAT_SHARD = 40120, MEAT = 2666;

test("the page takes a dead pet's body away when it's gone, and no other", () => {
  const { ServerNet } = loadGameModules().modules['app/net/server-net.js'], poofs = [];
  const body = { x: 1, y: 2, z: 3, root: {} }, net = Object.assign(Object.create(ServerNet.prototype), { wild: new Map(), bodies: new Map([[7, body]]), ctx: { creatures: {}, soulTaken: (r) => poofs.push(r) } });
  net._soul({ nid: 8, secs: 0, taken: true }); net._cgone({ nid: 7, dead: true });
  assert.ok(!body.removeMe);
  net._soul({ nid: 7, secs: 0, taken: true });
  assert.ok(body.removeMe && !net.bodies.size && poofs.length === 1);
});

test('F123: a rider who dies leaves their mount by the body until they get up; then it goes in a puff', (t) => {
  let now = 1000; t.mock.method(performance, 'now', () => now);
  const { ServerNet } = loadGameModules().modules['app/net/server-net.js'];
  const look = (gone, far = 200) => {
    const list = [], puffs = [], g = { x: 1, y: 2, z: 3, yaw: 0.5, maxHp: 10, root: {} }; list.push(g);
    const rp = { id: 1, rideGhost: g, buf: [{ s: [] }], fight: { cancel() {} }, view: { loaded: true, clips: {}, playPreview() {}, stopPreview() {} } };
    const w = { nid: 7, x: 1, y: 2, z: 3, yaw: 0.5, pct: 100, r: g }, net = Object.assign(Object.create(ServerNet.prototype), { wild: new Map([[7, w]]), bodies: new Map(), remotes: new Map([[1, rp]]), loading: 0,
      ctx: { hero: {}, myPos: () => ({ x: 0, z: 0 }), creatures: { list, despawn(r) { list.splice(list.indexOf(r), 1); }, poof(x) { puffs.push(x); } } } });
    const frame = (ms) => { now += ms; if (rp.fell) net._lies(rp); net._wildBodies(); net._mountsGo(); };
    net._fell({ id: 1, x: 1, y: 2, z: 3, yaw: 0 });
    if (gone) net._cgone({ nid: 7, dead: false }); else { Object.assign(w, { x: far, z: 3 }); net._wildNow(w); }   // the server has it by their bed
    frame(3000); assert.ok(list.includes(g) && g.x === 1 && g.net.x === 1 && !puffs.length, 'it waits');
    return { g, w, net, list, puffs, frame };
  };
  let q = look(true); q.frame(2000); assert.ok(!q.list.length && q.puffs.length === 1); q.frame(100); assert.equal(q.puffs.length, 1);
  q = look(false, 60); q.frame(2000); assert.ok(q.list.includes(q.g) && q.g.x === 60 && q.g.net.x === 60); assert.deepEqual(q.puffs, [1, 60]);
  q = look(false, 2); q.frame(2000); assert.ok(q.g.net.x === 2 && !q.puffs.length, 'their bed is right there: it walks');
  q = look(true); q.net._forgetWild(); assert.ok(!q.list.length && !q.net.waiting.size, 'you went to another area');
});

test('F128: whoever dies in the saddle falls beside the animal, on their own screen and on a friend\'s', () => {
  const { rideOn } = loadGameModules().modules['app/view/riding.js'], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const fall = (more, wide) => {
    const root = new THREE.Object3D(), body = new THREE.Object3D(), bones = {}; root.add(body); root.position.set(10, 0, 10);
    for (const n of ['thigh.L', 'thigh.R']) { bones[n] = new THREE.Object3D(); bones[n].position.y = 0.8; body.add(bones[n]); }
    const view = { loaded: true, root, body, rig: { bone: (n) => bones[n] }, ...more };
    rideOn(view, { root: null }, 0, 'sit');                        // (no animal to sit on here: only the rider that remembers it)
    Object.assign(view.ride, { last: V(10, 1.6, 10), w: 1, side: more.preview ? -1 : 1 /* a friend may have seen you get on from the other side */, fit: { wide: [0.1, wide] } });
    for (let i = 0; i < 60; i++) view.ride.pose(view, 1 / 60);
    return body.position;
  };
  for (const more of [{ isDead: () => true }, { preview: { name: 'Dead' } }]) for (const wide of [0.2, 0.4]) {
    const p = fall(more, wide); assert.ok(Math.abs(p.x - 0.7 - wide) < 0.01 && Math.abs(p.y) < 0.01 && Math.abs(p.z) < 0.01, `${Object.keys(more)} ${wide}: ${p.toArray()}`);
  }
});

test('the training net works on the Home Island, and not on the Hunting Island or anywhere else', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  assert.match(page, /const starterShore = \(z\) => areaKey === 'island' && \(!world\.home \|\| z < CROSSING_Z\);/);
  assert.equal(homeIsland('island', CROSSING_Z - 60), true);
  assert.equal(homeIsland('island', CROSSING_Z + 60), false);
  assert.equal(homeIsland('rookgaard', CROSSING_Z - 60), false);
});

test('pets and mounts on a server', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-pets-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.world.start_area = 'rookgaard';
  config.database.file = path.join(dir, 'world.db');
  const errors = [], server = await startServer({ config, areas: ['island', 'rookgaard'], log: { info() {}, warn() {}, error(m, e) { errors.push(m); console.error(m, e); } } }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await wait(20); } throw new Error('never happened: ' + what); };
  const post = async (url, body, token) => (await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } })).json();
  async function player(name) {
    await post('/api/register', { account: name.toLowerCase(), password: 'a long password' });
    const { token } = await post('/api/login', { account: name.toLowerCase(), password: 'a long password' });
    const made = asClass(server.ctx, await post('/api/characters', { name, look: {} }, token), 'knight');
    const p = { id: made.character.id, async enter() {
      const ws = p.ws = new WebSocket(`ws://localhost:${server.port}/ws`);
      p.got = [];
      ws.on('message', (d) => { const m = JSON.parse(d); const r = ctx.checked?.(m); if (r && !r.ok) errors.push(r.error); p.got.push(m); });
      ws.on('open', () => p.send({ t: 'enter', token, characterId: p.id, protocol: 1, gameVersion: '0.7.374' }));
      await until('welcome', () => p.of('welcome')[0]);
      p.s = ctx.players.get(p.id);
      p.s.motion.first = false;
      p.seq = 0;
    } };
    p.send = (m) => p.ws.send(JSON.stringify(m));
    p.pet = (m) => p.send({ t: 'pet', ...m });
    p.of = (k) => p.got.filter((m) => m.t === k);
    p.said = (re) => until(String(re), () => p.of('sys').some((m) => re.test(m.text)));
    p.inv = () => inventoryOf(ctx, p.s);
    p.give = (...ids) => change(ctx, [p.s], () => { for (const id of ids) assert.ok(p.inv().give(id, 1), `room for ${id}`); });
    await p.enter();
    return p;
  }
  ctx.checked = (await import('../shared/protocol.mjs')).checkServer;
  const anna = await player('Anna'), ben = await player('Ben');
  // a quiet field: no other creatures
  const C = ctx.creatures.get('rookgaard');
  for (const s of C.slots) { for (const r of [...s.alive]) C.remove(r); s.due = []; s.alive = []; }
  C.slots.length = 0;
  const P = () => anna.s.pos, near = (kind, d = 1.2) => C.add(kind, P().x + d, P().z, 0, P().y);
  const pets = () => anna.inv().L.pets || [];
  const mine = (id) => [...C.sim.petsHere].find((r) => r.petRec.id === id);
  change(ctx, [anna.s], () => { anna.inv().L.equip.pack = 1988; anna.inv().changed(); });

  await t.test('a net only holds a small creature in red health, close by', async () => {
    const rat = near('Rat');
    anna.pet({ op: 'catch', nid: rat.nid, item: NET });
    await anna.said(/need a net/);
    anna.give(NET);
    anna.pet({ op: 'catch', nid: rat.nid, item: NET });
    await anna.said(/too lively/);
    rat.hp = 1; rat.x = P().x + 9;
    anna.pet({ op: 'catch', nid: rat.nid, item: NET });
    await wait(150);
    assert.equal(pets().length, 0, 'too far away');
    rat.x = P().x + 1; rat.z = P().z; rat.goal = null;
    anna.pet({ op: 'catch', nid: rat.nid, item: NET });
    await anna.said(/Gotcha! You caught a rat\. It follows you now \(1\/3\).*2 catches left/);
    assert.ok(rat.pet && rat.hp === rat.maxHp);
    assert.equal(pets()[0].kind, 'Rat');
    const tag = await until('the other player hears whose it is', () => ben.of('pet').find((m) => m.nid === rat.nid));
    assert.deepEqual({ ...tag, id: 0 }, { t: 'pet', nid: rat.nid, owner: anna.id, id: 0, name: 'Rat', level: 1, ride: false });
    const troll = near('Troll');
    anna.pet({ op: 'catch', nid: troll.nid, item: NET });
    await anna.said(/bounces off the troll/);
    C.remove(troll);
    anna.give(TRAINING_NET);
    const r2 = near('Rat'); r2.hp = 1;
    anna.pet({ op: 'catch', nid: r2.nid, item: TRAINING_NET });
    await anna.said(/only works on the Home Island/);
    C.remove(r2);
  });

  await t.test('it follows its own owner, takes orders from nobody else, and keeps its name', async () => {
    const rat = mine(pets()[0].id);
    ben.pet({ op: 'order', order: 'stay', nids: [rat.nid] });
    await ben.said(/near enough to hear/);
    anna.pet({ op: 'order', order: 'name', nids: [rat.nid], val: ' <b>Nibbles ' });
    await until('the new name', () => ben.of('pet').some((m) => m.name === 'bNibbles'));
    anna.pet({ op: 'order', order: 'stay', nids: [rat.nid] });
    await until('stay', () => pets()[0].cmd.move === 'stay');
    const at = { x: rat.x, z: rat.z };
    const home = { ...P() }, spot = ctx.world.standSpot('rookgaard', home.x + 9, home.z);
    place(ctx, anna.s, spot); anna.s.motion.first = false;
    await wait(1200);
    assert.ok(Math.hypot(mine(pets()[0].id).x - at.x, mine(pets()[0].id).z - at.z) < 1.5, 'it stayed');
    anna.pet({ op: 'order', order: 'return', nids: [mine(pets()[0].id).nid] });
    await until('it comes', () => { const r = mine(pets()[0].id); return Math.hypot(r.x - P().x, r.z - P().z) < 4; }, 500);
    anna.pet({ op: 'order', order: 'combat', nids: [mine(pets()[0].id).nid], val: 'nonsense' });
    await anna.said(/doesn't understand/);
    place(ctx, anna.s, home); anna.s.motion.first = false;
  });

  await t.test('sent at a creature it fights, learns, and the owner gets the experience', async () => {
    await until('the rat is back', () => mine(pets()[0].id));
    const rat = mine(pets()[0].id), prey = near('Rat', 2), xp = anna.s.character.xp;
    prey.hp = 1;
    Object.assign(rat, { x: P().x + 1, z: P().z });   // pets don't find a way round walls, in the game either
    rat.petMul = 50; rat.calmUntil = 0;
    anna.pet({ op: 'order', order: 'attack', nids: [rat.nid], foe: prey.nid });
    await until('the kill', () => prey.dead, 600);
    await until('experience', () => anna.s.character.xp > xp);
    assert.ok(pets()[0].exp > 0 && pets()[0].tries > 0);
    await until('others see its bites', () => ben.of('hit').some((m) => m.from.nid === rat.nid && m.to.nid === prey.nid));   // it still has to reach his game
  });

  await t.test('into a shard and out again; dead, its soul goes in one and the necromancer brings it back', async () => {
    const { id } = pets()[0], exp = pets()[0].exp, use = (item) => anna.send({ t: 'inv', op: 'use', from: `bag:${anna.inv().bagIndex(item)}`, item });
    anna.give(SHARD, SHARD);
    use(SHARD);
    await anna.said(/goes into the soul shard/);
    assert.equal(pets().length, 0);
    assert.ok(!mine(id) && anna.inv().bagIndex(RAT_SHARD) >= 0);
    use(RAT_SHARD);
    await anna.said(/bursts out/);
    assert.equal(pets()[0].id, id);
    assert.equal(pets()[0].exp, exp);
    const rat = mine(id);
    assert.ok(rat, 'it is there at once');
    C.sim.hit(rat, 9999, rat.x, rat.z, { blockArmor: false });   // armour blocks a blow now and then
    await anna.said(/Your rat died/);
    assert.equal(pets().length, 0);
    use(SHARD);
    await anna.said(/seal your rat's soul/);
    assert.ok(anna.inv().bagIndex(DEAD) >= 0);
    const talk = (topic) => change(ctx, [anna.s], () => ctx.npcInfo(anna.s, 'Necromancer Mortis', topic));
    assert.match(talk('necro-revive').text, /1,\d00 gold/);
    assert.match(talk('necro-revive-yes').text, /patient/, 'not without the gold');
    change(ctx, [anna.s], () => anna.inv().give(2152, 20));
    assert.match(talk('necro-revive-yes').text, /breathes again/);
    assert.equal(pets()[0].id, id);
    assert.equal(anna.inv().bagIndex(DEAD), -1);
    await until('it stands there again', () => mine(id));
  });

  await t.test('F193: told to stay on another map, then sealed: out of the shard it comes with you; and you can let a pet go for good', async () => {
    const { id } = pets()[0], use = (item) => anna.send({ t: 'inv', op: 'use', from: `bag:${anna.inv().bagIndex(item)}`, item });
    change(ctx, [anna.s], () => { Object.assign(pets()[0].cmd, { move: 'stay', stay: { x: 0, y: 0, z: 0, area: 'rookgaard' } }); anna.inv().give(SHARD); });
    anna.got.length = 0; use(SHARD); await anna.said(/goes into the soul shard/);
    Object.assign(anna.inv().L.shardPets[0].cmd.stay, { area: 'lootalulu' });
    use(RAT_SHARD); await anna.said(/\(level \d+\) bursts out/);
    assert.equal(pets()[0].cmd.move, 'follow'); assert.ok(mine(id));
    // three that fit in no shard: it says what helps, and one can go
    const kept = structuredClone(pets());
    change(ctx, [anna.s], () => { pets().splice(0, 9, ...['Wolf', 'Bear', 'Sheep'].map((kind, i) => ({ id: `p${i}full`, kind, exp: 0, skill: 10, tries: 0 }))); anna.inv().give(RAT_SHARD); anna.inv().changed(); });
    use(RAT_SHARD); await anna.said(/already have 3 pets\. Let one go first/);
    await until('the bear', () => mine('p1full'));
    const bear = mine('p1full'), theirs = bear.nid;
    ben.pet({ op: 'free', nid: theirs }); await ben.said(/Go closer to your pet/);
    assert.equal(pets().length, 3, "nobody lets go somebody else's");
    for (const op of ['free', 'shard']) {
      anna.got.length = 0; bear.ridden = true; anna.pet({ op, nid: theirs }); await anna.said(/Get off it first/); bear.ridden = null;
    }
    assert.equal(pets().length, 3, 'not while you ride it');
    anna.pet({ op: 'free', nid: theirs }); await anna.said(/Bear goes back to the wild\./);
    assert.deepEqual(pets().map((r) => r.kind), ['Wolf', 'Sheep']); assert.ok(!mine('p1full') && !C.byNid(theirs));
    change(ctx, [anna.s], () => { pets().splice(0, 9, ...kept); anna.inv().takeOne(anna.inv().bagIndex(RAT_SHARD)); anna.inv().changed(); });
    await until('the rat again', () => mine(id));
  });

  await t.test('L150: with a full backpack its shard joins those in the chest, and all of them come out again', async () => {
    const { id } = pets()[0], inv = anna.inv(), had = structuredClone([inv.L.bag, inv.L.stack, inv.data.chest, inv.data.chestStack]);
    const use = (item) => anna.send({ t: 'inv', op: 'use', from: `bag:${inv.bagIndex(item)}`, item });
    change(ctx, [anna.s], () => { inv.data.chest = []; inv.data.chestStack = {}; inv.putAway(RAT_SHARD, 4); inv.give(SHARD, 2); while (inv.give(2376)); });
    anna.got.length = 0;
    use(SHARD);
    await anna.said(/goes into the soul shard/);
    assert.deepEqual([inv.data.chest, inv.data.chestStack], [[RAT_SHARD], { [RAT_SHARD]: 5 }], 'one place with five, not two that both say four');
    change(ctx, [anna.s], () => { inv.L.bag = []; inv.L.stack = {}; inv.fromChest(0); });
    assert.equal(inv.count(RAT_SHARD), 5); assert.equal(inv.data.chest.length, 0);
    use(RAT_SHARD);
    await anna.said(/bursts out/);
    assert.equal(pets()[0].id, id);
    change(ctx, [anna.s], () => { [inv.L.bag, inv.L.stack, inv.data.chest, inv.data.chestStack] = had; inv.changed(); });
    await until('it stands there again', () => mine(id));
  });

  await t.test("whom it fights and where it waits is told, a sealed soul's body goes, and Recall all fetches it from another area", async () => {
    const id = pets()[0].id, rat = mine(id), foe = near('Rat', 3), line = () => anna.of('pet').filter((m) => m.nid === rat.nid).at(-1);
    foe.maxHp = foe.hp = 5000;
    rat.petTarget = foe;                    // by itself: nobody ordered it
    await until('foe', () => line()?.foe === foe.nid && ben.of('pet').some((m) => m.foe === foe.nid));
    anna.pet({ op: 'order', order: 'return', nids: [rat.nid] });
    await until('no foe', () => line().foe === undefined);
    C.remove(foe);
    anna.got.length = 0;
    anna.pet({ op: 'order', order: 'goto', nids: [rat.nid], x: rat.x, y: rat.y, z: rat.z });
    await until('its owner hears that it waits', () => anna.of('invset').some((m) => m.slots.mine?.pets?.[0]?.cmd.move === 'stay'), 500);
    // away to another area without it, and Recall all
    const home = { area: 'rookgaard', ...P() };
    place(ctx, anna.s, { area: 'island', ...ctx.world.spawnPoint('island') }); anna.s.motion.first = false;
    const there = ctx.creatures.get('island').sim;
    await wait(1200);
    assert.ok(!there.petsHere.length && pets()[0].cmd.move === 'stay', 'it waits');
    anna.pet({ op: 'order', order: 'recall', val: 'guards' });
    await wait(200);
    assert.ok(!there.petsHere.length, 'another group was called');
    anna.pet({ op: 'order', order: 'recall' });
    await until('it came', () => there.petsHere.some((r) => r.petRec.id === id));
    assert.equal(pets()[0].cmd.move, 'follow');
    place(ctx, anna.s, home); anna.s.motion.first = false;
    await until('back again', () => mine(id));
    // its body, on both screens
    const rec = { id: 'px', kind: 'Rat', exp: 0, skill: 10, tries: 0 };
    change(ctx, [anna.s], () => { pets().push(rec); anna.inv().changed(); });
    const second = await until('a second rat', () => mine('px'));
    await until('both see it', () => [anna, ben].every((p) => p.of('cspawn').some((m) => m.nid === second.nid)));
    C.sim.hit(second, 9999, second.x, second.z, { blockArmor: false });
    await until('dead', () => ben.of('cgone').some((m) => m.nid === second.nid && m.dead));
    Object.assign(second, { x: P().x, z: P().z });
    anna.give(SHARD); await wait(300);
    anna.send({ t: 'inv', op: 'use', from: `bag:${anna.inv().bagIndex(SHARD)}`, item: SHARD });
    await until('the body went', () => [anna, ben].every((p) => p.of('soul').some((m) => m.nid === second.nid && !m.secs)));
    change(ctx, [anna.s], () => { anna.inv().L.deadShards = []; anna.inv().L.bag.splice(anna.inv().bagIndex(DEAD), 1); anna.inv().changed(); });
  });

  let wolf;
  await t.test('a wolf gives up when worn out and is tamed with meat', async () => {
    wolf = near('Wolf', 1.6);
    anna.pet({ op: 'feed', nid: wolf.nid });
    await anna.said(/too wild/);
    C.sim.hit(wolf, Math.ceil(wolf.maxHp * 0.75), P().x, P().z, { by: anna.s, blockArmor: false });
    wolf.hp = Math.min(wolf.hp, Math.floor(wolf.maxHp * 0.25));
    await anna.said(/The wolf is worn out\. Feed it .* You have none/);
    anna.give(MEAT, MEAT, MEAT);
    const meat = anna.inv().count(MEAT);
    for (let i = 0; i < 3; i++) { wolf.x = P().x + 1.6; wolf.z = P().z; anna.pet({ op: 'feed', nid: wolf.nid }); await wait(120); }
    await anna.said(/You tamed a wolf! It follows you now \(2\/3\).*55% faster/);
    assert.ok(wolf.pet && pets()[1].kind === 'Wolf' && pets()[1].cmd.group === 'mounts');
    assert.ok(anna.inv().bagIndex(MEAT) < 0 || anna.inv().count(MEAT) === meat - 3);
  });

  await t.test('riding: faster, seen by others, only your own, and fighting gets you off', async () => {
    const { swift } = anna.s;
    assert.equal(swift, undefined);
    ben.pet({ op: 'ride', nid: wolf.nid });
    await ben.said(/can't ride that/);
    anna.pet({ op: 'ride', nid: wolf.nid });
    await until('others see the rider', () => ben.of('pet').some((m) => m.nid === wolf.nid && m.ride));
    assert.equal(anna.s.swift.mul, 1.55);
    // the mount stands under its rider
    const { x, y, z } = P();
    let step = null;
    for (let i = 0; i < 16 && !step; i++) { const a = i / 16 * Math.PI * 2, to = { x: x + Math.sin(a) * 0.8, y, z: z + Math.cos(a) * 0.8 }; if (!ctx.world.step('rookgaard', P(), to)) step = to; }
    anna.send({ t: 'move', seq: ++anna.seq, ...step, yaw: 1, vx: 0, vz: 0, anim: 'sit', area: 'rookgaard' });
    await until('the move', () => Math.hypot(P().x - x, P().z - z) > 0.5);
    await until('the wolf under it', () => Math.hypot(wolf.x - P().x, wolf.z - P().z) < 0.01 && wolf.yaw === P().yaw);
    const foe = near('Rat', 1);
    anna.send({ t: 'attack', target: { nid: foe.nid }, kind: 'melee' });
    await until('off', () => !wolf.ridden && ben.of('pet').findLast((m) => m.nid === wolf.nid).ride === false);
    C.remove(foe);
    assert.equal(anna.s.swift, null);   // no mount speed after getting off (L11)
    // being put somewhere else gets you off too
    wolf.x = P().x + 1; wolf.z = P().z;
    anna.pet({ op: 'ride', nid: wolf.nid });
    await until('on again', () => wolf.ridden);
    place(ctx, anna.s, { ...P() });
    await until('off again', () => !wolf.ridden);
    anna.s.motion.first = false;
  });

  await t.test('pets leave with their owner and are there again at the next login', async () => {
    const before = pets().map((p) => p.id);
    anna.s.battleAt = 0;   // no battle in the last minute (sleepers.test.mjs tests that rule)
    anna.send({ t: 'bye' });
    await until('gone', () => !ctx.players.has(anna.id) && !C.sim.petsHere.length);
    await until('told', () => ben.of('cgone').some((m) => m.nid === wolf.nid && !m.dead));
    await wait(100);
    await anna.enter();
    await until('both back', () => C.sim.petsHere.length === 2);
    assert.deepEqual(pets().map((p) => p.id), before);
  });

  await t.test('an old character with several classes hears where things and pets went, once, and a waiting pet comes when there is room (F206)', async () => {
    ben.s.battleAt = 0; ben.send({ t: 'bye' });
    await until('ben gone', () => !ctx.players.has(ben.id)); await wait(100);
    const c = ctx.db.characters.byId(ben.id), pet = (kind, name) => ({ id: 'f206' + name, kind, name, exp: 0, skill: 10, tries: 0 }), L = c.data.inv.legends;
    L.knight = { ...L.knight, bag: Array(20).fill(2376), pets: [pet('Wolf', 'Ash'), pet('Wolf', 'Birch')] };
    L.druid = { exp: 9e4, equip: {}, bag: Array(6).fill(2376), stack: {}, pets: [pet('Bear', 'Cedar'), pet('Bear', 'Dogwood')] };
    assert.ok(ctx.db.characters.save(c));
    await ben.enter();
    await ben.said(/All your classes carry the same backpack/); await ben.said(/\d+ things didn't fit and went to your chest\. Any depot/); await ben.said(/Three pets can follow you\. Dogwood \(Bear\) waits until there is room/);
    { const lines = ben.of('sys').filter((m) => m.joined); assert.equal(lines.length, 3); assert.ok(lines[0].joined.first && lines[0].joined.away > 0); assert.deepEqual(lines[0].joined.rest, ['Dogwood (Bear)']); }   // L202: for the page's window
    const inv = ben.inv(), swords = [...inv.L.bag, ...inv.data.chest].filter((i) => i === 2376).length;
    assert.equal(swords, 26); assert.equal(inv.L.pets.length, 3);
    await wait(1300); assert.equal(inv.L.petsRest.length, 1, 'no room yet');
    change(ctx, [ben.s], () => { inv.L.pets.shift(); inv.changed(); });
    await ben.said(/There is room: Dogwood \(Bear\) follows you again/);
    assert.deepEqual([inv.L.pets.map((x) => x.name), inv.L.petsRest], [['Birch', 'Cedar', 'Dogwood'], []]);
    await until('Dogwood in the world', () => [...C.sim.petsHere].some((r) => r.petRec.name === 'Dogwood'));
    ben.s.battleAt = 0; ben.send({ t: 'bye' }); await until('gone again', () => !ctx.players.has(ben.id)); await wait(100);
    await ben.enter(); await wait(500);
    assert.ok(!ben.of('sys').some((m) => /same backpack|didn't fit|waits/.test(m.text)), 'told once');
  });
  assert.deepEqual(errors, []);
});
