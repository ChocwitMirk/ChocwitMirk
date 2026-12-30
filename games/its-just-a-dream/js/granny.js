// The old lady with bones in her. The movements come from the author's animation library, put onto her own body.
import { THREE, CS, rbox, limb, dreamMat, dynUniforms } from './world.js';
import * as M from './models.js';
import { porcelain, frock, dollParts } from './white.js';
const PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// act('walk') starts a movement and lets go of the last one over a moment. step() moves her along
export function actor(X, g) {
  const D = g.userData, a = { n: 'idle', t: 0, p: null, pt: 0, w: 1, f: .35, rate: 1, loop: true, lk: 0, done: false, tilt: 0 };
  a.act = (n, o = {}) => { if (a.n === n && a.loop && o.loop !== false) { a.rate = o.rate || 1; return; } a.p = a.n; a.pt = a.t; a.pl = a.loop; a.n = n; a.t = o.from || 0; a.w = 0; a.f = o.fade || .35; a.rate = o.rate || 1; a.loop = o.loop !== false; a.done = false; };
  const len = n => D.clips?.[n]?.d || 1, at = (n, t, l) => l ? t : Math.min(t, len(n) - .03);
  a.step = (dt, look = null) => { a.t += dt * a.rate; a.pt += dt; a.w = Math.min(1, a.w + dt / a.f); if (!a.loop && a.t >= len(a.n) - .05) a.done = true; const e = a.w * a.w * (3 - 2 * a.w); D.rest(); if (a.p && e < 1) D.play(a.p, at(a.p, a.pt, a.pl), 1); D.play(a.n, at(a.n, a.t, a.loop), a.p ? e : 1);
    a.lk += ((look ?? 0) - a.lk) * Math.min(1, dt * 3); if (Math.abs(a.lk) > .01 || a.tilt) { D.turn('Neck', 0, a.lk * .4, a.tilt * .4); D.turn('Head', 0, a.lk * .6, a.tilt * .6); } a.head?.(); X.S.plan.sample(g.position.x, 1.1, g.position.z, D.us[0]); };
  // one step towards a place. True when she is there
  a.go = (x, z, dt, v = .5, o = {}) => { const dx = x - g.position.x, dz = z - g.position.z, l = Math.hypot(dx, dz); if (l < .07) return true; const k = Math.min(l, v * dt); g.position.x += dx / l * k; g.position.z += dz / l * k; if (!o.keep) a.face(dx, dz, dt, 3.2); if ((a.st = (a.st || 0) + k) > .42) { a.st = 0; X.A.play('walk', [g.position.x, .1, g.position.z], o.v ?? .22); } return false; };
  a.face = (dx, dz, dt, k = 2) => { g.rotation.y += wrap(Math.atan2(dx, dz) - g.rotation.y) * Math.min(1, dt * k); };
  return a;
}
// other clothes: the same shape, a different person
export function dress(g, { card, legs, hair }) { const m = g.userData.mesh, part = M.part('granny'); if (!part) return; m.geometry = m.geometry.clone(); const c = m.geometry.attributes.color, P = [null, card, legs, hair]; for (let i = 0; i < part.length; i++) { const q = P[part[i]]; if (q) c.setXYZ(i, ...q); } c.needsUpdate = true; }
// one of her dolls' heads, where hers was. It looks where hers would have looked
export async function dollHead(X, g, a) {
  const S = X.S, d = await M.load('doll'); if (!d || X.S !== S) return; const D = g.userData, u = D.us[0], hd = D.bone.Head, nk = D.bone.Neck, s = 1.72, o = new THREE.Mesh(dollParts(d)[0].head, dreamMat({ map: porcelain(d.map.image), roughness: .25, side: THREE.DoubleSide }, { dyn: u, lit: true })), ruff = new THREE.Mesh(frock(), dreamMat({ roughness: .85, side: THREE.DoubleSide }, { dyn: u, lit: true }));
  const h = new THREE.Group(); o.scale.setScalar(s); h.add(o); h.position.copy(hd.position).add(new THREE.Vector3(0, -.045, .006)); nk.add(h); ruff.scale.set(1.25, .22, 1.25); ruff.position.set(0, -.062, 0); h.add(ruff); a.head = () => { h.quaternion.copy(hd.quaternion); hd.scale.setScalar(.001); }; a.head(); D.dollhead = h; return h;
}
// a folding card table and a folding chair
export const cardTable = b => { b.add('wood', rbox(.84, .035, .84, .012), [0, .685, 0], undefined, 1, 0x5a3622); b.add('cloth', rbox(.77, .012, .77, .004), [0, .701, 0], undefined, 1, 0x3d6a4e); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('metal', limb([x * .37, 0, z * .37], [x * .35, .67, z * .35], .012, .012, 8), undefined, undefined, 1, 0x6d6258); };
export const foldChair = (b, y = .43) => { b.add('metal', rbox(.42, .025, .40, .01), [0, y, 0], undefined, 1, 0x7a6f60); b.add('cloth', rbox(.39, .035, .37, .014), [0, y + .022, 0], undefined, 1, 0x7d4a3c); for (const x of [-1, 1]) { b.add('metal', limb([x * .2, 0, .2], [x * .2, .92, -.2], .012, .012, 8), undefined, undefined, 1, 0x7a6f60); b.add('metal', limb([x * .2, 0, -.24], [x * .2, y, .12], .012, .012, 8), undefined, undefined, 1, 0x7a6f60); } b.add('metal', rbox(.42, .2, .025, .01), [0, .84, -.185], [-.2, 0, 0], 1, 0x7a6f60); };
