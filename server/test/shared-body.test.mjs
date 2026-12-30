// L213: every kind of townsperson, sleeper and human creature that a page had met kept a whole body of its own, 5 MB each, for as long as the page was open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { loadGameModules } from '../shared/game-modules.mjs';

globalThis.cloneSkinned = clone;      // the page's import, which the loader doesn't hand on
const { modules: game } = loadGameModules(), { setPuppetSource, loadPuppet } = game['app/view/puppet.js'];
const N = 40, SIZES = { position: 3, normal: 3, uv: 2, skinIndex: 4, skinWeight: 4, fatMask: 1, tuck: 1, under: 1, under2: 1 }, OWN = ['tuck', 'under', 'under2'];
const g = new THREE.BufferGeometry(); for (const [k, n] of Object.entries(SIZES)) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * n).fill(0.5), n));
g.setIndex([...Array(N - 1).keys()]);
const bone = new THREE.Bone(), model = new THREE.Group(), mesh = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()); model.add(mesh); mesh.add(bone); mesh.bind(new THREE.Skeleton([bone]));
setPuppetSource({ model, clips: {} }, null);
const body = async (id) => { let b; (await loadPuppet('none', { idle: id })).scene.traverse((o) => { if (o.isSkinnedMesh) b = o.geometry; }); return b; };

test('two figures share what is the same for everybody, and nothing that is their own', async () => {
  const a = await body('a'), b = await body('b');
  assert.notEqual(a, b); assert.notEqual(a.index, b.index);
  for (const k in SIZES) {
    assert.equal(a.attributes[k] === b.attributes[k], !OWN.includes(k), k);
    assert.notEqual(a.attributes[k], g.attributes[k], `${k}: the player's own is left alone`); assert.notEqual(a.attributes[k].array, g.attributes[k].array, k);
    if (OWN.includes(k)) { assert.notEqual(a.attributes[k].array, b.attributes[k].array, k); assert.ok(a.attributes[k].array.every((v) => v === 0), k); }
  }
});

test('when the body of the player has changed, the next figure gets the new one', async () => {
  const a = await body('c'); g.attributes.fatMask.array.fill(2); g.attributes.fatMask.needsUpdate = true;
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3).fill(9), 3));
  const b = await body('d');
  assert.equal(a.attributes.fatMask.array[0], 0.5); assert.equal(b.attributes.fatMask.array[0], 2); assert.equal(b.attributes.normal.array[0], 9); assert.equal(a.attributes.position, b.attributes.position);
});
