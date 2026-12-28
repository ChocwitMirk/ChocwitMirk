// Where players may fight (CM, December 27): everywhere but on the tutorial island and in the houses of the towns, which work like Tibia's protection zones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { spared } from '../src/pvp.mjs';
import { checkMove } from '../src/players.mjs';
import { findHouses } from '../tools/find-houses.mjs';

const game = loadGameModules().modules, Z = game['app/game/zones.js'], { PvP, PVP_CONFIG } = game['app/game/pvp.js'], { clock } = game['app/game/clock.js'];
const world = await createWorld({ game, startArea: 'island', keys: ['island', 'lootalulu', 'newisland', 'homestead'] });

test('the houses in the page are the ones on the maps', () => {
  for (const area of Object.keys(Z.HOUSES)) assert.deepEqual(Z.HOUSES[area], findHouses(world, area), `${area}: run tools/find-houses.mjs and put what it prints into app/game/zones.js`);
});

test('every town house you can go into is a protection zone, and the streets are not', () => {
  const enter = game['app/view/house-interiors.js'].isEnterable; let n = 0;
  for (const area of Object.keys(Z.HOUSES)) {
    const m = world.get(area).meta;
    for (const [id, [x, y, z]] of [...m.libraryObjects.map((o) => [o.lib, o.position]), ...m.editorObjects.map((o) => [o.assetId, o.position])]) if (enter(id)) { n++; assert.ok(Z.HOUSES[area].some((h) => x > h[0] && x < h[2] && z > h[1] && z < h[3] && Math.abs(h[4] - y) < 6), `${id} at ${x}, ${z}`); }
  }
  assert.ok(n > 50);
  for (const [area, x, z] of [['lootalulu', -84, -218], ['lootalulu', -90.5, 202], ['lootalulu', 432, 112], ['lootalulu', -292, -180], ['lootalulu', 100, 230], ['newisland', 66, 175], ['newisland', 68.4, 143], ['newisland', 7.6, 278]]) {
    const y = world.get(area).world.terrainHeight(x, z);
    assert.equal(Z.noFightAt(area, { x, y, z }), false, `${area} ${x}, ${z}`);
  }
  assert.equal(Z.noFightAt('homestead', { x: 20, y: 2, z: 0 }), false); assert.equal(Z.noFightAt('island', { x: -23, y: 0.4, z: -348 }), true);
});

const who = (id, area, p, level = 20) => ({ area, pos: { yaw: 0, ...p }, character: { id, name: 'P' + id, level, vocation: 'knight', data: {} }, motion: { first: false } });
const ctx = { game, world, config: { world: { pvp: true } }, players: new Map() };
const H = Z.HOUSES.newisland.find((h) => h[5] - h[4] > 3 && h[0] > -30)   /* a house whose door stands open */, floor = H[4] + 0.5, midZ = (H[1] + H[3]) / 2, inside = { x: (H[0] + H[2]) / 2, y: floor, z: midZ };

test('who may fight whom', () => {
  const street = { x: 66, y: 4, z: 175 }, near = { x: 67, y: 4, z: 175 };
  assert.equal(spared(ctx, who(1, 'newisland', street), who(2, 'newisland', near)), null);
  assert.equal(spared(ctx, who(1, 'lootalulu', { x: -84, y: 2.6, z: -218 }), who(2, 'lootalulu', { x: -85, y: 2.6, z: -218 })), null, 'in the middle of Carlin');
  for (const [a, b] of [[street, inside], [inside, street], [inside, inside]]) assert.match(spared(ctx, who(1, 'newisland', a), who(2, 'newisland', b)), /protection zone/);
  assert.match(spared(ctx, who(1, 'island', { x: 0, y: 0, z: 0 }), who(2, 'island', { x: 1, y: 0, z: 0 })), /no-PvP area/);
  assert.match(spared(ctx, who(1, 'newisland', street), who(2, 'newisland', near, 9)), /below level 10/);
  assert.match(spared(ctx, who(1, 'newisland', street, 9), who(2, 'newisland', near)), /until level 10/);
});

test('the lock is Tibia\'s: a minute after any attack, and never for hitting back', () => {
  const P = new PvP(), t0 = clock.play; P.save = () => {};
  assert.equal(P.onHit(1, 2), 'unjust'); assert.ok(P.locked(1));
  assert.equal(P.onHit(2, 1), 'justified'); assert.equal(P.locked(2), false, 'hitting back');
  assert.equal(P.onHit(3, 1), 'justified'); assert.ok(P.locked(3), 'whoever joins in attacks too'); assert.equal(P.eyes(3), 'none');
  clock.play += PVP_CONFIG.lockSecs + 1; assert.equal(P.locked(3), false); assert.ok(P.locked(1), 'white eyes keep you out as long as they glow');
  clock.play += PVP_CONFIG.whiteSecs; assert.equal(P.locked(1), false); clock.play = t0;
});

test('whoever is locked can\'t walk into a house, but out of one', () => {
  // through its door: the way in that no wall stops
  const w = world.get('newisland').world; let door = null;
  for (const [x, z, dx, dz] of [...Array(40).keys()].flatMap((i) => [[H[0] + (H[2] - H[0]) * (i + 0.5) / 40, H[1], 0, 1], [H[0] + (H[2] - H[0]) * (i + 0.5) / 40, H[3], 0, -1], [H[0], H[1] + (H[3] - H[1]) * (i + 0.5) / 40, 1, 0], [H[2], H[1] + (H[3] - H[1]) * (i + 0.5) / 40, -1, 0]])) {
    const at = (d) => { const p = { x: x + dx * d, z: z + dz * d }; return { ...p, y: w.surfaceAt(p.x, p.z, floor + 0.4).h }; }, out = at(-0.2), into = at(0.2);
    if (!world.step('newisland', out, into) && !world.step('newisland', at(-1), out)) { door = [out, into]; break; }
  }
  assert.ok(door, 'it has a door');
  const walk = (s, to) => { s.motion = { at: 0, since: 0, budget: 5, groundY: s.pos.y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 }; return checkMove(ctx, s, { area: 'newisland', yaw: 0, ...to }, 200); };
  const [out, into] = door, go = (locked, from, to) => walk(Object.assign(who(1, 'newisland', from), locked), to);
  assert.equal(go({}, out, into), null); assert.equal(go({ pzLock: true }, out, into), 'zone'); assert.equal(go({ eyes: 'white' }, out, into), 'zone'); assert.equal(go({ pzLock: true }, into, out), null);
});

// L144: the page counts the seconds for itself, a little behind or ahead of the server. It must never let somebody in first
test('in the last moment of the ban the server lets them in already', () => {
  const session = who(1, 'newisland', { x: 0, y: 4, z: 0 }), pvp = { barred: () => true }, c = { ...ctx, pvp };
  const w = world.get('newisland').world, at = (x) => ({ x, z: midZ, y: w.surfaceAt(x, midZ, floor + 0.4).h });
  const step = () => { Object.assign(session, { pos: { yaw: 0, ...at(H[0] - 0.3) }, eyes: 'white', motion: { at: 0, since: 0, budget: 5, groundY: at(H[0] - 0.3).y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 } }); return checkMove(c, session, { area: 'newisland', yaw: 0, ...at(H[0] + 0.3) }, 200); };
  assert.equal(step(), 'zone'); pvp.barred = () => false; assert.notEqual(step(), 'zone');
});

const page = fs.readFileSync(GAME_PAGE, 'utf8'), cut = (name) => { const at = page.indexOf(`\nfunction ${name}(`); assert.ok(at > 0, name); return page.slice(at, page.indexOf('\n}\n', at) + 3); };
test('the page stops you at the edge of a house in the same step, so the server never hears that you were in', () => {
  const said = [], pos = { x: 0, y: floor, z: midZ }, vel = { x: 1, z: 0 }, banned = { on: true }, built = { on: false };
  const c = vm.createContext({ Math, ctrl: { pos, vel }, health: { dead: false }, areaKey: 'newisland', protectedAt: Z.protectedAt, inTheirHouse: (p) => (built.on && p.x > 900 ? { shut: true, house: true } : null), safeFromPlayers: Z.protectedAt, hud: { toast: (t) => said.push(t) }, pvp: { locked: () => banned.on, wanted: () => false, isMarked: () => true, lockLeft: () => 5 }, zoneWarnT: 0 });
  vm.runInContext(cut('zoneSays') + cut('stopAtZone'), c);
  const walk = (x0, x1) => { const from = { x: x0, y: floor, z: midZ }; pos.x = x1; vel.x = 1; c.stopAtZone(from); return pos.x; };
  const out = H[0] - 0.05, into = H[0] + 0.05;
  assert.equal(walk(out, into), out); assert.equal(vel.x, 0); assert.match(said[0], /can't enter while your eyes glow/);
  assert.equal(walk(into, out), out, 'out again is free'); assert.equal(walk(into, into + 0.1), into + 0.1, 'and so is walking about inside'); assert.equal(walk(out - 9, into), into, 'no step at all');
  banned.on = false; assert.equal(walk(out, into), into);
  built.on = true; c.zoneWarnT = 0; assert.equal(walk(899.9, 900.1), 899.9, "another player's house, though nobody is after you"); assert.equal(walk(900.1, 899.9), 899.9); assert.match(said.at(-1), /another player's house/);
  assert.equal(page.match(/ stopAtZone\(prev\);/g).length, 2, 'after walking and after levitating');
});
