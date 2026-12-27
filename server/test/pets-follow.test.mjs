// F150: a pet or summon goes the way you went: over stairs, through a door, up in a house you built, instead of jumping there in a puff.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, { CreatureSim } = game['app/sim/creature-ai.js'], { World } = game['app/sim/world.js'];

/** a house of two by two squares, as players build it: a floor 0.4 m up, a door in the south wall, twelve steps, half a floor upstairs */
function house(G = 0.4) {
  const w = new World(), C = new CreatureSim(), n = 129, H = 3.25;
  w.setTerrain({ heights: new Float32Array(n * n), n, x0: -64, z0: -64, cs: 1, waterLevel: -1000, seaLimit: -Infinity });
  const box = (...b) => w.addBox(...b, { tag: 'build' });
  box(0, 0, 0, 6, G, 6); box(0, G, 0, 0.95, G + 3, 0.15); box(2.05, G, 0, 6, G + 3, 0.15); box(0.95, G + 2.2, 0, 2.05, G + 3, 0.15);
  box(0, G, 5.85, 6, G + 3, 6); box(0, G, 0, 0.15, G + 3, 6); box(5.85, G, 0, 6, G + 3, 6);
  for (let i = 0; i < 12; i++) box(3.05, G, 0.2 + i * 0.25, 5.95, G + H / 12 * (i + 1), 0.45 + i * 0.25);
  box(0, G + 3, 0, 3, G + H, 6); box(3, G + 3, 3.2, 6, G + H, 6);
  C.world = w; C.update(0.05, null);
  return C;
}
const UP = [[1.5, -6], [1.5, 1.2], [2.6, 0.35], [3.6, 0.3], [4.5, 0.4], [4.5, 3.6], [1.5, 4]];
/** you walk that way at 2.6 m a second with a creature beside you: { near: is it with you at the end, hops: puffs on the way } */
function walk(C, kind, way, { pet = true, y = 0, secs = 20, start = 1 } = {}) {
  const [x, z] = way[0], c = C.spawnData(kind, x + start, z, 0, y), you = { x, y, z, alive: true };
  c.y = y; c.friend = true; c.friendUntil = Infinity; if (pet) { c.pet = true; c.petRec = { cmd: null }; }
  let i = 0, hops = 0; const hop = C.petHop.bind(C); C.petHop = (...a) => { const ok = hop(...a); if (ok) hops++; return ok; };
  const near = () => Math.hypot(c.x - you.x, c.z - you.z) - c.radius < 2.6 && Math.abs(c.y - you.y) < 0.6 && !C._walled(c, you);
  for (let t = 0; t < secs; t += 0.05) {
    let m = t < 1 ? 0 : 0.13;
    while (m > 0 && i < way.length - 1) {
      const [a, b] = way[i + 1], d = Math.hypot(a - you.x, b - you.z);
      if (d <= m) { m -= d; i++; you.x = a; you.z = b; } else { you.x += (a - you.x) / d * m; you.z += (b - you.z) / d * m; m = 0; }
    }
    you.y = C.stairAt(you.x, you.z, you.y) ?? C.ground(you.x, you.z, you.y + 0.8) ?? you.y;
    C.update(0.05, you);
    if (i === way.length - 1 && near()) break;
  }
  return { near: near(), hops, c, you };
}

test('a pet comes into your house, up the stairs and out again on its own feet', () => {
  for (const kind of ['Wolf', 'Orc', 'Bear']) {
    const up = walk(house(), kind, UP);
    assert.ok(up.near && up.c.y > 3, `${kind} upstairs with you`); assert.equal(up.hops, 0, `${kind}: no puff`);
    const out = walk(house(), kind, [...UP].reverse(), { y: 3.65 });
    assert.ok(out.near && out.c.y < 0.1, `${kind} outside with you`); assert.equal(out.hops, 0, `${kind}: no puff on the way out`);
  }
});

test('a summoned creature does so too', () => {
  const { near, c } = walk(house(), 'Orc', UP, { pet: false });
  assert.ok(near && c.y > 3);
});

test('a wild creature still can\'t step up into your house', () => {
  const C = house(), c = C.spawnData('Orc', 1.5, -4), you = { x: 1.5, y: 0.4, z: 4, alive: true };
  c.aggro = true;
  for (let t = 0; t < 15; t += 0.05) C.update(0.05, you);
  assert.ok(c.y < 0.1, `it is at ${c.x}, ${c.y}, ${c.z}`);
});

test('where it can\'t walk after you, it still comes in a puff', () => {
  const C = house(), you = { x: 1.5, y: 0, z: -3, alive: true }, c = C.spawnData('Wolf', 2.5, -4);
  c.friend = c.pet = true; c.petRec = { cmd: null };
  for (let t = 0; t < 1; t += 0.05) C.update(0.05, you);
  Object.assign(you, { x: 1.5, y: 3.65, z: 4 });         // a ladder, a teleport
  for (let t = 0; t < 8; t += 0.05) C.update(0.05, you);
  assert.ok(Math.abs(c.y - 3.65) < 0.1 && Math.hypot(c.x - you.x, c.z - you.z) < 3, `it is at ${c.x}, ${c.y}, ${c.z}`);
});

test('shoved along the steep stairs of a town, a creature stays on the steps', async () => {
  const world = await createWorld({ game, startArea: 'rookgaard', keys: ['rookgaard'] }), C = new CreatureSim(); C.world = world.get('rookgaard').world; C.update(0.05, null);
  const q = C.stairs()[0], [dx, dz] = q.down, x = (q.min[0] + q.max[0]) / 2, z = (q.min[2] + q.max[2]) / 2, y = C.world.rampHeight(q, x, z), c = C.spawnData('Orc', x, z, 0, y);
  c.y = y; C._nudge(c, dx * 0.3, dz * 0.3);
  assert.ok(Math.abs(c.x - x) + Math.abs(c.z - z) > 0.2, 'it was shoved');
  assert.ok(Math.abs(c.y - C.world.rampHeight(q, c.x, c.z)) < 0.01, 'and came down with the steps');
});

test('on uneven ground, up to a floor that lies higher than one step', () => {
  for (const high of [0.6, 0.9]) {
    const { near, hops, c } = walk(house(high), 'Wolf', [[1.5, -6], [1.5, 1.5], [2, 4.8]]);
    assert.ok(near && Math.abs(c.y - high) < 0.1, `in the house ${high} m up`); assert.equal(hops, 0, 'no puff');
  }
});

test('up the steep stairs of a town, however slowly you walk and wherever you stop, a pet comes on its own feet', async () => {
  const world = await createWorld({ game, startArea: 'rookgaard', keys: ['rookgaard'] }), w = world.get('rookgaard').world;
  for (const speed of [1, 1.7, 4.5]) for (const end of [-161.5, -160.7, -159.9, -157]) {
    const C = new CreatureSim(); C.world = w; C.update(0.05, null);
    const you = { x: -59, y: 0, z: -169, alive: true }, c = C.spawnData('Horse', -57.5, -170.5, 0, 0);
    c.friend = c.pet = true; c.friendUntil = Infinity; c.petRec = { cmd: null };
    let hops = 0; const hop = C.petHop.bind(C); C.petHop = (...a) => { const ok = hop(...a); if (ok) hops++; return ok; };
    for (let t = 0; t < 22; t += 0.05) {
      if (t > 1.5) you.z = Math.min(end, you.z + speed * 0.05);
      you.y = C.stairAt(you.x, you.z, you.y) ?? w.surfaceAt(you.x, you.z, you.y + 0.8).h;
      C.update(0.05, you);
    }
    assert.equal(hops, 0, `no puff at ${speed} m a second to ${end}`);
    assert.ok(Math.hypot(c.x - you.x, c.z - you.z) < 3.3 && Math.abs(c.y - you.y) < 2, `with you at ${end}: it is at ${c.z}, ${c.y}`);
  }
});
