// Round one. An ordinary afternoon in Marigold House, near enough: the TV room, the lady with the dolls, the painter, and the double doors at the far end. The hallway past them comes back in through Nana's wardrobe (place 32). Hallway E stays locked.
import { white } from './white.js';
import { puzzle } from './puzzle.js';
import { snack } from './glutton.js';
import { round } from './walk.js';
import { painter } from './paint.js';
import { exitHall } from './exit.js';
import { THREE, CS, rbox, limb } from './world.js';
const m = c => c * CS, PI = Math.PI, W0 = [5.6, 5.32]; // where the wardrobe stands
function wardrobe(S) { // hollow, with doors that open
  const c = 0x7a4c30, dk = 0x2c1a10; S.thing(b => { b.add('wood', rbox(1, .06, .58, .01), [0, 2.03, 0], undefined, 1, c); b.add('wood', rbox(1, .10, .58, .01), [0, .05, 0], undefined, 1, c); b.add('wood', rbox(.96, 1.96, .03, .006), [0, 1.04, -.27], undefined, 1, dk); for (const s of [-1, 1]) { b.add('wood', rbox(.035, 2.0, .58, .008), [s * .482, 1.04, 0], undefined, 1, c); b.add('wood', rbox(.012, 1.9, .53, .004), [s * .458, 1.04, 0], undefined, 1, dk); }
    b.add('metal', limb([-.46, 1.82, 0], [.46, 1.82, 0], .012, .012, 8), undefined, undefined, 1, 0xb59b63); for (const [x, col, l] of [[-.36, 0x7d5a6a, 1.0], [-.27, 0x46586a, 1.12], [.29, 0xa08a62, .95], [.38, 0x6a4038, 1.08]]) { b.add('cloth', rbox(.065, l, .40, .03, 3), [x, 1.74 - l / 2, -.02], [0, (x * 9 % 1) * .12, 0], 1, col); b.add('metal', limb([x, 1.74, 0], [x, 1.83, 0], .004, .004, 5), undefined, undefined, 1, 0xb59b63); } }, [W0[0], 0, W0[1]], [0, -PI / 2, 0]);
  return [-1, 1].map(s => { const g = S.thing(b => { b.add('wood', rbox(.475, 1.88, .03, .012), [-s * .2375, 1.06, 0], undefined, 1, 0x8d5a39); for (const q of [-1, 1]) b.add('wood', rbox(.35, 1.62, .012, .006), [-s * .2375, 1.06, q * .017], undefined, 1, 0x7d4d31); b.add('metal', new THREE.SphereGeometry(.018, 12, 8), [-s * .43, 1.1, .035], undefined, 1, 0xb9964f); }, [W0[0] - .295, 0, W0[1] + s * .48], [0, -PI / 2, 0]); g.userData.s = s; g.userData.k = 0; return g; });
}
export function first(X, T) {
  const { S, A, P, G } = X, { think, bring, put3, stroll, lookAt, letter } = T; let to = 0, out = 0, t = 0, beat = 0, heart = 0, tried = 0, day = 0, bird = 5; const doors = wardrobe(S); S.wardrobe = doors;
  A.mix({ room: .10, buzz: 0, drone: 0, high: 0, breath: 0, static: .06 }, 2); S.tick = null; S.four.locked = true; S.four.msg = 'It\'s locked.'; if (S.bathDoor) { S.bathDoor.locked = true; S.bathDoor.msg = 'Somebody\'s in there.'; }
  let warm = null; if (!S.arrive) { A.pack?.(6); X.due(1.2, 'I fell asleep in Nana\'s chair again.', 2.9, 1.08, 3.1); warm = X.due(6.4, 'Her bed was|still warm.', 1.9, 1.35, 5.0); }
  X.W(9.2, 1.75, 4.2, 'Marigold House is for people|who are nearly finished.', [7.2, 3.6], 1.3);
  // from door 5 your feet slow down, so that each thing has time to be read: her bus, at the corner behind her the rest of it, and only then the lady with the jigsaw
  let bus = S.arrive ? 4 : 0, bt = 0, bt0 = 0, ease = .8; S.quietNow = () => bus < 4; const slowly = dt => { bt += dt; const hall = P.z < 4.8 && P.x > 6.1; if (bus < 4 && P.z > 5.4 && P.x > 13 && !bt0) { bus = 4; }
    if (bus === 0 && hall && P.x > 11.7 && P.x < 15.6) { bus = 1; bt = 0; bt0 = 1; think(X, 'Mrs. Adler is waiting|for a bus.', { far: 3.0, y: 1.5, d: 4.2 }); }
    if (bus === 1 && bt > 5.0 && P.x > 14.7) { bus = 2; bt = 0; X.inFront('The bus is never|going to arrive.', { d: 4.0 }); }
    if (bus === 2 && bt > 3.2) { bus = 3; } if (bus === 3 && bt > 5.6) bus = 4;
    S.stroll = bus === 1 || bus === 2; ease += ((S.stroll ? .42 : past?.k > 0 ? 1 : .8) - ease) * Math.min(1, dt * 2.2); S.slow = ease; }; // the first time through you are in no hurry
  // she walks up and down. When you have been fed she comes and tells you off
  let told = 0, may = 0, ate = 0; bring(X, 'cleaner', { scale: .87 }, g => { stroll(X, g, [[m(8), 3.9, 3], [m(18), 3.9, 5], [m(18), 3.1, 0], [m(8), 3.1, 4]], .7); const walk = g.userData.step; let w = 0, still = 0; g.userData.step = dt => {
    if (!ate || told > 2 || X.mode !== 'play') { walk(dt); return; } const O = g.position, hall = P.z < 4.75 && P.x > 6.1 || P.x > 25.2, tx = hall ? P.x : 20.9, tz = hall ? Math.min(P.z, 3.9) : 3.6, dx = tx - O.x, dz = tz - O.z, d = Math.hypot(dx, dz), px = P.x - O.x, pz = P.z - O.z, near1 = Math.hypot(px, pz), stop = hall ? 1.55 : .15; w += dt;
    const go = d > stop && !told, v = near1 > 6 ? 1.25 : .85, way = go && round(S, O.x, O.z, tx, tz) || [tx, tz], wx = way[0] - O.x, wz = way[1] - O.z, wd = Math.hypot(wx, wz) || 1, a = go ? Math.atan2(wx, wz) : Math.atan2(px, pz); g.rotation.y += Math.atan2(Math.sin(a - g.rotation.y), Math.cos(a - g.rotation.y)) * Math.min(1, dt * 4); if (go) { O.x += wx / wd * Math.min(wd, dt * v); O.z += wz / wd * Math.min(wd, dt * v); if ((still += dt * v) > .55) { still = 0; A.play('walk', [O.x, .1, O.z], .2); } } g.userData.pose(go ? v : 0, dt, go ? 0 : lookAt(X, g, .8)); S.plan.sample(O.x, 1.2, O.z, g.userData.us[0]);
    if (!told && hall && near1 < 2.7 && w > 1 && X.T > (S.hisLine || 0)) { S.herTurn = 1; /* he gets to the end of his sentence, and then it is her turn */ told = 1; w = 0; X.say('"You can\'t just go wandering the halls."', 3.6); A.clip('v_halls', [O.x, 1.45, O.z], 2.0, { wet: .25 }); } if (told === 1 && w > 3.9) { told = 2; w = 0; X.say('"Go on. Go and find your Nana."', 3.6); A.clip('v_nana', [O.x, 1.45, O.z], 2.0, { wet: .25 }); may = 1; } if (told === 2 && w > 4.5) told = 3; }; });
  // the front door is locked. The lady with the dolls asks you in, and when you come out again the doors beside her room have come open a little
  let shown = 0; const past = S.arrive ? null : exitHall(X, T), art = S.arrive ? null : painter(X, T, () => { past.open(); }); if (S.arrive) { S.outL = null; }
  const dollsRoom = S.arrive ? (S.whiteDoor.locked = true, () => {}) : white(X, T, () => { shown = 1; art.open(); });
  // the puzzle, then the food, then the cleaner, and then somebody opens a door
  const jig = S.arrive ? () => {} : puzzle(X, T, () => {}); if (!S.arrive) snack(X, T, () => { ate = 1; }); Object.defineProperty(S, 'told', { get: () => told });
  // every other door along the hall is shut, and says so
  if (!S.arrive) { const D = S.plan; for (let z = 0; z <= D.D; z++) for (let x = 0; x <= D.W; x++) for (const o of ['h', 'v']) if (D.edge(o, x, z) === 3) { const v = o === 'v', cx = v ? x * CS : (x + .5) * CS, cz = v ? (z + .5) * CS : z * CS, who = v && x === 23 && z === 8; let tug = 0; for (const s of [-1, 1]) { const p = [cx + (v ? s * .10 : 0), 1, cz + (v ? 0 : s * .10)]; if (!D.at(Math.floor((cx + (v ? s * .5 : 0)) / CS), Math.floor((cz + (v ? 0 : s * .5)) / CS))) continue; S.inter.push({ p, r: 1.5, wide: 1, label: 'Open', on: () => !out && X.mode === 'play' && X.T > tug, fn() { tug = X.T + .8; A.play('locked', p); if (who && X.T > (S.grump || 0)) { S.grump = X.T + 9.5; A.clip('grump', [cx + .5, 1.1, cz], .28, { wet: .3 }); } X.say(who ? 'Somebody\'s in front of the door.' : 'It\'s locked.', 2.5); } }); } } }
  S.skip = k => { ate = 1; if (k > 1) { told = 3; may = 1; } if (k > 2) { shown = 1; may = 0; if (k < 5) art.open(); } if (k === 4) { S.vestDoor.open = 1; art.k = 1.5; } if (k > 4) { S.vestDoor.locked = false; S.vestDoor.want = 1; art.k = 6; past.open(); } }; // developer tools
  S.eL.onTry = S.eR.onTry = () => { A.play('locked', [27.6, 1, 3.6]); X.say('It\'s locked.', 3); return true; }; S.art = art; S.past = past;
  const heartNow = () => { if (heart) return; heart = 1; A.hush?.(3); A.mix({ room: .015, static: 0, drone: .10 }, 4); };
  S.roomDoor.locked = false; S.roomDoor.onTry = () => { if (!out) return false; A.play('locked', [6, 1, 4.2]); X.Pad.rumble(.2, .3, 120); if (!tried) { tried = 1; X.say('It was open before.', 3); X.after(.8, heartNow); } return true; };
  // out through the front door, and in through the back of the wardrobe
  S.through = () => { out = 1; t = 0; G.walk = 0; G.blackTo = 0; const D = S.roomDoor; D.want = D.open = 0; D.g.rotation.y = D.ry; D.locked = true; to = 1; for (const g of doors) g.userData.k = .3; G.black = 0; G.eye = 1; P.eye = 1.03; P.tilt = 0; A.play('creak', [5.3, 1.1, W0[1]]); A.play('gasp', .7); S.plan.boxes.splice(S.plan.boxes.findIndex(q => Math.abs((q[0] + q[2]) / 2 - W0[0]) < .02 && Math.abs((q[1] + q[3]) / 2 - W0[1]) < .02), 1); P.x = W0[0] + .02; P.z = W0[1]; P.yaw = PI / 2; P.pitch = 0; P.vx = P.vz = 0; P.lock = 1; for (const w of S.words) w.used = true; A.mix({ room: .05, static: 0 }, .5); A.play('rustle', [W0[0], 1.3, W0[1]]); };
  S.move = () => { if (!out || out > 2) return; const q = Math.min(1, Math.max(0, (t - .12) / 1.25)), e = q * q * (3 - 2 * q); P.x = W0[0] + .02 - 1.12 * e; P.z = W0[1] - .10 * e; P.bob += (q > 0 && q < 1 ? .05 : 0); P.vx = P.vz = 0; if (q >= 1) { out = 3; P.lock = 0; S.plan.boxes.push([5.3, 4.82, 5.9, 5.82]); } };
  if (S.arrive) X.after(.01, S.through);
  // under the bed, with your face to the wall. The door opens while you are still climbing in
  let howl = 0, pound = 0, nag = 0, under = 0, ut = 0, foot = 0, from = null; const BZ = 4.45, WAY = [[5.75, 4.2], [5.2, 4.15], [4.7, 4.2], [4.2, 4.1], [3.75, 4.2], [3.35, 4.25], [3.0, 4.35], [2.7, 4.4], [2.45, 4.45]], WHEN = [3.4, 4.5, 5.5, 6.5, 7.5, 8.45, 9.4, 10.3, 11.2];
  S.inter.push({ p: [1.9, .35, BZ], r: 2.3, wide: 1, label: 'Hide under the bed', on: () => out === 3 && heart > 2.2 && !under, fn() { under = 1; ut = 0; P.lock = 1; G.turnTo = null; from = [P.x, P.z, P.yaw, P.pitch, P.eye]; X.say('', 0); for (const w of X.live) { w.d = Math.min(w.d, w.t); w.f = .3; } A.play('rustle', [1.9, .4, BZ]); A.pack?.(6); } }); S.under = { get on() { return under; }, get t() { return ut; }, now() { out = 3; heart = 3; } };
  const line = q => { X.floatText(q, .34, .235, BZ, { top: 1, now: 1, size: .135, d: 2.5 }); const w = X.live.at(-1); if (w) w.f = .7; }, done = {}, once = (k, at, f) => { if (!done[k] && ut >= at) { done[k] = 1; f(); } };
  const beneath = dt => { if (under > 1) return; ut += dt; P.lock = 1; P.vx = P.vz = 0; const D = S.roomDoor, ez = (a, b) => { const q = Math.min(1, Math.max(0, (ut - a) / (b - a))); return q * q * (3 - 2 * q); }, a = ez(0, .9), b = ez(.8, 2.5), W = PI / 2, y0 = from[2] + Math.atan2(Math.sin(W - from[2]), Math.cos(W - from[2])) * a; // kneel down beside it, then in, all the way to the wall
    P.x = from[0] + (2.45 - from[0]) * a + (1.72 - 2.45) * b; P.z = from[1] + (BZ - from[1]) * a; P.eye = S.eye = from[4] + (.42 - from[4]) * a + (.17 - .42) * ez(.7, 1.3); P.yaw = y0; P.pitch = from[3] * (1 - a) - .12 * a * (1 - b); P.tilt = -.10 * a - .12 * b; if (b > 0 && b < 1) P.bob += dt * 5;
    once('hush', .05, () => { D.shake = 0; G.shake = 0; S.slow = 1; A.hush?.(1.2); X.fx({ beat: .3, swirl: 0, red: 0, echo: .12 }, 1.5); });
    once('door', 1.5, () => { G.blackTo = .30; /* it is dark under here */ D.shake = 0; D.speed = .42; D.want = 1; A.clip('open', [6, 1, 4.2], 1.3) || A.play('creak', [6, 1, 4.2], .3); A.play('creak', [6, 1, 4.2], .22); });
    once('l1', 3.4, () => line('This isn\'t real.')); once('l2', 6.9, () => line('Just close your eyes.')); once('l3', 10.2, () => line('This isn\'t real.'));
    while (foot < WAY.length && ut >= WHEN[foot]) { const [x, z] = WAY[foot], k = foot / (WAY.length - 1); A.play('walk', [x, .08, z], .55 + .75 * k); X.Pad.rumble(.10 + .35 * k, 0, 110); foot++; }
    if ((beat -= dt) < 0) { const k = Math.min(1, ut / 12); beat = .95 - .35 * k; A.play('heart', 1.2 + 2.2 * k); X.fx({ beat: .25 + .45 * k }, 1); }
    once('shut', 12.9, () => { under = 2; X.setMode('leave'); G.eyeTo = 0; X.after(.9, () => { G.blackTo = 1; }); for (let i = 0; i < 3; i++) X.after(.4 + i * .85, () => A.play('heart', 4 - i * 1.4)); X.after(3.8, () => { S.eye = 0; X.setMode('play'); X.next(); }); }); };
  S.slip = dt => {
    t += dt; if (warm && !warm.done && t > 3 && Math.hypot(P.x - 2.4, P.z - 3.9) < 1.3) warm.go(); if (!out && P.x > 25.6 && P.z < 5.6 && T.first(X, 'hallE', true)) think(X, 'Hallway E.|I\'ve never been down there.', { far: 2 }); /* only once you are standing at the end of the hall */ slowly(dt); dollsRoom(dt, may); jig(dt); art?.step(dt); past?.step(dt); if (!out && !shown && T.first(X, 'nudge', may && t > 80 && P.x > 6.5 && P.x < 24)) think(X, 'Nana might be|at the end of the hall.'); if (!out && (bird -= dt) < 0) { bird = 4 + Math.random() * 7; A.play('bird'); }
    const inDay = P.z > 4.9 && P.x > 13 && P.x < 23; if (inDay) day = 1; else if (day === 1 && P.z < 4.7) { day = 2; } // nothing is wrong with this afternoon. The first odd thing is the lady with the dolls
    if (to === 1 && t > 5 && !X.looking(5.3, 1.2, W0[1], 1.6)) { to = 2; A.play('creak', [5.3, 1.1, W0[1]], .15); }
    for (const g of doors) { const D = g.userData, w = to === 1 ? 1 : 0; D.k += Math.max(-dt * 1.2, Math.min(dt * 2.4, w - D.k)); const e = D.k * D.k * (3 - 2 * D.k); g.rotation.y = -PI / 2 + D.s * 1.95 * e; }
    if (out === 3 && X.mode === 'play') { if (t > 6) T.first(X, 'back', true) && think(X, 'This is|Nana\'s room.'); if (!heart && t > 45) heartNow(); }
    // somebody wants to come in. It goes on for as long as you stand there
    if (heart && !under && X.mode === 'play') { heart += dt; const k = Math.min(.62, (heart - 1) / 14); S.slow = 1 - .25 * k; if (heart > .9 && (pound -= dt) < 0) { pound = 2.5 - 1.6 * k + Math.random() * .3; A.play('bang', [6, 1, 4.2], heart > 6 ? 4 : 3); S.roomDoor.shake = .75; for (const q of [.28, .56]) X.after(q, () => { if (!under) S.roomDoor.shake = .5; }); X.Pad.rumble(.5 + .4 * k, .5, 260); X.G.shake = Math.max(X.G.shake, X.opt.calm ? .02 : .10 + .22 * k); }
      if (heart > 8 && (howl -= dt) < 0) { howl = 4.5; A.play('scream', [7.5, 1.3, 4.2], .35); }
      if ((beat -= dt) < 0) { beat = 1.08 - .58 * k; A.play('heart', .7 + 4 * k * k); X.fx({ beat: .25 + .6 * k, swirl: .06 * k, red: .12 * k, echo: .25 * k }, 1.2); }
      if (heart > 3.2 && (nag -= dt) < 0) { nag = 14; X.inFront('I should hide|under the bed.'); } }
    if (under) beneath(dt);
  };
}
