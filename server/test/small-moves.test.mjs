// L131: the library of moves is published small. The page writes the usual file again, with every move, bone and time as it was.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { compare, open, smallMoves } from '../tools/small-moves.mjs';
import { usualModels } from '../tools/small-models.mjs';

/** two bones and a few moves: long and short, slow and fast, one with times of its own, one that turns right round, and one that shifts */
function library() {
  const parts = [], accessors = [], add = (a, type, extra) => { parts.push(Buffer.from(a.buffer)); return accessors.push({ bufferView: parts.length - 1, componentType: a instanceof Float32Array ? 5126 : 5122, count: a.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[type], type, ...extra }) - 1; };
  const turns = (at, f) => Int16Array.from(at.flatMap((t) => { const h = f(t) / 2, axis = [0.6, 0, -0.8]; return [...axis.map((x) => x * Math.sin(h)), Math.cos(h)]; }), (x) => Math.round(x * 32767));
  const every = (n, by) => Array.from({ length: n }, (_, i) => i * by), gaps = [0, 1, 2, 5, 6, 30, 31, 90];
  const fractions = (at, f) => Float32Array.from(turns(at, f), (x) => x / 32767);
  const move = (name, ...L) => ({ name, samplers: L.map(([at, v, , path]) => ({ input: add(Float32Array.from(at, (x) => x / 30), 'SCALAR'), output: v instanceof Int16Array ? add(v, 'VEC4', { normalized: true }) : add(v, path === 'rotation' ? 'VEC4' : 'VEC3'), interpolation: 'LINEAR' })), channels: L.map(([, v, node, path], i) => ({ sampler: i, target: { node, path: path ?? (v instanceof Int16Array ? 'rotation' : 'translation') } })) });
  const animations = [
    move('nod', [every(40, 1), turns(every(40, 1), (t) => Math.sin(t / 5) * 0.4), 1], [gaps, turns(gaps, (t) => t / 50), 0]),
    move('whirl', [every(100, 1), turns(every(100, 1), (t) => t / 4), 0], [every(9, 3), Float32Array.from(every(27, 0.01)), 0]),
    move('own times', [[0, 1.37, 2.9, 11.111], turns([0, 1, 2, 3], (t) => 3 + t / 10), 1]),
    move('as fractions', [every(40, 1.00001), fractions(every(40, 1), (t) => t / 9), 1, 'rotation'], [every(40, 1), new Float32Array(120).fill(1.000001), 1, 'scale'], [every(40, 1), Float32Array.from(every(120, 0.002)), 0]),      // L138
    move('still', [[0], turns([0], () => 1), 1], [[0, 12], new Float32Array(6), 1]),
  ];
  let size = 0; const bufferViews = parts.map((p) => { const v = { buffer: 0, byteOffset: size, byteLength: p.length }; size += p.length + 3 & ~3; return v; }), body = Buffer.alloc(size); parts.forEach((p, i) => p.copy(body, bufferViews[i].byteOffset));
  let text = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'hip', children: [1] }, { name: 'head' }], accessors, bufferViews, buffers: [{ byteLength: size }], animations }));
  text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]); const head = Buffer.alloc(20), mid = Buffer.alloc(8);
  [0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a].forEach((x, i) => head.writeUInt32LE(x, i * 4)); mid.writeUInt32LE(size, 0); mid.writeUInt32LE(0x4e4942, 4);
  return Buffer.concat([head, text, mid, body]);
}

test('every move comes back with its name, bones and times, and turns as it did', () => {
  const was = library(), small = smallMoves(was), off = compare(was, usualModels(small));      // throws if a name, a bone or a time differs
  assert.ok(off.turn < 0.02, `${off.turn} degrees`); assert.ok(off.shift < 0.0001, `${off.shift}`);
  assert.throws(() => smallMoves(zlib.gunzipSync(small)), /small already/); assert.deepEqual(usualModels(was), was);
  const { J, get } = open(usualModels(small)); assert.equal(J.asset.extras, undefined);
  assert.deepEqual(J.animations.find((a) => a.name === 'as fractions').channels.map((c) => c.target.path), ['rotation', 'translation'], 'a size that never changes is left out');
  for (const a of J.accessors) if (a.type === 'SCALAR') assert.ok(a.min[0] <= a.max[0]);
  for (const s of J.animations.flatMap((a) => a.samplers)) { const q = get(s.output); if (q instanceof Int16Array) for (let i = 0; i < q.length; i += 4) assert.ok(Math.abs(Math.hypot(...q.slice(i, i + 4)) / 32767 - 1) < 2e-4, 'a whole turn'); }
});

test('a bone that really changes its size is not left out in silence', () => {
  const was = library(), long = was.readUInt32LE(12), J = JSON.parse(was.subarray(20, 20 + long)), a = J.animations.find((x) => x.name === 'as fractions'), at = 28 + long + J.bufferViews[J.accessors[a.samplers[1].output].bufferView].byteOffset;
  was.writeFloatLE(1.2, at + 24); assert.throws(() => smallMoves(was), /does not know/);
});

test('the published library is small, and holds all moves', () => {
  const file = fs.readFileSync(new URL('assets/characters/leafling/leafling_anims.glb', new URL('.', `file://${GAME_PAGE}`))); assert.ok(file.length < 4.5e6, `leafling_anims.glb is ${file.length} bytes: run tools/small-moves.mjs on it`);
  const { J, get } = open(usualModels(file)); assert.equal(J.animations.length, 753); assert.equal(new Set(J.animations.map((a) => a.name)).size, 753); assert.equal(J.nodes.length, 35);
  assert.equal(J.animations.reduce((n, a) => n + a.channels.length, 0), 17408);
  for (const name of ['Agree_Gesture', 'Leap_of_Faith', 'Backflip']) for (const s of J.animations.find((a) => a.name === name).samplers) { const t = get(s.input), v = get(s.output); assert.equal(v.length % t.length, 0); assert.ok(t.every((x, i) => !i || x > t[i - 1])); assert.ok(v.every(Number.isFinite)); }
});

test('L138: the six files of moves that everybody loads are small, and hold all theirs', () => {
  let sum = 0; const holds = { combat: [9, 249], moves: [12, 288], sit: [4, 96], sleep: [3, 81], swim: [3, 81], weapons: [13, 351] };
  for (const [name, [moves, bones]] of Object.entries(holds)) {
    const file = fs.readFileSync(new URL(`assets/characters/leafling/leafling_${name}.glb`, new URL('.', `file://${GAME_PAGE}`))); sum += file.length;
    const { J, get } = open(usualModels(file)); assert.equal(J.animations.length, moves, name); assert.equal(J.animations.reduce((n, a) => n + a.channels.length, 0), bones, name);
    for (const s of J.animations.flatMap((a) => a.samplers)) { const t = get(s.input); assert.ok(t.every((x, i) => !i || x > t[i - 1])); assert.ok(get(s.output).every(Number.isFinite)); }
  }
  assert.ok(sum < 400e3, `the six are ${sum} bytes: run tools/small-moves.mjs on the new one`);
});
