// The bathroom at the end of the soft hallway. 24: as it is. 25: as it was, or as it ought to be. The same room, to the inch, with nothing between the two but white.
import { THREE, CS, H, rbox, limb } from './world.js';
import { tub } from './pieces.js';
const m = c => c * CS, PI = Math.PI, cyl = (a, b, h, s = 28) => new THREE.CylinderGeometry(a, b, h, s), lathe = (pts, s = 34) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(a[0] + .0001, a[1])), s), SINKS = [1.8, 3.0, 4.2], DOOR = [3.0, 4.8];
const wc = (b, c, seat) => { b.add('enamel', lathe([[.0, .0], [.13, 0], [.11, .10], [.10, .22], [.17, .34], [.205, .40], [.20, .415], [.155, .40], [.10, .30], [0, .27]]), [0, 0, .06], undefined, [.92, 1, 1.25], c); b.add('enamel', rbox(.42, .36, .17, .03, 3), [0, .62, -.27], undefined, 1, c); b.add('enamel', rbox(.44, .035, .19, .012, 2), [0, .815, -.27], undefined, 1, c); b.add('paint', new THREE.TorusGeometry(.165, .028, 10, 34), [0, .428, .07], [PI / 2, 0, 0], [.95, 1.25, .5], seat); b.add('metal', limb([.17, .70, -.18], [.10, .69, -.165], .010, .009, 8), undefined, undefined, 1, 0xb5b9b8); };
export function washroom({ S, b, box, setPlan, Plan, P, Q, rnd }, n) {
  const nice = n === 25, p = new Plan(5, 5); setPlan(p); p.rect('B', 0, 0, 5, 4).rect('X', 2, 4, 1, 1); p.set('h', 0, 0, 2).set('h', 4, 0, 2).set('h', 2, 4, 5); if (!nice) p.rails.add('B'); else p.rails.add('B'); p.lamp(1.5, 1.9, 0, nice ? 1.0 : .85).lamp(3.6, 1.9, 1, nice ? 1.0 : .55).lamp(2.5, 4.5, 2, .5, .6, false); p.finish();
  const enamel = nice ? 0xffffff : 0xc9c2a6, brass = nice ? 0xd9b35a : 0x8d8a7c;
  for (const x of SINKS) { b.push([x, 0, .36]); P.sink(b); if (nice) { b.add('metal', limb([0, .78, -.2], [0, .92, -.17], .016, .014), undefined, undefined, 1, brass); b.add('metal', limb([0, .92, -.17], [0, .885, -.03], .014, .012), undefined, undefined, 1, brass); for (const s of [-1, 1]) b.add('metal', new THREE.SphereGeometry(.022, 14, 10), [s * .10, .80, -.17], undefined, 1, brass); } b.pop(); box(x, .30, .5, .5);
    b.push([x, 1.52, .088]); if (nice) { b.add('wood', rbox(.60, .80, .035, .014, 3), [0, 0, 0], undefined, 1, 0xe8d8ae); b.add('metal', rbox(.50, .70, .008, .004), [0, 0, .018], undefined, 1, 0xcfe3ea); b.add('paint', new THREE.PlaneGeometry(.06, .60), [-.05, 0, .0235], [0, 0, -.42], 1, 0xf6fcff); b.add('paint', new THREE.PlaneGeometry(.02, .56), [.04, 0, .0235], [0, 0, -.42], 1, 0xf6fcff); } else { b.add('metal', rbox(.44, .60, .02, .008), [0, 0, 0], undefined, 1, 0x3f4640); for (let i = 0; i < (x === 3 ? 9 : 3); i++) { const a = i * 2.4 + x, r = .05 + rnd() * .22; b.add('paint', limb([.05, .06, .012], [.05 + Math.cos(a) * r, .06 + Math.sin(a) * r, .012], .0014, .0009, 4), undefined, undefined, 1, 0x9aa39c); } } b.pop(); }
  // a long shelf under the glass
  b.add(nice ? 'wood' : 'metal', rbox(3.3, .022, .13, .006), [3.0, 1.055, .145], undefined, 1, nice ? 0xe9dcbc : 0x6b7068);
  // stalls, down the left
  const wall = nice ? 0xdfe9e2 : 0x5e6c5f; for (const [z, a] of [[1.55, 0], [2.65, nice ? .0 : .75], [3.75, 0]]) { b.add('paint', rbox(1.42, 1.72, .035, .01), [.76, 1.03, z], undefined, 1, wall); b.add('metal', rbox(.035, 2.02, .035, .006), [1.47, 1.01, z], undefined, 1, brass); box(.76, z, 1.44, .07); } b.add('metal', rbox(.03, .04, 2.25, .006), [1.47, 2.0, 2.65], undefined, 1, brass);
  for (const [z, a] of [[1.60, nice ? .12 : .55], [2.70, nice ? .10 : 1.25]]) { b.push([1.47, 0, z], [0, a, 0]); b.add('paint', rbox(.03, 1.62, .98, .01), [0, 1.03, .52], undefined, 1, nice ? 0xeef4ee : 0x6b7a6b); b.add('metal', new THREE.SphereGeometry(.018, 12, 8), [.03, 1.02, .92], undefined, 1, brass); b.pop(); box(1.47, z + .5, .10, .95); }
  for (const z of [2.1, 3.2]) { b.push([.42, 0, z], [0, PI / 2, 0]); wc(b, enamel, nice ? 0xf7f1e4 : 0x3f382c); b.pop(); }
  // the bath, down the right
  b.add('blob', new THREE.PlaneGeometry(1.15, 2.1), [5.46, .012, 3.30], [-Math.PI / 2, 0, 0]); box(5.46, 3.30, .84, 1.75); b.push([4.82, 1.30, nice ? 4.24 : 4.16], [0, PI / 2, 0]); P.curtain(b, nice ? .34 : .50, 2.0, nice ? 0xfdfaf2 : 0x77785e); b.pop(); b.add('metal', limb([4.80, 2.32, 2.45], [4.80, 2.32, 4.25], .011, .011, 10), undefined, undefined, 1, brass);
  if (nice) { // somebody has looked after it
    for (const x of [.6, 5.4]) for (const s of [-1, 1]) { b.push([x + s * .43, 1.60, .215]); P.curtain(b, .26, 1.68, 0xfffdf6); b.pop(); }
    b.push([4.55, 0, .42]); P.plant(b); b.pop(); b.push([1.02, 0, 4.42]); P.plant(b); b.pop(); box(1.02, 4.42, .3, .3);
    for (const [r, w, c] of [[.10, .10, 0xf3e7cf], [.28, .10, 0x9fc0b2], [.46, .10, 0xf3e7cf], [.62, .08, 0xe7b7a4]]) b.add('cloth', new THREE.TorusGeometry(r, w, 5, 48), [3.0, .004, 1.62], [PI / 2, 0, 0], [1.35, 1, .14], c); // a soft mat in front of the basins
    const FL = [0xf2a7b5, 0xffd9a0, 0xffffff, 0xc7a6d8]; for (const [x, k] of [[2.4, 0], [3.62, 1]]) { b.push([x, 1.066, .15]); b.add('enamel', lathe([[0, 0], [.03, 0], [.042, .05], [.030, .11], [.036, .14]]), undefined, undefined, 1, 0xa9cbd6); for (let i = 0; i < 9; i++) { const a = i * 2.4 + k, r = .02 + rnd() * .055, h = .19 + rnd() * .10; b.add('leaf', limb([0, .12, 0], [Math.cos(a) * r, h, Math.sin(a) * r * .6], .0022, .0016, 5), undefined, undefined, 1, 0x6d9a5c); b.add('cloth', new THREE.SphereGeometry(.021 + rnd() * .010, 12, 9), [Math.cos(a) * r, h, Math.sin(a) * r * .6], undefined, [1, .7, 1], FL[(i + k) % 4]); } b.pop(); }
    for (let i = 0; i < 3; i++) b.add('cloth', rbox(.30, .055, .20, .024, 3), [4.92, .62 + i * .057, 1.30], [0, i * .05, 0], 1, [0xffffff, 0xf4d7cc, 0xcfe3da][i]); b.push([4.92, 0, 1.30]); P.table(b, .42, .34, .575, 0xf1ead8); b.pop(); box(4.92, 1.30, .45, .4); // clean towels
    for (const x of SINKS) b.add('enamel', rbox(.075, .028, .05, .012, 3), [x + .17, .797, .30], [0, .3, 0], 1, 0xf6cdb8); b.push([5.93, 1.62, 1.8], [0, -PI / 2, 0]); P.painting(b, 6, .62); b.pop();
  } else { // nobody has
    Q.spill(b, 0, 3.05, 1.05, .9, .8, .5); Q.spill(b, 1, 2.6, 2.3, 1.7, .7, 1.2); Q.gore(b, 2, .34, .34, [3.33, 1.42, .108], [0, 0, .2]); Q.gore(b, 3, .8, .8, [4.6, 1.75, .078], [0, 0, 1]); Q.gore(b, 1, 1.2, .5, [5.925, 1.1, 1.6], [0, -PI / 2, 0]);
    b.push([4.55, .29, 1.75], [0, .8, 1.5]); P.wheelchair(b); b.pop(); box(4.55, 1.75, .7, .6);
    for (let i = 0; i < 26; i++) { const x = 1.7 + rnd() * 3.6, z = .7 + rnd() * 3.6; b.add('paint', rbox(.03 + rnd() * .10, .008, .03 + rnd() * .09, .002), [x, .006, z], [0, rnd() * 3, 0], 1, [0xcfd4c4, 0x8f978a, 0xb9bda9][i % 3]); } // tiles that have let go
    for (const x of SINKS) { b.add('gore', new THREE.PlaneGeometry(.01, .01), [x, .01, .4]); b.add('paint', cyl(.13, .13, .004, 24), [x, .640, .36], undefined, [1.1, 1, .9], x === 3.0 ? 0x2a0d08 : 0x4a4636); }
  }
  S.start = [DOOR[0], DOOR[1] - .62]; S.look = [3.0, 1.0, .4]; S.doorsFn = d => { tub(S, nice ? 'tubnice' : 'tubold', 5.46, 3.30, 1); S.out = d('h', 2, 4, -1, { col: nice ? 0xf4f0e4 : 0x8d8a72, turn: 1 }); };
}
const dot = v => { const d = document.getElementById('dot'); if (d) d.style.opacity = v; }; let kept = null; // where you were standing when it went white
export function foul(X) {
  const { S, A, P, G, U } = X, D = S.out, at = [DOOR[0], 1, DOOR[1]], lamp = U.uLampCol.value.clone(), amb = U.uAmb.value.clone(); let t = 0, k = 0, w = 0, hum = null; G.eye = 1; P.eye = 1.03; P.tilt = 0; P.pitch = -.03; G.flick = .5; A.mix({ room: .12, buzz: .16, drone: .16, high: .02, breath: 0, static: 0 }, .6);
  // it shuts behind you, and it stays shut
  D.open = 1; D.want = 0; D.speed = 5.5; D.onTry = () => { A.play('locked', at); D.shake = .3; X.say('It\'s locked.', 2); return true; }; P.vz = -1.6; X.after(.2, () => { A.play('slam', at, 1); G.shake = X.opt.calm ? .05 : .28; X.Pad.rumble(.7, .5, 260); }); X.after(1.0, () => A.play('locked', at)); X.after(1.6, () => A.play('squeak', [DOOR[0], .2, DOOR[1] + 1.2])); X.after(3.0, () => A.play('heart')); if (X.S.nurse) X.S.nurse.visible = false;
  X.prepare?.(25);
  S.slip = dt => { if (X.mode !== 'play') return; t += dt;
    if (!k) { if (t > 1.2 && P.z < 1.95 && P.x > 1.55) { k = 1; w = 0; G.flick = 0; A.play('power'); A.mix({ buzz: .55, high: .10, drone: 0, room: 0 }, .7); hum = A.lowHum?.(); hum?.vol?.(.5, .8); X.Pad.rumble(.2, .4, 1500); } return; }
    // brighter, and brighter, until there is nothing else
    w += dt; const e = Math.min(1, w / 1.9), q = 1 + 13 * e * e; S.lampK = [1, 1, 1, 1]; U.uLampCol.value.setRGB(lamp.r + (1 - lamp.r) * e, lamp.g + (1 - lamp.g) * e, lamp.b + (1 - lamp.b) * e).multiplyScalar(q); U.uAmb.value.setRGB(amb.r + .8 * e * e, amb.g + .8 * e * e, amb.b + .8 * e * e); G.white = Math.max(0, Math.min(1, (w - .75) / 1.05)) ** 1.6; if (w > .9) { P.lock = 1; P.vx *= .9; P.vz *= .9; }
    if (k === 1 && w > 1.5) dot(0); if (k === 1 && w > 1.85) { k = 2; G.white = 1; A.hush?.(1.6); hum?.vol?.(0, .5); } if (k === 2 && w > 2.75) { k = 3; kept = [P.x, P.z, P.yaw, P.pitch]; X.S.over = 1; X.next(); G.white = 1; } };
  const old = S.dispose; S.dispose = () => { hum?.stop?.(.3); dot(''); old(); };
}
export function fair(X) {
  const { S, A, P, G } = X, D = S.out, at = [DOOR[0], 1, DOOR[1]]; let t = 0, gone = 0; if (kept) { [P.x, P.z, P.yaw, P.pitch] = kept; kept = null; } else { P.x = 3.0; P.z = 1.7; P.yaw = 0; P.pitch = 0; } G.black = G.blackTo = 0; G.eye = G.eyeTo = 1; G.white = 1; P.eye = 1.03; P.tilt = 0; P.vx = P.vz = 0; P.lock = 1; dot(0); X.after(1.1, () => dot(''));
  A.mix({ room: .05, buzz: 0, drone: 0, high: 0, breath: 0, static: 0 }, 1.5); X.after(1.1, () => { P.lock = 0; }); X.after(1.7, () => A.play('bird')); X.after(6, () => A.play('bird'));
  D.onTry = () => { if (gone) return true; gone = 1; D.want = 1; D.speed = 1.2; A.clip('open', at, .9) || A.play('creak', at); X.way.warm(11, DOOR); return true; };
  S.slip = dt => { t += dt; G.white = 1 - Math.min(1, Math.max(0, (t - .45) / 1.9)) ** .8; };
}
