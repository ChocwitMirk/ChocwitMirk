// The clock. You hear it strike in every part of the house, never the right number and never in the same place. It is in the hallways that change.
import { THREE, rbox, limb, dreamMat, dynUniforms, H } from './world.js';
const cyl = (a, b, h, s = 24) => new THREE.CylinderGeometry(a, b, h, s), PI = Math.PI;
export const wound = X => !!X.store.get('wound', 0);
// a few strikes from somewhere you cannot see
export function chimes(X, dt, before) {
  const S = X.S; if (!before || wound(X)) return; const C = S.chime ||= { t: 24 + Math.random() * 40 }; if (X.G.nurse || X.G.quiet) { C.t = Math.max(C.t, 12); return; } if ((C.t -= dt) > 0) return; C.t = 55 + Math.random() * 75;
  const a = Math.random() * 6.28, r = 8 + Math.random() * 5, at = [X.P.x + Math.sin(a) * r, 1.5, X.P.z + Math.cos(a) * r], n = [2, 3, 4, 5, 7, 9, 13][Math.random() * 7 | 0]; for (let i = 0; i < n; i++) X.after(i * 1.55, () => { if (X.S === S) X.A.play('strike', at, .5, 1); });
  const k = X.store.get('heard', 0) + 1; X.store.set('heard', k); if (k === 1) X.after(n * 1.55 + .6, () => X.say('There\'s a clock somewhere.', 3.5)); else if (k === 3) X.after(n * 1.55 + .6, () => X.say(n === 13 ? 'Thirteen.' : 'That isn\'t what time it is.', 3.5)); else if (k === 5) X.after(n * 1.55 + .6, () => X.say('Somebody ought to wind it.', 3.5));
}
function face() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), g = x.createRadialGradient(256, 256, 40, 256, 256, 256); g.addColorStop(0, '#f2e8cc'); g.addColorStop(.8, '#d9c79a'); g.addColorStop(1, '#8a6d3c'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#3a2614'; x.lineWidth = 5; for (const r of [240, 196]) { x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke(); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; x.lineWidth = i % 5 ? 2 : 6; x.beginPath(); x.moveTo(256 + Math.sin(a) * 198, 256 - Math.cos(a) * 198); x.lineTo(256 + Math.sin(a) * (i % 5 ? 208 : 214), 256 - Math.cos(a) * (i % 5 ? 208 : 214)); x.stroke(); }
  x.fillStyle = '#2b1a0e'; x.font = 'bold 50px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['XIII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i / 12 * 6.283; x.save(); x.translate(256 + Math.sin(a) * 158, 256 - Math.cos(a) * 158); x.rotate(a); x.fillText(t, 0, 0, 66); x.restore(); });
  x.font = 'italic 24px Georgia,serif'; x.fillText('Marigold', 256, 330); x.beginPath(); x.arc(206, 366, 9, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// a longcase clock with its back to -z. Everything that moves is its own piece
export function longcase(X) {
  const S = X.S, g = new THREE.Group(), us = [], add = (fill, p, parent = g) => { const o = S.thing(fill, p); parent.add(o); us.push(o.userData.u); return o; }, dk = 0x4a2814, md = 0x6b3d20;
  add(b => {
    b.add('blob', new THREE.PlaneGeometry(1, .8), [0, .012, .1], [-PI / 2, 0, 0]); const w = (sx, sy, sz, p, c = dk, r = .012) => b.add('wood', rbox(sx, sy, sz, r), p, undefined, 1, c);
    w(.66, .10, .42, [0, .05, .21], md); w(.60, .44, .38, [0, .32, .20]); w(.46, .30, .03, [0, .33, .40], md); w(.66, .05, .42, [0, .56, .21], md);
    for (const s of [-1, 1]) { w(.07, 1.06, .32, [s * .225, 1.11, .17]); w(.045, 1.06, .045, [s * .245, 1.11, .345], md, .02); } w(.46, 1.06, .03, [0, 1.11, .02], 0x0d0705); w(.40, .08, .03, [0, .62, .335], md); w(.40, .06, .03, [0, 1.62, .335], md);
    w(.66, .05, .42, [0, 1.665, .21], md); w(.62, .58, .36, [0, 1.98, .19]); w(.70, .06, .44, [0, 2.29, .21], md); b.add('wood', cyl(.24, .24, .30, 32), [0, 2.30, .20], [PI / 2, 0, 0], [1, 1, .55], dk); for (const x of [-.29, 0, .29]) b.add('metal', new THREE.SphereGeometry(.034, 16, 12), [x, x ? 2.37 : 2.49, .24], undefined, [1, 1.3, 1], 0xc79a3e);
    b.add('metal', new THREE.TorusGeometry(.245, .016, 10, 48), [0, 1.98, .378], undefined, 1, 0xc79a3e); b.add('metal', cyl(.02, .02, .02), [.09, 1.86, .378], [PI / 2, 0, 0], 1, 0x2a1c0c);
  }, [0, 0, 0]);
  const u = dynUniforms(); us.push(u); const dial = new THREE.CircleGeometry(.24, 48); dial.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dial.attributes.position.count * 3).fill(1), 3)); const fm = new THREE.Mesh(dial, dreamMat({ map: face(), roughness: .5 }, { dyn: u })); fm.position.set(0, 1.98, .374); g.add(fm);
  const hand = (l, w, z) => add(b => { b.add('paint', rbox(w, l, .006, .002, 1), [0, l / 2 - .02, 0], undefined, 1, 0x140c08); b.add('paint', new THREE.CircleGeometry(w * 1.3, 14), [0, l * .72, .004], undefined, 1, 0x140c08); }, [0, 1.98, z]), hh = hand(.13, .016, .384), mh = hand(.195, .011, .392);
  const pen = add(b => { b.add('metal', limb([0, 0, 0], [0, -.80, 0], .006, .006, 8), undefined, undefined, 1, 0xb58b3a); b.add('metal', cyl(.085, .085, .018, 36), [0, -.82, 0], [PI / 2, 0, 0], 1, 0xd9aa4a); }, [0, 1.60, .17]);
  const wt = [-1, 1].map(s => add(b => { b.add('metal', limb([0, 1, 0], [0, 0, 0], .003, .003, 5), undefined, undefined, 1, 0x8d7440); b.add('metal', cyl(.032, .032, .20, 20), [0, -.1, 0], undefined, 1, 0xc79a3e); }, [s * .115, .78, .10]));
  const kk = add(b => { b.add('metal', limb([0, 0, 0], [0, 0, .07], .008, .008, 8), undefined, undefined, 1, 0xd9b35a); b.add('metal', new THREE.TorusGeometry(.022, .007, 8, 20), [-.022, 0, .08], undefined, 1, 0xd9b35a); b.add('metal', new THREE.TorusGeometry(.022, .007, 8, 20), [.022, 0, .08], undefined, 1, 0xd9b35a); }, [.09, 1.86, .378]);
  const door = add(b => { for (const s of [-1, 1]) b.add('wood', rbox(.05, 1.0, .025, .008), [.20 + s * .175, 0, 0], undefined, 1, md); for (const s of [-1, 1]) b.add('wood', rbox(.40, .05, .025, .008), [.20, s * .475, 0], undefined, 1, md); b.add('glass', new THREE.PlaneGeometry(.31, .9), [.20, 0, 0]); b.add('metal', new THREE.SphereGeometry(.014, 12, 8), [.365, 0, .022], undefined, 1, 0xd9b35a); }, [-.20, 1.11, .345]);
  S.group.add(g); g.userData = { us, hh, mh, pen, wt, key: kk, door, a: 5.1, t: 0, run: 0 };
  // wind: 0 run down, 1 fully wound
  g.userData.step = (dt, wind) => { const D = g.userData; D.t += dt; D.a += dt * (D.run ? .0015 : 0) + (D.spin || 0) * dt; D.spin = (D.spin || 0) * Math.exp(-dt * 1.7); D.mh.rotation.z = -D.a * 12; D.hh.rotation.z = -D.a; D.pen.rotation.z = (D.run ? .13 : .13 * Math.max(0, 1 - D.t * .0)) * Math.sin(D.t * PI) * (D.run ? 1 : .35); D.wt.forEach((w, i) => { w.position.y += (.74 + wind * .62 - i * .05 - w.position.y) * Math.min(1, dt * 3); }); D.key.rotation.z += ((D.turn || 0) - D.key.rotation.z) * Math.min(1, dt * 7); D.door.rotation.y += ((D.open ? -1.9 : 0) - D.door.rotation.y) * Math.min(1, dt * 2); };
  return g;
}
