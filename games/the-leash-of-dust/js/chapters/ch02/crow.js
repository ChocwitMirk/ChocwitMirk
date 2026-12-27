// The Crow Man, seen once and only as a shape: on a roof against the dust, and then not there.
import { THREE, V } from '../../kit/build.js';
import { Walker } from '../../actors/walker.js';
import * as A from '../../engine/audio.js';
let nevar = null, coming = null, birds = null;
export const readyCrow = () => coming ||= Walker.load('nevar').then(w => { w.mesh.material.color.setScalar(.012); w.mesh.castShadow = false; nevar = w; }).catch(e => console.warn('nevar', e));
const X = 14.40, H = 10.95, Z0 = 24.6; // the roof before the garage, with only sky behind it
function flock(L) {
  if (!birds) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .20, 0, 0, -.16, .46, 0, -.04, 0, 0, .20, -.46, 0, -.04, 0, 0, -.16]), 3)); const m = new THREE.MeshBasicMaterial({ color: 0x120c08, side: THREE.DoubleSide }); birds = Array.from({ length: 7 }, () => { const b = new THREE.Mesh(g.clone(), m); b.frustumCulled = false; return b; }); }
  birds.forEach((b, i) => { L.group.add(b); b.visible = true; b.userData = { p: V(X - .2 + Math.random() * .5, H + .1 + Math.random() * .4, Z0 - 1.4 + i * .55), v: V(-3.5 + Math.random() * 5, 2.2 + Math.random() * 1.6, -2.5 + Math.random() * 4.5), w: 9 + Math.random() * 4, t: -i * .07 }; b.position.copy(b.userData.p); });
}
const fly = dt => { if (birds) for (const b of birds) if (b.visible) { const d = b.userData; d.t += dt; if (d.t < 0) continue; d.p.addScaledVector(d.v, dt * 1.5); d.v.y += dt * .3; b.position.copy(d.p); b.rotation.y = Math.atan2(d.v.x, d.v.z); const q = Math.sin(d.t * d.w) * .34, a = b.geometry.attributes.position; a.setY(2, q); a.setY(4, q); a.needsUpdate = true; if (d.t > 6) b.visible = false; } };
export function hideCrow() { if (nevar) { nevar.group.removeFromParent(); nevar.group.visible = false; } birds?.forEach(b => { b.visible = false; }); }
export async function crowMan(g, L, { onSee } = {}) {
  if (!nevar) return false; const P = g.P; L.group.add(nevar.group); nevar.group.visible = true; nevar.place(X, Z0, Math.atan2(P.x - X, P.z - Z0)); nevar.pos.y = H; if (!L.perch) { L.perch = new THREE.Mesh(new THREE.BoxGeometry(.5, .56, .9), new THREE.MeshBasicMaterial({ color: 0x1c100a })); L.perch.position.set(X + .05, H - .28, Z0); L.group.add(L.perch); } nevar.run && (nevar.rk = 0); nevar.look = { get x() { return P.x; }, get y() { return P.eye - H + 1.4; }, get z() { return P.z; } }; let on = true, H1 = H; const tick = dt => { if (on) { nevar.update(dt); if (nevar.fall) { nevar.fall += dt; nevar.pos.y = H1 - 5 * nevar.fall * nevar.fall; } else nevar.pos.y = H1; } fly(dt); }; nevar.fall = 0; if (!L.crowTick) { L.update.push(dt => L.crowTick?.(dt)); } L.crowTick = tick;
  A.play('caw', [X, H, Z0], 1.6); await g.wait(.5); onSee?.(); g.turnTo = V(X - .5, H + .55, Z0 + .3); g.turnRate = 2.2; g.tween(1.1, k => { g.fx.fov = -46 * k * k * (3 - 2 * k); }); await g.wait(1.9); g.turnTo = null; await g.wait(1.0);
  // he has seen you see him
  nevar.look = null; A.play('wings', [X, H, Z0], .8); flock(L); await g.wait(.25); nevar.fall = 0; g.tween(.25, k => { H1 = H - .5 * k; }); nevar.goTo(X + .05, Z0 + 3.4, { speed: 4.6, stop: .5 }); await g.until(() => nevar.arrived, 2.6); nevar.goTo(X + 5, Z0 + 5.4, { speed: 4.8, stop: .1 }); g.wait(.5).then(() => { nevar.fall = .01; }); g.wait(.5).then(() => g.tween(1.2, k => { g.fx.fov = -46 * (1 - k * k * (3 - 2 * k)); })); await g.wait(1.35); on = false; nevar.group.visible = false; nevar.group.removeFromParent(); g.wait(6).then(() => { if (L.crowTick === tick) L.crowTick = null; }); return true;
}
