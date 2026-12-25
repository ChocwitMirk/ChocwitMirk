// Makes a file of item models small (L112), or turns a small one back into a usual .glb for Blender and other programs.
//
//   node tools/small-models.mjs <in.glb> <out.glb>            small, zipped: about 4 times smaller
//   node tools/small-models.mjs --order=tile_Blue_08 <in> <out>   the same, and the named models keep the order of their triangles
//   node tools/small-models.mjs --back <in.glb> <out.glb>     the usual file again
//
// Look at every model before and after. If one looks different, name it after --order (commas between names): some models have
// triangles that lie over each other in one plane, and there the order decides which one shows. runes.glb needs it for tile_Blue_08.
//
// Only for files that go through bigModels() in the game page (app/sim/small-models.js), which are runes.glb and items.glb.
// A usual .glb under those names works too, it is just bigger. The models may only have points, directions, one place on the
// picture and corners: no bones, no animations.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { loadGameModules } from '../shared/game-modules.mjs';

const { bigModels, NORMAL, UV } = loadGameModules().modules['app/sim/small-models.js'];
const PLACE = 16383;      // steps along a model's longest side

/** a direction as two numbers, the opposite of direction() in the page */
function flat(x, y, z) {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z); if (!l) throw new Error('a direction of length 0');
  let a = x / l, b = y / l;
  if (z < 0) { const w = (1 - Math.abs(b)) * (a < 0 ? -1 : 1); b = (1 - Math.abs(a)) * (b < 0 ? -1 : 1); a = w; }
  return [a, b].map((v) => Math.round((v + 1) / 2 * NORMAL));
}

/** The triangles from neighbour to neighbour, and the points in the order they are met: then each is close to the one before. */
function inOrder(corners, P, keep) {
  const T = corners.length / 3, points = P.length / 3, order = [];
  if (keep) for (let t = 0; t < T; t++) order.push(t);      // glass: what is drawn first shows
  else {
    const at = Array.from({ length: points }, () => []); corners.forEach((v, i) => at[v].push(Math.floor(i / 3)));
    const done = new Uint8Array(T), met = new Uint8Array(points);
    for (let s = 0; s < T; s++) {
      if (done[s]) continue;
      const next = [], take = (t) => { done[t] = 1; order.push(t); for (let c = 0; c < 3; c++) { const v = corners[t * 3 + c]; if (!met[v]) { met[v] = 1; next.push(v); } } };
      take(s); for (let c = 0; c < 3; c++) if (!next.includes(corners[s * 3 + c])) next.push(corners[s * 3 + c]);
      while (next.length) for (const t of at[next.pop()]) if (!done[t]) take(t);
    }
    // some models have two triangles in the very same place, and the one drawn last shows: those stay in the order they had
    const spot = (t) => [0, 1, 2].map((c) => P.subarray(corners[t * 3 + c] * 3, corners[t * 3 + c] * 3 + 3).join()).sort().join('|'), same = new Map();
    order.forEach((t, i) => { const k = spot(t); if (same.has(k)) same.get(k).push(i); else same.set(k, [i]); });
    for (const slots of same.values()) if (slots.length > 1) { const ts = slots.map((i) => order[i]).sort((a, b) => a - b); slots.forEach((i, n) => { order[i] = ts[n]; }); }
  }
  const from = [], to = new Map(), out = [];
  for (const t of order) for (let c = 0; c < 3; c++) { const v = corners[t * 3 + c]; if (!to.has(v)) { to.set(v, from.length); from.push(v); } out.push(to.get(v)); }
  return { from, corners: out };      // a point no triangle uses is left out
}

export function smallModels(glb, inTheirOrder = []) {
  const long = glb.readUInt32LE(12), J = JSON.parse(glb.subarray(20, 20 + long)), body = glb.subarray(28 + long);
  if (J.asset.extras?.small) throw new Error('This file is small already.');
  if (J.skins || J.animations || J.extensionsRequired) throw new Error('Only plain models: no bones, animations or extensions.');
  const get = (i) => {
    const a = J.accessors[i], v = J.bufferViews[a.bufferView], w = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], Kind = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType];
    if (!Kind || !w || a.sparse || a.normalized || (v.byteStride && v.byteStride !== w * Kind.BYTES_PER_ELEMENT)) throw new Error('numbers stored in a way this tool does not know');
    const at = body.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    return new Kind(body.buffer.slice(at, at + a.count * w * Kind.BYTES_PER_ELEMENT));
  };
  const rows = {}, put = (kind, x) => { const r = rows[kind] ??= [[], []], n = x < 0 ? -2 * x - 1 : 2 * x; if (n > 65535) throw new Error('a step too big'); r[0].push(n & 255); r[1].push(n >> 8); };
  const accessors = [], ordered = new Set(inTheirOrder.map((name) => { const o = J.nodes.find((n) => n.name === name); if (!o) throw new Error('no model is called ' + name); return J.meshes[o.mesh]; }));
  for (const mesh of J.meshes) {
    // one grid for the whole model, so that two parts of it still meet
    const lo = [Infinity, Infinity, Infinity], hi = lo.map((x) => -x);
    for (const p of mesh.primitives) get(p.attributes.POSITION).forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); });
    const step = Math.max(...hi.map((h, k) => h - lo[k])) / PLACE || 1;
    for (const p of mesh.primitives) {
      const names = Object.keys(p.attributes); if (p.targets || (p.mode ?? 4) !== 4 || p.indices == null || names.some((n) => !['POSITION', 'NORMAL', 'TEXCOORD_0'].includes(n))) throw new Error(`${mesh.name}: only points, directions and one place on the picture`);
      const P = get(p.attributes.POSITION), { from, corners } = inOrder(get(p.indices), P, J.materials?.[p.material]?.alphaMode === 'BLEND' || ordered.has(mesh));
      const add = (name, kind, type, w, numbers, extras = {}) => {
        const last = Array(w).fill(0); for (const v of from) numbers(v).forEach((x, k) => { put(kind, x - last[k]); last[k] = x; });
        p.attributes[name] = accessors.push({ componentType: 5126, count: from.length, type, ...extras, extras: { kind, ...extras.extras } }) - 1;
      };
      const box = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => from.reduce((m, v) => f(m, P[v * 3 + k]), P[from[0] * 3 + k])));
      if (names.includes('NORMAL')) { const N = get(p.attributes.NORMAL); add('NORMAL', 'normal', 'VEC3', 2, (v) => flat(N[v * 3], N[v * 3 + 1], N[v * 3 + 2])); }
      if (names.includes('TEXCOORD_0')) { const U = get(p.attributes.TEXCOORD_0); add('TEXCOORD_0', 'uv', 'VEC2', 2, (v) => [U[v * 2], U[v * 2 + 1]].map((x) => Math.round(x * UV))); }
      add('POSITION', 'place', 'VEC3', 3, (v) => [0, 1, 2].map((k) => Math.round((P[v * 3 + k] - lo[k]) / step)), { min: box[0], max: box[1], extras: { from: lo, step } });
      let top = 0; for (const v of corners) { put('corner', top - v); if (v === top) top++; }
      p.indices = accessors.push({ componentType: from.length > 65535 ? 5125 : 5123, count: corners.length, type: 'SCALAR', extras: { kind: 'corner' } }) - 1;
    }
  }
  const parts = [], views = []; let size = 0; const lay = (b) => { parts.push(b); size += b.length; return size - b.length; };
  for (const im of J.images ?? []) { const v = J.bufferViews[im.bufferView]; views.push({ buffer: 0, byteOffset: lay(body.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)), byteLength: v.byteLength }); im.bufferView = views.length - 1; }
  const list = Object.entries(rows).map(([kind, r]) => [kind, lay(Buffer.concat(r.map((x) => Buffer.from(x)))), r[0].length]);
  Object.assign(J, { accessors, bufferViews: views, buffers: [{ byteLength: size }] }); J.asset.extras = { small: { v: 1, rows: list } };
  let text = Buffer.from(JSON.stringify(J)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]); lay(Buffer.alloc(-size & 3));
  const head = Buffer.alloc(20), mid = Buffer.alloc(8);
  [0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a].forEach((x, i) => head.writeUInt32LE(x, i * 4)); mid.writeUInt32LE(size, 0); mid.writeUInt32LE(0x4e4942, 4);
  return zlib.gzipSync(Buffer.concat([head, text, mid, ...parts]), { level: 9 });
}

/** the usual .glb again, from a small or a usual one */
export function usualModels(file) {
  const b = file[0] === 0x1f && file[1] === 0x8b ? zlib.gunzipSync(file) : file;
  return Buffer.from(bigModels(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), back = args.includes('--back'), names = args.find((a) => a.startsWith('--order='))?.slice(8).split(',') ?? [], [from, to] = args.filter((a) => !a.startsWith('--'));
  if (!to) { console.log('node tools/small-models.mjs [--back | --order=names] <in.glb> <out.glb>'); process.exit(1); }
  const was = fs.readFileSync(from), now = back ? usualModels(was) : smallModels(was, names);
  fs.writeFileSync(to, now); console.log(`${from}: ${was.length.toLocaleString('en')} bytes, ${to}: ${now.length.toLocaleString('en')}`);
}
