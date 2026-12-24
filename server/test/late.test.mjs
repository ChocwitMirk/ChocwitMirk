// L14: a slow connection that stutters and breaks. Nobody honest is pulled back, thrown off or robbed of a blow, a shield raised in time
// counts, and nobody gets more done with it than time allows.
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
import { checkMove } from '../src/players.mjs';
import { block, guardWait, raised } from '../src/combat.mjs';
import { answered, begun, heard, seen, soon, tick, trail, waitFor } from '../src/late.mjs';
import { movesOf } from '../src/creature-moves.mjs';
import { shotStart, swing } from '../src/swings.mjs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { allClips } from '../tools/creature-clips.mjs';
import { startLag } from '../tools/lag.mjs';
import { loadTest } from '../tools/bots/index.mjs';
import { asClass } from './as-class.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, done, ms = 10000) => { for (const end = Date.now() + ms; Date.now() < end;) { const v = done(); if (v) return v; await sleep(15); } throw new Error(`no ${what}`); };
const game = loadGameModules().modules, page = fs.readFileSync(GAME_PAGE, 'utf8');

test('what a break held up counts, but over time nobody casts, shoots or swings faster than they may', () => {
  const T = Date.now() - 3000, s = {};
  heard(s, T); heard(s, T + 3000);
  // a spell of 1 s, three of them cast during the 3 s break and arriving at once
  let ready = 0, n = 0;
  for (let i = 0; i < 9; i++) { const from = begun(s, T / 1000 + 3, ready); if (from <= T / 1000 + 3) { ready = from + 1; n++; } }
  assert.ok(n >= 3 && n <= 4, `${n} spells after a break of 3 s`);
  // on a steady connection, cast as early as is let through, for a minute
  const steady = {}; ready = 0; n = 0;
  for (let t = 100; t < 160; t += 0.05) { const from = begun(steady, t, ready); if (from <= t) { ready = from + 1; n++; } }
  assert.ok(n <= 61, `${n} spells in a minute`);
  // wand bolts that take 0.5 s, each up to 0.3 s late: none is lost
  const mage = {}; let last = 0, lost = 0;
  for (let i = 0; i < 200; i++) { const now = last = Math.max(last, 100 + i * 0.6 + Math.random() * 0.3), from = shotStart(mage, now, 0.5); if (from === null) lost++; else mage.lastShot = from + 0.5; }
  assert.equal(lost, 0);
  // a sword's plain blows during a break of 2 s
  const { MOVES } = game['app/data/attacks.js'], sword = game['app/game/inventory.js'].itemById(2376), knight = {};
  heard(knight, Date.now() - 2000); heard(knight, Date.now());
  const now = Date.now() / 1000; let blows = 0;
  for (let i = 0; i < 20; i++) if (swing(game, knight, { vocation: 'knight', weapon: sword, move: MOVES[game['app/data/attacks.js'].ATTACK_PROFILES.knight.sword.L], now })) blows++;
  assert.ok(blows >= 3 && blows <= 11, `${blows} blows after a break of 2 s`);
});

test('you hit a creature where you saw it, and only as long ago as your connection takes', () => {
  const s = { pos: { x: 0, y: 0, z: 0 } }, r = { x: 6, y: 0, z: 0 };
  for (let t = 0; t <= 10; t++) trail(r, 100 + t / 10, { x: t < 5 ? 1 : 1 + (t - 5), y: 0, z: 0 });
  assert.equal(seen(s, r, 101), r, 'no lag, no looking back');
  for (let i = 0; i < 5; i++) answered(s, 0.5);
  assert.equal(seen(s, r, 101).x, 1);
  for (let i = 0; i < 5; i++) answered(s, 0.1);
  assert.equal(seen(s, r, 101).x, 3);
  for (let i = 0; i < 5; i++) answered(s, 50);
  assert.equal(s.rtt, 1, 'holding the answer to a ping back gives nobody more than a second');
  for (let i = 0; i < 5; i++) answered(s, 0.1);
  assert.equal(waitFor(s, true), 0); assert.ok(waitFor(s, false) >= 0.1 && waitFor(s, false) < 0.16);
});

test('every kind of creature has the moves its model has', () => {
  const { CREATURE_TYPES } = game['app/data/creature-types.js'], has = (kind) => Object.keys(movesOf(kind, CREATURE_TYPES[kind]) || {}).sort().join();
  assert.equal(movesOf('Rat', CREATURE_TYPES.Rat), null);
  assert.equal(has('Minotaur'), 'attack,attack2,flyup,hit,roar'); assert.equal(has('Bear'), 'attack,attack2'); assert.equal(has('Monk'), 'attack,attack2,flyup,hit'); assert.equal(has('Spider'), '');
  const files = allClips(), kept = JSON.parse(fs.readFileSync(new URL('../shared/creature-clips.json', import.meta.url), 'utf8'));
  for (const [f, clips] of Object.entries(files)) assert.deepEqual(kept[f], clips, `${f}.glb changed: run node tools/creature-clips.mjs`);
});

test('when a raised shield parries on an unsteady connection, on a busy server too', () => {
  /** a bite at 0 s. `up`: when the shield goes up; `slow`: how much later than it should each tick comes. -> what became of the bite */
  const bite = ({ up, rtt = 0.2, jitter = 0, slow = 0 }) => {
    const T = 1e9, ctx = { game: loadGameModules().modules, tick: { now: T }, log: { warn() {}, error(m, e) { throw e; } } }, bear = { x: 0, z: 1 };
    const s = { character: { vocation: 'knight', name: 'x', data: { inv: { legends: { knight: { bag: [], stack: {}, equip: { weapon: 2376, shield: 2512 } } } } } }, pos: { x: 0, y: 0, z: 0, yaw: 0 }, rtt, jitter, send() {} };
    let out;
    const raise = () => block(s, { on: true }, ctx), land = () => { out = raised(ctx, s, bear, 100).blocked; };
    if (up <= 0) { ctx.tick.now = T + up * 1000; raise(); ctx.tick.now = T; }
    const wait = guardWait(ctx, s);
    if (up > 0) soon(ctx, up, raise);
    if (wait) soon(ctx, wait, land, s); else land();
    for (let i = 1; i < 30 && !out; i++) { ctx.tick.now = T + i * (50 + slow * 1000); tick(ctx); }
    return out;
  };
  // up for longer than 0.22 s when the bite came: blocked, however unsteady the connection
  for (const jitter of [0, 0.05, 0.1]) for (const up of [-0.23, -0.3, -0.4, -2]) assert.equal(bite({ up, jitter }), 'blocked', `up ${-up} s, unsteady by ${jitter} s`);
  assert.equal(bite({ up: -0.2, rtt: 0 }), 'parried'); assert.equal(bite({ up: -0.3, rtt: 0 }), 'blocked');
  // a bite held back 0.3 s, the shield raised for it: parried, also when the server only gets round to it later
  for (const slow of [0, 0.05, 0.2, 0.4]) assert.equal(bite({ up: 0.1, jitter: 0.1, slow }), 'parried', `ticks ${slow} s late`);
  for (const slow of [0, 0.2]) assert.equal(bite({ up: 0.1, slow }), 'parried', `a steady connection, ticks ${slow} s late`);
});

test('nobody walks through a house by pushing against its wall', async () => {
  const { createWorld } = await import('../src/world/index.mjs'), world = await createWorld({ game, keys: ['rookgaard'] });
  const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
  for (const [x, z, a, wall] of [[-8.85, -98.9, 0, (p) => p.z < -98.17], [-124.9, -7.87, Math.PI / 2, (p) => p.x < -124.17]]) {
    const b = new Controller(world.get('rookgaard').world, MOVE); b.reset({ x, y: 0.01, z }, a);
    for (let i = 0; i < 480; i++) b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'sprint' }, 1 / 60);
    assert.ok(wall(b.pos), JSON.stringify(b.pos));
  }
});

test('others are drawn walking evenly, however their moves bunch up', () => {
  // the two methods from the page, over a stand-in for the class below them (net/p2p.js _interp, for one straight line)
  const src = page.slice(page.indexOf('  _when(rp, at, now) {'), page.indexOf('  _state([id, x, y, z, yaw, anim, at]) {'));
  let clock = 0;
  class Base { _interp(rp, t) { const B = rp.buf; for (let i = B.length - 1; i > 0; i--) if (t >= B[i - 1].t && t <= B[i].t) return B[i - 1].x + (B[i].x - B[i - 1].x) * (t - B[i - 1].t) / Math.max(1e-4, B[i].t - B[i - 1].t); return t < B[0]?.t ? B[0].x : B.at(-1)?.x; } }
  const N = new Function('Base', 'AT_WRAP', 'LATE_MAX', 'performance', `return class extends Base {${src}}`)(Base, 100000, 0.6, { now: () => clock * 1000 });
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const net = new N(), rp = { buf: [] }, sent = [];
  let last = 0;
  for (let i = 0; i < 450; i++) { const t = 95 + i / 15; sent.push({ at: Math.round(t * 1000) % 100000, x: i / 15 * 5, come: last = Math.max(last, t + 0.1 + rnd() * 0.2) }); }   // 5 m/s for 30 s, the clock starts over
  const speeds = []; let was;
  for (clock = 95.4; clock < 125; clock += 1 / 60) {
    while (sent[0]?.come <= clock) { const m = sent.shift(); rp.buf.push({ t: net._when(rp, m.at, clock), x: m.x }); if (rp.buf.length > 20) rp.buf.shift(); }
    const x = net._interp(rp, clock - 0.1);
    if (clock > 98 && was !== undefined) speeds.push((x - was) * 60);
    was = x;
  }
  const odd = speeds.filter((v) => v < 3.3 || v > 6.7).length;
  assert.ok(odd < speeds.length / 50, `${odd} of ${speeds.length} pictures jerk`);
});

test('on a real server: a long break, a shield raised in time, and a bite you can see coming', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-late-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', 'rookgaard'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } }), { ctx } = server;
  const lag = await startLag({ to: `http://localhost:${server.port}`, ping: [100, 200], lose: 0, every: [0, 0] });
  t.after(async () => { await lag.stop(); await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => (await fetch(lag.url + url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } })).json();
  await post('/api/register', { account: 'slow', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'slow', password: 'a long password' });
  const made = asClass(ctx, await post('/api/characters', { name: 'Slowpoke', look: {} }, token), 'knight');
  const ws = new WebSocket(lag.url.replace('http', 'ws') + '/ws'), got = [], send = (m) => ws.send(JSON.stringify(m)), of = (k) => got.filter((m) => m.t === k);
  let left = null; ws.on('message', (d) => got.push(JSON.parse(d))); ws.on('close', (code, why) => { left = `${code} ${why}`; });
  await new Promise((r) => ws.on('open', r));
  send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: 'test' });
  const welcome = await until('welcome', () => of('welcome')[0]), s = [...ctx.players.values()][0], inv = inventoryOf(ctx, s), C = ctx.creatures.get(welcome.area);
  await until('its ping', () => s.rtt > 0.08);
  ws.pong(String(Date.now() - 50000)); ws.pong('x'); await sleep(400);
  assert.ok(s.pings.every((v) => v < 0.9), 'an answer nobody asked for is ignored');

  // walking on for 3.5 s while nothing gets through: 53 moves and 60 other messages arrive at once, and all of them count
  const P = { ...s.pos }, top = 4.2, to = (i) => ({ area: s.area, x: P.x + Math.sin(i / 8) * 1.5, y: P.y, z: P.z + (1 - Math.cos(i / 8)) * 1.5, yaw: 0 });
  lag.hold(3.5);
  for (let i = 1; i <= 53; i++) { send({ t: 'move', seq: i, ...to(i), vx: 0, vz: top, anim: '4,0,1', at: i * 66 }); send({ t: 'ping', n: i }); if (i < 8) send({ t: 'ping', n: 100 + i }); await sleep(62); }
  await until('every answer', () => of('pong').length >= 60);
  await until('the last move', () => s.seq === 53);
  assert.equal(left, null); assert.equal(of('fix').length, 0);
  // and it isn't a way to run: 12 s worth of moves in the same moment are too many
  const far = { ...s, pos: { ...s.pos }, lull: { secs: 5, until: Date.now() + 1000 }, motion: { at: Date.now() - 12000, budget: 5, groundY: s.pos.y, air: 0, first: false } }, open = { ...ctx, world: { ...ctx.world, step: () => null, ride: () => null, ladder: () => false, way: () => null, get: ctx.world.get, inSafeZone: ctx.world.inSafeZone } };
  let went = 0; for (; went < 200; went++) if (checkMove(open, far, { area: s.area, x: far.pos.x, y: far.pos.y, z: far.pos.z + 0.5, yaw: 0 }, Date.now()) === 'speed') break;
  assert.ok(went * 0.5 < s.topSpeed * 7, `${went * 0.5} m at once`);

  // the shield: a bite waits as long as the connection takes, and one raised when you saw it land parries it
  change(ctx, [s], () => { inv.L.equip = { weapon: 2376, shield: 2512 }; inv.changed(); });
  C.sim._behave = () => {};
  for (const r of [...C.sim.list]) C.remove(r);
  const r = C.add('Bear', s.pos.x, s.pos.z + 1, 0, s.pos.y), foe = await until('a target', () => C.sim.others?.find((o) => o.session === s));
  s.pos.yaw = 0; s.character.hp = 150;
  const hits = () => of('hit').filter((m) => m.to.player === s.character.id);
  for (const [name, raise, want] of [['parried', 0.75, 'parried'], ['blocked', -1, 'blocked'], ['too late', 0, undefined]]) {
    got.length = 0; s.guard = null; s.parryAt = undefined; s.character.hp = 150; s.rtt = 0.4; s.jitter = 0; s.pings = Array(5).fill(0.4);
    if (raise < 0) { block(s, { on: true }, ctx); await sleep(400); }
    foe.onHit(r, 30, false);
    // on the server's own clock, so that it is 0.1 s before the bite lands on a busy computer too
    if (raise > 0) { assert.equal(hits().length, 0); soon(ctx, 0.4 * raise, () => { assert.equal(hits().length, 0); block(s, { on: true }, ctx); }); }
    const h = await until(name, () => hits()[0]);
    assert.equal(h.blocked, want, name); if (want === 'parried') assert.ok(!h.dmg);
  }
  delete C.sim._behave; s.guard = null; got.length = 0; s.motion.first = false; Object.assign(r, { x: s.pos.x, z: s.pos.z + 0.8, atkT: 0, aggro: true });
  // a bear's bite: first you see it swing
  await until('the swing', () => of('cs').some((m) => m.c.some((c) => c[0] === r.nid && /^attack/.test(c[5]))));
  assert.equal(hits().length, 0);
  await until('the bite', () => hits()[0]);
  ws.close();
});

test('bots over a bad connection: none pulled back, none thrown off', async () => {
  const r = await loadTest({ count: 6, seconds: 14, lag: { ping: [200, 500], every: [4, 6], gap: [1, 3] } });
  assert.equal(r.online, 6); assert.ok(r.ping.median > 200, `${r.ping.median} ms`);
  assert.ok(r.corrected <= 1, `${r.corrected} moves corrected`);
});
