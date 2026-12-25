// Walls stop wands, rods, attack spells and runes, as they stop arrows (MAGIC_STOPS_AT_WALLS in the game's app/sim/combat-rules.js).
// A real stone room on a real server: a wall in the north, a door in the south, a window wall in the east and a fence in the west.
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
import { messages as building } from '../src/build.mjs';
import { listModules } from '../shared/game-modules.mjs';
import { asClass } from './as-class.mjs';

const WORDS = /Something is in the way/;

test('walls stop rods, attack spells and runes; open doors, windows and fences do not', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-magic-walls-'));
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
  const until = async (what, fn, secs = 60) => { for (const end = Date.now() + secs * 1000; Date.now() < end;) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'waller', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'waller', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Walla', look: {} }, token), 'druid');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.486' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character, inv = inventoryOf(ctx, session), C = ctx.creatures.get('island'), P = session.pos;
  const { RUNES } = ctx.game['app/data/runes.js'], { BUILD_MATERIALS } = ctx.game['app/game/build.js'], { expForLevel } = ctx.game['app/game/inventory.js'];
  C.sim._behave = () => {}; session.motion.first = false;
  C.slots.length = 0;
  const clear = () => { for (const r of [...C.all]) C.remove(r); };
  clear();

  // the room
  const X = -10, Z = -316, H = ctx.world.heightAt('island', X, Z);
  Object.assign(P, { x: X, y: H, z: Z, yaw: 0 });
  change(ctx, [session], () => { inv.L.exp = expForLevel(100); inv.L.mlvl = 30; for (const m of Object.values(BUILD_MATERIALS)) inv.give(m, 900); inv.changed(); });
  const pieces = () => ctx.buildings.pieces('island'), build = async (kind, x, y, z, yaw) => {
    await new Promise((r) => setTimeout(r, 1000));   // no faster than a player may
    const before = new Set(pieces());
    building.build(session, { t: 'build', kind, tier: 'stone', x, y, z, yaw }, ctx);
    return until(kind, () => pieces().find((q) => !before.has(q)), 5);
  };
  const f = await build('foundation', X, H, Z, 0), E = Math.PI / 2;
  await build('wall', f.x, f.y, f.z + 1.5, 0);
  await build('window', f.x + 1.5, f.y, f.z, E);
  await build('fence', f.x - 1.5, f.y, f.z, E);
  await build('doorframe', f.x, f.y, f.z - 1.5, 0);
  const door = await build('door', f.x, f.y, f.z - 1.5, 0);
  const swing = (op) => { P.z = f.z; building.piece(session, { t: 'piece', id: door.id, op }, ctx); };
  const SIDES = { wall: [0, 1], door: [0, -1], window: [1, 0], fence: [-1, 0] };
  const stand = () => Object.assign(P, { x: f.x, y: f.y, z: f.z });
  const bear = (side, d = 3) => { const [x, z] = SIDES[side], r = C.add('Bear', f.x + x * d, f.z + z * d, 0, f.y); r.hp = r.maxHp = 1e6; return r; };
  const face = (side) => { const [x, z] = SIDES[side]; stand(); P.yaw = Math.atan2(x, z); };

  // each does one thing with nothing in the way, or is refused, or misses
  const ready = (side) => { face(side); session.magic = null; c.mana = 5000; c.hp = 100; p.got.length = 0; };
  const rune = (id) => RUNES.find((r) => r.id === id), hold = (id) => change(ctx, [session], () => { inv.L.bag = []; inv.give(rune(id).item, 3); inv.changed(); });
  const left = (id) => inv.coins(rune(id).item), nid = (r) => ({ target: { nid: r.nid } });
  const refused = (what) => until(what + ' is refused', () => p.of('sys').some((m) => WORDS.test(m.text)), 10);
  const hurt = (r, what) => until(what + ' hits', () => r.hp < 1e6, 10);
  const settle = () => new Promise((r) => setTimeout(r, 1200));   // longer than any of these takes to land
  const spell = (id, r, side) => { ready(side); const [x, z] = SIDES[side]; p.send({ t: 'cast', spell: id, x: P.x + x * 4, z: P.z + z * 4, ...(r ? nid(r) : {}) }); };
  const rod = async (r, side) => {
    ready(side); session.shotAt = 0;
    for (let i = 0; i < 30 && r.hp === 1e6 && !p.of('sys').some((m) => WORDS.test(m.text)); i++) { c.mana = 5000; p.send({ t: 'attack', kind: 'wand', move: 'rodBolt', ...nid(r) }); await new Promise((done) => setTimeout(done, 400)); }
  };

  await t.test('a closed wall and a shut door', async () => {
    for (const side of ['wall', 'door']) {
      clear(); const r = bear(side);
      await rod(r, side); await refused('the rod'); assert.equal(r.hp, 1e6, side);
      spell('iceStrike', r, side); await refused('a strike'); assert.equal(c.mana, 5000, 'no mana spent'); assert.equal(r.hp, 1e6, side);
      for (const id of ['iceWave', 'terraWave', 'eternalWinter']) { spell(id, null, side); await until(id + ' goes off', () => c.mana < 5000, 10); await settle(); assert.equal(r.hp, 1e6, `${id}, ${side}`); }
      hold('sd'); ready(side); p.send({ t: 'rune', rune: 'sd', ...nid(r) }); await refused('a missile rune'); assert.equal(left('sd'), 3, 'it is kept');
      hold('gfb'); ready(side); p.send({ t: 'rune', rune: 'gfb', ...nid(r) }); await refused('an area rune'); assert.equal(left('gfb'), 3);
      ready(side); p.send({ t: 'rune', rune: 'gfb', x: r.x, z: r.z }); await refused('one aimed at a spot'); assert.equal(left('gfb'), 3);
      assert.equal(r.hp, 1e6);
    }
  });

  await t.test('the crosshair: a shut door is like a wall for magic, and no bolt slips past beside it (L94)', () => {
    clear();
    const { aimAlong, boltReaches, blastReaches, hidden } = ctx.game['app/sim/combat-rules.js'], w = ctx.world.get('island').world, hid = (a, b) => hidden(w, a, b);
    /** you look from the middle of the room at height `up` of what stands behind a side */
    const look = (side, r, magic, up = 0.6, back = 0) => {
      const [x, z] = SIDES[side], P0 = { x: f.x, y: f.y, z: f.z }, o = { x: f.x - x * back, y: f.y + 1.5, z: f.z - z * back }, to = r || { x: f.x + x * 3.2, y: f.y, z: f.z + z * 3.2 };
      const d = [to.x - o.x, to.y + up - o.y, to.z - o.z], n = Math.hypot(...d);
      return aimAlong(w, P0, o, { x: d[0] / n, y: d[1] / n, z: d[2] / n }, 9, (p) => (r && Math.hypot(p.x - r.x, p.z - r.z) < r.radius + 0.12 && p.y > r.y - 0.1 && p.y < r.y + r.height + 0.1 ? r : null), magic);
    };
    const past = (side, q) => (q.x - f.x) * SIDES[side][0] + (q.z - f.z) * SIDES[side][1] > 1.7, from = { x: f.x, y: f.y, z: f.z };
    for (const side of ['wall', 'door', 'window', 'fence']) {
      const r = bear(side), seen = look(side, r, true);
      assert.equal(seen.creature, r, `you see the bear behind the ${side}`);
      assert.equal(boltReaches(hid, from, r), side === 'window' || side === 'fence', side);
    }
    // the door is thinner than a step of the ray, so from some places it was seen before too, and from others not
    const b = bear('door'), at = Array.from({ length: 15 }, (_, i) => i / 100);
    assert.ok(at.some((q) => !look('door', b, false, b.height, q).creature), 'a stone or an arrow still stops at the door');
    assert.ok(at.every((q) => look('door', b, true, b.height, q).creature === b), 'magic is refused from everywhere');
    for (const side of ['wall', 'door']) { const q = look(side, null, true, 0.1).point; assert.ok(past(side, q) && !blastReaches(hid, w, from, { ...q, y: f.y }), `nobody there: a blast is refused behind the ${side}`); }
    assert.ok(!past('fence', look('fence', null, true, -0.6).point), 'and goes off at the fence');
    assert.deepEqual(look('fence', null, true, -0.6).point, look('fence', null, false, -0.6).point);
    // from everywhere in the room at everything behind the door
    let seed = 7; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 6000; i++) {
      const p0 = { x: f.x + (dice() - 0.5) * 2.2, y: f.y, z: f.z - 0.9 + dice() * 2 }, r = { x: f.x + (dice() - 0.5) * 2.2, y: f.y, z: f.z - 2.4 - dice() * 3, height: 0.35 + dice() * 1.3, radius: 0.25 + dice() * 0.35 };
      assert.ok(!boltReaches(hid, p0, r) && !blastReaches(hid, w, p0, r), JSON.stringify([p0, r]));
    }
  });

  await t.test('an area rune that goes off in the room stays in it', async () => {
    clear(); const out = bear('wall', 2.6), inside = C.add('Bear', f.x + 0.9, f.z + 0.6, 0, f.y); inside.hp = inside.maxHp = 1e6;
    hold('gfb'); ready('wall'); p.send({ t: 'rune', rune: 'gfb', x: f.x, z: f.z + 0.5 });
    await hurt(inside, 'the rune'); assert.equal(out.hp, 1e6);
  });

  await t.test('without a target of your own it takes one it can reach', async () => {
    clear(); const near = bear('wall', 2.6), far = bear('fence', 4);
    spell('iceStrike', null, 'wall'); await hurt(far, 'the strike'); assert.equal(near.hp, 1e6);
  });

  await t.test('an open door, a window wall and a fence let them through', async () => {
    swing('open'); assert.equal(door.open, true);
    for (const side of ['door', 'window', 'fence']) {
      clear(); let r = bear(side);
      await rod(r, side); await hurt(r, 'the rod, ' + side);
      for (const id of ['iceStrike', 'iceWave', 'eternalWinter']) { clear(); r = bear(side); spell(id, id === 'iceStrike' ? r : null, side); await hurt(r, `${id}, ${side}`); }
      clear(); r = bear(side); hold('sd'); ready(side); p.send({ t: 'rune', rune: 'sd', ...nid(r) }); await hurt(r, 'a missile rune, ' + side); assert.equal(left('sd'), 2);
    }
  });

  await t.test('L86: what a slow line shows you still counts, and no longer than that', async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), unspent = () => p.of('unspent')[0];
    // you began the strike outside and ran in behind the wall while your hands went forward
    clear(); const r = bear('wall', 2.6), out = () => { session.pos = Object.assign(P, { x: f.x + 0.5, y: f.y, z: f.z + 4.5 }); };
    const strike = async (ms) => { ready('wall'); out(); await wait(400); stand(); await wait(ms); p.got.length = 0; p.send({ t: 'cast', spell: 'iceStrike', x: r.x, z: r.z, ...nid(r) }); };
    await strike(150); await hurt(r, 'the strike');
    r.hp = 1e6; await strike(900); await refused('a strike begun behind it'); assert.equal(c.mana, 5000);
    await until('the page may cast again', () => unspent()); assert.equal(unspent().spell, 'iceStrike');
    // the bear went behind the wall just now: on your screen it is still beside it
    const beside = () => Object.assign(r, { x: f.x + 0.4, z: f.z + 0.9 }), behind = () => Object.assign(r, { x: f.x, z: f.z + 2.6 });
    const sd = async (ms) => { hold('sd'); r.hp = 1e6; ready('wall'); session.rtt = 0.4; beside(); await wait(400); behind(); await wait(ms); p.got.length = 0; p.send({ t: 'rune', rune: 'sd', ...nid(r) }); };
    await sd(200); await hurt(r, 'the rune');
    await sd(1300); await refused('a rune at one long gone'); assert.equal(left('sd'), 3); await until('the page may use it again', () => unspent()?.rune === 'sd');
    // a wave meets it where it was seen too, and an open door that was shut a moment ago is open on your screen
    const d = bear('door', 2.6), by = (secs) => { swing('open'); swing('close'); door.shutAt = Date.now() - secs * 1000; session.rtt = 0.4; };
    for (const id of ['iceStrike', 'iceWave']) { d.hp = 1e6; stand(); by(0); spell(id, id === 'iceStrike' ? d : null, 'door'); by(0); await hurt(d, `${id} through the door`); }
    by(1.5); d.hp = 1e6; spell('iceStrike', d, 'door'); await refused('a strike at a door shut for a while');
    assert.ok(ctx.world.hidden('island', { x: f.x, y: f.y + 1.4, z: f.z }, { x: d.x, y: d.y + 1, z: d.z }), 'the door is as shut as before');
    session.rtt = 0;
  });

  await t.test('healing goes on behind walls', async () => {
    ready('wall'); p.send({ t: 'cast', spell: 'lightHealing' }); await until('healed', () => c.hp > 100, 10);
  });
});

test('one constant switches it back, for the page and the server', () => {
  const code = listModules().find((m) => m.name === 'app/sim/combat-rules.js').code, on = 'const MAGIC_STOPS_AT_WALLS = true;';
  assert.equal(code.split(on).length, 2);
  const load = (src) => new Function('__M', src)(new Proxy({}, { get: () => ({}) }));
  const shut = () => true, world = { wallBetween: () => true }, me = { x: 0, y: 0, z: 0 }, foe = { x: 4, y: 0, z: 0, radius: 0.4, height: 1 };
  const now = load(code), was = load(code.replace(on, on.replace('true', 'false')));
  assert.equal(now.boltReaches(shut, me, foe), false); assert.equal(now.blastReaches(shut, world, me, foe), false);
  assert.equal(was.boltReaches(shut, me, foe), true); assert.equal(was.blastReaches(shut, world, me, foe), true);
  assert.equal(was.clearShot(shut, me, foe), false, 'arrows still stop');
});
