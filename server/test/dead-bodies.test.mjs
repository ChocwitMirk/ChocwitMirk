// F105: a dead body lies on the ground with its own shape: not half in it, not in the air, and not on its head or its tail.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const { bodyFall } = loadGameModules().modules['app/view/creatures.js'];

/** a creature made of blocks: [width, height, length, x, y, z] (z: forward) */
function creature(file, blocks, dir, more = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  for (const [w, h, l, x, y, z] of blocks) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l, 4, 4, 4), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); body.add(m); }
  return { type: { file }, kind: file, root, body, radius: 0.4, height: new THREE.Box3().setFromObject(root).max.y, rag: { dir }, deadT: 0, ...more };
}
function die(r, secs = 5) {
  for (let t = 0; t < secs; t += 1 / 30) { r.deadT += 1 / 30; bodyFall(r, 1 / 30); }
  r.root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(r.root, true);
}
const MAN = [[0.5, 1.4, 0.3, 0, 0.7, 0], [0.4, 0.4, 0.4, 0, 1.6, 0.1]];
const LONG = [[0.6, 0.6, 3, 0, 1, 0], [0.5, 1.2, 0.5, 0, 1.8, 1.4], [0.2, 0.7, 0.2, 0.2, 0.35, 1], [0.2, 0.7, 0.2, -0.2, 0.35, -1]];
const BLOWS = { front: [-1, 0.1], behind: [1, 0.1], left: [0.1, -1], right: [0.1, 1] };

for (const [name, dir] of Object.entries(BLOWS)) {
  test(`hit from ${name}: one on two legs lies flat on the ground`, () => {
    const b = die(creature('troll', MAN, dir));
    assert.ok(Math.abs(b.min.y) < 0.15, `its lowest point is at ${b.min.y.toFixed(2)}`);
    assert.ok(b.max.y < 0.75, `it is ${b.max.y.toFixed(2)} high, of 1.8 standing`);
  });
  for (const file of ['dragon', 'wolf']) test(`hit from ${name}: a ${file} lies on its side, not on its tail`, () => {
    const b = die(creature(file, LONG, dir));
    assert.ok(Math.abs(b.min.y) < 0.15, `its lowest point is at ${b.min.y.toFixed(2)}`);
    assert.ok(b.max.y < 1, `it is ${b.max.y.toFixed(2)} high, of 2.4 standing`);
  });
  test(`hit from ${name}: a spider lies on its back`, () => {
    const r = creature('spider', [[0.6, 0.4, 0.9, 0, 0.5, 0]], dir), b = die(r);
    assert.ok(Math.abs(b.min.y) < 0.05, `its lowest point is at ${b.min.y.toFixed(2)}`);
    assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(r.body.quaternion).y < -0.98, 'its legs are up');
  });
}

test('a body that lay here before you came lies down at once', () => {
  const r = creature('troll', MAN, [-1, 0], { deadT: 5 }), b = die(r, 0.03);
  assert.ok(Math.abs(b.min.y) < 0.15 && b.max.y < 0.75, `from ${b.min.y.toFixed(2)} to ${b.max.y.toFixed(2)}`);
});

test('a pirate is no rat: it falls the way it was hit', () => {
  const r = creature('', MAN, [1, 0]); r.type = {}; r.kind = 'Pirate Corsair'; die(r);
  assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(r.body.quaternion).z > 0.9, 'onto its face');
});

for (const [name, dir] of Object.entries(BLOWS)) test(`hit from ${name}: a Quara Mantassin lies on its back, a Demon on its side (F114)`, () => {
  const up = new THREE.Vector3(0, 1, 0), forward = new THREE.Vector3(0, 0, 1), way = (file, v) => { const r = creature(file, MAN, dir); die(r); return v.clone().applyQuaternion(r.body.quaternion).y; };
  assert.ok(way('quara_mantassin', forward) > 0.9, 'its face is up');
  assert.ok(Math.abs(way('demon', forward)) < 0.45 && Math.abs(way('demon', up)) < 0.35, 'on its side');
});

// ---- L223: a dragon lies along the ground it covers, falls where there is room, and its head lies on the ground
const { Creatures } = loadGameModules().modules['app/view/creatures.js'];
const world = (ground, solid = () => false) => ({ ground, solidAt: (x, z, y) => (solid(x, z, y) ? {} : null), world: {} });
const own = Creatures.prototype;

test('L223: a big body lies along a hill, and as high as the hill is there', () => {
  const r = { x: 0, y: 0, z: 0, yaw: 0 }, G = own._bigRest.call(world((x) => x * 0.8), r, { x: 1.5, z: 0.3, rx: 1.4, rz: 2 });
  assert.ok(Math.abs(G.roll - Math.atan(0.8)) < 0.02 && Math.abs(G.pitch) < 0.02, `roll ${G.roll}, pitch ${G.pitch}`); assert.ok(Math.abs(G.ty) < 0.05, `height ${G.ty}`);
  const F = own._bigRest.call(world((x, z) => z * 0.5), r, { x: 0, z: 0, rx: 1, rz: 2 });
  assert.ok(Math.abs(F.pitch + Math.atan(0.5)) < 0.02, 'its nose goes up where the hill goes up before it');
});
test('L223: a wall or an edge beside it does not tip it', () => {
  const r = { x: 0, y: 0, z: 0, yaw: 0 };
  for (const [name, W] of [['wall', world((x) => (x > 1 ? 3 : 0), (x) => x > 1)], ['edge', world((x) => (x > 1 ? -5 : 0))]]) { const G = own._bigRest.call(W, r, { x: 1.5, z: 0, rx: 1.4, rz: 2 }); assert.ok(Math.abs(G.roll) < 0.01 && Math.abs(G.ty) < 0.01, name); }
});
test('L223: it falls away from a wall and down a steep hill, and otherwise as it was hit', () => {
  const side = (W, d) => { const r = { x: 0, y: 0, z: 0, yaw: 0, height: 3.5, rag: { dir: [0.1, d] } }; own._roomToFall.call(W, r); return Math.sign(r.rag.dir[1]); };
  const flat = world(() => 0), wall = world((x) => (x > 1 ? null : 0)), hill = world((x) => x * 0.8);
  assert.deepEqual([side(flat, 1), side(flat, -1)], [1, -1]); assert.deepEqual([side(wall, 1), side(wall, -1)], [-1, -1]); assert.deepEqual([side(hill, 1), side(hill, -1)], [-1, -1]);
});
