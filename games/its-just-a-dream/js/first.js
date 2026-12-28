// The first walk. An ordinary afternoon in Marigold House, near enough. The way out comes back in through Nana's wardrobe.
import { THREE, CS, rbox, limb } from './world.js';
const m = c => c * CS, PI = Math.PI, W0 = [5.6, 5.32]; // where the wardrobe stands
function wardrobe(S) { // hollow, with doors that open
  const c = 0x7a4c30, dk = 0x2c1a10; S.thing(b => { b.add('wood', rbox(1, .06, .58, .01), [0, 2.03, 0], undefined, 1, c); b.add('wood', rbox(1, .10, .58, .01), [0, .05, 0], undefined, 1, c); b.add('wood', rbox(.96, 1.96, .03, .006), [0, 1.04, -.27], undefined, 1, dk); for (const s of [-1, 1]) { b.add('wood', rbox(.035, 2.0, .58, .008), [s * .482, 1.04, 0], undefined, 1, c); b.add('wood', rbox(.012, 1.9, .53, .004), [s * .458, 1.04, 0], undefined, 1, dk); }
    b.add('metal', limb([-.46, 1.82, 0], [.46, 1.82, 0], .012, .012, 8), undefined, undefined, 1, 0xb59b63); for (const [x, col, l] of [[-.36, 0x7d5a6a, 1.0], [-.27, 0x46586a, 1.12], [.29, 0xa08a62, .95], [.38, 0x6a4038, 1.08]]) { b.add('cloth', rbox(.065, l, .40, .03, 3), [x, 1.74 - l / 2, -.02], [0, (x * 9 % 1) * .12, 0], 1, col); b.add('metal', limb([x, 1.74, 0], [x, 1.83, 0], .004, .004, 5), undefined, undefined, 1, 0xb59b63); } }, [W0[0], 0, W0[1]], [0, -PI / 2, 0]);
  return [-1, 1].map(s => { const g = S.thing(b => { b.add('wood', rbox(.475, 1.88, .03, .012), [-s * .2375, 1.06, 0], undefined, 1, 0x8d5a39); for (const q of [-1, 1]) b.add('wood', rbox(.35, 1.62, .012, .006), [-s * .2375, 1.06, q * .017], undefined, 1, 0x7d4d31); b.add('metal', new THREE.SphereGeometry(.018, 12, 8), [-s * .43, 1.1, .035], undefined, 1, 0xb9964f); }, [W0[0] - .295, 0, W0[1] + s * .48], [0, -PI / 2, 0]); g.userData.s = s; g.userData.k = 0; return g; });
}
export function first(X, T) {
  const { S, A, P, G } = X, { think, bring, put3, stroll, lookAt } = T; let to = 0, out = 0, t = 0, beat = 0, heart = 0, tried = 0, day = 0, bird = 5; const doors = wardrobe(S); S.wardrobe = doors;
  A.mix({ room: .10, buzz: 0, drone: 0, high: 0, breath: 0, static: .06 }, 2); S.tick = null; S.four.locked = true; S.four.msg = 'It\'s locked.'; if (S.bathDoor) { S.bathDoor.locked = true; S.bathDoor.msg = 'Somebody\'s in there.'; }
  X.after(1.2, () => X.floatText('I fell asleep in Nana\'s chair again.', 2.9, 1.08, 3.1));
  X.W(1.9, 1.35, 5.0, 'Her bed was|still warm.', [2.4, 3.9], 1.5); X.W(9.2, 1.75, 4.2, 'Marigold House is for people|who are nearly finished.', [7.2, 3.6], 1.3); X.W(17.2, 1.75, 7.6, 'They sit like this|until supper.', [17.0, 5.8], 1.4); X.W(26.4, 1.85, 17.2, 'Maybe she\'s|waiting outside.', [26.4, 14.4], 1.6);
  bring(X, 'cleaner', { scale: .87 }, g => stroll(X, g, [[m(8), 3.9, 3], [m(18), 3.9, 5], [m(18), 3.1, 0], [m(8), 3.1, 4]], .7));
  bring(X, 'guest', { scale: .95, headBone: 7, stand: T.armsIn }, g => { put3(X, g, 19.6, 12.55, .15); S.plan.boxes.push([19.4, 12.35, 19.8, 12.75]); g.userData.step = dt => g.userData.pose(0, dt, 0); });
  bring(X, 'lady', { scale: .82 }, g => { put3(X, g, 21.9, 5.7, -.9); S.plan.boxes.push([21.7, 5.5, 22.1, 5.9]); g.userData.step = dt => g.userData.pose?.(0, dt, null); });
  S.freeExit = 1;
  const heartNow = () => { if (heart) return; heart = 1; A.hush?.(3); A.mix({ room: .015, static: 0, drone: .10 }, 4); };
  S.roomDoor.locked = false; S.roomDoor.onTry = () => { if (!out) return false; A.play('locked', [6, 1, 4.2]); X.Pad.rumble(.2, .3, 120); if (!tried) { tried = 1; X.say('It was open before.', 3); X.after(1.4, heartNow); } return true; };
  // out through the front door, and in through the back of the wardrobe
  S.through = () => { out = 1; t = 0; G.walk = 0; G.blackTo = 0; const D = S.roomDoor; D.want = D.open = 0; D.g.rotation.y = D.ry; D.locked = true; S.plan.boxes.splice(S.plan.boxes.findIndex(q => Math.abs((q[0] + q[2]) / 2 - W0[0]) < .02 && Math.abs((q[1] + q[3]) / 2 - W0[1]) < .02), 1); P.x = W0[0] + .02; P.z = W0[1]; P.yaw = PI / 2; P.pitch = 0; P.vx = P.vz = 0; P.lock = 1; for (const w of S.words) w.used = true; A.mix({ room: .05, static: 0 }, .5); A.play('rustle', [W0[0], 1.3, W0[1]]); };
  S.move = () => { if (!out || out > 2) return; const q = Math.min(1, Math.max(0, (t - 2.3) / 1.9)), e = q * q * (3 - 2 * q); P.x = W0[0] + .02 - 1.12 * e; P.z = W0[1] - .10 * e; P.bob += (q > 0 && q < 1 ? .05 : 0); P.vx = P.vz = 0; if (q >= 1) { out = 3; P.lock = 0; S.plan.boxes.push([5.3, 4.82, 5.9, 5.82]); } };
  S.slip = dt => {
    t += dt; if (!out && (bird -= dt) < 0) { bird = 4 + Math.random() * 7; A.play('bird'); }
    const inDay = P.z > 4.9 && P.x > 13 && P.x < 23; if (inDay) day = 1; else if (day === 1 && P.z < 4.7) { day = 2; for (const r of S.residents) if (r.z > 4.8) { r.sneak = true; } } // the only thing wrong with the first afternoon: go back and look, and they are all facing the doorway
    if (out && !to && t > 1.1) { to = 1; A.play('creak', [5.3, 1.1, W0[1]]); } if (to === 1 && t > 6.2 && !X.looking(5.3, 1.2, W0[1], 1.6)) { to = 2; A.play('creak', [5.3, 1.1, W0[1]], .15); }
    for (const g of doors) { const D = g.userData, w = to === 1 ? 1 : 0; D.k += Math.max(-dt * 1.2, Math.min(dt * .85, w - D.k)); const e = D.k * D.k * (3 - 2 * D.k); g.rotation.y = -PI / 2 + D.s * 1.95 * e; }
    if (out === 3 && X.mode === 'play') { if (t > 6) T.first(X, 'back', true) && think(X, 'This is|Nana\'s room.'); if (!heart && t > 45) heartNow(); }
    if (heart && X.mode === 'play') { heart += dt; const k = Math.min(1, (heart - 1) / 13); S.slow = 1 - .72 * k; if ((beat -= dt) < 0) { beat = 1.08 - .58 * k; A.play('heart', .7 + 4.6 * k * k); X.Pad.rumble(.25 + .75 * k, .15 * k, 120); X.fx({ beat: .25 + .75 * k, swirl: .10 * k, red: .16 * k, echo: .35 * k }, 1.2); }
      G.blackTo = Math.max(0, (k - .42) / .58) ** 1.3; if (k > .8) G.eyeTo = 0; if (k >= 1) { X.setMode('leave'); P.lock = 1; G.blackTo = 1; for (let i = 0; i < 3; i++) X.after(.5 + i * .85, () => A.play('heart', 5 - i * 1.9)); X.after(3.6, () => { X.setMode('play'); X.next(); }); } }
  };
}
