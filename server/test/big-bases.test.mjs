// What players build, drawn together (L46, Together in app/view/cull.js): the same triangles with the same looks as before,
// also after a door opened, a wall burnt and half of it fell. And aiming at a big base finds the same piece as looking at every one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules;
const { Together, ViewCull } = game['app/view/cull.js'];
const { Footprints } = game['app/view/grass-clear.js'];
const { Build } = game['app/game/build.js'];
const seeded = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };

const WOOD = new THREE.MeshStandardMaterial({ color: 0x7a4e2a }), STONE = new THREE.MeshStandardMaterial({ color: 0x9a958c }), CHAR = new THREE.MeshStandardMaterial({ color: 0x3b2f27 });
/** things of three kinds: a wall, a door with a leaf that swings, and a table whose materials are its own */
function thing(kind, x, z, a = 0) {
  const g = new THREE.Group(), box = (w, h, d, m, px, py, pz, to = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  if (kind === 'wall') box(3, 3, 0.25, STONE, 0, 1.5, 0);
  if (kind === 'door') { const p = new THREE.Group(); p.position.x = -0.5; g.add(p); box(1, 2.2, 0.1, WOOD, 0.5, 1.1, 0, p); const k = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0xc9a23a })); k.position.set(0.9, 1, 0.1); p.add(k); g.userData.pivot = p; }
  if (kind === 'table') { box(1.4, 0.07, 0.9, new THREE.MeshStandardMaterial({ color: 0xb5865a }), 0, 0.77, 0); for (const s of [-0.6, 0.6]) box(0.08, 0.74, 0.08, WOOD, s, 0.37, 0).castShadow = false; }
  g.position.set(x, 0.3013, z);      // no halves of a centimetre: they round either way
  g.rotation.y = a;
  return g;
}
/** every triangle that is drawn, with its colour and whether it throws a shadow */
function drawn(root) {
  const out = [], v = new THREE.Vector3(), m = new THREE.Matrix4(), I4 = new THREE.Matrix4();
  root.updateMatrixWorld(true);
  const walk = (o) => {
    if (!o.visible) return;
    if (o.isMesh) for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      if (o.isInstancedMesh) o.getMatrixAt(i, I4); else I4.identity();
      m.multiplyMatrices(o.matrixWorld, I4); const P = o.geometry.attributes.position, X = o.geometry.index;
      for (let t = 0; t < X.count; t += 3) out.push([0, 1, 2].map((k) => v.fromBufferAttribute(P, X.getX(t + k)).applyMatrix4(m).toArray().map((q) => (Math.round(q * 100) / 100 + 0).toFixed(2)).join()).join(' ') + o.material.color.getHexString() + o.castShadow + o.receiveShadow);
    }
    for (const c of o.children) walk(c);
  };
  walk(root); return out.sort();
}
function town(n = 60, seed = 5) {
  const rnd = seeded(seed), alone = new THREE.Group(), both = new THREE.Group(), T = new Together(both), pairs = [];
  for (let i = 0; i < n; i++) {
    const a = [['wall', 'door', 'table'][i % 3], (rnd() - 0.5) * 60, (rnd() - 0.5) * 60, Math.floor(rnd() * 4) * Math.PI / 2], p = [thing(...a), thing(...a)];
    alone.add(p[0]); both.add(p[1]); assert.ok(T.add(p[1])); pairs.push(p);
  }
  return { alone, both, T, pairs, rnd };
}

test('things that look the same are drawn in a few pieces, and every triangle is where it was', () => {
  const { alone, both, T } = town();
  assert.deepEqual(drawn(both), drawn(alone));
  assert.equal(T.kinds.size, 3); assert.ok(T.root.children.length <= 6, `${T.root.children.length} pieces`);
});

test('a door that opens, a wall that burns and things taken away show at once', () => {
  const { alone, both, T, pairs, rnd } = town();
  for (let k = 0; k < 80 && pairs.length; k++) {
    const i = Math.floor(rnd() * pairs.length), p = pairs[i], q = rnd();
    if (q < 0.5) { p[0].removeFromParent(); T.remove(p[1]); p[1].removeFromParent(); pairs.splice(i, 1); }
    else { for (const g of p) if (g.userData.pivot) g.userData.pivot.rotation.y = g.userData.pivot.rotation.y ? 0 : -Math.PI / 2; else g.children[0].material = CHAR; T.add(p[1]); }
    if (k % 8 === 0) assert.deepEqual(drawn(both), drawn(alone), 'after change ' + k);
  }
  for (const p of pairs.splice(0)) { p[0].removeFromParent(); T.remove(p[1]); p[1].removeFromParent(); }
  assert.equal(T.kinds.size, 0); assert.equal(T.root.children.length, 0, 'nothing stays behind');
});

test('glass, models and what says so are drawn by themselves', () => {
  const both = new THREE.Group(), T = new Together(both), glass = thing('wall', 0, 0), stand = thing('wall', 4, 0), later = thing('table', 8, 0);
  glass.children[0].material = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 }); stand.userData.alone = true; later.add(new THREE.SkinnedMesh(new THREE.BoxGeometry(), WOOD));
  for (const g of [glass, stand, later]) { both.add(g); assert.equal(T.add(g), false); assert.equal(g.visible, true); }
  assert.equal(T.root.children.length, 0);
});

test('the grass keeps away from the same spots, and what is in view is drawn with its shadow', () => {
  const { alone, both } = town(90), feet = (root) => { const f = new Footprints(); f.rebuild(root, () => 0); return f; };
  const a = feet(alone), b = feet(both);
  for (let x = -32; x < 32; x += 0.7) for (let z = -32; z < 32; z += 0.7) assert.equal(b.has(x, z), a.has(x, z), `${x}, ${z}`);
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.position.set(20, 40, 10); scene.add(sun, sun.target, both); scene.fog = new THREE.Fog(0xffffff, 40, 120);
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 400), cull = new ViewCull(scene); cam.position.set(0, 3, 0);
  cull.frame(cam, sun, 10);
  assert.ok(cull.sets.size >= 3, 'big groups of copies are cut down to those in view');
  assert.ok(cull.small.every((o) => o.userData.copies), 'the things themselves are not looked at');
});

test('one more of a kind that was hidden far away is still seen', () => {
  const both = new THREE.Group(), T = new Together(both), scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.position.set(20, 40, 10); scene.add(sun, sun.target, both); scene.fog = new THREE.Fog(0xffffff, 10, 30);
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 400), cull = new ViewCull(scene), put = (x, z) => { const g = thing('table', x, z); both.add(g); T.add(g); };
  put(0, -90);
  for (let t = 1; t < 4; t++) cull.frame(cam, sun, t * 2000);
  assert.ok(cull.hid.size > 0, 'too far away in the fog');
  put(0, -8);
  for (let t = 4; t < 7; t++) cull.frame(cam, sun, t * 2000);
  cull.off();
  for (const im of T.root.children) assert.equal(im.layers.mask, 1, 'as it was');
});

test('aiming at a big base finds the piece and the point it always did', () => {
  const b = Object.create(Build.prototype), rnd = seeded(9), kinds = ['foundation', 'wall', 'doorframe', 'door', 'window', 'ceiling', 'pillar', 'stairs', 'roof', 'fence', 'gate', 'tri', 'triceil', 'bed', 'sleepbag'];
  b.pieces = Array.from({ length: 700 }, (_, i) => ({ kind: kinds[i % kinds.length], tier: 'wood', x: Math.round((rnd() - 0.5) * 20) * 1.5, y: Math.floor(rnd() * 3) * 3.25, z: Math.round((rnd() - 0.5) * 20) * 1.5, a: Math.floor(rnd() * 12) * Math.PI / 6, open: rnd() < 0.3 }));
  b.world = { surfaceAt: () => ({ h: 0 }) }; b.camera = new THREE.PerspectiveCamera();
  let hits = 0;
  for (let k = 0; k < 60; k++) {
    b.camera.position.set((rnd() - 0.5) * 30, 1 + rnd() * 8, (rnd() - 0.5) * 30); b.camera.rotation.set((rnd() - 0.6) * 1.2, rnd() * 6.3, 0, 'YXZ'); b.camera.updateMatrixWorld();
    delete b.along; const q = b.aimed(), at = b.aimPoint(b.camera.position);
    b.along = (o, d, far, list = b.pieces) => list.map((p) => [p, b.aabbs(p)]);      // every piece
    assert.equal(q, b.aimed()); assert.deepEqual(at.toArray(), b.aimPoint(b.camera.position).toArray());
    if (q) hits++;
  }
  assert.ok(hits > 15 && hits < 60, `${hits} hits`);
});
