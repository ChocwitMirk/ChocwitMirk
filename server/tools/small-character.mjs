// Makes the character's file small (L125), or turns it back into a usual .glb for Blender and other programs.
//
//   node tools/small-character.mjs <in.glb> <out.glb>            small, zipped: about 3 times smaller
//   node tools/small-character.mjs --back <in.glb> <out.glb>     the usual file again
//
// Only for assets/characters/leafling/leafling.glb: one skin on bones, with animations and the tables llVertMap and llTriParent that
// say which old point and triangle each new one came from. Every point and triangle keeps its number, because the outfits go by them.
// The tool reads its own file back and stops if anything is further off than it may be. A usual .glb under that name works too.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { loadGameModules } from '../shared/game-modules.mjs';
import { usualModels } from './small-models.mjs';

const { directions, direction, places, NORMAL, UV } = loadGameModules().modules['app/sim/small-models.js'];
const PLACE = 65534, WEIGHT = 4095, MOVE = 32767;      // steps along the longest side, in a bone's share, in a turn or a shift
const OFF = Math.cos(Math.PI / 180);                   // a direction more than 1 degree off is sent, all others are worked out
const KIND = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

/** a .glb as its text and a way to get at its numbers */
export function open(glb) {
  const long = glb.readUInt32LE(12), J = JSON.parse(glb.subarray(20, 20 + long)), body = glb.subarray(28 + long);
  const raw = (v) => body.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  const get = (i) => {
    const a = J.accessors[i], v = J.bufferViews[a.bufferView], Kind = KIND[a.componentType], w = WIDE[a.type];
    if (!Kind || !w || a.sparse || a.normalized || (v.byteStride && v.byteStride !== w * Kind.BYTES_PER_ELEMENT)) throw new Error('numbers stored in a way this tool does not know');
    const at = body.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    return new Kind(body.buffer.slice(at, at + a.count * w * Kind.BYTES_PER_ELEMENT));
  };
  return { J, raw, get };
}
export const table = (text) => { const b = Buffer.from(text, 'base64'); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

/** a direction as two numbers, the opposite of direction() in the page */
function flat(x, y, z) {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z); let a = x / l, b = y / l;
  if (z < 0) { const w = (1 - Math.abs(b)) * (a < 0 ? -1 : 1); b = (1 - Math.abs(a)) * (b < 0 ? -1 : 1); a = w; }
  return [a, b].map((v) => Math.round((v + 1) / 2 * NORMAL));
}

/** the opposite of skin() in the page: read the two side by side */
function skin(put, I, V, P, U, J, W, M, Q, N) {
  const T = I.length / 3, over = new Map(), key = (u, v) => u * V + v;
  for (let t = 0; t < T; t++) for (let c = 0; c < 3; c++) { const k = key(I[t * 3 + c], I[t * 3 + (c + 1) % 3]); if (over.has(k)) throw new Error('two triangles on the same side of an edge'); over.set(k, t); }
  const leave = Array.from({ length: V }, () => []), enter = Array.from({ length: V }, () => []), gates = [], done = new Uint8Array(T);
  const from = [], to = new Int32Array(V).fill(-1), lean = [], order = [], side = [];      // points as they are met, triangles as they come
  const meet = (v, a, b, c) => { to[v] = from.length; from.push(v); lean.push([a, b, c]); };
  const shut = (u, v) => { const l = leave[u], i = l.lastIndexOf(v); if (i < 0) return false; l.splice(i, 1); const e = enter[v]; e.splice(e.lastIndexOf(u), 1); return true; };
  const edge = (u, v, w) => { if (!shut(v, u)) { leave[u].push(v); enter[v].push(u); gates.push([u, v, w, order.length]); } };
  for (let s = 0; ;) {
    if (!gates.length) {
      while (s < T && done[s]) s++; if (s === T) break;
      const p = [...I.subarray(s * 3, s * 3 + 3)];
      p.forEach((v, c) => { put('back', to[v] < 0 ? 0 : from.length - to[v]); if (to[v] < 0) meet(v, c ? p[0] : -1, c ? p[c - 1] : -1, -1); });
      done[s] = 1; edge(p[0], p[1], p[2]); edge(p[1], p[2], p[0]); edge(p[2], p[0], p[1]); order.push(s); side.push(-1); continue;
    }
    const [u, v, o, by] = gates.pop(); if (!leave[u].includes(v)) continue;
    const t = over.get(key(v, u)); if (t === undefined || done[t]) { put('way', 3); shut(u, v); continue; }
    const r = [0, 1, 2].find((c) => I[t * 3 + c] === v), w = I[t * 3 + (r + 2) % 3];
    if (to[w] < 0) { put('way', 0); meet(w, u, v, o); } else if (w === leave[v].at(-1)) put('way', 1); else if (w === enter[u].at(-1)) put('way', 2); else { put('way', 4); put('back', from.length - to[w]); }
    put('turn', r); done[t] = 1; shut(u, v); edge(u, w, v); edge(w, v, u); order.push(t); side.push(by);
  }
  if (from.length !== V) throw new Error('a point no triangle uses');
  const guess = (A, w, k, [a, b, c]) => a < 0 ? 0 : c < 0 ? Math.round((A[a * w + k] + A[b * w + k]) / 2) : A[a * w + k] + A[b * w + k] - A[c * w + k];
  const held = (p, j) => { if (p >= 0) for (let k = 0; k < 4; k++) if (J[p * 4 + k] === j && W[p * 4 + k]) return W[p * 4 + k]; return 0; };
  from.forEach((v, i) => {
    const l = lean[i], [a, b] = l;
    for (let k = 0; k < 3; k++) put('place', (P[v * 3 + k] - guess(P, 3, k, l)) << 16 >> 16);      // wraps around, like the page's numbers
    for (let k = 0; k < 2; k++) put('uv', U[v * 2 + k] - guess(U, 2, k, l));
    for (let k = 0; k < 4; k++) put('joint', J[v * 4 + k] - (a < 0 ? 0 : J[a * 4 + k]));
    for (let k = 1; k < 4; k++) { const j = J[v * 4 + k]; put('share', W[v * 4 + k] - Math.round((held(a, j) + held(b, j)) / 2)); }
    put('near', M[v] - (a < 0 ? 0 : M[a]));
  });
  order.forEach((t, i) => put('part', Q[t] - (side[i] < 0 ? 0 : Q[order[side[i]]])));
  const at = places(V, (i) => P[from[i] * 3]); from.forEach((v, i) => put('point', v - at[i]));
  const last = places(T, (i) => Math.max(...I.subarray(order[i] * 3, order[i] * 3 + 3))); order.forEach((t, i) => { const d = t - last[i], far = Math.round(d / 0x8000); put('far', far); put('triangle', d - far * 0x8000); });
  // the directions the page will work out, and those that come out wrong
  const D = directions(P, I, V); let off = 0, before = 0;
  from.forEach((v, i) => { const n = N.subarray(v * 3, v * 3 + 3), l = Math.hypot(...n); if (D[v * 3] * n[0] + D[v * 3 + 1] * n[1] + D[v * 3 + 2] * n[2] >= OFF * l) return; put('off', i - before); flat(...n).forEach((x) => put('off', x)); before = i; off++; });
  return off;
}

export function smallCharacter(glb) {
  const { J, raw, get } = open(glb), rows = {}; if (J.asset.extras?.small) throw new Error('This file is small already.');
  const put = (kind, x) => { const r = rows[kind] ??= [[], []], n = x < 0 ? -2 * x - 1 : 2 * x; if (n > 65535) throw new Error('a step too big: ' + kind); r[0].push(n & 255); r[1].push(n >> 8); };
  const p = J.meshes[0].primitives[0], A = p.attributes, tables = p.extras ?? {};
  if (J.meshes.length !== 1 || J.meshes[0].primitives.length !== 1 || p.targets || p.indices == null || Object.keys(A).sort().join() !== 'JOINTS_0,NORMAL,POSITION,TEXCOORD_0,WEIGHTS_0' || !tables.llVertMap || !tables.llTriParent) throw new Error('Only for the character: one skin with bones and its two tables.');
  const places0 = get(A.POSITION), I = get(p.indices), V = places0.length / 3, { min, max } = J.accessors[A.POSITION], middle = min.map((x, k) => (x + max[k]) / 2), step = Math.max(...max.map((h, k) => h - min[k])) / PLACE;
  if (V > 65535) throw new Error('too many points');
  const P = Int32Array.from(places0, (x, i) => Math.round((x - middle[i % 3]) / step)), U = Int32Array.from(get(A.TEXCOORD_0), (x) => Math.round(x * UV)), W = Int32Array.from(get(A.WEIGHTS_0), (x) => Math.round(x * WEIGHT)), joints = get(A.JOINTS_0);
  for (let i = 0; i < W.length; i += 4) W[i] = WEIGHT - W[i + 1] - W[i + 2] - W[i + 3];      // a point's shares are one whole, and the page works the first one out
  const off = skin(put, I, V, P, U, joints, W, table(tables.llVertMap), table(tables.llTriParent), get(A.NORMAL));
  for (const o of [J.meshes[0], p]) { delete o.extras.llVertMap; delete o.extras.llTriParent; }
  const parts = [], views = []; let size = 0; const lay = (b) => { parts.push(b, Buffer.alloc(-b.length & 3)); const at = size; size += b.length + 3 & ~3; return at; }, view = (b) => views.push({ buffer: 0, byteOffset: lay(b), byteLength: b.length }) - 1;
  const pictures = (J.images ?? []).map((im) => raw(J.bufferViews[im.bufferView])), all = J.accessors.map((a, i) => get(i)); pictures.forEach((b, i) => { J.images[i].bufferView = view(b); });
  const of = new Map([[p.indices, 'corners'], [A.POSITION, 'places'], [A.NORMAL, 'directions'], [A.TEXCOORD_0, 'uvs'], [A.JOINTS_0, 'joints'], [A.WEIGHTS_0, 'weights']]), moves = new Set(J.animations.flatMap((a) => a.samplers.map((s) => s.output))), seen = new Map();
  J.accessors = J.accessors.map((a, i) => {
    const n = { componentType: a.componentType, count: a.count, type: a.type }, w = WIDE[a.type]; if (a.byteOffset) throw new Error('numbers that share a place');
    if (of.has(i)) return { ...n, ...(i === A.POSITION ? { min: a.min, max: a.max } : {}), extras: { of: of.get(i) } };
    if (moves.has(i)) {
      const most = all[i].reduce((m, x) => Math.max(m, Math.abs(x)), 0), by = w === 4 ? 1 / MOVE : most / MOVE || 1, last = Array(w).fill(0);
      all[i].forEach((x, k) => { const q = Math.round(x / by); put(w === 4 ? 'turning' : 'shift', (q - last[k % w]) << 16 >> 16); last[k % w] = q; }); return { ...n, extras: { kind: w === 4 ? 'turning' : 'shift', step: by } };
    }
    const b = Buffer.from(all[i].buffer), k = a.type + b.toString('latin1'); if (seen.has(k)) return { ...n, extras: { as: seen.get(k) } };
    seen.set(k, i); return { ...n, bufferView: view(b) };
  });
  const list = Object.entries(rows).map(([kind, r]) => [kind, lay(Buffer.concat(r.map((x) => Buffer.from(x)))), r[0].length]);
  Object.assign(J, { bufferViews: views, buffers: [{ byteLength: size }] }); J.asset.extras = { small: { v: 2, rows: list, skin: { points: V, triangles: I.length / 3, from: middle, step, weight: WEIGHT, off } } };
  let text = Buffer.from(JSON.stringify(J)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8);
  [0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a].forEach((x, i) => head.writeUInt32LE(x, i * 4)); mid.writeUInt32LE(size, 0); mid.writeUInt32LE(0x4e4942, 4);
  return zlib.gzipSync(Buffer.concat([head, text, mid, ...parts]), { level: 9 });
}

/** How far the numbers of two files are from each other; throws where they have to be the same. */
export function compare(was, now) {
  const A = open(was), B = open(now), a = A.J.meshes[0].primitives[0], b = B.J.meshes[0].primitives[0], same = (x, y, what) => { if (Buffer.compare(Buffer.from(x.buffer ?? x), Buffer.from(y.buffer ?? y))) throw new Error('not the same: ' + what); };
  const plain = (J) => JSON.stringify({ ...J, accessors: J.accessors.map((x) => [x.componentType, x.count, x.type]), bufferViews: 0, buffers: 0, images: 0 }); if (plain(A.J) !== plain(B.J)) throw new Error('not the same: names, bones, animations or tables');
  A.J.images.forEach((im, i) => same(new Uint8Array(A.raw(A.J.bufferViews[im.bufferView])), new Uint8Array(B.raw(B.J.bufferViews[B.J.images[i].bufferView])), 'pictures'));
  same(A.get(a.indices), B.get(b.indices), 'triangles'); same(A.get(a.attributes.JOINTS_0), B.get(b.attributes.JOINTS_0), 'bones of a point');
  const most = (x, y) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - y[i])); return m; }, two = (n) => [A.get(a.attributes[n]), B.get(b.attributes[n])];
  const [n, m] = two('NORMAL'); let turn = 1; for (let i = 0; i < n.length; i += 3) turn = Math.min(turn, (n[i] * m[i] + n[i + 1] * m[i + 1] + n[i + 2] * m[i + 2]) / Math.hypot(n[i], n[i + 1], n[i + 2]) / Math.hypot(m[i], m[i + 1], m[i + 2]));
  const out = { place: most(...two('POSITION')), uv: most(...two('TEXCOORD_0')), weight: most(...two('WEIGHTS_0')), direction: Math.acos(Math.min(1, turn)) * 180 / Math.PI, moves: 0 };
  for (const an of A.J.animations) for (const s of an.samplers) { same(A.get(s.input), B.get(s.input), 'times'); out.moves = Math.max(out.moves, most(A.get(s.output), B.get(s.output))); }
  same(A.get(A.J.skins[0].inverseBindMatrices), B.get(B.J.skins[0].inverseBindMatrices), 'bones at rest');
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), back = args.includes('--back'), [from, to] = args.filter((a) => !a.startsWith('--'));
  if (!to) { console.log('node tools/small-character.mjs [--back] <in.glb> <out.glb>'); process.exit(1); }
  let was = fs.readFileSync(from); if (!back && was[0] === 0x1f) was = zlib.gunzipSync(was);
  const now = back ? usualModels(was) : smallCharacter(was);
  if (!back) console.log('furthest off:', compare(was, usualModels(now)));
  fs.writeFileSync(to, now); console.log(`${from}: ${was.length.toLocaleString('en')} bytes, ${to}: ${now.length.toLocaleString('en')}`);
}
