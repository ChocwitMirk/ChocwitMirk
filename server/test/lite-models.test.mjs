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
