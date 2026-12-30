// The sitting room, after Christmas. Three of them are watching the telly, with their backs to you, and the door is on the far side.
import { THREE, CS } from './world.js';
import * as M from './models.js';
import { roach } from './roach.js';
import { neckFor } from './neck.js';
const m = c => c * CS, PI = Math.PI, hyp = Math.hypot, V = (x, y, z) => new THREE.Vector3(x, y, z), CH = [[4.9, 6.5], [6.6, 6.2], [8.3, 6.5]], TX = 6.6, TZ = 3.3;
export function ladiesRoom(c) {
  const { S, b, sit, box, setPlan, Plan, P, put } = c, p = new Plan(11, 10); setPlan(p); p.rect('N', 0, 1, 11, 8).rect('X', 9, 0, 1, 1); p.set('h', 9, 1, 5).set('h', 5, 9, 3, 6); for (const x of [2, 7]) p.set('h', x, 1, 2); for (const z of [3, 6]) p.set('v', 0, z, 2);
  p.lamp(5.5, 3.7, 0, 1.9, .8, false).lamp(9.5, 2.0, 1, 1.5).lamp(5.5, 7.0, 2, 1.7).lamp(9.5, .5, 1, 1.6); p.finish();
  put(TX, TZ, 0, P.telly, .8, .5); CH.forEach(([x, z], i) => sit(x, z, PI + (i - 1) * .16, { i: [2, 4, 1][i] })); put(m(.7), m(8.3), .5, P.plant, .3); put(m(10.2), m(7.9), -.6, P.wheelchair, .6); put(m(1.2), m(1.8), .7, b => P.table(b, .8, .8, .6), .8);
  P.chain(b, [m(.2), 2.6, m(1.3)], [m(5.4), 2.6, m(1.3)], .55); b.push([m(4.3), 1.62, m(1) + .08]); P.photo(b, 2, .9); b.pop(); b.push([.08, 1.6, m(5)], [0, PI / 2, 0]); P.photo(b, 4, .95); b.pop(); b.push([m(11) - .08, 1.6, m(4.6)], [0, -PI / 2, 0]); P.photo(b, 1, .46); b.pop();
  S.start = [TX, m(8.1)]; S.look = [TX, .95, 6]; S.goal = [m(9.5), m(.5)]; S.doorsFn = d => { S.out = d('h', 9, 1, -1, { col: 0x8a5b3d, turn: 1 }); };
}
// --- a body whose joints have stopped agreeing with each other
const J = [['LeftForeArm', 2.3, 1.2, 2.2], ['RightForeArm', 2.3, 1.2, 2.2], ['LeftArm', 1.3, .8, 1.5], ['RightArm', 1.3, .8, 1.5], ['LeftHand', 1.5, .5, 1.5], ['RightHand', 1.5, .5, 1.5], ['LeftLeg', 1.15, .5, .75], ['RightLeg', 1.15, .5, .75], ['LeftUpLeg', .45, .5, .42], ['RightUpLeg', .45, .5, .42], ['LeftFoot', .7, .9, .6], ['RightFoot', .7, .9, .6], ['Spine', .55, .5, .5], ['Spine1', .45, .6, .5], ['Neck', .6, .8, .8], ['Head', .5, .9, 1.0]];
export function broken(X, g) {
  const D = g.userData, st = J.map(([n, x, y, z]) => ({ n, lim: [x, y, z], a: [0, 0, 0], to: [0, 0, 0], v: [0, 0, 0] })), w = V(); let next = 0, walk = 0; const R = X.R;
  const snap = (q, k = 1) => { q.to = q.lim.map(l => (Math.random() < .5 ? -1 : 1) * R(.35, 1) * l * k); };
  // k: how broken she is. low: 1 folded up on herself, 0 standing
  return { snapAll: k => st.forEach(q => snap(q, k)), step(dt, speed, k, low = 0) {
    if ((next -= dt) < 0) { next = R(.16, .46) / (.4 + k); const n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) snap(st[Math.random() * st.length | 0], k); X.A.play(n > 2 && Math.random() < .5 ? 'crunch' : 'bone', [g.position.x, R(.4, 1.5), g.position.z], .55 + .2 * n); }
    D.rest(); walk += speed * dt; D.play('Walking', walk / 1.1, 1); if (low) { D.turn('Spine', 1.0 * low, 0, 0); D.turn('Spine2', .7 * low, 0, 0); D.turn('LeftUpLeg', -1.5 * low, 0, 0); D.turn('RightUpLeg', -1.3 * low, 0, .3 * low); D.turn('LeftLeg', 2.1 * low, 0, 0); D.turn('RightLeg', 2.0 * low, 0, 0); }
    for (const q of st) { for (let i = 0; i < 3; i++) { q.v[i] += ((q.to[i] - q.a[i]) * 420 - q.v[i] * 21) * dt; q.a[i] += q.v[i] * dt; q.a[i] = Math.max(-2.6, Math.min(2.6, q.a[i])); } const j = X.opt.calm ? 0 : .035 * k; D.turn(q.n, q.a[0] + R(-j, j), q.a[1], q.a[2] + R(-j, j)); }
    g.updateMatrixWorld(true); let lo = 9; for (const n of ['LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot', 'LeftLeg', 'RightLeg', 'LeftHand', 'RightHand', 'Head']) { const y = D.bone[n].getWorldPosition(w).y; lo = Math.min(lo, y - (n === 'Head' ? .1 : 0)); } g.position.y += (.03 - lo) * Math.min(1, dt * 22); } };
}
export function ladies(X, T) {
  const { S, A, P, G, Z, R } = X, { think, first, put3, bring, shine } = T, light = (x, z, u) => S.plan.sample(x, 1.2, z, u); let k = 0, t = 0, one = null, spin = 0, crack = 0, bug = null, r = null, gown = null, B = null, vis = 0, br = 1.6, sp = 0, freeze = 0, met = 0;
  A.mix({ room: .12, buzz: .05, drone: .16, high: 0, breath: 0, static: .5 }, 2); S.lampK = [1, .12, .55, 1]; S.out.locked = true; S.out.msg = 'They haven\'t finished watching.'; G.wobTo = .15;
  { const w = 48, h = 36, dt = new Uint8Array(w * h * 4), tx = new THREE.DataTexture(dt, w, h); tx.colorSpace = THREE.SRGBColorSpace; const q = new THREE.Mesh(new THREE.PlaneGeometry(.46, .36), new THREE.MeshBasicMaterial({ map: tx })); q.position.set(TX - .06, .29, TZ + .272); S.group.add(q); S.tv = { t: tx, dt, w, h, x: TX, z: TZ }; }
  let bells = null, was = S.dispose; A.pack?.(12); S.dispose = () => { bells?.stop?.(.1); was(); };
  const L = S.residents.slice(), hide = q => { q.g.visible = false; if (q.body) q.body.visible = false; const i = S.residents.indexOf(q); if (i >= 0) S.residents.splice(i, 1); }, at = (i, y = 1.1) => [CH[i][0], y, CH[i][1]];
  bring(X, 'crawler', { scale: .50 }, g => { g.visible = false; g.pose = (a, b) => M.crawlPose(g, a, b); g.userData.step = null; bug = g; r = roach(X, g, (plan, x, z, u) => { plan.sample(x, 1.2, z, u); }); });
  bring(X, 'gown', { scale: .93, arms: 1 }, g => { g.visible = false; g.userData.step = null; gown = g; B = broken(X, g); });
  const look = (x, y, z, s = 1.1) => { G.turnTo = [x, y, z]; X.after(s, () => { G.turnTo = null; }); };
  X.after(2.2, () => think(X, 'Christmas was over.|They hadn\'t noticed.'));
  // the head: by degrees, then all the way, then again because it can
  const PATH = [[0, .0], [.5, .55], [1.15, 1.1], [1.7, 1.75], [2.3, 2.45], [2.9, PI], [5.0, PI], [5.35, 3.9], [5.8, 4.7], [6.2, 5.5], [6.6, 2 * PI], [7.1, 2 * PI], [7.75, 5 * PI]];
  const yawAt = s => { for (let i = 1; i < PATH.length; i++) if (s < PATH[i][0]) { const [a, u] = PATH[i - 1], [b, v] = PATH[i], q = (s - a) / (b - a), e = v === u ? 0 : i === PATH.length - 1 ? q * q : 1 - Math.pow(1 - Math.min(1, q * 2.2), 3); return u + (v - u) * e; } return 5 * PI; };
  let neck = null; const twist = y => { // the head rises a little as the neck is wrung
    const s1 = Math.min(1, y / PI); one.g.position.y = 1.12 + .016 * s1; if (!one.body?.children[0]) return; neck ||= neckFor(one, S.plan); neck.set(y); };
  const lamps = v => { S.lampK = v; };
  S.slip = dt => {
    if (X.mode !== 'play') return; t += dt; if (k < 2 && (br -= dt) < 0) { br = 4; A.play('together', L.map(q => [q.x, 1, q.z]), .5); }
    if (k === 0 && !bells) bells = A.clip('jingle', [TX, .6, TZ], .75, { loop: true, wet: .5 }) || null; // they stop when she starts
    if (k === 0 && L[0] && (t > 9 || P.z < 9 && t > 3.2)) { k = 1; t = 0; bells?.stop?.(.03); S.zoomTo = 30; one = L[0]; const i = S.residents.indexOf(one); if (i >= 0) S.residents.splice(i, 1); A.mix({ static: .06, room: .04, drone: .05 }, .6); A.play('switch'); look(CH[0][0], 1.15, CH[0][1], 4.6); }
    if (k === 1) { const y = yawAt(t); one.g.rotation.y = one.base - y; one.g.rotation.z = .10 * Math.sin(y * 1.5) * (t < 7 ? 1 : 0); twist(y); for (const [s] of PATH) if (s > 0 && s <= 6.6 && s - .02 > crack && t >= s - .38 && s !== 5) { crack = s; A.play(s > 2.2 ? 'crunch' : 'bone', at(0), s > 2.2 ? 1.1 : 1.25); if (s > 5) A.play('creak', at(0), .1); }
      if (first(X, 'face', t > 3)) { A.play('swell'); S.lampK = [1.2, .1, .9, 1]; } if (first(X, 'round', t > 5.05)) think(X, 'It kept going.', { far: 2.1, y: 1.65 }); if (first(X, 'whip', t > 7.1)) { A.play('crunch', at(0), 1.4, 1.15); X.after(.62, () => A.play('snapped', at(0), 1.4)); A.play('riser'); Z.tear(.2, .5, .3); } if (t > 7.8) { one.g.rotation.y = one.base + PI; one.g.rotation.z = .14; twist(PI); k = 2; t = 0; S.zoomTo = 0; A.play('sting', .7); A.play('gasp', .7); X.scare(.5); } }
    // the middle one is not in her chair
    if (k === 2 && t > .9 && bug && first(X, 'fall', true)) { X.lampsOut(.42); X.after(.3, () => { hide(L[1]); const c = CH[1], N = (x, z, y = .0) => ({ p: V(x, y, z), n: V(0, 1, 0) }); bug.position.set(c[0], 0, c[1] + .75); r.st.up.set(0, 1, 0); r.st.fwd.set(0, 0, 1); r.st.surf = 'floor'; bug.visible = true; const px = Math.max(2, Math.min(11, P.x)), pz = Math.min(P.z, 10); r.st.route = [N(5.2, 6.9), N(3.1, 7.6), N(4.6, 9.2), N(6.2, 7.2), N(9.6, 8.6), N(8.2, 6.9), N(10.6, 7.4), N(px + (px > 6.6 ? -.2 : .2), pz - 1.05)]; A.play('screech', [c[0], .3, c[1]]); A.play('hiss', [c[0], .3, c[1]]); X.fx({ echo: .3 }, .2); k = 3; t = 0; }); }
    if (k === 3) { if (freeze > 0) { freeze -= dt; r.still(dt * 5); } else { if (Math.random() < dt * 1.9 && r.st.route.length > 1) { freeze = R(.08, .30); A.play('bone', bug.position.toArray()); } const d = r.run(dt, t < .6 ? 3.4 : 6.6); G.turnTo = t < 1.6 ? [bug.position.x, .5, bug.position.z] : null; if (d && !met) { met = 1; t = 0; k = 3.5; bug.rotation.y = 0; A.play('monster', bug.position.toArray()); r.st.fwd.set(P.x - bug.position.x, 0, P.z - bug.position.z); } } }
    if (k === 3.5) { r.still(dt * 9); bug.position.y = .10 * Math.min(1, t * 5) + (X.opt.calm ? 0 : R(-.012, .012)); if (first(X, 'nose', t > .7)) { A.play('screech', bug.position.toArray()); X.Pad.rumble(.8, .8, 350); G.shake = X.opt.calm ? .1 : .45; const w = P.x > 6.6 ? .1 : m(11) - .1, sx = P.x > 6.6 ? 1 : -1; r.st.route = [{ p: V(P.x - sx * 1.3, 0, P.z - .3), n: V(0, 1, 0) }, { p: V(w + sx * .4, 0, 8.4), n: V(0, 1, 0) }, { p: V(w, .3, 8.2), n: V(sx, 0, 0) }, { p: V(w, 2.5, 7.4), n: V(sx, 0, 0) }, { p: V(w + sx * .3, 2.75, 7), n: V(0, -1, 0) }, { p: V(6, 2.75, 5), n: V(0, -1, 0) }, { p: V(1.2, 2.75, 1.8), n: V(0, -1, 0) }]; k = 4; t = 0; } }
    if (k === 4 && r.run(dt, 8.4)) { bug.visible = false; } if (k === 4 && t > 2.4) { k = 5; t = 0; bug.visible = false; }
    // and the last one gets up
    if (k === 5 && gown && first(X, 'up', true)) { look(CH[2][0], .9, CH[2][1], 1.6); A.mix({ static: 0, drone: .05, room: .03 }, .4); A.play('creak', at(2)); X.lampsOut(.5); X.after(.34, () => { hide(L[2]); put3(X, gown, CH[2][0], CH[2][1] + .62, 0); gown.visible = true; B.snapAll(.75); A.play('snapped', at(2), 1.3); vis = 1; t = 0; k = 6; lamps([1, .15, 1.15, 1]); }); }
    if (k >= 6 && vis) { const dx = P.x - gown.position.x, dz = P.z - gown.position.z, d = hyp(dx, dz), up = Math.min(1, t / 3.4), low = Math.max(0, 1 - Math.floor(up * 6) / 6 - (up * 6 % 1) * .06); shine(X, gown);
      if (k === 6) { B.step(dt, 0, .55 + up * .4, low); gown.rotation.y = Math.atan2(dx, dz); if (first(X, 'crk', t > .1)) for (let i = 0; i < 9; i++) X.after(i * .36, () => A.play(i % 3 === 1 ? 'crunch' : i === 8 ? 'snapped' : 'bone', [gown.position.x, .5 + i * .11, gown.position.z], 1.1)); if (t > 3.6) { k = 7; t = 0; S.out.locked = false; lamps([.9, 1.25, 1, 1]); A.play('locked', [m(9.5), 1, m(1)]); A.play('swell'); A.mix({ drone: .34, high: .08, static: .3 }, 1.5); think(X, 'The door.|Go round her.', { col: '#ff9a7a', far: 2 }); X.fx({ echo: .14, melt: .06 }, 2); } }
      else if (k === 7) { const lurch = Math.max(0, Math.sin(t * 5.1)) ** 2, v = Math.min(1.05, .45 + t * .05) * (.25 + 1.5 * lurch); const p = S.plan.path(gown.position.x, gown.position.z, P.x, P.z), q = p && p.length > 1 ? p[0] : [P.x, P.z]; const ax = q[0] - gown.position.x, az = q[1] - gown.position.z, l = hyp(ax, az) || 1; gown.position.x += ax / l * v * dt; gown.position.z += az / l * v * dt; const y = Math.atan2(dx, dz) + .35 * Math.sin(t * 3.3), e = Math.atan2(Math.sin(y - gown.rotation.y), Math.cos(y - gown.rotation.y)); gown.rotation.y += e * Math.min(1, dt * 5); B.step(dt, v * 1.3, 1, 0); if ((sp -= dt * (v + .1)) < 0) { sp = .42; A.play('slap', gown.position.toArray()); } if ((br -= dt) < 0) { br = 2.6; A.play('heavy', [gown.position.x, 1.4, gown.position.z], .8); } X.fx({ beat: Math.max(0, .9 - d / 5), red: Math.max(0, .24 - d / 12) }, .5); S.puff = Math.max(.2, 1.1 - d / 6); if (d < .95) { X.grabbed(gown.position.x, gown.position.z, 1.4); return; } if (first(X, 'burst', d < 2.4)) Z.faces(['gown'], { v: .5 }); }
      if (P.z < m(1) - .25) { S.slip = null; X.Z.faces(['gown', 'lady'], { v: .7 }); X.drift(1.2); } }
  };
}
