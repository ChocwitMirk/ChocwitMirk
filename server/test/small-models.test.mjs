// L112: runes.glb and items.glb are published small. The page writes the usual file again, and every point has to be where it was.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { listModules } from '../shared/game-modules.mjs';
import { smallModels, usualModels } from '../tools/small-models.mjs';

/** a usual .glb of a few shapes */
function glb(shapes, picture = Buffer.from('not really a picture')) {
  const parts = [picture], accessors = [], add = (a, type) => { parts.push(Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength)); return accessors.push({ bufferView: parts.length - 1, componentType: a.array instanceof Float32Array ? 5126 : a.array instanceof Uint32Array ? 5125 : 5123, count: a.count, type }) - 1; };
  const meshes = shapes.map(([g, material]) => ({ primitives: [{ material, attributes: { POSITION: add(g.attributes.position, 'VEC3'), NORMAL: add(g.attributes.normal, 'VEC3'), TEXCOORD_0: add(g.attributes.uv, 'VEC2') }, indices: add(g.index, 'SCALAR') }] }));
  let size = 0; const bufferViews = parts.map((p) => { const v = { buffer: 0, byteOffset: size, byteLength: p.length }; size += p.length + 3 & ~3; return v; }), body = Buffer.alloc(size); parts.forEach((p, i) => p.copy(body, bufferViews[i].byteOffset));
  let text = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: meshes.map((m, i) => i) }], nodes: meshes.map((m, i) => ({ name: 'shape' + i, mesh: i })), meshes, materials: [{ name: 'stone' }, { name: 'glass', alphaMode: 'BLEND' }], images: [{ bufferView: 0, mimeType: 'image/png' }], accessors, bufferViews, buffers: [{ byteLength: size }] }));
  text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]); const head = Buffer.alloc(20), mid = Buffer.alloc(8);
  [0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a].forEach((x, i) => head.writeUInt32LE(x, i * 4)); mid.writeUInt32LE(size, 0); mid.writeUInt32LE(0x4e4942, 4);
  return Buffer.concat([head, text, mid, body]);
}
/** what a .glb says: its text, its picture, and the corners of every triangle of every model */
function read(b) {
  const long = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + long)), body = b.subarray(28 + long);
  assert.equal(b.readUInt32LE(8), b.length); assert.equal(b.readUInt32LE(20 + long), body.length);
  const get = (i) => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], K = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType], w = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type]; assert.equal(v.byteOffset % 4, 0); assert.equal(v.byteLength, a.count * w * K.BYTES_PER_ELEMENT); return new K(body.buffer.slice(body.byteOffset + v.byteOffset, body.byteOffset + v.byteOffset + v.byteLength)); };
  const v = J.bufferViews[J.images[0].bufferView];
  return { J, picture: body.subarray(v.byteOffset, v.byteOffset + v.byteLength).toString(), models: J.meshes.map((m) => m.primitives.map((p) => { const P = get(p.attributes.POSITION), N = get(p.attributes.NORMAL), U = get(p.attributes.TEXCOORD_0); return [...get(p.indices)].map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1]]); })) };
}
const near = (a, b, size) => a.every((x, k) => Math.abs(x - b[k]) < (k < 3 ? size / 16000 : k < 6 ? 0.005 : 0.0001));

test('a small file is much smaller, and comes back with every triangle, direction and picture', () => {
  const ball = new THREE.SphereGeometry(0.5, 40, 30), box = new THREE.BoxGeometry(2, 0.1, 0.3).translate(5, -3, 1), ring = new THREE.TorusGeometry(0.2, 0.05, 12, 30);
  const was = glb([[ball, 0], [box, 0], [ring, 1]]), small = smallModels(was), now = usualModels(small);
  assert.ok(small.length < zlib.gzipSync(was, { level: 9 }).length * 0.6, `${small.length} bytes`);
  const A = read(was), B = read(now), size = [1, 2, 0.5];
  assert.equal(B.picture, 'not really a picture'); assert.deepEqual(B.J.nodes, A.J.nodes); assert.equal(B.J.asset.extras, undefined);
  A.models.forEach(([a], m) => {
    const [b] = B.models[m]; assert.equal(b.length, a.length);
    const left = new Set(); for (let t = 0; t < b.length; t += 3) left.add(t);
    for (let t = 0; t < a.length; t += 3) { const hit = [...left].find((u) => [0, 1, 2].every((c) => near(a[t + c], b[u + c], size[m]))); assert.notEqual(hit, undefined, `model ${m}, triangle ${t / 3}`); left.delete(hit); }
  });
  assert.ok(A.models[2][0].every((p, i) => near(p, B.models[2][0][i], 0.5)), 'glass is drawn in the order it was');
  assert.throws(() => smallModels(zlib.gunzipSync(small)), /small already/);
});

test('two triangles in one place, and a model named for it, are drawn in the order they were', () => {
  const g = new THREE.PlaneGeometry(1, 1, 6, 6), I = [...g.index.array], twice = g.clone(); twice.setIndex([...I, ...I.slice(0, 30).reverse()]);
  const middle = (p, t) => [0, 1, 2].map((k) => ((p[t][k] + p[t + 1][k] + p[t + 2][k]) / 3).toFixed(3)).join(), up = (p, t) => (p[t + 1][0] - p[t][0]) * (p[t + 2][1] - p[t][1]) - (p[t + 1][1] - p[t][1]) * (p[t + 2][0] - p[t][0]) > 0;
  const top = (p) => { const m = new Map(); for (let t = 0; t < p.length; t += 3) m.set(middle(p, t), up(p, t)); return Object.fromEntries([...m].sort()); };      // which one is drawn last
  const was = glb([[twice, 0]]); assert.deepEqual(top(read(usualModels(smallModels(was))).models[0][0]), top(read(was).models[0][0]));
  const a = read(was).models[0][0], b = read(usualModels(smallModels(was, ['shape0']))).models[0][0]; assert.ok(a.every((p, i) => near(p, b[i], 1)));
});

test('a usual .glb goes through as it is, and the published ones can be read', () => {
  const was = glb([[new THREE.BoxGeometry(), 0]]); assert.deepEqual(usualModels(was), was);
  for (const [name, count, first] of [['runes', 56, 'tile_Blue_01'], ['items', 46, 'orc_sword1']]) {
    const file = fs.readFileSync(new URL(`games/looting-legends-playtest/assets/${name}.glb`, new URL('../../', import.meta.url))), { J, models } = read(usualModels(file));
    assert.equal(J.nodes.length, count); assert.equal(J.nodes[0].name, first); assert.ok(file.length < 2.5e6, `${name}.glb is ${file.length} bytes: run tools/small-models.mjs on it`);
    for (const m of models) for (const p of m) for (const c of p) assert.ok(c.every(Number.isFinite));
  }
});

test('the page reads item models and rune tiles through it', () => {
  const code = listModules().find((m) => m.name === 'app/view/item-art.js').code;
  assert.match(code, /\{ bigModels \} = __M\["app\/sim\/small-models\.js"\]/); assert.match(code, /bigModels\(await gunzipMaybe\(/);
});
