// L141: an hour as a party on uneven lines: where a ride ends when the line breaks, and what the page does with a correction in the
// middle of one. How it all played with three real pages is in handoff/L141.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { arrival } from '../src/players.mjs';
import { behind, seen } from '../src/late.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), game = loadGameModules().modules;
const W = await createWorld({ game, keys: ['lootalulu', 'newisland'] }), ctx = { world: W };
const between = (from, to) => { const at = page.indexOf(from); assert.ok(at > 0, from); return page.slice(at, page.indexOf(to, at) + to.length); };
const cut = (name) => between(`\nfunction ${name}(`, '\n}\n');
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('whoever loses the line on a turtle comes back at the nearest pier', () => {
  let n = 0;
  const all = W.get('newisland').meta.ferries.filter((f) => f.ride);
  for (const link of ['ni-giant-turtle', 'ni-turtle']) {
    const [a, b] = all.filter((f) => f.link === link), { world: w } = W.get('newisland');
    for (let k = 0.1; k < 0.95; k += 0.1) {
      const at = { x: a.x + (b.x - a.x) * k, y: 1.6, z: a.z + (b.z - a.z) * k };
      if (!w.isDeepWater(at.x, at.z, at.y) || Math.min(flat(at, a), flat(at, b)) < 25) continue;
      const p = arrival(ctx, { area: 'newisland', yaw: 0, ...at }), near = Math.min(...all.map((f) => flat(at, f))); n++;
      assert.ok(flat(p, at) < near + 6 && all.some((f) => flat(p, f) < 6), `${link} at ${k.toFixed(1)}: ${flat(p, at).toFixed(0)} m away, the pier ${near.toFixed(0)}`);
      assert.equal(W.blocked('newisland', p.x, p.y, p.z), null);
    }
  }
  assert.ok(n > 4, `${n} places at sea`);
});

test('whoever loses the line in the mine cart comes back beside the rails, all the way down', () => {
  const [track] = W.get('lootalulu').meta.cartTracks;
  for (const [i, [x, y, z]] of track.pts.entries()) {
    const p = arrival(ctx, { area: 'lootalulu', x, y: y + 0.45, z, yaw: 0 });
    assert.ok(flat(p, { x, z }) < 12 && Math.abs(p.y - y) < 3, `point ${i}: ${flat(p, { x, z }).toFixed(0)} m away, ${(p.y - y).toFixed(1)} m up`);
    assert.equal(W.blocked('lootalulu', p.x, p.y, p.z, { soft: false, r: 0.15 }), null, `point ${i}`);
  }
});

test('an uneven line: a creature may be hit where it was drawn, a little longer ago', () => {
  const now = 100, r = { x: 6, y: 0, z: 0, trail: [[99.4, 1], [99.55, 2], [99.7, 4], [99.95, 6]].map(([t, x]) => ({ t, x, y: 0, z: 0 })) }, pos = { x: 0, y: 0, z: 0 };
  assert.equal(seen({ pos, rtt: 0.1, jitter: 0 }, r, now).x, 4);
  assert.equal(seen({ pos, rtt: 0.1, jitter: 0.1 }, r, now).x, 1);
  assert.equal(behind({ rtt: 0 }, r), 0.25);
  assert.ok(behind({ rtt: 0.1, jitter: 0.1 }, r) <= behind({ rtt: 0.1, jitter: 0.1 }, { player: {} }) + 1e-9, 'never longer than for players');
});

/** the page's own rides, with a track of 100 m along x */
function rides() {
  const g = { Math, Infinity, stood: null, home: 0, tride: null, cartRide: null, seat: null, areaKey: 'x', ctrl: { facing: 0, pos: { x: 0, y: 0, z: 0 } }, health: {}, net: { ctx: {}, lost() {} }, hero: { stopPreview() { g.sitting = false; } },
    cartEnd() { g.cartRide = null; }, turtleRelease() { if (g.tride) g.home++; g.tride = null; }, cartPlace(tr, s) { tr.s = s; }, cartAt: (tr, s) => ({ x: s, y: 0, z: 0 }), pathAt: (p, s) => ({ x: s, z: 0 }), stand: (x, y, z) => { g.stood = [x, y, z]; }, goTo: async () => {} };
  vm.runInNewContext(cut('offTheRide') + between('  const getOff = () => {', '\n  };\n') + between('  const rideFix = (m) => {', '\n  };\n') + between('  net.ctx.fix = (m, area) => {', '\n  };\n'), g);
  return g;
}

test('a correction on a turtle or in a cart: the ride goes on from where the server has you', () => {
  const g = rides(), fix = (x, z = 0) => g.net.ctx.fix({ x, y: 0, z }, 'x');
  g.cartRide = { tr: { len: 100, home: 0.6 }, s: 60, v: 18 }; fix(42.2);
  assert.equal(g.stood, null); assert.equal(g.cartRide.s, 42); assert.ok(g.cartRide.v <= 1.5);
  g.cartRide = null; g.tride = { phase: 'swim', path: { len: 100 }, s: 60, v: 8 }; fix(50, 3);
  assert.equal(g.stood, null); assert.equal(g.tride.s, 50); assert.equal(g.tride.v, 0);
});

test('put somewhere else during a ride: you get off, and stand there', () => {
  const g = rides(), fix = (x, z = 0) => g.net.ctx.fix({ x, y: 0, z }, 'x'), tr = { len: 100, home: 0.6, s: 60 };
  g.cartRide = { tr, s: 60, v: 18 }; fix(40, 30);
  assert.equal(g.cartRide, null); assert.equal(tr.s, 0.6); assert.deepEqual([...g.stood], [40, 0, 30]);
  g.tride = { phase: 'swim', path: { len: 100 }, s: 60, v: 8 }; fix(-50);
  assert.equal(g.tride, null); assert.equal(g.home, 1); assert.deepEqual([...g.stood], [-50, 0, 0]);
  g.seat = {}; g.sitting = true; fix(1); assert.ok(g.seat && g.sitting, 'a small correction leaves you in your chair (1178)');
  fix(5); assert.equal(g.seat, null); assert.equal(g.sitting, false);
});

test('killed in a mine cart: it does not drive on with you', () => {
  let ended = 0;
  const g = { Math, health: { dead: true }, cartRide: { tr: { len: 100 }, s: 5, v: 10 }, cartEnd() { ended++; } };
  vm.runInNewContext(`${cut('cartStep')}\ncartStep(0.02, 0, 0, null);`, g);
  assert.equal(ended, 1); assert.equal(g.cartRide.s, 5);
});

test('a ship whose line breaks waits outside, and arrives', async () => {
  let now = 0; const asked = [], el = { hidden: true, innerHTML: '' }, at = { on: false };
  const g = { Math, Promise, ONLINE: true, TOUCH: true, net: at, voyage: { key: 'newisland', route: 'map', start: 0, dur: 5, ready: true }, voyageEl: el, voyageHtml: '', areaKey: 'lootalulu', hud: { toast() {} }, input: {}, console,
    performance: { now: () => now }, AREAS: { newisland: { name: 'Kyra', async: true } }, captainSpot: () => null, harborFor: () => null, sfx: { play() {} },
    switchArea: async (k) => { asked.push(k); if (!at.on) return false; g.areaKey = k; return true; }, setTimeout };
  const step = vm.runInNewContext(`${cut('updateVoyage')}\nupdateVoyage`, g), turn = async () => { step(); await new Promise((r) => setTimeout(r, 5)); };
  now = 6000; await turn();
  assert.equal(asked.length, 0); assert.match(el.innerHTML, /Waiting for the connection/); assert.equal(g.voyage.failed, undefined);
  at.on = true; g.switchArea = async (k) => { asked.push(k); at.on = false; return false; }; await turn();      // it breaks again while docking
  assert.ok(g.voyage && !g.voyage.failed && !g.voyage.docking);
  at.on = true; g.areaKey = 'newisland'; await turn();                                                             // the server had set us ashore
  assert.equal(g.voyage, null); assert.equal(el.hidden, true);
});

test('the green ghost turns red where a friend stands', () => {
  const src = between('  build.check = function (p, pos) {', '\n  };\n'), friend = { s: [5, 0, 0], t: 0 };
  const build = { pieces: [], aabbs: (p) => [[[p.x - 1, 0, -1], [p.x + 1, 2, 1]]] }, g = { Math, build, check: () => null, OTHERS: 'o', STAY_OFF: 5, net: { party: { parties: [] }, remotes: new Map([[1, { buf: [friend] }]]) } };
  vm.runInNewContext(src, g);
  assert.match(build.check({ kind: 'wall', x: 5, z: 0 }), /Someone is standing/); assert.equal(build.check({ kind: 'wall', x: 8, z: 0 }), null);
  assert.equal(build.check({ kind: 'decor', x: 5, z: 0 }), null);
  friend.s[1] = 3; assert.equal(build.check({ kind: 'wall', x: 5, z: 0 }), null, 'a floor above');
});

test('friends ride the turtle at the same time: yours stays at the pier, and theirs is gone when it has swum home (L201)', () => {
  const V = class { constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); } set(x, y, z) { Object.assign(this, { x, y, z }); } }, scene = new Set(), said = [];
  const root = () => ({ position: new V(), rotation: { y: 0 }, updateMatrixWorld() {}, traverse(f) { f({ isSkinnedMesh: true, skeleton: { dispose: () => said.push('bones') } }); }, removeFromParent() { scene.delete(this); } });
  const g = { Math, tride: null, voyage: null, world: {}, scene, ridesHere: () => g.rides.list, rideAnimal: (r) => { r.root = root(); r.y0 = 0; r.yaw0 = 0; scene.add(r.root); }, shellTop: () => ({ lx: 0, ly: 1, lz: 0 }),
    turtleGoesHome: (r) => { r.swimming = false; r.back = 1; }, turtleHome: (r) => { if (++r.back > 3) { r.back = null; r.busy = false; } }, turtleStart: (r) => { g.mine = r; }, bridgeContext: () => null, hud: { toast() {} } };
  const pier = { x: 0, y: 0, z: 0, link: 'a', ride: {}, label: 'Ride' }, far = { x: 300, y: 0, z: 0, link: 'a', ride: {} }; g.mapMeta = () => ({ ferries: [pier, far] });
  g.rides = { world: g.world, list: [pier, far].map((f) => ({ f, t: 0, root: root(), y0: 0, yaw0: 0, tpl: {} })) }; const [own] = g.rides.list;
  vm.runInNewContext(cut('rideTwin') + cut('dropTwins') + cut('updateRides') + cut('seaContext') + `function show(A, act, st) { const kind = act ? act[0] : ''; ${between("  const rec = kind === 't'", '\n  }\n')} }`, g);
  const Bob = {}, Cid = {}, on = (x) => [x, 1, 0, 0];
  g.show(Bob, ['t', 0], on(50)); g.show(Cid, ['t', 0], on(20)); g.updateRides(0.1);
  assert.equal(own.busy, undefined); assert.equal(own.root.position.x, 0, 'yours is where it was'); assert.deepEqual([Bob, Cid].map((A) => A.turtle.twin.root.position.x), [50, 20]);
  assert.equal(g.seaContext({ x: 0, y: 0, z: 0 }).label, 'Ride'); g.seaContext({ x: 0, y: 0, z: 0 }).run(); assert.equal(g.mine, own); assert.equal(g.rides.list.indexOf(own), 0, 'the others are told the right one');
  g.show(Bob, 0, on(300)); assert.equal(Bob.turtle, null); assert.equal(scene.size, 2, 'it swims home first'); for (let i = 0; i < 6; i++) g.updateRides(0.1);
  assert.equal(scene.size, 1); assert.deepEqual(said, ['bones']); assert.equal(g.rides.list.length, 3); assert.ok(Cid.turtle, 'the other friend rides on');
  g.show(Cid, 0, on(300)); for (let i = 0; i < 6; i++) g.updateRides(0.1); assert.equal(g.rides.list.length, 2);
});
