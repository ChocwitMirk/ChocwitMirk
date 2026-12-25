// Makes the library of moves small (L131), or turns it back into a usual .glb for Blender and other programs.
//
//   node tools/small-moves.mjs <in.glb> <out.glb>            small, zipped: less than half
//   node tools/small-moves.mjs --back <in.glb> <out.glb>     the usual file again
//
// Only for assets/characters/leafling/leafling_anims.glb: bones and moves, no model. The turns are stored in steps of 1/16384, and the
// biggest of a turn's four numbers is worked out from the other three. The times stay exactly as they were.
// The tool reads its own file back and stops if a name, bone or time isn't the same. A usual .glb under that name works too.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { loadGameModules } from '../shared/game-modules.mjs';
import { usualModels } from './small-models.mjs';

const { ahead, LEAD } = loadGameModules().modules['app/sim/small-models.js'];
const STEP = 2, CLEAR = 14000;      // of 32767: how fine a turn is stored, and how far from 0 a number has to stay to be worked out
const KIND = { 5126: [Float32Array, 4], 5122: [Int16Array, 2] }, WIDE = { SCALAR: 1, VEC3: 3, VEC4: 4 };

/** a .glb as its text and a way to get at its numbers */
export function open(glb) {
  const long = glb.readUInt32LE(12), J = JSON.parse(glb.subarray(20, 20 + long)), body = glb.subarray(28 + long);
  const get = (i) => {
    const a = J.accessors[i], v = J.bufferViews[a.bufferView], [Kind, size] = KIND[a.componentType] ?? [], w = WIDE[a.type];
    if (!Kind || !w || a.sparse || v.byteStride || (size === 2) !== !!a.normalized) throw new Error('numbers stored in a way this tool does not know');
    const at = body.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    return new Kind(body.buffer.slice(at, at + a.count * w * size));
  };
  return { J, get };
}

export function smallMoves(glb) {
  const { J, get } = open(glb), rows = {}; if (J.asset.extras?.small) throw new Error('This file is small already.');
  if (J.meshes || J.skins || J.images || !J.animations?.length) throw new Error('Only for a library of moves: bones and animations, nothing else.');
  const put = (kind, x) => { const r = rows[kind] ??= [[], []], n = x < 0 ? -2 * x - 1 : 2 * x; if (n > 65535) throw new Error('a step too big: ' + kind); r[0].push(n & 255); r[1].push(n >> 8); };
  const all = { names: [], bones: [], turns: 0, shifts: 0, times: 0, step: STEP, reach: [] }, odd = [];
  for (const a of J.animations) {
    all.names.push(a.name); all.bones.push(a.channels.length);
    if (Object.keys(a).some((k) => !['name', 'channels', 'samplers'].includes(k)) || a.samplers.length !== a.channels.length) throw new Error('a move this tool does not know: ' + a.name);
    a.channels.forEach((c, i) => {
      const s = a.samplers[c.sampler], T = get(s.input), V = get(s.output), n = T.length, turning = c.target.path === 'rotation';
      if (c.sampler !== i || (s.interpolation ?? 'LINEAR') !== 'LINEAR' || !['rotation', 'translation'].includes(c.target.path) || (turning ? !(V instanceof Int16Array) : !(V instanceof Float32Array))) throw new Error('a move this tool does not know: ' + a.name);
      let at = Int32Array.from(T, (x) => Math.round(x * 30)); const plain = T.every((x, k) => x === Math.fround(at[k] / 30) && (!k || at[k] > at[k - 1]));
      if (!plain) { odd.push(...T); at = at.map((_, k) => k); }
      let sent = 7, below = 0;
      if (turning) {
        let best = CLEAR; for (let k = 0; k < 4; k++) { let least = Infinity; for (let j = 0; j < n; j++) { const x = V[j * 4 + k]; least = Math.min(least, x * V[k] < 0 ? 0 : Math.abs(x)); } if (least > best) { best = least; sent = k; below = +(V[k] < 0); } }
        for (let j = 0; j < n; j++) if (Math.abs(Math.hypot(...V.subarray(j * 4, j * 4 + 4)) / 32767 - 1) > 1e-4) throw new Error('a turn that is not whole: ' + a.name);
      }
      put('count', n); put('how', +turning | sent << 1 | below << 4 | +!plain << 5 | c.target.node << 6);
      if (plain) at.forEach((x, k) => put('picture', k ? x - at[k - 1] : x));
      if (turning) {
        for (let k = 0; k < 4; k++) if (k !== sent) {
          const v = Array.from(at, (_, j) => Math.round(V[j * 4 + k] / STEP)); let least = Infinity, how = 0, D;
          LEAD.forEach((_, l) => { const d = v.map((x, j) => x - (j > 1 ? ahead(l, v[j - 1], v[j - 2], at[j] - at[j - 1], at[j - 1] - at[j - 2]) : j ? v[j - 1] : 0)), cost = d.reduce((m, x) => m + Math.log2(1 + 2 * Math.abs(x)), 0); if (cost < least) { least = cost; how = l; D = d; } });
          put('lead', how); D.forEach((d) => put('turn', d));
        }
        all.turns += n;
      } else {
        const by = V.reduce((m, x) => Math.max(m, Math.abs(x)), 0) / 16383 || 1, last = [0, 0, 0]; all.reach.push(by); all.shifts += n;
        V.forEach((x, j) => { const q = Math.round(x / by); put('shift', q - last[j % 3]); last[j % 3] = q; });
      }
      all.times += n;
    });
  }
  const parts = []; let size = 0; const lay = (b) => { parts.push(b, Buffer.alloc(-b.length & 3)); const at = size; size += b.length + 3 & ~3; return at; };
  all.odd = [lay(Buffer.from(Float32Array.from(odd).buffer)), odd.length];
  const list = Object.entries(rows).map(([kind, r]) => [kind, lay(Buffer.concat(r.map((x) => Buffer.from(x)))), r[0].length]), { accessors, bufferViews, animations, ...rest } = J;
  let text = Buffer.from(JSON.stringify({ ...rest, asset: { ...J.asset, extras: { small: { v: 3, rows: list, moves: all } } }, buffers: [{ byteLength: size }] })); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8);
  [0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a].forEach((x, i) => head.writeUInt32LE(x, i * 4)); mid.writeUInt32LE(size, 0); mid.writeUInt32LE(0x4e4942, 4);
  return zlib.gzipSync(Buffer.concat([head, text, mid, ...parts]), { level: 9 });
}

/** How far the moves of two files are from each other (degrees, and the unit of the bones); throws where they have to be the same. */
export function compare(was, now) {
  const A = open(was), B = open(now), out = { turn: 0, shift: 0 }, same = (x, y, what) => { if (JSON.stringify(x) !== JSON.stringify(y)) throw new Error('not the same: ' + what); };
  const rest = ({ accessors, bufferViews, buffers, animations, ...o }) => o; same(rest(A.J), rest(B.J), 'bones'); same(A.J.animations.length, B.J.animations.length, 'moves');
  A.J.animations.forEach((a, m) => {
    const b = B.J.animations[m]; same([a.name, a.channels], [b.name, b.channels], 'the bones of ' + a.name);
    a.samplers.forEach((s, i) => {
      const [t, u, x, y] = [A.get(s.input), B.get(b.samplers[i].input), A.get(s.output), B.get(b.samplers[i].output)]; if (Buffer.compare(Buffer.from(t.buffer), Buffer.from(u.buffer)) || x.length !== y.length) throw new Error('not the same: times of ' + a.name);
      if (x instanceof Float32Array) { x.forEach((v, k) => { out.shift = Math.max(out.shift, Math.abs(v - y[k])); }); return; }
      for (let k = 0; k < x.length; k += 4) { const d = Math.hypot(...[0, 1, 2, 3].map((c) => (x[k + c] - y[k + c]) / 32767)); out.turn = Math.max(out.turn, 4 * Math.asin(d / 2) * 180 / Math.PI); }
    });
  });
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), back = args.includes('--back'), [from, to] = args.filter((a) => !a.startsWith('--'));
  if (!to) { console.log('node tools/small-moves.mjs [--back] <in.glb> <out.glb>'); process.exit(1); }
  let was = fs.readFileSync(from); const long = was.length; if (!back && was[0] === 0x1f) was = zlib.gunzipSync(was);
  const now = back ? usualModels(was) : smallMoves(was);
  if (!back) console.log('furthest off:', compare(was, usualModels(now)));
  fs.writeFileSync(to, now); console.log(`${from}: ${long.toLocaleString('en')} bytes, ${to}: ${now.length.toLocaleString('en')}`);
}
