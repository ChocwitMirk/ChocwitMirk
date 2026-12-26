// Players have the same body, so what is cut from it (clothes, the skin left out under them) is worked out once and shared.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules, { onceForBody } = game['app/view/same-body.js'], { Clothes, cutPiece, bodyTris } = game['app/view/clothes.js'];

/** a stand-in for the character: a tall tube with two bones, and arms out to the sides */
function person() {
  const g = new THREE.CylinderGeometry(0.2, 0.16, 1.1, 40, 60, true); g.translate(0, 0.55, 0);
  const n = g.attributes.position.count, j = new Uint16Array(n * 4), w = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const t = Math.min(1, Math.max(0, g.attributes.position.getY(i) / 1.1)); j[i * 4 + 1] = 1; w[i * 4] = 1 - t; w[i * 4 + 1] = t; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(j, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
  const bones = ['hips', 'spine'].map((name) => Object.assign(new THREE.Bone(), { name })), body = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()), model = new THREE.Group();
  bones[0].add(bones[1]); model.add(bones[0], body); body.bind(new THREE.Skeleton(bones));
  return { model, body };
}
const list = (a) => Array.from(a.array);
const same = (a, b) => { for (const k of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) assert.deepEqual(list(a.attributes[k]), list(b.attributes[k]), k); assert.deepEqual(list(a.index), list(b.index)); };

test('work on a body is done once for all bodies like it, and again for another one', () => {
  const a = person(), b = person(), c = person(); let made = 0;
  const get = (p) => onceForBody(p.body, 'count', () => ++made);
  assert.deepEqual([get(a), get(a), get(b)], [1, 1, 1]);
  const at = c.body.geometry.attributes.position; at.setX(5, at.getX(5) + 0.001);
  assert.equal(get(c), 2, 'one point is elsewhere');
  const p = b.body.geometry.attributes.position; p.setX(5, p.getX(5) + 0.002); p.needsUpdate = true;
  assert.equal(get(b), 3, 'a body that changed later');
  a.body.skeleton.bones[1].name = 'tail'; const d = person(); d.body.skeleton.bones[1].name = 'tail';
  assert.equal(get(d), 4, 'other bones');
});

test('the second player\'s clothes are the same as freshly cut ones, and their own', () => {
  const worn = { shirt: '#ffffff', pants: '#222222' }, two = [person(), person()].map((p) => { const c = new Clothes({ model: p.model }); c.apply(worn); return { ...p, c }; });
  for (const part of ['shirt', 'pants']) {
    const fresh = cutPiece(person().body, part), [x, y] = two.map((t) => t.c.meshes[part].geometry);
    assert.ok(fresh.attributes.position.count > 100);
    same(x, fresh); same(y, fresh);
    assert.ok(x !== y && x.attributes.position !== y.attributes.position, 'one player leaving must not take the other\'s clothes along');
  }
  const p = person(), tris = bodyTris(p.body, ['shirt', 'pants']);
  for (const t of two) assert.deepEqual(list(t.body.geometry.index), tris);
  two[0].c.apply({ shirt: '#ffffff' });
  assert.deepEqual(list(two[1].body.geometry.index), tris, 'undressing one leaves the other as they are');
});

test('the weights for the build slider are the same for every player, and each has their own copy', () => {
  const { Appearance } = game['app/view/appearance.js'], [a, b, alone] = [person(), person(), person()], look = new Appearance();
  for (const p of [a, b]) new Appearance().attachBody(p.body);
  const { m, dir } = look.fatOf(alone.body);
  assert.ok(m.some((x) => x > 0.5));
  for (const { body: { geometry: { attributes: A } } } of [a, b]) { assert.deepEqual(list(A.fatMask), Array.from(m)); assert.deepEqual(list(A.fatDir), Array.from(dir)); }
  const [x, y] = [a, b].map((p) => p.body.geometry.attributes);
  assert.ok(x.fatMask !== y.fatMask && x.fatMask.array !== y.fatMask.array && x.fatDir.array !== y.fatDir.array, 'one player leaving must not take the other\'s along');
});

test('all bodies from one file wear the same pictures; a picture that failed is asked for again', async () => {
  const { samePictures } = game['app/view/same-body.js']; let read = 0, broken = true;
  const parser = () => ({ loadTexture: async () => { read++; if (broken) throw new Error('no picture'); return new THREE.Texture(); } });
  const get = (url, i) => samePictures(url)(parser()).loadTexture(i);
  await assert.rejects(get('a.glb', 0)); broken = false;
  const [x, y, z, other] = [await get('a.glb', 0), await get('a.glb', 0), await get('a.glb', 1), await get('b.glb', 0)];
  assert.equal(x, y); assert.ok(x !== z && x !== other); assert.equal(read, 4);
  assert.ok(x.userData.shared, 'a player who leaves lets go only of what is their own');
});
