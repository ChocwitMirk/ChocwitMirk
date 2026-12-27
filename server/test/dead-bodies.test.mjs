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
