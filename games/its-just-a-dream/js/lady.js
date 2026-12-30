// The author's old lady, sat down. Her standing model is bent into a chair as one piece, so the neck, sleeves and hands all belong to her.
import { THREE, dreamMat, dynUniforms } from './world.js';
import { load } from './models.js';
export const lady = {};
const K = .85, UP = 1.108, BACK = -.08, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, V3 = (...a) => new THREE.Vector3(...a);
const WAIST = 1.10, Z0 = -.03;
// below the waist: over the hip, along the thigh, down the shin. One table of where the middle of her is, and which way it is going
const spine = (() => { const L = [], n = 220; let y = (WAIST - 1.6) * K + UP, z = BACK + Z0 * K; const h = WAIST / n; for (let i = 0; i <= n; i++) { const s = WAIST - i * h, a = 1.50 * (1 - sm(.92, 1.10, s)) - 1.24 * (1 - sm(.41, .56, s)) - .24 * (1 - sm(.09, .17, s)), k = s > .92 ? 1 : s > .52 ? .82 : 1.07; L.push([y, z, a]); y -= Math.cos(a) * h * K * k; z += Math.sin(a) * h * K * k; } return s => { const f = clamp((WAIST - s) / h, 0, n - .001), i = f | 0, e = f - i, A = L[i], B = L[i + 1]; return [0, 1, 2].map(j => A[j] + (B[j] - A[j]) * e); }; })();
function lower(v, w) { if (v.y >= WAIST) { v.set(v.x * K, (v.y - 1.6) * K + UP, v.z * K + BACK); return; } const [y, z, a] = spine(v.y), c = Math.cos(a), s = Math.sin(a), o = (v.z - Z0) * K; v.set(v.x * K * (v.y < .8 ? 1 + .18 * sm(.8, .5, v.y) : 1), y + o * s, z + o * c); const ny = w.y, nz = w.z; w.y = ny * c + nz * s; w.z = nz * c - ny * s; }
// from the elbow: up and forward, turning palm down on the way to the wrist
const EL = 1.21, WR = .945;
const arm = s => {
  const top = V3(s * .272, EL, -.055), low = V3(s * .335, WR, -.045), len = low.distanceTo(top), basis = (a, o) => { const x = a.clone().normalize(), y = o.clone().addScaledVector(x, -o.dot(x)).normalize(); return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)); };
  const src = basis(low.clone().sub(top), V3(s, 0, 0)), q0 = new THREE.Quaternion().setFromRotationMatrix(src), q1 = new THREE.Quaternion().setFromRotationMatrix(basis(V3(-s * .40, -.17, .90), V3(s, .0, .35))), inv = src.clone().invert(), n = 90, L = [], E = V3(top.x * K, (EL + .05 - 1.6) * K + UP, top.z * K + BACK), T0 = -.05 / .27, T1 = 1.75, h = (T1 - T0) / n, Q = [];
  for (let i = 0; i <= n; i++) { const t = T0 + i * h, q = q0.clone().slerp(q1, sm(-.16, .30, t)), d = V3(1, 0, 0).applyQuaternion(q); q.premultiply(new THREE.Quaternion().setFromAxisAngle(d, s * 1.42 * sm(.15, .95, t))); const drop = Math.max(0, t - 1.12) * 1.0; if (drop) q.premultiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), drop)); L.push(E.clone()); Q.push(q); E.addScaledVector(V3(1, 0, 0).applyQuaternion(q), h * len * K); }
  return (v, w) => { const o = v.clone().sub(top).applyMatrix4(inv), t = o.x / len, f = clamp((t - T0) / h, 0, n - .001), i = f | 0, e = f - i, q = Q[i].clone().slerp(Q[i + 1], e); o.x = 0; o.multiplyScalar(K).applyQuaternion(q).add(L[i].clone().lerp(L[i + 1], e)); v.copy(o); w.transformDirection(inv).applyQuaternion(q); };
};
const crease = y => y < 1.0 ? .262 : y < 1.06 ? .234 : .234 - (y - 1.06) * .12;
const CARD = [null, 0x9a5b62, 0x7d8f63, 0xb58d4f, 0x6f8aa0, 0x77648c], LEGS = [0xffffff, 0xd9b99a, 0x9fb0d0, 0xe6d6c4], HAIR = [[1, 1, 1], [.74, .71, .68], [1.04, .99, .90], [.60, .52, .45], [.88, .89, .93]];
export const ready = load('lady').then(d => {
  if (!d) return; const P = d.g.attributes.position, N = d.g.attributes.normal, UV = d.g.attributes.uv, I = d.g.index, n = P.count, img = d.map.image, c = document.createElement('canvas'), S = 512; c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, S, S); const px = x.getImageData(0, 0, S, S).data;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), part = new Uint8Array(n), arms = { '-1': arm(-1), 1: arm(1) }, v = V3(), w = V3(), a = V3(), b = V3();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i); w.fromBufferAttribute(N, i); const X = v.x, Y = v.y, Z = v.z, s = X < 0 ? -1 : 1, ax = Math.abs(X), k = Y > EL + .06 ? 0 : Y < 1.055 ? (ax > crease(Y) ? 1 : 0) : sm(-.012, .022, ax - crease(Y));
    a.copy(v); b.copy(w); lower(v, w); if (k) { arms[s](a, b); v.lerp(a, k); w.lerp(b, k).normalize(); } v.toArray(pos, i * 3); w.toArray(nor, i * 3);
    const q = ((clamp(UV.getY(i)) * (S - 1) | 0) * S + (clamp(UV.getX(i)) * (S - 1) | 0)) * 4, r = px[q], g = px[q + 1], bl = px[q + 2], hi = Math.max(r, g, bl), sat = (hi - Math.min(r, g, bl)) / (hi || 1), skin = r > g * 1.18 && r > bl * 1.22;
    // 1 cardigan, 2 trousers, 3 hair
    if (k > .5) part[i] = Y > .965 ? 1 : 0; else if (Y < .78 && Y > .07) part[i] = 2; else if (Y > .78 && Y < 1.585) { const open = .142 - (Y - .85) * .115, white = hi > 190 && sat < .20; part[i] = (Z > .01 && (ax < open || ax < open + .06 && white)) || (Y > 1.40 && Z > -.02 && ax < .10 && (white || skin)) || (Y > 1.53 && ax < .1) ? 0 : 1; } else if (Y > 1.62) part[i] = !skin && hi > 95 && sat < .22 && !(Z > .07 && Y < 1.76 && ax < .095) ? 3 : 0;
  }
  const isHead = i => { const Y = P.getY(i), Z = P.getZ(i); return Y > 1.628 || (Y > 1.565 && Z > .0 && Math.abs(P.getX(i)) < .072); }, isBody = i => P.getY(i) < (P.getZ(i) > .10 ? 1.585 : P.getZ(i) > .015 ? 1.632 : 1.655), hd = [], bd = [];
  for (let t = 0; t < I.count; t += 3) { const T = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; const ys = T.map(q => P.getY(q)); if (T.every(isHead) || (Math.max(...ys) > 1.61 && Math.min(...ys) > 1.565 && T.every(q => Math.abs(P.getX(q)) < .13))) hd.push(...T); if (T.every(isBody)) bd.push(...T); }
  const hp = pos.slice(); for (let i = 0; i < n; i++) { const Y = P.getY(i), k = 1 - .10 * sm(1.555, 1.60, Y) * (Math.abs(P.getX(i)) < .13 ? 1 : 0); pos[i * 3] *= k; pos[i * 3 + 2] = (pos[i * 3 + 2] - BACK + .02) * k + BACK - .02; } // the neck inside the collar is a little slimmer than the one on the head, so it never shows through
  for (let i = 0; i < n; i++) { hp[i * 3 + 1] -= 1.12; hp[i * 3 + 2] -= BACK; }
  const at = (a, k) => new THREE.BufferAttribute(a, k); lady.d = d; lady.part = part; lady.n = n; lady.at = { body: [at(pos, 3), at(nor, 3), UV, new THREE.BufferAttribute(new Uint16Array(bd), 1)], head: [at(hp, 3), at(nor, 3), UV, new THREE.BufferAttribute(new Uint16Array(hd), 1)] }; lady.made = {};
}).catch(e => console.warn('lady', e));
// the same shape in different clothes. Each set of colours is only made once
function dressed(kind, i, col) {
  const key = kind + i + ':' + col; if (lady.made[key]) return lady.made[key]; const [p, n, uv, ix] = lady.at[kind], g = new THREE.BufferGeometry(), C = new Float32Array(lady.n * 3).fill(1), t = new THREE.Color(), tone = [null];
  const cd = col ?? CARD[i % CARD.length]; tone[1] = [1, 1, 1]; if (cd != null) { t.set(cd); const m = Math.max(t.r, t.g, t.b), f = (col != null ? 1.35 : 1.12) / m, wash = col != null ? .10 : .34; tone[1] = [t.r, t.g, t.b].map(q => q * f * (1 - wash) + wash * .95); } t.set(LEGS[i % LEGS.length]); tone[2] = [t.r, t.g, t.b]; tone[3] = HAIR[i % HAIR.length];
  for (let k = 0; k < lady.n; k++) { const q = tone[lady.part[k]]; if (q) C.set(q, k * 3); }
  g.setAttribute('position', p); g.setAttribute('normal', n); g.setAttribute('uv', uv); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(ix); if (kind === 'head') { const h = new Float32Array(lady.n); for (let k = 0; k < lady.n; k++) h[k] = lady.part[k] === 3 ? 1 : 0; g.setAttribute('aHair', new THREE.BufferAttribute(h, 1)); } return lady.made[key] = g;
}
const uni = () => { const u = dynUniforms(); u.uLD = { value: V3(.2, .9, .4) }; return u; };
function mesh(kind, o, u, rot) { const hair = kind === 'head'; const m = new THREE.Mesh(dressed(kind, o.i || 0, kind === 'body' ? o.col : undefined), dreamMat({ map: lady.d.map, normalMap: lady.d.nrm, roughness: .74 }, { dyn: u, lit: true, rot, hair })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
// everything below the neck, for a chair at 0,0 facing +z
export function body(o = {}) { if (!lady.d) return null; const g = new THREE.Group(), u = uni(); g.add(mesh('body', o, u)); g.userData.u = u; return g; }
// the head, turning about the neck. It takes the place of a drawn one, so anything it wears is added by the caller
export function headOf(o = {}) { if (!lady.d) return null; const g = new THREE.Group(), u = uni(); g.add(mesh('head', o, u)); g.userData.u = u; return g; }
