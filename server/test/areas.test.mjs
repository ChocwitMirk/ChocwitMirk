// The islands, the underwater level and getting around in and between them (S36).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGameModules, GAME_PAGE } from '../shared/game-modules.mjs';
import { checkServer } from '../shared/protocol.mjs';
import { createWorld } from '../src/world/index.mjs';
import { CAPTAIN } from '../src/world/ways.mjs';
import * as players from '../src/players.mjs';
import { syncSession } from '../src/characters.mjs';

const game = loadGameModules().modules;
const W = await createWorld({ game, startArea: 'island', keys: ['island', 'lootalulu', 'newisland', 'homestead', 'underwater'] });
const page = fs.readFileSync(GAME_PAGE, 'utf8');
const { CAVE_WAYS } = game['app/view/landmarks.js'];

let clock = 1e12;
Date.now = () => clock;
const ctx = { game, world: W, players: new Map(), log: { info() {}, warn() {} }, emit() {}, characters: { playerLook: (s) => ({ id: s.character.id, name: 'P', vocation: 'knight', level: 1, look: {}, ...s.pos }) } };
function player(area, pos, character = {}) {
  const s = { character: { id: ctx.players.size + 1, level: 1, vocation: 'knight', data: {}, ...character }, area: 'none', pos: { x: 0, y: 0, z: 0, yaw: 0 }, seq: 0, sees: new Set(), got: [],
    send(m) { const r = checkServer(JSON.parse(JSON.stringify(m))); assert.ok(r.ok, r.error); this.got.push(m); } };
  ctx.players.set(s.character.id, s);
  players.place(ctx, s, { area, yaw: 0, ...pos });
  s.last = () => s.got.at(-1);
  s.goes = (p, dt = 1 / 15) => { clock += dt * 1000; return players.checkMove(ctx, s, { ...s.pos, area: s.area, ...p }, clock); };
  s.travel = (to) => { clock += 1500; players.messages.travel(s, { t: 'travel', to }, ctx); return s.last(); };
  return s;
}

test('every area is built like in the game, with a clear place to arrive', () => {
  const least = { island: 2500, lootalulu: 10000, newisland: 4500, homestead: 100, underwater: 20 };
  for (const [key, n] of Object.entries(least)) {
    const a = W.get(key), s = W.spawnPoint(key);
    assert.ok(a.world.boxes.length > n, `${key} has ${a.world.boxes.length} walls and floors`);
    assert.deepEqual(a.missing, [], key);
    assert.equal(W.blocked(key, s.x, s.y, s.z), null, key);
    assert.ok(Math.abs(W.heightAt(key, s.x, s.z, s.y) - s.y) < 0.1, key);
  }
});

test("the numbers copied from the game's main script are still the same", () => {
  assert.match(page, new RegExp(`island: \\{ x: ${CAPTAIN.x}, z: ${CAPTAIN.z}, facing: -0.18, arrive: \\{ x: ${CAPTAIN.arrive.x}, z: ${CAPTAIN.arrive.z}, facing: -Math.PI / 2 \\}, helm: true \\}`));
  assert.match(page, /island: \[\{ name: 'the pond', x: -14.2, z: -330.6, r: 4.6 \}\]/);
  assert.match(page, /const CROSSING_Z = -235;/);
  assert.match(page, /const LEAVE_LEVEL = 10;/);
  assert.match(page, /const LEAVE_CLASSES = \['none', 'knight', 'paladin', 'sorcerer', 'druid'\];/);
  assert.match(page, /const CART = \{[^}]*max: 21,[^}]*seat: 0.45,/);
});

// where the game puts you after a hole, ladder or stairs (waySpot in the main script)
function waySpot(w, p, ahead, around) {
  const at = (dx, dz) => {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), x = p.x + dx * c + dz * s, z = p.z - dx * s + dz * c, h = w.surfaceAt(x, z, p.y + 1.2).h;
    return h > -Infinity && Math.abs(h - p.y) < 1.3 && !w.isDeepWater(x, z) ? { x, y: h + 0.05, z } : null;
  };
  if (!around) return at(0, ahead) || { x: p.x, y: p.y + 0.05, z: p.z };
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, s = at(Math.sin(a) * ahead, Math.cos(a) * ahead); if (s) return s; }
  return { x: p.x + ahead, y: p.y + 0.05, z: p.z };
}

test('every hole, ladder and stairs works both ways, and only from close by', () => {
  let n = 0;
  for (const key of W.areas.keys()) {
    const { world: w, meta } = W.get(key);
    for (const { a, b, link } of meta.caveWays || []) {
      const [A, B] = [a, b].map(([x, z, y, id, yaw]) => ({ x, y, z, id, yaw: yaw || 0 }));
      const down = waySpot(w, B, B.id === 384 ? 0 : B.id === 1385 ? 1.8 : 0.9), up = waySpot(w, A, CAVE_WAYS[A.id].way === 'walk' ? 2 : 1.5, true);
      const p = player(key, { x: A.x, y: A.y + 0.3, z: A.z });
      for (const [to, what] of [[down, 'down'], [up, 'up']]) {
        assert.equal(p.goes(to), null, `${key} ${link} ${what}`);
        assert.equal(p.goes({ x: to.x + 0.05 }), null, `${key} ${link} on from there, ${what}`);
      }
      assert.ok(!W.way(key, { x: A.x + 12, y: A.y, z: A.z }, down), `${key} ${link} from afar`);
      n++;
    }
  }
  assert.ok(n >= 25, `${n} ways`);
});

/** at Captain Seahorse's helm on the starter island, where the game draws him (the map's own marker is 40 m away) */
const helm = () => { const { x, y, z } = W.get('island').jumps.find((j) => j.boat === 'hunt').a; assert.ok(Math.hypot(x - 19.6, z + 278.5) < 0.2); return { x, y, z }; };

test('doors and boats inside an area', () => {
  const near = (key, p) => W.standSpot(key, p.x, p.z, { y: p.y + 0.2 });
  let n = 0;
  for (const key of ['lootalulu', 'newisland']) for (const kind of ['doorways', 'ferries']) {
    const list = W.get(key).meta[kind];
    for (const a of list) {
      const b = list.find((q) => q !== a && q.link === a.link);
      const out = kind === 'ferries' ? near(key, b) : { x: b.x + Math.sin(b.exit) * 1.5, y: b.y + 0.05, z: b.z + Math.cos(b.exit) * 1.5 };
      const p = player(key, { x: a.x, y: a.y, z: a.z });
      assert.equal(p.goes(out), null, `${key} ${a.label}`);
      assert.equal(p.goes({ x: out.x + 0.05 }), null, `${key} ${a.label}: on from there`);
      n++;
    }
  }
  assert.equal(n, 10);
  // the captain's boat to the Hunting Island and back
  const { HUNT_PORT } = game['app/sim/island.js'], hunt = near('island', { ...HUNT_PORT.arrive, y: 1 });
  assert.ok(W.way('island', helm(), hunt));
  const [x, z] = W.get('island').world.planT(CAPTAIN.arrive.x, CAPTAIN.arrive.z);
  assert.ok(W.way('island', { x: HUNT_PORT.helm.x, y: 0.95, z: HUNT_PORT.helm.z }, near('island', { x, y: 1, z })));
  assert.ok(!W.way('island', { x, y: 1, z: z + 30 }, hunt));
});

test('riding a mine cart to the end, and nobody else goes that fast', () => {
  const { meta } = W.get('lootalulu'), track = meta.cartTracks[0].pts;
  const at = (p) => ({ x: p[0], y: p[1] + 0.45, z: p[2] });
  const p = player('lootalulu', at(track[0]));
  for (let i = 1; i < track.length; i++) {
    const a = at(track[i - 1]), b = at(track[i]), len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), k = Math.ceil(len / (18 / 15));
    for (let j = 1; j <= k; j++) assert.equal(p.goes({ x: a.x + (b.x - a.x) * j / k, y: a.y + (b.y - a.y) * j / k, z: a.z + (b.z - a.z) * j / k }), null, `point ${i}`);
  }
  assert.equal(p.goes({ x: p.pos.x + 30 }), 'speed');
  const s = W.spawnPoint('lootalulu'), q = player('lootalulu', s);
  let why = null;
  for (let i = 1; i < 30 && !why; i++) why = q.goes({ x: s.x + i * 1.2, y: W.heightAt('lootalulu', s.x + i * 1.2, s.z, 50) });
  assert.ok(why, 'running at 18 m/s is refused');
});

test('the turtle carries you over the water', () => {
  const [a, b] = W.get('newisland').meta.ferries.filter((f) => f.link === 'ni-turtle'), w = W.get('newisland').world;
  const p = player('newisland', { x: a.x, y: a.y, z: a.z }), n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (5 / 15));
  let wet = 0;
  for (let i = 1; i <= n; i++) {
    const to = { x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n, y: 1.6 };
    if (w.terrainHeight(to.x, to.z) < -1) wet++;
    assert.equal(p.goes(to), null, `step ${i} of ${n}`);
  }
  assert.ok(wet > n / 2);
});

test('whoever loses the line on a turtle is at the pier it was swimming to when they come back, as on the ship (M46)', () => {
  const all = W.get('newisland').meta.ferries.filter((f) => f.ride), { world: w } = W.get('newisland'), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const back = (p) => { const c = syncSession(p, { db: null }); return players.arrival(ctx, { ...structuredClone(c), area: p.area }); };
  let there = 0;
  for (const link of ['ni-turtle', 'ni-giant-turtle']) {
    const two = all.filter((f) => f.link === link);
    for (const [a, b] of [two, [...two].reverse()]) {
      const p = player('newisland', { x: a.x, y: a.y, z: a.z }), n = Math.ceil(flat(a, b) / (5 / 15));
      const at = (k) => ({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n, y: 1.6 });
      for (let i = 1; i <= n; i++) {
        if (p.goes(at(i))) break;      // (the straight line goes over land between some of them; the turtle swims round it)
        if (i % 20 || Math.min(flat(p.pos, a), flat(p.pos, b)) < 14.5 || !w.isDeepWater(p.pos.x, p.pos.z, p.pos.y)) continue;
        const q = back(p); there++;
        assert.ok(flat(q, b) < 6, `${link}, ${i} of ${n}: ${flat(q, b).toFixed(0)} m from where it was going`);
        assert.equal(W.blocked('newisland', q.x, q.y, q.z), null); assert.equal(q.ferried, true);
      }
      // dived off on the way: no longer carried
      if (p.character.data.ferry) { const h = { ...p.pos }; p.goes({ y: (w.waterAt(h.x, h.z, h.y) ?? 0) - 0.2 }); syncSession(p, { db: null }); assert.equal(p.character.data.ferry, undefined); }
    }
  }
  assert.ok(there > 8, `${there} places at sea`);
  // moved elsewhere since (killed in their sleep): the old ride counts for nothing
  const [a, b] = all.filter((f) => f.link === 'ni-turtle'), s = W.spawnPoint('newisland');
  assert.ok(flat(players.arrival(ctx, { area: 'newisland', ...s, data: { ferry: { area: 'newisland', x: b.x, z: b.z, at: [(a.x + b.x) / 2, (a.z + b.z) / 2] } } }), s) < 3);
});

test('ships sail where they say, and only from the harbour', () => {
  let n = 0;
  for (const from of ['lootalulu', 'newisland', 'homestead']) for (const s of W.get(from).meta.sails) {
    const p = player(from, { x: s.x, y: s.y, z: s.z }), m = p.travel(s.area);
    assert.deepEqual([m.t, m.area, p.area], ['area', s.area, s.area]);
    assert.equal(W.blocked(s.area, m.pos.x, m.pos.y, m.pos.z), null);
    assert.ok(W.get(s.area).meta.harbors.some((h) => Math.hypot(h.x - m.pos.x, h.z - m.pos.z) < 6));
    assert.equal(p.goes({ x: m.pos.x + 0.2 }), null, 'you can walk on from there');
    n++;
  }
  assert.equal(n, 4);
  const p = player('lootalulu', W.spawnPoint('lootalulu'));
  assert.equal(p.travel('newisland').t, 'stay');
  assert.equal(p.travel('lootalulu').t, 'stay');
  assert.equal(p.travel('nowhere').t, 'stay');
  assert.equal(p.area, 'lootalulu');
});

test('the captain sails to Lootalulu from level 10, and nobody sails back', () => {
  const at = helm(), p = player('island', at, { level: 9 }), { expForLevel } = game['app/game/inventory.js'];
  p.character.data = { inv: { legends: { knight: { exp: expForLevel(9) }, monk: { exp: expForLevel(30) } } } };
  assert.match(p.travel('lootalulu').message, /level 10/);
  p.character.data.inv.legends.druid = { exp: expForLevel(10) };   // any class you play may be the one, as in the game
  assert.equal(p.travel('lootalulu').area, 'lootalulu');
  assert.equal(p.travel('island').t, 'stay');
});

test('diving needs the helmet, and you come back up where you went down', () => {
  const D = game['app/game/diving.js'].HOME_DIVE_AREA, w = W.get('island').world;
  let at = null;
  for (let r = 0; r < D.r && !at; r++) for (let i = 0; i < 24 && !at; i++) {
    const x = D.x + Math.cos(i / 24 * 2 * Math.PI) * r, z = D.z + Math.sin(i / 24 * 2 * Math.PI) * r, h = w.terrainHeight(x, z);
    if (h > -0.8 && h < 0.2) at = { x, y: h, z };
  }
  assert.ok(at, 'shallow water in the dive area');
  const p = player('island', at), other = player('island', { ...at, x: at.x + 1 });
  assert.match(p.travel('underwater').message, /helmet/);
  p.character.data = { inv: { legends: { knight: { equip: { head: 5461 } } } } };
  const before = { ...p.pos };
  assert.equal(p.travel('underwater').area, 'underwater');
  // a slow, high jump down there is fine, flying is not
  const g = p.pos.y;
  let why = null;
  for (let t = 0; t <= 4; t += 1 / 15) why ||= p.goes({ y: Math.max(g, g + 4.4 * t - 1.6 * t * t) });
  assert.equal(why, null);
  for (let i = 1; i < 60 && !why; i++) why = p.goes({ y: g + i * 0.2 });
  assert.equal(why, 'flying');
  const m = p.travel('island');
  assert.deepEqual([m.area, m.pos.x, m.pos.z], ['island', before.x, before.z]);
  assert.ok(m.players.some((q) => q.id === other.character.id), 'told who is there');
});

test('glowing eyes keep you from diving in words that fit, and nobody stays below without the helmet (L163)', () => {
  const D = W.get('lootalulu').meta.diveAreas[0], w = W.get('lootalulu').world, ring = Array.from({ length: 720 }, (_, i) => ({ x: D.x + Math.cos(i / 12 * Math.PI) * i / 24, y: w.waterLevel - 1, z: D.z + Math.sin(i / 12 * Math.PI) * i / 24 }));
  const at = ring.find((p) => W.trip('lootalulu', 'underwater', p)), worn = { knight: { equip: { head: 5461 } } };
  const p = player('lootalulu', at, { data: { inv: { leftTutorial: true, legends: worn } } }), before = { ...p.pos };
  const air = { ...ctx, players: new Map([[p.character.id, p]]), tick: { n: 0, dt: 1, now: 0 } };      // (alone: the others in this file never moved)
  const wait = (secs) => { for (let i = 0; i < secs * 4; i++) { clock += 250; players.tick(air); } };
  p.eyes = 'white';
  assert.match(p.travel('underwater').message, /^You can't dive while your eyes glow/);
  p.eyes = null;
  assert.equal(p.travel('underwater').area, 'underwater');
  wait(60); assert.equal(p.area, 'underwater', 'with the helmet on for as long as you like');
  worn.knight.equip.head = null;
  wait(10); assert.equal(p.area, 'underwater', 'the page has its time to bring you up');
  worn.knight.equip.head = 5461; wait(1); worn.knight.equip.head = null;
  wait(10); assert.equal(p.area, 'underwater', 'and all of it again after the helmet was on');
  wait(10); assert.deepEqual([p.area, p.pos.x, p.pos.z], ['lootalulu', before.x, before.z]);
});

test('a server that stops while you dive still knows where you come up (L62)', () => {
  const D = W.get('lootalulu').meta.diveAreas[0], w = W.get('lootalulu').world;
  let at = null;
  for (let r = 0; r < D.r && !at; r++) for (let i = 0; i < 24 && !at; i++) {
    const p = { x: D.x + Math.cos(i / 24 * 2 * Math.PI) * r, y: w.waterLevel - 1, z: D.z + Math.sin(i / 24 * 2 * Math.PI) * r };
    if (W.trip('lootalulu', 'underwater', p)) at = p;
  }
  assert.ok(at, 'somewhere to dive');
  const p = player('lootalulu', at, { data: { inv: { leftTutorial: true, legends: { knight: { equip: { head: 5461 } } } } } }), before = { ...p.pos };
  assert.equal(p.travel('underwater').area, 'underwater');
  const back = (data, asked) => { const q = player('underwater', p.pos, { data: JSON.parse(JSON.stringify(data)) }), m = q.travel(asked); return [m.area, m.pos?.x, m.pos?.z, q.character.data.dived]; };   // what the database gives back
  // a page that was loaded again asks for the Home Island, one that was open the whole time for where it dived
  for (const asked of ['island', 'lootalulu']) assert.deepEqual(back(p.character.data, asked), ['lootalulu', before.x, before.z, undefined]);
  // who dived before the server kept it: a shore they may be on
  assert.equal(back({ inv: { leftTutorial: true } }, 'island')[0], 'lootalulu');
  assert.equal(back({ inv: {} }, 'lootalulu')[0], 'island');
});

test('moves for the area you left are dropped without a correction', () => {
  const p = player('lootalulu', W.spawnPoint('lootalulu')), n = p.got.length, at = { ...p.pos };
  players.messages.move(p, { t: 'move', seq: 5, ...at, x: at.x + 0.1, vx: 0, vz: 0, anim: '', area: 'island' }, ctx);
  assert.deepEqual([p.got.length, p.pos], [n, at]);
});

test('a game that sails without asking first is taken along, from the harbour only', () => {
  const s = W.get('lootalulu').meta.sails[0], p = player('lootalulu', { x: s.x, y: s.y, z: s.z });
  const move = (area, pos) => { clock += 1500; players.messages.move(p, { t: 'move', seq: ++p.seq + 1, ...pos, vx: 0, vz: 0, anim: '', area }, ctx); };
  move('lootalulu', p.pos);
  move('newisland', p.pos);
  assert.equal(p.area, 'newisland');
  const there = { ...p.pos };
  move('lootalulu', there);
  assert.equal(p.area, 'newisland', 'an old move does not take you back');
  move('newisland', there);
  move('homestead', there);
  assert.deepEqual([p.area, p.last().t], ['newisland', 'stay']);
});

test("a map's own safe zones count, for creatures and for fights between players", () => {
  assert.equal(W.inSafeZone('lootalulu', -84, -218).name, 'Carlin');
  assert.ok(W.inSafeZone('lootalulu', 100, 230));
  assert.equal(W.inSafeZone('lootalulu', 0, -400), null);
  // the dwarven city (CM: "Make it safe"): the depot square, the way up, the Hall and King's Street
  for (const [x, z] of [[26.5, -70], [13, -77], [39, -75], [28, -20], [29.9, 33], [30, 56]]) assert.equal(W.inSafeZone('lootalulu', x, z)?.name, 'the dwarven city');
  assert.equal(W.inSafeZone('lootalulu', 73, 60), null, 'not the Kaz mines');
  // no creature lives inside a safe zone, or it would be pushed out of its own home
  for (const s of W.creatureSpawns('lootalulu')) assert.notEqual(W.inSafeZone('lootalulu', s.pos[0], s.pos[2])?.name, 'the dwarven city', s.name);
  assert.ok(game['app/game/zones.js'].inNoPvpZone('lootalulu', -84, -218));
});

test('the drawbridge can be crossed', () => {
  const d = W.get('newisland').meta.drawbridges[0], at = (k) => ({ x: d.x + Math.sin(d.facing) * k, z: d.z + Math.cos(d.facing) * k });
  for (let k = 1; k < d.len - 1; k++) { const p = at(k); assert.ok(Math.abs(W.heightAt('newisland', p.x, p.z, d.y + 0.5) - d.y - 0.3) < 0.05); }
});
