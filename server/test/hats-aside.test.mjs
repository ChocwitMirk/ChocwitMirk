// M64: with the camera inside somebody's hat the picture was the inside of the hat
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';
const { hatInTheWay, onHead } = loadGameModules().modules['app/view/cull.js'];

test('a hat the camera is in is left out, wherever its wearer stands and looks, and no other', () => {
  const head = new THREE.Bone(); head.name = 'spine005'; head.position.set(0, 1.6, 0); const root = new THREE.Group(); root.add(head); root.updateMatrixWorld(true);
  const hat = new THREE.SkinnedMesh(new THREE.ConeGeometry(0.5, 0.8, 8).translate(0, 1.9, 0), new THREE.MeshBasicMaterial()); hat.userData.onHead = 1; hat.bind(new THREE.Skeleton([head]), new THREE.Matrix4());
  root.position.set(40, 6, -77); root.rotation.y = 2; root.updateMatrixWorld(true);
  const at = (x, y, z, now) => hatInTheWay(hat, new THREE.Vector3(40 + x, 6 + y, -77 + z), now);
  assert.equal(at(0, 1.8, 0), true); assert.equal(at(0.2, 1.7, 0.1), true); assert.equal(at(0.9, 1.9, 0), false); assert.equal(at(0, 1.2, 0), false); assert.equal(at(3, 1.9, 0), false);
  assert.equal(at(0.54, 1.9, 0), false); assert.equal(at(0.54, 1.9, 0, true), true, 'it comes back a little later than it went');
  head.rotation.x = 1.2; root.updateMatrixWorld(true); assert.equal(at(0, 2.25, 0), false, 'the head is bowed, and the hat with it');
  hat.skeleton.bones[0].name = 'tail'; assert.equal(at(0, 1.8, 0), false);
});
test('which clothes sit on the head', () => {
  for (const f of ['sorcerer_hat', 'knight_helmet', 'druid_hood', 'piratehat', 'crownhat']) assert.ok(onHead(f), f);
  for (const f of ['knight_base', 'ranger_cloak', 'sorcerer_mantle', undefined]) assert.ok(!onHead(f), f);
});
