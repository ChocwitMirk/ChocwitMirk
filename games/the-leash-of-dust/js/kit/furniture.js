// Furniture carried over from It's Just a Dream (js/props.js), unchanged in shape.
import { THREE, rbox, limb, Batch, dynUniforms } from '../engine/world.js';
import { rnd } from '../engine/surfaces.js';
const cyl = (r1, r2, h, s = 14) => new THREE.CylinderGeometry(r1, r2, h, s), sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), tor = (R, r, a = 8, b = 26, arc = 6.283) => new THREE.TorusGeometry(R, r, a, b, arc);
export const quad = (w, h, a = 1, b = 1) => new THREE.PlaneGeometry(w, h, a, b);
const f2 = (g, col, fn) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { c.set(col); fn(c, p.getX(i), p.getY(i), p.getZ(i)); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const bob = (b, x, z, w, d) => b.add('blob', quad(w, d), [x, .012, z], [-Math.PI / 2, 0, 0]);
export { bob as shadowBlob };
export function armchair(b, col = 0xb5764f) {
  bob(b, 0, 0, 1.05, 1.05); const c = (...a) => b.add('cloth', ...a);
  c(rbox(.78, .28, .74, .07, 3), [0, .26, 0], undefined, 1, col); c(rbox(.56, .14, .6, .06, 3), [0, .44, .05], undefined, 1, col); c(rbox(.78, .8, .2, .09, 3), [0, .72, -.3], [-.13, 0, 0], 1, col);
  for (const s of [-1, 1]) { c(rbox(.15, .36, .7, .07, 3), [s * .36, .46, .02], undefined, 1, col); c(rbox(.13, .34, .2, .07, 3), [s * .35, .94, -.26], [-.1, 0, s * .1], 1, col); b.add('wood', cyl(.02, .015, .13), [s * .32, .065, .3], undefined, 1, 0x4a2f1f); }
  c(quad(.36, .3, 6, 6), [0, 1.0, -.215], [-.13, 0, 0], 1, 0xf0e8d8);
}
export function dyn(mats, fill) { const b = new Batch(), u = dynUniforms(), g = new THREE.Group(); fill(b); for (const k in b.lists) { const m = new THREE.Mesh(b.merged(k), mats(k, u)); m.castShadow = k !== 'blob'; g.add(m); } g.userData.u = u; return g; }
export function bed(b, lump = 0, neat = true, quilt = null) { // head at -z, centred
  bob(b, 0, 0, 1.25, 2.2); const m = 0xd6cfbd;
  for (const z of [-1, 1]) { const h = z < 0 ? 1.02 : .82; for (const s of [-1, 1]) b.add('metal', limb([s * .47, .06, z], [s * .47, h, z], .02, .02), undefined, undefined, 1, m); b.add('metal', limb([-.47, h, z], [.47, h, z], .02, .02), undefined, undefined, 1, m); for (let i = 1; i < 6; i++) b.add('metal', limb([-.47 + i * .157, .4, z], [-.47 + i * .157, h, z], .009, .009, 6), undefined, undefined, 1, m); }
  for (const s of [-1, 1]) b.add('metal', rbox(.04, .06, 1.96, .012), [s * .46, .4, 0], undefined, 1, m);
  b.add('cloth', rbox(.94, .2, 1.94, .06, 3), [0, .5, 0], undefined, 1, 0xefe8d8); b.add('cloth', rbox(.62, .14, .4, .07, 4), [0, .655, -.72], [.12, 0, 0], 1, 0xf7f2e6);
  const g = new THREE.BoxGeometry(1.06, .24, 1.42, 26, 5, 34), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let h = y; if (y > .05) { const t = (z + .71) / 1.42, wd = t < .35 ? .2 : .13; h += lump * (.2 * Math.exp(-(x * x) / (wd * wd)) * (t < .92 ? 1 : .55) + (t > .84 ? .07 * Math.exp(-(x * x) / .02) : 0)) + Math.sin(x * 21 + z * 6) * .006 + (neat ? 0 : Math.sin(z * 13 + x * 5) * .018); } p.setXYZ(i, x + Math.sin(z * 26) * .007, h, z); } g.computeVertexNormals();
  if (quilt) b.add(quilt, g, [0, .55, .28]); const cc = quilt ? null : [0xc98a4b, 0xe9dcc0, 0x7d9a86, 0xb5564a]; if (cc) b.add('cloth', f2(g, 0xffffff, (c, x, y, z) => c.set(cc[(Math.floor(x * 6 + 40) * 3 + Math.floor(z * 6 + 40)) % 4])), [0, .55, .28]);
}
export function table(b, w = .5, d = .42, h = .6, col = 0x8a5a38) { bob(b, 0, 0, w * 1.5, d * 1.6); b.add('wood', rbox(w, .035, d, .012), [0, h, 0], undefined, 1, col); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('wood', limb([x * (w / 2 - .04), 0, z * (d / 2 - .04)], [x * (w / 2 - .05), h, z * (d / 2 - .05)], .014, .022, 7), undefined, undefined, 1, col); }
export function lampshade(b, g = 1) { b.add('wood', cyl(.05, .075, .03), [0, .015, 0], undefined, 1, 0x7b4b2d); b.add('wood', cyl(.014, .022, .24), [0, .14, 0], undefined, 1, 0x7b4b2d); b.add('lampc', cyl(.085, .15, .19, 24), [0, .33, 0], undefined, 1, 0xd98d48, g); }
export function plant(b) { b.add('paint', cyl(.15, .11, .26, 18), [0, .13, 0], undefined, 1, 0xa4583a); for (let i = 0; i < 15; i++) { const a = i * 2.4, l = .45 + rnd() * .4, g = new THREE.PlaneGeometry(.075, l, 2, 8), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) / l + .5, w = Math.sin(Math.min(1, t * 1.05) * 3.1) + .1; p.setXYZ(k, p.getX(k) * w, t * l * (1 - t * .25), t * t * l * .55 + Math.abs(p.getX(k)) * .4); } g.computeVertexNormals(); b.add('leaf', g, [0, .24, 0], [0, a, 0], 1, i % 2 ? 0x55743f : 0x6f8a4d); } }
