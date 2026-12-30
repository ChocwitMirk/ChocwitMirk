// When the dream slips. Quick flashes of a face, or of what the room is really like, and the longer moments when something else is looking out of your eyes.
import { THREE, U } from './world.js';
import * as M from './models.js';
// how to frame each face: height of the eyes, how far away, how much to turn
const FACE = { lady: [1.70, .62, .10], gown: [1.70, .66, .25], dollnurse: [1.70, .62, -.12], daynurse: [1.72, .60, 0], doctor: [1.72, .62, .15], blue: [1.72, .64, -.2], cleaner: [1.70, .62, -.5], wanderer: [1.70, .70, 0], guest: [1.50, .62, 0] };
export function makeGlitch(rn, lens, cam, get) {
  const L = lens.uniforms, fs = new THREE.Scene(), fc = new THREE.PerspectiveCamera(30, 1.6, .03, 10), rt = new THREE.WebGLRenderTarget(768, 480, { samples: 4, type: THREE.HalfFloatType }), own = {}, R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  fs.background = new THREE.Color(0); L.tf.value = rt.texture; let shots = [], sh = null, shT = 0, last = -9, take = null, base = 0, baseTo = 0, under = null; const Z = { slow: 1, hold: false, get busy() { return !!(sh || shots.length || take); }, get taken() { return take; } };
  // a portrait of one of them, taken in the dark with a torch under the chin
  // the author's own picture of her, for whoever looks too long
  let pic = null; Z.picture = () => pic ||= import('../assets/stare.js').then(q => new Promise(ok => { const t = new THREE.Texture(new Image()); t.colorSpace = THREE.SRGBColorSpace; t.image.onload = () => { t.needsUpdate = true; const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false })); s.background = new THREE.Color(0); s.add(m); Z.stare = { s, m, c: new THREE.OrthographicCamera(-.8, .8, .5, -.5, -1, 1) }; rn.initTexture(t); ok(1); }; t.image.onerror = () => ok(0); t.image.src = q.default; })).catch(e => console.warn('stare', e));
  Z.shoot = (k, o = {}) => {
    if (k === 'stare' && Z.stare) { const { s, m, c } = Z.stare, z = o.zoom || 1, e = Math.max(0, z - 1) / 2, old = rn.getRenderTarget(); m.scale.setScalar(z); m.rotation.z = o.roll || 0; m.position.set(Math.max(-e, Math.min(e, o.x || 0)), Math.max(-e, Math.min(e, (o.y || 0) + (z - 1) * -.03)), 0); m.material.color.setScalar(o.lit || 1.5); rn.setRenderTarget(rt); rn.clear(); rn.render(s, c); rn.setRenderTarget(old); L.fw.value = 1; return true; } L.fw.value = 0; if (k === 'stare') k = 'lady';
    if (!M.has(k)) return false; const X = get(), g = own[k] ||= M.spawn(k, { scale: 1, arms: 1 }), D = g.userData, [y, d, a] = FACE[k] || FACE.lady; for (const q in own) own[q].visible = q === k; if (g.parent !== fs) fs.add(g);
    const u = D.us[0], keep = [U.uLampOn.value.clone(), U.uLampCol.value.clone(), U.uDayCol.value.clone(), U.uAmb.value.clone(), U.uWarp.value, U.uBend.value.clone()]; U.uLampOn.value.set(1, 1, 1, 1); U.uLampCol.value.setRGB(.95, .80, .62); U.uDayCol.value.setRGB(.5, .6, .75); U.uAmb.value.setRGB(.001, .001, .002); U.uWarp.value = 0; U.uBend.value.set(0, 0, 0, 0); u.uDL.value.set(.42, 0, 0, 0); u.uDD.value.set(.004, 1); u.uTint.value.setRGB(...(o.tint || [1, 1, 1])); if (u.uLD) u.uLD.value.set((o.side ?? .35) * 1.6, -.95, .22).normalize();
    g.rotation.y = a + (o.turn || 0); if (D.bones.length) { D.rest(); D.turn(D.bone.Head || 'Head', 0, 0, o.tilt || 0); } const z = o.zoom || 1, dd = d / z; fc.position.set((o.x || 0), y + (o.y || 0), dd + .12); fc.up.set(Math.sin(o.roll || 0), Math.cos(o.roll || 0), 0); fc.lookAt(0, y + (o.y || 0) * .3, 0); fc.updateProjectionMatrix();
    const old = rn.getRenderTarget(); rn.setRenderTarget(rt); rn.clear(); rn.render(fs, fc); rn.setRenderTarget(old); U.uLampOn.value.copy(keep[0]); U.uLampCol.value.copy(keep[1]); U.uDayCol.value.copy(keep[2]); U.uAmb.value.copy(keep[3]); U.uWarp.value = keep[4]; U.uBend.value.copy(keep[5]); return true;
  };
  // A burst is a list of shots: { t: seconds, face, cut: [x, y, z, yaw, pitch, roll], under: {on, off}, hold, gl }. Never more than one burst a second.
  Z.burst = (list, o = {}) => { const X = get(); if (take && !o.force) return false; if (X.T - last < 1.05 && !o.force) return false; last = X.T + list.reduce((a, s) => a + s.t, 0); end(); if (X.opt.calm) { const f = list.find(s => s.face); shots = f ? [{ t: .9, face: f.face, ghost: .34, gl: .1, o: f.o }] : [{ t: .5, gl: .3 }]; const w = list.find(s => s.under?.keep); w?.under.on?.(); w?.under.off?.(); } else shots = list.slice(); if (o.snd !== false) X.A.play('glitch', o.v ?? .5, list.length); return true; };
  Z.tear = (s = .28, k = .7, v = .3) => Z.burst([{ t: s, gl: k }], { v });
  Z.faces = (ks, o = {}) => { const L = []; ks.forEach((k, i) => { L.push({ t: R(.065, .10), face: k, gl: .55, o: { zoom: R(1, 1.9), roll: R(-.35, .35), x: R(-.07, .07), y: R(-.04, .05), turn: R(-.4, .4), side: R(-.8, .8), ...(o.o || {}) } }, { t: R(.05, .12), gl: .75 }); }); L.push({ t: .16, hold: 1, gl: .35 }, { t: .22, gl: .4 }); return Z.burst(L, o); };
  Z.glimpse = (u, o = {}) => Z.burst([{ t: .06, gl: .8 }, { t: o.t || .11, under: u, gl: .12 }, { t: .07, hold: 1, gl: .6 }, { t: .16, gl: .35 }], o);
  // something else is looking out of your eyes
  Z.takeover = (o = {}) => { const X = get(); if (take) return; end(); shots = []; take = { t: 0, d: o.d || 4.4, face: o.face || 'lady', say: o.say, mid: o.mid, done: o.done, next: 0, k: 0 }; X.A.play('rampant', take.d); X.Pad.rumble(.6, .3, 700); };
  Z.base = v => { baseTo = v; };
  function end() { if (sh?.under) { sh.under.off?.(); under = null; } sh = null; }
  Z.clear = () => { end(); shots = []; if (take?.mid && !take.mided) take.mid = null; take = null; Z.kill?.(); Z.ctl = null; Z.slow = 1; Z.hold = false; base = baseTo = 0; L.gl.value = L.fk.value = L.tk.value = 0; };
  Z.tick = dt => {
    const X = get(), c = X.opt.calm ? .28 : 1; base += (baseTo - base) * Math.min(1, dt * 1.2); let gl = base * (.5 + .5 * Math.sin(X.T * 1.7)) * (Math.sin(X.T * 5.3) > .55 ? 1 : .12), fk = 0, tk = 0, fm = 0; Z.hold = false;
    if (take) { const q = take, was = q.t; q.t += dt; const e = q.t / q.d, a = Math.min(1, q.t / .7) * Math.min(1, (q.d - q.t) / .45); tk = Math.max(0, a); Z.slow = 1 - .78 * tk; gl = Math.max(gl, tk * (.10 + .42 * (Math.sin(q.t * 23) * Math.sin(q.t * 7.1) > .5 ? 1 : 0)) + (e > .82 ? .4 : 0));
      if (q.t > q.next) { q.next = q.t + (X.opt.calm ? .5 : R(.10, .24)); q.k++; Z.shoot(q.face, { zoom: 1 + e * 1.5 + R(-.1, .2), roll: R(-.12, .12), x: R(-.05, .05), turn: R(-.5, .5) * (1 - e), tilt: R(-.4, .4), side: R(-.7, .7) }); } fm = 1; fk = M.has(q.face) ? tk * (.62 + .3 * Math.sin(q.t * 9) * Math.sin(q.t * 3.3) + e * .35) : 0;
      if (q.say && !q.said && q.t > q.d * .36) { q.said = 1; X.say(q.say, 2.2); X.A.play('nana', /Punky/.test(q.say) ? 'punky' : /still/.test(q.say) ? 'hold' : 'there', null, 1.15, 1); } if (!q.mided && q.t > q.d * .55) { q.mided = 1; q.mid?.(); } if (q.t >= q.d) { take = null; Z.slow = 1; last = X.T; X.A.play('gasp', .75); X.scare(.5); q.done?.(); } }
    else if (shots.length || sh) {
      if (!sh || (shT -= dt) <= 0) { end(); sh = shots.shift() || null; if (sh) { shT = sh.t; if (sh.face) sh.ok = Z.shoot(sh.face, sh.o); if (sh.under) { under = sh.under; under.on?.(); } sh.snd && X.A.play(...sh.snd); } }
      if (sh) { gl = Math.max(gl, sh.gl || 0); if (sh.ok) { fk = sh.ghost ? sh.ghost * Math.sin(Math.PI * Math.min(1, shT / sh.t)) : 1; fm = sh.ghost ? 1 : 0; } Z.hold = !!sh.hold; if (sh.cut) { const q = sh.cut; cam.position.set(q[0], q[1], q[2]); cam.rotation.set(q[4] || 0, q[3], q[5] || 0); cam.updateMatrixWorld(); } }
    }
    L.gl.value = Math.min(1, gl) * c; L.fk.value = Math.max(0, Math.min(1, fk)) * (fm && X.opt.calm ? .5 : 1); L.fm.value = fm; L.tk.value = tk * (X.opt.calm ? .5 : 1);
    if (under && !X.opt.calm) { L.red.value = Math.max(L.red.value, .55); U.uEyes.value = 1; U.uVeinA.value = 1; L.vig.value += .3; }
  };
  return Z;
}
