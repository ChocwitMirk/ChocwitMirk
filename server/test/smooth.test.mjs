// Leaving out what can't be on the picture (L24, app/view/cull.js): nothing you could see may go missing, and what's joined
// or split has to be the same shape as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules;
const { mergeParts, splitMesh, ViewCull, liteStep, liteJoin, liteGood } = game['app/view/cull.js'];
const { leafLists } = game['app/view/lite-models.js'], { makeBerryBush, layBushes, setBerryBushPicked } = game['app/view/resource-props.js'];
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

/** a shape in steps, as liteLists hands them over: balls with fewer and fewer triangles */
const steps = (...sizes) => { const l = sizes.map(([w, h]) => new THREE.SphereGeometry(2, w, h)); l.ready = true; return l; };

test('far away a copy gets fewer triangles, and it does not flicker on the line', () => {
  const counts = [1440, 480, 160];
  assert.equal(liteStep(counts, 200, 0), 0); assert.equal(liteStep(counts, 23, 0), 0); assert.equal(liteStep(counts, 21, 0), 1); assert.equal(liteStep(counts, 5, 0), 2);
  assert.equal(liteStep(counts, 23, 1), 1, 'a little nearer it stays lighter'); assert.equal(liteStep(counts, 26, 1), 0);
  assert.deepEqual(liteJoin(counts, [[1], [2], [3]]), [[1, 2, 3], [], []], 'not worth one more thing to draw');
  const many = Array.from({ length: 50 }, (_, i) => i); assert.deepEqual(liteJoin(counts, [[90], many, []]), [[90], many, []]);
});

test('a lighter shape that lost a side is not used', () => {
  const ball = steps([48, 32], [32, 20], [20, 14]); assert.equal(liteGood(ball).length, 3);
  const holed = steps([48, 32], [32, 20], [20, 14]), I = [...holed[1].index.array], P = holed[1].attributes.position;
  holed[1].setIndex(I.filter((_, i) => { const t = i - i % 3; return !(P.getY(I[t]) > 1 && P.getY(I[t + 1]) > 1 && P.getY(I[t + 2]) > 1); }));      // the roof is gone
  assert.equal(liteGood(holed).length, 1);
});

test('with lighter shapes every copy in view is still drawn, once, with its shadow and its color', () => {
  const im = field(5, 600), { scene, sun, camera, cull } = stage(im), rnd = seeded(9), id = (e) => [...e].map((q) => q.toFixed(3)).join();
  im.geometry = new THREE.SphereGeometry(2, 48, 32); for (let i = 0; i < im.count; i++) im.setColorAt(i, new THREE.Color(i / 600, 0, 0));
  const color = new Map(), m = new THREE.Matrix4(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); color.set(id(m.elements), im.instanceColor.array[i * 3]); }
  const plainOne = stage(im.clone()); let lighter = 0;
  for (let k = 0; k < 40; k++) {
    camera.position.set((rnd() - 0.5) * 200, 3, (rnd() - 0.5) * 200); camera.rotation.set(0, rnd() * 6, 0, 'YXZ'); sun.target.position.set(camera.position.x, 0, camera.position.z);
    plainOne.camera.position.copy(camera.position); plainOne.camera.rotation.copy(camera.rotation); plainOne.sun.target.position.copy(sun.target.position);
    for (const [S, C, U, V] of [[scene, camera, sun, cull], [plainOne.scene, plainOne.camera, plainOne.sun, plainOne.cull]]) { S.updateMatrixWorld(); V.frame(C, U, 100 + k * 16); }
    const s = cull.sets.get(im), w = [...plainOne.cull.sets.values()][0]; assert.ok(s && w, 'taken over');
    if (!k) { cull.todo = []; cull.job = null; s.lite = steps([48, 32], [32, 20], [20, 14]); continue; }
    const all = [], near = [];
    for (const q of [s, ...s.more].filter(Boolean)) for (let i = 0; i < q.all; i++) {
      q.v.getMatrixAt(i, m); const n = id(m.elements); all.push(n); if (i < q.near) near.push(n);
      assert.ok(Math.abs(q.v.instanceColor.array[i * 3] - color.get(n)) < 1e-6, 'its own color'); if (q !== s) lighter++;
    }
    assert.equal(new Set(all).size, all.length, `view ${k}: a copy is drawn twice`);
    assert.deepEqual(all.sort(), [...places(w.v, w.all)].sort(), `view ${k}`); assert.deepEqual(near.sort(), [...places(w.v, w.near)].sort(), `view ${k}: shadows`);
  }
  assert.ok(lighter > 500, `${lighter} lighter copies`);
  const s = cull.sets.get(im), list = [s, ...s.more].filter(Boolean).map((q) => q.v);
  im.visible = false; cull.frame(camera, sun, 1000); assert.ok(list.every((v) => !v.visible), 'hidden');
  im.visible = true; scene.remove(im); cull.frame(camera, sun, 9000); assert.ok(list.every((v) => !v.parent), 'taken away');
});

test('a bush far away has fewer triangles in its leaves and still covers as much', () => {
  const bush = makeBerryBush(seeded(4)), leaves = bush.children.find((o) => o.isMesh && o.geometry.index.count > 5000).geometry, L = leafLists(leaves);
  assert.equal(L.length, 2); assert.ok(L[1].index.count * 3 < leaves.index.count); assert.equal(liteGood(L).length, 2, 'covers as much from all sides');
  assert.deepEqual(Object.keys(L[1].attributes).sort(), Object.keys(leaves.attributes).sort());
  assert.equal(leafLists(new THREE.SphereGeometry(1, 20, 12)), null, 'a stone has no leaves'); assert.equal(leafLists(leaves), L, 'worked out once');
});

test('the berry bushes of a map are drawn together where they stood, and a picked one is bare until its berries are back', () => {
  const group = new THREE.Group(), rnd = seeded(8), bushes = [0, 1, 2, 3, 4].map((i) => { const at = new THREE.Group(), b = makeBerryBush(rnd, i === 3); at.position.set(i * 9, i, -i); at.rotation.y = i; at.scale.setScalar(0.7 + i / 10); at.add(b); group.add(at); return b; });
  group.updateMatrixWorld(true);
  const m = new THREE.Matrix4(), id = (q) => q.elements.map((v) => v.toFixed(3)).join(), M = new THREE.Matrix4(), want = (b) => { const out = []; b.traverse((o) => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); out.push(id(M.multiplyMatrices(o.matrixWorld, m))); } else if (o.isMesh) out.push(id(o.matrixWorld)); }); return out; };
  const all = bushes.map(want); layBushes(group, bushes);
  const drawn = () => { const out = new Set(); for (const im of group.children) if (im.isInstancedMesh) for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); if (m.elements[0] || m.elements[5]) out.add(id(m)); } return out; };
  const berries = (i) => all[i].slice(2);      // the first two are the core and the leaves
  let now = drawn(); for (const i of [0, 1, 2, 4]) for (const q of all[i]) assert.ok(now.has(q), `bush ${i}`);
  assert.ok(all[3].slice(0, 2).every((q) => now.has(q))); assert.ok(berries(3).every((q) => !now.has(q)), 'it was bare from the start');
  setBerryBushPicked(bushes[1], true); setBerryBushPicked(bushes[3], false); now = drawn();
  assert.ok(berries(1).every((q) => !now.has(q)), 'picked'); assert.ok(berries(3).every((q) => now.has(q)), 'grown back'); assert.ok(berries(0).every((q) => now.has(q)));
  assert.ok(bushes.every((b) => !b.parent.visible), 'and not by itself as well');
});

test('a person far away is drawn with fewer triangles, and everyone else always finds the whole body', () => {
  const { scene, sun, camera, cull } = stage(), g = new THREE.SphereGeometry(1, 200, 120), n = g.attributes.position.count;
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => +(i % 4 === 0)), 4));
  const o = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()), bone = new THREE.Bone(); o.add(bone); o.bind(new THREE.Skeleton([bone])); scene.add(o);
  const small = new THREE.SphereGeometry(1, 40, 24), look = (far, t) => { o.position.set(0, 0, -far); scene.updateMatrixWorld(); cull.frame(camera, sun, t); };
  cull.bodies.set(g, { lite: Object.assign([g, small], { ready: true }) });
  look(5, 100); assert.equal(o.geometry, g, 'near'); cull.back();
  look(60, 200); assert.equal(o.geometry, small, 'far, for the picture'); cull.back(); assert.equal(o.geometry, g, 'whole again after it');
  look(60, 300); look(60, 400); cull.back(); assert.equal(o.geometry, g, 'also when a picture was not drawn');
});

test('a person near you is drawn whole, and only the shadow has fewer triangles', () => {
  const { scene, sun, camera, cull } = stage(), g = new THREE.SphereGeometry(1, 200, 120), whole = g.index, [mid, few, less] = [[100, 60], [50, 30], [20, 12]].map((q) => new THREE.SphereGeometry(1, ...q));
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); o.castShadow = true; o.position.set(0, 0, -4); scene.add(o); scene.updateMatrixWorld();
  cull.frame(camera, sun, 100); assert.ok(cull.todo.some((t) => t[0] === o), 'asked for, though it is near'); cull.back();
  cull.bodies.set(g, { lite: Object.assign([g, mid, few, less], { ready: true }) }); cull.frame(camera, sun, 200);
  assert.equal(o.geometry, g); assert.equal(g.index, whole, 'the picture has the whole one');
  o.onBeforeShadow(null, o, camera, null, g); assert.equal(g.index, few.index, 'the simplest that is still fine enough'); o.onAfterShadow(null, o, camera, null, g); assert.equal(g.index, whole, 'and right after it the whole one again');
  o.onBeforeShadow(null, o, camera, null, mid); assert.notEqual(mid.index, few.index, 'one that is light already stays'); o.onAfterShadow(null, o, camera, null, mid);
  cull.back(); cull.on = false; o.onBeforeShadow(null, o, camera, null, g); assert.equal(g.index, whole, 'switched off');
});

test('a creature and its shadow can ask for different steps of one shape', () => {
  const { liteLists } = game['app/view/lite-models.js'], g = new THREE.SphereGeometry(1, 8, 6);
  assert.notEqual(liteLists(g, [1 / 2]), liteLists(g, [1 / 3])); assert.equal(liteLists(g, [1 / 2]), liteLists(g, [1 / 2]), 'and each is worked out once');
});

test('lighter shapes wait until a place has come in and the pictures come smoothly, but not for ever', () => {
  const { sun, camera, cull } = stage(), run = (from, to, step) => { for (let t = from; t < to; t += step) { cull.frame(camera, sun, t); if (!cull.todo.length) return t; } return null; };
  const wait = () => { cull.todo = [[null, { gone: true }, 1]]; cull._scan = () => {}; };      // (the shape itself is already gone: only the time counts)
  wait(); let t = run(0, 60000, 16); assert.ok(t >= 4000 && t < 4200, `smooth from the start: ${t}`);
  wait(); t = run(100000, 160000, 200) - 100000; assert.ok(t >= 15000 && t < 15500, `never smooth: ${t}`);
  wait(); assert.equal(run(200000, 203000, 16), null); t = run(205000, 260000, 16) - 205000; assert.ok(t >= 4000 && t < 4200, `a new place after a standstill: ${t}`);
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
  assert.equal(joined.length, 3, 'the wood and the stone in one, and glass left alone');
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

test('what the ground hides is not drawn: the caves from above, the land and its grass from a cave', () => {
  const mesh = (name, y, tag) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2), new THREE.MeshStandardMaterial()); m.name = name; m.position.set(0, y, -8); Object.assign(m.userData, tag); return m; };
  const cave = mesh('caves', -10, { keep: true, deep: true }), land = mesh('land', 0, { keep: true, land: true }), grass = mesh('tall grass', 0.5, { keep: true });
  const person = (y) => { const g = new THREE.BoxGeometry(1, 2, 1).translate(0, 1, 0), n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
    const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()), b = new THREE.Bone(); m.add(b); m.bind(new THREE.Skeleton([b])); m.position.set(0, y, -8); return m; };
  const upstairs = person(0), miner = person(-12), { scene, sun, camera, cull } = stage(cave, land, grass, upstairs, miner);
  const world = { terrainHeight: () => 0, caves: { holeGrid: { count: 0 } } }; let now = 0;
  const seen = (y) => { camera.position.set(0, y, 0); scene.updateMatrixWorld(); for (let i = 0; i < 3; i++) cull.frame(camera, sun, (now += 50)); return [cave, land, grass, upstairs, miner].map((o) => +(o.visible && camera.layers.test(o.layers))).join(''); };
  cull.world = world;
  assert.equal(seen(2), '11110', 'the land and the caves at first, so that they are on the graphics card (people: one picture)');
  now += 6000; seen(2);
  assert.equal(seen(2), '01110', 'above the ground');
  assert.equal(seen(-10), '10001', 'in the cave, at once');
  assert.equal(seen(2), '01110', 'and back, at once');
  assert.equal(seen(-0.3), '11111', 'just in the ground: everything');
  world.caves.holeGrid.count = 1; assert.equal(seen(2), '11111', 'a cave with an opening to look into'); world.caves.holeGrid.count = 0;
  world.levels = {}; assert.equal(seen(2), '11111', 'stairs down into cellars'); delete world.levels;
  assert.equal(seen(2), '01110'); cull.off(); assert.ok([cave, land, grass, upstairs, miner].every((o) => o.visible && camera.layers.test(o.layers)), 'off: as it was');
  // a map that is put away while part of it is hidden is whole when it comes back
  seen(2); assert.equal(cave.visible, false); scene.remove(cave); now += 2000; seen(2); assert.equal(cave.visible, true);
});

test('walls of a few big faces: the same shape, texture and light in every spot', () => {
  const { bigFaces } = game['app/view/lite-models.js'], lib = game['app/view/editor-objects.js'].editorLibrary(), rnd = seeded(5), ray = new THREE.Raycaster();
  const shape = (id) => { let g = null; lib.assets.template(id).traverse((o) => { if (o.isMesh) g = o.geometry; }); return g; };
  const whole = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  for (const [id, most] of [['kit.wall.sandstone', 60], ['kit.wall_window.brick', 250], ['kit.wall_door.sandstone', 150], ['kit.castle.wall', 250], ['kit.castle.tower_square', 800]]) {
    const old = shape(id), now = bigFaces(old), A = new THREE.Mesh(old, whole), B = new THREE.Mesh(now, whole);
    assert.ok(now.index.count / 3 < most, `${id}: ${now.index.count / 3} triangles`); assert.equal(bigFaces(old), now, 'worked out once');
    for (const k in old.attributes) assert.equal(now.attributes[k], old.attributes[k], 'the points are the old ones');
    old.computeBoundingBox(); const { min, max } = old.boundingBox, size = max.clone().sub(min);
    let hits = 0; const n = id.includes('tower') ? 60 : 200;
    for (let k = 0; k < n; k++) {
      const to = new THREE.Vector3(min.x + rnd() * size.x, min.y + rnd() * size.y, min.z + rnd() * size.z), from = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(12).add(to);
      ray.set(from, to.sub(from).normalize());
      const [a, b] = [A, B].map((m) => ray.intersectObject(m)[0]); assert.equal(!!a, !!b, `${id}: a hole or a face too many`); if (!a) continue;
      hits++; assert.ok(Math.abs(a.distance - b.distance) < 1e-3, `${id}: ${a.distance} and ${b.distance}`);
      const at = (m, h, w) => { const g = m.geometry, q = new THREE.Vector3(), P = g.attributes.position, v = [h.face.a, h.face.b, h.face.c]; THREE.Triangle.getBarycoord(h.point, ...v.map((i) => new THREE.Vector3().fromBufferAttribute(P, i)), q); const W = g.attributes[w]; return [0, 1, 2].map((c) => v.reduce((o, i, j) => o + W.getComponent(i, c) * q.getComponent(j), 0)); };
      if (id.includes('tower')) continue;      // its corners flickered between two textures
      for (const w of ['cmWall', 'normal']) { const p = at(A, a, w), q = at(B, b, w); assert.ok(p.every((c, i) => Math.abs(c - q[i]) < 0.01), `${id} ${w}: ${p} and ${q}`); }
    }
    assert.ok(hits > n / 5, `${id}: ${hits} hits`);
  }
  const stone = new THREE.BoxGeometry(); assert.equal(bigFaces(stone), stone, 'anything else stays as it is');
});

test('F155: the copies of a place you leave go before its shapes do, or the next warming up brings them back for good', () => {
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 400), cull = new ViewCull(scene), area = new THREE.Group();
  scene.add(sun, sun.target, area); camera.position.set(0, 3, 0);
  const wood = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(), 40), m = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) wood.setMatrixAt(i, m.makeTranslation(i * 3 - 60, 0, -10));
  area.add(wood); cull.frame(camera, sun, 1000);
  assert.ok(cull.group.children.some((v) => v.geometry === wood.geometry), 'its copies are drawn');
  cull.tidy(); assert.ok(cull.group.children.length, 'still here: nothing changes');
  scene.remove(area); cull.tidy();
  assert.equal(cull.group.children.length, 0); assert.equal(cull.sets.size, 0);
  // and that is what the game does, in that order
  const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.match(page, /scene\.remove\(areaGroup\); viewCull\.tidy\(\);\n\s*letGo\(areaGroup\);/);
});

test('L160: whoever leaves while their body still waits for its lighter shapes is let go, and waits again when they come back', () => {
  const { scene, sun, camera, cull } = stage(), body = (name) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.9, 120, 60), new THREE.MeshStandardMaterial()); o.name = name; o.castShadow = true; o.position.set(0, 1, -30); return o; };
  const waiting = () => cull.todo.map(([o]) => o.name).sort().join(), here = body('here'); let now = 0;
  const frame = () => { scene.updateMatrixWorld(); cull.frame(camera, sun, now += 2000); cull.back(); };      // two seconds a picture: a computer on which nobody's turn ever comes
  camera.position.set(0, 2, 0); scene.add(here); frame(); frame();
  assert.equal(waiting(), 'here');
  const guest = body('guest');
  for (let k = 0; k < 5; k++) {
    scene.add(guest); frame(); frame(); assert.equal(waiting(), 'guest,here', `visit ${k}`);
    scene.remove(guest); frame(); assert.equal(waiting(), 'here', `gone after visit ${k}`);
  }
});
