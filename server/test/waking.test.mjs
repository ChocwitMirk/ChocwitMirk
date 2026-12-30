// Where you wake up (CM, December 27): "the spot you wake up should be safe from other players, other players shouldnt even be able to get to you if its your
// house, if you dont own a house then you spawn in a temple in the closest town to where you died. Temples are no pvp zones so noone can attack there.
// A shield should mark safe houses"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { openInventory } from '../src/characters.mjs';
import { checkMove, wakeSpot } from '../src/players.mjs';
import { spared } from '../src/pvp.mjs';
import { safeToSleep } from '../src/sleepers.mjs';
import * as bags from '../src/inventory.mjs';
import * as build from '../src/build.mjs';
import { findSigns } from '../tools/find-houses.mjs';

const game = loadGameModules().modules, Z = game['app/game/zones.js'], MAT = game['app/game/build.js'].BUILD_MATERIALS, page = fs.readFileSync(GAME_PAGE, 'utf8');
// these try how building works, on the old Mainland's flat ground, where no house may go any more (F163)
game['app/game/build.js'].Build.prototype.anywhere = true;
const world = await createWorld({ game, startArea: 'island', keys: ['island', 'lootalulu', 'newisland', 'homestead'] });
const who = (id, area, pos, level = 20) => ({ area, pos: { yaw: 0, ...pos }, character: { id, name: 'P' + id, level, vocation: 'knight', data: {} }, motion: { first: false } });
const walk = (ctx, s, to) => { s.motion = { at: 0, since: 0, budget: 9, groundY: s.pos.y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 }; return checkMove(ctx, s, { area: s.area, yaw: 0, ...to }, 1000); };

test('a temple stands round every shrine of the Oracle', () => {
  const src = page.slice(page.indexOf('var TEMPLE_ORACLES = ['), page.indexOf('];', page.indexOf('var TEMPLE_ORACLES = ['))), L = [...src.matchAll(/^ {2}\['(\w+)', (?:'([^']+)'|"([^"]+)"), ([-\d.]+), ([-\d.]+), ([-\d.]+), ([-\d.]+)\]/gm)];
  assert.equal(L.length, 8);
  assert.deepEqual(Object.entries(Z.TEMPLES).flatMap(([a, l]) => l.map(([n, x, , z, lx, lz]) => [a, n, x, z, lx, lz])), L.map((m) => [m[1], m[2] ?? m[3], ...m.slice(4, 8).map(Number)]));
});

test('in a temple nobody can be attacked, nor attack from it, and whoever just attacked somebody stays out', () => {
  const ctx = { game, world, config: { world: { pvp: true } }, players: new Map() };
  for (const [area, list] of Object.entries(Z.TEMPLES)) for (const [town, x, y, z] of list) {
    const T = Z.nearestTemple(area, x, z), s = world.standSpot(area, T.x, T.z, { y: T.y, maxR: 5, allowRoof: true });
    assert.equal(T.town, town); assert.ok(Math.abs(s.y - y) < 1.5 && Math.hypot(s.x - x, s.z - z) < 5, `${town}: you wake up before the statue`);
    assert.match(Z.protectedAt(area, s).name, /temple/); assert.ok(!world.blocked(area, s.x, s.y + 0.05, s.z, { r: 0.3 }), town);
    const far = { x: x + 12, y, z }; for (const [a, b] of [[s, far], [far, s], [s, s]]) if (!Z.PEACEFUL.has(area)) assert.match(spared(ctx, who(1, area, a), who(2, area, b)), /protection zone/, town);
    assert.equal(Z.protectedAt(area, { ...s, y: y + 9 }), null, 'not on the floor above');
  }
  const t = Z.TEMPLES.newisland[0], at = (dz) => ({ x: t[1], y: world.get('newisland').world.surfaceAt(t[1], t[3] - dz, t[2] + 1).h, z: t[3] - dz });
  const s = who(1, 'newisland', at(9.1)); s.pzLock = true; assert.equal(walk(ctx, s, at(8.9)), 'zone'); s.pzLock = false; assert.equal(walk(ctx, s, at(8.9)), null);
  s.pzLock = true; assert.equal(walk(ctx, s, at(9.1)), null, 'out again is free');
});

test('without a house you wake up in the temple of the town nearest to where you fell', () => {
  const ctx = { game, world }, c = { id: 1, data: {} }, town = (area, x, z, sailed = true) => { const s = wakeSpot(ctx, c, sailed, area, { x, y: 3, z }); return [s.area, Z.protectedAt(s.area, s)?.name]; };
  assert.deepEqual(town('lootalulu', -110, -190), ['lootalulu', 'The temple of Carlin']);
  assert.deepEqual(town('lootalulu', 380, 100), ['lootalulu', 'The temple of Darashia']);
  assert.deepEqual(town('lootalulu', -300, 60), ['lootalulu', 'The temple of Venore']);
  assert.deepEqual(town('newisland', -400, 0), ['newisland', 'The temple of the pyramid bazaar']);
  assert.deepEqual(town('homestead', 60, -20), ['homestead', "The temple of Settler's Isle"]);
  const s = wakeSpot(ctx, c, false, 'island', { x: 0, y: 1, z: 0 }), sp = world.spawnPoint('island'); assert.deepEqual([s.area, s.x, s.z], ['island', sp.x, sp.z], 'the Home Island has no temple');
  c.data.dived = { area: 'newisland', x: 60, y: 4, z: 150 }; assert.deepEqual(town('underwater', 0, 0), ['newisland', 'The temple of the coastal city'], 'whoever dies diving wakes up on land');
});

test('with a house you wake up in it, on whatever island you fell', () => {
  const homes = { homestead: { x: 1, y: 2, z: 3, yaw: 0, home: 5 }, lootalulu: { x: 4, y: 5, z: 6, yaw: 0, home: 0 }, island: { x: 7, y: 8, z: 9, yaw: 0, home: 9 } };
  const ctx = { game, world, buildings: { homeSpot: (a) => homes[a] ?? null, bed: () => null } }, c = { id: 1, data: {} }, w = (area, sailed = true, away = false) => wakeSpot(ctx, c, sailed, area, { x: -98, y: 3, z: -214 }, away);
  assert.equal(w('newisland').area, 'homestead', 'the one with the bed slept in last'); assert.equal(w('lootalulu').area, 'homestead');
  assert.equal(w('island', false).area, 'island'); assert.equal(w('newisland', true).x, 1, 'never back to the tutorial island');
  assert.match(Z.protectedAt('lootalulu', w('lootalulu', true, true)).name, /Carlin/, 'the raiders are still there: the temple');
  delete homes.homestead; homes.newisland = { x: 10, y: 5, z: 6, yaw: 0, home: 0 }; assert.equal(w('newisland').area, 'newisland', 'without a bed: the house on the island you fell on');
});

/** Anna's hut: one cell with a doorway to the south that stands open, on Rookgaard's clearing */
async function hut(t) {
  const clock = { now: 1.7e12 }; t.mock.method(Date, 'now', () => clock.now);
  const db = openDb(':memory:'), errors = [], log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e?.stack}`) }, area = 'rookgaard', W = await createWorld({ game, keys: [], startArea: area });
  const ctx = { db, game, world: W, players: new Map(), config: { world: { start_area: area, pvp: true } }, tick: { n: 0, dt: 0.05 }, log, ...createEvents(log), party: { friends: [], same: (a, b) => ctx.party.friends.includes(a) && ctx.party.friends.includes(b), friendlyFire: () => true } };
  bags.start(ctx); build.start(ctx); t.after(() => assert.deepEqual(errors, []));
  const player = (name, x, z) => {
    const account = db.accounts.create({ name, passHash: 'x' }), data = { inv: {} }; openInventory(ctx, data.inv, 'knight').L.exp = 200000;
    const pos = { ...W.standSpot(area, x, z), yaw: 0 }, { id } = db.characters.create({ accountId: account.id, name, vocation: 'knight', level: 20, xp: 200000, area, ...pos, hp: 100, mana: 10, look: {}, data });
    const s = { account, character: db.characters.byId(id), area, pos, seq: 0, sees: new Set(), motion: { first: false }, send() {} };
    ctx.players.set(id, s); ctx.emit('player:enter', s); s.inv = bags.inventoryOf(ctx, s);
    s.make = (kind, X, y, Z0, yaw = 0) => { clock.now += 1000; let why; s.send = (m) => { if (m.t === 'sys' && m.kind === 'warn') why = m.text; }; build.messages.build(s, { t: 'build', kind, tier: 'wood', x: X, y, z: Z0, yaw }, ctx); assert.equal(why, undefined, kind); return ctx.buildings.pieces(area).at(-1); };
    return s;
  };
  const a = player('Anna', -120, -160), b = player('Bertil', -120, -157.5);
  bags.change(ctx, [a], () => { for (const m of ['wood', 'thatch', 'fiber']) assert.ok(a.inv.give(MAT[m], 1000)); });
  const f = a.make('foundation', -120, a.pos.y, -155), top = f.y, P = (x, z) => ({ x: -120 + x, y: top, z: -155 + z });
  return { ctx, a, b, f, top, P, area, W, home: () => ctx.buildings.homeSpot(area, a.character.id) };
}

test('your own house: a floor with a roof over it. A bed says where in it', async (t) => {
  const { ctx, a, b, top, P, area, home } = await hut(t);
  assert.equal(home(), null, 'a floor alone is no house');
  a.make('doorframe', -120, top, -156.5, Math.PI); a.make('wall', -120, top, -153.5); a.make('ceiling', -120, top + 3, -155);
  assert.ok(ctx.buildings.indoors(area, P(0, 0))); assert.equal(ctx.buildings.indoors(area, P(0, -2.2)), null); assert.equal(ctx.buildings.indoors(area, { ...P(0, 0), y: top + 3.3 }), null, 'on the roof');
  const h = home(); assert.ok(Math.hypot(h.x + 120, h.z + 155) < 1.2 && Math.abs(h.y - top) < 0.2); assert.equal(ctx.buildings.homeSpot(area, b.character.id), null);
  a.make('sleepbag', -120.6, top, -154.6); assert.ok(home().bed); assert.ok(ctx.buildings.indoors(area, home()), 'beside the bed, inside');
  const w = wakeSpot(ctx, a.character, true, area, { x: 0, y: 0, z: 0 }); assert.deepEqual([w.x, w.z], [home().x, home().z]);
});

test('nobody but you and your party gets into it, and nobody is hurt in it', async (t) => {
  const { ctx, a, b, top, P, area, f } = await hut(t);
  a.make('doorframe', -120, top, -156.5, Math.PI); a.make('ceiling', -120, top + 3, -155);
  const out = P(0, -1.65), into = P(0, -1.4), go = (s, from, to) => { s.pos = { yaw: 0, ...from }; return walk(ctx, s, to); };
  assert.equal(go(a, out, into), null, 'the owner'); assert.equal(go(b, out, into), 'zone', 'a stranger, though the doorway is open');
  assert.equal(go(b, into, out), null, 'out of it anybody may go');
  ctx.party.friends = [a.character.id, b.character.id]; assert.equal(go(b, out, into), null, 'their party'); 
  a.pos = { yaw: 0, ...P(0, 0) }; b.pos = { yaw: 0, ...P(0, -2.5) }; assert.match(spared(ctx, b, a), /protection zone/, 'with friendly fire on too');
  ctx.party.friends = []; assert.match(spared(ctx, b, a), /protection zone/); assert.match(spared(ctx, a, b), /protection zone/, 'nor out of it');
  a.pos = { yaw: 0, ...P(4, -2.5) }; assert.equal(spared(ctx, b, a), null, 'outside the rules are as always');
  assert.equal(safeToSleep(ctx, area, P(0, 0), 20), true); assert.equal(safeToSleep(ctx, area, P(0, -2.5), 20), false);
  a.pzLock = true; assert.equal(go(a, out, into), 'zone', 'not even its owner for a minute after attacking somebody'); a.pzLock = false;
  f.owner = 999; assert.equal(go(a, out, into), null, 'whoever built part of its floors gets in too');
});

// L153: the page rounds the place it tells the server. It stopped a stranger a millimetre before the edge, the server read that as in, and threw them back over and over
const cut = (start, end) => { const at = page.indexOf(start); assert.ok(at > 0, start); return page.slice(at + 1, page.indexOf(end, at) + end.length); };
test('at the door of somebody else the page stops you where the server lets you stand', async (t) => {
  const { ctx, a, b, top, P, area } = await hut(t);
  a.make('doorframe', -120, top, -156.5, Math.PI); a.make('ceiling', -120, top + 3, -155);
  const { Build } = game['app/game/build.js'], view = Object.assign(Object.create(Build.prototype), { pieces: ctx.buildings.pieces(area).map((q) => ({ ...q, owner: 'others', friend: false })) });
  const pos = { x: 0, y: top, z: 0 }, c = vm.createContext({ Math, ONLINE: true, build: view, ctrl: { pos, vel: {} }, health: { dead: false }, areaKey: area, protectedAt: () => null, hud: { toast() {} }, pvp: { locked: () => false }, zoneWarnT: 0 });
  vm.runInContext(cut('\nconst inTheirHouse = ', '\n};\n').replace('const ', 'var ') + cut('\nconst safeFromPlayers = ', ';\n').replace('const ', 'var ') + cut('\nfunction stopAtZone(', '\n}\n'), c);
  let nearest = 9;
  for (let k = 0; k < 40; k++) {
    Object.assign(pos, P(-0.4 + k * 0.02, -2.2)); let heard = { ...pos };
    for (let i = 0; i < 260; i++) {
      const from = { ...pos }; pos.z += 0.0037 + k * 0.0001; pos.x += 0.0004; c.stopAtZone(from);
      const to = { x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), z: +pos.z.toFixed(2) };
      b.pos = { yaw: 0, ...heard }; assert.equal(walk(ctx, b, to), null, JSON.stringify([k, i, pos])); heard = to;
    }
    nearest = Math.min(nearest, -156.6 - pos.z);
  }
  assert.ok(nearest > 0 && nearest < 0.05, `and that is right at the door: ${nearest}`);
  Object.assign(pos, P(0, -1.4)); c.stopAtZone(P(0, -1.65)); assert.ok(pos.z < -156.6, 'not one step in');
  Object.assign(pos, P(0, -1.65)); c.stopAtZone(P(0, -1.4)); assert.ok(pos.z < -156.6, 'out again is free');
  for (const q of view.pieces) q.friend = true; Object.assign(pos, P(0, -1.4)); c.stopAtZone(P(0, -1.65)); assert.equal(pos.z, -156.4, 'a friend walks in');
});

test('when you wake up on another island, the page says where, and on which one your things lie', () => {
  const c = vm.createContext({ ONLINE: true, AREAS: { lootalulu: { name: 'Lootalulu' }, newisland: { name: 'Kyra' } }, areaKey: 'newisland', ctrl: { pos: {} }, home: true, protectedAt: () => null, itemById: (id) => ({ name: id }) });
  vm.runInContext('var inTheirHouse = () => home;' + cut('\nfunction wakeUpLosses(', '\n}\n'), c);
  assert.equal(c.wakeUpLosses({ pack: 'bag', things: 2, gold: 0 }, [], 'newisland', 'lootalulu'), 'You wake up in your house. You lost your bag and everything in it (2 things). Hurry back to where you fell (Lootalulu): they lie on the ground, and anyone can take them. A skull on your map marks the place.');
  assert.equal(c.wakeUpLosses({ pack: 'bag', things: 0, gold: 0 }, [], 'newisland', 'newisland'), 'You wake up in your house. You lost your bag. Hurry back to where you fell: it lies on the ground, and anyone can take it. A skull on your map marks the place.');
  assert.match(page, /if \(!net\.arrived && performance\.now\(\) - upAt < 60000\)/, 'and only once you are there');
});

test('the shields hang beside the doors that open', () => {
  const V = game['app/view/safe-signs.js'];
  for (const area of ['lootalulu', 'newisland']) {
    const S = findSigns(world, area, Z.HOUSES[area]);
    assert.deepEqual(V.SIGNS[area], S.map((s) => [...s]), `${area}: run tools/find-houses.mjs and put what it prints into app/view/safe-signs.js`);
    assert.equal(S.length, new Set(S.map((s) => s.house)).size, 'one for each house, none on a side wall without a door (F159)');
    for (const s of S) {
      assert.equal(Z.houseAt(area, s[0] + Math.sin(s[3]) * 1.3, s[1], s[2] + Math.cos(s[3]) * 1.3), null, 'it looks out of the house');
      assert.ok(Math.hypot(s[0] - s.door[0], s[2] - s.door[1]) < 2.8, 'and hangs by the door'); assert.equal(s.length, 4, 'on the wall, not on a post');
    }
  }
  assert.equal(new Set(findSigns(world, 'lootalulu', Z.HOUSES.lootalulu).map((s) => s.house)).size, 59);
});

test('a kill shuts you out of the safe places for 15 minutes more, after a murder from when the red eyes end (Q101, P1)', () => {
  const { PvP } = game['app/game/pvp.js'], { clock } = game['app/game/clock.js'], P = new PvP(), t0 = clock.play; P.save = () => {};
  const HOUR = 3600, after = (id) => Math.round(P.lockLeft(id) - P.wantedLeft(id));
  P.onHit(1, 2); assert.equal(P.lockLeft(1), 60); assert.ok(P.onKill(1, 2).unjust);
  assert.equal(P.wantedLeft(1), HOUR); assert.equal(P.lockLeft(1), HOUR + 900, 'the red hour, then 15 minutes');
  clock.play += 600; P.onHit(1, 3); assert.equal(after(1), 900, 'the next blow takes nothing off'); P.onKill(1, 3); assert.equal(after(1), 1800, 'and the second on top');
  clock.play += P.wantedLeft(1) + 1; assert.equal(P.eyes(1), 'none'); assert.ok(P.locked(1), 'the eyes are normal, the doors still shut');
  clock.play += 1797; assert.ok(P.locked(1)); clock.play += 3; assert.equal(P.locked(1), false);
  // 10 minutes of a justified kill are still to go when they murder somebody: they wait behind the red eyes too
  P.onHit(20, 21); P.onHit(22, 20); P.onKill(22, 20); assert.equal(P.lockLeft(22), 900, 'nobody attacked 22: the 15 minutes, as before'); clock.play += 300;
  P.onHit(22, 23); P.onKill(22, 23); assert.equal(after(22), 600 + 900);
  clock.play = t0;
});

test('killing somebody who attacked you first costs you no time outside (P1)', () => {
  const { PvP } = game['app/game/pvp.js'], { clock } = game['app/game/clock.js'], P = new PvP(), t0 = clock.play; P.save = () => {};
  P.onHit(4, 5); P.onHit(5, 4); const r = P.onKill(5, 4);
  assert.deepEqual([r.unjust, r.free, P.lockLeft(5), P.locked(5)], [false, true, 0, false]);
  // that fight is over: going for them again, still with white eyes, is a new one
  assert.equal(P.eyes(4), 'white'); P.onHit(5, 4); assert.equal(P.onKill(5, 4).free, false); assert.equal(P.lockLeft(5), 900);
  // whoever attacks somebody with white eyes isn't the victim because they get hit back
  P.onHit(6, 7); P.onHit(8, 6); P.onHit(6, 8); assert.equal(P.onKill(8, 6).free, false); assert.equal(P.lockLeft(8), 900);
  // both with white eyes: it counts who struck first
  for (const [a, b] of [[10, 11], [12, 13]]) P.onHit(a, b);
  P.onHit(10, 12); P.onHit(12, 10); assert.equal(P.onKill(12, 10).free, true); assert.ok(P.lockLeft(12) <= 60);
  // a quarter of an hour without a blow, and the fight is forgotten
  P.onHit(14, 15); assert.ok(P.began(14, 15)); clock.play += 901; assert.equal(P.began(14, 15), false);
  clock.play = t0;
});

test('whoever is shut out of safe houses gets no roof over their head, by their own hand or a friend\'s', async (t) => {
  const { ctx, a, b, top, P, home } = await hut(t), barred = new Set(), roof = () => a.make('ceiling', -120, top + 3, -155);
  ctx.pvp = { barred: (s) => barred.has(s) };
  a.make('doorframe', -120, top, -156.5, Math.PI);
  a.pos = { yaw: 0, ...P(0, 0) }; b.pos = { yaw: 0, ...P(0, -5) }; barred.add(a);
  assert.throws(roof, (e) => /safe houses are shut to you/.test(e.actual)); assert.equal(home(), null);
  barred.clear(); barred.add(b); a.pos = { yaw: 0, ...P(0, -4) }; b.pos = { yaw: 0, ...P(0, 0) };
  assert.throws(roof, (e) => /shut to Bertil/.test(e.actual));
  b.pos = { yaw: 0, ...P(0, -5) }; roof(); assert.ok(home(), 'beside it they are in nobody\'s way');
  b.pos = { yaw: 0, ...P(0, 0) }; a.make('wall', -120, top, -153.5);   // in a house already, as when they wake up there: building goes on
});

test('the page counts the marks on while it stands still, but never ahead of the server', () => {
  const me = { whiteUntil: 0, wantedUntil: 0, lockUntil: 0 }, now = { real: 0, play: 100 };
  const c = vm.createContext({ Math, performance: { now: () => now.real * 1000 }, clock: { now: () => now.play }, pvp: { rec: () => me } });
  vm.runInContext(cut('\nlet marksAt = null', ';').replace('let ', 'var ') + cut('\nfunction marksCatchUp(', '\n}\n'), c);
  c.marksCatchUp(); me.lockUntil = now.play + 900; c.marksAt = { real: 0, play: 100 };
  const step = (real, play) => { now.real += real; now.play += play; c.marksCatchUp(); return me.lockUntil - now.play; };
  assert.equal(step(60, 60), 840); assert.equal(step(300, 0), 541, 'five minutes in another tab'); assert.equal(step(60, 60), 481);
  for (let i = 0; i < 40; i++) { const left = step(1, 0.7); assert.ok(left >= 480 - i && left < 484 - i, `${i}: ${left}`); }
  assert.ok(step(2000, 0) >= 1, 'the end itself comes from the server');
});
