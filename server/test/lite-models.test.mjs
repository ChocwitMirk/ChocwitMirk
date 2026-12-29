// L98: the Rat and the pirates with fewer triangles. A lighter copy is a shorter list of triangles between the model's own points: it may not
// tear a hole, turn a triangle over or lose its shape, and it doesn't flicker between two of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { fewerTriangles, liteLevel } = modules['app/view/lite-models.js'];
const lists = (geo, shares, more = {}) => {
  const A = geo.attributes, index = Uint32Array.from(geo.index.array);
  return { index, out: fewerTriangles({ pos: A.position.array, nor: A.normal.array, uv: A.uv ? A.uv.array : null, si: null, sw: null, index, wants: shares.map((s) => s * index.length / 3), ...more }) };
};
/** the corner a point stands on: points at one place are one */
const cornerOf = (P) => (v) => [0, 1, 2].map((k) => Math.round(P.getComponent(v, k) * 1e5)).join();
/** how many triangles use each edge */
function edges(list, corner) {
  const m = new Map();
  for (let t = 0; t < list.length; t += 3) for (let k = 0; k < 3; k++) { const e = [corner(list[t + k]), corner(list[t + (k + 1) % 3])].sort().join('|'); m.set(e, (m.get(e) || 0) + 1); }
  return m;
}

test('a ring stays whole: no holes, its own points, nothing turned over', () => {
  const geo = new THREE.TorusGeometry(1, 0.4, 32, 64), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) for (let k = 0; k < 3; k++) P.setComponent(i, k, Math.fround(Math.round(P.getComponent(i, k) * 1e5) / 1e5) || 0);      // both sides of the seam at the very same place, as in a model file
  const { index, out } = lists(geo, [0.3, 0.1]), corner = cornerOf(P), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  assert.ok([...edges(index, corner).values()].every((n) => n === 2), 'the whole one is closed');
  out.forEach((list, i) => {
    const share = list.length / index.length; assert.ok(share <= [0.3, 0.1][i] * 1.02 && share > [0.3, 0.1][i] * 0.8, `${share}`);
    assert.ok([...edges(list, corner).values()].every((n) => n === 2), 'no hole');
    for (let t = 0; t < list.length; t += 3) {
      a.fromBufferAttribute(P, list[t]); b.fromBufferAttribute(P, list[t + 1]); c.fromBufferAttribute(P, list[t + 2]);
      const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), mid = a.clone().add(b).add(c).divideScalar(3), r = Math.hypot(mid.x, mid.y), out = new THREE.Vector3(mid.x - mid.x / r, mid.y - mid.y / r, mid.z);
      assert.ok(n.dot(out.clone().normalize()) > 0.5, 'faces outward');
      assert.ok(out.length() > 0.3 && out.length() < 0.45, `on the ring: ${out.length()}`);
    }
  });
});

test('an open sleeve keeps its rim', () => {
  const geo = new THREE.CylinderGeometry(0.5, 0.5, 2, 48, 20, true), P = geo.attributes.position, { out } = lists(geo, [0.25]);
  const ys = [...out[0]].map((v) => P.getY(v)); assert.equal(Math.min(...ys), -1); assert.equal(Math.max(...ys), 1);
});

test('the step changes with the distance, and not back and forth on the line', () => {
  const steps = [[1], [4], [12]];
  assert.deepEqual([0.5, 1, 3.9, 4, 11, 12, 99].map((d) => liteLevel(steps, 0, d)), [0, 1, 1, 2, 2, 3, 3]);
  assert.equal(liteLevel(steps, 2, 3.8), 2, 'a little nearer: it stays');
  assert.equal(liteLevel(steps, 2, 3.5), 1);
  assert.equal(liteLevel(steps, 3, 0.2), 0, 'right in front of you: the whole one');
});

test('L100: a hat of cloth and gold is one piece, seen from both sides as before', () => {
  const { onePiece } = modules['app/view/cull.js'];
  const hat = () => {
    const g = new THREE.Group();
    for (const [i, color] of [0x1b1a1e, 0xd9a83a].entries()) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 4, 4), new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide }));
      o.position.z = i; o.userData.shared = true; g.add(o);
    }
    return g;
  };
  assert.equal(onePiece(hat()).children.length, 2, 'what players hold is joined as before');
  const [one, ...more] = onePiece(hat(), true).children;
  assert.equal(more.length, 0); assert.equal(one.material.side, THREE.DoubleSide);
  assert.equal(one.geometry.index.count, 2 * 32 * 3, 'every triangle'); assert.equal(one.geometry.attributes.position.count, 2 * 25, 'each point once');
  const { index, out } = lists(one.geometry, [0.2], { col: one.geometry.attributes.color.array });
  assert.ok(out[0].length < index.length / 2);
  const zs = new Set([...out[0]].map((v) => one.geometry.attributes.position.getZ(v))); assert.deepEqual([...zs].sort(), [0, 1], 'both parts are still there');
});

test('L110: a hen, a rooster and a chick are plainer birds further away, of the same size and colors, and whole up close', () => {
  const { Creatures, makeChicken } = modules['app/view/creatures.js'], r = Object.assign(makeChicken(), { x: 0, y: 0, z: 0, height: 0.5, type: { proc: 'chicken' } });
  const cam = new THREE.PerspectiveCamera(60), birds = { camera: cam, list: [r] }, see = (d) => { cam.position.set(0, r.height / 2, d); cam.updateMatrixWorld(); Creatures.prototype._lite.call(birds); };
  const meshes = () => [r.body.children[0], ...['lL', 'lR', 'aL', 'aR', 'tail'].map((n) => r.parts[n].children[0])], shapes = () => meshes().map((m) => m.geometry), tris = (S) => S.reduce((n, g) => n + g.index.count / 3, 0);
  const look = (S) => { const box = new THREE.Box3(), c = [0, 0, 0]; let n = 0; r.root.updateMatrixWorld(true);
    meshes().forEach((m, i) => { S[i].computeBoundingBox(); box.union(S[i].boundingBox.clone().applyMatrix4(m.matrixWorld)); const C = S[i].attributes.color; for (let v = 0; v < C.count; v++, n++) for (let k = 0; k < 3; k++) c[k] += C.getComponent(v, k); });
    return { size: box.getSize(new THREE.Vector3()), color: c.map((x) => x / n) }; };
  for (const kind of ['chick', 'hen', 'rooster']) {
    see(30); Creatures.prototype.chickenLook(r, kind);      // it grows up while it's far away
    const whole = shapes(), W = look(whole);
    see(1); assert.deepEqual(shapes().map((g, i) => g === whole[i]), whole.map(() => true), `${kind}: whole up close`);
    for (const [d, share] of [[5.5, 0.65], [12, 0.2]]) {
      see(d); const S = shapes(), P = look(S); assert.ok(tris(S) < tris(whole) * share, `${kind} at ${d} m: ${tris(S)} of ${tris(whole)}`);
      for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(P.size[k] / W.size[k] - 1) < 0.06, `${kind} at ${d} m, size ${k}: ${P.size[k]} and ${W.size[k]}`);
      P.color.forEach((c, k) => assert.ok(Math.abs(c - W.color[k]) < 0.12, `${kind} at ${d} m, color: ${P.color} and ${W.color}`));
      for (const g of S) for (const i of g.index.array) assert.ok(i < g.attributes.position.count);
    }
    see(1); assert.equal(shapes()[0], whole[0], 'and whole again');
  }
});

test('F155: the lighter copies go when the whole one goes', async (t) => {
  // three.js lets go of a shape only when it hears `dispose`
  const { liteLists, leafLists } = modules['app/view/lite-models.js'], gone = (q) => { const n = []; q.forEach((g, i) => g.addEventListener('dispose', () => n.push(i))); return n; };
  const { Worker: was } = globalThis; t.after(() => { globalThis.Worker = was; });
  globalThis.Worker = class { postMessage({ id, job }) { setTimeout(() => this.onmessage({ data: { id, lists: fewerTriangles(job) } })); } terminate() {} };
  const ball = new THREE.SphereGeometry(1, 48, 32), q = liteLists(ball, [0.3, 0.1]);
  for (let i = 0; i < 100 && !q.ready; i++) await new Promise((r) => setTimeout(r, 20));
  assert.equal(q.length, 3); const a = gone(q); ball.dispose(); assert.deepEqual(a.sort(), [0, 1, 2]);
  // a bush of loose leaves, each of them four triangles
  const P = [], N = [], I = [];
  for (let l = 0; l < 12; l++) { for (const [x, z] of [[0, 0], [1, -0.4], [2, 0], [1, 0.4], [1, 0]]) { P.push(x + l * 5, l, z); N.push(0, 1, 0); } for (const [i, k] of [[0, 1], [1, 2], [2, 3], [3, 0]]) I.push(l * 5 + 4, l * 5 + k, l * 5 + i); }
  const bush = new THREE.BufferGeometry(); bush.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bush.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); bush.setIndex(I);
  const leaves = leafLists(bush); assert.equal(leaves.length, 2); const b = gone(leaves); bush.dispose(); assert.deepEqual(b.sort(), [0, 1]);
});
