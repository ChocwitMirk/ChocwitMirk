// S43: a real server under attack. Players send thousands of random messages, garbage and floods; nothing may fail inside the
// server, and an honest player next to them must not notice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { CLIENT_TYPES, PET_ORDERS, PIECE_KINDS, check } from '../shared/protocol.mjs';
import { loadConfig } from '../src/config.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';
import { place } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

const FOR_MS = Number(process.env.FUZZ_MS) || 7000;   // long enough for every kind of message to get past the checks a few times
const seed = Number(process.env.FUZZ_SEED) || Date.now() % 1e9;
let state = seed;
const rnd = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const one = (list) => list[Math.floor(rnd() * list.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

/** a message with fields that mostly pass the checker, so it reaches the code behind it */
function message(ctx, me) {
  const P = me.pos, near = () => (rnd() - 0.5) * one([2, 8, 40, 9000]), ids = [...ctx.players.keys(), 1, 999999], nids = (ctx.creatures.get(me.area)?.sim.list || []).filter((r) => r.asleep || Math.hypot(r.x - P.x, r.z - P.z) < 30).slice(0, 20).map((r) => r.nid).concat(1);
  const word = () => one(['Cipfried', 'Xodet', 'constructor', '__proto__', 'toString', "'; DROP TABLE accounts; --", 'exori', 'jab', '<img src=x onerror=alert(1)>', 'x']);
  const at = () => one(['bag:0', `bag:${int(0, 6)}`, 'chest:0', 'slot:weapon', 'slot:safe', 'slot:constructor', 'bag', 'chest']), yaw = rnd() * 7 - 3.5;
  const item = one([...inventoryOf(ctx, me).L.bag, 2148, 5901, 7618, 1]);
  const objects = ctx.db.worldObjects.forArea(me.area).map((r) => r.id).concat(1);
  const make = {
    move: () => ({ seq: me.seq + int(-1, 3), x: P.x + near(), y: P.y + near() / 4, z: P.z + near(), yaw, vx: 0, vz: 0, anim: word(), area: one([me.area, 'island', 'nowhere']) }),
    look: () => ({ look: { outfit: word(), hair: { style: word(), color: word() }, worn: one([null, {}, { shirt: word() }]), height: one([1, -5, word()]) } }),
    shoot: () => ({ ...(rnd() < 0.5 && { move: word() }) }),
    chop: () => { const w = one([...(ctx.walls?.get(me.area) || []), { x: P.x + near(), z: P.z + near() }]); return { x: w.x, z: w.z, ...(rnd() < 0.5 && { move: word() }) }; },
    attack: () => ({ target: one([{ nid: one(nids) }, { player: one(ids) }]), kind: one(['melee', 'ranged', 'wand']), ...(rnd() < 0.5 && { move: word() }) }),
    decor: () => ({ d: one(['w_bench', 't_rat', 'stand', 'f_table', 'nope']), x: P.x + near(), y: P.y, z: P.z + near(), yaw: rnd() * 6, ...(rnd() < 0.3 && { it: item }) }),
    craft: () => (rnd() < 0.5 ? { id: one([40310, 40301, 1, item]) } : { slot: one(['weapon', 'shield', 'head']) }),
    sew: () => ({ part: one(['shirt', 'pants', 'shoes', 'hat']) }),
    chest: () => ({}),
    bridge: () => ({ i: one([0, 1, 7]) }),
    airdrop: () => ({}),
    pluck: () => ({ yaw }),
    dis: () => ({ d: one([null, { k: 'l', n: 'Wolf' }, { k: 'i', id: item, n: 1 }]) }),
    train: () => ({ station: one(['melee', 'archery', 'spar', 'magic']), on: rnd() < 0.6 }),
    hq: () => ({ act: one(['chart', 'light', 'cave', 'helmet']) }),
    fish: () => ({ caught: rnd() < 0.5, ...(rnd() < 0.7 && { kind: one([2667, 2669, 2670, 1, item]) }), x: P.x + near(), z: P.z + near(), ...(rnd() < 0.5 && { bait: true }) }),
    card: () => ({ d: one(['hunter', 'driftwood', word()]) }),
    star: () => ({ id: one(['stride', 'sprint', 'constructor', word()]) }),
    point: () => ({}),
    playas: () => ({ vocation: one(['none', 'knight', 'druid', 'monk', word()]) }),
    falcon: () => ({}),
    noticed: () => ({ id: one(['classes8', 'pvpSoon10', 'raidsOn20', 'classes' + int(0, 999), word()]) }),
    block: () => ({ on: rnd() < 0.5, ...(rnd() < 0.5 && { held: rnd() < 0.5 }) }),
    cast: () => ({ spell: word() }),
    makerune: () => ({ rune: one(['sd', 'lmm', 'uh', 'blank', 'constructor', word()]) }),
    rune: () => ({ rune: one(['sd', 'lmm', 'uh', 'gfb', 'paralyze', word()]), ...(rnd() < 0.5 && { target: one([{ nid: one(nids) }, { player: one(ids) }]) }) }),
    inv: () => { const op = one(['move', 'equip', 'unequip', 'use', 'drop']), from = at(), bag = inventoryOf(ctx, me).L.bag; return { op, from, item: rnd() < 0.7 && from.startsWith('bag:') ? bag[from.slice(4)] ?? item : item, ...(op === 'move' && { to: at() }), ...(rnd() < 0.3 && { count: int(1, 200) }) }; },
    pickup: () => ({ gid: one(objects) }),
    loot: () => ({ corpse: one(nids), ...(rnd() < 0.5 ? { all: true } : { slot: int(0, 5) }) }),
    pet: () => { const op = one(['catch', 'feed', 'ride', 'off', 'shard', 'free', 'order', 'order']); return { op, ...(op === 'order' ? { order: one(PET_ORDERS), nids: [one(nids)], val: one([word().slice(0, 40), 2, true]), foe: one(nids), x: P.x + near(), y: P.y, z: P.z } : { nid: one(nids), item: one([13173, 40062, 1]) }) }; },
    npc: () => ({ npc: one(['Cipfried', 'Xodet', word()]), ...one([{ say: 'hi', open: true }, { say: one(['hi', 'trade', 'deposit all', 'upgrade', 'enchant', 'salvage', 'hoe', 'withdraw 99999999999', 'yes', word()]) }, { buy: { item, n: int(1, 1e6) } }, { sell: { item, all: true } }]) }),
    build: () => ({ kind: one(PIECE_KINDS), tier: one(['thatch', 'wood', 'stone']), x: P.x + near(), y: P.y, z: P.z + near(), yaw: one([0, yaw, Math.PI / 2]) }),
    piece: () => ({ op: one(['remove', 'repair', 'open', 'close', 'sleep']), id: one(objects) }),
    gather: () => ({ yaw, ...(rnd() < 0.5 && { axe: true }) }),
    douse: () => ({}),
    farm: () => { const op = one(['till', 'water', 'reap', 'mine', 'pan', 'plant', 'harvest', 'clear', 'grave']), cell = () => Math.floor(P.x + int(-2, 2)) + '_' + Math.floor(P.z + int(-2, 2)); return { op, ...(['till', 'water', 'reap', 'mine', 'pan', 'grave'].includes(op) ? { yaw } : { id: one([cell(), cell(), '0_0']) }), ...(op === 'plant' && { item: one([2684, item]) }) }; },
    party: () => { const op = one(['invite', 'accept', 'decline', 'leave', 'kick', 'ff']); return { op, id: one(ids), ...(op === 'ff' && { on: true }) }; },
    chat: () => ({ ch: one(['say', 'yell', 'party']), text: one([word(), '/party', '/party invite ' + word(), '/kick Honest', '/shutdown', '/ban Honest', '/goto island']) }),
    emote: () => ({ id: word() }),
    pin: () => ({ x: P.x + int(-5, 5), y: P.y, z: P.z + int(-300, 5), kind: one(['enemy', 'place']), label: word() }),
    fx: () => ({ ar: me.area, o: 's', n: one(['missile', 'burst', 'shot', 'whirlwind']), a: [word(), [1, 2, { x: null }]] }),
    travel: () => ({ to: one(['island', 'underwater', 'constructor']) }),
    ping: () => ({ n: 1 }), pong: () => ({ n: 1 }),
  };
  const t = one(CLIENT_TYPES.filter((x) => x !== 'bye' && x !== 'enter'));
  assert.ok(make[t], `test/fuzz.test.mjs doesn't try "${t}" yet: add it to message()`);
  return { t, ...make[t]() };
}

test('random messages, garbage and floods', { timeout: 240000 }, async (t) => {
  t.diagnostic(`FUZZ_SEED=${seed}`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-fuzz-')), errors = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, log: { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e?.stack ?? ''}`) } }), { ctx } = server;
  ctx.game['app/game/build.js'].Build.prototype.anywhere = true;   // so that they get to build, on ground where no house may go any more (F163)
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const url = `http://localhost:${server.port}`, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (what, fn) => { for (let i = 0; i < 300; i++) { const v = fn(); if (v) return v; await wait(20); } throw new Error('never happened: ' + what); };
  const post = async (where, body, token) => (await fetch(url + where, { method: 'POST', body: JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {} })).json();
  async function join(name) {
    await post('/api/register', { account: name, password: 'a long password' });
    const { token } = await post('/api/login', { account: name, password: 'a long password' });
    const { character } = asClass(server.ctx, await post('/api/characters', { name, look: {} }, token), 'knight');
    const p = { ws: new WebSocket(url.replace('http', 'ws') + '/ws'), got: [], closed: false };
    p.ws.on('error', () => {}); p.ws.on('close', () => { p.closed = true; }); p.ws.on('message', (d) => { if (p.keep) p.got.push(JSON.parse(d)); });
    await new Promise((r) => p.ws.on('open', r));
    p.send = (m) => p.ws.send(typeof m === 'string' || Buffer.isBuffer(m) ? m : JSON.stringify(m));
    p.send({ t: 'enter', token, characterId: character.id, protocol: 1, gameVersion: '1' });
    p.me = await until('entering', () => ctx.players.get(character.id));
    return p;
  }
  const honest = await join('Honest'); honest.keep = true;
  const crowd = [];
  for (const n of ['Mallory', 'Trudy', 'Oscar', 'Eve']) crowd.push(await join(n));
  for (const { me } of crowd) change(ctx, [me], () => { const inv = inventoryOf(ctx, me); inv.L.exp = 20000; for (const [id, n] of [[1294, 90], [5901, 500], [90010, 300], [90011, 300], [7618, 5], [2684, 50], [2552, 1], [7734, 1], [2553, 1], [40201, 1], [40200, 1], [40202, 1], [2148, 90]]) inv.give(id, n); });

  // out in the woods, where there are wolves, trees and room to build, and far enough apart to build at all
  for (const [i, p] of crowd.entries()) place(ctx, p.me, { area: 'rookgaard', ...ctx.world.standSpot('rookgaard', -120 + 16 * (i % 2), -160 + 16 * (i >> 1)) });
  const sleeper = await join('Sleepy');
  change(ctx, [sleeper.me], () => { inventoryOf(ctx, sleeper.me).L.exp = 20000; inventoryOf(ctx, sleeper.me).give(2148, 50); });
  place(ctx, sleeper.me, { area: 'rookgaard', ...ctx.world.standSpot('rookgaard', -112, -152) });
  sleeper.send({ t: 'bye' });
  await until('Sleepy falls asleep', () => ctx.db.sleepers.get(sleeper.me.character.id));
  const kinds = {}, { create } = ctx.db.worldObjects;
  ctx.db.worldObjects.create = (o) => { kinds[o.kind] = (kinds[o.kind] || 0) + 1; return create(o); };
  // first a few things that must work, so the attack surely reaches a world with buildings and things on the ground
  for (const { me, send } of crowd) {
    const { x, y, z } = me.pos, bag = inventoryOf(ctx, me).L.bag;
    send({ t: 'build', kind: 'foundation', tier: 'thatch', x, y, z: z + 4, yaw: 0 });
    send({ t: 'inv', op: 'drop', from: 'bag:0', item: bag[0], count: 1 });
  }
  await until('building and dropping things', () => kinds.build >= 1 && kinds.item >= 1);
  let sent = 0, reached = 0, slowest = 0;
  const from = Date.now();
  // a busy computer gets fewer rounds done in that time: it goes on until enough of them reached the game
  while (Date.now() - from < FOR_MS || (reached <= 500 && Date.now() - from < FOR_MS + 60000)) {
    for (const p of crowd) for (let i = 0; i < 2; i++) { const m = message(ctx, p.me); if (check(m).ok) { reached++; p.send(m); } sent++; }
    const asked = performance.now(); honest.got.length = 0; honest.send({ t: 'ping', n: 7 });
    await until('the answer to an honest player', () => honest.got.some((m) => m.t === 'pong')); slowest = Math.max(slowest, performance.now() - asked);
    await wait(20);
  }
  t.diagnostic(`${reached} of ${sent} messages reached the game; slowest answer ${Math.round(slowest)} ms; built or dropped: ${JSON.stringify(kinds)}`);
  assert.deepEqual(errors, [], `FUZZ_SEED=${seed}`);
  assert.ok(crowd.every((p) => !p.closed), 'nobody was thrown out for messages the checker allows');
  assert.ok(reached > sent / 2 && reached > 500, `${reached} of ${sent} reached the game`);
  assert.ok(slowest < 1500, `an honest player waited ${Math.round(slowest)} ms`);
  assert.ok(ctx.players.has(honest.me.character.id), 'nobody can kick without being an admin');

  // garbage and floods end the connection, and only that one
  for (const bad of ['{', 'null', '[]', Buffer.from([0, 255, 1]), '{"t":"__proto__"}', JSON.stringify({ t: 'move' })]) for (let k = 0; k < 5; k++) if (!crowd[0].closed) crowd[0].send(bad);
  crowd[1].send('x'.repeat(5000));
  // after a pause of a busy computer the server allows 600 messages at once (what a break held up is no flood), so this one goes on
  const flood = () => { for (let i = 0; i < 200 && !crowd[2].closed; i++) crowd[2].send({ t: 'ping', n: i }); };
  await until('all three are out', () => { flood(); return crowd.slice(0, 3).every((p) => p.closed); });
  // half a request, a broken one, and one that goes away
  for (const raw of ['GET /api/info HTTP/1.1\r\nHost: x\r\n', '\0\0\0\r\n\r\n', 'POST /api/login HTTP/1.1\r\nHost: x\r\nContent-Length: 500\r\n\r\n{"a']) await new Promise((r) => { const s = net.connect(server.port, 'localhost', () => { s.write(raw); setTimeout(() => { s.destroy(); r(); }, 50); }); s.on('error', () => {}); });
  for (const p of ['/..%2f..%2fserver.ini', '/%2e%2e/%2e%2e/server/server.ini', '/.git/config', '/C:/Windows/win.ini', '/..\\server.ini']) assert.equal((await fetch(url + p)).status, 404, p);
  assert.equal((await fetch(url + '/api/info')).status, 200);
  assert.equal(honest.closed, false);
  assert.deepEqual(errors, []);
});
