// Levels. Each build(L) places scenery and rules in course space (see core.js).
// L.vent / L.jet are wind, L.solid is something you bump into, L.sharp tears the bag.
const VENT = { size: .62, lift: 1.3 };
// the opening stretch is gentler: vents reach higher and blow harder, easing back to normal by EASY.until
const EASY = { until: 170, height: 4, lift: .4, sink: .36 };
const easy = s => 1 - smooth((s - 60) / (EASY.until - 60));
// Every level is LAPS stretches joined end to end. build(L) places one stretch in local metres (0 to def.len);
// L.o and L.m move it into place and mirror every second one, and L.k lets a stretch differ from the others.
const LAPS = 5;
class Level {
  constructor(def) {
    Object.assign(this, { def, vents: [], jets: [], solids: {}, movers: [], coupons: [], checks: [], anim: [], props: [], bagS: 0, root: new THREE.Group() });
    const P = def.len; this.len = P * LAPS; this.path = new Path(...course(def), this.len); this.B = new Builder(this.path, true);
    const parts = [], checks = [];
    for (let k = 0; k < LAPS; k++) {
      Object.assign(this, { k, o: k * P, m: k % 2 ? -1 : 1, first: k === 0, last: k === LAPS - 1, floor: () => 0, lim: () => [-9, 9], ceil: () => 30, waterAt: null });
      this.lo = this.first ? -70 : 0; this.hi = this.last ? P + 130 : P; Object.assign(this.B, { o: this.o, m: this.m, lo: this.lo, hi: this.hi });
      this.R = rng((def.seed || 1) + k * 977); this.checks = []; def.build(this, this.B, this.R);
      checks.push(...this.checks.map(s => s + this.o)); if (!this.last) checks.push((k + 1) * P);
      parts.push({ floor: this.floor, lim: this.lim, ceil: this.ceil, waterAt: this.waterAt, m: this.m });
    }
    Object.assign(this, { checks, o: 0, m: 1, lo: -1e9, hi: 1e9 }); Object.assign(this.B, { o: 0, m: 1, lo: -1e9, hi: 1e9 });
    const at = s => clamp(Math.floor(s / P), 0, LAPS - 1);
    this.floor = (s, x) => { const k = at(s), p = parts[k]; return p.floor(s - k * P, x * p.m); }; this.ceil = s => { const k = at(s); return parts[k].ceil(s - k * P); };
    this.lim = s => { const k = at(s), p = parts[k], [a, b] = p.lim(s - k * P); return p.m < 0 ? [-b, -a] : [a, b]; };
    this.waterAt = (s, x) => { const k = at(s), p = parts[k]; return p.waterAt ? p.waterAt(s - k * P, x * p.m) : false; };
    finish(this, this.B);
    this.wind = makeWind(this.path, this.vents, this.jets, def.windTint || '#ffffff', def.steam); this.root.add(this.wind);
    if (def.motes) { this.motes = makeMotes(def.motes); this.root.add(this.motes); }
  }
  // builds scenery ahead of s and drops what is far behind; ms limits the time spent per call
  stream(s, ms) { this.bagS = s; this.B.stream(this.root, s, ms); if (this.sea) { this.path.at(s, 0, 0, this.sea.position); this.sea.position.y = this.seaY; } for (const p of this.props) p.mesh.visible = p.s > s - 60 && p.s < s + 380; }
  place(mesh, s, x, y) { const th = this.path.at(s + this.o, x * this.m, y, mesh.position); this.root.add(mesh); this.props.push({ mesh, s: s + this.o }); return th; }
  // every updraft is narrowed by VENT.size and strengthened by VENT.lift to make up for the shorter ride
  vent(s, x, r, h, str, o = {}) { s += this.o; x *= this.m; const e = easy(s); this.vents.push({ s, x, r: r * VENT.size, h: h + EASY.height * e, str: str * VENT.lift * (1 + EASY.lift * e), ...o }); }
  jet(s0, s1, x0, x1, y0, y1, ax, o = {}) { if (this.m < 0) [x0, x1, ax] = [-x1, -x0, -ax]; this.jets.push({ s0: s0 + this.o, s1: s1 + this.o, x0, x1, y0, y1, ax, ...o }); }
  solid(s, x, y, w, h, d, o = {}) { if (s < this.lo || s >= this.hi) return; s += this.o; x *= this.m; const b = { s0: s - d / 2, s1: s + d / 2, x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, ...o }; for (let k = Math.floor((b.s0 - 1) / 10); k <= Math.floor((b.s1 + 1) / 10); k++) (this.solids[k] || (this.solids[k] = [])).push(b); return b; }
  sharp(s, x, y, w, h, d, msg) { return this.solid(s, x, y, w, h, d, { sharp: true, msg }); }
  block(s, x, y, w, h, d, color, o) { this.B.box(s, x, y, w, h, d, color, o); return this.solid(s, x, y, w, h, d, o); }
  mover(mesh, size, step, o = {}) { const at = this.o, k = this.m; this.root.add(mesh); this.movers.push({ mesh, size, step: (m, t) => { step(m, t); m.s += at; m.x *= k; m.ry *= k; }, s: 0, x: 0, y: 0, ry: 0, vs: 0, vx: 0, ...o }); }
  plane(y, color) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), MATS.water), g = m.geometry, c = lin(color); g.setAttribute('color', new THREE.Float32BufferAttribute([c, c, c, c].flatMap(k => [k.r, k.g, k.b]), 3)); if (this.sea) return; this.sea = m; this.seaY = y; m.frustumCulled = false; this.root.add(m); }
  coupon(...pts) { for (const [s, x, y] of pts) this.coupons.push({ s: s + this.o, x: x * this.m, y }); }
  spin(mesh, s, x, y, fn) { mesh.rotation.y = this.place(mesh, s, x, y); this.anim.push(t => mesh.visible && fn(mesh, t)); }
}

// turns are mirrored on every second stretch, and each stretch starts at the height where the last one ended
function course(def) {
  const P = def.len, H = def.heights || [[0, 0]], turns = [], heights = []; let base = 0;
  for (let k = 0; k < LAPS; k++) { const h = k && def.again || H; for (const [s, v] of def.turns) turns.push([s + k * P, k % 2 ? -v : v]); if (k) base = heights[heights.length - 1][1] - (def.again ? h[0][1] : H[0][1]); for (const [s, v] of h) heights.push([s + k * P, v + (def.again ? 0 : base)]); }
  return [turns, heights];
}

// ---------- shared props ----------
const pick = (R, a) => a[Math.floor(R() * a.length)];
function person(L, s, x, R, solid = true) {
  const B = L.B, ry = R() * TAU, coat = pick(R, ['#d8493a', '#2f6db3', '#e8b23a', '#3b7f63', '#7a4d8f', '#e4e0d6', '#39424e']), legs = pick(R, ['#2b3140', '#4a5568', '#6b5a48']), skin = pick(R, ['#8a5a3c', '#e9b993', '#c98d62', '#5b3a29']), hair = pick(R, ['#2a1c14', '#5b3b22', '#c9a15a', '#1c1c22']), h = .92 + R() * .16, c = Math.cos(ry), n = Math.sin(ry), stride = R() < .5 ? .22 : .05;
  const at = (kind, dx, dz, y, w, hh, d, col, o = {}) => B.add(kind, s - (dz * c - dx * n), x + dx * c + dz * n, y * h, w, hh * h, d, col, { ry, ...o }); // local offsets, turned to face ry
  for (const k of [-1, 1]) { at('cap', k * .11, k * stride * .5, 0, .19, .9, .2, legs, { t: 'cloth', rx: -k * stride }); at('soft', k * .11, k * stride * .5 + .05, 0, .17, .11, .32, '#23211f'); at('cap', k * .29, -k * stride * .3, .72, .15, .74, .16, coat, { t: 'cloth', rx: k * stride * 1.1, rz: k * .1 }); at('dot', k * .33, 0, .73, .13, .13, .13, skin); }
  at('soft', 0, 0, .68, .52, .82, .34, coat, { t: 'cloth', g: .8 }); at('cyl', 0, 0, 1.42, .13, .14, .13, skin); at('ball', 0, .01, 1.68, .27, .33, .29, skin); at('ball', 0, -.03, 1.75, .31, .27, .33, hair); if (R() < .35) at('rbox', .36, .02, .45, .12, .36, .34, pick(R, ['#7b3329', '#23303c', '#c9a15a']));
  if (solid) L.solid(s, x, 0, .6, 1.9 * h, .6);
}
function lamp(L, s, x, h, reach, glow = '#fff2c4') {
  const B = L.B, c = '#2c3a3c'; B.add('taper', s, x, 0, .5, .9, .5, c); B.add('ring', s, x, .9, .34, .8, .34, c); B.add('cyl', s, x, 0, .14, h, .14, c); B.add('dot', s, x, h + .1, .24, .3, .24, c);
  B.add('cyl', s, x, h - .1, .09, Math.abs(reach), .09, c, { rz: -Math.PI / 2 * Math.sign(reach) }); B.add('ring', s, x + reach * .2, h - .32, .5, .5, .5, c, { rx: Math.PI / 2 }); B.add('flare', s, x + reach, h - .02, .8, .3, .55, c, { rx: Math.PI }); B.add('ball', s, x + reach, h - .32, .5, .2, .4, glow, { l: 'glow', e: 2.2 });
  L.solid(s, x, 0, .3, h, .3);
}
function bench(L, s, x, ry = Math.PI / 2, c = '#b5733c') { const B = L.B, c0 = Math.cos(ry), n = Math.sin(ry), at = (dx, dz, ...a) => B.add('rbox', s - (dz * c0 - dx * n), x + dx * c0 + dz * n, ...a); for (let i = 0; i < 3; i++) at(0, -.2 + i * .19, .44, 2, .06, .16, c, { ry }); for (let i = 0; i < 2; i++) at(0, .28, .62 + i * .2, 2, .15, .06, c, { ry }); for (const k of [-.8, .8]) { at(k, 0, 0, .09, .46, .5, '#2f3437', { ry, t: 'metal' }); at(k, .3, .4, .07, .6, .07, '#2f3437', { ry, t: 'metal' }); } L.solid(s, x, 0, .6, .6, 2); }
function wheel(b, z, x, r, w) { b.add('cyl', z, x + w / 2, r, r * 2, w, r * 2, '#17181b', { rz: Math.PI / 2 }); b.add('cyl', z, x + w / 2 + .012, r, r * 1.25, w + .024, r * 1.25, '#c8d0d4', { rz: Math.PI / 2 }); b.add('cyl', z, x + w / 2 + .02, r, r * .4, w + .04, r * .4, '#2b2d31', { rz: Math.PI / 2 }); }
const carModel = (c, taxi) => model(b => {
  const G = { t: 'gloss' }; b.add('carbody', 0, 0, 0, 1.84, 1, 1, c, G); b.add('cabin', 0, 0, 0, 1.62, 1, 1, '#1c2830', { t: 'glass' }); b.add('soft', -.12, 0, 1.42, 1.42, .1, 1.35, c, G);
  for (const x of [-.73, .73]) { b.box(-.1, x, .92, .07, .54, .07, c, { ...G, rz: -x * .16 }); b.add('soft', .62, x * 1.33, .95, .24, .16, .14, c, G); b.box(.1, x * 1.262, .78, .012, .035, .22, '#c8d0d4'); for (const z of [-1.35, 1.35]) wheel(b, z, x * 1.1 - .12, .34, .24); }
  b.add('rbox', 2.14, 0, .32, 1.72, .16, .16, '#33383c'); b.add('rbox', -2.16, 0, .34, 1.72, .16, .16, '#33383c'); b.box(2.17, 0, .54, .8, .16, .04, '#1a1c1f'); for (const y of [.57, .63]) b.box(2.195, 0, y, .76, .02, .02, '#c8d0d4'); b.box(-2.245, 0, .52, .5, .14, .02, '#f4f1e2');
  for (const x of [-.65, .65]) { b.add('soft', -2.13, x, .62, .42, .15, .12, '#ff3a2c', { l: 'glow', e: 1.5 }); b.add('soft', 2.08, x, .58, .38, .16, .16, '#fff6d8', { l: 'glow', e: 2 }); }
  if (taxi) { b.add('rbox', -.1, 0, 1.52, .72, .24, .28, '#fff3c4', { l: 'glow', e: 1.4 }); for (const x of [-.905, .905]) for (let i = 0; i < 16; i++) b.box(-1.0 + i * .13, x, .66 + (i % 2) * .065, .02, .065, .13, '#1c1c1c'); }
});
const busModel = c => model(b => {
  const G = { t: 'gloss' }; b.add('rbox', 0, 0, .38, 2.5, 2.72, 10.5, c, G); b.box(0, 0, 1.56, 2.52, .9, 9.5, '#1c2830', { t: 'glass' }); b.box(0, 0, 1.2, 2.53, .1, 10, '#fff3d6', G); for (let i = 0; i < 9; i++) b.box(-4.4 + i * 1.1, 0, 1.54, 2.54, .94, .09, c, G); b.add('rbox', .5, 0, 3.02, 1.7, .22, 3, '#d9dfe0'); b.add('rbox', -3, 0, 3.02, 1.7, .22, 2, '#d9dfe0');
  b.box(-5.22, 0, 1.5, 2, 1, .1, '#1c2830', { t: 'glass' }); b.box(5.22, 0, 1.15, 2.2, 1.45, .1, '#1c2830', { t: 'glass' }); b.pic('uptown', -5.3, 0, 2.62, 2, .3, { l: 'signglow' }); b.add('rbox', -5.26, 0, .4, 2.4, .24, .14, '#33383c'); b.box(-5.28, 0, .85, 1.1, .5, .02, '#33383c');
  for (const x of [-1.0, 1.0]) { b.add('soft', -5.26, x, .8, .26, .42, .08, '#ff3a2c', { l: 'glow', e: 1.5 }); b.add('soft', 5.26, x, .7, .35, .24, .08, '#fff6d0', { l: 'glow', e: 2 }); for (const z of [-3.2, 3.2]) wheel(b, z, x * 1.14 - .15, .47, .3); }
});
const birdModel = (body, wing, beak) => {
  const g = model(b => { b.add('ball', 0, 0, 0, .34, .34, .9, body); b.add('ball', .28, 0, .09, .24, .26, .34, body); b.add('ball', .46, 0, .17, .24, .24, .28, body); b.add('cone', .56, 0, .16, .09, .22, .09, beak, { rx: -Math.PI / 2 }); for (const k of [-1, 1]) b.add('dot', .52, k * .1, .21, .05, .05, .05, '#111111'); for (let i = -1; i < 2; i++) b.add('ball', -.52, i * .07, -.01, .13, .04, .46, wing, { ry: i * .25 }); });
  g.wings = [-1, 1].map(k => { const w = model(b => { b.add('ball', .04, k * .4, 0, .84, .07, .44, wing); b.add('ball', -.04, k * .86, 0, .62, .05, .32, body); for (let i = 0; i < 4; i++) b.add('ball', -.14 - i * .03, k * (.62 + i * .17), -.01, .11, .03, .46, wing, { ry: k * -.18 * i }); }); g.add(w); return w; });
  g.scale.setScalar(1.25); return g;
};
function bird(L, s, x, y, o) { // patrols across the course
  const g = birdModel(...o.look), w = o.w || 1, ph = o.ph || 0;
  L.mover(g, [1.5, .6, 1], (m, t) => { const a = t * w + ph, c = Math.cos(a); m.s = s + Math.sin(a * 2) * 1.5; m.x = x + Math.sin(a) * o.span; m.y = y + Math.sin(a * 2.3) * .5; m.ry = c > 0 ? -1.3 : 1.3; g.wings.forEach((q, i) => q.rotation.z = Math.sin(t * 13 + ph) * .7 * (i ? 1 : -1)); }, { sharp: true, msg: o.msg });
}
function traffic(L, list, x, speed) { // evenly spaced cars in one lane, looping through a window around the bag; negative speed is oncoming
  const gap = 27, span = gap * list.length, back = 60;
  list.forEach(([mesh, size], i) => L.mover(mesh, size, (m, t) => {
    const p = t * speed + i * gap, a = L.bagS - back; m.s = a + (((p - a) % span) + span) % span; m.x = x; m.y = 0; m.vs = speed; m.ry = speed > 0 ? 0 : Math.PI; m.off = m.s < -45 || m.s > L.len - 26;
  }, { ride: true }));
}

// The end of every course: a mesh waste basket with a beacon over it.
function finish(L, B) {
  const s = L.len, c = L.def.basket || '#d3202c', rim = .98, h = 1.9;
  B.add('cyl', s, 0, 0, 2.1, .12, 2.1, c);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; B.box(s + Math.sin(a) * rim * .97, Math.cos(a) * rim * .97, 0, .06, h, .035, c, { ry: a + Math.PI / 2, t: 'gloss' }); }
  for (const y of [.5, 1.05, 1.5]) B.add('ring', s, 0, y, 2.02, 1.4, 2.02, c, { t: 'gloss' }); B.add('ring', s, 0, h, 2.25, 2.6, 2.25, '#f4f4f2');
  for (const [a, b, y, k] of [[.3, .2, .2, '#e9e4d6'], [-.35, .3, .25, '#6fae5c'], [.1, -.4, .3, '#e8b23a'], [-.1, 0, .45, '#f2f2f0']]) B.add('blob', s + b, a, y + .1, .75, .6, .75, k, { t: 'cloth' });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 16, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(1.,.93,.62,pow(1.-y,1.6)*.42);}' }));
  L.place(beam, s, 0, 10);
  const arrow = model(b => { b.add('cone', 0, 0, 0, 1.3, 1.2, 1.3, '#ffd23c', { rx: Math.PI, l: 'glow' }); b.box(0, 0, 0, .45, .9, .45, '#ffd23c', { l: 'glow' }); });
  L.spin(arrow, s, 0, 5, (m, t) => { L.path.at(s, 0, 5 + Math.sin(t * 3) * .4, m.position); m.rotation.y = t * 1.6; });
  L.solid(s + 7, 0, 0, 40, 30, 2);
}

// ---------- 1. City ----------
let shopN = 0;
function facade(L, s, side, w, h, R, near = 10.5) {
  const B = L.B, wall = pick(R, ['#b5523b', '#c9785a', '#d9b98c', '#8f4a3c', '#cfc4b0', '#6f7f8c', '#a8624a', '#e0cfae']), trim = pick(R, ['#efe6d2', '#4a4f52', '#c9b896']), x = side * (near + 6), f = side * near, ry = side > 0 ? -Math.PI / 2 : Math.PI / 2, o = side * -.04, T = { t: 'plaster' }, near2 = side * -1;
  B.box(s, x, 0, 12, h, w, wall, { g: .8 }); B.box(s, f, 4.1, .4, .3, w, trim, T); B.box(s, f + near2 * .1, 4.4, .4, .12, w + .05, trim, T);
  B.box(s, f, h - 1.1, .5, .5, w + .1, trim, T); B.box(s, f + near2 * .15, h - .6, .9, .22, w + .3, trim, T); B.box(s, f + near2 * .22, h - .38, 1.1, .2, w + .4, trim, T); const dn = Math.round(w / .8); for (let i = 0; i < dn; i++) B.box(s - w / 2 + (i + .5) * w / dn, f + near2 * .3, h - .92, .32, .34, .28, trim, { ...T, l: 'fine' });
  for (const k of [-1, 1]) for (let i = 0; i < Math.floor((h - 5) / 1.1); i++) B.box(s + k * (w / 2 - .32), f + near2 * .02, 4.7 + i * 1.1, .1, .62, .64, trim, { ...T, l: 'fine' }); // quoins
  const cols = Math.max(2, Math.round(w / 3.2)), rows = Math.floor((h - 6) / 3.3), stairs = R() < .45 && rows > 2 ? Math.floor(R() * cols) : -1, glassC = ['#3d5a70', '#4b6d86', '#2f475a'];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const q = s - w / 2 + (c + .5) * w / cols, y = 5.4 + r * 3.3, lit = R() < .13, F = { ...T, l: 'main' }, S = { ...T, l: 'fine' };
    B.add('quad', q, f + o, y, 1.35, 1.95, 1, lit ? '#ffcf86' : pick(R, glassC), { ry, l: lit ? 'glow' : 'scn', e: 1.25 }); if (!lit && R() < .6) B.add('quad', q, f + o * 1.3, y + 1.95 - (.5 + R() * .7), 1.3, .9, 1, pick(R, ['#e9e2d0', '#cdbfa6', '#b9c4c9']), { ry, l: 'scn', t: 'cloth' });
    for (const k of [-1, 1]) B.box(q + k * .74, f + near2 * .06, y - .05, .2, 2.1, .14, trim, S); B.box(q, f + near2 * .06, y + .95, .13, .08, 1.35, trim, S); B.box(q, f + near2 * .05, y, .1, 1.95, .06, trim, S); B.box(q, f + near2 * .12, y - .2, .42, .16, 1.8, trim, F); B.box(q, f + near2 * .1, y + 2, .34, .3, 1.75, trim, F);
    if (R() < .1) { B.add('rbox', q, f + near2 * .25, y, .6, .6, .85, '#c9cdd0'); for (let i = 0; i < 4; i++) B.box(q, f + near2 * .56, y + .1 + i * .12, .02, .05, .7, '#7b7f86', { l: 'fine' }); }
    else if (R() < .13 && c !== stairs) { B.box(q, f + near2 * .3, y - .18, .34, .26, 1.3, '#8a4a34'); B.add('leaf', q, f + near2 * .32, y + .18, .5, .45, 1.3, '#5f9a3e', { n: 7 }); for (let i = 0; i < 5; i++) B.add('dot', q - .5 + i * .25, f + near2 * .4, y + .3 + (i % 2) * .1, .13, .13, .13, pick(R, ['#e8495a', '#ffd23c', '#f7a8c4']), { l: 'fine' }); }
    if (c === stairs) { const X = f + near2 * .62, I = '#33383c'; B.box(q, X, y - .28, 1.1, .06, 2.7, I); for (const yy of [.3, .75]) B.box(q, X + near2 * .53, y - .28 + yy, .04, .04, 2.7, I); for (let i = 0; i < 7; i++) B.box(q - 1.32 + i * .44, X + near2 * .53, y - .28, .03, .8, .03, I); if (r) for (const k of [-.18, .18]) B.box(q + .9, X + k, y - 3.55, .05, 3.7, .07, I, { rx: .5 }); if (r) for (let i = 0; i < 8; i++) B.box(q + .9 - i * .22, X, y - 3.4 + i * .4, .4, .03, .14, I, { l: 'fine' }); }
  }
  const n0 = shopN++ % 8, names = ['bakery', 'laundry', 'pizza', 'books', 'flowers', 'barber', 'cafe', 'records'], aw = ['#c4622a', '#1f7a6d', '#c4242c', '#2b5fa8', '#3f7d4a', '#3a4247', '#d99a1e', '#6b3f86'][n0], sg = Math.min(w * .62, 7); // shop front
  B.box(s, f, 0, .3, .55, w * .86, '#3a4247', { t: 'paving' }); B.box(s, f, 3.2, .34, .92, w * .86, aw, { t: 'wood' }); B.pic(names[n0], s, f + near2 * .19, 3.32, sg, sg / 7.1, { ry });
  const dw = 1.35, ww = (w * .84 - dw) / 2; for (const k of [-1, 1]) { const q = s + k * (dw / 2 + ww / 2 + .05); B.pic('shop' + (n0 * 3 + (k > 0 ? 1 : 0)) % 4, q, f + near2 * .05, .55, ww - .1, 2.65, { ry, l: 'signglow' }); for (const e of [-1, 1]) B.box(q + e * ww / 2, f + near2 * .08, .5, .22, 2.75, .13, aw, { t: 'wood' }); }
  B.add('quad', s, f + near2 * .04, .1, dw, 3, 1, '#2a4250', { ry, l: 'scn' }); B.box(s, f + near2 * .06, .1, .1, .8, dw * .8, aw, { t: 'wood' }); B.box(s + .45, f + near2 * .12, 1.1, .06, .5, .05, '#e2b34a', { t: 'metal' });
  const n = Math.round(w * .85 / .6), len = 1.75; for (let i = 0; i < n; i++) { const q = s - n * .3 + i * .6 + .3, cc = i % 2 ? '#f6f1e4' : aw; B.box(q, f + near2 * .85, 2.98, len, .05, .6, cc, { rz: side * .34, t: 'cloth' }); B.box(q, f + near2 * 1.67, 2.48, .04, .26, .58, cc, { t: 'cloth' }); }
  if (R() < .4) { const tx = f + side * 4, ty = h; for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(s + a * .9, tx + b * .9, ty, .16, 2, .16, '#4a4f52'); B.add('cyl', s, tx, ty + 2, 2.8, 2.6, 2.8, '#8a5a48'); B.add('cone', s, tx, ty + 4.6, 3.2, 1.3, 3.2, '#4a4f52'); }
}
function crosswalk(B, s) { for (let i = 0; i < 9; i++) B.box(s, -4.4 + i * 1.1, -.105, .6, .012, 3, '#e6e2d6', { l: 'scn', t: 'asphalt' }); }
function streetTree(B, s, x) { B.box(s, x, 0, 1.5, .05, 1.5, '#33383c'); B.add('cyl', s, x, .02, 1.1, .06, 1.1, '#5b4a3a', { t: 'dirt' }); for (const k of [-1, 1]) B.add('cyl', s + k * .4, x, 0, .05, 1.1, .05, '#33383c'); B.add('taper', s, x, 0, .36, 2.9, .36, '#6b5140'); B.add('taper', s, x, 2.2, .16, 1.3, .16, '#6b5140', { rz: .5 }); B.add('taper', s, x, 2.2, .16, 1.3, .16, '#6b5140', { rz: -.45, rx: .3 }); B.add('ball', s, x, 3.9, 1.5, 1.4, 1.5, '#3f6a2c'); B.add('leaf', s, x, 3.7, 2.7, 2.2, 2.7, '#6da544', { n: 22 }); B.add('leaf', s + .3, x + .2, 4.7, 2, 1.7, 2, '#86bb52', { n: 15 }); }
const PIGEON = ['#7f8a99', '#59626f', '#e8a24a'], GULL = ['#fbfbf8', '#c3ccd4', '#f0a22e'], CROW = ['#23242b', '#17181d', '#4a4a50'];

const LEVELS = [
{
  id: 'city', name: 'City', tip: 'Steam from the manholes will lift you.', len: 430, seed: 11, par: 62,
  turns: [[0, 0], [50, 0], [80, .009], [130, .009], [160, 0], [200, -.011], [270, -.011], [300, 0], [350, .008], [400, 0]],
  heights: [[0, 0], [90, 0], [180, 3], [300, 3], [390, 0]],
  sky: { top: '#2f86d6', fog: '#ffdcae', sun: [-.55, .42, -.75], sunDisc: '#fff0c8', clouds: .9, ground: '#7d6a5c' }, fog: [150, 460], look: { expo: 1.02, rays: .55, tint: [1.02, 1, .97] },
  moods: [{ top: '#2f86d6', fog: '#ffdcae', sun: '#ffe2b0', si: 3.1 }, { top: '#2a86de', fog: '#d8ebf5', sun: '#fff1d8', si: 3.2 }, { top: '#3f8fd0', fog: '#ffe2b4', sun: '#ffdca0', si: 3.1 }, { top: '#5a7fc4', fog: '#ffc08c', sun: '#ffb56a', si: 3 }, { top: '#6a68b4', fog: '#ff9f8a', sun: '#ff9a62', si: 2.9 }],
  light: { sun: '#ffe2b0', si: 3.1, sky: '#cfe0f5', gnd: '#c99a78', hi: 2.7, dir: [-.6, .85, .4] }, motes: { colors: ['#fff6df', '#e9d2a4', '#d8e4ea'], size: .16, square: true, n: 36 },
  tune: { beat: .32, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [55, 59, 62, 65]] },
  build(L, B, R) {
    L.lim = () => [-9.6, 9.6];
    B.sweep([[-60, -.05], [-10.5, 0], [-5.6, 0]], -50, 500, 3, (s, i) => i ? ((s / 3 | 0) % 2 ? '#b9b2a6' : '#b1aa9d') : '#a49c8f');
    B.sweep([[5.6, 0], [10.5, 0], [60, -.05]], -50, 500, 3, (s, i) => i ? '#a49c8f' : ((s / 3 | 0) % 2 ? '#b9b2a6' : '#b1aa9d'));
    B.sweep([[-5.6, .0], [-5.35, 0], [-5.35, -.12], [5.35, -.12], [5.35, 0], [5.6, 0]], -50, 500, 3, (s, i) => i === 2 ? '#6a6764' : '#d8d2c4');
    for (let s = -48; s < 500; s += 6) { // lane lines, tar patches, drains
      for (const x of [-.14, .14]) B.box(s, x, -.11, .12, .012, 6.2, '#e0b040', { l: 'scn', t: 'asphalt' });
      if (R() < .35) B.box(s, (R() - .5) * 8, -.117, 1 + R() * 1.6, .01, 1.4 + R() * 3, '#4d4b4a', { l: 'scn', t: 'asphalt' });
      if (R() < .4) for (const k of [-1, 1]) B.box(s, k * 5.1, -.115, .5, .02, .9, '#2b2d31', { l: 'scn' });
    }
    const gap = s => Math.abs(s - 150) < 9 || Math.abs(s - 292) < 9;
    for (const side of [-1, 1]) {
      for (let s = L.first ? -44 : 0, z = L.last ? 480 : 430; s < z;) { let w = 11 + R() * 9; if (z - s - w < 11) w = z - s > 20 ? (z - s) / 2 : z - s; const m = s + w / 2; if (gap(m) || gap(s) || gap(s + w)) { s += 3; continue; } facade(L, m, side, w - .3, 13 + R() * 20, R); s += w; }
      for (let i = 0; i < 34; i++) { const s = -30 + i * 18, h = 34 + R() * 60; B.box(s, side * (42 + R() * 60), 0, 14 + R() * 8, h, 14 + R() * 8, pick(R, ['#c99b7c', '#a99aa0', '#d7b08c', '#9aa3b4']), { l: 'scn', g: .8 }); }
    }
    for (const s of [150, 292]) { crosswalk(B, s - 7.5); crosswalk(B, s + 7.5); B.box(s, 0, -.06, 90, .05, 11, '#6a6764', { l: 'scn' }); for (const k of [-1, 1]) { B.add('cyl', s - 9.6, k * 5.9, 0, .2, 7, .2, '#2c3a3c'); L.solid(s - 9.6, k * 5.9, 0, .3, 7, .3); B.box(s - 9.6, k * 4, 6.8, 4, .14, .14, '#2c3a3c'); L.block(s - 9.6, k * 2.3, 5.4, .6, 1.5, .5, '#e0a520'); ['#ff4438', '#6b5a1c', '#2f5a3a'].forEach((c, i) => B.add('ball', s - 9.86, k * 2.3, 6.6 - i * .45, .32, .32, .12, c, { l: 'glow' })); } }
    for (let s = 12; s < 420; s += 24) if (!gap(s)) { lamp(L, s, -6.1, 6.4, 1.7); lamp(L, s + 12, 6.1, 6.4, -1.7); }
    for (let s = 22; s < 420; s += 24) if (!gap(s)) { for (const k of [-1, 1]) { const x = k * 8.1; streetTree(B, s, x); L.solid(s, x, 2.7, 1.9, 2.4, 1.9); L.solid(s, x, 0, .3, 2.7, .3); } }
    for (const [s, x] of [[14, 6.4], [66, -6.4], [104, 6.4], [186, 6.4], [224, -6.4], [270, 6.4], [338, -6.4], [380, 6.4]]) { // hydrants and parking meters
      const G = { t: 'gloss' }; B.add('cyl', s, x, 0, .34, .7, .34, '#c4242c', G); B.add('ball', s, x, .72, .36, .3, .36, '#c4242c', G); B.add('cyl', s, x + .25, .45, .16, .5, .16, '#c4242c', { rz: Math.PI / 2, ...G });
      B.add('cyl', s + 3, x, 0, .07, 1.2, .07, '#7b7f86'); B.add('rbox', s + 3, x, 1.2, .2, .4, .16, '#4a4f52', { t: 'metal' });
    }
    for (const [s, x] of [[8, 7.4], [30, -7.2], [62, 7], [96, -7.4], [118, 7.2], [170, -7], [205, 7.3], [238, -7.3], [262, 7], [315, -7.1], [345, 7.4], [372, -7]]) { person(L, s, x, R); person(L, s + 1, x + .9, R); }
    // wind: manholes, pavement grates, a pretzel cart
    const man = (s, x, h = 9.5, o) => { B.add('cyl', s, x, -.11, 1.7, .05, 1.7, '#2b2d31', { l: 'scn' }); B.add('ring', s, x, -.05, 1.7, 1, 1.7, '#7b7f86', { l: 'scn' }); L.vent(s, x, 3, h, 7, o); };
    const grate = (s, x) => { B.box(s, x, .005, 1.9, .02, 2.5, '#2b2d31', { l: 'scn' }); for (let i = 0; i < 6; i++) B.box(s - 1.05 + i * .42, x, .02, 1.9, .03, .12, '#8b9097', { l: 'scn' }); L.vent(s, x, 3, 9.5, 7); };
    const cart = (s, x) => { L.block(s, x, .4, 1.5, 1.1, 2.4, '#c8d0d4'); B.box(s, x, .45, 1.54, .5, 2.44, '#d3202c'); for (const k of [-1, 1]) B.add('cyl', s + k * .8, x + .9, .4, .8, .1, .8, '#1d1f22', { rz: Math.PI / 2 }); B.add('cyl', s, x + .55, 1.4, .06, 1.6, .06, '#888'); B.add('cone', s, x + .3, 2.7, 2.3, .7, 2.3, '#ffcf33'); L.vent(s, x, 2.8, 10, 7, { base: 1.4 }); };
    man(27, 0); man(56, -2.4); grate(84, 7.4); man(112, 1.5); man(141, -1.5); grate(172, -7.6); man(202, 2.6); man(230, -2.6); cart(258, 6.7); man(286, 0, 11); man(318, -2.4); grate(345, -7.6); man(374, 1.8); man(402, 0, 10); if (!L.first) man(2, 0);
    // parked cars, a bus, traffic
    const cols = ['#c23b33', '#2f6fa8', '#e7e3d8', '#3c4148', '#4f8a6a', '#e2b13c'];
    [[40, 4.2], [47, 4.2], [70, -4.2], [98, 4.2], [125, -4.2], [184, 4.2], [191, 4.2], [216, -4.2], [245, -4.2], [272, 4.2], [306, 4.2], [332, 4.2], [360, -4.2], [388, 4.2]].forEach(([s, x], i) => { const q = (i + L.k * 2) % 6, m = carModel(cols[q], q === 5); m.rotation.y = L.place(m, s, x, -.1) + (x * L.m < 0 ? Math.PI : 0); L.solid(s, x, 0, 1.9, 1.4, 4.4); });
    if (L.first) { // the right lane goes your way: those roofs can be ridden
      const car = [1.9, 1.45, 4.4], bus = [2.6, 3, 10.6], mk = {}, get = c => (mk[c] || (mk[c] = c === 'bus' ? busModel('#d3202c') : c === 'bus2' ? busModel('#2f7f8f') : carModel(c, c === '#e8b52c'))).clone(), lane = a => a.map(c => [get(c), /bus/.test(c) ? bus : car]);
      traffic(L, lane(['#e8b52c', '#2f6fa8', '#c23b33', '#e7e3d8', 'bus2', '#4f8a6a', '#e8b52c', '#3c4148', '#2f6fa8', '#e8b52c', '#c23b33', '#e7e3d8']), 1.9, 7.6);
      traffic(L, lane(['bus', '#e8b52c', '#3c4148', '#e8b52c', '#4f8a6a', '#c23b33', 'bus', '#e8b52c', '#2f6fa8']), -1.9, -8);
    }
    // laundry strung across, then a footbridge
    for (const [s, y] of L.k % 2 ? [[186, 6.4], [302, 6.6]] : [[130, 6.6], [218, 6.2]]) { B.box(s, 0, y + 1.2, 21, .05, .05, '#eee'); for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) { const x = -8 + i * 2.2; const c = pick(R, ['#f4f1e8', '#d3202c', '#5b93c7', '#f0c24b']), C = { t: 'cloth' }; if (i % 2) { B.box(s, x, y + .1, .8, 1.15, .07, c, C); for (const k of [-1, 1]) B.box(s, x + k * .5, y + .85, .5, .36, .07, c, { ...C, rz: k * -.35 }); } else B.box(s, x, y, 1.3, 1.25, .05, c, C); for (const k of [-.4, .4]) B.box(s, x + k, y + 1.15, .05, .18, .1, '#c99a64'); L.solid(s, x, y, 1.3, 1.25, .2); } }
    const fb = [328, 244, 328, 100, 328][L.k];
    L.block(fb, 0, 6.4, 21, 1.1, 5, '#8d5b48'); for (const k of [-1, 1]) { B.box(fb + k * 2.4, 0, 7.5, 21, .9, .12, '#3a5f5a'); for (let i = 0; i < 20; i++) B.box(fb + k * 2.42, -9.5 + i, 7.5, .06, 1.1, .16, '#33383c'); B.box(fb + k * 2.5, 0, 6.35, 21, .16, .2, '#4a4f52', { t: 'metal' }); } B.pic('uptown', fb - 2.56, 0, 6.6, 5.6, .79);
    bird(L, 75, 0, 5.2, { look: PIGEON, span: 6, w: .9, msg: 'A pigeon tore the bag' }); bird(L, 163, 2, 4.6, { look: PIGEON, span: 6, w: 1.1, ph: 2, msg: 'A pigeon tore the bag' }); bird(L, 246, -1, 5.4, { look: PIGEON, span: 7, w: 1, ph: 1, msg: 'A pigeon tore the bag' }); bird(L, 361, 0, 4.8, { look: PIGEON, span: 7, w: 1.2, ph: 4, msg: 'A pigeon tore the bag' });
    L.checks = [150, 292];
    L.coupon([27, 0, 7], [56, -2.4, 7.5], [84, 7.2, 6], [130, -.3, 7], [172, -7.6, 7], [218, -.3, 6.9], [258, 6.7, 8], [286, 0, 9], [345, -7.4, 6], [388, 4.2, 3.4]);
    B.box(L.def.len + 9, 0, 0, 40, 16, 4, '#a8523c', { g: .75 }); B.box(L.def.len + 6.9, 0, 5, 10, 1.7, .2, '#efe6d2', { t: 'wood' }); B.pic('bakery', L.def.len + 6.75, 0, 5.18, 9.4, 1.33); for (const k of [-1, 1]) { B.pic('shop' + (k + 1), L.def.len + 6.96, k * 5, .7, 3.6, 3, { l: 'signglow' }); B.box(L.def.len + 6.9, k * 5, .4, 4, .3, .3, '#efe6d2', { t: 'plaster' }); }
    for (const x of [-7, -3.5, 3.5, 7]) B.add('quad', L.def.len + 6.95, x, 9, 1.7, 2.4, 1, '#ffdf9a', { l: 'glow' });
    if (L.last) for (const k of [-3.2, 3.2]) bench(L, L.def.len + 3, k, 0);
  }
},
{
  id: 'forest', name: 'Forest', tip: 'Ride the campfires and the warm patches of sun.', len: 460, seed: 23, par: 66,
  turns: [[0, 0], [30, -.012], [90, -.012], [120, .012], [200, .014], [240, 0], [280, -.013], [350, -.01], [390, .008], [450, 0]],
  heights: [[0, 6], [80, 3], [150, 5], [215, 0], [290, 6], [380, 2], [460, 4]],
  sky: { top: '#6fb3c9', fog: '#f3e3bd', sun: [.45, .5, -.7], sunDisc: '#fff4d0', clouds: .6, ground: '#7a5c34' }, fog: [80, 300], look: { expo: 1.08, rays: 1.1, tint: [1.0, 1, .98], sat: 1.12 },
  moods: [{ top: '#6fb3c9', fog: '#f3e3bd', sun: '#ffe3a8', si: 3.2 }, { top: '#5fb0d6', fog: '#e6efd0', sun: '#fff0c4', si: 3.2 }, { top: '#6fb3c9', fog: '#f7dda6', sun: '#ffd68a', si: 3.2 }, { top: '#7aa6c4', fog: '#f6c795', sun: '#ffc070', si: 3.1 }, { top: '#8a8fc0', fog: '#f2ab8c', sun: '#ffa668', si: 3 }],
  light: { sun: '#ffe3a8', si: 3.2, sky: '#e2ecd6', gnd: '#b08a56', hi: 2.6, dir: [.55, .8, .1] }, motes: { colors: ['#e2762a', '#f0b13a', '#c4462a', '#f6d873'], size: .3, square: true, n: 110 }, basket: '#2f6b4a',
  tune: { beat: .4, wave: 'sine', chords: [[57, 60, 64, 69], [53, 57, 60, 64], [60, 64, 67, 72], [55, 59, 62, 67]] },
  build(L, B, R) {
    L.lim = () => [-9.5, 9.5];
    const inStream = s => s > 206 && s < 226;
    B.sweep([[-70, 16], [-34, 5], [-18, 1.6], [-10.5, .3], [-3, 0]], -50, 206, 4, ['#8d8a45', '#a08f42', '#b3863a', '#b8823a', '#c19760'], 'scn', 'litter'); B.sweep([[3, 0], [10.5, .3], [18, 1.6], [34, 5], [70, 16]], -50, 206, 4, ['#c19760', '#b8823a', '#b3863a', '#a08f42', '#8d8a45'], 'scn', 'litter'); B.sweep([[-3, 0], [3, 0]], -50, 206, 4, '#c19760');
    B.sweep([[-70, 16], [-34, 5], [-18, 1.6], [-10.5, .3], [-3, 0]], 226, 540, 4, ['#8d8a45', '#a08f42', '#b3863a', '#b8823a', '#c19760'], 'scn', 'litter'); B.sweep([[3, 0], [10.5, .3], [18, 1.6], [34, 5], [70, 16]], 226, 540, 4, ['#c19760', '#b8823a', '#b3863a', '#a08f42', '#8d8a45'], 'scn', 'litter'); B.sweep([[-3, 0], [3, 0]], 226, 540, 4, '#c19760');
    B.sweep([[-70, -.3], [70, -.3]], 205, 227, 4, '#2f6f74', 'water'); L.waterAt = inStream;
    for (let i = 0; i < 26; i++) B.add('blob', 206 + (i % 2) * 20 + R() * 1.5 - .7, -30 + i * 2.4 + R(), -.4, 2 + R(), 1.2 + R() * .8, 2, pick(R, ['#8f8b84', '#a39e94', '#7d7a76']));
    for (let i = 0; i < 10; i++) B.box(206 + i * 2 + 1, 0, .02, 3, .16, 1.8, i % 2 ? '#8a5f3c' : '#7d5536'); for (const k of [-1.4, 1.4]) { B.box(216, k, .8, .1, .1, 20, '#6b4830'); for (let i = 0; i < 6; i++) B.box(207 + i * 3.6, k, 0, .14, .9, .14, '#6b4830'); L.solid(216, k, 0, .15, .9, 20); }
    const rise = x => { const a = Math.abs(x); return a < 10.5 ? Math.max(0, a - 3) * .04 : a < 18 ? .3 + (a - 10.5) * .173 : a < 34 ? 1.6 + (a - 18) * .2125 : 5 + (a - 34) * .3; }; // height of the forest floor
    const fall = [['#d9622b', '#e8962e', '#c23d2a', '#efb63c'], ['#efb63c', '#e8c84a', '#b9b04a', '#d9a52e'], ['#c23d2a', '#a8323a', '#d9622b', '#b84a2a'], ['#8fae4a', '#b9b04a', '#6f9a3e', '#e8c84a'], ['#d9622b', '#c23d2a', '#efb63c', '#a8323a']][L.k];
    const pine = (s, x, h, l) => {
      const c = pick(R, ['#3f6b35', '#4a7838', '#36613a']), far = l === 'scn', y0 = rise(x) - .1; B.add('taper', s, x, y0, h * .07, h * .85, h * .07, '#5a4030', { l });
      for (let i = 0; i < 6; i++) { const w = h * (.46 - i * .066); if (i < 5) B.add('cone', s, x, y0 + h * (.2 + i * .13), w * .55, h * .2, w * .55, '#22381f', { l }); B.add('pine', s, x, y0 + h * (.16 + i * .135), w, h * .24, w, c, { l, n: far ? 6 : 9 - (i >> 1) }); }
    };
    const maple = (s, x, h, l) => {
      const c = pick(R, fall), y0 = rise(x) - .1, far = l === 'scn'; B.add('taper', s, x, y0, h * .08, h * .66, h * .08, '#6b5140', { l }); for (const k of [-1, 1]) B.add('taper', s, x, y0 + h * .42, h * .035, h * .3, h * .035, '#6b5140', { l, rz: k * .6, rx: k * .3 });
      for (let i = 0; i < 4; i++) { const a = s + (R() - .5) * h * .28, b = x + (R() - .5) * h * .28, y = y0 + h * (.6 + i * .09); B.add('dot', a, b, y, h * .24, h * .18, h * .24, '#6b3a1c', { l }); B.add('leaf', a, b, y, h * .42, h * .32, h * .42, c, { l, n: far ? 9 : 17 }); }
    };
    for (const e of [204.6, 227.4]) for (let x = -76; x <= 76; x += 2) B.box(e, x, -1.4, 2.05, rise(x) + 1.38, 1.6, '#8d6a3c', { l: 'scn', t: 'litter' }); // stream banks
    // undergrowth: grass, ferns, stones, toadstools
    for (let i = 0; i < 1500; i++) { const s = -30 + R() * 510, x = (R() < .5 ? -1 : 1) * (3 + Math.pow(R(), 1.4) * 19); if (!inStream(s)) B.add('tuft', s, x, rise(x), .7 + R() * .8, .35 + R() * .55, 1, pick(R, R() < .75 ? ['#a59a45', '#8f9440', '#c2a24c'] : ['#5f8a45', '#4f7d40'])); }
    for (let i = 0; i < 170; i++) { const s = -20 + R() * 490, x = (R() < .5 ? -1 : 1) * (7 + R() * 13); if (!inStream(s)) for (let j = 0; j < 4; j++) B.frond(s, x, rise(x), .9 + R() * .5, .42, j * 1.57 + R(), .45, pick(R, ['#5f8f42', '#7f9a3e', '#b08a3a'])); }
    for (let i = 0; i < 60; i++) {
      const s = -10 + R() * 480, x = (R() < .5 ? -1 : 1) * (3.6 + R() * 7); if (inStream(s)) continue;
      if (i % 3) { const z = .4 + R() * .8; B.add('blob', s, x, rise(x) + .1, z * 1.4, z, z, pick(R, ['#8f8b84', '#7d7a76'])); }
      else for (let j = 0; j < 3; j++) { const a = s + j * .22, b = x + (j % 2) * .2, z = .16 + R() * .16; B.add('cyl', a, b, rise(x), z * .35, z, z * .35, '#f3ead8'); B.add('flare', a, b, rise(x) + z * 1.35, z * 1.1, z * .5, z * 1.1, '#c8372b', { rx: Math.PI, t: 'gloss' }); }
    }
    for (let i = 0; i < 330; i++) { const s = -40 + i * 1.75, k = i % 2 ? 1 : -1, x = k * (11.5 + Math.pow(R(), 1.6) * 30); if (inStream(s) || s > 495) continue; (R() < .55 ? pine : maple)(s, x, 9 + R() * 9, Math.abs(x) < 20 ? 'main' : 'scn'); }
    // trunks on the course: solid below, open above the first branches
    const trunk = (s, x) => { const c = pick(R, ['#6b4a34', '#7a5a42', '#5a4030']); B.add('cyl', s, x, 0, .9, 17, .9, c); for (let i = 0; i < 5; i++) B.add('cone', s + Math.sin(i * 1.3) * .5, x + Math.cos(i * 1.3) * .5, -.1, .6, 1, .6, c); for (let i = 0; i < 3; i++) B.add('leaf', s + Math.sin(i * 2.1) * 2, x + Math.cos(i * 2.1) * 2, 14.5 + i * .8, 6.5, 4.5, 6.5, pick(R, fall), { n: 16 }); for (let i = 0; i < 4; i++) B.add('taper', s, x, 9 + i * 1.2, .3, 4.5, .3, c, { ry: i * 1.7, rx: .9 }); L.solid(s, x, 0, .9, 17, .9); };
    for (const [s, x] of [[18, -4], [24, 5.5], [44, 2], [50, -6.5], [66, 6], [72, -2.2], [94, 3.8], [101, -5], [122, 0], [128, 7], [146, -5.5], [153, 3], [176, -1.8], [182, 6.5], [198, -7], [236, 4], [243, -5], [262, .5], [270, -7.5], [290, 5.8], [299, -3], [352, 2.6], [360, -6], [379, 6.4], [386, -1.5], [408, 4.6], [414, -5.8]]) trunk(s, x);
    const log = (s, x, w, y, ry = 0) => { B.add('cyl', s, x + w / 2, y + .5, 1, w, 1, '#77543b', { rz: Math.PI / 2 }); B.add('cyl', s, x + w / 2 + .02, y + .5, .8, .05, .8, '#d8b27c', { rz: Math.PI / 2 }); L.solid(s, x, y, w, 1, 1); };
    log(84, 2, 13, 0); log(163, -4, 10, 3.4); log(163.9, -5, 9, 0); log(281, 0, 19, 5.6); log(395, 3, 12, 2.6);
    const bramble = (s, x, w) => { for (let i = 0; i < w * 2; i++) { const a = x - w / 2 + i * .5 + .25; B.add('leaf', s + (R() - .5) * .8, a, .7, 1.3, 1.3, 1.3, '#6d4a68', { n: 10 }); B.add('cone', s + (R() - .5) * .8, a, .8, .16, 1.1, .16, '#a8485a', { rz: (R() - .5) * 1.6, rx: (R() - .5) }); } L.sharp(s, x, 0, w, 1.5, 1.4, 'Brambles tore the bag'); };
    bramble(112, -5, 5); bramble(190, 3.5, 5); bramble(255, -4, 5); bramble(370, 0, 6);
    // rock arch
    for (const k of [-1, 1]) { for (let i = 0; i < 7; i++) B.add('blob', 316 + (i % 3) * 5, k * (8 + (i % 2)), 1 + i * 1.1, 7, 6, 8, pick(R, ['#8f8b84', '#9d978c', '#827d78'])); L.solid(321, k * 8.2, 0, 6.4, 8, 16); } for (let i = 0; i < 8; i++) B.add('blob', 314 + i * 2, -6 + (i * 5) % 12, 9.4 + (i % 2) * .6, 9, 4.4, 7, '#96918a'); L.solid(321, 0, 7.4, 22, 4, 15);
    // wind: campfires, sun patches, steaming spring
    const fire = (s, x) => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; B.add('blob', s + Math.sin(a) * 1.1, x + Math.cos(a) * 1.1, .1, .6, .5, .6, '#8a857d'); } for (let i = 0; i < 3; i++) B.add('cyl', s, x, .12, .24, 1.1, .24, '#5a3d2a', { ry: i * 2.1, rx: 1.1 }); const f = model(b => { for (let i = 0; i < 6; i++) b.add('cone', Math.sin(i * 1.05) * .28, Math.cos(i * 1.05) * .28, .1, .5, .9 + (i % 3) * .4, .5, '#ff5a14', { l: 'glow', e: 1.5 }); b.add('cone', 0, 0, .1, .6, 1.25, .6, '#ffc23c', { l: 'glow', e: 2.6 }); }); L.spin(f, s, x, 0, (m, t) => { m.scale.set(1, 1 + Math.sin(t * 11 + s) * .18, 1); m.rotation.y = t * 2; }); B.halo(s, x, .06, 4, '#ff7a2c', .55); L.vent(s, x, 3, 10.5, 7.2); };
    const sun = (s, x) => { B.halo(s, x, .07, 2.9, '#ffdf7a', .8); for (let i = 0; i < 26; i++) B.add('tuft', s + (R() - .5) * 3.4, x + (R() - .5) * 3.4, 0, .6, .4, 1, '#9fb04a'); for (let i = 0; i < 8; i++) B.add('blob', s + (R() - .5) * 3, x + (R() - .5) * 3, .15, .35, .3, .35, pick(R, ['#fff', '#f28cb0', '#ffd23c'])); L.vent(s, x, 3.3, 9.5, 6.8); };
    const spring = (s, x, off) => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; B.add('blob', s + Math.sin(a) * 1.4, x + Math.cos(a) * 1.4, .1, .8, .7, .8, '#b9b3a6'); } B.add('cyl', s, x, .05, 2.5, .06, 2.5, '#5fd0cf', { l: 'scn', t: 'gloss' }); B.halo(s, x, .14, 1.4, '#7ff0ea', .5); L.vent(s, x, 3.2, 12, 10, { per: 3.4, off }); };
    fire(30, 0); sun(58, -3); fire(88, -3.5); sun(116, 4); fire(142, 0); sun(170, -5); fire(196, 1); spring(232, 0, 0); fire(249, 3); sun(275, -2.5); fire(304, 0); fire(338, 0); sun(364, 5); fire(391, -4.5); sun(420, 0); fire(436, 0); if (!L.first) fire(2, 0);
    bird(L, 108, 0, 5, { look: CROW, span: 6, w: 1, msg: 'A crow tore the bag' }); bird(L, 206, 0, 5.5, { look: CROW, span: 7, w: 1.1, ph: 1, msg: 'A crow tore the bag' }); bird(L, 346, 0, 5.5, { look: CROW, span: 6, w: 1.3, ph: 3, msg: 'A crow tore the bag' }); bird(L, 404, -1, 5, { look: CROW, span: 6, w: 1, ph: 2, msg: 'A crow tore the bag' });
    L.checks = [152, 300];
    L.coupon([30, 0, 8], [58, -3, 6], [88, -3.5, 7.6], [142, 0, 8], [170, -5, 6], [216, 0, 3.4], [249, 3, 8], [275, -2.5, 8.2], [321, 0, 4], [391, -4.5, 7.5]);
    for (let i = 0; i < 9; i++) pine(L.def.len + 9 + (i % 3) * 3, -10 + i * 2.5, 12 + R() * 5); L.block(L.def.len + 2, -4.6, 0, 1.5, 1.2, 2.8, '#a5713f'); B.box(L.def.len + 4, 4, 0, .18, 2.6, .18, '#6b4830'); B.box(L.def.len + 4, 4, 1.7, 2.6, 1, .14, '#6b4830'); B.pic('exit', L.def.len + 3.9, 4, 1.98, 2.4, .34); for (let i = 0; i < 6; i++) B.box(L.def.len + .8 + i * .48, -4.6, 1.2, 1.7, .08, .44, '#c99a64');
  }
},
{
  id: 'subway', name: 'Subway', tip: 'Low ceilings and trains. Listen for the rush of air.', len: 420, seed: 37, par: 60,
  turns: [[0, 0], [185, 0], [205, .013], [270, .013], [290, 0], [420, 0]], heights: [[0, 7], [38, 7], [66, 0], [190, 0], [245, -4], [300, -4]],
  sky: { top: '#14181b', fog: '#1d2628', sun: [0, 1, .1], sunDisc: '#1d2628' }, fog: [80, 300], windTint: '#eafcff', indoor: true, look: { expo: 1.05, bloom: .5, rays: 0, tint: [1, 1.01, .97] },
  light: { sun: '#fff3da', si: 2, sky: '#eef6f2', gnd: '#aeb4aa', hi: 2.7, dir: [.25, 1, .2] }, motes: { colors: ['#dfe8e4', '#b9c4bf'], size: .07, n: 40 }, basket: '#f08a24',
  tune: { beat: .27, wave: 'sine', chords: [[50, 57, 60, 65], [48, 55, 58, 64], [46, 53, 57, 62], [45, 52, 57, 61]] },
  build(L, B, R) {
    const hall = s => s < 74, tun = s => s >= 196 && s < 300;
    L.lim = s => hall(s) ? [-1.2, 8] : tun(s) ? [-7.4, 7.4] : [-7.6, 9.4]; L.floor = (s, x) => !hall(s) && x < -1.6 ? -1.1 : 0; L.ceil = s => tun(s) ? 6.6 : hall(s) ? 6.4 : 7.6;
    const TILE = '#e9e4d2', GREEN = ['#1f6b58', '#2b5a8f', '#8f3a32', '#6a4a86', '#1f6b58'][L.k];
    // ticket hall and stairs
    B.sweep([[-1.8, 0], [8.6, 0]], -50, 74, 2, s => (s / 2 | 0) % 2 ? '#a9a597' : '#b4b0a2');
    B.sweep([[8.6, 0], [8.6, 1.1], [8.6, 1.4], [8.6, 7]], -50, 74, 2, (s, i) => [GREEN, '#f0c23c', TILE][i]); B.sweep([[-1.8, 7], [-1.8, 1.4], [-1.8, 1.1], [-1.8, 0]], -50, 74, 2, (s, i) => [TILE, '#f0c23c', GREEN][i]); B.sweep([[8.6, 7], [-1.8, 7]], -50, 74, 4, '#c9c8bd');
    for (let i = 0; i < 28; i++) B.box(38.5 + i, 3.4, -.12, 10.3, .2, .5, i % 2 ? '#8d897c' : '#c2bdac', { l: 'scn' }); for (const x of [1.6, 5.2]) { B.box(52, x, .9, .1, .1, 28, '#e0b13a'); for (let i = 0; i < 8; i++) B.box(39 + i * 3.8, x, 0, .1, .9, .1, '#e0b13a'); L.solid(52, x, 0, .15, 1, 28); }
    for (const x of [.2, 2, 3.8, 5.6, 7.4]) { B.box(16, x, 0, .5, 1.1, 2, '#c8d0d2', { g: .7 }); B.box(15.2, x, 1.1, .4, .08, .4, '#39e07c', { l: 'glow' }); B.box(16, x + .6, .7, .8, .07, .07, '#8d969a'); L.solid(16, x, 0, .5, 1.1, 2); for (let i = 0; i < 3; i++) B.add('cyl', 16, x + .25, .7, .05, .7, .05, '#c8d0d2', { rz: -1.57, rx: i * 2.1 }); }
    for (let s = -20; s < 74; s += 9) for (const x of [1.4, 5.4]) { B.box(s, x, 6.78, .35, .1, 3.6, '#fbfff2', { l: 'glow', e: 2.4 }); B.box(s, x, 6.86, .6, .14, 4, '#6f7672', { l: 'scn' }); }
    L.block(3, 7.6, 0, 1.6, 2.6, 6, '#2b5fa8'); B.box(3, 6.75, 1.1, .1, 1.1, 5, '#ffe9b0', { l: 'glow' });
    // stations and tunnel shell
    const station = (a, b, name) => {
      B.sweep([[-1.6, 0], [-1.1, 0], [10, 0]], a, b, 2, (s, i) => i ? ((s / 2 | 0) % 2 ? '#8f918a' : '#999b93') : '#f4c21c'); B.sweep([[-8.2, -1.1], [-1.6, -1.1], [-1.6, 0]], a, b, 2, (s, i) => i ? '#5a5f5c' : pick(R, ['#3b3a38', '#43413e']));
      B.sweep([[10, 0], [10, 1.2], [10, 3.2], [10, 3.9], [10, 8.2]], a, b, 2, (s, i) => [GREEN, (s / 2 | 0) % 2 ? TILE : '#f1ecdc', '#d3202c', TILE][i]); B.sweep([[-8.2, 8.2], [-8.2, 3.9], [-8.2, 3.2], [-8.2, -1.1]], a, b, 2, (s, i) => [TILE, '#d3202c', (s / 2 | 0) % 2 ? TILE : '#f1ecdc'][i]); B.sweep([[10, 8.2], [-8.2, 8.2]], a, b, 4, s => (s / 4 | 0) % 2 ? '#b9bdb4' : '#aeb2a9');
      for (let s = a + 5; s < b; s += 9) { const G = { t: 'gloss' }; B.box(s, -.55, 0, .16, 8.2, .42, GREEN, G); for (const k of [-1, 1]) { B.box(s, -.55 + k * .19, 0, .06, 8.2, .46, GREEN, G); for (let i = 0; i < 9; i++) B.add('dot', s - .23, -.55 + k * .19, .7 + i * .8, .05, .05, .04, '#2c7d68', G); } B.box(s, -.55, 0, .66, .35, .66, GREEN, G); B.box(s, -.55, 7.5, .8, .5, .8, GREEN, G); B.box(s, -.55, 1.95, .5, .5, .5, '#f4f4f2', G); L.solid(s, -.55, 0, .45, 8.2, .45); }
      for (let s = a + 3; s < b; s += 7) { for (const x of [-4.8, 4.6]) { B.box(s, x, 7.8, .4, .12, 4.4, '#fbfff2', { l: 'glow', e: 2.4 }); B.halo(s, x, x < 0 ? -1.04 : .02, 2.6, '#fff6e0', .16); B.box(s, x, 7.9, .8, .3, 4.8, '#6f7672', { l: 'scn' }); } }
      for (let s = a + 2; s < b; s += 4) B.box(s, 1, 7.95, 18, .35, .3, '#8f948b', { l: 'scn', t: 'metal' });
      for (const [x, c, z] of [[9.5, '#8a4a34', .22], [9.1, '#4f6f73', .14], [-7.8, '#8a4a34', .2]]) for (let s = a; s < b; s += 6) { B.box(s + 3, x, 7.1, z, z, 6, c, { t: 'metal' }); B.box(s, x, 7, z + .1, z + .2, .12, '#33383c'); }
      for (let s = a + 8; s < b; s += 13) { B.box(s, 9.92, 1.2, .1, 2, 3, '#22282a', { l: 'scn' }); for (const k of [-.72, .72]) B.pic('poster' + Math.floor(R() * 5), s + k, 9.84, 1.3, 1.36, 1.8, { ry: -Math.PI / 2 }); B.box(s, 9.9, 3.15, .16, .12, 3.1, '#c8d0d2'); }
    };
    station(74, 196); station(300, 460);
    B.sweep([[-8, -1.1], [-1.6, -1.1], [-1.6, 0], [8, 0]], 196, 300, 2, (s, i) => ['#34322f', '#4a4b48', pick(R, ['#4c4843', '#45413d'])][i]); B.sweep([[8, 0], [8, 4.5], [5.4, 7], [-5.4, 7], [-8, 4.5], [-8, -1.1]], 196, 300, 3, s => (s / 3 | 0) % 4 === 0 ? '#5d5a52' : '#6f6a5f');
    for (const s of [74, 196, 300]) { B.box(s, 9.4, s === 300 ? 0 : 7, 2.6, s === 300 ? 9 : 2, .6, '#39423f', { l: 'scn' }); B.box(s, 0, 7, 20, 2, .6, '#39423f', { l: 'scn' }); } B.box(74, -5.3, -1.1, 7.2, 10, .4, '#0d1011', { l: 'scn' }); B.box(195.8, 9.1, 0, 2.2, 8, .6, '#39423f', { l: 'scn' }); L.solid(196, 9.3, 0, 2.6, 8, .6);
    for (let s = 200; s < 300; s += 10) { for (const k of [-1, 1]) { B.box(s, k * 7.7, 3.6, .2, .4, 1, '#ffb347', { l: 'glow', e: 2.6 }); B.halo(s, k * 5, k < 0 ? -1.04 : .03, 3, '#ff9a3c', .4); } B.box(s + 5, 7.6, 2, .3, .3, 10, '#8a4a34'); B.box(s + 5, 7.6, 2.5, .22, .22, 10, '#4f6f73'); }
    for (const x of [-5.9, -4.1]) B.sweep([[x - .07, -.86], [x + .07, -.86]], 74, 460, 4, '#c2cacd'); for (let s = 75; s < 440; s += 1.6) B.box(s, -5, -1.08, 3, .1, .5, '#5b4a3a', { l: 'scn' });
    for (const x of [2.6, 4.4]) B.sweep([[x - .07, .14], [x + .07, .14]], 198, 299, 4, '#a5785a'); for (let s = 199; s < 299; s += 1.6) B.box(s, 3.5, .01, 3, .07, .5, '#5b4a3a', { l: 'scn' });
    // platform furniture and people
    for (const [s, x] of [[90, 8.6], [122, 8.6], [158, 8.6], [318, 8.6], [352, 8.6], [386, 8.6]]) bench(L, s, x);
    for (const [s, x] of [[86, 3], [98, 6.4], [105, 1.6], [128, 5], [136, 2.4], [150, 6.5], [163, 1.5], [178, 4.8], [310, 2.2], [326, 5.6], [340, 1.8], [349, 6.2], [366, 3], [380, 6.4], [397, 1.8]]) { person(L, s, x, R); if (R() < .5) person(L, s + .9, x + .8, R); }
    const sign = (s, x, w, y = 4.6) => { L.block(s, x, y, w, 1.1, .3, '#16191b'); B.pic(s % 4 ? 'exit' : 'uptown', s - .19, x + .5, y + .22, 4.6, .65, { l: 'signglow' }); B.add('ball', s - .2, x - w / 2 + .6, y + .55, .75, .75, .06, '#f08a24', { l: 'glow', e: 1.5 }); B.box(s, x, y + 1.1, w + .1, .08, .4, '#8a9496'); for (const k of [-1, 1]) B.box(s, x + k * w * .4, y + 1.1, .07, 3, .07, '#555', { l: 'scn' }); };
    sign(46, 3.4, 6, 4.8); sign(94, 4, 6); sign(142, 4, 6, 4.2); sign(184, 5, 6, 4.8); sign(334, 4, 6, 4.4); sign(376, 4, 6, 4.4);
    const kiosk = (s, x) => { L.block(s, x, 0, 3, 2.6, 4, '#2b7f6d'); B.box(s, x, 2.6, 3.5, .25, 4.6, '#e8b23a'); B.pic('shop1', s - 2.04, x, 1.05, 2.6, 1.35, { l: 'signglow' }); for (let i = 0; i < 5; i++) B.box(s - 2.1, x - 1 + i * .5, .3, .4, .55, .06, pick(R, ['#d8493a', '#2f6db3', '#e8b23a', '#fff'])); }; kiosk(116, 6.8); kiosk(362, 6.8);
    // scaffolding and loose cables in the tunnel
    for (const [s, x] of [[222, 1], [262, 5]]) { for (const k of [-1.5, 1.5]) { B.add('cyl', s, x + k, 0, .12, 6.8, .12, '#e8a21e'); L.solid(s, x + k, 0, .2, 6.8, .2); } L.block(s, x, 2.1, 3.2, .16, 1.6, '#b0834c'); }
    for (const [s, x] of [[238, -.4], [278, 1.6]]) { for (let i = 0; i < 6; i++) { const h = 1.5 + (i % 3) * .5; B.box(s, x - 1.4 + i * .55, 7 - h, .06, h, .06, '#222'); B.add('ball', s, x - 1.4 + i * .55, 7 - h, .22, .3, .22, '#8df1ff', { l: 'glow' }); } L.sharp(s, x, 4.7, 3.2, 2.4, .5, 'A live cable tore the bag'); }
    // wind
    const grate = (s, x, h = 6.6, str = 6.6, r = 2.7) => { B.box(s, x, .01, 1.9, .02, 2.3, '#23292b', { l: 'scn' }); for (let i = 0; i < 6; i++) B.box(s - .95 + i * .38, x, .025, 1.9, .03, .12, '#aab3b4', { l: 'scn' }); L.vent(s, x, r, h, str); };
    grate(22, 3.4); grate(44, 6.6); grate(66, 3.4); grate(88, 5.6); grate(108, 3.2); grate(130, 7); grate(152, 3.6); grate(172, 6); grate(192, 3.2); grate(214, 5); grate(232, 5); grate(250, 2); grate(269, 3); grate(287, 5); grate(306, 4); grate(328, 3.2); grate(348, 4); grate(368, 3); grate(390, 5); grate(406, 2);
    const fan = (s, y, dir, a, b) => { const x = dir < 0 ? 9.7 : -7.8; B.add('cyl', s, x + .2 * -dir * -1, y, 2.8, .4, 2.8, '#2b3335', { rz: Math.PI / 2, l: 'scn' }); const f = model(q => { for (let i = 0; i < 4; i++) q.box(0, 0, 0, .5, 1.2, .1, '#d9dfde', { rz: i * TAU / 4 }); }); const h = new THREE.Group(); f.rotation.y = 0; h.add(f); L.spin(h, s, x - .3 * Math.sign(x), y, (m, t) => { f.rotation.z = t * 9; }); h.rotation.y += Math.PI / 2; L.jet(s - 3.5, s + 3.5, a, b, 0, 6.5, dir * 11); };
    fan(124, 3.5, -1, -1.4, 9.6); fan(204, 3.2, 1, -7.6, 3); fan(340, 3.5, -1, -1.4, 9.6);
    // the train: comes at you on the left-hand track and drags air with it
    const train = model(b => { for (let k = 0; k < 4; k++) { const z = -k * 15.4; b.add('rbox', z, 0, -.7, 2.9, 3.5, 14.8, '#d6dcdd', { g: .7 }); for (let i = 0; i < 6; i++) b.box(z, 0, -.35 + i * .13, 2.93, .04, 14, '#9aa5a8'); b.box(z, 0, .75, 2.94, 1.1, 13.4, '#ffe9b0', { l: 'glow' }); for (let i = 0; i < 6; i++) b.box(z - 6 + i * 2.4, 0, .7, 2.98, 1.2, .8, '#9aa5a8'); b.box(z, 0, .15, 2.96, .35, 14.8, '#f08a24'); b.box(z, 0, 2.8, 2.4, .25, 14.4, '#8a9496'); } b.box(7.45, 0, .8, 2.3, 1.3, .08, '#1a2327'); b.add('ball', 7.45, 0, 2.35, .8, .5, .2, '#f08a24', { l: 'glow' }); for (const x of [-1, 1]) b.add('ball', 7.45, x, -.1, .55, .4, .2, '#ffffff', { l: 'glow' }); });
    L.mover(train, [3, 3.8, 61], (m, t) => { const u = (t + 4) % 13; m.s = 500 - u * 40 + 23; m.x = -5; m.y = -.8; m.vs = -40; m.ry = Math.PI; m.off = u > 11.5; train.visible = !m.off; }, { sharp: true, train: true, cs: 23, msg: 'The train caught the bag' });
    L.checks = [150, 296]; if (!L.first) grate(3, 3.4);
    if (!L.last) { // the passage to the next platform starts on the other side
      grate(414, -2.4); for (const [a, b] of [[-8.4, -8], [1.3, 10.2]]) { B.box(419.6, (a + b) / 2, 0, b - a, 8.2, .5, TILE); B.box(419.3, (a + b) / 2, 0, b - a, 1.1, .2, GREEN); L.solid(419.6, (a + b) / 2, 0, b - a, 8.2, .8); }
      B.box(419.6, -3.4, 6.4, 9.6, 2, .5, '#16191b'); B.pic('exit', 419.3, -3.4, 6.5, 5, .7, { l: 'signglow' });
    }
    L.coupon([22, 3.4, 5], [52, 3.4, 3.4], [88, 5.6, 5.4], [124, -4, 4.4], [152, 3.6, 5.4], [192, 3.2, 5], [222, 1, 3.6], [250, 2, 5], [306, 4, 5.8], [348, 4, 5.6]);
    B.box(L.def.len + 9, 1, -1, 22, 11, 4, TILE); B.box(L.def.len + 6.9, 0, 3.4, 9, 1.4, .2, '#16191b'); B.pic('exit', L.def.len + 6.75, 0, 3.5, 8, 1.1, { l: 'signglow' });
    L.floorEnd = true; const old = L.floor; B.sweep([[-8.2, 0], [-1.6, 0]], 408, 460, 2, s => (s / 2 | 0) % 2 ? '#8f918a' : '#999b93'); B.box(408, -4.9, -1.1, 6.6, 1.1, .3, '#f4c21c', { l: 'scn' }); L.floor = (s, x) => s > 408 ? 0 : old(s, x);
  }
},
{
  id: 'beach', name: 'Beach', tip: 'Parasols and beach balls bounce you back up.', len: 450, seed: 41, par: 64,
  turns: [[0, 0], [60, .006], [150, .006], [185, 0], [215, .011], [255, .011], [285, 0], [340, -.008], [420, 0]], heights: [[0, 0], [180, 0], [215, 1.5], [450, 1.5]], again: [[0, 1.5], [6, 1.5], [36, 0], [180, 0], [215, 1.5], [450, 1.5]],
  sky: { top: '#1795d4', fog: '#c5f0ea', sun: [-.5, .75, -.4], sunDisc: '#ffffff', clouds: 1, ground: '#d6bd8e' }, fog: [220, 700], look: { expo: .93, rays: .3, sat: 1.14, bloom: .25 },
  moods: [{ top: '#1795d4', fog: '#c5f0ea', sun: '#fff2d2', si: 3.3 }, { top: '#168ad6', fog: '#cdeef5', sun: '#fff6e0', si: 3.3 }, { top: '#2b95cc', fog: '#f0ecc8', sun: '#ffe7b0', si: 3.3 }, { top: '#4a8fc8', fog: '#ffd3a0', sun: '#ffc986', si: 3.2 }, { top: '#6a7fc0', fog: '#ffad8e', sun: '#ffa870', si: 3.1 }],
  light: { sun: '#fff2d2', si: 3.3, sky: '#bfe9f5', gnd: '#ead2ac', hi: 2.6 }, motes: { colors: ['#ffffff', '#fbe7b8'], size: .09, n: 36 }, basket: '#1f6fc2',
  tune: { beat: .3, chords: [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 67]] },
  build(L, B, R) {
    const pier = s => s > 200; L.lim = s => pier(s) ? [-8.5, 8.5] : [-9.5, 9.5];
    L.plane(-.5, '#12808f');
    B.sweep([[-18, -1], [-12, -.1], [-6, 0], [12, 0], [40, 1.6], [70, 5]], -60, 196, 3, ['#9c8a63', '#c9ae78', '#eed6a0', '#f0d79e', '#d9c787', '#9db05f'], 'scn', 'sand');
    for (let i = 0; i < 2; i++) B.sweep([[-14.9 - i * 1.6, -.46], [-14.4 - i * 1.4, -.46]], -60, 196, 8, '#e9fbf6');
    L.waterAt = (s, x) => pier(s) ? Math.abs(x) > 9 : x < -12;
    if (!L.first) for (let x = -18; x <= 70; x += 2) { const y = x < -12 ? -1 + (x + 18) * .15 : x < 12 ? 0 : x < 40 ? (x - 12) * .057 : 1.6 + (x - 40) * .113; B.box(.3, x, y - 3.2, 2.05, 3.18, .7, '#d9c787', { l: 'scn', t: 'sand' }); if (Math.abs(x) > 9) B.add('blob', -0 + R() * .5, x + R(), y - 1.4, 2.6, 1.6 + R(), 2.2, pick(R, ['#8f8b84', '#a39e94', '#7d7a76'])); } // the shore where the last pier lands
    // pier deck
    for (let s = 196; s < 480; s += .9) B.box(s, 0, -.14, 18.4, .14, .8, pick(R, ['#c99a64', '#bd8d58', '#d3a670', '#c49560']), { l: 'scn' });
    for (let s = 198; s < 480; s += 8) for (const k of [-1, 1]) { B.add('cyl', s, k * 8.6, -3, .5, 4.1, .5, '#7d5b3e'); B.box(s + 4, k * 8.6, .95, .12, .12, 8, '#fbf6ea'); B.box(s + 4, k * 8.6, .5, .1, .1, 8, '#fbf6ea'); if (s % 16 < 8) { B.add('cyl', s, k * 8.6, 1, .12, 3.4, .12, '#fbf6ea'); B.add('ball', s, k * 8.6, 4.5, .5, .5, .5, '#fff3c0', { l: 'glow' }); } }
    for (let i = 0; i < 420; i++) { const s = -30 + R() * 226, x = 12.6 + Math.pow(R(), 1.5) * 24; B.add('tuft', s, x, (x - 12) * .057, .8 + R() * .9, .5 + R() * .7, 1, pick(R, ['#a8b85a', '#c2bd6a', '#8aa84e'])); } // dune grass
    for (let i = 0; i < 90; i++) B.add('dot', -20 + R() * 214, -9 + R() * 20, .02, .09 + R() * .12, .06, .1, pick(R, ['#fff6e6', '#f2b9a0', '#d9c4a8', '#b99a86'])); // shells
    // huts, palms
    const hc = ['#ef5b5b', '#2f9bc9', '#f6b83c', '#35a98b', '#f08fb2'].map((_, i, a) => a[(i + L.k) % 5]); for (let i = 0; i < 26; i++) { const s = -30 + i * 8.6, x = 16; if (s > 188) break; const c = hc[i % 5]; for (let k = 0; k < 6; k++) B.box(s - 2 + k * .8, x, .1, 4, 3.2, .8, k % 2 ? '#fffaf0' : c, { t: 'wood' }); B.box(s, x - 1.15, 3.6, 2.9, .16, 5.2, c, { rz: .6 }); B.box(s, x + 1.15, 3.6, 2.9, .16, 5.2, c, { rz: -.6 }); B.box(s, x - 2.02, .1, .06, 2.2, 1.1, '#fffaf0', { t: 'wood' }); B.add('dot', s + .35, x - 2.08, 1.1, .1, .1, .1, '#e2b34a', { t: 'metal' }); B.add('ring', s - 1.45, x - 2.06, 1.9, .7, 1.6, .7, '#ef5b5b', { rz: Math.PI / 2 }); }
    const palm = (s, x, h) => { for (let i = 0; i < 6; i++) B.add('taper', s, x + i * i * .05, i * h / 6, .55 - i * .04, h / 6 + .1, .55 - i * .04, i % 2 ? '#a57a4e' : '#96704a', { rz: -.05 * i }); for (let i = 0; i < 13; i++) B.frond(s, x + 1.3, h - .05, 3.4 + (i % 3) * .5, 1.35, i * TAU / 13 + (i % 2) * .15, .42 + (i % 3) * .1, i % 2 ? '#4c9a4e' : '#6fb457'); for (let i = 0; i < 4; i++) B.add('ball', s + Math.sin(i * 1.6) * .3, x + 1.3 + Math.cos(i * 1.6) * .3, h - .35, .36, .4, .36, '#7a5230'); L.solid(s, x + .4, 0, .6, h, .6); };
    for (let i = 0; i < 12; i++) palm(-20 + i * 18 + R() * 4, 11 + R() * 1.5, 7 + R() * 2);
    const brolly = (s, x, c, y = 2.3) => { B.add('cyl', s, x, 0, .1, y + .8, .1, '#f4f0e6'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.add('ball', s + Math.sin(a) * 1.0, x + Math.cos(a) * 1.0, y + .42, 1.9, .16, 1.55, i % 2 ? '#fffaf0' : c, { t: 'cloth', ry: a, rz: -.36 }); } B.add('ball', s, x, y + .8, .9, .3, .9, c, { t: 'cloth' }); B.add('dot', s, x, y + 1.02, .16, .2, .16, '#fffaf0'); L.solid(s, x, y - .1, 3.2, .8, 3.2, { bounce: 8.5 }); L.solid(s, x, 0, .15, y, .15); B.box(s + .6, x + .9, .02, 1, .03, 2.1, pick(R, hc), { l: 'scn' }); B.box(s + .6, x - .9, .02, 1, .03, 2.1, '#fffaf0', { l: 'scn' }); };
    [[38, 4, 0], [49, -4, 1], [74, 0, 2], [90, 6, 3], [102, -5, 4], [128, 3, 0], [140, -4, 1], [165, 5, 2], [180, -2, 3]].forEach(([s, x, c]) => brolly(s, x, hc[c]));
    const ball = (s, x, r = 1.6) => { const m = model(b => { b.add('ball', 0, 0, 0, r, r, r, '#fffaf0'); for (let i = 0; i < 3; i++) b.add('ball', 0, 0, 0, r * 1.012, r * 1.012, r * .34, hc[i], { ry: i * TAU / 6 }); }); L.mover(m, [r, r, r], (q, t) => { q.s = s; q.x = x + Math.sin(t * .8 + s) * 2; q.y = r / 2 + Math.abs(Math.sin(t * 2.2 + s)) * 1.6; m.rotation.z = -t; }, { bounce: 9, mid: true }); }; ball(62, 3); ball(114, -1); ball(152, 0);
    for (const [s, x] of [[20, 5], [44, -7], [86, -6], [110, 6.5], [134, 7], [172, 7]]) { person(L, s, x, R); person(L, s + 1.2, x + .7, R); }
    // sandcastle
    for (const [a, b, h] of [[0, 0, 2.4], [-1.6, -1.6, 1.6], [1.6, -1.6, 1.6], [-1.6, 1.6, 1.6], [1.6, 1.6, 1.6]]) { B.add('cyl', 26 + b, -4 + a, 0, 1.3, h, 1.3, '#dcb774'); B.add('cone', 26 + b, -4 + a, h, 1.5, .9, 1.5, '#cda45f'); } B.box(26, -4, 0, 3.4, 1.1, 3.4, '#e3c07e'); L.solid(26, -4, 0, 4.4, 1.6, 4.4);
    // wind
    const bbq = (s, x) => { B.box(s, x, .8, 1.6, .5, 1, '#33383c'); for (const k of [-.6, .6]) B.box(s, x + k, 0, .1, .8, .8, '#8a9094'); B.box(s, x, 1.31, 1.4, .05, .8, '#ff7a1c', { l: 'glow' }); L.solid(s, x, 0, 1.6, 1.3, 1); L.vent(s, x, 3, 10, 7, { base: 1.3 }); };
    const hot = (s, x) => { B.add('cyl', s, x, .02, 3.8, .02, 3.8, '#ffbf6a', { l: 'scn' }); B.add('cyl', s, x, .03, 2.4, .02, 2.4, '#ff9f4f', { l: 'scn' }); L.vent(s, x, 3.2, 9.5, 6.8); };
    const board = (s, x) => { B.box(s, x, .01, 2.2, .03, 2.7, '#3b4a52', { l: 'scn' }); for (let i = 0; i < 6; i++) B.box(s - 1.15 + i * .46, x, .03, 2.2, .03, .2, '#7fd3d6', { l: 'scn' }); L.vent(s, x, 3, 10, 7); };
    hot(30, 2); bbq(57, -3); hot(82, 3); hot(108, 1); bbq(133, -1); hot(158, -4); hot(190, 2); board(222, -3); board(250, 3.4); board(278, 0); board(308, -4.5); board(336, 3); board(366, -2.5); board(394, 3.6); board(422, 0); if (!L.last) board(447, 0);
    // pier stalls, ferris wheel, cross-breeze
    const stall = (s, x, c, w = 4.4) => { L.block(s, x, 0, w, 3, 4.6, '#fffaf0'); B.box(s, x, 0, w + .06, 1, 4.66, c); for (let i = 0; i < 5; i++) B.box(s - 2 + i, x, 3 + (i % 2) * .01, w + .8, .3, 1, i % 2 ? '#fffaf0' : c); B.pic('shop' + (s % 4 | 0), s - 2.35, x, 1.1, w * .8, 1.3, { l: 'signglow' }); B.pic(x < 0 ? 'icecream' : 'donuts', s - 2.52, x, 3.0, Math.min(w * .7, 3), .42); for (let i = 0; i < 6; i++) B.box(s - 2.75, x - w * .5 + (i + .5) * w / 6, 2.72, w / 6, .05, .9, i % 2 ? '#fffaf0' : c, { t: 'cloth', rx: -.3 }); B.add('cone', s, x, 3.3, w * .8, 1.7, w * .8, c); };
    stall(236, -6, hc[0]); stall(236.5, 6.2, hc[1], 3.6); stall(264, 5.8, hc[2]); stall(264, -2.5, hc[4], 3); stall(294, 5.4, hc[3]); stall(322, -6, hc[1]); stall(322, 1, hc[0], 3); stall(351, 6, hc[4]); stall(380, -6, hc[2]); stall(408, 5.6, hc[3]); stall(408, -5.6, hc[0]);
    const arch = (s, y) => { for (const k of [-1, 1]) { B.box(s, k * 8, 0, .8, y + 2, .8, '#ef5b5b'); L.solid(s, k * 8, 0, .8, y + 2, .8); } L.block(s, 0, y, 16, 2, .7, '#ef5b5b'); for (let i = 0; i < 15; i++) B.add('ball', s - .4, -7 + i, y + 1.7, .24, .24, .12, '#fff3c0', { l: 'glow' }); B.pic('pier', s - .38, 0, y + .3, 8.6, 1.22); }; arch(212, 7.4); arch(358, 5);
    const wheel = model(b => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.cos(a) * 13, y = Math.sin(a) * 13; b.box(0, 0, 0, .25, 13, .25, '#fffaf0', { rz: a }); b.box(0, x, y, 6.9, .3, .3, hc[i % 5], { rz: a + Math.PI / 2 + .26 }); b.add('ball', 0, x, y, 2.2, 2.2, 2.2, hc[i % 5]); } }); L.spin(wheel, 330, 32, 15, (m, t) => { m.rotation.z = t * .12; }); for (const k of [-1, 1]) B.box(330, 32, -1, .7, 17, .7, '#fffaf0', { rz: k * .35 });
    L.jet(268, 292, -8.5, 8.5, 0, 9, 6, { per: 5 }); L.jet(338, 348, -8.5, 8.5, 0, 9, -9);
    for (const [s, x, k, h] of [[100, -40, 0, 1], [240, -46, 1, 1], [330, -38, 2, 1.2], [420, 40, 3, 1]]) { const b = model(q => { q.box(0, 0, 0, 2.4, 1, 6, '#fffaf0'); q.add('cone', 3.8, 0, 0, 2.4, 2, 1, '#fffaf0', { rx: -Math.PI / 2 }); q.box(0, 0, 1, .16, 9, .16, '#7d5b3e'); q.add('cone', -1.4, 0, 1.6, .2, 7.5, 4.6, hc[k]); }); b.scale.setScalar(1.4 * h); L.spin(b, s, x, -.7, (m, t) => { m.rotation.z = Math.sin(t + k) * .06; }); }
    for (const [s, x, y, span, w] of [[70, 0, 5.4, 7, 1], [148, 0, 5.4, 7, 1.1], [242, 0, 6, 6, 1], [300, 0, 5, 6, 1.3], [374, 0, 5.4, 6, 1.1]]) bird(L, s, x, y, { look: GULL, span, w, ph: s, msg: 'A gull tore the bag' });
    L.checks = [150, 300];
    L.coupon([30, 2, 6.5], [57, -3, 7.5], [74, 0, 5.4], [108, 1, 7.4], [128, 3, 5], [190, 2, 7], [236, 0, 4], [278, 0, 7.4], [336, 3, 7], [394, 3.6, 7.6]);
    for (let i = 0; i < 12; i++) B.box(L.def.len + 8, -8 + i * 1.45, 0, 1.45, 5, 3, i % 2 ? '#fffaf0' : '#2f9bc9'); B.add('cone', L.def.len + 9, 0, 5, 19, 5, 8, '#ef5b5b'); for (const k of [-3.4, 3.4]) bench(L, L.def.len + 3, k, 0, '#2f9bc9');
  }
},
{
  id: 'rooftops', name: 'Rooftops', tip: 'Snowy roofs count as ground, and so does the long way down.', len: 440, seed: 59, par: 62,
  turns: [[0, 0], [60, 0], [90, -.012], [160, -.012], [190, .01], [260, .013], [300, 0], [360, -.009], [430, 0]], heights: [[0, 0], [62, 0], [74, 2.5], [138, 2.5], [152, -1], [205, -1], [220, 3], [300, 3], [318, 0], [380, 0], [394, 2], [440, 2]],
  sky: { top: '#0c1440', fog: '#4b3f7e', sun: [.4, .5, -.75], sunDisc: '#fdf6dc', stars: 1, disc: .9985, clouds: .3, ground: '#5a5790', hot: 1 }, fog: [130, 450], snow: true, look: { expo: 1.35, bloom: .6, rays: .25, sat: 1.05, tint: [1.04, 1, 1] },
  light: { sun: '#c9d2ff', si: 2.6, sky: '#a4acec', gnd: '#b07a8c', hi: 2.1, fill: .8 }, motes: { colors: ['#ffffff', '#dfe6ff'], size: .11, n: 200 }, basket: '#ffb52e', windTint: '#fff0e6', steam: .8,
  tune: { beat: .36, wave: 'sine', chords: [[59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 69], [54, 57, 61, 66]] },
  build(L, B, R) {
    const roofs = [[L.first ? -50 : 0, 60], [70, 134], [148, 206], [220, 296], [314, 376], [392, L.last ? 480 : 440]]; L.lim = () => [-10, 10];
    L.floor = (s, x) => roofs.some(r => (s > r[0] || r[0] === 0) && (s < r[1] || r[1] === 440)) ? 0 : -40;
    const snow = '#dfe5fb', win = (s, x, y, ry, R2 = R) => { const lit = R2() < .45; B.add('quad', s, x, y, 1.3, 1.8, 1, lit ? pick(R2, ['#ffcf70', '#ffe2a3', '#ffb35a']) : '#23264f', { ry, l: lit ? 'glow' : 'scn', e: 1.5 }); };
    roofs.forEach(([a, b], i) => { // the buildings you cross
      const c = ['#7a4560', '#5b4a78', '#84505a', '#4f4f82', '#6f4a70', '#7a4560'][i];
      for (let s = a; s < b; s += 8) { const d = Math.min(8, b - s); B.box(s + d / 2, 0, -.3, 23, .3, d + .02, snow, { l: 'scn' }); B.box(s + d / 2, 0, -46, 22.4, 45.7, d, c, { l: 'scn', g: .35 }); for (const k of [-1, 1]) { B.box(s + d / 2, k * 11.2, -.3, .6, 1, d + .02, c); B.box(s + d / 2, k * 11.2, .7, .8, .16, d + .02, snow); } }
      for (const [e, ry] of [[a, 0], [b, Math.PI]]) { if (e === 0 || e === 440) continue; B.box(e + (ry ? -.3 : .3), 0, -.1, 22, .35, .6, snow); for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) win(e + (ry ? .03 : -.03), -9 + x * 3, -4 - y * 3.4, ry); }
    });
    for (const k of [-1, 1]) for (let i = 0; i < 48; i++) { // skyline
      const far = i % 3, s = -40 + i * 11.5, x = k * (19 + far * 17 + R() * 9), h = 34 + R() * 26 + far * 13, w = 9 + R() * 6, y = -46, c = ['#584580', '#463c78', '#3b3570'][far]; B.box(s, x, y, w, h, 10, c, { l: 'scn', g: .5 }); B.box(s, x, y + h, w + .4, .35, 10.4, snow, { l: 'scn' });
      if (far < 2) for (let q = 0; q < 6; q++) for (let r = 0; r < 3; r++) win(s - 3.2 + r * 3.2, x - k * (w / 2 + .04), y + h - 3 - q * 3.3, k > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    for (let s = -60; s < 520; s += 9) for (const k of [-1, 1]) B.halo(s, k * (13 + (s % 4)), -40, 7, '#ff9a4c', .7); // street light far below
    const tower = (s, x) => { for (const a of [-1, 1]) for (const b of [-1, 1]) { B.box(s + a * .9, x + b * .9, 0, .18, 2.6, .18, '#4a3340'); } B.add('cyl', s, x, 2.5, 3, 3, 3, '#8a5a48', { g: .7 }); for (const y of [2.9, 4, 5]) B.add('ring', s, x, y, 3.02, 1, 3.02, '#3c2c3c'); B.add('cone', s, x, 5.5, 3.5, 1.5, 3.5, snow); L.solid(s, x, 2.5, 2.8, 3.6, 2.8); L.solid(s, x, 0, 2, 2.5, 2); };
    const ac = (s, x) => { L.block(s, x, 0, 2.2, 1.4, 2.2, '#aab1c9', { g: .6 }); B.add('cyl', s, x, 1.4, 1.8, .12, 1.8, '#2b2f4a'); const f = model(q => { for (let i = 0; i < 4; i++) q.box(.38 * Math.cos(i * TAU / 4), .38 * Math.sin(i * TAU / 4), 0, .62, .05, .26, '#e8ecfa', { ry: -i * TAU / 4 }); }); L.spin(f, s, x, 1.56, (m, t) => m.rotation.y = t * 8); L.vent(s, x, 3, 10.5, 7, { base: 1.5 }); };
    const chimney = (s, x) => { L.block(s, x, 0, 1.8, 2.2, 1.8, '#a4505a', { g: .7 }); B.box(s, x, 2.2, 2.1, .3, 2.1, snow); B.box(s, x, 2.5, 1.2, .04, 1.2, '#ff7a2c', { l: 'glow', e: 3 }); B.halo(s, x, .04, 3.4, '#ff8a3c', .4); L.vent(s, x, 3, 10, 7.2, { base: 2.4 }); };
    const sky = (s, x) => { B.box(s, x, 0, 2.6, .7, 3.2, '#3c3a68'); B.box(s, x, .7, 2.3, .08, 2.9, '#ffd98a', { l: 'glow', e: 1.8 }); B.halo(s, x, .04, 4.4, '#ffc870', .5); for (let i = 0; i < 4; i++) B.box(s - 1.45 + i * .97, x, .74, 2.4, .08, .12, '#3c3a68'); L.solid(s, x, 0, 2.6, .8, 3.2); L.vent(s, x, 3.1, 9.5, 6.8, { base: .8 }); };
    ac(28, 0); sky(43, -4.5); chimney(56, -3); ac(75, -1); chimney(102, -4); sky(129, 1); ac(156, -4); chimney(180, 3); ac(202, 0); sky(228, -3); ac(254, 4.5); chimney(276, -2); ac(292, 1.5); chimney(320, 0); ac(346, -4.5); sky(371, 2); ac(398, 0); chimney(418, 0); if (!L.first) ac(3, 0);
    for (const [s, x] of [[16, -6.5], [42, 6], [92, -7], [116, 6.8], [168, -7.4], [240, 6.5], [262, -5.5], [334, 6], [358, 1]]) tower(s, x);
    const neon = (s, x, w, y, c, d) => { L.block(s, x, y, w, 2.6, .5, '#1b1a3c'); for (const b of [.1, 2.38]) B.box(s - .3, x, y + b, w - .3, .12, .1, c, { l: 'glow', e: 2.4 }); for (const k of [-1, 1]) B.box(s - .3, x + k * (w / 2 - .2), y + .1, .12, 2.4, .1, c, { l: 'glow', e: 2.4 }); B.pic(['hotel', 'noodles', 'diner'][s % 3], s - .28, x, y + .7, w - .9, 1.05, { l: 'signglow' }); B.halo(s - 2, x, .05, w * .75, c, .5); for (const k of [-.4, .4]) { B.box(s, x + k * w, 0, .16, y, .16, '#2b2a55'); L.solid(s, x + k * w, 0, .2, y, .2); } };
    neon(50, 4.5, 8, 4.2, '#ff4fa0', '#7df3ff'); neon(124, -5, 8, 3.4, '#6dffb0', '#ffe25a'); neon(193, 6, 7, 3.6, '#ffb52e', '#ff5470'); neon(270, 4.5, 8, 3.2, '#7df3ff', '#ff4fa0'); neon(364, -5, 8, 3.6, '#ff5470', '#ffe25a');
    const aerial = (s, x) => { B.box(s, x, 0, .12, 6.4, .12, '#c9cfe8'); for (let i = 0; i < 4; i++) B.box(s, x, 4 + i * .7, 2.4 - i * .4, .08, .08, '#c9cfe8'); B.add('ball', s, x, 6.5, .3, .3, .3, '#ff3b3b', { l: 'glow' }); L.sharp(s, x, 3.8, 2.2, 2.4, .3, 'An aerial tore the bag'); L.solid(s, x, 0, .2, 3.8, .2); }; aerial(36, 2.6); aerial(98, 1.5); aerial(174, -2); aerial(246, 0); aerial(284, -5.5); aerial(340, 1.5); aerial(384 - 9, -3.5);
    for (const [s, y] of [[110, 2.4], [236, 2.2], [330, 2.4]]) { for (let i = 0; i < 25; i++) B.add('ball', s, -10 + i * .83, y + Math.pow((i - 12) / 12, 2) * 1.6, .22, .22, .22, ['#ff5470', '#ffe25a', '#7df3ff', '#6dffb0'][i % 4], { l: 'glow', e: 2.6 }); }
    const drone = (s, x, y, span, w, ph) => { const g = model(b => { b.box(0, 0, 0, .7, .26, .9, '#e8ecfa'); b.box(.46, 0, .05, .3, .12, .05, '#ff3b3b', { l: 'glow' }); for (const a of [-.7, .7]) for (const c of [-.7, .7]) { b.box(a / 2, c / 2, .12, .1, .07, 1, '#5a5f86', { ry: a * c > 0 ? -.78 : .78 }); b.add('cyl', a, c, .24, .95, .03, .95, '#aab3dd'); } }); L.mover(g, [1.9, .5, 1.9], (m, t) => { m.s = s; m.x = x + Math.sin(t * w + ph) * span; m.y = y + Math.sin(t * 1.7) * .4; m.vx = 0; }, { sharp: true, msg: 'A drone tore the bag' }); }; drone(66, 0, 5, 6, 1, 0); drone(141, 0, 5.5, 6, 1.2, 1); drone(213, 0, 5.4, 6, 1, 2); drone(305, 0, 5.6, 6, 1.2, 3); drone(384, 0, 5.5, 6, 1.1, 4);
    L.jet(135, 147, -10, 10, -3, 10, 7); L.jet(296, 314, -10, 10, -3, 10, -6, { per: 5 }); L.jet(376, 392, -10, 10, -3, 10, 7);
    L.checks = [152, 296];
    L.coupon([28, 0, 7.6], [56, -3, 8], [75, -1, 7], [129, 1, 7], [141, 0, 3.8], [180, 3, 8], [228, -3, 7], [254, 4.5, 8], [320, 0, 8], [346, -4.5, 7.6]);
    for (const [a, b] of roofs) for (let s = a + 5; s < b - 3; s += 7 + R() * 6) { // vents, drifts and pipes along the parapets
      const x = (R() < .5 ? -1 : 1) * (8 + R() * 1.8), q = R();
      if (q < .4) { B.add('cyl', s, x, 0, .3, .9, .3, '#8a9094'); B.add('cone', s, x, .95, .55, .3, .55, '#8a9094'); } else if (q < .7) B.add('ball', s, x, 0, 2.6, .5, 2, '#dfe5fb'); else { B.box(s, x, .15, .22, .22, 4, '#8a9094'); for (const k of [-1.5, 0, 1.5]) B.box(s + k, x, 0, .5, .16, .3, '#6b4830'); }
    }
    B.box(L.def.len + 9, 0, 0, 22, 8, 4, '#7a4560'); B.box(L.def.len + 9, 0, 8, 23, .4, 5, snow); for (const x of [-7, -3.5, 3.5, 7]) B.add('quad', L.def.len + 6.95, x, 2.4, 1.6, 2.4, 1, '#ffcf70', { l: 'glow' }); B.box(L.def.len + 6.9, 0, 0, 1.8, 3, .2, '#35254a');
  }
}
];
