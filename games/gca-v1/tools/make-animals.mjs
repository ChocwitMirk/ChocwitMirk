// Makes assets/animals/animals.bin: every animal that walks about in GCA V1 (town dogs and cats, the raccoon and the possum, Moonie's
// farm animals). node games/gca-v1/tools/make-animals.mjs [names...]  (names = only make those again)
// An animal is a list of soft shapes melted into one skin, so legs grow out of the body and nothing is stuck on. Each shape has a bone and
// a colour; paint() draws the markings, and eyes, noses, mouths and collars are small shapes of their own. +z ahead, feet at y = 0, metres.
import fs from 'fs'; import zlib from 'zlib'; import path from 'path'; import { fileURLToPath } from 'url';
const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), nrm = a => { const l = len(a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rotM = ([x, y, z]) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return [[c * e, -c * f, d], [a * f + b * e * d, a * e - b * f * d, -b * c], [b * f - a * e * d, b * e + a * f * d, a * c]]; };   // three's XYZ order
const mul = (M, v) => M.map(r => dot(r, v)), mulT = (M, v) => [0, 1, 2].map(i => M[0][i] * v[0] + M[1][i] * v[1] + M[2][i] * v[2]);
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ss(0, 1, x - i), v = ss(0, 1, y - j), w = ss(0, 1, z - k), L = (a, b, t) => a + (b - a) * t, c = (a, b, d) => h3(i + a, j + b, k + d); return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w); };

class Animal {
  constructor(name, o) { Object.assign(this, { name, cell: .01, soft: .03, k: 1, hold: .022, pal: [], info: {} }, o); this.bones = []; this.parts = []; this.bits = []; this.painters = []; this.sg = 1; }
  c(hex) { let i = this.pal.indexOf(hex); if (i < 0) i = this.pal.push(hex) - 1; return i; }
  bone(n, up, x, y, z) { this.bones.push([n, up ? this.bones.findIndex(b => b[0] === up) : -1, x * this.k, y * this.k, z * this.k]); return n; }
  b(n) { const i = this.bones.findIndex(b => b[0] === n); if (i < 0) throw new Error(this.name + ': no bone ' + n); return i; }
  // an egg: half widths, colour, middle, bone. rot = three's Euler angles; soft = how wide it melts into the rest
  e(r, c, at, bone, o = {}) { const k = this.k; this.parts.push({ t: 0, r: r.map(v => v * k), M: rotM(o.rot || [0, 0, 0]), a: at.map(v => v * k), c, bone: this.b(bone), ...o, soft: (o.soft ?? this.soft) * k }); }
  // a rod with a different thickness at each end. flat: [direction, how many times thinner that way]
  r(r0, a, b, r1, c, bone, o = {}) { const k = this.k; this.parts.push({ t: 1, r0: r0 * k, r1: r1 * k, a: a.map(v => v * k), b: b.map(v => v * k), c, bone: this.b(bone), ...o, flat: o.flat && [nrm(o.flat[0]), o.flat[1]], soft: (o.soft ?? this.soft) * k }); }
  chain(P, c, bones, o = {}) { for (let i = 0; i + 1 < P.length; i++) this.r(P[i][3], P[i].slice(0, 3), P[i + 1].slice(0, 3), P[i + 1][3], Array.isArray(c) ? c[i] : c, bones[Math.min(i, bones.length - 1)], o); }
  paint(f) { this.painters.push(f); }
  d1(p, x, y, z) {
    if (!p.t) { const q = mulT(p.M, [x - p.a[0], y - p.a[1], z - p.a[2]]), k0 = Math.hypot(q[0] / p.r[0], q[1] / p.r[1], q[2] / p.r[2]), k1 = Math.hypot(q[0] / p.r[0] ** 2, q[1] / p.r[1] ** 2, q[2] / p.r[2] ** 2); return k1 < 1e-9 ? -Math.min(...p.r) : k0 * (k0 - 1) / k1; }
    let px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2]; const bx = p.b[0] - p.a[0], by = p.b[1] - p.a[1], bz = p.b[2] - p.a[2], l = bx * bx + by * by + bz * bz || 1e-9, t = cl((px * bx + py * by + pz * bz) / l); px -= bx * t; py -= by * t; pz -= bz * t; const R = p.r0 + (p.r1 - p.r0) * t;
    if (p.flat) { const [n, k] = p.flat, s = px * n[0] + py * n[1] + pz * n[2]; px += n[0] * s * (k - 1); py += n[1] * s * (k - 1); pz += n[2] * s * (k - 1); const q = Math.hypot(px, py, pz); return (q - R) / (1 + (k - 1) * Math.abs(s) * k / (q || 1)); }
    return Math.hypot(px, py, pz) - R;
  }
  d(x, y, z) { let m = 1; for (const p of this.parts) { if (p.ghost) continue; const e = this.d1(p, x, y, z), s = p.soft; if (e > m + s) continue; const h = Math.max(s - Math.abs(m - e), 0) / s; m = Math.min(m, e) - h * h * s * .25; } return this.bump ? m - this.bump(x, y, z, m) : m; }
  grad(x, y, z, e = .0015) { return nrm([this.d(x + e, y, z) - this.d(x - e, y, z), this.d(x, y + e, z) - this.d(x, y - e, z), this.d(x, y, z + e) - this.d(x, y, z - e)]); }
  // the nearest place on the skin
  on(p, out = 0) { let q = p.slice(); for (let i = 0; i < 12; i++) { const d = this.d(...q); if (Math.abs(d) < 1e-5) break; const g = this.grad(...q); q = q.map((v, k) => v - g[k] * d * .9); } const g = this.grad(...q); return [q.map((v, k) => v + g[k] * out), g]; }
  // ---- small shapes. f = a colour, or a function of the point on the ball (its own z is the way it looks)
  ball(r, c, at, bone, o = {}) { const S = o.seg || [18, 12], M = rotM(o.rot || [0, 0, 0]), k = this.k, B = { pos: [], nor: [], col: [], idx: [], bone: this.b(bone), gloss: o.gloss ?? 1 }; for (let i = 0; i <= S[1]; i++) for (let j = 0; j <= S[0]; j++) { const u = i / S[1] * Math.PI, q = j / S[0] * TAU, n = [Math.sin(u) * Math.cos(q), Math.sin(u) * Math.sin(q), Math.cos(u)]; B.pos.push(mul(M, n.map((v, a) => v * r[a] * k)).map((v, a) => v + at[a] * k)); B.nor.push(nrm(mul(M, n.map((v, a) => v / r[a])))); B.col.push(typeof c === 'function' ? c(...n, u) : [c, c, 0]); } for (let i = 0; i < S[1]; i++) for (let j = 0; j < S[0]; j++) { const a = i * (S[0] + 1) + j, b = a + S[0] + 1; B.idx.push(a, b, a + 1, b, b + 1, a + 1); } this.bits.push(B); }
  // an eye: white, iris, pupil and two lights. look = [turn out, up]
  eye(s, at, r, iris, o = {}) {
    const W = o.white ?? this.c('#fbfaf6'), K = this.c('#0b0909'), I = iris, R = o.rings || [.5, .62, 1.02, 1.1], rot = [-(o.up ?? .05), s * (o.out ?? .35), 0], rr = [r, r * (o.tall ?? 1.12), r * (o.deep ?? .7)];
    const f = (x, y, z, u) => u < R[0] ? [K, K, 0] : u < R[1] ? [K, I, (u - R[0]) / (R[1] - R[0])] : u < R[2] ? [I, I, 0] : u < R[3] ? [I, K, .8] : [W, W, 0], p = [s * at[0], at[1], at[2]]; this.ball(rr, f, p, o.bone || 'Lids', { rot, seg: [22, 20] });
    const M = rotM(rot), hl = (x, y, q) => this.ball([r * q, r * q, r * q * .5], W, p.map((v, i) => v + mul(M, [x * r, y * r, .66 * rr[2] + .03 * r])[i]), o.bone || 'Lids', { seg: [8, 6], rot }); hl(.3 , .42, .25); hl(-.3, -.36, .12);
  }
  // a drawn line: a thin thread laid on the skin through these points
  line(P, r, c, bone, o = {}) {
    const k = this.k, n = o.n || 18, C = []; for (let i = 0; i <= n; i++) { const t = i / n * (P.length - 1), a = Math.min(P.length - 2, Math.floor(t)), f = t - a, p0 = P[Math.max(0, a - 1)], p1 = P[a], p2 = P[a + 1], p3 = P[Math.min(P.length - 1, a + 2)]; C.push(this.on([0, 1, 2].map(j => k * .5 * (2 * p1[j] + (p2[j] - p0[j]) * f + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * f * f + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * f ** 3)), r * k * (o.up ?? .1))); }
    this.tube(C.map(q => q[0]), C.map(q => q[1]), u => r * k * (o.even ? 1 : .45 + .55 * Math.sin(Math.PI * cl(u, .06, .94)) ** .5), c, bone, o);
  }
  tube(P, N, rad, c, bone, o = {}) { const B = { pos: [], nor: [], col: [], idx: [], bone: this.b(bone), gloss: o.gloss ?? .6 }, m = P.length, S = o.sides || 6, T = P.map((p, i) => nrm(o.loop ? sub(P[(i + 1) % (m - 1)], P[(i - 1 + m - 1) % (m - 1)]) : sub(P[Math.min(m - 1, i + 1)], P[Math.max(0, i - 1)]))); P.forEach((p, i) => { const n = nrm(sub(N[i], T[i].map(v => v * dot(N[i], T[i])))), b = cross(T[i], n), r = rad(i / (m - 1)); for (let j = 0; j <= S; j++) { const q = j / S * TAU, w = o.wide || 1, v = [0, 1, 2].map(a => n[a] * Math.cos(q) + b[a] * Math.sin(q)); B.pos.push([0, 1, 2].map(a => p[a] + n[a] * Math.cos(q) * r + b[a] * Math.sin(q) * r * w)); B.nor.push(nrm(v)); B.col.push([c, c, 0]); } }); for (let i = 0; i + 1 < m; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, d = a + S + 1; B.idx.push(a, a + 1, d, d, a + 1, d + 1); } this.bits.push(B); }
  // a collar: a band lying on the neck. at = the middle of the ring, tip = how it leans forward
  collar(at, tip, r, c, bone, o = {}) { const k = this.k, P = [], N = [], n = 40; for (let i = 0; i <= n; i++) { const q = i / n * TAU, v = [Math.sin(q), Math.cos(q) * -Math.sin(tip), Math.cos(q) * Math.cos(tip)]; let t = .01; while (t < .6 && this.d(...at.map((a, j) => a * k + v[j] * t)) < 0) t += .001; P.push(at.map((a, j) => a * k + v[j] * (t + (o.out ?? .001)))); N.push(v); } this.tube(P, N, () => r * k, c, bone, { loop: 1, sides: 8, wide: o.wide ?? 2.2, gloss: .5 }); return P[0]; }

  build() {
    const c = this.cell * this.k, lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of this.parts) for (const q of p.t ? [p.a, p.b] : [p.a]) for (let i = 0; i < 3; i++) { const R = (p.t ? Math.max(p.r0, p.r1) : Math.max(...p.r)) + c * 2 + p.soft * .3; lo[i] = Math.min(lo[i], q[i] - R); hi[i] = Math.max(hi[i], q[i] + R); }
    lo[0] = -Math.max(-lo[0], hi[0]); lo[0] = -Math.ceil(-lo[0] / c - .5) * c - c / 2; hi[0] = -lo[0];
    const [nx, ny, nz] = lo.map((v, i) => Math.round((hi[i] - v) / c) + 2), at = (i, j, k) => i + nx * (j + ny * k), f = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[at(i, j, k)] = this.d(lo[0] + i * c, lo[1] + j * c, lo[2] + k * c);
    const V = { pos: [], nor: [], col: [], ao: [], gl: [], J: [], W: [] }, idx = [], q8 = new Float32Array(8);
    const push = (p, n, col, ao, gl, j, w) => { V.pos.push(p); V.nor.push(n); V.col.push(col); V.ao.push(ao); V.gl.push(gl); V.J.push(j); V.W.push(w); return V.pos.length - 1; };
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let mask = 0; for (let n = 0; n < 8; n++) { q8[n] = f[at(i + (n & 1), j + (n >> 1 & 1), k + (n >> 2))]; if (q8[n] < 0) mask |= 1 << n; } if (!mask || mask === 255) continue;
      let x = 0, y = 0, z = 0, w = 0; for (let n = 0; n < 8; n++) for (const b of [1, 2, 4]) { const m = n | b; if (m === n || (q8[n] < 0) === (q8[m] < 0)) continue; const t = q8[n] / (q8[n] - q8[m]); x += (n & 1) + (b === 1 ? t : 0); y += (n >> 1 & 1) + (b === 2 ? t : 0); z += (n >> 2) + (b === 4 ? t : 0); w++; }
      let p = [lo[0] + (i + x / w) * c, lo[1] + (j + y / w) * c, lo[2] + (k + z / w) * c]; { const d = this.d(...p), g = this.grad(...p); p = p.map((v, a) => v - g[a] * cl(d, -c * .4, c * .4)); }
      const n = this.grad(...p), D = this.parts.map(q => this.d1(q, ...p)), dm = Math.min(...D.filter((_, i) => !this.parts[i].ghost));
      // colour: whose shape this is, with a soft edge as wide as the grid
      const near = new Map(); D.forEach((d, i) => { const q = this.parts[i]; if (q.c == null) return; const v = Math.exp(-(d - dm - (q.over || 0) * this.k) / (c * .45)); near.set(q.c, (near.get(q.c) || 0) + v); });
      let sum = 0; for (const v of near.values()) sum += v; for (const [a, v] of near) near.set(a, v / sum);
      const lay = (col, t) => { t = cl(t); if (t <= 0) return; for (const [a, v] of near) near.set(a, v * (1 - t)); near.set(col, (near.get(col) || 0) + t); }, P = p.map(v => v / this.k), E = c / this.k * .62, edge = d => ss(-E, E, d), part = D.indexOf(Math.min(...D)); for (const g of this.painters) g({ p: P, x: Math.abs(P[0]), y: P[1], z: P[2], n, lay, edge, tag: this.parts[part].tag || '', part: this.parts[part] });
      const two = [...near].sort((a, b) => b[1] - a[1]).slice(0, 2); if (two.length < 2) two.push([two[0][0], 0]); if (two[0][0] > two[1][0]) two.reverse(); const col = [two[0][0], two[1][0], two[1][1] / (two[0][1] + two[1][1] || 1)];
      // bones
      const H = new Map(); D.forEach((d, i) => { const q = this.parts[i]; H.set(q.bone, (H.get(q.bone) || 0) + Math.exp(-(d - dm) / (this.hold * this.k * (q.stiff || 1)))); }); const four = [...H].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = four.reduce((s, e) => s + e[1], 0); while (four.length < 4) four.push([0, 0]);
      let ao = 1; for (const [o, s] of [[.02, .35], [.06, .4]]) { const q = o * this.k, e = this.d(...p.map((v, a) => v + n[a] * q)) / q; ao -= s * (1 - cl(e)); }
      id[at(i, j, k)] = push(p, n, col, cl(ao, .35, 1), 0, four.map(e => e[0]), four.map(e => e[1] / tot));
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = f[at(i, j, k)] < 0; for (const [o, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) { if ((f[at(i + o[0], j + o[1], k + o[2])] < 0) === a) continue; const q = (s, t) => id[at(i - u[0] * s - v[0] * t, j - u[1] * s - v[1] * t, k - u[2] * s - v[2] * t)], A = q(1, 1), B = q(0, 1), C = q(0, 0), D = q(1, 0); if (a) idx.push(A, B, C, A, C, D); else idx.push(A, C, B, A, D, C); } }
    for (const B of this.bits) { const o = V.pos.length; B.pos.forEach((p, i) => push(p, B.nor[i], B.col[i], 1, B.gloss, [B.bone, 0, 0, 0], [1, 0, 0, 0])); for (const i of B.idx) idx.push(o + i); }
    if (V.pos.length > 65535) throw new Error(this.name + ': too many points ' + V.pos.length); return { V, idx };
  }
}
export { Animal, TAU, cl, ss, noise, h3, rotM, mul };

const both = f => { f(1); f(-1); };
const LIST = {}, ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ['town', 'farm']) Object.assign(LIST, (await import('./animals-' + f + '.mjs')).default({ Animal, TAU, cl, ss, noise, h3, both }));
// each animal in a process of its own, as many at once as there are processors
const one = process.env.ONE;
if (!one) {
  const { spawn } = await import('child_process'), os = await import('os'), want = process.argv.slice(2), names = Object.keys(LIST).filter(n => !want.length || want.includes(n)), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'animals-')), left = names.slice();
  await Promise.all(Array.from({ length: os.cpus().length }, async () => { for (let n; n = left.shift();) await new Promise((ok, no) => spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, ONE: n, TMP_OUT: path.join(tmp, n) }, stdio: 'inherit' }).on('exit', c => c ? no(new Error(n)) : ok())); }));
  const to = process.env.OUT || path.join(ROOT, '../assets/animals/animals.bin'), old = {}; if (want.length && fs.existsSync(to)) { const b = zlib.gunzipSync(fs.readFileSync(to)), n = b.readUInt32LE(0), H = JSON.parse(b.subarray(4, 4 + n)); for (const a of H) old[a.name] = [a, b.subarray(4 + n + a.p, 4 + n + a.p + a.size)]; }
  const head = [], out = []; let at = 0; for (const n of Object.keys(LIST)) { let e = old[n]; if (names.includes(n)) { const b = fs.readFileSync(path.join(tmp, n)), l = b.readUInt32LE(0); e = [JSON.parse(b.subarray(4, 4 + l)), b.subarray(4 + l)]; } if (!e) continue; const d = at - e[0].p; for (const k of ['p', 'm', 'c', 'j', 'w', 'x']) e[0][k] += d; head.push(e[0]); out.push(e[1]); at += e[1].length; }
  const j = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc(-(j.length + 4) & 3, 32), h = Buffer.alloc(4); h.writeUInt32LE(j.length + pad.length); const all = zlib.gzipSync(Buffer.concat([h, j, pad, ...out]), { level: 9 }); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, all); fs.rmSync(tmp, { recursive: true }); console.log(to, (all.length / 1e6).toFixed(2), 'MB'); process.exit(0);
}
const only = [one], head = [], out = []; let at = 0; 
// numbers are stored as steps from the point before, one column at a time, low bytes apart from high ones: half the size once zipped
const put = (a, cols) => { const n = a.length / cols, w = a.BYTES_PER_ELEMENT, b = Buffer.alloc(a.byteLength); let q = 0; for (let c = 0; c < cols; c++) { let was = 0; for (let i = 0; i < n; i++) { const v = a[i * cols + c], d = v - was & (w === 2 ? 65535 : 255); was = v; b[q + i] = d & 255; if (w === 2) b[q + n + i] = d >> 8; } q += n * w; } const o = at; out.push(b); at += b.length; const pad = -at & 3; if (pad) { out.push(Buffer.alloc(pad)); at += pad; } return o; };
for (const [name, make] of Object.entries(LIST)) {
  if (only.length && !only.includes(name)) continue; const t = Date.now(), A = make(name), { V, idx } = A.build(), n = V.pos.length; let m = 0; for (const p of V.pos) for (const v of p) m = Math.max(m, Math.abs(v)); const k = m / 32767;
  const P = new Int16Array(n * 4), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { V.pos[i].forEach((v, a) => P[i * 4 + a] = Math.round(v / k)); V.nor[i].forEach((v, a) => N[i * 4 + a] = Math.round(v * 127)); N[i * 4 + 3] = Math.round(V.gl[i] * 127); C.set([V.col[i][0], V.col[i][1], Math.round(V.col[i][2] * 255), Math.round(V.ao[i] * 255)], i * 4); J.set(V.J[i], i * 4); let s = 0; const w = V.W[i].map(v => Math.round(v * 255)); w.forEach(v => s += v); w[0] += 255 - s; W.set(w, i * 4); }
  head.push({ name, n, i: idx.length, k, p: put(P.filter((_, i) => i % 4 < 3), 3), m: put(N, 4), c: put(C, 4), j: put(J, 4), w: put(W, 4), x: put(new Uint16Array(idx), 1), pal: A.pal, bones: A.bones.map(b => [b[0], b[1], ...b.slice(2).map(v => +v.toFixed(5))]), ...A.info }); console.log(name, n, 'points', idx.length / 3, 'triangles', Date.now() - t, 'ms');
}
{ const a = head[0]; a.size = at; const j = Buffer.from(JSON.stringify(a)), h = Buffer.alloc(4); h.writeUInt32LE(j.length); fs.writeFileSync(process.env.TMP_OUT, Buffer.concat([h, j, ...out])); }
