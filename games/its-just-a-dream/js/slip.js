// The first afternoon and the dusk after it. Everything starts almost right.
// Afternoon: 0 almost right, 1 a little odd, 2 everyone is gone, 3 the ladies, 4 the way out. Each step waits for the player, not for a clock.
import { THREE, CS, U } from './world.js';
import * as M from './models.js';
const m = c => c * CS, PI = Math.PI, hyp = Math.hypot;

// the sun is only a lamp, and somebody has the switch
function daylight(X) {
  const { S, A } = X, sun = S.sun, i0 = sun?.intensity || 0, c0 = U.uDayCol.value.clone(); let k = 1, to = 1, back = 0, rate = 60;
  const put = v => { if (S.sun) S.sun.intensity = i0 * v; U.uDayCol.value.copy(c0).multiplyScalar(.05 + .95 * v); }; let level = 1;
  return { off(s = .5, snd = true) { if (snd) A.play('switch'); to = 0; back = s; rate = X.opt.calm ? 5 : 60; }, dim(v, tint) { level = v; if (tint) c0.setRGB(...tint); to = v; rate = 1.4; }, get dark() { return k < .3 * level; }, step(dt) { if (back > 0 && (back -= dt) <= 0) { to = level; rate = X.opt.calm ? 4 : 60; if (!X.dark) A.play('switch', 1); } k += Math.max(-dt * rate, Math.min(dt * rate, to - k)); put(k); }, now: v => put(v), again: () => put(k) };
}
// what it is really like in here. Shown for about a tenth of a second
function truth(X, D, spawn, o = {}) {
  const { S, P } = X, L = []; let keep = [];
  return { on() { const y = P.yaw, d = o.d || 2.5; for (const [k, a, dist] of o.who || [['gown', 0, d]]) { if (!M.has(k)) continue; const g = L.find(q => q.k === k)?.g || (() => { const g = M.spawn(k, { scale: .95, arms: 1 }); S.group.add(g); L.push({ k, g }); return g; })(); const x = P.x - Math.sin(y + a) * dist, z = P.z - Math.cos(y + a) * dist; if (!S.plan.vis(P.x, P.z, x, z)) { g.visible = false; continue; } spawn.put3(X, g, x, z, Math.atan2(P.x - x, P.z - z)); g.userData.us[0].uDL.value.set(1.1, 0, 0, 0); g.visible = true; }
    keep = S.residents.map(r => r.yaw); for (const r of S.residents) { const a = Math.atan2(P.x - r.x, P.z - r.z) - r.base; r.yaw = Math.atan2(Math.sin(a), Math.cos(a)); r.g.rotation.y = r.base + r.yaw; } D?.now(.12); },
    off() { for (const q of L) q.g.visible = false; S.residents.forEach((r, i) => { r.yaw = keep[i] ?? 0; r.g.rotation.y = r.base + r.yaw; }); D?.again(); } };
}
const face = (X, g) => Math.atan2(X.P.x - g.position.x, X.P.z - g.position.z);
// she fills the picture for half a second, then the lights are out and there is nobody there
function leap(X, T, g, o = {}) {
  const { P, G, A, S } = X, d = o.d || .60, y = P.yaw, x = P.x - Math.sin(y) * d, z = P.z - Math.cos(y) * d; T.put3(X, g, x, z, y); g.position.y = (o.y ?? P.eye) - (o.eye || 1.70) * (o.k || .9); g.visible = true; const u = g.userData.us[0]; u.uDL.value.set(.62, 0, 0, 0); u.uDD.value.set(.02, 1); u.uLD.value.set(.55, -.85, .2); G.dark = 0; G.lampForce = 1; G.turnTo = [x, P.eye, z]; P.lock = 1; P.vx = P.vz = 0;
  A.play('sting', 1); A.play('scream', [x, 1.1, z], .9); A.play('screech', [x, 1.2, z]); X.Pad.rumble(1, 1, 700); G.shake = X.opt.calm ? .15 : 1; X.fx({ swirl: .35, echo: .6, red: .25, spin: .6, dir: -1 }, .1); X.Z.tear(.2, .55, 0); let t = 0; const step = g.userData.step; g.userData.step = dt => { t += dt; const j = X.opt.calm ? 0 : .02, q = 1 - Math.min(1, t / .45) * .35; g.position.x = P.x - Math.sin(P.yaw) * d * q + X.R(-j, j); g.position.z = P.z - Math.cos(P.yaw) * d * q + X.R(-j, j); g.rotation.set(0, face(X, g), X.R(-j, j) * 5); if (g.userData.bones.length) { g.userData.rest(); g.rotation.y -= .28; const hd = g.userData.bone.Head, L = Math.min(1, t / .5); if (hd) hd.scale.set(1 + .06 * L, 1 + .42 * L, 1 + .1 * L); g.userData.turn('Head', X.R(-j, j) * 6 + .10, X.R(-j, j) * 6, X.R(-j, j) * 14); } };
  X.after(o.t || .62, () => { X.lampsOut(o.out || 1.3); G.lampForce = 0; G.turnTo = null; P.lock = 0; g.userData.step = step; g.position.y = 0; g.rotation.set(0, 0, 0); g.visible = false; X.fx({ swirl: 0, echo: 0, red: 0, spin: 0 }, 1.2); X.after(.35, () => { A.play('gasp', 1); X.scare(1); }); o.done?.(); });
}

export function afternoon(X, T) {
  const { S, A, P, G, Z, R } = X, { put3, bring, stroll, lookAt, think, near, first } = T, D = daylight(X), ladies = [], C = { g: null, mode: 'walk' }; let k = 0, bird = 4, held = 0, dupT = 0, out = 0, saw = 0, choir = 2, heard = 0; S.odd = 0;
  const under = truth(X, D, T), box = (g, s = .2) => { const p = g.position; S.plan.boxes.push(g.userData.box = [p.x - s, p.z - s, p.x + s, p.z + s]); }, unbox = g => { const i = S.plan.boxes.indexOf(g.userData.box); if (i >= 0) S.plan.boxes.splice(i, 1); };
  S.tick = null; S.sync = 1; S.four.locked = true; S.four.msg = 'Somebody is standing behind it.';
  bring(X, 'cleaner', { scale: .87 }, g => { C.g = g; stroll(X, g, [[m(7), 3.9, 3], [m(18), 3.9, 4], [m(18), 3.1, 0], [m(7), 3.1, 2]], .75); C.walk = g.userData.step; g.userData.step = dt => { if (C.mode === 'walk') C.walk(dt); else C.step?.(dt); }; });
  bring(X, 'guest', { scale: .95, headBone: 7, stand: T.armsIn }, g => { put3(X, g, 19.6, 12.55, .15); box(g); C.man = g; g.userData.step = dt => { const d = hyp(P.x - 19.6, P.z - 12.55); g.userData.pose(0, dt, d < 3.4 ? lookAt(X, g, k ? 2.7 : 1.3) : 0); }; }); // his neck turns a little further than yours does
  // the same lady, once for every time you look away
  const LAD = [[21.9, 5.7, -.9], [20.3, 5.55, .1], [18.9, 5.5, -.1], [15.0, 5.7, .5], [14.1, 12.5, 2.6]]; const lady = (x, z, r) => { if (!M.has('lady')) return null; const g = M.spawn('lady', { scale: .82 }); S.group.add(g); put3(X, g, x, z, r); box(g); ladies.push(g); return g; };
  bring(X, 'lady', { scale: .82 }, g => { put3(X, g, ...LAD[0]); box(g); ladies.push(g); });
  const seen = (g, c = .8) => X.looking(g.position.x, 1.3, g.position.z, c), inDay = () => P.z > 4.9 && P.x > 13 && P.x < 23;

  // everyone gets up at once
  const gone = () => {
    k = 2; S.odd = 2; for (const r of S.residents) if (r.z > 4.8) { r.g.visible = false; if (r.body) r.body.visible = false; r.gone = 1; } else r.stare = true; if (C.man) { C.man.visible = false; unbox(C.man); } D.dim(.30, [.86, .94, .62]); A.mix({ room: .14, drone: .15, buzz: .05, static: .3 }, 2); G.wobTo = .25; Z.base(.22);
    ladies.forEach(unbox); while (ladies.length < 9 && lady(1, 1, 0)) unbox(ladies[ladies.length - 1]); // nose to the wall, both sides, all the way to the corner and round it
    const Q = [[17.6, 2.86, PI], [19.0, 4.38, 0], [21.0, 2.86, PI], [23.6, 4.38, 0], [25.62, 6.4, -PI / 2], [27.16, 7.6, PI / 2], [25.62, 8.9, -PI / 2], [27.16, 10.3, PI / 2], [27.16, 12.3, PI / 2]]; ladies.forEach((g, i) => { put3(X, g, ...Q[i]); g.userData.home = Q[i]; box(g, .17); g.visible = true; });
    if (C.g) { C.mode = 'corner'; unbox(C.g); put3(X, C.g, 26.4, 15.3, 0); C.g.userData.pose(0, 0, 0); C.step = dt => { const d = hyp(P.x - 26.4, P.z - 15.3), s = X.opt.calm ? .1 : 1, j = d < 6 ? s : 0; C.g.userData.pose(0, dt, 0); C.g.userData.turn('Head', .35 + j * .1 * Math.sin(X.T * 41), 0, .25 + j * .2 * Math.sin(X.T * 33)); C.g.userData.turn('Spine', 0, 0, j * .05 * Math.sin(X.T * 29)); }; }
  };
  const turnAll = () => { for (const g of ladies) { if (g.visible) put3(X, g, g.position.x, g.position.z, face(X, g)); } };

  S.slip = dt => {
    D.step(dt); if (X.mode === 'leave' && !out && G.held.includes('glasses')) { out = 1; X.after(.55, () => Z.faces(['daynurse', 'gown', 'dollnurse'], { force: 1, v: .8 })); A.clip('girl', null, .5, { rev: 1, rate: .7 }); }
    if (X.mode !== 'play') return; const t = X.st;
    // the bird sings the same four notes, over and over
    if (k < 2 && (bird -= dt) < 0) { bird = 3.4; A.play('birdSame'); }
    // --- 0: almost right
    if (first(X, 'sun', t > 13)) D.off(.38); // the first time, nobody says anything. The second time, out in the hallway, the child asks
    if (k === 1 && !held && S.hallAt === undefined) S.hallAt = t; if (k === 1 && !held && first(X, 'sun2', t > S.hallAt + 7)) { D.off(.42); X.after(1.7, () => think(X, 'Did somebody|blink the sun?')); }
    if (first(X, 'in hall', P.x > 6.4)) { k = Math.max(k, 1); S.odd = Math.max(S.odd, 1); X.after(.8, () => { A.play('creak', [5.6, 1, 5.3]); }); }
    // --- 1: the cleaner walks until you have passed her. Then she stops walking and is only ever nearer
    if (C.g && C.mode === 'walk' && k === 1 && P.x > C.g.position.x + 1.5 && hyp(P.x - C.g.position.x, P.z - C.g.position.z) > 2 && P.x > 8 && !seen(C.g, 1.3)) { C.mode = 'follow'; let hop = 0, n = 0; C.step = dt => { const g = C.g, d = hyp(P.x - g.position.x, P.z - g.position.z); if (seen(g, 1.35)) { g.userData.pose(0, dt, 0); g.userData.turn('Head', 0, 0, .32); hop = 1.2; if (n > 1) first(X, 'cl', true) && think(X, 'She never moved|when I looked.'); return; } if ((hop -= dt) < 0 && d > 3.1) { hop = R(.7, 1.3); const p = S.plan.path(g.position.x, g.position.z, P.x, P.z); if (p && p.length > 2) { let q = p[Math.min(1, p.length - 2)]; if (S.plan.boxes.some(b => q[0] > b[0] - .34 && q[0] < b[2] + .34 && q[1] > b[1] - .34 && q[1] < b[3] + .34)) q = p[Math.min(2, p.length - 2)]; if (S.plan.boxes.some(b => q[0] > b[0] - .34 && q[0] < b[2] + .34 && q[1] > b[1] - .34 && q[1] < b[3] + .34)) return; n++; put3(X, g, q[0], q[1], Math.atan2(P.x - q[0], P.z - q[1])); g.userData.pose(0, 0, 0); g.userData.turn('Head', 0, 0, .32); A.play('walk', [q[0], .1, q[1]], .45); } } }; }
    if (k === 1 && first(X, 'g1', P.x > 11.2 && P.z < 4.8)) Z.glimpse(under, { v: .4 });
    // --- the day room: they breathe together, and there is more than one of her
    if (k === 1 && inDay() && (choir -= dt) < 0) { choir = 4.05; heard++; const L = S.residents.filter(r => r.z > 4.8).slice(0, 4).map(r => [r.x, 1, r.z]); if (C.man) L.push([19.6, 1.4, 12.55]); A.play('together', L, Math.min(.75, .22 + heard * .09)); }
    if (k === 1 && inDay()) { const n = ladies.length; for (const g of ladies) if (seen(g, .7)) saw += dt; if (n && n < 5 && saw > .7 && (dupT -= dt) < 0) { const q = LAD[n]; if (!X.looking(q[0], 1.2, q[1], 1.5) && hyp(P.x - q[0], P.z - q[1]) > 2 && lady(...q)) { saw = 0; dupT = 1.6; A.play('walk', [q[0], .1, q[1]], .35); } } if (n > 2) first(X, 'dup', true) && think(X, 'There was one of her|a minute ago.');
      if (first(X, 'heads', near(X, 17.6, 7.6, 2.2) && t > 6)) X.after(3.4, () => { if (k === 1) Z.glimpse(truth(X, D, T, { who: [['blue', .5, 2.2], ['gown', -.55, 2.6]] }), { t: .13, v: .5 }); }); }
    // --- 2: you pick them up, and something picks you up
    if (k < 2 && !held && G.held.includes('glasses')) { held = 1; A.hush?.(2.2); X.after(1.5, () => Z.takeover({ d: 4.6, face: 'lady', say: '"Punky?"', mid: gone, done() { D.off(.5); X.after(1.6, () => think(X, 'Everybody got up.|Nobody said goodbye.')); } })); }
    if (k < 2) return;
    // --- 3: the ladies. They turn round when the light does
    if (first(X, 'corridor', P.z < 4.7)) { A.play('musicboxBack', [26.4, 1, 12]); }
    if (first(X, 'turn', P.x > 24.9)) { D.off(1.15); X.lampsOut(1.15); X.after(.5, turnAll); X.after(1.3, () => { A.play('swell'); X.fx({ eyes: .5 }, 4); }); X.after(2.4, () => think(X, 'Don\'t look at them.|They\'ll think you\'re theirs.')); }
    if (first(X, 'near', P.z > 9.3 && P.x > 24.9)) { Z.glimpse(truth(X, D, T, { who: [['dollnurse', .45, 1.9], ['blue', -.5, 2.1], ['gown', 0, 3]] }), { t: .13, v: .7 }); X.after(.5, () => { D.off(.9); X.lampsOut(.9); }); X.after(.95, () => { const Q = [[25.8, 6.9], [26.5, 6.7], [27.1, 7.0], [26.1, 5.9], [26.8, 5.8]]; ladies.slice(0, 5).forEach((g, i) => { unbox(g); put3(X, g, Q[i][0], Q[i][1], 0); g.rotation.y = face(X, g); box(g, .3); }); turnAll(); }); }
    // --- the cleaner has been waiting by the door
    if (C.g && !C.did && P.z > 13.35 && P.x > 24.9 && seen(C.g, 1.6)) { C.did = 1; D.off(.75, true); X.lampsOut(.5); X.after(.46, () => { D.off(0.01, false); leap(X, T, C.g, { k: .87, eye: 1.70, t: .66, out: 1.4, done() { D.off(1.4, false); C.mode = 'gone'; X.fx({ melt: .34, vein: .8, eyes: 1, swirl: .12, trip: .6 }, 5); U.uVeinC.value.set(26.4, 1.3, 20, 9); Z.base(.55); A.mix({ drone: .3, high: .08, buzz: .16, static: .5 }, 2); k = 4; X.after(3.2, () => think(X, 'It isn\'t|the afternoon.', { far: 1.7 })); } }); }); }
    // --- 4: the way out comes apart
    if (k === 4) { if (first(X, 'w1', P.z > 16.6)) Z.faces(['blue', 'doctor'], { v: .6 }); if (first(X, 'w2', P.z > 18.6)) Z.burst([{ t: .1, cut: [1.7, 1.5, 3.2, PI, -.35, .5], gl: .5 }, { t: .1, gl: .7 }, { t: .1, cut: [26.4, 2.5, 5.5, PI, -.25, -.4], gl: .5 }, { t: .15, hold: 1, gl: .5 }], { v: .6 }); U.uBend.value.x = 0; }
  };
}

export function dusk(X, T) {
  const { S, A, P, G, Z, R } = X, { put3, bring, think, first, near } = T; let gown = null, got = 0, tele = 0; Z.base(.12);
  bring(X, 'gown', { scale: .95, arms: 1 }, g => { g.visible = false; gown = g; });
  const here = truth(X, null, T), lots = truth(X, null, T, { who: [['gown', 0, 2.2], ['dollnurse', .6, 2.5], ['blue', -.6, 2.4]] });
  S.slip = dt => {
    if (X.mode !== 'play') return;
    if (first(X, 'd1', P.x > 10.5 && P.x < 14 && P.z < 4.8)) Z.glimpse(here, { v: .45 });
    if (first(X, 'd2', P.x > 24.9 && P.z > 6.6)) Z.takeover({ d: 3.6, face: 'dollnurse', say: '"Hold still, Punkin."' });
    // the telly has been waiting for somebody to come and see
    if (!tele && S.tv && hyp(P.x - S.tv.x, P.z - S.tv.z) < 1.9 && X.looking(13.8, .5, 9.2, 1.6)) { tele = 1; S.tv.off = 1; S.tv.dt.fill(3); for (let i = 3; i < S.tv.dt.length; i += 4) S.tv.dt[i] = 255; S.tv.t.needsUpdate = true; A.play('switch'); A.hush?.(3.4); X.after(.9, () => X.say('It switched itself off.', 2)); X.after(3.1, () => { A.play('sting', 1); A.play('screech', [13.9, .4, 9.2]); Z.burst([{ t: .34, face: 'daynurse', gl: .25, o: { zoom: 1.5, side: -.6 } }, { t: .09, gl: .8 }, { t: .3, face: 'daynurse', gl: .45, o: { zoom: 2.6, roll: .3, side: .5 } }, { t: .3, gl: .6 }], { force: 1, v: .9 }); X.Pad.rumble(1, 1, 500); G.shake = X.opt.calm ? .1 : .7; S.tv.off = 0; X.after(.7, () => { A.play('gasp', .9); X.scare(.8); }); X.after(1.2, () => X.lampsOut(1.2)); }); }
    // she comes in while you have your hands full
    if (!got && G.held.includes('teeth')) { got = 1; X.after(2.45, () => { if (!gown) return; const d = 1.15, x = 24.05, z = 16.2; put3(X, gown, x, z, Math.atan2(P.x - x, P.z - z)); gown.visible = true; gown.userData.us[0].uDL.value.set(.55, 0, 0, 0); let t = 0; gown.userData.step = dt => { t += dt; const tx = P.x + (x - P.x) * .42, tz = P.z + (z - P.z) * .42; G.turnTo[1] = 1.35 + .30 * Math.min(1, Math.max(0, (t - .5) / .2)); if (t > .55) { gown.position.x = x + (tx - x) * Math.min(1, (t - .55) / .22); gown.position.z = z + (tz - z) * Math.min(1, (t - .55) / .22); } gown.rotation.y = face(X, gown); gown.userData.pose(.001, dt, X.opt.calm ? 0 : .2 * Math.sin(X.T * 37)); }; G.turnTo = [x, 1.35, z]; P.lock = 1; A.play('breathOut'); });
      X.after(3.0, () => { if (!gown) return; A.play('screech', [23, 1.2, 16]); A.play('sting', .9); G.shake = X.opt.calm ? .1 : .8; X.fx({ echo: .6, swirl: .3 }, .1); X.Pad.rumble(1, 1, 500); }); X.after(3.32, () => { P.lock = 0; G.turnTo = null; if (gown) { gown.visible = false; X.lampsOut(1.1); X.fx({ echo: 0, swirl: 0 }, 1); Z.faces(['gown', 'blue'], { force: 1, v: .6 }); X.after(.4, () => { A.play('gasp', 1); X.scare(.9); }); } Z.base(.4); }); X.after(9, () => Z.glimpse(lots, { t: .13, v: .6 })); }
    if (got && first(X, 'd3', P.z > 18.4)) Z.faces(['doctor', 'dollnurse', 'gown'], { v: .7 });
  };
}
