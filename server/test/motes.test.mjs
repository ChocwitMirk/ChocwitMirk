// L93: sparks, puffs, scorch marks and blood are drawn together, each where and how it was drawn by itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules, listModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { motesOf } = modules['app/view/motes.js'];
// blood paints its splat on a canvas, so it gets one that does nothing
const paper = new Proxy({}, { get: () => () => {}, set: () => true });
const { Blood } = new Function('__M', 'THREE', 'document', listModules().find((m) => m.name === 'app/view/blood.js').code)(modules, THREE, { createElement: () => ({ getContext: () => paper }) });
const camera = (z = 0) => { const c = new THREE.PerspectiveCamera(60, 1, 0.1, 100); c.position.set(0, 0, z); c.updateMatrixWorld(); return c; };
/** what the scene's meshes would draw: for each copy its place in the world, its color, opacity and how it mixes */
function drawn(scene, cam) {
  scene.onBeforeRender(null, scene, cam);
  const out = [], M = new THREE.Matrix4(), p = new THREE.Vector3(), near = (v) => Math.round(v * 1e3) / 1e3 || 0;
  for (const m of scene.children) {
    if (!m.isInstancedMesh || !m.visible) continue;
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, M); M.premultiply(m.matrixWorld); p.setFromMatrixPosition(M);
      out.push({ at: p.toArray().map(near), size: near(new THREE.Vector3().setFromMatrixScale(M).x), color: [...m.geometry.attributes.aColor.array.slice(i * 4, i * 4 + 4)].map(near), adds: m.geometry.attributes.aHow.array[i * 4], mesh: m });
    }
  }
  return out;
}

test('a mote is drawn at its place, in its color, until it is removed', () => {
  const scene = new THREE.Scene(), set = motesOf(scene).set(new THREE.SphereGeometry(1, 4, 3)), all = [];
  assert.equal(motesOf(scene), motesOf(scene));
  for (let i = 0; i < 200; i++) {
    const m = set.add({ adds: i % 2 }); m.position.set(i / 100, i / 50, -1 - i / 10); m.scale.setScalar(0.1 + i / 1000); m.material.color.setRGB(i / 200, 0.5, 0); m.material.opacity = 0.25;
    if (i % 3 === 0) m.rotation.set(i, 1, 0);
    all.push(m);
  }
  const want = (list) => list.map((m) => JSON.stringify([m.position.toArray(), m.scale.x, m.material.color.r, m.adds].flat().map((v) => +v.toFixed(3) || 0))).sort();
  const got = () => drawn(scene, camera()).map((d) => JSON.stringify([d.at, d.size, d.color[0], d.adds].flat())).sort();
  assert.deepEqual(got(), want(all));
  for (let i = 0; i < 200; i += 3) all[i].removeFromParent();
  all[0].removeFromParent();      // twice does no harm
  const left = all.filter((_, i) => i % 3);
  assert.deepEqual(got(), want(left));
  left[0].visible = false; left[1].material.opacity = 0;
  assert.deepEqual(got(), want(left.slice(2)));
  for (const m of left) m.removeFromParent();
  assert.equal(drawn(scene, camera()).length, 0);
  assert.ok(scene.children.length <= 5, 'one mesh for each distance, however many motes');
});

test('the farthest is drawn first, marks on the ground before all else, and nothing behind you', () => {
  const scene = new THREE.Scene(), motes = motesOf(scene), balls = motes.set(new THREE.SphereGeometry(1, 4, 3)), other = motes.set(new THREE.BoxGeometry(1, 1, 1)), marks = motes.set(new THREE.CircleGeometry(1, 5), { pictures: [new THREE.Texture()], mark: true });
  for (const [set, list] of [[balls, [3, 9, 1, 30, 5]], [other, [3.1, 8]], [marks, [1, 14]]]) for (const d of list) { const m = set.add(); m.position.z = -d; m.scale.setScalar(0.2); }
  balls.add().position.z = 6;
  const cam = camera(), all = drawn(scene, cam);
  assert.equal(all.length, 9);
  const far = (m) => { assert.deepEqual(m.boundingSphere.center.toArray(), [0, 0, 0]); return -m.boundingSphere.center.clone().applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse).z; };      // as three.js sorts
  const order = all.sort((a, b) => far(b.mesh) - far(a.mesh) || 0).map((d) => -d.at[2]);
  assert.deepEqual(order.slice(0, 2), [14, 1]);
  assert.deepEqual(order.slice(2), [30, 9, 8, 5, 3, 3.1, 1]);
});

test('two pictures from different places both show everything', () => {
  const scene = new THREE.Scene(), set = motesOf(scene).set(new THREE.SphereGeometry(1, 4, 3)), m = set.add(); m.position.z = -5;
  assert.equal(drawn(scene, camera(0)).length, 1);
  assert.equal(drawn(scene, camera(-10)).length, 0);
  assert.equal(drawn(scene, camera(0)).length, 1);
});

test('blood: every splat keeps its place and color when others fade, and all of it is a few drawings', () => {
  const scene = new THREE.Scene(), blood = new Blood(scene);
  blood.world = { surfaceAt: () => ({ h: 0 }) };
  for (const [race, n] of [['blood', 60], ['venom', 60], ['undead', 60]]) { blood.spray({ x: 0, y: 1, z: 0 }, n, 0.5, null, race); for (let i = 0; i < 60; i++) blood.update(1 / 30); }
  assert.equal(blood.splats.length, 180);
  const check = () => {
    const L = blood.lying, M = new THREE.Matrix4(), c = new THREE.Color();
    assert.equal(L.count, blood.splats.length); assert.equal(L.visible, L.count > 0);
    assert.deepEqual(blood.splats.map((s) => s.at).sort((a, b) => a - b), blood.splats.map((_, i) => i));
    for (const s of blood.splats) { L.getMatrixAt(s.at, M); assert.deepEqual(M.elements.map(Math.fround), s.m.map(Math.fround)); L.getColorAt(s.at, c); assert.equal(c.getHex(), s.color); assert.equal(L.geometry.attributes.aFade.array[s.at], Math.fround(s.opacity)); }
  };
  check();
  blood.splats.forEach((s, i) => { if (i % 4 === 0) s.age = 48; else if (i % 4 === 1) s.age = 60; });
  blood.update(1 / 60); check();
  assert.equal(blood.splats.length, 135);
  blood.spray({ x: 0, y: 1, z: 0 }, 220, 0.5); for (let i = 0; i < 60; i++) blood.update(1 / 30);
  blood.spray({ x: 0, y: 1, z: 0 }, 220, 0.5); for (let i = 0; i < 60; i++) blood.update(1 / 30);
  assert.equal(blood.splats.length, 400); check();
  assert.ok(scene.children.length <= 4, 'three colors of drops and the splats');
  blood.clear(); check();
  assert.ok(scene.children.every((m) => !m.visible));
});
