// Core: course path, geometry batching, wind visuals, the bag model, and sound.
// Everything in a level is placed in course space: s = metres along the course,
// x = metres right of centre, y = metres above the floor. The path bends that into 3D.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function keyed(keys, s, ease) {
  if (s <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (s < keys[i][0]) {
    const a = keys[i - 1], b = keys[i]; let t = (s - a[0]) / (b[0] - a[0]);
    return lerp(a[1], b[1], ease ? smooth(t) : t);
  }
  return keys[keys.length - 1][1];
}

class Path {
  constructor(turns, heights, len) {
    this.s0 = -80; this.n = len + 300; this.pt = [];
    let x = 0, z = 0, th = 0;
    for (let i = 0; i < this.n; i++) {
      const s = this.s0 + i;
      this.pt.push([x, keyed(heights, s, true), z, th]);
      th += keyed(turns, s); x -= Math.sin(th); z -= Math.cos(th);
    }
  }
  at(s, x, y, out) { // world position; returns heading
    const f = clamp(s - this.s0, 0, this.n - 1.001), i = f | 0, t = f - i, a = this.pt[i], b = this.pt[i + 1];
    const th = lerp(a[3], b[3], t);
    out.set(lerp(a[0], b[0], t) + Math.cos(th) * x, lerp(a[1], b[1], t) + y, lerp(a[2], b[2], t) - Math.sin(th) * x);
    return th;
  }
}
const FLAT = { at(s, x, y, out) { out.set(x, y, -s); return 0; } };

// ---------- geometry batching: many coloured primitives merged into a few meshes ----------
const PRIM = (() => {
  const g = {}, put = (k, geo, wrap) => { geo = geo.index ? geo.toNonIndexed() : geo; g[k] = { p: geo.attributes.position.array, n: geo.attributes.normal.array, uv: geo.attributes.uv && geo.attributes.uv.array, wrap }; };
  const soft = geo => { // average normals of coincident points
    geo = geo.index ? geo.toNonIndexed() : geo; geo.computeVertexNormals(); const p = geo.attributes.position, n = geo.attributes.normal, m = {}, key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 500)).join();
    for (let i = 0; i < p.count; i++) { const a = m[key(i)] || (m[key(i)] = [0, 0, 0]); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
    for (let i = 0; i < p.count; i++) { const a = m[key(i)], l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return geo;
  };
  const rounded = r => { const geo = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4), p = geo.attributes.position, n = geo.attributes.normal, c = .5 - r, lv = [-.5, -.5 + r * .45, 0, .5 - r * .45, .5]; for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)].map(v => lv[Math.round((v + .5) * 4)]), q = a.map(v => clamp(v, -c, c)), d = a.map((v, j) => v - q[j]), l = Math.hypot(...d); if (l > 1e-6) { p.setXYZ(i, ...q.map((v, j) => v + d[j] / l * r)); n.setXYZ(i, ...d.map(v => v / l)); } } return geo.translate(0, .5, 0); };
  const extrude = (pts, bev) => { const s = new THREE.Shape(pts.map(a => new THREE.Vector2(a[0], a[1]))); return soft(new THREE.ExtrudeGeometry(s, { depth: 1 - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .6, bevelOffset: -bev * .6, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -.5 + bev).rotateY(Math.PI / 2)); };
  const arch = (cx, r, y0) => { const a = []; for (let i = 0; i <= 6; i++) { const t = Math.PI - i / 6 * Math.PI; a.push([cx - Math.cos(t) * r * -1, y0 + Math.sin(t) * r]); } return a; };
  put('box', new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)); put('rbox', rounded(.1)); put('soft', rounded(.26));
  put('cyl', new THREE.CylinderGeometry(.5, .5, 1, 14).translate(0, .5, 0), 1); put('taper', new THREE.CylinderGeometry(.32, .5, 1, 10).translate(0, .5, 0), 1); put('flare', new THREE.CylinderGeometry(.5, .36, 1, 14).translate(0, .5, 0), 1);
  put('cone', new THREE.ConeGeometry(.5, 1, 14).translate(0, .5, 0), 1); put('ball', new THREE.IcosahedronGeometry(.5, 2)); put('dot', new THREE.IcosahedronGeometry(.5, 1)); put('bead', new THREE.IcosahedronGeometry(.5, 0)); put('cap', new THREE.CapsuleGeometry(.5, 1, 2, 7).scale(1, .5, 1).translate(0, .5, 0), 1);
  const rock = new THREE.IcosahedronGeometry(.5, 2), rp = rock.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = 1 + .13 * Math.sin(x * 9 + y * 5) * Math.sin(z * 8 - y * 4) + .07 * Math.sin(x * 21 + z * 17) * Math.sin(y * 19); rp.setXYZ(i, x * k, y * k, z * k); } put('blob', soft(rock));
  put('quad', new THREE.PlaneGeometry(1, 1).translate(0, .5, 0)); put('ring', new THREE.TorusGeometry(.5, .06, 8, 28).rotateX(Math.PI / 2)); put('band', new THREE.TorusGeometry(.5, .06, 5, 16).rotateX(Math.PI / 2));
  // car body seen from the side: x forward, y up, extruded across the width
  put('carbody', extrude([[-2.15, .32], [-2.2, .72], [-2.05, .92], [-1.1, .98], [1.0, .95], [1.95, .8], [2.16, .62], [2.15, .3], [1.75, .26], ...arch(1.35, .4, .26).reverse(), [.9, .24], [-.9, .24], ...arch(-1.35, .4, .26).reverse(), [-1.8, .28]], .08));
  put('cabin', extrude([[-1.45, .9], [-1.0, 1.42], [-.7, 1.48], [.35, 1.48], [.6, 1.42], [1.15, .9]], .09));
  return g;
})();
const colorCache = {};
const lin = hex => colorCache[hex] || (colorCache[hex] = new THREE.Color(hex));

class Builder {
  // later: keep a list of what to place and turn it into geometry piece by piece as the bag gets near
  constructor(path, later) { Object.assign(this, { path, later, o: 0, m: 1, lo: -1e9, hi: 1e9, jobs: {}, built: {}, cur: null }); this.chunks = {}; this._m = new THREE.Matrix4(); this._l = new THREE.Matrix4(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._u = new Float32Array(3); this.R = rng(91); }
  chunk(layer, s) { const k = layer + '|' + Math.floor(s / 45); return this.chunks[k] || (this.chunks[k] = { layer, p: [], n: [], c: [], t: [], u: [], s: [] }); }
  // o: ry, rx, rz rotation; l material (main | scn: no shadow | fine: close-up detail | glow | sign | signglow | halo | water); t surface name;
  // g bottom shade (0..1); e glow strength; uv [u0,v0,u1,v1] on a picture sheet
  add(kind, s, x, y, w, h, d, color, o = {}) {
    if (this.later) {
      if (s < this.lo || s >= this.hi) return; if (this.m < 0 && (o.ry || o.rz)) o = { ...o, ry: -(o.ry || 0), rz: -(o.rz || 0) };
      return this.queue(s + this.o, 'add', [kind, s + this.o, x * this.m, y, w, h, d, color, o]);
    }
    if (kind === 'leaf') return this.leaves(s, x, y, w, h, d, color, o); if (kind === 'pine') return this.boughs(s, x, y, w, h, color, o); if (kind === 'tuft') return this.tuft(s, x, y, w, h, color, o);
    // small things get simpler shapes
    if (kind === 'dot' && w < .2) kind = 'bead'; if (kind === 'ring' && w < 1.6) kind = 'band'; if (kind === 'rbox' && Math.min(w, h, d) < .1) kind = 'box';
    const th = this.path.at(s, x, y, this._v), m = this._m, l = this._l;
    m.makeRotationY(th + (o.ry || 0)); m.setPosition(this._v);
    if (o.rx || o.rz) { l.makeRotationFromEuler(this._e.set(o.rx || 0, 0, o.rz || 0)); m.multiply(l); }
    l.makeScale(w, h, d); m.multiply(l);
    const e = m.elements, src = PRIM[kind], P = src.p, N = src.n, layer = o.l || 'main', c = lin(color), ch = this.chunk(layer, s), g = o.g === undefined ? 1 : o.g, k0 = layer === 'glow' ? (o.e || 1.7) : 1;
    const sn = o.t || COLOR_SURF[color] || 'paint', id = SURF_ID[sn], tile = 1 / SURF[sn][1], grain = sn === 'wood', aw = Math.abs(w), ah = Math.abs(h), ad = Math.abs(d), off = (s * .37 + x * .61) % 1, pic = o.uv, wantUv = layer === 'halo' || pic, solid = layer === 'main' || layer === 'scn' || layer === 'fine';
    for (let i = 0; i < P.length; i += 3) {
      const a = P[i], b = P[i + 1], q = P[i + 2];
      ch.p.push(e[0] * a + e[4] * b + e[8] * q + e[12], e[1] * a + e[5] * b + e[9] * q + e[13], e[2] * a + e[6] * b + e[10] * q + e[14]);
      const u = N[i] / (w * w), v = N[i + 1] / (h * h), t = N[i + 2] / (d * d);
      const nx = e[0] * u + e[4] * v + e[8] * t, ny = e[1] * u + e[5] * v + e[9] * t, nz = e[2] * u + e[6] * v + e[10] * t, r = 1 / (Math.hypot(nx, ny, nz) || 1);
      ch.n.push(nx * r, ny * r, nz * r);
      const k = lerp(g, 1, clamp(b, 0, 1)) * k0; ch.c.push(c.r * k, c.g * k, c.b * k);
      if (wantUv) { const U = src.uv[i / 3 * 2], V = src.uv[i / 3 * 2 + 1]; pic ? ch.u.push(lerp(pic[0], pic[2], U), lerp(pic[1], pic[3], V)) : ch.u.push(U, V); }
      if (solid) { // box-mapped texture coordinates, in metres
        let U, V; const j = i - i % 9, fx = Math.abs(N[j]) / aw, fy = Math.abs(N[j + 1]) / ah, fz = Math.abs(N[j + 2]) / ad;
        if (src.wrap && fy < Math.max(fx, fz) * 2 + 1e-6 && fy * ah < .9) { let an = Math.atan2(q, a); const a0 = Math.atan2((P[j + 2] + P[j + 5] + P[j + 8]) / 3, (P[j] + P[j + 3] + P[j + 6]) / 3); if (Math.hypot(a, q) < 1e-4) an = a0; while (an - a0 > Math.PI) an -= TAU; while (an - a0 < -Math.PI) an += TAU; U = an * (aw + ad) * .25; V = b * ah; if (grain) [U, V] = [V, U]; }
        else if (fy >= fx && fy >= fz) { U = a * aw; V = q * ad; if (grain && ad > aw) [U, V] = [V, U]; } else { const f = fx > fz; U = f ? q * ad : a * aw; V = b * ah; if (grain && ah > (f ? ad : aw)) [U, V] = [V, U]; }
        ch.t.push(U * tile + off, V * tile + (grain ? off * 7 : 0), id, y > 40 ? 9 : y + (b < 0 || kind === 'ball' || kind === 'blob' || kind === 'dot' ? b + .5 : b) * (o.rx || o.rz ? .5 : 1) * ah);
      }
    }
  }
  box(...a) { this.add('box', ...a); }
  queue(s, fn, a) { const k = Math.floor(s / 45); (this.jobs[k] || (this.jobs[k] = [])).push(fn, a); }
  stream(root, s, ms) {
    const a = Math.floor((s - 60) / 45), z = Math.floor((s + (ms === Infinity ? 260 : 400)) / 45), t0 = performance.now(), over = () => performance.now() - t0 > ms;
    for (const k in this.built) if (k < a - 4 || k > z + 2) { const g = this.built[k]; root.remove(g); g.traverse(o => o.geometry && o.geometry.dispose()); delete this.built[k]; }
    for (let k = a; k <= z; k++) {
      if (this.built[k] || !this.jobs[k]) continue; if (!this.cur || this.cur.k !== k) { this.cur = { k, i: 0, g: new THREE.Group() }; this.chunks = {}; }
      const J = this.jobs[k], c = this.cur; this.later = false;
      while (c.i < J.length) { this[J[c.i]](...J[c.i + 1]); c.i += 2; if (!(c.i & 30) && over()) break; }
      this.later = true; if (c.i < J.length) return false;
      for (const n in this.chunks) { this.mesh(n, c.g); delete this.chunks[n]; if (over()) break; }
      if (Object.keys(this.chunks).length) return false; root.add(c.g); this.built[k] = c.g; this.cur = null; if (over()) return false;
    }
    return true;
  }
  card(ch, c, ax, up, nrm, uv, col, sway, ph, dark = 1) { // one leafy card: c is the base centre, ax half-width vector, up full-height vector
    const [cx, cy, cz] = c, [x, y, z] = ax, [a, b, d] = up;
    for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { ch.p.push(cx + x * i + a * j, cy + y * i + b * j, cz + z * i + d * j); ch.n.push(nrm[0], nrm[1], nrm[2]); const k = j ? 1 : dark; ch.c.push(col[0] * k, col[1] * k, col[2] * k); ch.u.push(uv[0] + (i + 1) * .25, uv[1] + j * .5); ch.s.push(sway * (uv === LEAF.broad ? 1 : j), ph); }
  }
  leaves(s, x, y, w, h, d, color, o) { // a rounded clump of leaf cards around a dark core
    const R = this.R, c = lin(color), n = o.n || 15; this.path.at(s, x, y, this._v); const { x: X, y: Y, z: Z } = this._v, ch = this.chunk(o.l === 'scn' ? 'farleaf' : 'leaf', s);
    for (let i = 0; i < n; i++) {
      const v = 1 - 2 * (i + .5) / n, a = i * 2.4 + R() * .6, q = Math.sqrt(1 - v * v), N = [q * Math.cos(a), v, q * Math.sin(a)], sz = (w + h) * .5 * (.36 + R() * .1), px = X + N[0] * w * .33, py = Y + N[1] * h * .33, pz = Z + N[2] * d * .33;
      const t = [-Math.sin(a), 0, Math.cos(a)], tl = (R() - .5) * 1.1, bt = [-N[1] * t[2], N[0] * t[2] - N[2] * t[0], N[1] * t[0]], co = Math.cos(tl), si = Math.sin(tl), jit = (R() - .5) * .8, A = [0, 1, 2].map(k => (t[k] * co + bt[k] * si) * sz), U = [0, 1, 2].map(k => (-t[k] * si + bt[k] * co + N[k] * jit) * sz * 2);
      const li = (.62 + .38 * (N[1] * .5 + .5)) * (.82 + R() * .36), m = [N[0] * .75, N[1] * .75 + .35, N[2] * .75], L = Math.hypot(...m); this.card(ch, [px - U[0] / 2, py - U[1] / 2, pz - U[2] / 2], A, U, m.map(k => k / L), LEAF.broad, [c.r * li * 1.25, c.g * li * 1.25, c.b * li * 1.2], .05, X + Z * .3 + i * .4);
    }
  }
  boughs(s, x, y, w, h, color, o) { // one tier of a fir: drooping boughs around the trunk
    const R = this.R, c = lin(color), n = o.n || 9; this.path.at(s, x, y, this._v); const { x: X, y: Y, z: Z } = this._v, ch = this.chunk(o.l === 'scn' ? 'farleaf' : 'leaf', s), r = w * .62;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * .5 + s, ca = Math.cos(a), sa = Math.sin(a), dr = h * (.42 + R() * .25), li = 1.0 + R() * .45, hw = r * .42; this.card(ch, [X, Y + h * .72 + R() * h * .2, Z], [-sa * hw, (R() - .5) * hw * .5, ca * hw], [ca * r, -dr, sa * r], [ca * .55, .8, sa * .55], LEAF.pine, [c.r * li * 2.1, c.g * li * 2, c.b * li * 1.7], .07, X + Z * .3, .45); }
  }
  tuft(s, x, y, w, h, color, o) { const c = lin(color), R = this.R; this.path.at(s, x, y, this._v); const { x: X, y: Y, z: Z } = this._v, ch = this.chunk('leaf', s), a0 = R() * 3; for (let i = 0; i < 2; i++) { const a = a0 + i * 1.5, li = 1.5 + R() * .7; this.card(ch, [X, Y - .03, Z], [Math.cos(a) * w / 2, 0, Math.sin(a) * w / 2], [(R() - .5) * h * .3, h, (R() - .5) * h * .3], [0, 1, 0], LEAF[o.cell || 'grass'], [c.r * li, c.g * li, c.b * li], o.sway || .09, X * .7 + Z * .5, .7); } }
  frond(s, x, y, len, w, ry, droop, color) { // palm leaf bent in three segments
    if (this.later) { if (s >= this.lo && s < this.hi) this.queue(s + this.o, 'frond', [s + this.o, x * this.m, y, len, w, this.m < 0 ? Math.PI - ry : ry, droop, color]); return; }
    const c = lin(color), th = this.path.at(s, x, y, this._v) + ry, { x: X, y: Y, z: Z } = this._v, ch = this.chunk('leaf', s), dx = Math.cos(th), dz = -Math.sin(th); let a = .5, px = 0, py = 0; const K = 4;
    for (let i = 0; i < K; i++) { const nx = px + Math.cos(a) * len / K, ny = py + Math.sin(a) * len / K, v0 = .5 * i / K, v1 = .5 * (i + 1) / K, hw = w / 2; for (const [e, j] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { const q = j ? nx : px, r = (j ? ny : py) - .0; ch.p.push(X + dx * q - dz * hw * e, Y + r - Math.abs(e) * w * .12, Z + dz * q + dx * hw * e); ch.n.push(dx * .3, .9, dz * .3); const l = .85 + i * .18; ch.c.push(c.r * l, c.g * l, c.b * l); ch.u.push(LEAF.palm[0] + (e + 1) * .25, LEAF.palm[1] + (j ? v1 : v0)); ch.s.push(.05 * (i + j), X + ry); } px = nx; py = ny; a -= droop; }
  }
  pic(name, s, x, y, w, h, o = {}) { this.add('quad', s, x, y, w, h, 1, '#ffffff', { l: 'sign', uv: PIC[name], ...o }); }
  halo(s, x, y, r, color, k = 1) { const c = lin(color), q = '#' + new THREE.Color(c.r * k, c.g * k, c.b * k).getHexString(); this.add('quad', s - r, x, y, r * 2, r * 2, 1, q, { l: 'halo', rx: -Math.PI / 2 }); } // soft pool of light on the floor
  aura(s, x, y, r, color, k = 1) { const c = lin(color), q = '#' + new THREE.Color(c.r * k, c.g * k, c.b * k).getHexString(); this.add('quad', s, x, y - r, r * 2, r * 2, 1, q, { l: 'halo' }); }
  // Extrude a cross-section along the course. Points left to right give a surface facing up.
  // color may be a list with one colour per point, blended across the strip.
  sweep(pts, s0, s1, step, color, layer = 'scn', surf) {
    if (this.later) {
      const N = pts.length, o = this.o; let col = color; s1 = Math.min(s1, this.hi); if (s0 < this.lo) s0 += Math.ceil((this.lo - s0) / step - 1e-6) * step;
      if (this.m < 0) { pts = pts.map(p => [-p[0], p[1]]).reverse(); if (Array.isArray(color)) col = [...color].reverse(); if (Array.isArray(surf)) surf = [...surf].reverse(); }
      if (typeof color === 'function') col = this.m < 0 ? (s, i) => color(s - o, N - 2 - i) : (s, i) => color(s - o, i);
      if (s0 > this.lo && this.lo === 0 && s0 < step) this.sweepNow(pts, o, s0 + o, step, col, layer, surf);
      for (let s = s0; s < s1 - 1e-6;) { const k = Math.floor((s + o) / 45); let e = s; while (e < s1 - 1e-6 && Math.floor((e + o) / 45) === k) e += step; this.sweepNow(pts, s + o, Math.min(e, s1) + o, step, col, layer, surf); s = e; }
      return;
    }
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(), up = [0], blend = Array.isArray(color); for (let i = 1; i < pts.length; i++) up.push(up[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let s = s0; s < s1 - 1e-6; s += step) {
      const t = Math.min(s + step, s1), ch = this.chunk(layer, s);
      for (let i = 0; i < pts.length - 1; i++) {
        const p = pts[i], q = pts[i + 1], hex = typeof color === 'function' ? color(s, i) : blend ? color[i] : color, c = lin(hex), c2 = blend ? lin(color[i + 1]) : c, sn = (Array.isArray(surf) ? surf[i] : surf) || COLOR_SURF[hex] || 'paint', id = SURF_ID[sn], k = 1 / SURF[sn][1], wall = Math.abs(q[1] - p[1]) > Math.abs(q[0] - p[0]), u0 = (wall ? p[1] : p[0]) * k, u1 = (wall ? q[1] : q[0]) * k, v0 = s * k, v1 = t * k;
        this.path.at(s, p[0], p[1], A); this.path.at(s, q[0], q[1], B); this.path.at(t, q[0], q[1], C); this.path.at(t, p[0], p[1], D);
        n.subVectors(B, A).cross(e.subVectors(C, A)).normalize();
        [[A, u0, v0, 0], [B, u1, v0, 1], [C, u1, v1, 1], [A, u0, v0, 0], [C, u1, v1, 1], [D, u0, v1, 0]].forEach(([v, a, b, j]) => { const z = j ? c2 : c; ch.p.push(v.x, v.y, v.z); ch.n.push(n.x, n.y, n.z); ch.c.push(z.r, z.g, z.b); wall ? ch.t.push(b, a, id, j ? q[1] : p[1]) : ch.t.push(a, b, id, 2); });
      }
    }
  }
  sweepNow(pts, a, ...r) { this.queue(a, 'sweep', [pts, a, ...r]); }
  build(parent) { for (const k in this.chunks) this.mesh(k, parent); this.chunks = {}; return parent; }
  mesh(k, parent) {
      const c = this.chunks[k], g = new THREE.BufferGeometry(), set = (n, a, i) => a.length && g.setAttribute(n, new THREE.Float32BufferAttribute(a, i));
      set('position', c.p, 3); set('normal', c.n, 3); set('color', c.c, 3); if (c.t.length) set('aT', c.t, 4); set('uv', c.u, 2); set('aS', c.s, 2);
      const m = new THREE.Mesh(g, MATS[c.layer]);
      m.castShadow = c.layer === 'main' || c.layer === 'leaf'; m.receiveShadow = !/glow|halo/.test(c.layer); if (c.layer === 'halo') m.renderOrder = 2; if (c.layer === 'fine') m.userData.at = (+k.split('|')[1] + .5) * 45;
      parent.add(m);
  }
}
const model = fn => { const b = new Builder(FLAT); fn(b); return b.build(new THREE.Group()); };

// ---------- sky ----------
function makeSky(o, env) { // env: a dimmer copy, with ground, that surfaces reflect
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: lin(o.top) }, hor: { value: lin(o.fog) }, sunC: { value: lin(o.sunDisc || '#ffffff') }, gnd: { value: lin(o.ground || '#777777') }, sun: { value: new THREE.Vector3(...o.sun).normalize() }, cloud: { value: o.clouds || 0 }, stars: { value: o.stars || 0 }, disc: { value: o.disc || .9993 }, hdr: { value: env ? 3 : o.hot || 7 }, env: { value: env ? 1 : 0 }, t: SHARE.uTime },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sunC,sun,gnd;uniform float cloud,stars,disc,hdr,env,t;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.7,y),.7));
      float a=max(dot(v,sun),0.);c+=sunC*(pow(a,8.)*.3+pow(a,90.)*.55);
      if(stars>0.){vec2 q=v.xz/(v.y+.3)*90.,g=floor(q);float b=step(.988,h(g));c+=b*h(g+3.)*stars*1.6*smoothstep(.32,.05,length(fract(q)-.5))*smoothstep(.02,.25,v.y);
        float m=smoothstep(disc-.0002,disc+.0002,a);vec3 e=normalize(cross(sun,vec3(0,1,0))),w=cross(e,sun);vec2 k=vec2(dot(v,e),dot(v,w))/sqrt(1.-disc*disc);c=mix(c,sunC*(1.35-.5*fb(k*2.6+4.)),m);}
      else c=mix(c,sunC*hdr,smoothstep(disc,disc+.0003,a));
      if(cloud>0.&&v.y>.01){vec2 p=v.xz/(v.y+.16)*1.15+t*.004,l=normalize(sun.xz+.001)*.16;float f=fb(p),f2=fb(p+l);float k=smoothstep(.46,.72,f)*cloud*smoothstep(.01,.16,v.y);float lit=clamp(.62+(f-f2)*3.2,0.,1.);vec3 cc=mix(mix(top,hor,.55)*.72,mix(vec3(1.),sunC,.35)*1.22,lit)+sunC*pow(a,10.)*.5;c=mix(c,cc,k);}
      if(env>.5)c=mix(c,gnd,smoothstep(.02,-.12,v.y));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
  const k = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), m); k.frustumCulled = false; k.renderOrder = -10; return k;
}

// ---------- visible wind ----------
// The on/off cycle has to match windPower() in game.js.
const PULSE = 'float pw(float per,float off){if(per<=0.)return 1.;float f=fract((t+off)/per);return smoothstep(0.,.08,f)*(1.-smoothstep(.55,.65,f));}';
// Steam sheet: four billowing puffs (rg slope for lighting, b thickness) with a tiling noise in the alpha channel.
let steamSheet = null;
function steamTex() {
  if (steamSheet) return steamSheet; const N = 256, H = N / 2, d = new Uint8Array(N * N * 4), h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = (x >= H ? 1 : 0) + (y >= H ? 2 : 0), u = (x % H) / H, v = (y % H) / H, wx = fbm(u, v, 3, 80 + c, 3) - .5, wy = fbm(u, v, 3, 90 + c, 3) - .5, r = Math.hypot(u - .5 + wx * .3, v - .5 + wy * .3) * 2, bil = 1 - Math.abs(fbm(u + wx * .2, v + wy * .2, 4, 100 + c, 4) - .5) * 3.2;
    h[y * N + x] = smooth((1 - r) * 1.25) * clamp(.42 + bil * .6, 0, 1) * smooth((.5 - Math.max(Math.abs(u - .5), Math.abs(v - .5))) * 9);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, X = x % H, Y = y % H, g = (a, b) => h[(y - Y + clamp(Y + b, 0, H - 1)) * N + x - X + clamp(X + a, 0, H - 1)]; d[i * 4] = clamp(.5 + (g(-2, 0) - g(2, 0)) * 2.4, 0, 1) * 255; d[i * 4 + 1] = clamp(.5 + (g(0, -2) - g(0, 2)) * 2.4, 0, 1) * 255; d[i * 4 + 2] = h[i] * 255; d[i * 4 + 3] = clamp((fbm(x / N, y / N, 4, 120, 5) - .5) * 1.7 + .5, 0, 1) * 255; }
  const s = steamSheet = new THREE.DataTexture(d, N, N); s.wrapS = s.wrapT = THREE.RepeatWrapping; s.magFilter = THREE.LinearFilter; s.minFilter = THREE.LinearMipmapLinearFilter; s.generateMipmaps = true; s.needsUpdate = true; return s;
}
function makeWind(path, vents, jets, tint, k = 1) {
  const g = new THREE.Group(), t = { value: 0 }, col = { value: lin(tint) }, R = rng(5), v = new THREE.Vector3(), w = new THREE.Vector3();
  const bagAt = { value: new THREE.Vector3(0, -99, 0) }, glow = { value: k }; let geo; // the bag parts the steam as it passes through
  const mk = (V, F, geo, Obj) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t, col, px: { value: 1 } }, vertexShader: V, fragmentShader: F }); const o = new Obj(geo, m); o.frustumCulled = false; g.add(o); return o; };
  // steam: each vent has a soft column of streaming vapour, and puffs that swell, curl and thin out as they climb
  const quads = (n, put) => { const q = new THREE.InstancedBufferGeometry(), at = [[], [], []]; q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); for (const f of vents) { path.at(f.s, f.x, f.base || 0, v); for (let i = 0; i < n; i++) put(f, i, at); } ['o', 'a', 'b'].forEach((k, i) => q.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(at[i]), 4))); q.instanceCount = vents.length * n; return q; };
  const steam = (V, F, q, order) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t, col, glow, bagAt, map: { value: steamTex() }, uSunV: SHARE.uSunV, uSunC: SHARE.uSunC }, vertexShader: 'attribute vec4 o,a,b;uniform float t;uniform vec3 bagAt;varying vec2 u;varying vec4 k;varying float hy;' + PULSE + V, fragmentShader: 'uniform sampler2D map;uniform vec3 col,uSunV,uSunC;uniform float t,glow;varying vec2 u;varying vec4 k;varying float hy;' + F }); const x = new THREE.Mesh(q, m); x.frustumCulled = false; x.renderOrder = order; g.add(x); };
  steam(`varying float dr;void main(){u=position.xy*.5+.5;vec3 c=o.xyz;vec3 e=cameraPosition-c;float d=length(e.xz);vec2 r=vec2(e.z,-e.x)/max(d,.01);
    float on=pw(b.x,b.y)*(1.-smoothstep(60.,115.,d))*smoothstep(1.5,7.,d);vec3 p=c;p.xz+=r*position.x*a.y*mix(.75,1.5,u.y);p.y+=u.y*a.x*.95;hy=u.y*a.x;dr=a.z;k=vec4(on,0.,0.,a.y);
    gl_Position=on<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying float dr;void main(){float w=(u.x-.5)*2.;vec2 q=vec2(u.x*.55+dr,hy*.085-t*.34);float s=(texture2D(map,q*vec2(.5,1.)).a-.5)*.5;float n=texture2D(map,vec2(q.x+s*.22,q.y)).a*.6+texture2D(map,vec2(q.x*1.7-s*.3+.37,q.y*1.8-t*.13)).a*.4;
    float body=1.-smoothstep(.25,1.,abs(w+s*.9));float a=smoothstep(.36+u.y*.16,.72+u.y*.1,n)*body*smoothstep(0.,.5,hy)*pow(1.-u.y,.8)*k.x*.5;if(a<.006)discard;
    gl_FragColor=vec4(col*(.66+.32*n+.1*uSunC)*glow,a);
    #include <colorspace_fragment>
    }`, quads(1, (f, i, [o, a, b]) => { o.push(v.x, v.y, v.z, 0); a.push(f.h, f.r, R(), 0); b.push(f.per || 0, f.off || 0, 0, 0); }), 1);
  steam(`varying vec2 c2;varying vec3 sv;void main(){float f=fract(t*a.z+a.x),y=1.-pow(1.-f,1.35),q=b.z+f*(2.6+b.w*2.)*(b.w>.5?1.:-1.);
    vec3 c=o.xyz;c.y+=y*a.y*.93+.1;c.xz+=vec2(cos(q),sin(q))*o.w*(.18+.62*f)+vec2(sin(t*.5+b.z),cos(t*.4+b.z))*.35*f;
    vec3 w=c-bagAt;float n=length(w);c+=w/max(n,.05)*max(0.,1.7-n)*.8;
    vec4 m=viewMatrix*vec4(c,1.);float d=-m.z,z=o.w*(.42+1.05*pow(f,.7))*(.8+.4*b.w),an=b.z*3.+t*(b.w-.5)*.7;vec2 p=mat2(cos(an),-sin(an),sin(an),cos(an))*position.xy;m.xy+=p*z;
    float on=smoothstep(0.,.1,f)*(1.-smoothstep(.4,1.,f))*pw(b.x,b.y)*(1.-smoothstep(45.,85.,d))*smoothstep(2.5,7.,d)*mix(.45,1.,smoothstep(.9,2.4,n));
    hy=c.y-o.y+(inverse(viewMatrix)*vec4(p*z,0.,0.)).y;u=position.xy*.5+.5;c2=floor(vec2(mod(b.z*7.,2.),mod(b.z*13.,2.)));
    sv=(viewMatrix*vec4(uSun0,0.)).xyz;sv.xy=mat2(cos(an),sin(an),-sin(an),cos(an))*sv.xy;k=vec4(on,f,0.,0.);
    gl_Position=on<.01?vec4(2.,2.,2.,1.):projectionMatrix*m;}`.replace('varying vec2 c2;', 'uniform vec3 uSunV;varying vec2 c2;').replace('uSun0', 'uSunV'),
    `varying vec2 c2;varying vec3 sv;void main(){vec4 s=texture2D(map,(u*.94+.03+c2)*.5);float e=.1+k.y*.42;float a=smoothstep(e,e+.42,s.b)*k.x*smoothstep(0.,.7,hy)*.5;if(a<.006)discard;
    vec3 n=vec3(s.rg*2.-1.,.55);float l=dot(normalize(n),normalize(sv))*.5+.5,back=pow(max(-normalize(sv).z,0.),3.)*(1.-s.b);
    gl_FragColor=vec4((col*mix(vec3(.58,.65,.75),vec3(.86),l)+uSunC*(l*l*.3+back*.3))*glow,a);
    #include <colorspace_fragment>
    }`, quads(15, (f, i, [o, a, b]) => { o.push(v.x, v.y, v.z, f.r); a.push((i + R() * .7) / 15, f.h, .2 + R() * .035, 0); b.push(f.per || 0, f.off || 0, R() * TAU, R()); }), 1);
  // jets: moving streaks along the push direction
  const jp = [], ja = [];
  for (const j of jets) for (let i = 0; i < 46; i++) {
    const s = lerp(j.s0, j.s1, R()), y = lerp(j.y0, j.y1, R()), a = R(), k = .5 + R() * .4, L = 1 + R() * 1.4, dir = Math.sign(j.ax) || 1, wd = j.x1 - j.x0;
    path.at(s, dir > 0 ? j.x0 : j.x1, y, v); path.at(s, dir > 0 ? j.x1 : j.x0, y, w); w.sub(v);
    for (const [e, h] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { jp.push(v.x, v.y + (h - .5) * .07, v.z); ja.push(w.x, w.y, w.z, a, k, e * L / wd, j.per || 0, j.off || 0); }
  }
  if (jp.length) {
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(jp, 3));
    const ib = new THREE.InterleavedBuffer(new Float32Array(ja), 8);
    geo.setAttribute('d', new THREE.InterleavedBufferAttribute(ib, 3, 0)); geo.setAttribute('k', new THREE.InterleavedBufferAttribute(ib, 3, 3)); geo.setAttribute('b', new THREE.InterleavedBufferAttribute(ib, 2, 6));
    mk(`attribute vec3 d,k;attribute vec2 b;uniform float t;varying float o;${PULSE}void main(){float f=fract(t*k.y+k.x);vec4 m=modelViewMatrix*vec4(position+d*clamp(f+k.z,0.,1.),1.);o=sin(f*3.14)*step(.001,k.z)*pw(b.x,b.y)*(1.-smoothstep(45.,90.,-m.z));gl_Position=projectionMatrix*m;}`,
      'uniform vec3 col;varying float o;void main(){gl_FragColor=vec4(col,o*.75);}', geo, THREE.Mesh);
  }
  g.userData = { t, bag: bagAt.value };
  return g;
}

// ---------- drifting motes that wrap around the camera ----------
function makeMotes(o) {
  const n = o.n || 220, p = [], c = [], R = rng(9);
  for (let i = 0; i < n; i++) { p.push(R(), R(), R()); const k = lin(o.colors[i % o.colors.length]); c.push(k.r, k.g, k.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, cam: { value: new THREE.Vector3() }, drift: { value: new THREE.Vector3() }, px: { value: 1 }, sz: { value: o.size }, sq: { value: o.square ? 1 : 0 } },
    vertexShader: `attribute vec3 color;uniform vec3 cam,drift;uniform float t,px,sz;varying vec3 c;varying float o,a;void main(){c=color;vec3 B=vec3(34.,18.,34.);
      vec3 q=position*B+drift+vec3(sin(t*.9+position.y*40.),sin(t*.7+position.x*50.)*.6,cos(t*.8+position.z*40.));q=mod(q-cam,B)-B*.5+cam;vec4 m=modelViewMatrix*vec4(q,1.);a=t*(1.+position.x*2.)+position.z*6.;
      o=smoothstep(1.5,4.,-m.z)*(1.-smoothstep(11.,17.,-m.z));gl_Position=projectionMatrix*m;gl_PointSize=clamp(px*sz*(.6+position.x*.8)/-m.z,1.,40.);}`,
    fragmentShader: `uniform float sq;varying vec3 c;varying float o,a;void main(){vec2 p=gl_PointCoord-.5;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;float k=sq>.5?step(abs(p.x)*1.7+abs(p.y)*1.1,.42):1.-smoothstep(.1,.5,length(p));if(k*o<.02)discard;gl_FragColor=vec4(c,k*o*.9);
      #include <colorspace_fragment>
      }` });
  const q = new THREE.Points(g, m); q.frustumCulled = false; return q;
}

// ---------- the bag ----------
class Bag {
  constructor() {
    this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 768;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.paint(0);
    this.nx = 26; this.ny = 38;
    const wr = this.wrinkles();
    this.mat = patch(new THREE.MeshStandardMaterial({ map: this.tex, side: THREE.DoubleSide, alphaTest: .45, transparent: true, opacity: .95, roughness: .34, metalness: 0, normalMap: wr, normalScale: new THREE.Vector2(.9, .9), envMapIntensity: 1.25 }), 'bag', null, f => f
      // thin film: light from behind and above shines through
      .replace('#include <emissivemap_fragment>', '{vec3 vd=normalize(vW-cameraPosition);float back=pow(max(dot(vd,uSunV),0.),2.);totalEmissiveRadiance+=diffuseColor.rgb*(uSunC*(.02+back*.16)+.03);}'));
    this.group = new THREE.Group(); this.spin = new THREE.Group(); this.group.add(this.spin);
    this.panels = [1, -1].map(side => {
      const g = new THREE.PlaneGeometry(1, 1, this.nx, this.ny), m = new THREE.Mesh(g, this.mat);
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = side > 0 ? 4 : 3; this.spin.add(m); return { g, side };
    });
    this.puff = .7; this.t = 0; this.lean = 0; this.pitch = 0; this.yaw = 0; this.deform(0, { vx: 0, vy: 0, vs: 5, tuck: 0 });
  }
  wrinkles() { // creases for the plastic, as a normal map
    const N = 256, h = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, a = Math.abs(fbm(u, v, 5, 61, 4) - .5) * 2, b = Math.abs(fbm(u, v, 9, 67, 3, 4) - .5) * 2; h[y * N + x] = Math.pow(a, .55) * 1.5 + Math.pow(b, .6) * .8; }
    const D = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], k = 1 / Math.hypot(dx * 2, dy * 2, 1); D[i * 4] = 127.5 - dx * 2 * k * 127; D[i * 4 + 1] = 127.5 - dy * 2 * k * 127; D[i * 4 + 2] = 127.5 + k * 127; D[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.3, 1.6); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  paint(tears) {
    const c = this.cv.getContext('2d'), W = 512, H = 768; this.tears = tears;
    c.clearRect(0, 0, W, H); c.fillStyle = '#f7f8f8'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { c.strokeStyle = i % 2 ? 'rgba(130,150,170,.16)' : 'rgba(255,255,255,.9)'; c.lineWidth = 1 + i % 4; const x = (i * 97) % W, y = (i * 173) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x + ((i * 53) % 120) - 60, y + 40 + (i * 31) % 120); c.stroke(); }
    c.fillStyle = '#d3202c'; c.textAlign = 'center'; c.font = '900 74px "Caprasimo","Cooper Black",Georgia,serif';
    ['THANK YOU', 'THANK YOU', 'THANK YOU'].forEach((s, i) => { c.globalAlpha = 1 - i * .12; c.fillText(s, W / 2, 432 + i * 80, 430); });
    c.globalAlpha = 1; c.font = '700 32px Karla,Arial,sans-serif'; c.fillText('Have a nice day', W / 2, 655);
    c.fillRect(56, 690, 400, 7); c.fillRect(56, 704, 400, 3);
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); // the opening between the handles, and each hand hole
    c.moveTo(150, -5); c.lineTo(150, 190); c.quadraticCurveTo(152, 300, 256, 304); c.quadraticCurveTo(360, 300, 362, 190); c.lineTo(362, -5); c.fill();
    const rip = [[120, 520, 1], [385, 400, -1], [300, 600, 1]];
    for (let i = 0; i < tears; i++) { const [x, y, d] = rip[i]; c.beginPath(); c.moveTo(x, y - 78); c.lineTo(x + 26 * d, y - 26); c.lineTo(x + 12 * d, y - 6); c.lineTo(x + 40 * d, y + 38); c.lineTo(x + 2 * d, y + 74); c.lineTo(x - 18 * d, y + 14); c.lineTo(x - 6 * d, y - 18); c.fill(); }
    c.globalCompositeOperation = 'source-over'; this.tex.needsUpdate = true;
  }
  deform(dt, st) {
    this.t += dt; const t = this.t, k = 1 - Math.exp(-dt * 6);
    this.puff = lerp(this.puff, .72 - st.tuck * .42 + clamp(st.vy * .035, -.1, .28), k);
    this.lean = lerp(this.lean, clamp(-st.vx * .075, -.6, .6), k); this.pitch = lerp(this.pitch, -.1 - st.tuck * .5 - (st.vy < 0 ? st.vy * .02 : 0), k); this.yaw = lerp(this.yaw, -st.vx * .06 + Math.sin(t * .8) * .22, k);
    this.spin.rotation.set(this.pitch + Math.sin(t * 1.3) * .07, this.yaw, this.lean + Math.sin(t * 1.7) * .06);
    const p = this.puff, crum = .035 + st.tuck * .05, wide = .78 - .16 * p + .1 * (1 - st.tuck), fl = 3 + st.vs * .55;
    for (const { g, side } of this.panels) {
      const a = g.attributes.position, nx = this.nx, ny = this.ny; let i = 0;
      for (let r = 0; r <= ny; r++) for (let c = 0; c <= nx; c++, i++) {
        const u = c / nx * 2 - 1, v = 1 - r / ny; // v 0 bottom .. 1 handle tips
        const body = Math.min(v / .62, 1), edge = 1 - u * u * u * u, bot = Math.pow(Math.sin(Math.min(v / .4, 1) * Math.PI / 2), .6), hand = v > .6 ? (1 - (v - .6) / .4) : 1;
        const belly = Math.sqrt(Math.max(edge, 0)) * bot * lerp(.35, 1, hand);
        const n1 = Math.sin(u * 7 + v * 9 + t * 5 + side) * Math.sin(v * 13 - t * 4 + u * 3), n2 = Math.sin(u * 17 - v * 11 + t * 7 * side);
        const wob = (n1 * crum + n2 * crum * .45) * edge * bot, flap = Math.pow(v, 3) * .16 * Math.sin(t * fl - v * 4 + u * 1.5);
        const nar = v < .62 ? .8 + .34 * p * Math.sin(Math.pow(body, .75) * Math.PI) + .1 * body : .9 - (v - .62) * .35, sag = v < .25 ? (1 - v / .25) * u * u * u * u * (.1 + .16 * p) : 0;
        a.setXYZ(i, u * wide * nar + n2 * crum * .5 * edge + this.lean * v * v * .25, (v - .42) * (1.85 - st.tuck * .3) + sag + n1 * crum * .4 * edge, side * belly * p * .62 + wob * side + flap);
      }
      a.needsUpdate = true; g.computeVertexNormals();
      if (side < 0) { const n = g.attributes.normal.array; for (let j = 0; j < n.length; j++) n[j] = -n[j]; }
    }
  }
}

// ---------- sound, all synthesised ----------
const Sound = {
  on: true, ctx: null,
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      const c = this.ctx = new AC(); this.out = c.createGain(); this.out.gain.value = this.on ? .7 : 0; this.out.connect(c.destination);
      const b = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = c.createBufferSource(); n.buffer = b; n.loop = true; this.wf = c.createBiquadFilter(); this.wf.type = 'bandpass'; this.wf.Q.value = .7; this.wg = c.createGain(); this.wg.gain.value = 0; n.connect(this.wf).connect(this.wg).connect(this.out); n.start();
      this.next = c.currentTime + .3; this.step = 0;
    } catch (e) { this.ctx = null; }
  },
  mute(m) { this.on = !m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : .7, this.ctx.currentTime, .05); },
  tone(f, dur, vol, type = 'sine', when = 0, to) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + .05); },
  hiss(f, dur, vol, when = 0, to, q = 1) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + when, n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .2); g.gain.exponentialRampToValueAtTime(.0005, t + dur); n.connect(b).connect(g).connect(this.out); n.start(t, Math.random()); n.stop(t + dur + .05); },
  crinkle(v = 1) { for (let i = 0; i < 4; i++) this.hiss(3500 + Math.random() * 4000, .03 + Math.random() * .04, .09 * v, Math.random() * .16, 0, 2); },
  play(k, v = 1) {
    if (k === 'coupon') { this.tone(880, .16, .13, 'triangle'); this.tone(1320, .3, .13, 'triangle', .07); }
    if (k === 'gust') { this.hiss(300, .6, .5, 0, 1800); this.crinkle(); }
    if (k === 'tear') { this.hiss(1200, .28, .6, 0, 5000, 3); this.crinkle(2); }
    if (k === 'bump') { this.crinkle(1.4); this.tone(120, .12, .12, 'sine', 0, 70); }
    if (k === 'bounce') { this.tone(180, .3, .25, 'sine', 0, 520); this.crinkle(); }
    if (k === 'fail') { this.crinkle(2); this.tone(260, .5, .16, 'triangle', .05, 110); }
    if (k === 'boom') { this.tone(600 + v * 700, .35, .02 * v, 'sine', 0, 2200); this.tone(140, .24, .15 * v, 'sine', .45, 45); this.hiss(900, .3, .26 * v, .45, 250); this.hiss(5000, .05, .1 * v, .65, 0, 3); }
    if (k === 'fireworks') for (let i = 0; i < 13; i++) { const w = i * .12; this.tone(700 + (i % 6) * 90, .4, .03, 'sine', w, 2100 + (i % 5) * 120); this.tone(150, .22, .18, 'sine', w + .45, 45); this.hiss(900, .3, .3, w + .45, 250); for (let j = 0; j < 3; j++) this.hiss(4500 + j * 500, .04, .12, w + .6 + j * .08, 0, 3); }
    if (k === 'check') [523, 659, 784].forEach((f, i) => this.tone(f, .25, .11, 'triangle', i * .07));
    if (k === 'win') { this.hiss(500, .4, .4, 0, 200); this.tone(95, .2, .3, 'sine', .3, 55);[523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, .5, .13, 'triangle', .35 + i * .1)); }
  },
  wind(speed, lift) { if (!this.ctx) return; const t = this.ctx.currentTime; this.wg.gain.setTargetAtTime(.05 + speed * .012 + lift * .14, t, .15); this.wf.frequency.setTargetAtTime(260 + speed * 45 + lift * 420, t, .15); },
  music(tune) { // a slow plucked line over the level's own chords
    if (!this.ctx || !tune) return; const c = this.ctx; if (this.next < c.currentTime) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .15) {
      const w = this.next - c.currentTime, st = this.step++, ch = tune.chords[(st >> 3) % tune.chords.length], hz = n => 440 * Math.pow(2, (n - 69) / 12);
      if (st % 8 === 0) for (const n of ch) this.tone(hz(n - 12), tune.beat * 7, .035, 'sine', w);
      if ((st * 7 + (st >> 3) * 3) % 5 < 3) this.tone(hz(ch[(st * 5 + (st >> 4)) % ch.length] + (st % 3 === 0 ? 12 : 0)), tune.beat * 2.4, .045, tune.wave || 'triangle', w);
      this.next += tune.beat;
    }
  }
};
