// M28: the ring of a pet or a summon goes around its feet, wherever those are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const { ringPlace } = loadGameModules().modules['app/view/creatures.js'];

/** a creature made of blocks: [width, height, length, x, y, z] (z: forward) */
function creature(blocks, radius, type = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  for (const [w, h, l, x, y, z] of blocks) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l, 3, 3, 3), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); body.add(m); }
  return { type, root, body, radius, height: new THREE.Box3().setFromObject(root).max.y };
}
const LEG = (x, z) => [0.1, 0.6, 0.1, x, 0.3, z], DOG = [LEG(-0.15, 0.4), LEG(0.15, 0.4), LEG(-0.15, -0.4), LEG(0.15, -0.4), [0.4, 0.3, 1.1, 0, 0.75, 0]];

test('all four feet of a dog stand in it', () => {
  const at = ringPlace(creature(DOG, 0.28));
  assert.ok(Math.abs(at.x) < 0.05 && Math.abs(at.z) < 0.05, 'in the middle');
  assert.ok(at.radius > Math.hypot(0.15, 0.4) && at.radius < 0.65, `radius ${at.radius.toFixed(2)}`);
});

test('one that stands in front of its own middle has it around its feet', () => {
  const at = ringPlace(creature([[0.2, 0.8, 0.3, -0.15, 0.4, 0.25], [0.2, 0.8, 0.3, 0.15, 0.4, 0.25], [0.7, 1, 0.7, 0, 1.3, 0]], 0.42));
  assert.ok(Math.abs(at.z - 0.25) < 0.06, `z ${at.z.toFixed(2)}`);
});

test('it turns with the creature: the same wherever it stands and looks', () => {
  const a = creature(DOG, 0.28), b = creature(DOG, 0.28); b.root.position.set(40, 7, -12); b.root.rotation.y = 2;
  const p = ringPlace(a), q = ringPlace(b);
  for (const k of ['x', 'z', 'radius']) assert.ok(Math.abs(p[k] - q[k]) < 1e-3, k);
});

test('a flier keeps the small ring under it, a worm gets one around its heap of earth', () => {
  const fly = ringPlace(creature(DOG, 0.3, { float: 0.9 })), worm = ringPlace(creature(DOG, 0.4, { burrow: true }));
  assert.deepEqual([fly.x, fly.z], [0, 0]); assert.ok(Math.abs(fly.radius - 0.38) < 1e-6);
  assert.ok(worm.radius > 1);
});
