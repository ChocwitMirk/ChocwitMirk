// L101: the strikes and walks of creature-moves.js write a bone only when it turns. The pose has to be the one worked out plainly, and a turn
// must never be added twice, also when a clip moves only some of the bones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const { letGo, pose, MOVES, lies, floor } = loadGameModules().modules['app/view/creature-moves.js'];

/** a creature with the bones of MOVES in a row, each lying a little askew */
function creature(file) {
  const names = Object.values(MOVES[file].bones), bones = names.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.set(0.1, 0.2, i ? 0.05 : 0); b.rotation.set(0.1 * i, 0.3, -0.05 * i); return b; });
  bones.forEach((b, i) => { if (i) bones[i - 1].add(b); });
  const body = new THREE.Group(), mesh = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); mesh.add(bones[0]); body.add(mesh); body.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  return { type: { file }, body, height: 1.4, speed: 0, bite: 0, t: 0, bones, rest: bones.map((b) => b.quaternion.clone()) };
}
const apart = (a, b) => 1 - Math.abs(a.dot(b));

for (const file of Object.keys(MOVES)) test(`${file}: a turn is never added twice, and nothing of it stays behind`, () => {
  const r = creature(file), clip = new THREE.Quaternion(); let moved = 0;
  for (let i = 0; i < 400; i++) {
    r.t = i / 60; r.speed = i > 100 && i < 250 ? 0.9 : 0; r.bite = i % 70 === 5 ? 1 : Math.max(0, r.bite - 0.05);
    letGo(r);
    r.bones.forEach((b, k) => assert.ok(apart(b.quaternion, r.rest[k]) < 1e-9, `frame ${i}: ${b.name} is let go`));
    // a clip that moves every third bone, now and then
    if (i % 4 === 0) r.bones.forEach((b, k) => { if (k % 3 === 0) { b.quaternion.multiply(clip.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.01)); r.rest[k].copy(b.quaternion); } });
    pose(r, 1 / 60);
    r.bones.forEach((b, k) => { moved = Math.max(moved, apart(b.quaternion, r.rest[k])); });
  }
  assert.ok(moved > 0.005, 'it does move');
});

test('a bone turns about the model\'s own axes, whatever way its parent lies', () => {
  const r = creature('spider'), M = MOVES.spider, S = M.strikes[0], [at, turns] = S.keys.find(([, p]) => Object.values(p).some(Array.isArray));
  letGo(r); r.bite = 1; r.mv.S = S; pose(r, 0); letGo(r); r.bite = 0; pose(r, at);
  for (const [k, a] of Object.entries(turns)) {
    if (!Array.isArray(a)) continue;
    const i = r.bones.findIndex((b) => b.name === M.bones[k]), parent = new THREE.Quaternion(); for (let j = 0; j < i; j++) parent.multiply(r.rest[j]);
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(...a.map((d) => d * Math.PI / 180), 'YXZ'));
    const want = parent.clone().invert().multiply(turn).multiply(parent).multiply(r.rest[i]);
    assert.ok(apart(r.bones[i].quaternion, want) < 1e-9, k);
  }
});

test('F197: what stoops on two legs lies along a hill, a troll on the same model does not, and the heavy ones never fly as they run', () => {
  assert.ok(lies({ kind: 'Kongra', type: { file: 'troll' } }) > 0 && lies({ kind: 'Nightstalker', type: { file: 'stalker' } }) > 0 && lies({ kind: 'Emerald Hornwing', type: { file: 'hornwing' } }) > 0);
  assert.equal(lies({ kind: 'Troll', type: { file: 'troll' } }), 0);
  for (const [file, height] of [['cyclops', 3.5], ['earth_elemental', 2.4]]) {
    const at = (time, weight = 1) => floor({ kind: file, height, type: { file }, actions: { run: { enabled: true, time, isScheduled: () => true, getClip: () => ({ duration: 1 }), getEffectiveWeight: () => weight } } });
    let low = 0; for (let i = 0; i < 64; i++) { low = Math.min(low, at(i / 64)); assert.ok(Math.abs(at(i / 64) - at((i + 1) / 64)) < 0.06, `${file}: no jerk at ${i}`); }
    assert.ok(low < -0.2, `${file} is brought down to the ground between its steps`);
    assert.ok(Math.abs(at(0.2, 0.5) - at(0.2) / 2) < 1e-9, 'half as much while it changes from walking to running');
  }
});
