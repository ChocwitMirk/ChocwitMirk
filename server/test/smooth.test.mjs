// Leaving out what can't be on the picture (L24, app/view/cull.js): nothing you could see may go missing, and what's joined
// or split has to be the same shape as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules;
const { mergeParts, splitMesh, ViewCull } = game['app/view/cull.js'];
const { Footprints } = game['app/view/grass-clear.js'];
const seeded = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };

/** every triangle of a mesh's shape in the world, as sorted text */
function triangles(list) {
  const out = [], v = new THREE.Vector3();
  for (const { geo, rel } of list) {
    const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) out.push([0, 1, 2].map((k) => v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(rel).toArray().map((q) => (Math.round(q * 1000) / 1000 + 0).toFixed(3)).join()).join(' '));
  }
  return out.sort();
}
function field(seed, count = 400, size = 300) {
  const rnd = seeded(seed), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 4, 1), new THREE.MeshStandardMaterial(), count), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) im.setMatrixAt(i, m.compose(new THREE.Vector3((rnd() - 0.5) * size, rnd() * 6, (rnd() - 0.5) * size), q.setFromAxisAngle(up, rnd() * 6), new THREE.Vector3().setScalar(0.4 + rnd() * 2)));
  im.castShadow = true;
  return im;
}
function stage(...things) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 40, 120);
  const sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.position.set(20, 40, 10); scene.add(sun, sun.target);
  for (const t of things) scene.add(t);
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 400);
  return { scene, sun, camera, cull: new ViewCull(scene) };
}
const places = (im, n = im.count) => { const m = new THREE.Matrix4(), s = new Set(); for (let i = 0; i < n; i++) { im.getMatrixAt(i, m); s.add([...m.elements].map((q) => q.toFixed(3)).join()); } return s; };

test('every copy in view is drawn, every one that throws a shadow you can see too, and most of the rest is not', () => {
  const im = field(7), { scene, sun, camera, cull } = stage(im), rnd = seeded(3), F = new THREE.Frustum(), M = new THREE.Matrix4(), ball = new THREE.Sphere(), at = new THREE.Vector3(), m = new THREE.Matrix4();
  let drawn = 0, views = 0;
  im.geometry.computeBoundingSphere();
  for (let k = 0; k < 60; k++) {
    // small steps and big ones: the list may lag a little, never so much that something is missing
    if (k % 5 === 0) camera.position.set((rnd() - 0.5) * 200, 3, (rnd() - 0.5) * 200); else camera.position.x += 0.3;
    camera.rotation.set((rnd() - 0.5) * 0.6, k % 5 ? camera.rotation.y + 0.01 : rnd() * 6, 0, 'YXZ');
    sun.target.position.set(camera.position.x, 0, camera.position.z); sun.position.copy(sun.target.position).add(new THREE.Vector3(20, 40, 10));
    scene.updateMatrixWorld(); camera.updateMatrixWorld(); cull.frame(camera, sun, 100 + k * 16);
    const s = cull.sets.get(im); assert.ok(s, 'taken over');
    const here = places(s.v, s.all), near = places(s.v, s.near);
    F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m); ball.copy(im.geometry.boundingSphere).applyMatrix4(m);
      const id = [...m.elements].map((q) => q.toFixed(3)).join();
      if (F.intersectsSphere(ball) && !(ball.radius < 1 && ball.center.distanceTo(camera.position) > 135)) assert.ok(here.has(id), `view ${k}: copy ${i} is missing`);
      if (at.copy(ball.center).sub(sun.target.position).setY(0).length() < 20) assert.ok(near.has(id), `view ${k}: the shadow of copy ${i} is missing`);
    }
    drawn += s.all; views++;
  }
  assert.ok(drawn / views < im.count * 0.5, `${drawn / views} of ${im.count} a view`);
});

test('a copy that is moved, hidden or taken away shows at once', () => {
  const im = field(5, 50, 60), { scene, sun, camera, cull } = stage(im), m = new THREE.Matrix4();
  camera.position.set(0, 3, 0); let now = 0; const go = () => { scene.updateMatrixWorld(); cull.frame(camera, sun, now += 16); };
  go(); const v = cull.sets.get(im).v;
  im.setMatrixAt(3, m.makeTranslation(0, 3, -10)); im.instanceMatrix.needsUpdate = true; go();
  const has = () => { const s = cull.sets.get(im); return [...places(s.v, s.all)].some((q) => q.endsWith('0.000,3.000,-10.000,1.000')); };
  assert.ok(has(), 'the moved one');
  im.visible = false; go(); assert.equal(v.visible, false);
  im.visible = true; go(); assert.equal(v.visible, true);
  scene.remove(im); now += 5000; go();
  assert.equal(cull.sets.size, 0); assert.equal(im.layers.mask, 1, 'as it was'); assert.equal(cull.group.children.length, 0);
});

test('switched off, everything is as it was; a ray still finds what is left out of the picture', () => {
  const im = field(9, 60, 80), rat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshStandardMaterial()); rat.position.set(0, 0, 200);
  const lamp = rat.clone(); lamp.position.set(0, 1, -10);
  const { scene, sun, camera, cull } = stage(im, rat, lamp); camera.position.set(0, 2, 0);
  scene.updateMatrixWorld(); for (let k = 0; k < 9; k++) cull.frame(camera, sun, k * 1000);
  const eye = new THREE.Layers(); assert.equal(im.layers.test(eye), false); assert.equal(rat.layers.test(eye), false, 'a small thing far behind the fog'); assert.ok(lamp.layers.test(eye), 'a small thing right here stays');
  const ray = new THREE.Raycaster(new THREE.Vector3(0, 0, 190), new THREE.Vector3(0, 0, 1)); ray.layers.enableAll();
  assert.equal(ray.intersectObject(scene, true)[0]?.object, rat);
  cull.off(); assert.ok(im.layers.test(eye) && rat.layers.test(eye) && lamp.layers.test(eye)); assert.equal(cull.group.children.length, 0);
});

test('joined parts are the same shape, and the grass stays away from the same spots', () => {
  const wood = () => new THREE.MeshStandardMaterial({ color: 0x885522 }), stone = new THREE.MeshStandardMaterial({ color: 0x777777 }), glass = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 });
  const part = (geo, mat, x, y, z, r = 0) => ({ geo, mat, rel: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)), new THREE.Vector3(1, 1, 1)) });
  const box = new THREE.BoxGeometry(1, 2, 1), round = new THREE.CylinderGeometry(0.4, 0.4, 2, 7); box.clearGroups(); round.clearGroups();
  const parts = [part(box, wood(), -4, 1, 0), part(box, wood(), 4, 1, 0, 0.5), part(round, stone, 0, 1, 3), part(box.toNonIndexed(), wood(), 0, 1, -4), part(box, glass, 0, 5, 0), part(box, glass, 1, 5, 0)];
  const joined = mergeParts(parts);
  assert.equal(joined.length, 4, 'the wood in one, the stone, and glass left alone');
  assert.deepEqual(triangles(joined), triangles(parts));
  const spots = (list) => {
    const root = new THREE.Group(), F = new Footprints(), out = [];
    for (const p of list) { const im = new THREE.InstancedMesh(p.geo, p.mat, 2); for (let i = 0; i < 2; i++) im.setMatrixAt(i, new THREE.Matrix4().makeRotationY(i * 0.7).setPosition(i * 20, 0, 0).multiply(p.rel)); root.add(im); }
    F.rebuild(root, () => 0); F.rebuild(root, () => 0);      // the second time out of its memory
    for (let x = -8; x < 28; x += 0.25) for (let z = -8; z < 8; z += 0.25) out.push(F.has(x, z) ? 1 : 0);
    return out.join('');
  };
  const a = spots(parts); assert.ok(a.includes('1') && a.includes('0')); assert.equal(spots(joined), a);
});

test('the land in squares has all its triangles once', () => {
  const g = new THREE.PlaneGeometry(500, 500, 260, 260).rotateX(-Math.PI / 2), mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial()), one = new THREE.Matrix4();
  const L = splitMesh(mesh); assert.ok(L.length > 40);
  assert.deepEqual(triangles(L.map((m) => ({ geo: m.geometry, rel: one }))), triangles([{ geo: g, rel: one }]));
  for (const m of L) assert.equal(m.geometry.attributes.position, g.attributes.position, 'the corners are shared');
  const small = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), mesh.material); assert.deepEqual(splitMesh(small), [small]);
});

test('the grass laid a little at a time is the grass laid in one go, and the old stays until it is ready', () => {
  const { Grass } = game['app/view/grass.js'], land = { terrainHeight: (x, z) => Math.sin(x / 9) + z / 50, waterAt: () => null }, mix = () => ({ grass: 1 });
  const make = () => { const g = new Grass(new THREE.Scene()); g.setWorld(land, mix, (x) => x > 8 && x < 11); return g; };
  const look = (g) => [g.mesh.count, ...g.mesh.instanceMatrix.array.slice(0, g.mesh.count * 16), ...g.keep.array.slice(0, g.mesh.count)];
  const whole = (at) => { const g = make(); g.at = at; for (const _ of g.lay(at)) { /* on */ } return look(g); };
  const A = { x: 0, y: 0, z: 0 }, B = { x: 30, y: 0, z: 5 }, g = make();
  for (let k = 0; k < 500 && (k === 0 || g.laying); k++) g.update(0.016, A, k);
  assert.ok(g.mesh.count > 100); assert.deepEqual(look(g), whole(A));
  const old = look(g); g.at = B; g.laying = g.lay(B); for (let k = 0; k < 20; k++) g.laying.next();
  assert.deepEqual(look(g), old, 'half laid: still the old');
  for (let k = 0; k < 500 && g.laying; k++) g.update(0.016, B, k);
  assert.deepEqual(look(g), whole(B));
});

test('a map you left is let go: its layer stops listening, and the page forgets its training yards and chests', () => {
  const page = new URL('../../games/looting-legends-playtest/', import.meta.url), ears = new Set(), window = {};
  const CM = { on: (name, fn) => { ears.add(fn); return () => ears.delete(fn); }, emit() {} };
  new Function('window', readFileSync(new URL('assets/map/tibia-map.js', page), 'utf8'))(window);
  const Layer = window.__llTibiaLayer(CM, THREE), layer = new Layer({ viewport: { scene: new THREE.Scene() } });
  assert.equal(ears.size, 1); layer.off(); assert.equal(ears.size, 0);
  const html = readFileSync(new URL('index.html', page), 'utf8'), from = html.indexOf('async function switchArea('), leave = html.slice(from, html.indexOf('world = AREAS[key].build();', from));
  for (const s of ['world.tibia.layer.off()', 'training.yards = []', 'questChests = []']) assert.ok(leave.includes(s), `${s} before the new map is built`);
});
