// The first afternoon and the dusk after it. Everything starts almost right.
// Afternoon: 0 almost right, 1 a little odd, 2 everyone is gone, 3 the ladies, 4 the way out. Each step waits for the player, not for a clock.
import { wear } from './envy.js';
import { crowd } from './crowd.js';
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
  const { S, A, P, G, Z, R } = X, { put3, bring, stroll, lookAt, think, near, first } = T, D = daylight(X), ladies = [], C = { g: null, mode: 'walk' }; let k = 0, bird = 4, held = 0, dupT = 0, out = 0, saw = 0, choir = 2, heard = 0, mob = null, full = 0, grow = 0, wave = 0, since = 0, away = 0, stall = 0, many = 0; S.odd = 0;
  const under = truth(X, D, T), box = (g, s = .2) => { const p = g.position; S.plan.boxes.push(g.userData.box = [p.x - s, p.z - s, p.x + s, p.z + s]); }, unbox = g => { const i = S.plan.boxes.indexOf(g.userData.box); if (i >= 0) S.plan.boxes.splice(i, 1); };
  S.tick = null; S.hold = () => k === 0 && !S.asked; S.sync = 1; S.four.locked = true; S.four.msg = 'Somebody is standing behind it.';
  bring(X, 'cleaner', { scale: .87 }, g => { C.g = g; stroll(X, g, [[m(7), 3.9, 3], [m(18), 3.9, 4], [m(18), 3.1, 0], [m(7), 3.1, 2]], .75); C.walk = g.userData.step; g.userData.step = dt => { if (C.mode === 'walk') C.walk(dt); else C.step?.(dt); }; });
  bring(X, 'guest', { scale: .95, headBone: 7, stand: T.armsIn }, g => { put3(X, g, 19.6, 12.55, .15); box(g); C.man = g; g.userData.step = dt => { const d = hyp(P.x - 19.6, P.z - 12.55); g.userData.pose(0, dt, d < 3.4 ? lookAt(X, g, k ? 2.7 : 1.3) : 0); }; }); // his neck turns a little further than yours does
  // the same lady, once for every time you look away
  const LAD = [[21.9, 5.7, -.9], [20.3, 5.55, .1], [18.9, 5.5, -.1], [15.0, 5.7, .5], [14.1, 12.5, 2.6]]; const lady = (x, z, r) => { if (!M.has('lady')) return null; const g = M.spawn('lady', { scale: .82 }); S.group.add(g); put3(X, g, x, z, r); box(g); ladies.push(g); return g; };
  bring(X, 'lady', { scale: .82 }, g => { put3(X, g, ...LAD[0]); box(g); ladies.push(g); mob = crowd(X, .82); S.mob = mob; });
  const seen = (g, c = .8) => X.looking(g.position.x, 1.3, g.position.z, c), inDay = () => P.z > 4.9 && P.x > 13 && P.x < 23;

  // when there is no floor left, the lights go, and she is all round you. Then the glasses are on the floor, at your feet
  const shut = () => { full = 1; S.twins = 1; D.off(.75); X.lampsOut(.75); X.after(.3, () => { mob.more(200, 1); mob.ring(); for (const g of ladies) { if (hyp(g.position.x - P.x, g.position.z - P.z) < 1.3) { unbox(g); g.visible = false; } g.rotation.y = face(X, g); } }); X.after(.9, () => { X.Pad.rumble(.4, .5, 500); X.scare(.5); choir = .3; });
    X.after(3.0, () => { const x = P.x - Math.sin(P.yaw) * .60, z = P.z - Math.cos(P.yaw) * .60, fx = P.x - Math.sin(P.yaw) * 1.05, fz = P.z - Math.cos(P.yaw) * 1.05; S.laid(x, .012, z); A.play('place', [x, .05, z]); X.after(.35, () => { G.turnTo = [x, .50, z]; X.after(1.4, () => { G.turnTo = null; }); }); X.after(1.1, () => { X.floatText('Nana\'s glasses!|Nana never leaves|without her glasses...', fx, .60, fz, { top: 1, now: 1, size: .13, d: 7 }); full = 2; S.twins = 0; }); }); };
  // everyone gets up at once
  const gone = () => {
    k = 2; S.odd = 2; G.cp = 1; X.store.set('at', [0, 1]); mob?.clear(); for (const r of S.residents) if (r.z > 4.8) { r.g.visible = false; if (r.body) r.body.visible = false; r.gone = 1; } else r.stare = true; if (C.man) { C.man.visible = false; unbox(C.man); } D.dim(.30, [.86, .94, .62]); A.mix({ room: .14, drone: .15, buzz: .05, static: .3 }, 2); G.wobTo = .25; Z.base(.22);
    ladies.forEach(unbox); while (ladies.length < 9 && lady(1, 1, 0)) unbox(ladies[ladies.length - 1]); // nose to the wall, both sides, all the way to the corner and round it
    const Q = [[17.6, 2.86, PI], [19.0, 4.38, 0], [21.0, 2.86, PI], [23.6, 4.38, 0], [25.62, 6.4, -PI / 2], [27.16, 7.6, PI / 2], [25.62, 8.9, -PI / 2], [27.16, 10.3, PI / 2], [27.16, 12.3, PI / 2]]; ladies.forEach((g, i) => { put3(X, g, ...Q[i]); g.userData.home = Q[i]; box(g, .17); g.visible = true; });
    if (C.g) { C.mode = 'corner'; C.g.visible = true; unbox(C.g); put3(X, C.g, 26.4, 15.3, 0); C.g.userData.pose(0, 0, 0); C.step = dt => { const d = hyp(P.x - 26.4, P.z - 15.3), s = X.opt.calm ? .1 : 1, j = d < 6 ? s : 0; C.g.userData.pose(0, dt, 0); C.g.userData.turn('Head', .35 + j * .1 * Math.sin(X.T * 41), 0, .25 + j * .2 * Math.sin(X.T * 33)); C.g.userData.turn('Spine', 0, 0, j * .05 * Math.sin(X.T * 29)); }; }
  };
  const turnAll = () => { for (const g of ladies) { if (g.visible) put3(X, g, g.position.x, g.position.z, face(X, g)); } };

  // you looked at them before. You wake up with the glasses still in your hand, and they are already standing there
  let gaze = 0, rule = 0; Z.picture(); A.pack?.(19); if (G.cp) { S.asked = 1; held = 1; G.held.push('glasses'); X.showHeld(); X.W(26.4, 1.85, 16.4, 'This is the way out.|I remember it.', [26.4, 10.6], 1.4); X.after(.05, gone); }
  // ---------- the nurse at the end of the hall ----------
  let ht = 0, pace = 0, thump = 0, flick = 0, gap = 9, red = null;
  const chase = () => { C.did = 1; C.mode = 'hunt'; k = 4; rule = 0; gaze = 0; ht = 0; const g = C.g; C.step = null; G.quiet = 1; X.fx({ beat: .5, red: .1, echo: .1 }, .2); A.hush?.(1.2); A.play('sting', .8); G.turnTo = [g.position.x, 1.35, g.position.z]; P.lock = 1; X.say('', 0); for (const w of X.live) { w.d = Math.min(w.d, w.t); w.f = .25; }
    // the ladies go back to the walls, to watch
    X.after(.55, () => { X.lampsOut(.4); D.off(.4); X.after(.15, () => ladies.forEach((q, i) => { unbox(q); if (!q.visible && i > 8) return; put3(X, q, i % 2 ? 27.24 : 25.56, 5.9 + i * .86, 0); q.visible = true; q.rotation.y = face(X, q); })); });
    X.after(.95, () => { A.play('screech', [g.position.x, 1.3, g.position.z]); A.play('scream', [g.position.x, 1.3, g.position.z], .7); A.play('riser'); G.shake = X.opt.calm ? .08 : .5; X.Pad.rumble(.8, .8, 500); Z.tear(.18, .6, .4); });
    X.after(1.35, () => { G.turnTo = null; P.lock = 0; X.inFront('Run.', { now: 1, d: 1.6, size: .3, col: '#ff9a7a' }); });
    // Hallway E comes open a crack, and it is red in there
    X.after(1.5, () => { red = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.2), new THREE.MeshBasicMaterial({ color: 0x8a0f06 })); red.position.set(27.6 + .16, 1.1, 3.6); red.rotation.y = -PI / 2; S.group.add(red); for (const d of [S.eL, S.eR]) { d.locked = false; d.speed = 1.4; d.want = .14; d.onTry = escape; } A.play('bang', [27.5, 1.1, 3.6], 5); A.play('creak', [27.5, 1.1, 3.6], .3); });
    X.after(3.0, () => { if (C.mode === 'hunt') X.inFront('Hallway E!', { now: 1, d: 1.7, size: .24, col: '#ff9a7a' }); });
    for (const d of [S.exitL, S.exitR]) d.onTry = () => { A.play('locked', [26.4, 1, 21.5]); X.say('It\'s locked.', 2); return true; }; };
  const escape = () => { if (C.mode !== 'hunt') return true; C.mode = 'gone'; P.lock = 1; for (const d of [S.eL, S.eR]) { d.want = 1; d.speed = 3.4; } A.clip('open', [27.5, 1, 3.6], 1.3) || A.play('creak', [27.5, 1, 3.6], .3); const x0 = P.x, z0 = P.z; let t = 0; G.turnTo = [30, 1.1, 3.6]; S.move = dt => { t += dt; const e = Math.min(1, Math.max(0, (t - .18) / .75)); P.x = x0 + (27.5 - x0) * e * e; P.z = z0 + (3.6 - z0) * Math.min(1, e * 1.6); P.vx = P.vz = 0; }; X.after(.62, () => { S.move = null; G.turnTo = null; X.way.veil('rush', { nx: 10, warmth: 1, inn: .8, hold: 2.0, out: 1.3 }); }); X.after(.95, () => A.play('slam', [27.5, 1, 3.6])); X.after(1.25, () => A.play('bang', [27.5, 1, 3.6], 5)); return true; };
  const hunt = dt => { if (C.mode !== 'hunt') return; ht += dt; const g = C.g, p = g.position;
    if (ht < 1.45) { const e = Math.min(1, Math.max(0, (ht - .35) / .75)), q = e * e * (3 - 2 * e), a = face(X, g); g.rotation.y = Math.atan2(Math.sin(a), Math.cos(a)) * q; g.userData.pose(0, dt, 0); const j = X.opt.calm ? 0 : e; g.userData.turn('Head', j * .12 * Math.sin(X.T * 47), 0, .25 + j * .35 * Math.sin(X.T * 39)); gap = hyp(P.x - p.x, P.z - p.z); return; }
    const way = S.plan.vis(p.x, p.z, P.x, P.z) ? null : S.plan.path(p.x, p.z, P.x, P.z), to = way && way.length > 1 ? way[Math.min(1, way.length - 1)] : [P.x, P.z], dx = to[0] - p.x, dz = to[1] - p.z, l = hyp(dx, dz) || 1; gap = hyp(P.x - p.x, P.z - p.z);
    const v = Math.min(3.5, Math.max(2.15, 2.5 + (gap - 2.3) * .8)) * Math.min(1, (ht - 1.4) * 1.6); /* if you run she stays just behind you. If you walk she has you */ p.x += dx / l * Math.min(l, v * dt); p.z += dz / l * Math.min(l, v * dt); const a = Math.atan2(dx, dz) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 9); g.userData.pose(v, dt, 0); g.userData.turn('Head', X.opt.calm ? 0 : .10 * Math.sin(X.T * 41), 0, X.opt.calm ? .2 : .30 * Math.sin(X.T * 33)); S.plan.sample(p.x, 1.2, p.z, g.userData.us[0]);
    if ((pace += v * dt) > .95) { pace = 0; A.play('walk', [p.x, .1, p.z], 1); } if ((thump -= dt) < 0) { thump = .46; A.play('heart', 2.4); X.Pad.rumble(.5 * Math.max(.2, 1 - gap / 6), .1, 110); X.fx({ beat: .75, red: .10 + .16 * Math.max(0, 1 - gap / 5), swirl: .10, echo: .16 }, 1.4); } if ((flick -= dt) < 0) { flick = X.opt.calm ? 9 : R(.5, 1.3); X.lampsOut(R(.08, .16)); } for (const q of ladies) if (q.visible) q.rotation.y = face(X, q);
    if (gap < .85 && X.mode === 'play' && !X.safe()) { C.mode = 'gone'; for (const d of [S.eL, S.eR]) d.onTry = () => true; leap(X, T, g, { k: .87, eye: 1.70, t: .72, out: 3, done() { X.redo(1); } }); } };
  // the rule: not their faces. A second of it, all told, and she has you
  const faces = dt => {
    if (!rule || X.T < rule || k !== 2 || X.dark || P.lock) { gaze = Math.max(0, gaze - dt); return; } const c = X.cam, f = c.getWorldDirection(new THREE.Vector3()); let on = 0; for (const g of ladies) { if (!g.visible) continue; const dx = g.position.x - c.position.x, dz = g.position.z - c.position.z, d = hyp(dx, dz); if (d > 7.5) continue; const dy = 1.36 - c.position.y, L = hyp(d, dy), a = Math.acos(Math.min(1, (f.x * dx + f.y * dy + f.z * dz) / L)); if (a < Math.atan(.17 / d) + .035 && S.plan.vis(P.x, P.z, g.position.x, g.position.z)) { on = 1; break; } }
    const was = gaze; gaze = on ? gaze + dt : Math.max(0, gaze - dt * 1.6); if (was < .12 && gaze >= .12) A.play('heart', 2); if (on || was > 0) X.fx({ beat: Math.min(1, gaze), red: gaze * .4, echo: gaze * .5 }, .12); S.gaze = gaze; if (gaze > 1 && X.stared(1)) gaze = 0;
  };
  S.slip = dt => {
    faces(dt); D.step(dt); if (X.mode === 'leave' && !out && G.held.includes('glasses')) { out = 1; X.after(.55, () => Z.faces(['daynurse', 'gown', 'dollnurse'], { force: 1, v: .8 })); A.clip('girl', null, .5, { rev: 1, rate: .7 }); }
    if (X.mode !== 'play') return; const t = X.st;
    // the bird sings the same four notes, over and over
    if (k < 2 && (bird -= dt) < 0) { bird = 3.4; A.play('birdSame'); }
    // --- 0: almost right
    if (k === 0 && S.sunAt === undefined && t > 9 && !S.queued && S.due.every(q => q.done) && X.live.every(q => q.t > q.s + 2.4)) { S.sunAt = t; D.off(.38); X.after(1.2, () => { S.asked = 1; think(X, 'Did somebody|blink the sun?'); }); } // once the lines in the room have been read. She asks before she leaves it
    if (k === 1 && !held && S.hallAt === undefined) S.hallAt = t; if (k === 1 && !held && first(X, 'sun2', t > S.hallAt + 7)) D.off(.42); // and once more in the hallway. Nobody says anything
    if (first(X, 'in hall', P.x > 6.4)) { k = Math.max(k, 1); S.odd = Math.max(S.odd, 1); X.after(.8, () => { A.play('creak', [5.6, 1, 5.3]); }); }
    // --- 1: the cleaner walks until you have passed her. Then she stops walking and is only ever nearer
    if (C.g && C.mode === 'walk' && k === 1 && P.x > C.g.position.x + 1.5 && hyp(P.x - C.g.position.x, P.z - C.g.position.z) > 2 && P.x > 8 && !seen(C.g, 1.3)) { C.mode = 'follow'; let hop = 0, n = 0; C.step = dt => { const g = C.g, d = hyp(P.x - g.position.x, P.z - g.position.z); if (seen(g, 1.35)) { g.userData.pose(0, dt, 0); g.userData.turn('Head', 0, 0, .32); hop = 1.2; if (n > 1) first(X, 'cl', true) && think(X, 'She never moved|when I looked.'); return; } if ((hop -= dt) < 0 && d > 3.1) { hop = R(.7, 1.3); const p = S.plan.path(g.position.x, g.position.z, P.x, P.z); if (p && p.length > 2) { let q = p[Math.min(1, p.length - 2)]; if (S.plan.boxes.some(b => q[0] > b[0] - .34 && q[0] < b[2] + .34 && q[1] > b[1] - .34 && q[1] < b[3] + .34)) q = p[Math.min(2, p.length - 2)]; if (S.plan.boxes.some(b => q[0] > b[0] - .34 && q[0] < b[2] + .34 && q[1] > b[1] - .34 && q[1] < b[3] + .34)) return; n++; put3(X, g, q[0], q[1], Math.atan2(P.x - q[0], P.z - q[1])); g.userData.pose(0, 0, 0); g.userData.turn('Head', 0, 0, .32); A.play('walk', [q[0], .1, q[1]], .45); } } }; }
    if (k === 1 && first(X, 'g1', P.x > 11.2 && P.z < 4.8)) Z.glimpse(under, { v: .4 });
    // --- the day room: they breathe together, and there is more than one of her
    if (k === 1 && inDay() && (choir -= dt) < 0) { choir = 4.05; heard++; const L = S.residents.filter(r => r.z > 4.8).slice(0, 4).map(r => [r.x, 1, r.z]); if (C.man) L.push([19.6, 1.4, 12.55]); A.play('together', L, Math.min(.75, .22 + heard * .09)); }
    if (k === 1 && inDay()) { const n = ladies.length, may = !S.phone || S.phone.done; if (n > 1 && full < 2) S.twins = 1; since += may ? dt : 0; away = 0; if (may) for (const g of ladies) if (seen(g, .7)) saw += dt; if (since > 22 && n === 1) saw = 1; /* you do not have to have noticed her */ if (n && n < 5 && !many && saw > .7 && (dupT -= dt) < 0) { const q = LAD[n]; if (!X.looking(q[0], 1.2, q[1], 1.5) && hyp(P.x - q[0], P.z - q[1]) > 2 && lady(...q)) { saw = 0; dupT = 1.6; stall = 0; S.twin = S.twins = 1; /* and the jigsaw lady is not in her chair any more */ A.play('walk', [q[0], .1, q[1]], .35); } } if (n > 1 && n < 5) stall += dt; if (n >= 5 || stall > 6 || since > 34) { many = 1; if (full < 2) S.twin = S.twins = 1; } if (mob && many && !full && !held) { if (C.g?.visible && !seen(C.g, 1.6)) { C.g.visible = false; C.mode = 'wait'; C.step = null; } /* there is no room for her in there */ grow += dt; mob.step(dt); if ((dupT -= dt) < 0) { const c = mob.more(mob.n < mob.lined * .8 ? 4 : 5 + (wave >> 2)); if (c) { wave++; dupT = 1.3; A.play('walk', [P.x + Math.sin(P.yaw) * 2, .1, P.z + Math.cos(P.yaw) * 2], .3 + Math.min(.5, wave * .025)); } } if ((grow > 46 || mob.n > mob.room * .82) && P.x > 14.2 && P.x < 21.8 && P.z > 5.9 && P.z < 12.3) shut(); } else if (full) mob.step(dt);
      if (n > 2) first(X, 'dup', true) && think(X, 'There was one of her|a minute ago.');
      if (first(X, 'heads', near(X, 17.6, 7.6, 2.2) && t > 6)) X.after(3.4, () => { if (k === 1) Z.glimpse(truth(X, D, T, { who: [['blue', .5, 2.2], ['gown', -.55, 2.6]] }), { t: .13, v: .5 }); }); }
    if (k === 1 && !inDay() && !full && mob?.n && (away += dt) > 1.2) { mob.clear(); grow = wave = 0; } // they are not there when you are not
    // --- 2: you pick them up, and something picks you up
    if (k < 2 && !held && G.held.includes('glasses')) { held = 1; A.hush?.(2.2); X.after(1.5, () => Z.takeover({ d: 4.6, face: 'lady', say: '"Punky?"', mid: gone, done() { D.off(.5); X.after(1.6, () => think(X, 'Everybody got up.|Nobody said goodbye.')); } })); }
    if (k < 2) return;
    // --- 3: the ladies. They turn round when the light does
    if (first(X, 'corridor', P.z < 4.7)) { A.play('musicboxBack', [26.4, 1, 12]); }
    if (first(X, 'turn', P.x > 24.9)) { D.off(1.15); X.lampsOut(1.15); X.after(.5, turnAll); X.after(1.3, () => { A.play('swell'); X.fx({ eyes: .5 }, 4); }); X.after(2.4, () => think(X, 'Don\'t look at them.|They\'ll think you\'re theirs.')); rule = X.T + 5.4; if (C.mode === 'hunt') rule = 0; } // time to read it, and to look away
    if (first(X, 'near', P.z > 9.3 && P.x > 24.9)) { Z.glimpse(truth(X, D, T, { who: [['dollnurse', .45, 1.9], ['blue', -.5, 2.1], ['gown', 0, 3]] }), { t: .13, v: .7 }); X.after(.5, () => { D.off(.9); X.lampsOut(.9); }); X.after(.95, () => { const Q = [[25.8, 6.9], [26.5, 6.7], [27.1, 7.0], [26.1, 5.9], [26.8, 5.8]]; ladies.slice(0, 5).forEach((g, i) => { unbox(g); put3(X, g, Q[i][0], Q[i][1], 0); g.rotation.y = face(X, g); box(g, .3); }); turnAll(); }); }
    // --- the nurse has been waiting at the far end. She turns round, and then there is only one way to run: back up the hall, to E
    if (C.g && !C.did && P.x > 24.9 && (P.z > 13.0 || hyp(P.x - C.g.position.x, P.z - C.g.position.z) < 2.5)) chase();
    hunt(dt);
  };
}

export function dusk(X, T) {
  const { S, A, P, G, Z, R } = X, { put3, bring, think, first, near } = T; let gown = null, got = 0, tele = 0; Z.base(.12);
  bring(X, 'gown', { scale: .95, arms: 1 }, g => { wear(X, g); g.visible = false; gown = g; });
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
