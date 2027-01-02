// Nana's glasses and her teeth. The teeth are the author's own model.
import { THREE, U, rbox } from './world.js';
import { load, picture } from './models.js';
const PI = Math.PI, V3 = (...a) => new THREE.Vector3(...a), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
let D = null; export const ready = Promise.all([load('teeth').then(d => { D = d; }), import('../assets/eyeball.js').then(m => picture(m.map, true)).then(t => { if (t) { t.flipY = true; U.uEyeTex.value = t; } }).catch(e => console.warn('eye', e))]);
// the author's two baths: the one with the roses on it, and what became of it. Long side along z, taps towards side (1: +x, -1: -x)
const TUB = {}; export function tub(S, kind, x, z, side = 1) {
  load(kind).then(d => { if (!d) return; TUB[kind] = d; const k = 1.72 / 1.9; S.thing(b => b.add(kind, d.g, [0, -d.h.lo[1] * k, 0], undefined, k), [x, .002, z], [0, -side * PI / 2, 0]); });
}
const TS = .0385; // her set is a little over seven centimetres across
export function teeth(b) { if (D) b.add('dent', D.g, [0, 0, .004], undefined, TS); return !!D; }

// a strip swept along a line. at(t) gives where it is, which way is out, how wide and how deep it is there
function sweep(at, n, closed, m = 14, uLen = 6) {
  const p = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { const { c, x, y, w, d } = at(i / n); for (let j = 0; j <= m; j++) { const a = j / m * 2 * PI, ca = Math.cos(a), sa = Math.sin(a), k = .55, X = Math.sign(ca) * Math.abs(ca) ** k * w, Y = Math.sign(sa) * Math.abs(sa) ** k * d; p.push(c.x + x.x * X + y.x * Y, c.y + x.y * X + y.y * Y, c.z + x.z * X + y.z * Y); uv.push(i / n * uLen, j / m * .5); } }
  const q = m + 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * q + j; ix.push(a, a + q, a + 1, a + q, a + q + 1, a + 1); }
  if (!closed) for (const [r, f] of [[0, 1], [n, 0]]) { const o = p.length / 3; let s = [0, 0, 0]; for (let j = 0; j < m; j++) for (let k = 0; k < 3; k++) s[k] += p[(r * q + j) * 3 + k] / m; p.push(...s); uv.push(0, 0); for (let j = 0; j < m; j++) f ? ix.push(o, r * q + j, r * q + j + 1) : ix.push(o, r * q + j + 1, r * q + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  if (closed) { const N = g.attributes.normal; for (let j = 0; j <= m; j++) for (let k = 0; k < 3; k++) N.array[(n * q + j) * 3 + k] = N.array[j * 3 + k]; } return g;
}
// the edge of one lens, seen from the front: round underneath, lifted at the outside corner
const wrap = x => -x * x * 1.5, eye = (s, a, k = 1) => { const c = Math.cos(a), n = Math.sin(a), e = .84, X = Math.sign(c) * Math.abs(c) ** e * .0262 * k, up = ss(-.2, 1, c) * ss(-.3, .8, n), Y = Math.sign(n) * Math.abs(n) ** e * .0205 * k + up * .0034 * k - (1 - ss(-1, .1, c)) * ss(0, 1, n) * .0015; const x = s * (.0335 + X * (1 + .05 * up)); return V3(x, Y, wrap(x)); };
let made = null;
function parts() {
  if (made) return made; const t = [], l = [], m = [], pads = [];
  for (const s of [-1, 1]) {
    t.push(sweep(q => { const a = q * 2 * PI, c = eye(s, a), T = eye(s, a + .02).sub(eye(s, a - .02)).normalize(), z = V3(0, 0, 1), o = T.clone().cross(z).multiplyScalar(s).normalize(), top = ss(-.25, .75, Math.sin(a)), out = top * ss(.1, .95, Math.cos(a)), w = .00135 + .00085 * top + .0011 * out; return { c: c.addScaledVector(o, w * .8), x: o, y: z, w, d: .0019 }; }, 72, true));
    // the arm: straight back, then down behind the ear, wider and flat at the tip
    const hx = s * .0655, L = new THREE.CatmullRomCurve3([[.0628, .0125, -.0052], [.0668, .0125, -.0075], [.0690, .0122, -.016], [.0708, .0112, -.045], [.0712, .0095, -.076], [.0702, .0035, -.096], [.0682, -.0100, -.111], [.0660, -.0235, -.119]].map(([x, y, z]) => V3(s * x, y, z)));
    t.push(sweep(q => { const c = L.getPointAt(q), T = L.getTangentAt(q), x = V3(s, 0, 0).addScaledVector(T, -s * T.x).normalize(), y = T.clone().cross(x).normalize(), h = q < .12 ? .0034 : .0034 - .0014 * ss(.12, .45, q) + .0013 * ss(.72, .95, q); return { c, x, y, w: .0012 + .0003 * ss(.75, 1, q), d: h * (1 - .55 * ss(.965, 1, q)) }; }, 48, false));
    // brass: the hinge behind the corner, and the two pins that hold it, seen from the front
    m.push([new THREE.CylinderGeometry(.00095, .00095, .0050, 10), [s * .0650, .0125, -.0100], [0, 0, 0]], [rbox(.0022, .0036, .0042, .0004, 1), [s * .0642, .0125, -.0086], [0, 0, 0]]);
    for (const y of [.0108, .0142]) m.push([new THREE.SphereGeometry(.00062, 8, 6), [s * .0612, y, wrap(.0612) + .0018], [0, 0, 0]]);
    { const N = 40, R = 8, p = [], uv = [], ix = []; for (let r = 0; r <= R; r++) for (let i = 0; i <= N; i++) { const e = eye(s, i / N * 2 * PI, 1), c = V3(s * .0335, .0006, 0), k = r / R; const x = c.x + (e.x - c.x) * k, y = c.y + (e.y - c.y) * k; p.push(x, y, wrap(x) + .0021 * (1 - k * k)); uv.push(.5 + (x - c.x) / .06, .5 + y / .05); }
      for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) { const a = r * (N + 1) + i, z = a + N + 1; s > 0 ? ix.push(a, z, a + 1, z, z + 1, a + 1) : ix.push(a, a + 1, z, z, a + 1, z + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); l.push(g); }
    pads.push([new THREE.SphereGeometry(1, 12, 8), [s * .0088, -.0045, -.0032], [.25, s * .55, s * -.28], [.0011, .0046, .0024]]);
  }
  t.push(sweep(q => { const a = (q - .5) * 2, x = a * .0098, c = V3(x, .0072 - a * a * .0030, .0004 + wrap(x)), T = V3(1, -a * .6, 0).normalize(), z = V3(0, 0, 1), o = z.clone().cross(T).normalize(); return { c, x: o, y: z, w: .0019 + .0006 * a * a, d: .0019 }; }, 18, false, 14, 1));
  return made = { t, l, m, pads };
}
export function glasses(b) { const g = parts(); for (const x of g.t) b.add('tort', x); for (const [x, p, r] of g.m) b.add('brass', x, p, r, 1, 0xc9a45c); for (const [x, p, r, s] of g.pads) b.add('tort', x, p, r, s, 0xffe6cf); for (const x of g.l) b.add('lens', x); }

// ---------- what they are made of ----------
let kit = null;
export function stuff(k) {
  if (!['dent', 'tort', 'brass', 'lens', 'tubnice', 'tubold', 'spew'].includes(k)) return null;
  if (!kit) {
    const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; let q = 77; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
    // a room to be reflected: dark, with a window and two ceiling lights in it
    const env = cv(256, 128, x => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#5f5c55'); g.addColorStop(.5, '#38342f'); g.addColorStop(1, '#17130f'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); x.filter = 'blur(1px)'; x.fillStyle = '#fff6e2'; x.fillRect(26, 14, 58, 9); x.fillRect(158, 16, 44, 8); x.fillStyle = '#eaf1ff'; for (const [a, b] of [[112, 34], [124, 34], [112, 50], [124, 50], [226, 36], [226, 50]]) x.fillRect(a, b, 10, 14); }); env.mapping = THREE.EquirectangularReflectionMapping;
    // reddish tortoiseshell: honey patches in dark brown
    const tort = cv(512, 256, x => { x.fillStyle = '#4a2018'; x.fillRect(0, 0, 512, 256); x.filter = 'blur(7px)'; for (let i = 0; i < 150; i++) { const X = r() * 512, Y = r() * 256, a = 8 + r() * 26, c = ['#a4552c', '#2a120d', '#1c0d0a', '#8a4024', '#bd7a44'][r() * 5 | 0]; x.fillStyle = c; x.globalAlpha = .55; for (const o of [-512, 0, 512]) for (const y of [-256, 0, 256]) { x.beginPath(); x.ellipse(X + o, Y + y, a, a * (.4 + r() * .1), .5, 0, 7); x.fill(); } } }); tort.wrapS = tort.wrapT = THREE.RepeatWrapping; tort.anisotropy = 4;
    kit = { env, tort };
  }
  const e = { envMap: kit.env };
  if (k === 'dent') return [{ map: D?.map, color: 0xa39a94, roughness: .30, ...e, envMapIntensity: .32 }, { lit: true }];
  if (k === 'spew') return [{ color: 0x5f5730, roughness: .25, ...e, envMapIntensity: .5, side: THREE.DoubleSide }, {}];
  if (k === 'tubnice') return [{ map: TUB[k]?.map, roughness: .20, ...e, envMapIntensity: .30 }, { lit: true }];
  if (k === 'tubold') return [{ map: TUB[k]?.map, roughness: .52, ...e, envMapIntensity: .10 }, { lit: true }];
  if (k === 'tort') return [{ map: kit.tort, color: 0xc8bfba, roughness: .20, ...e, envMapIntensity: .6 }, { lit: true }];
  if (k === 'brass') return [{ color: 0xb0a89c, roughness: .30, metalness: .6, ...e, envMapIntensity: 1 }, { lit: true }];
  // the glass only adds what it reflects, and takes a very little away from what is behind it
  return [{ color: 0x0b0d0c, roughness: .03, ...e, envMapIntensity: 1.6, transparent: true, opacity: .10, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, {}];
}
// ---------- things that used to be a handful of plain shapes ----------
const geo = (pos, nor, col) => { const g = new THREE.BufferGeometry(), n = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; }, hash = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
// one branch of a fir tree, a metre long, along +x: a stem, side twigs, and needles on all of them. c: what green
function frond(seed, c) { const P = [], N = [], C = []; let k = seed * 977; const r = () => hash(k++), needle = (x, y, z, dx, dy, dz, l, w, q) => { const s = [-dz * w, 0, dx * w], e = [x + dx * l, y + dy * l, z + dz * l], up = [dx * .35, .9, dz * .35]; P.push(x - s[0], y, z - s[2], x + s[0], y, z + s[2], ...e); for (let i = 0; i < 3; i++) { N.push(...up); const t = q * (i === 2 ? 1.35 : .72); C.push(c[0] * t, c[1] * t, c[2] * t); } };
  const twig = (x0, z0, a, L, n) => { const ca = Math.cos(a), sa = Math.sin(a); for (let i = 0; i < n; i++) { const u = (i + r() * .6) / n, x = x0 + ca * L * u, z = z0 + sa * L * u, y = .05 * Math.sin(x * 3.1) - .10 * x * x; for (const s of [-1, 0, 1]) { const b = a + s * (.75 + r() * .3), ly = s ? .05 + r() * .28 : .75; needle(x, y, z, Math.cos(b), ly, Math.sin(b), .085 + .035 * r(), .0068, .65 + .35 * u + .25 * r()); } } };
  twig(0, 0, 0, 1, 34); for (let i = 0; i < 6; i++) { const u = .16 + i * .13, L = .42 * (1 - u * .62); for (const s of [-1, 1]) twig(u, 0, s * (.72 + r() * .18), L, Math.round(L * 30)); } return geo(P, N, C); }
export function tree(b) { // the one in the day room at Christmas. About 2.3 m, in a red pot, and somebody has taken trouble over it
  const F = [[.030, .105, .040], [.040, .135, .050], [.024, .088, .046]].map((c, i) => frond(i + 1, c)), H0 = .36, H1 = 2.16, R = y => (1 - (y - H0) / (H1 - H0)) * .60 + .05, cyl = (a, c, h, s = 28) => new THREE.CylinderGeometry(a, c, h, s); let k = 0;
  b.add('paint', cyl(.185, .145, .29, 34), [0, .145, 0], undefined, 1, 0x8f2f25); b.add('paint', new THREE.TorusGeometry(.187, .013, 10, 40), [0, .29, 0], [PI / 2, 0, 0], 1, 0xa83a2d); b.add('cloth', cyl(.172, .172, .02, 30), [0, .272, 0], undefined, 1, 0x3a2a1c); b.add('wood', cyl(.012, .042, 1.95, 12), [0, 1.24, 0], undefined, 1, 0x4a3322);
  b.add('leaf', new THREE.ConeGeometry(.24, 1.70, 22, 1, true), [0, 1.18, 0], undefined, 1, 0x1b3a1d); // the dark in the middle of it
  for (let j = 0; j < 17; j++) { const y = H0 + .04 + (H1 - H0) * .95 * (j / 16) ** .94, n = Math.round(5 + 9 * R(y) / .65), L = R(y) * 1.10; for (let i = 0; i < n; i++) { k++; const a = (i + hash(k) * .5) / n * 2 * PI + j * 1.37, l = L * (.86 + .26 * hash(k + 500)), dn = -.34 + .80 * (j / 16) + (hash(k + 900) - .5) * .18; b.push([0, y, 0], [0, a, 0]); b.add('leaf', F[k % 3], undefined, [(hash(k + 77) - .5) * .5, 0, dn], [l, Math.max(.30, l), Math.max(.30, l)]); b.pop(); } }
  const at = (u, a, o = 0) => { const y = H0 + .06 + (H1 - H0 - .1) * u, r = R(y) + o; return [Math.cos(a) * r, y - .02, Math.sin(a) * r]; };
  // glass balls, each on a little gold cap
  for (let i = 0; i < 40; i++) { const u = 1 - Math.sqrt((i + .5) / 40), p = at(u * .97, i * 2.39996, .035), s = .027 + .011 * hash(i + 40); b.add('enamel', new THREE.SphereGeometry(s, 22, 16), p, undefined, 1, [0xa8141a, 0xd29a28, 0xb9c3c8, 0x1f5f78, 0x8f1f3c][i % 5]); b.add('metal', cyl(.007, .008, .010, 10), [p[0], p[1] + s + .003, p[2]], undefined, 1, 0xd8b25a); }
  // a string of lights, and tinsel, going round and down
  const wire = []; for (let i = 0; i <= 260; i++) { const u = 1 - i / 260; wire.push(new THREE.Vector3(...at(u * .95, u * 31, .012 + .010 * Math.sin(i * .9)))); } b.add('paint', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 420, .0022, 4), undefined, undefined, 1, 0x10240f);
  for (let i = 3; i < 260; i += 4) { const p = wire[i]; b.add('glowp', new THREE.SphereGeometry(.0095, 10, 8), [p.x * 1.02, p.y + .010, p.z * 1.02], undefined, [1, 1.5, 1], [0xffe2a8, 0xffb36a, 0xffd0c0][i % 3]); }
  { const Q = [], N = []; for (let i = 0; i < 1500; i++) { const u = 1 - i / 1500, [x, y, z] = at(u * .93, u * 24 + 1.6, .030), d = [hash(i) - .5, hash(i + 3000) - .5, hash(i + 6000) - .5], l = .030; Q.push(x, y, z, x + d[0] * l * 2, y + d[1] * l * 2, z + d[2] * l * 2, x + d[2] * .008 + d[0] * l, y + .004 + d[1] * l, z + d[1] * .008 + d[2] * l); for (let j = 0; j < 3; j++) N.push(d[1] * 2, .6, d[0] * 2); } b.add('metal', geo(Q, N), undefined, undefined, 1, 0xe0c271); }
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? .043 : .105; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } b.add('metal', new THREE.ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelThickness: .016, bevelSize: .010, bevelSegments: 1 }), [0, H1 + .125, -.003], undefined, 1, 0xf0c95c);
  for (const [x, z, w, h, d, a, c, r] of [[.34, .22, .24, .15, .18, .4, 0x2f5a6b, 0xe8dcc0], [-.30, .30, .18, .20, .18, -.3, 0xa8342c, 0xe2b64c], [.10, .42, .26, .09, .20, .12, 0xd9cba6, 0xa8342c], [-.40, -.06, .20, .12, .26, .9, 0x4d6f45, 0xe8dcc0]]) { b.push([x, h / 2, z], [0, a, 0]); b.add('paint', rbox(w, h, d, .006), undefined, undefined, 1, c); b.add('cloth', rbox(w + .003, h + .003, .022, .002), undefined, undefined, 1, r); b.add('cloth', rbox(.022, h + .003, d + .003, .002), undefined, undefined, 1, r); for (const q of [-1, 1]) b.add('cloth', new THREE.TorusGeometry(.022, .006, 6, 18), [q * .020, h / 2 + .014, 0], [.5, 0, q * .5], [1.2, .7, 1.4], r); b.pop(); } }
// a bathroom mirror with steam on it: the room is in there, but you can't make anything out. old: 0 looked after, 1 not
export function mirror(b, w = .42, h = .56, old = 0, frame = 0xb9bdb8) {
  const nx = 20, ny = 28, g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position, C = new Float32Array(p.count * 3), mixv = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t), up = old < 0 ? [.80, .84, .82] : old ? [.15, .18, .16] : [.62, .60, .50], mid = old < 0 ? [.66, .70, .67] : old ? [.085, .105, .095] : [.40, .37, .27], lo = old < 0 ? [.50, .60, .55] : old ? [.030, .048, .044] : [.13, .20, .16]; /* -1: a white room */ old = old > 0;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, y = p.getY(i) / h, n = Math.sin(x * 9 + y * 5) * .5 + Math.sin(x * 17 - y * 11 + 2) * .3; let c = mixv(lo, mid, ss(-.30, -.10, y + n * .03)); c = mixv(c, up, ss(.05, .5, y + .10 * Math.sin(x * 5) + n * .03)); const gl = Math.exp(-(((x - .12) / .24) ** 2) - ((y - .30) / .09) ** 2) * (old ? .10 : .55), e = Math.min(.5 - Math.abs(x), (.5 - Math.abs(y)) * h / w), dk = old ? 1 - .75 * (1 - ss(0, .10 + .07 * n, e)) : 1 - .12 * (1 - ss(0, .06, e)); for (let j = 0; j < 3; j++) C[i * 3 + j] = (c[j] + gl) * dk; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); b.add('enamel', g, [0, 0, .0125]); b.add('metal', rbox(w + .012, h + .012, .02, .006), undefined, undefined, 1, old ? 0x3a3a34 : 0x8c918c);
  for (const s of [-1, 1]) { b.add('metal', rbox(.016, h + .032, .030, .005), [s * (w / 2 + .006), 0, .003], undefined, 1, frame); b.add('metal', rbox(w + .028, .016, .030, .005), [0, s * (h / 2 + .006), .003], undefined, 1, frame); } }
// Nana's hair: a proper set, every curl rolled. face: +z
export function wig(b) { const CL = (i, k = 1) => { const t = (.80 + .22 * hash(i)) * k; return new THREE.Color(.60 * t, .575 * t, .54 * t).getHex(); }, rx = .088, ry = .112, rz = .104, n = 150;
  b.add('cloth', new THREE.SphereGeometry(1, 30, 20, 0, 2 * PI, 0, 1.95), [0, .012, -.010], [-.42, 0, 0], [rx * .97, ry * .97, rz * .97], 0x8d877c); const up = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) { const a = i * 2.39996, y = 1 - i / n * 1.42, r = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > .46 && y < .40) continue; const o = V3(x / rx, y / ry, z / rz).normalize(), s = (.0125 + .0045 * hash(i + 20)) * (y < -.05 ? 1.15 : 1), tn = 1.7 + hash(i + 50) * .5, d = hash(i + 80) < .5 ? -1 : 1, pts = [];
    for (let j = 0; j <= 22; j++) { const t = j / 22, w = d * t * tn * 2 * PI + i, k = s * (1 - .74 * t); pts.push(V3(Math.cos(w) * k, Math.sin(w) * k, .010 * t + .0015 * Math.sin(w * 2))); } q.setFromUnitVectors(up, o); e.setFromQuaternion(q);
    b.add('cloth', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, s * .33, 7), [x * rx, y * ry + .012, z * rz - .010], [e.x, e.y, e.z], 1, CL(i)); } }
