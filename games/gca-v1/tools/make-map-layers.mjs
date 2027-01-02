// v1.0.304: finds the walls and floors of a match map that lie in exactly the same place as another one, so the game can draw them in a fixed order
// (gcaLayers in index.html). Without it the graphics card picks another winner for every spot and every step: the textures flash.
//   node tools/make-map-layers.mjs assets/maps/nuketown.glb ...   writes assets/maps/nuketown.layers.json beside it
// needs: npm i @gltf-transform/core @gltf-transform/extensions meshoptimizer. Run it again after remaking a map's GLB (it names triangle numbers).
// The file: { mesh name: [skip, run, layer, skip, run, layer ...] } counted in triangles. Every triangle named here loses to what lies in the same
// place when it is seen from behind; the one with the higher layer wins when both face the same way.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer'; import fs from 'fs';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const GAP = .003, MIN = .002;
for (const file of process.argv.slice(2)) {
  const doc = await io.read(file), P = [], U = [], C = [], meshOf = [], triOf = [], comp = [], meshes = []; let base = 0; const up = [], root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (const node of doc.getRoot().listNodes()) { const me = node.getMesh(); if (!me) continue; if (me.listPrimitives().length > 1) throw new Error('more than one part in ' + node.getName());
    const p = me.listPrimitives()[0], A = p.getAttribute('POSITION'), T = p.getAttribute('TEXCOORD_0'), K = p.getAttribute('COLOR_0'), I = p.getIndices().getArray(), M = node.getWorldMatrix(), mt = p.getMaterial(), id = meshes.length, v = [], W = [], uv = [], co = [];
    meshes.push({ name: node.getName(), n: I.length / 3, mat: mt, map: mt && mt.getBaseColorTexture(), tint: mt ? mt.getBaseColorFactor().join() : '', clear: mt && mt.getAlphaMode() === 'BLEND' });
    for (let i = 0; i < A.getCount(); i++) { A.getElement(i, v); W.push([0, 1, 2].map(k => M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2] + M[12 + k])); if (T) uv.push(T.getElement(i, []).slice(0, 2)); co.push(K ? K.getElement(i, []).slice(0, 3) : [1, 1, 1]); up.push(base + i); }
    for (let t = 0; t < I.length; t += 3) { const q = [I[t], I[t + 1], I[t + 2]]; for (const i of q) { P.push(...W[i]); U.push(...(uv[i] || [0, 0])); C.push(...co[i]); } meshOf.push(id); triOf.push(t / 3); comp.push(q.map(i => base + i)); }
    base += A.getCount(); }
  const N = meshOf.length, nr = new Float64Array(N * 4), planes = new Map();
  for (let t = 0; t < N; t++) { const o = t * 9, a = [3, 4, 5].map(i => P[o + i] - P[o + i - 3]), b = [6, 7, 8].map(i => P[o + i] - P[o + i - 6]); let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n); if (l < MIN * 2 || meshes[meshOf[t]].clear) continue; n = n.map(x => x / l);
    nr.set([...n, n[0] * P[o] + n[1] * P[o + 1] + n[2] * P[o + 2]], t * 4); const s = n[Math.abs(n[0]) > .01 ? 0 : Math.abs(n[1]) > .01 ? 1 : 2] < 0 ? -1 : 1, k = n.map(x => Math.round(x * s * 100)).join() + ','; const d = nr[t * 4 + 3] * s / .02;
    for (const e of new Set([Math.round(d - .2), Math.round(d + .2)])) { let L = planes.get(k + e); if (!L) planes.set(k + e, L = []); L.push(t); } }
  const clip = (Q, a, b) => { const nx = a[1] - b[1], ny = b[0] - a[0], r = []; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length], e = (p[0] - a[0]) * nx + (p[1] - a[1]) * ny, f = (q[0] - a[0]) * nx + (q[1] - a[1]) * ny; if (e >= 0) r.push(p); if (e >= 0 !== f >= 0) { const s = e / (e - f); r.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); } } return r; };
  const area2 = Q => { let s = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; s += a[0] * b[1] - a[1] * b[0]; } return s / 2; };
  const same = [], flag = new Map(), seen = new Set();
  function pair(s, t, ax) {
    const key = s < t ? s * N + t : t * N + s; if (seen.has(key)) return; const ms = meshes[meshOf[s]], mt = meshes[meshOf[t]], n = nr.subarray(s * 4, s * 4 + 4), m = nr.subarray(t * 4, t * 4 + 4), u = ax === 0 ? [1, 2] : ax === 1 ? [2, 0] : [0, 1], T = o => [0, 3, 6].map(i => [P[o * 9 + i + u[0]], P[o * 9 + i + u[1]]]); let A = T(s), B = T(t); if (area2(B) < 0) B.reverse(); let Q = A; for (let i = 0; i < 3 && Q.length; i++) Q = clip(Q, B[i], B[(i + 1) % 3]);
    if (Q.length < 3 || Math.abs(area2(Q)) / Math.abs(n[ax]) < MIN) return; const c = [0, 1].map(k => Q.reduce((a, p) => a + p[k], 0) / Q.length), z = q => (q[3] - q[u[0]] * c[0] - q[u[1]] * c[1]) / q[ax], zs = z(n), zt = z(m); if (Math.abs(zs - zt) * Math.abs(n[ax]) > GAP) return; seen.add(key);
    // the same picture in both: nobody can see which one wins
    if (ms.mat === mt.mat) { const at = o => { const q = T(o), d = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]), a = ((c[0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (c[1] - q[0][1])) / d, b = ((q[1][0] - q[0][0]) * (c[1] - q[0][1]) - (c[0] - q[0][0]) * (q[1][1] - q[0][1])) / d, mix = (L, w, k) => L[o * 3 * w + k] * (1 - a - b) + L[(o * 3 + 1) * w + k] * a + L[(o * 3 + 2) * w + k] * b; return { uv: [0, 1].map(k => mix(U, 2, k)), c: [0, 1, 2].map(k => mix(C, 3, k)) }; }, a = at(s), b = at(t);
      if ((!ms.map || [0, 1].every(k => { const e = Math.abs(a.uv[k] - b.uv[k]) % 1; return Math.min(e, 1 - e) < .004; })) && a.c.every((x, k) => Math.abs(x - b.c[k]) < .03)) return; }
    const dir = n[0] * m[0] + n[1] * m[1] + n[2] * m[2]; for (const q of [s, t]) if (!flag.has(q)) flag.set(q, 0);
    if (dir > 0) { const h = (zs - zt) * Math.sign(n[ax]) * Math.abs(n[ax]); same.push([s, t, Math.abs(h) > .0004 ? Math.sign(h) : 0]); }
  }
  for (const L of planes.values()) { if (L.length < 2) continue; const n = nr.subarray(L[0] * 4, L[0] * 4 + 3), ax = [0, 1, 2].reduce((a, k) => Math.abs(n[k]) > Math.abs(n[a]) ? k : a, 0), u = ax === 0 ? 1 : 0, w = ax === 2 ? 1 : 2, B = L.map(t => { const o = t * 9, e = k => [P[o + k], P[o + 3 + k], P[o + 6 + k]]; return [Math.min(...e(u)), Math.max(...e(u)), Math.min(...e(w)), Math.max(...e(w)), t]; }).sort((a, b) => a[0] - b[0]);
    let act = []; for (const x of B) { act = act.filter(y => y[1] > x[0] + 1e-4); for (const y of act) if (y[2] < x[3] - 1e-4 && x[2] < y[3] - 1e-4) pair(y[4], x[4], ax); act.push(x); } }
  // which of two lies on top: the smaller thing (a sign on a wall, a path on a field). A thing = flat triangles that hang together
  const plane = new Map(), big = new Map(), up2 = Array.from({ length: N }, (_, i) => i); for (let t = 0; t < N; t++) { if (!nr[t * 4] && !nr[t * 4 + 1] && !nr[t * 4 + 2]) continue; const k = [0, 1, 2].map(i => Math.round(nr[t * 4 + i] * 50)).join(); for (const v of comp[t]) { const q = v + ':' + k; if (plane.has(q)) { const a = root2(plane.get(q)), b = root2(t); if (a !== b) up2[b] = a; } else plane.set(q, t); } }
  function root2(i) { while (up2[i] !== i) i = up2[i] = up2[up2[i]]; return i; }
  for (let t = 0; t < N; t++) { const o = t * 9, a = [3, 4, 5].map(i => P[o + i] - P[o + i - 3]), b = [6, 7, 8].map(i => P[o + i] - P[o + i - 6]), r = root2(t); big.set(r, (big.get(r) || 0) + Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2); }
  const under = new Map(), less = (s, t) => { const a = root2(s), b = root2(t), x = big.get(a), y = big.get(b); return Math.abs(x - y) > .01 * Math.max(x, y) ? x < y : a !== b ? a > b : s > t; };   // s lies on t
  const rank = new Map(); for (const [s, t, h] of same) { const on = h ? h > 0 : less(s, t), [a, b] = on ? [s, t] : [t, s]; if (!under.has(a)) under.set(a, []); under.get(a).push(b); }
  const level = (t, deep = 0) => { if (rank.has(t)) return rank.get(t); rank.set(t, 0); let r = 0; if (deep < 40) for (const b of under.get(t) || []) r = Math.max(r, level(b, deep + 1) + 1); r = Math.min(r, 6); rank.set(t, r); return r; }; for (const t of under.keys()) flag.set(t, level(t));
  const out = {}, per = new Map(); for (const [t, l] of flag) { const m = meshOf[t]; if (!per.has(m)) per.set(m, []); per.get(m).push([triOf[t], l]); }
  for (const [m, L] of per) { L.sort((a, b) => a[0] - b[0]); const r = []; let at = 0; for (let i = 0; i < L.length;) { let j = i; while (j + 1 < L.length && L[j + 1][0] === L[j][0] + 1 && L[j + 1][1] === L[i][1]) j++; r.push(L[i][0] - at, j - i + 1, L[i][1]); at = L[j][0] + 1; i = j + 1; } out[meshes[m].name] = r; }
  const to = file.replace(/\.glb$/, '.layers.json'), txt = JSON.stringify(out); if (flag.size) fs.writeFileSync(to, txt); console.log(file, N, 'triangles,', flag.size, 'sorted, layers up to', Math.max(0, ...flag.values()), (txt.length / 1e3).toFixed(0) + ' kB');
}
