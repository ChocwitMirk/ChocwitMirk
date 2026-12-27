// L125: the character's file is published small. The page writes the usual file again, with every point and triangle under its old number.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { listModules, GAME_PAGE } from '../shared/game-modules.mjs';
import { smallCharacter, compare, open, table } from '../tools/small-character.mjs';
import { usualModels } from '../tools/small-models.mjs';

const words = (a) => Buffer.from(Uint32Array.from(a).buffer).toString('base64');
/** A ball on two bones with a picture seam, a hole and a loose triangle, its points and triangles in no order at all. */
function figure() {
  const whole = new THREE.SphereGeometry(0.8, 24, 18), used = [], T = [];
  for (let i = 0; i < whole.index.count; i += 3) if (i < 300 || i > 330) T.push([...whole.index.array.slice(i, i + 3)].map((v) => { if (!used.includes(v)) used.push(v); return used.indexOf(v); }));
  const n = used.length, V = n + 3, ball = { attributes: Object.fromEntries(['position', 'uv'].map((k) => { const a = whole.attributes[k]; return [k, new THREE.BufferAttribute(Float32Array.from(used.flatMap((v) => [0, 1, 2].slice(0, a.itemSize).map((c) => a.getComponent(v, c)))), a.itemSize)]; })) };
  T.push([n, n + 1, n + 2]);
  let s = 7; const mix = (l) => { for (let i = l.length - 1; i > 0; i--) { s = s * 1103515245 + 12345 & 0x7fffffff; const k = s % (i + 1); [l[i], l[k]] = [l[k], l[i]]; } return l; };
  const to = mix([...Array(V).keys()]), I = mix(T).map((t, i) => [t[i % 3], t[(i + 1) % 3], t[(i + 2) % 3]].map((v) => to[v])).flat();
  const P = new Float32Array(V * 3), U = new Float32Array(V * 2), J = new Uint8Array(V * 4), W = new Float32Array(V * 4), N = new Float32Array(V * 3);
  for (let v = 0; v < V; v++) {
    const p = v < n ? [0, 1, 2].map((k) => ball.attributes.position.getComponent(v, k)) : [0.2 + 0.1 * (v === n), 0.1 + 0.1 * (v === n + 1), 0.9], w = Math.min(1, Math.max(0, p[1] + 0.5)), k = to[v];
    P.set(p, k * 3); U.set(v < n ? [ball.attributes.uv.getX(v), ball.attributes.uv.getY(v)] : [0.1 * (v - n), 0.5], k * 2); if (w === 0 || w === 1) { J[k * 4] = w; W[k * 4] = 1; } else { const a = w > 0.5 ? [1, 0, w, 1 - w] : [0, 1, 1 - w, w]; J.set(a.slice(0, 2), k * 4); W.set(a.slice(2), k * 4); }
  }
  // directions as the character's were made; one is turned by hand
  const spot = (v) => [0, 1, 2].map((k) => P[v * 3 + k].toFixed(4).replace('-0.0000', '0.0000')).join(), sum = new Map(), vec = (v) => new THREE.Vector3().fromArray(P, v * 3);
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [vec(I[i]), vec(I[i + 1]), vec(I[i + 2])], f = b.sub(a).cross(c.sub(a)); for (let k = 0; k < 3; k++) { const q = spot(I[i + k]); sum.set(q, (sum.get(q) ?? new THREE.Vector3()).add(f)); } }
  for (let v = 0; v < V; v++) (sum.get(spot(v)) ?? new THREE.Vector3(0, 1, 0)).clone().normalize().toArray(N, v * 3);
  N.set([0, 0.6, 0.8], to[40] * 3);
  const parts = [], accessors = [], add = (a, type, extra = {}) => { parts.push(Buffer.from(a.buffer)); return accessors.push({ bufferView: parts.length - 1, componentType: a instanceof Float32Array ? 5126 : a instanceof Uint16Array ? 5123 : 5121, count: a.length / { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type], type, ...extra }) - 1; };
  const box = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => P.reduce((m, x, i) => (i % 3 === k ? f(m, x) : m), P[k]))), tables = () => ({ llRefined: true, llOrigVerts: 50, llVertMap: words([...Array(V).keys()].map((v) => v * 7 % 50)), llTriParent: words(T.map((t, i) => i >> 2)) });
  const attributes = { POSITION: add(P, 'VEC3', { min: box[0], max: box[1] }), NORMAL: add(N, 'VEC3'), TEXCOORD_0: add(U, 'VEC2'), JOINTS_0: add(J, 'VEC4'), WEIGHTS_0: add(W, 'VEC4') }, indices = add(Uint16Array.from(I), 'SCALAR');
  const times = () => add(Float32Array.of(0, 0.5, 1), 'SCALAR'), samplers = [{ input: times(), output: add(Float32Array.of(0, 0, 0, 1, 0, 0.6, 0, 0.8, 0, -1, 0, 0), 'VEC4') }, { input: times(), output: add(Float32Array.of(0, 0, 0, 0, 0.07, 0, 0, 0.02, -0.01), 'VEC3') }];
  const inverseBindMatrices = add(Float32Array.from([...new THREE.Matrix4().elements, ...new THREE.Matrix4().makeTranslation(0, -0.5, 0).elements]), 'MAT4');
  parts.push(Buffer.from('a picture of any length')); let size = 0; const bufferViews = parts.map((p) => { const v = { buffer: 0, byteOffset: size, byteLength: p.length }; size += p.length + 3 & ~3; return v; }), body = Buffer.alloc(size); parts.forEach((p, i) => p.copy(body, bufferViews[i].byteOffset));
  let text = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0, 1] }], nodes: [{ name: 'skin', mesh: 0, skin: 0 }, { name: 'spine', children: [2] }, { name: 'head' }], skins: [{ joints: [1, 2], inverseBindMatrices }],
    meshes: [{ extras: tables(), primitives: [{ attributes, indices, extras: tables() }] }], animations: [{ name: 'nod', samplers, channels: [{ sampler: 0, target: { node: 2, path: 'rotation' } }, { sampler: 1, target: { node: 1, path: 'translation' } }] }], images: [{ bufferView: parts.length - 1, mimeType: 'image/png' }], accessors, bufferViews, buffers: [{ byteLength: size }] }));
  text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]); const head = Buffer.alloc(20), mid = Buffer.alloc(8);
  [0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a].forEach((x, i) => head.writeUInt32LE(x, i * 4)); mid.writeUInt32LE(size, 0); mid.writeUInt32LE(0x4e4942, 4);
  return Buffer.concat([head, text, mid, body]);
}

test('a figure on bones comes back with every point and triangle under its old number', () => {
  const was = figure(), small = smallCharacter(was), off = compare(was, usualModels(small));      // throws if a triangle, a bone, a time, a name or a table differs
  assert.ok(small.length < zlib.gzipSync(was, { level: 9 }).length * 0.6, `${small.length} bytes`);
  assert.ok(off.place < 0.0001 && off.uv < 0.0001 && off.weight < 0.0005 && off.moves < 0.0001, JSON.stringify(off)); assert.ok(off.direction < 1.1, `${off.direction} degrees`);
  assert.throws(() => smallCharacter(zlib.gunzipSync(small)), /small already/); assert.deepEqual(usualModels(was), was);
});

test('two rows of times that are the same come back as two, so changing one leaves the other', () => {
  const { J, raw } = open(usualModels(smallCharacter(figure()))), [a, b] = J.animations[0].samplers.map((s) => J.bufferViews[J.accessors[s.input].bufferView]);
  assert.notEqual(a.byteOffset, b.byteOffset); assert.deepEqual(raw(a), raw(b));
});

test('the published character is small and has what the outfits go by', () => {
  const file = fs.readFileSync(new URL('assets/characters/leafling/leafling.glb', new URL('.', `file://${GAME_PAGE}`))); assert.ok(file.length < 1.8e6, `leafling.glb is ${file.length} bytes: run tools/small-character.mjs on it`);
  const { J, get } = open(usualModels(file)), mesh = J.meshes[0], p = mesh.primitives[0], near = table(p.extras.llVertMap), part = table(p.extras.llTriParent);
  assert.equal(J.asset.extras, undefined); assert.deepEqual(p.extras, mesh.extras); assert.equal(J.skins[0].joints.length, 32); assert.equal(J.animations.length, 20);
  assert.equal(near.length, 64360); assert.ok(near.every((v) => v < p.extras.llOrigVerts)); assert.equal(part.length, 115322); assert.ok(part.every((t) => t < 10417));
  const I = get(p.indices), W = get(p.attributes.WEIGHTS_0), N = get(p.attributes.NORMAL); assert.equal(I.length, part.length * 3); assert.deepEqual([...I.slice(0, 9)], [0, 1, 2, 1, 3, 4, 0, 5, 3]); assert.ok(I.every((v) => v < 64360));
  for (let i = 0; i < near.length; i++) { assert.ok(Math.abs(W[i * 4] + W[i * 4 + 1] + W[i * 4 + 2] + W[i * 4 + 3] - 1) < 1e-5); assert.ok(Math.abs(Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) - 1) < 0.01); }
});

test('the page reads the character through it', () => {
  const code = listModules().find((m) => /async fetchGlb\(url, onProgress\)/.test(m.code ?? '')).code;
  assert.match(code, /\{ bigModels \} = __M\["app\/sim\/small-models\.js"\]/); assert.equal(code.match(/bigModels\(await gunzipMaybe\(/g).length, 2);
});
