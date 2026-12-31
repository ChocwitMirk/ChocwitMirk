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
