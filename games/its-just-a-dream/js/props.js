// Furniture, residents, the nurse, and the parts of Nana.
import * as Pc from './pieces.js';
import { THREE, rbox, limb, Batch, dynUniforms, H } from './world.js';
import { rnd, AT } from './textures.js';
import * as PH from '../assets/photos.js';
import * as PB from '../assets/photosbad.js';
import * as AR from '../assets/art.js';
import * as VW from '../assets/views.js';
import { body as ladyBody, headOf, lady, ready as ladyReady } from './lady.js';
const cyl = (r1, r2, h, s = 14) => new THREE.CylinderGeometry(r1, r2, h, s), sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), tor = (R, r, a = 8, b = 26, arc = 6.283) => new THREE.TorusGeometry(R, r, a, b, arc);
// put atlas picture i on a geometry whose uvs run 0..1
export function pic(geo, i) { const g = geo.clone(), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, (i % 8 + .01 + .98 * u.getX(k)) / 8, 1 - ((i >> 3) + 1 - .01 - .98 * u.getY(k)) / 8); return g; }
export const quad = (w, h, a = 1, b = 1) => new THREE.PlaneGeometry(w, h, a, b);
export function plate(i, R = .13) {
  const g = new THREE.CircleGeometry(R, 40), n = 5, pts = []; const rings = [0, .5, .7, .76, .86, 1], z = [0, 0, 0, .006, .016, .022];
  for (let k = 0; k < rings.length; k++) pts.push(new THREE.Vector2(rings[k] * R + .0001, z[k] * R * 8));
  const L = new THREE.LatheGeometry(pts, 48); L.rotateX(Math.PI / 2); { const a = L.index.array; for (let k = 0; k < a.length; k += 3) { const t = a[k]; a[k] = a[k + 1]; a[k + 1] = t; } } const p = L.attributes.position, u = L.attributes.uv;
  for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getY(k), p.getX(k)), r = Math.hypot(p.getX(k), p.getY(k)); if (r > R * .72) p.setZ(k, p.getZ(k) + Math.sin(a * 36) * .0025); u.setXY(k, .5 + p.getX(k) / R / 2, .5 + p.getY(k) / R / 2); }
  L.computeVertexNormals(); return pic(L, AT.plate + i);
}
const f2 = (g, col, fn) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { c.set(col); fn(c, p.getX(i), p.getY(i), p.getZ(i)); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };

// ---------- heads: one egg, pushed about ----------
export function head({ gape = 0, blank = 0, skin = 0xd9b49a, old = 1 } = {}) {
  const g = new THREE.SphereGeometry(1, 72, 56), p = g.attributes.position, cols = new Float32Array(p.count * 3), C = new THREE.Color(), dark = new THREE.Color(0x1a0705), flush = new THREE.Color(0xb8705e);
  const G = (x, y, cx, cy, sx, sy = sx) => Math.exp(-((x - cx) ** 2 / sx ** 2 + (y - cy) ** 2 / sy ** 2)), k = 1 - blank;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = z > 0 ? Math.min(1, z * 2.2) : 0; let r = 0, d = 0, fl = 0;
    if (f) {
      const ex = Math.abs(x); const eye = G(ex, y, .36, .12, .17, .13); r -= eye * .17 * (.5 + .5 * k) * f; d += G(ex, y, .36, .1, .13, .085) * (.45 + gape * .55) * k;
      r += G(ex, y, .36, .31, .24, .08) * .06 * f; r += G(ex, y, .5, -.18, .17) * .07 * k * f - G(ex, y, .55, -.42, .16, .2) * .11 * old * f;
      r += (G(x, y, 0, .02, .075, .22) * .12 + G(x, y, 0, -.13, .12, .085) * .2) * k * f; fl += G(x, y, 0, -.14, .13, .09) * .5 + G(ex, y, .48, -.2, .14) * .3;
      const mh = .035 + gape * .24, mw = .25 - gape * .04, m = G(x, y, 0, -.47 - gape * .1, mw, mh); r -= m * (.07 + gape * .38) * k * f; d += Math.pow(m, 1.4) * (.55 + gape) * k; r += (G(x, y, 0, -.38, .22, .045) + G(x, y, 0, -.57 - gape * .3, .2, .05)) * .035 * k * f;
      r += G(x, y, 0, -.86, .24, .15) * .1 * f; fl += G(x, y, 0, -.47, .26, .09) * .5;
    }
    r += Math.sin(y * 34 + x * 7) * .004 * old * (y > .3 || Math.abs(x) > .4 ? 1 : .2);
    const s = 1 + r, jaw = y < 0 ? 1 + y * .2 : 1; p.setXYZ(i, x * s * .078 * jaw, y * s * .112 - (y < -.4 ? gape * .028 * f : 0), z * s * .096 * (y < 0 ? 1 + y * .06 : 1));
    C.set(skin); C.lerp(flush, Math.min(.6, fl * k)); C.lerp(dark, Math.min(1, d)); cols.set([C.r, C.g, C.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals(); return g;
}
// a proper Nana perm
export function perm(b, col = 0xd8d4cf, n = 95) {
  for (let i = 0; i < n; i++) { const a = i * 2.39996, y = 1 - i / n * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > .42 && y < .62) continue; b.add('cloth', sph(.021 + (i * 7 % 5) * .0022, 8, 6), [x * .082, y * .113 + .012, z * .1 - .006], [0, 0, 0], 1, col); }
}
export const glasses = b => Pc.glasses(b), wig = b => Pc.wig(b), mirror = (...a) => Pc.mirror(...a);
export function teeth(b, open = .02) { if (Pc.teeth(b)) return; for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const a = -1.25 + i / 11 * 2.5, x = Math.sin(a) * .03, z = Math.cos(a) * .032; b.add('paint', rbox(.0068, .011, .006, .002, 1), [x, s * (open / 2 + .005), z], [0, a, 0], 1, 0xf1e8cf); b.add('skin', sph(.0062, 7, 5), [x * 1.01, s * (open / 2 + .013), z], [0, a, 0], [1, 1, .9], 0xc4545a); } }

const bob = (b, x, z, w, d) => b.add('blob', quad(w, d), [x, .012, z], [-Math.PI / 2, 0, 0]);
export { bob as shadowBlob };

export function wheelchair(b) {
  const m = 0x8d9297, k = 0x33302e; bob(b, 0, 0, .9, 1);
  for (const s of [-1, 1]) {
    b.add('metal', tor(.29, .014), [s * .29, .3, -.08], [0, Math.PI / 2, 0], 1, k); b.add('metal', tor(.25, .006), [s * .315, .3, -.08], [0, Math.PI / 2, 0], 1, m);
    for (let i = 0; i < 6; i++) b.add('metal', limb([s * .29, .3, -.08], [s * .29, .3 + Math.sin(i * 1.047) * .28, -.08 + Math.cos(i * 1.047) * .28], .003, .003, 4), undefined, undefined, 1, m);
    b.add('metal', tor(.07, .014, 6, 16), [s * .25, .085, .34], [0, Math.PI / 2, 0], 1, k);
    for (const [p, q] of [[[.25, .5, -.24], [.25, .94, -.3]], [[.25, .94, -.3], [.25, .95, -.42]], [[.25, .46, -.22], [.25, .46, .3]], [[.25, .46, .3], [.22, .12, .44]], [[.27, .66, -.24], [.27, .66, .14]], [[.27, .66, .14], [.25, .46, .2]]]) b.add('metal', limb([s * p[0], p[1], p[2]], [s * q[0], q[1], q[2]], .012, .012, 7), undefined, undefined, 1, m);
    b.add('wood', rbox(.05, .03, .3, .012), [s * .27, .68, -.06], undefined, 1, 0x3a2a22); b.add('metal', rbox(.12, .012, .16, .004), [s * .11, .1, .47], [-.2, 0, 0], 1, m);
  }
  b.add('cloth', rbox(.47, .05, .46, .02), [0, .47, 0], undefined, 1, 0x4c3a4a); b.add('cloth', rbox(.47, .46, .04, .02), [0, .73, -.27], [-.12, 0, 0], 1, 0x4c3a4a);
}
export function armchair(b, col = 0xb5764f) {
  bob(b, 0, 0, 1.05, 1.05); const c = (...a) => b.add('cloth', ...a);
  c(rbox(.78, .28, .74, .07, 3), [0, .26, 0], undefined, 1, col); c(rbox(.56, .14, .6, .06, 3), [0, .44, .05], undefined, 1, col); c(rbox(.78, .8, .2, .09, 3), [0, .72, -.3], [-.13, 0, 0], 1, col);
  for (const s of [-1, 1]) { c(rbox(.15, .36, .7, .07, 3), [s * .36, .46, .02], undefined, 1, col); c(rbox(.13, .34, .2, .07, 3), [s * .35, .94, -.26], [-.1, 0, s * .1], 1, col); b.add('wood', cyl(.02, .015, .13), [s * .32, .065, .3], undefined, 1, 0x4a2f1f); }
  c(quad(.36, .3, 6, 6), [0, 1.0, -.215], [-.13, 0, 0], 1, 0xf0e8d8);
}
// a blanket that lies over two knees and hangs down in front and at the sides
function lap(b, col, i) { const nx = 34, nz = 30, g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) * 2, v = .5 - p.getY(k), a = Math.abs(u) * .34, over = Math.max(0, a - .205), l = v * .56, down = Math.max(0, l - .30), x = Math.sign(u) * (Math.min(a, .205) + .030 * Math.min(1, over * 14) + over * .10), hem = Math.sin(u * 9 + i) * .5 + Math.sin(v * 13 + i * 2) * .5; let y = .700 - .040 * Math.exp(-((a / .035) ** 2)) - .02 * Math.max(0, .10 - l) * 10 * 0 + .010 * Math.sin(u * 7 + v * 5 + i); y -= over * .95 + down * .93; const z = .045 + Math.min(l, .30) * .97 + .045 * Math.min(1, down * 12) + down * .22 + (over + down) * .10 * hem; p.setXYZ(k, x + down * .05 * Math.sin(v * 9 + u * 6), y, z); } g.computeVertexNormals(); b.add('cloth2', f2(g, col, (c, x, y, z) => c), undefined, undefined, 1); const q = g.attributes.uv, C = new THREE.Color(col), arr = b.lists.cloth2[b.lists.cloth2.length - 1].attributes, cc = arr.color, uu = arr.uv; for (let k = 0; k < cc.count; k++) { const m = ((Math.floor(uu.getX(k) * 8.999) + Math.floor(uu.getY(k) * 7.999)) % 2) ? .70 : 1; cc.setXYZ(k, C.r * m, C.g * m, C.b * m); uu.setXY(k, uu.getX(k) * .7, uu.getY(k) * .6); } }
// someone who lives here. returns where the head goes.
export function resident(b, o = {}) {
  const cardigan = o.col ?? [0x6f8aa0, 0x9a5b62, 0x7d8f63, 0xb58d4f, 0x77648c][(o.i || 0) % 5], blanket = o.blanket ?? [0x8f4a42, 0x4f6f72, 0xc29a55][(o.i || 0) % 3], sk = 0xd3ab92; if (lady.d) { if ((o.i || 0) % 4 !== 2 || o.nana) lap(b, blanket, o.i || 0); return; }
  b.add('cloth', limb([0, .5, -.12], [0, .98, -.16], .175, .135, 14), undefined, undefined, [1.12, 1, .82], cardigan); b.add('cloth', limb([-.15, .99, -.15], [.15, .99, -.15], .078, .078, 10), undefined, undefined, 1, cardigan);
  b.add('skin', limb([0, 1.0, -.13], [0, 1.13, -.085], .042, .036, 10), undefined, undefined, 1, sk);
  for (const s of [-1, 1]) {
    b.add('cloth', limb([s * .2, .97, -.14], [s * .25, .7, -.06], .058, .048), undefined, undefined, 1, cardigan); b.add('cloth', limb([s * .25, .7, -.06], [s * .13, .65, .2], .046, .035), undefined, undefined, 1, cardigan);
    b.add('skin', sph(.034), [s * .115, .655, .23], [0, 0, 0], [1, .6, 1.3], sk); for (let i = 0; i < 4; i++) b.add('skin', limb([s * .115 + (i - 1.5) * .014, .655, .26], [s * .1 + (i - 1.5) * .015, .632, .315], .0078, .006, 5), undefined, undefined, 1, sk);
    b.add('cloth', limb([s * .1, .42, .33], [s * .1, .13, .42], .05, .042), undefined, undefined, 1, 0xb9a58d); b.add('cloth', sph(.05), [s * .1, .11, .47], undefined, [.9, .7, 1.6], 0x8a5560);
  }
  const g = new THREE.BoxGeometry(.52, .2, .56, 16, 5, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (1 + (y < 0 ? .1 : 0)), y - (z > .15 ? (z - .15) * 1.1 : 0) + Math.sin(x * 40) * .006 + .03 * Math.cos(x * 12), z + Math.sin(x * 34) * .006); } g.computeVertexNormals();
  b.add('cloth', f2(g, blanket, (c, x, y, z) => { if ((Math.floor(x * 12 + 50) + Math.floor(z * 12 + 50)) % 2) c.multiplyScalar(.72); }), [0, .56, .1]);
}
// moving things carry their own light values
export function dyn(mats, fill) { const b = new Batch(), u = Object.assign(dynUniforms(), { uLD: { value: new THREE.Vector3(.3, .9, .35) } }), g = new THREE.Group(); fill(b); for (const k in b.lists) { const q = mats(k, u), m = new THREE.Mesh(b.merged(k), q); if (q.envMap) { m.receiveShadow = true; const e = q.envMapIntensity; m.onBeforeRender = () => { const l = u.uDL.value; q.envMapIntensity = e * Math.min(1, (l.x + l.y + l.z + l.w) * 1.1 + .06); }; } m.castShadow = k !== 'blob' && k !== 'lens'; m.userData.k = k; g.add(m); } g.userData.u = u; return g; }
export const residentBody = o => ladyBody(o);
export function residentHead(mats, o = {}) {
  const real = headOf(o); if (real) { if (o.plate !== undefined) { const m = dyn(mats, b => { b.add('pic', plate(o.plate, .135), [0, .095, .150]); b.add('cloth', tor(.121, .0025, 5, 36), [0, .10, .005], [Math.PI / 2, 0, 0], [1, 1.16, 1], 0x9c4a3a); }); for (const c of m.children) for (const k of ['uDL', 'uDD']) m.userData.u[k].value = real.userData.u[k].value; real.add(m); } return real; }
  return dyn(mats, b => { b.add('skin', head(o), [0, .1, .02]); const w = [0xd8d4cf, 0xb9b3ab, 0xe6e1d6][(o.i || 0) % 3]; b.push([0, .115, .015], [0, 0, 0], 1); perm(b, w, 80); b.pop(); for (const s of [-1, 1]) b.add('skin', sph(.022), [s * .076, .1, .012], undefined, [.45, 1.2, .8], 0xcfa58b); if (o.plate !== undefined) { b.add('pic', plate(o.plate, .135), [0, .1, .125]); b.add('cloth', tor(.1, .0025, 5, 30), [0, .105, .02], [Math.PI / 2, 0, 0], [.95, 1.1, 1], 0x9c4a3a); } });
}
// ---------- the night nurse ----------
// she is not quite all there. First the depth of her, unseen, then her once over it, so you see the hall through her and never her own insides
function haunt(root, mats) { const L = []; root.traverse(o => { if (o.isMesh && o.userData.k && o.userData.k !== 'blob') L.push(o); }); for (const o of L) { const q = mats(o.userData.k, o.parent.userData.u), d = new THREE.Mesh(o.geometry, q); q.colorWrite = false; q.transparent = true; d.renderOrder = 5; d.castShadow = false; const m = o.material; m.defines.D_GHOST = 1; m.transparent = true; m.needsUpdate = true; o.renderOrder = 6; o.parent.add(d); } }
export function nurse(mats) {
  const root = new THREE.Group(), us = [], part = (fill, p, parent = root) => { const g = dyn(mats, fill); g.position.set(...p); parent.add(g); us.push(g.userData.u); return g; };
  const white = 0xcfcabb, st = (c, x, y, z) => { const n = Math.sin(x * 23 + y * 9) * Math.sin(y * 17 - z * 13) * .5 + .5; c.multiplyScalar(.82 + .18 * n); if (y < .95) c.lerp(new THREE.Color(0x4a1d14), Math.min(.85, Math.max(0, (.95 - y) * 1.1 * (.35 + n)))); if (z > .1 && Math.hypot(x - .03, (y - 1.35) * .7) < .1 + n * .07) c.lerp(new THREE.Color(0x5a130d), .8); };
  const prof = [[.2, .42], [.23, .5], [.2, .8], [.165, 1.1], [.125, 1.38], [.11, 1.48], [.15, 1.72], [.165, 1.86], [.11, 1.95], [.04, 1.98]].map(a => new THREE.Vector2(...a));
  const body = part(b => {
    const L = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(44), 36), p = L.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), w = y < 1.3 ? Math.sin(a * 9 + y * 2) * .02 * (1.4 - y) : 0; p.setX(i, p.getX(i) * (1.08 + w * 4)); p.setZ(i, p.getZ(i) * (.78 + w * 4)); } L.computeVertexNormals();
    b.add('cloth', f2(L, white, st)); b.add('cloth', tor(.122, .02, 6, 30), [0, 1.44, 0], [Math.PI / 2, 0, 0], [1.08, .8, 1], 0x3a2624);
    for (const s of [-1, 1]) { b.add('metal', sph(.012), [s * .05, 1.75, .125], undefined, 1, 0x8f7a42); }
    b.add('blob', quad(1, 1), [0, .012, 0], [-Math.PI / 2, 0, 0]);
  }, [0, 0, 0]);
  const legs = [-1, 1].map(s => { const th = part(b => b.add('skin', limb([0, 0, 0], [0, -.44, 0], .04, .036), undefined, undefined, 1, 0x8f8478), [s * .088, .95, 0]), sh = part(b => { b.add('skin', limb([0, 0, 0], [0, -.41, .01], .036, .026), undefined, undefined, 1, 0x8f8478); b.add('paint', sph(.05), [0, -.46, .05], undefined, [.85, .85, 2], 0x2a2522); }, [0, -.44, 0], th); return { th, sh, s }; });
  const neck = part(b => { b.add('skin', limb([0, 0, 0], [0, .26, .1], .04, .034, 10), undefined, undefined, 1, 0x9b8f80); for (let i = 0; i < 4; i++) b.add('skin', tor(.037, .006, 5, 14), [0, .05 + i * .05, .02 + i * .02], [1.2, 0, 0], 1, 0x8a7d6e); }, [0, 1.94, 0]);
  const hd = part(b => { b.add('skin', head({ gape: 1, skin: 0x8f8474 }), [0, .1, 0], undefined, 1.18); const hair = sph(.1, 22, 16); b.add('cloth', hair, [0, .14, -.03], undefined, [1, 1.05, 1.05], 0x14100e); b.add('cloth', sph(.06), [0, .16, -.14], undefined, 1, 0x14100e); b.add('pic', plate(5, .19), [0, .085, .135]); b.add('paint', rbox(.2, .085, .05, .012), [0, .27, .02], [-.25, 0, 0], 1, 0xd9d4c6); b.add('paint', rbox(.012, .05, .01, .002, 1), [0, .275, .05], [-.25, 0, 0], 1, 0x8d1712); b.add('paint', rbox(.05, .012, .01, .002, 1), [0, .275, .05], [-.25, 0, 0], 1, 0x8d1712); }, [0, .26, .1], neck);
  const arms = [-1, 1].map(s => {
    const up = part(b => b.add('cloth', f2(limb([0, 0, 0], [0, -.52, 0], .058, .04, 10), white, (c, x, y) => c.multiplyScalar(.8 + .2 * Math.sin(y * 30)))), [s * .185, 1.86, 0]); up.rotation.z = s * .1;
    const lo = part(b => { b.add('cloth', limb([0, 0, 0], [0, -.14, 0], .042, .046, 10), undefined, undefined, 1, white); b.add('skin', limb([0, -.1, 0], [0, -.54, 0], .026, .02), undefined, undefined, 1, 0x8f8474); b.add('skin', sph(.034), [0, -.58, 0], undefined, [1.1, 1.3, .55], 0x7d7264); for (let i = 0; i < 5; i++) { const x = (i - 2) * .018, m = [x * 1.6, -.72 + Math.abs(i - 2) * .012, .015]; b.add('skin', limb([x, -.6, 0], m, .009, .007, 6), undefined, undefined, 1, 0x7d7264); b.add('skin', limb(m, [x * 1.9, -.86 + Math.abs(i - 2) * .02, .05], .007, .003, 6), undefined, undefined, 1, 0x4a4038); } }, [0, -.52, 0], up);
    return { up, lo, s };
  });
  root.userData = { us, neck, head: hd, arms, body }; root.visible = false; let lx = null, lz = 0, ph = 0, w = 0;
  // long, slow, stiff steps, as far as she has really gone
  root.walk = dt => { const x = root.position.x, z = root.position.z, d = lx === null ? 0 : Math.hypot(x - lx, z - lz); lx = x; lz = z; if (!dt) return; const on = d > .002 && d < .5; w += ((on ? 1 : 0) - w) * Math.min(1, dt * 7); if (on) ph += d * Math.PI / .72; for (const l of legs) { const f = ph + (l.s > 0 ? Math.PI : 0); l.th.rotation.x = -.36 * Math.sin(f) * w; l.sh.rotation.x = (.06 + .62 * Math.max(0, Math.cos(f))) * w; } body.position.y = 0; const y = -.028 * Math.abs(Math.sin(ph)) * w; for (const c of root.children) if (c.userData.y0 !== undefined) c.position.y = c.userData.y0 + y; body.rotation.y = .06 * Math.sin(ph) * w; };
  for (const c of root.children) c.userData.y0 = c.position.y;
  root.pose = (r, t = 0) => { // r: 0 waiting, 1 reaching
    for (const a of arms) { a.up.rotation.x = -r * 1.5 + Math.sin(t * 1.3 + a.s) * .02 - (a.s > 0 ? .06 : 0); a.up.rotation.z = a.s * (.1 + r * .12); a.lo.rotation.x = -.12 - r * .12; }
    neck.rotation.x = .32 + r * .25; hd.rotation.x = -.05 - r * .2; hd.rotation.z = .22 * Math.sin(t * .4 + 2);
  }; root.pose(0); haunt(root, mats); return root;
}
// Nana, put back together
export function nana(mats, { parts = true, knit = false } = {}) {
  const root = new THREE.Group(), body = dyn(mats, b => { resident(b, { col: 0xc9b6cf, blanket: 0xc98a4b, nana: 1 }); if (knit) { b.add('cloth', rbox(.26, .16, .05, .03, 3), [0, .66, .34], [-.7, 0, 0], 1, 0xc8322a); for (const s of [-1, 1]) b.add('metal', limb([s * .1, .68, .22], [-s * .05, .78, .42], .004, .003, 5), undefined, undefined, 1, 0xb9b9b0); } });
  const hd = dyn(mats, b => { b.add('skin', head({ blank: 1, old: .3 }), [0, .1, .02]); b.push([0, .115, .015]); perm(b, 0xe3dfd8, 100); b.pop(); if (parts) { b.add('pic', plate(0, .125), [0, .1, .118]); b.push([0, .122, .15], [0, 0, 0], 1.35); glasses(b); b.pop(); b.push([0, .043, .118], [0, 0, 0], 1.05); teeth(b, .012); b.pop(); } });
  hd.position.set(0, 1.12, -.08); const own = ladyBody({ i: 0, col: 0xc9b6cf }); if (own) body.add(own); root.add(body, hd); root.userData = { us: [body.userData.u, hd.userData.u, ...(own ? [own.userData.u] : [])], head: hd, body }; return root;
}

export function bed(b, lump = 0, neat = true) { // head at -z, centred
  bob(b, 0, 0, 1.25, 2.2); const m = 0xd6cfbd;
  for (const z of [-1, 1]) { const h = z < 0 ? 1.02 : .82; for (const s of [-1, 1]) b.add('metal', limb([s * .47, .06, z], [s * .47, h, z], .02, .02), undefined, undefined, 1, m); b.add('metal', limb([-.47, h, z], [.47, h, z], .02, .02), undefined, undefined, 1, m); for (let i = 1; i < 6; i++) b.add('metal', limb([-.47 + i * .157, .4, z], [-.47 + i * .157, h, z], .009, .009, 6), undefined, undefined, 1, m); }
  for (const s of [-1, 1]) b.add('metal', rbox(.04, .06, 1.96, .012), [s * .46, .4, 0], undefined, 1, m);
  b.add('cloth', rbox(.94, .2, 1.94, .06, 3), [0, .5, 0], undefined, 1, 0xefe8d8); b.add('cloth', rbox(.62, .14, .4, .07, 4), [0, .655, -.72], [.12, 0, 0], 1, 0xf7f2e6);
  const g = new THREE.BoxGeometry(1.06, .24, 1.42, 26, 5, 34), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let h = y; if (y > .05) { const t = (z + .71) / 1.42, wd = t < .35 ? .2 : .13; h += lump * (.2 * Math.exp(-(x * x) / (wd * wd)) * (t < .92 ? 1 : .55) + (t > .84 ? .07 * Math.exp(-(x * x) / .02) : 0)) + Math.sin(x * 21 + z * 6) * .006 + (neat ? 0 : Math.sin(z * 13 + x * 5) * .018); } p.setXYZ(i, x + Math.sin(z * 26) * .007, h, z); } g.computeVertexNormals();
  const cc = [0xc98a4b, 0xe9dcc0, 0x7d9a86, 0xb5564a]; b.add('cloth', f2(g, 0xffffff, (c, x, y, z) => c.set(cc[(Math.floor(x * 6 + 40) * 3 + Math.floor(z * 6 + 40)) % 4])), [0, .55, .28]);
}
export function table(b, w = .5, d = .42, h = .6, col = 0x8a5a38) { bob(b, 0, 0, w * 1.5, d * 1.6); b.add('wood', rbox(w, .035, d, .012), [0, h, 0], undefined, 1, col); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('wood', limb([x * (w / 2 - .04), 0, z * (d / 2 - .04)], [x * (w / 2 - .05), h, z * (d / 2 - .05)], .014, .022, 7), undefined, undefined, 1, col); }
export function lampshade(b, g = 1) { b.add('wood', cyl(.05, .075, .03), [0, .015, 0], undefined, 1, 0x7b4b2d); b.add('wood', cyl(.014, .022, .24), [0, .14, 0], undefined, 1, 0x7b4b2d); b.add('lampc', cyl(.085, .15, .19, 24), [0, .33, 0], undefined, 1, 0xd98d48, g); }
export function wardrobe(b) { bob(b, 0, 0, 1.3, .9); b.add('wood', rbox(1, 2.05, .58, .02), [0, 1.03, 0], undefined, 1, 0x7a4c30); for (const s of [-1, 1]) { b.add('wood', rbox(.45, 1.72, .03, .012), [s * .24, 1.08, .29], undefined, 1, 0x8d5a39); b.add('wood', rbox(.34, 1.5, .02, .01), [s * .24, 1.08, .305], undefined, 1, 0x7d4d31); b.add('metal', sph(.018), [s * .05, 1.1, .325], undefined, 1, 0xb9964f); } }
export function radiator(b) { for (let i = 0; i < 9; i++) b.add('paint', rbox(.075, .56, .09, .03), [-.36 + i * .09, .4, 0], undefined, 1, 0xe8e0cc); b.add('metal', limb([-.42, .13, 0], [-.42, 0, 0], .012, .012, 6), undefined, undefined, 1, 0xbdb5a2); }
export function telly(b) { b.add('wood', rbox(.74, .56, .5, .04, 3), [0, .28, 0], undefined, 1, 0x6b4229); b.add('paint', rbox(.56, .46, .04, .03, 3), [-.06, .28, .245], undefined, 1, 0x2a2624); for (const y of [.4, .3]) b.add('metal', cyl(.022, .022, .03), [.295, y, .26], [Math.PI / 2, 0, 0], 1, 0xb59b63); for (const s of [-1, 1]) b.add('metal', limb([0, .55, 0], [s * .24, .92, -.05], .005, .003, 5), undefined, undefined, 1, 0xa9a9a0); }
export function walker(b) { for (const s of [-1, 1]) { b.add('metal', limb([s * .25, 0, .18], [s * .22, .8, .05], .012, .012), undefined, undefined, 1, 0xaab0b4); b.add('metal', limb([s * .25, 0, -.2], [s * .22, .8, -.03], .012, .012), undefined, undefined, 1, 0xaab0b4); b.add('paint', limb([s * .22, .81, .07], [s * .22, .81, -.07], .018, .018), undefined, undefined, 1, 0x4a4643); for (const z of [.18, -.2]) b.add('paint', cyl(.02, .022, .05), [s * .25, .025, z], undefined, 1, 0x4a4643); } for (const y of [.45, .74]) b.add('metal', limb([-.23, y, .12], [.23, y, .12], .01, .01), undefined, undefined, 1, 0xaab0b4); }
export function trolley(b) { bob(b, 0, 0, .8, 1); for (const y of [.25, .75]) { b.add('metal', rbox(.46, .02, .74, .008), [0, y, 0], undefined, 1, 0x9ea3a5); for (const s of [-1, 1]) b.add('metal', rbox(.012, .05, .74, .004), [s * .23, y + .03, 0], undefined, 1, 0x9ea3a5); } for (const x of [-1, 1]) for (const z of [-1, 1]) { b.add('metal', limb([x * .22, .07, z * .35], [x * .22, .88, z * .35], .01, .01), undefined, undefined, 1, 0x9ea3a5); b.add('metal', tor(.04, .015, 6, 14), [x * .22, .05, z * .35], [0, 1.57, 0], 1, 0x2a2624); } for (let i = 0; i < 9; i++) { b.add('paint', cyl(.034, .026, .07), [-.13 + i % 3 * .13, .8, -.25 + (i / 3 | 0) * .2], undefined, 1, [0xe9e2d0, 0xd6b49a, 0xa9bcae][i % 3]); } }
export function plant(b) { b.add('paint', cyl(.15, .11, .26, 18), [0, .13, 0], undefined, 1, 0xa4583a); for (let i = 0; i < 15; i++) { const a = i * 2.4, l = .45 + rnd() * .4, g = new THREE.PlaneGeometry(.075, l, 2, 8), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) / l + .5, w = Math.sin(Math.min(1, t * 1.05) * 3.1) + .1; p.setXYZ(k, p.getX(k) * w, t * l * (1 - t * .25), t * t * l * .55 + Math.abs(p.getX(k)) * .4); } g.computeVertexNormals(); b.add('leaf', g, [0, .24, 0], [0, a, 0], 1, i % 2 ? 0x55743f : 0x6f8a4d); } }
export function bath(b) { bob(b, 0, 0, 1.1, 2); const pts = [[0, .16], [.22, .17], [.3, .28], [.335, .55], [.365, .57], [.36, .54], [.33, .25], [.24, .12], [0, .11]].map(a => new THREE.Vector2(a[0] + .0001, a[1])); b.add('enamel', new THREE.LatheGeometry(pts, 40), undefined, undefined, [1, 1, 2.15], 0xe9e4d6); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('metal', sph(.045), [x * .2, .06, z * .5], undefined, [1, 1.4, 1], 0x9a7d48); for (const s of [-1, 1]) b.add('metal', limb([s * .06, .57, -.76], [s * .06, .68, -.7], .013, .016), undefined, undefined, 1, 0xb5b9b8); }
export function sink(b) { b.add('enamel', cyl(.075, .1, .62, 18), [0, .31, 0], undefined, 1, 0xe9e4d6); const pts = [[0, .64], [.12, .65], [.18, .7], [.21, .78], [.235, .78], [.215, .68], [.12, .6], [0, .59]].map(a => new THREE.Vector2(a[0] + .0001, a[1])); b.add('enamel', new THREE.LatheGeometry(pts, 32), undefined, undefined, [1.15, 1, .92], 0xefeadd); b.add('metal', limb([0, .78, -.2], [0, .9, -.17], .013, .012), undefined, undefined, 1, 0xb5b9b8); b.add('metal', limb([0, .9, -.17], [0, .88, -.05], .012, .01), undefined, undefined, 1, 0xb5b9b8); }
export function curtain(b, w, h, col) { const g = new THREE.PlaneGeometry(w, h, 90, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * 34) * .032 * (1 - .3 * (p.getY(i) / h + .5))); g.computeVertexNormals(); b.add('cloth2', g, undefined, undefined, 1, col); }
export function frame(b, i, w = .3, h = .36) { b.add('wood', rbox(w + .06, h + .06, .03, .008), [0, 0, .015], undefined, 1, 0x5e3b25); b.add('pic', pic(quad(w, h), i), [0, 0, .033]); }
const wallpic = new THREE.Texture(new Image()); wallpic.colorSpace = THREE.SRGBColorSpace; wallpic.anisotropy = 8; export const photoMap = wallpic; const picReady = new Promise(ok => { wallpic.image.onload = () => { wallpic.needsUpdate = true; ok(); }; wallpic.image.onerror = ok; wallpic.image.src = PH.src; });
// the same pictures gone wrong (the author's edits). At dusk only the lady and the birthday have changed; once it is properly dark, all of them. `spoil` is called as each place is built
const eyeCv = document.createElement('canvas'); eyeCv.width = 1020; eyeCv.height = 1020; export const badEyes = new THREE.CanvasTexture(eyeCv); badEyes.colorSpace = THREE.SRGBColorSpace;
const badpic = new THREE.Texture(new Image()); badpic.colorSpace = THREE.SRGBColorSpace; badpic.anisotropy = 8; export const badMap = badpic; const badReady = new Promise(ok => { badpic.image.onload = () => { badpic.needsUpdate = true; const x = badEyes.image.getContext('2d'), q = .5; x.fillStyle = '#000'; x.fillRect(0, 0, 1020, 1020); for (const [u, v] of PB.eyes) { const g = x.createRadialGradient(u * q, v * q, 0, u * q, v * q, 9); g.addColorStop(0, 'rgba(150,255,200,1)'); g.addColorStop(.3, 'rgba(60,220,130,.75)'); g.addColorStop(1, 'rgba(10,90,40,0)'); x.fillStyle = g; x.fillRect(u * q - 9, v * q - 9, 18, 18); } badEyes.needsUpdate = true; ok(); }; badpic.image.onerror = ok; badpic.image.src = PB.src; });
let spoilt = 0; export const spoil = decay => { spoilt = decay; }; const wrong = i => !!PB.at[i] && spoilt >= (i === 1 || i === 6 ? .3 : .4);
// the author's woods, outside the windows. The same trees by day, at sunset and at night
const arts = new THREE.Texture(new Image()); arts.colorSpace = THREE.SRGBColorSpace; arts.anisotropy = 8; export const artMap = arts; const artReady = new Promise(ok => { arts.image.onload = () => { arts.needsUpdate = true; ok(); }; arts.image.onerror = ok; arts.image.src = AR.src; });
export const views = {}; export const photosReady = Promise.all([picReady, badReady, artReady, ladyReady, ...['day', 'walk', 'dusk', 'night'].map(k => new Promise(ok => { const t = views[k] = new THREE.Texture(new Image()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.image.onload = () => { t.userData.k = t.image.width / t.image.height; t.needsUpdate = true; ok(); }; t.image.onerror = ok; t.image.src = VW[k]; }))]);
// one of the author's pictures, in a real frame: four rails, a gilt slip, the picture set back inside
export function photo(b, i, w, col = 0x4a2a1a, bad = wrong(i)) { const [x, y, W, H, k] = (bad ? PB : PH).at[i], h = w / k, t = .018 + w * .055, g = quad(w, h), u = g.attributes.uv; for (let q = 0; q < u.count; q++) u.setXY(q, x + W * (.004 + .992 * u.getX(q)), y + H * (.004 + .992 * u.getY(q))); for (const s of [-1, 1]) { b.add('wood', rbox(w + t * 2, t, .034, .008), [0, s * (h / 2 + t / 2), .017], undefined, 1, col); b.add('wood', rbox(t, h, .034, .008), [s * (w / 2 + t / 2), 0, .017], undefined, 1, col); b.add('metal', rbox(w, .006, .008, .002, 1), [0, s * (h / 2 - .003), .024], undefined, 1, 0xb08a42); b.add('metal', rbox(.006, h, .008, .002, 1), [s * (w / 2 - .003), 0, .024], undefined, 1, 0xb08a42); } b.add(bad ? 'photobad' : 'photo', g, [0, 0, .016]); }
// one of the author's paintings, in its own frame. w: how wide it is, frame and all. The frame stands out from the wall and the painting sits back inside it
export function painting(b, i, w) {
  const [x, y, W, H, k, u0, v0, u1, v1] = AR.at[i], h = w / k, F = .036, D = .018, side = [0x3a2414, 0x7a5a2c, 0x8d8a84, 0x4a2c18, 0x3c2a1a, 0x7a4f1c, 0x6a441a][i - 1];
  const part = (a, c, d, e, z) => { const g = quad((d - a) * w, (e - c) * h), u = g.attributes.uv; for (let q = 0; q < u.count; q++) u.setXY(q, x + W * Math.min(.997, Math.max(.003, a + (d - a) * u.getX(q))), y + H * Math.min(.997, Math.max(.003, c + (e - c) * u.getY(q)))); b.add('art', g, [((a + d) / 2 - .5) * w, ((c + e) / 2 - .5) * h, z]); };
  part(u0, v0, u1, v1, D); part(0, 0, 1, v0, F); part(0, v1, 1, 1, F); part(0, v0, u0, v1, F); part(u1, v0, 1, v1, F);
  for (const s of [-1, 1]) { b.add('wood', rbox(w, .012, F - .001, .003, 1), [0, s * (h / 2 - .005), F / 2 - .0008], undefined, 1, side); b.add('wood', rbox(.012, h, F - .001, .003, 1), [s * (w / 2 - .005), 0, F / 2 - .0008], undefined, 1, side); }
  for (const v of [v0, v1]) b.add('wood', rbox((u1 - u0) * w, .003, F - D, .001, 1), [((u0 + u1) / 2 - .5) * w, (v - .5) * h, (F + D) / 2 - .0008], undefined, 1, side); for (const u of [u0, u1]) b.add('wood', rbox(.003, (v1 - v0) * h, F - D, .001, 1), [(u - .5) * w, ((v0 + v1) / 2 - .5) * h, (F + D) / 2 - .0008], undefined, 1, side);
}
export function clock(b) { b.add('wood', cyl(.2, .2, .05, 32), [0, 0, .025], [Math.PI / 2, 0, 0], 1, 0x4a3223); const g = new THREE.CircleGeometry(.18, 32); b.add('pic', pic(g, AT.clock), [0, 0, .053]); }
export function chain(b, a, c, sag = .35) { const cols = [0xc8322a, 0xe8a33a, 0x4f86a8, 0x5d9158, 0xead9b0]; const L = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.round(L / .1); for (let i = 0; i <= n; i++) { const t = i / n; b.add('paint2', new THREE.CylinderGeometry(.055, .055, .035, 12, 1, true), [a[0] + (c[0] - a[0]) * t, a[1] - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t], [i % 2 ? 1.57 : 0, i, i % 2 ? 0 : 1.57], 1, cols[i % 5]); } }
