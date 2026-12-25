// L74: the server's quicker ways of thinking for creatures change nothing about what they do. Everything here is asked twice, of the game's
// own code and of the server's, with the same dice, and has to come out the same to the last decimal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { fastSim, spawnPlan } from '../src/creatures.mjs';
import { CreatureGround } from '../src/creature-ground.mjs';

const game = loadGameModules().modules, AREAS = ['rookgaard', 'lootalulu', 'newisland', 'homestead', 'island'];
const world = await createWorld({ game, startArea: 'rookgaard', keys: AREAS });
const { CreatureSim } = game['app/sim/creature-ai.js'], Server = fastSim(CreatureSim);

/** the game's creatures with what the server means to do differently (moves, pushes, pets), but with none of its shortcuts */
class Plain extends CreatureSim { petsHere = []; }
for (const k of ['_initRecord', '_play', '_viewAnimate', 'hit', 'pets', 'makePet', '_friendThink']) Object.defineProperty(Plain.prototype, k, Object.getOwnPropertyDescriptor(Server.prototype, k));

const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function rolled(seed, fn) { const was = Math.random; Math.random = dice(seed); try { return fn(); } finally { Math.random = was; } }
/** where the map's creatures live: up to `n` places, spread over the whole list */
function places(area, n) { const { plan } = spawnPlan(game, world.get(area)), step = Math.max(1, Math.floor(plan.length / n)); return plan.filter((s, i) => i % step === 0).slice(0, n); }
/** a wall that comes, and goes again */
const wall = (w, x, y, z) => w.addBox(x, y - 1, z - 2, x + 0.2, y + 3, z + 2);
function unwall(w, b) { w.boxes.splice(w.boxes.indexOf(b), 1); w._grid = null; }

for (const area of AREAS) {
  test(`${area}: ground, walls and water are the game's`, () => {
    const w = world.get(area).world, a = new Plain(), b = new Server(), rnd = dice(5);
    a.world = b.world = w;
    assert.ok(CreatureGround.fits(w) && b.looks, 'the quick way is in use here');
    let walls = 0, wet = 0, holes = 0;
    const same = (x, z, y) => {
      b.known.fill(NaN);
      const h = a.ground(x, z, y), s = a.solidAt(x, z, y), at = `at ${x}, ${z}, ${y}`;
      assert.equal(b.ground(x, z, y), h, `ground ${at}`);
      assert.equal(b.solidAt(x, z, y), s, `solid ${at}`);
      assert.equal(b.looks.terrain(x, z), w.terrainHeight(x, z), `land ${at}`);
      const t = a._wet(x, z, y);
      assert.equal(b._wet(x, z, y), t, `wet ${at}`);
      assert.equal(b._deep(x, z, y), a._deep(x, z, y), `deep ${at}`);
      const r = { x, y, z }, X = x + (rnd() - 0.5) * 1.5, Z = z + (rnd() - 0.5) * 1.5;
      assert.equal(b._through(r, X, Z), a._through(r, X, Z), `step ${at} to ${X}, ${Z}`);
      walls += !!s; wet += t; holes += h === null;
    };
    const spots = places(area, 60);
    const around = () => { for (const p of spots) for (let i = 0; i < 60; i++) same(p.x + (rnd() - 0.5) * 24, p.z + (rnd() - 0.5) * 24, (p.y ?? w.terrainHeight(p.x, p.z)) + (rnd() < 0.3 ? (rnd() - 0.5) * 12 : 0)); };
    around();
    assert.ok(walls > 5 && wet > 5, `walls (${walls}) and water (${wet}) were among them`);
    // something is built, something changes its height, something goes
    const { x, z } = spots[0], y = spots[0].y ?? w.terrainHeight(x, z), near = () => { for (let i = 0; i < 300; i++) same(x + (rnd() - 0.5) * 5, z + (rnd() - 0.5) * 5, y); };
    near();
    const box = wall(w, x + 1, y, z); near(); assert.equal(b.solidAt(x + 1.1, z, y), a.solidAt(x + 1.1, z, y)); assert.ok(b.solidAt(x + 1.1, z, y));
    box.max[1] = y + 0.1; near(); box.min[1] = -1000; box.max[1] = -999; near();
    unwall(w, box); near();
    const ramp = w.addRamp({ x0: x - 2, x1: x + 1, z0: z - 1, z1: z + 1, base: y, rise: 1.5 }); w._grid = null; near();
    w.ramps.splice(w.ramps.indexOf(ramp), 1); w._grid = null; near();
  });

  test(`${area}: creatures wander, hunt, flee, fight and find their way exactly as with the game's own code`, () => {
    const w = world.get(area).world, all = places(area, 70);
    // (never two herds on one spot: in a pile of more than 60 creatures the server has pushed a few mm differently since L10)
    const spots = all.filter((s, i) => !all.slice(0, i).some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 4));
    /** 25 seconds with three players in it who walk, hit things and put up walls, and a pet: everything every creature did */
    const play = (Sim) => rolled(77, () => {
      const C = new Sim(), told = [], ways = [];
      let bites = 0;
      C.world = w; C.cullDist = 100; C.playerRunSpeed = 5; C.step = 0.05; C.keepOut = (x, z) => { const q = spots[1]; return Math.hypot(x - q.x, z - q.z) < 6 ? { cx: q.x, cz: q.z, R: 6 } : null; };
      for (const s of spots) for (let k = 0; k < 2; k++) C.spawnData(s.kind, s.x + k * 0.4, s.z, k, s.y ?? null);
      const wild = C.list.filter((c) => c.def.flags.hostile), prey = wild.length > 2 ? wild : C.list;
      const you = [0, 1, 2].map((i) => { const c = prey[Math.floor(i * prey.length / 3)]; return { x: c.x + 3, y: c.y, z: c.z + 1, alive: true, a: i, onHit() { bites++; }, onSpellHit() { bites++; } }; });
      C.others = you;
      C.net = { isHost: true, pickTarget: (r) => you.reduce((p, q) => (Math.hypot(q.x - r.x, q.z - r.z) < Math.hypot(p.x - r.x, p.z - r.z) ? q : p)) };
      const pet = C.spawnData('Wolf', you[0].x, you[0].z, 0, you[0].y);
      C.makePet(pet, { session: { pos: you[0] }, speed: 1, hurt: null, hits: new Map() });
      pet.petRec = { id: 'p', cmd: { move: 'follow', combat: 'aggressive', dist: 1 } };
      const walls = [];
      try {
        for (let n = 0; n < 500; n++) {
          for (const [i, p] of you.entries()) {
            if (Math.random() < 0.03) p.a = Math.random() * 7;
            const v = (n >> 6) % 3 === i ? 0 : 0.2, x = p.x + Math.sin(p.a) * v, z = p.z + Math.cos(p.a) * v, h = w.surfaceAt(x, z, p.y + 0.6).h;
            if (Math.abs(h - p.y) < 1) Object.assign(p, { x, z, y: h }); else p.a += 2;
            if (n % 8 === i) { const r = C.list.find((c) => !c.dead && !c.pet && Math.hypot(c.x - p.x, c.z - p.z) < 3); if (r) C.hit(r, 5 + Math.random() * 40, p.x, p.z, { special: Math.random() < 0.3, blast: Math.random() < 0.1 }); }
          }
          if (n % 100 === 50) { const p = you[(n / 100 | 0) % 3]; walls.push(wall(w, p.x + 1, p.y, p.z)); if (walls.length > 2) unwall(w, walls.shift()); if (C.known) C.known.fill(NaN); }
          C.update(0.05, you[0]);
          if (n % 10 === 0) told.push(C.list.map((r) => [r.kind, r.x, r.y, r.z, r.yaw, r.hp, r.speed, r.wait, r.atkT, r.cur, !!r.dead, !!r.aggro, !!r.goal].join()));
        }
        for (const s of spots.slice(0, 6)) { const r = C.spawnData('Orc', s.x, s.z, 0, s.y ?? null); r.raid = true; ways.push(C.wayTo(r, s.x + 9, s.z - 7)); }
      } finally { for (const b of walls) unwall(w, b); }
      return { told, ways, bites, end: Math.random(), dead: C.list.filter((r) => r.dead).length };
    });
    const a = play(Plain), b = play(Server);
    for (let i = 0; i < a.told.length; i++) assert.deepEqual(b.told[i], a.told[i], `after ${i / 2} seconds`);
    assert.deepEqual(b.ways, a.ways); assert.equal(b.bites, a.bites); assert.equal(b.end, a.end, 'the same dice were thrown');
    assert.ok(a.told.at(-1).some((r, i) => r !== a.told[0][i]), 'they moved');
    if (area !== 'homestead') assert.ok(a.bites > 0, 'and fought');   // on Settler's Isle nothing bites
  });
}

test('creatures go for a pet as often as in the game, and only near ones ask the pets at all (L90)', () => {
  const w = world.get('rookgaard').world, spot = places('rookgaard', 70)[0];
  let asked = 0;
  class Counted extends Server { get pets() { asked++; return super.pets; } }
  const play = (Sim) => rolled(31, () => {
    const C = new Sim(), hunts = []; C.world = w; C.clock = 0;
    const pets = [0, 1, 2].map((i) => { const r = C.spawnData('Wolf', spot.x + i * 12, spot.z, 0, spot.y ?? null); C.makePet(r, { session: { pos: spot }, speed: 0, hurt: null, hits: new Map() }); return r; });
    const rats = Array.from({ length: 60 }, (_, i) => { const r = C.spawnData('Rat', spot.x + (i % 20) * 2.1 - 3, spot.z + (i / 20 | 0) * 4 + 0.3, 0, spot.y ?? null); r.youHit = i % 2 === 0; return r; });
    for (let n = 0; n < 200; n++) { if (n === 120) pets[1].dead = true; hunts.push(rats.map((r) => pets.indexOf(C._petPrey(r, 0.05)?.pet)).join()); }
    return { hunts, end: Math.random() };
  });
  const a = play(Plain), b = play(Counted);
  assert.deepEqual(b, a);
  assert.ok(/[012]/.test(a.hunts.at(-1).replaceAll('-1', '')), 'some went for a pet');
  assert.ok(asked > 0 && asked < 60 * 200 * 0.6, `the pets were gone through ${asked} times, not 12000`);
});

test('a creature\'s notes are all there from the start', () => {
  const sim = new Server(); sim.world = world.get('rookgaard').world;
  const s = places('rookgaard', 1)[0], r = sim.spawnData('Wolf', s.x, s.z), keys = Object.keys(r).length;
  for (const k of ['hp', 'x', 'atkT', 'wait']) assert.ok(Number.isFinite(r[k]) && r[k] !== 0.5, k);
  rolled(3, () => { for (let i = 0; i < 400; i++) sim.update(0.05, { x: s.x + 4, y: r.y, z: s.z, alive: true }); sim.hit(r, 1e4, s.x, s.z, {}); sim.update(0.05, null); });
  assert.equal(Object.keys(r).length, keys, `new notes: add them to newCreature in creature-ground.mjs: ${Object.keys(r).slice(keys)}`);
});
