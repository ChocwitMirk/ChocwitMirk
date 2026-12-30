// The room of the man in the sweater vest, off the long hall. A bed, a table laid for two, and the clock.
import { THREE, CS, rbox, limb } from './world.js';
import * as P3 from './props.js';
import { longcase } from './clock.js';
import { foldChair } from './granny.js';
import { easel } from './paint.js';
import { gallery, waltz } from './lust.js';
const PI = Math.PI, cyl = (a, b, h, s = 24) => new THREE.CylinderGeometry(a, b, h, s);
export const X0 = 23 * CS, X1 = 27 * CS, Z0 = 10 * CS, Z1 = 14 * CS, CLOCK = [30.0, Z0 + .085]; // 27.6..32.4, 12..16.8. The door is in the west wall
// built into the floor plan with the rest of the house
export function vestFurniture(b, box, n) {
  const night = n === 2; b.push([31.75, 0, 15.6], [0, PI, 0]); P3.bed(b, 0, !night); b.pop(); box(31.75, 15.6, 1.04, 2.1); b.push([30.95, 0, 16.42]); P3.table(b, .42, .38, .56); b.push([0, .58, 0]); P3.lampshade(b, night ? 0 : 1); b.pop(); b.pop(); box(30.95, 16.42, .42, .38);
  // a table for two. One chair has been sat in and one never has
  const tx = 28.95, tz = 15.35, y = .70; b.add('wood', cyl(.46, .46, .028, 40), [tx, y - .02, tz], undefined, 1, 0x6b4229); b.add('cloth', cyl(.47, .53, .17, 40), [tx, y - .085, tz], undefined, 1, night ? 0x7d705c : 0xeee3cd); b.add('cloth', new THREE.CircleGeometry(.47, 40), [tx, y + .002, tz], [-PI / 2, 0, 0], 1, night ? 0x7d705c : 0xeee3cd); b.add('wood', limb([tx, 0, tz], [tx, y - .03, tz], .13, .045), undefined, undefined, 1, 0x54331f); box(tx, tz, .78, .78);
  for (const [s, r] of [[-1, 0], [1, PI + (night ? .7 : .12)]]) { b.push([tx, 0, tz + s * .72], [0, r, 0]); foldChair(b); b.pop(); box(tx, tz + s * .74, .42, .40); b.push([tx, y + .006, tz + s * .26]); b.add('enamel', cyl(.105, .075, .010, 32), [0, .005, 0], undefined, 1, 0xf2ecdf); b.add('metal', rbox(.010, .003, .13, .001, 1), [.14, .002, 0], undefined, 1, 0xb9bdba); b.add('metal', rbox(.010, .003, .13, .001, 1), [-.14, .002, 0], undefined, 1, 0xb9bdba); b.add('enamel', cyl(.030, .021, .055, 20), [.17, .028, -s * .10], undefined, 1, 0xf2ecdf); b.pop(); }
  // flowers that have been there a good while
  b.push([tx, y, tz]); b.add('glass', cyl(.030, .024, .15, 20), [0, .075, 0]); for (let i = 0; i < 5; i++) { const a = i * 1.3, q = [Math.cos(a) * .07, .24 - (i % 2) * .03, Math.sin(a) * .07]; b.add('leaf', limb([0, .02, 0], q, .0025, .002, 5), undefined, undefined, 1, 0x5a5a34); for (let k = 0; k < 6; k++) b.add('cloth', new THREE.SphereGeometry(.013, 8, 6), [q[0] + Math.cos(k) * .012, q[1] - .008 - (k % 3) * .006, q[2] + Math.sin(k) * .012], undefined, [1, .8, 1], night ? 0x2c1512 : [0x6e2a2a, 0x7a3a30][i % 2]); } b.pop();
  // two hats on the stand, one of them a lady's
  b.push([32.05, 0, 12.45]); b.add('wood', limb([0, 0, 0], [0, 1.72, 0], .022, .018, 12), undefined, undefined, 1, 0x4a2c18); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; b.add('wood', limb([0, .16, 0], [Math.cos(a) * .22, 0, Math.sin(a) * .22], .014, .012, 8), undefined, undefined, 1, 0x4a2c18); b.add('wood', limb([0, 1.62, 0], [Math.cos(a) * .15, 1.74, Math.sin(a) * .15], .010, .012, 8), undefined, undefined, 1, 0x4a2c18); } b.add('cloth', cyl(.085, .095, .10, 28), [.14, 1.80, .06], [0, 0, -.25], 1, 0x4c4238); b.add('cloth', cyl(.155, .155, .008, 32), [.13, 1.755, .06], [0, 0, -.25], 1, 0x4c4238); b.add('cloth', cyl(.075, .09, .075, 28), [-.13, 1.79, -.06], [0, 0, .25], 1, 0xb48a96); b.add('cloth', cyl(.19, .19, .006, 36), [-.12, 1.757, -.06], [0, 0, .25], 1, 0xb48a96); b.pop(); box(32.05, 12.45, .42, .42);
  for (const [x, z, r, i, w] of [[X1 - .075, 13.7, -PI / 2, 5, .46], [31.2, Z0 + .075, 0, 6, .40]]) { b.push([x, 1.60, z], [0, r, night ? .09 : 0]); P3.photo(b, i, w); b.pop(); }
  for (let i = 0; i < 6; i++) b.add('cloth', new THREE.TorusGeometry(.10 + i * .14, .08, 5, 44), [29.9, .004, 13.75], [PI / 2, 0, 0], [1.25, 1, .2], [0x4a5d6b, 0xcdbf9c, 0x7a3a34][i % 3]);
}
export function vestRoom(X, T) {
  const { S, A, P, G } = X, { first, think, bring, put3, lookAt } = T, n = X.n, D = S.vestDoor, g = longcase(X), U = g.userData; A.pack?.(6); g.position.set(CLOCK[0], 0, CLOCK[1]); for (const u of U.us) S.plan.sample(CLOCK[0], 1.4, CLOCK[1] + .4, u); S.plan.boxes.push([CLOCK[0] - .36, Z0, CLOCK[0] + .36, CLOCK[1] + .45]); U.run = 1; U.a = n === 30 ? 2.31 : [2.62, 5.75, 0][n] ?? 0; if (n < 2) easel(X, n + 2); /* the same picture, later on */ S.vclock = g; if (D) D.speed = .7; if (n < 3) gallery(X, n); if (n === 2) waltz(X, T);
  let tick = null, him = null, out = 0; const at = [CLOCK[0], 1.35, CLOCK[1] + .3], quiet = () => { tick?.stop?.(.1); tick = null; }, old = S.dispose; S.dispose = () => { quiet(); old(); };
  if (n === 1) bring(X, 'guest', { scale: .95, headBone: 7, stand: T.armsIn }, q => { him = q; put3(X, q, CLOCK[0] - .15, 13.35, PI); S.plan.boxes.push([CLOCK[0] - .36, 13.14, CLOCK[0] + .06, 13.56]); q.userData.step = dt => { const d = Math.hypot(P.x - q.position.x, P.z - q.position.z); q.userData.pose(0, dt, d < 1.9 && P.x > X0 ? lookAt(X, q, 1.0) : 0); }; });
  return dt => { const d = Math.hypot(P.x - CLOCK[0], P.z - CLOCK[1]), room = P.x > X0 && P.z > Z0; g.visible = P.x > 24.8; U.step(dt, .7); if (n === 2) { U.a -= dt * .0045; } // at night it runs the other way
    // you hear it a little through the door, and properly once you are close
    const v = d > 8.5 ? 0 : Math.min(3.2, (room ? 3.4 : D && D.open > .4 ? 1.8 : .55) * Math.min(1, 2.0 / Math.max(.8, d)) ** 1.15 * (d < 1.6 ? 1.25 : 1)); if (v > .02 && X.mode === 'play') { if (!tick) tick = A.clip('ticks', null, .001, { loop: A.CLOCK, from: A.CLOCK[0], wet: .18 }) || null; tick?.vol?.(v * .25); } else quiet();
    if (n === 1 && room && first(X, 'her', P.x > X0 + 1.2 && X.st > 0 && S.once?.two !== undefined && (S.herT = (S.herT || 0) + dt) > 5)) X.floatText('He can\'t remember|her face.', 29.5, 1.5, 15.9); if (n !== 30 && room && first(X, 'two', P.x > X0 + .8)) X.floatText(n === 2 ? 'He stopped|waiting.' : 'He\'s set it|for two.', 28.95, 1.42, 15.2, n === 2 ? { col: '#e9d6c0' } : {}); };
}
