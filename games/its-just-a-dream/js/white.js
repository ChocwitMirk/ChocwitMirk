// Her room, just before Hallway E. Everything in it is white, and so are the dolls.
import { THREE, CS, H, rbox, limb, U, dreamMat, dynUniforms } from './world.js';
import * as M from './models.js';
const m = c => c * CS, PI = Math.PI, X0 = m(19), X1 = m(21), Z0 = m(4), Z1 = m(8), W = 0xf6f8fb, W2 = 0xe6ebf0, L = []; // x 22.8..25.2, z 4.8..9.6. The door is at z 7.8
const row = (n, x0, z0, x1, z1, y, r, s = .78) => { for (let i = 0; i < n; i++) { const k = n < 2 ? .5 : i / (n - 1); L.push([x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k, r, s * (.93 + (i * 7 % 5) * .03)]); } };
for (const y of [.14, .68, 1.22, 1.76]) row(6, X0 + .27, Z0 + .24, X1 - .27, Z0 + .24, y, 0); // the cabinet
for (const y of [.98, 1.58]) row(5, X0 + .2, 5.62, X0 + .2, 7.16, y, PI / 2); // two shelves
row(4, X0 + .34, 9.32, X0 + .92, 9.32, .60, PI, .8); row(3, X0 + .36, 8.96, X0 + .86, 8.96, .53, PI, .72); row(1, 24.72, 9.2, 24.72, 9.2, .46, PI * .9, 1);
// everything that never moves. b.lit by the lamp in the ceiling like the rest of the house
export function whiteRoom(b, plan, P) {
  const q = (w, h, p, r, c = W) => b.add('paint2', new THREE.PlaneGeometry(w, h, Math.ceil(w / .3), Math.ceil(h / .3)), p, r, 1, c), box = (w, h, d, x, y, z, c = W, r = .008) => b.add('paint', rbox(w, h, d, r), [x, y, z], undefined, 1, c), e = .034, w = X1 - X0, d = Z1 - Z0, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  q(w, d, [cx, .006, cz], [-PI / 2, 0, 0], 0xdfe4e8); q(w, d, [cx, H - .008, cz], [PI / 2, 0, 0]); q(w, H, [cx, H / 2, Z0 + .075 + e], [0, 0, 0]); q(w, H, [cx, H / 2, Z1 - .075 - e], [0, PI, 0]); q(d, H, [X0 + .075 + e, H / 2, cz], [0, PI / 2, 0]);
  const a = m(6), z = m(7), ex = X1 - .075 - e; q(a - Z0, H, [ex, H / 2, (a + Z0) / 2], [0, -PI / 2, 0]); q(Z1 - z, H, [ex, H / 2, (Z1 + z) / 2], [0, -PI / 2, 0]); q(z - a, H - 2.26, [ex, (H + 2.26) / 2, (a + z) / 2], [0, -PI / 2, 0]);
  for (const [l, x, zz, r] of [[d, X0 + .10, cz, PI / 2], [w, cx, Z1 - .10, 0], [a - Z0, X1 - .10, (a + Z0) / 2, PI / 2], [Z1 - z, X1 - .10, (Z1 + z) / 2, PI / 2]]) for (const [y, h] of [[.07, .14], [H - .05, .09]]) b.add('paint', rbox(l, h, .03, .008), [x, y, zz], [0, r, 0], 1, W2);
  // the cabinet, as wide as the wall
  box(w - .18, 2.3, .03, cx, 1.17, Z0 + .11, W2); for (const y of [.12, .66, 1.20, 1.74, 2.32]) box(w - .18, .035, .36, cx, y, Z0 + .28); for (const x of [X0 + .1, X1 - .1]) box(.04, 2.34, .36, x, 1.17, Z0 + .28); plan.boxes.push([X0, Z0, X1, Z0 + .48]);
  for (const y of [.96, 1.56]) { box(.27, .03, 1.86, X0 + .225, y, 6.39); for (const zz of [5.7, 7.08]) box(.22, .09, .03, X0 + .2, y - .055, zz, W2); }
  box(.34, .52, 1.7, X0 + .27, .27, 6.39, W2, .02); box(.38, .03, 1.76, X0 + .28, .545, 6.39); for (const zz of [5.96, 6.82]) { box(.012, .4, .78, X0 + .446, .28, zz); b.add('metal', new THREE.SphereGeometry(.014, 10, 8), [X0 + .462, .36, zz], undefined, 1, 0xd9dde0); } plan.boxes.push([X0, 5.5, X0 + .5, 7.3]);
  // a bed nobody has creased
  const bx = X0 + .60, bz = 8.62; box(.96, .30, 1.72, bx, .22, bz, W2, .02); b.add('cloth', rbox(.98, .2, 1.74, .07, 4), [bx, .43, bz], undefined, 1, 0xf4f6f8); b.add('cloth', rbox(.66, .11, .32, .05, 4), [bx, .555, 9.28], undefined, 1, 0xffffff); box(1.0, .95, .05, bx, .5, 9.50); plan.boxes.push([X0, 7.72, X0 + 1.12, Z1]);
  // a small chair with somebody already in it
  for (const x of [-.17, .17]) for (const zz of [-.16, .16]) b.add('paint', limb([24.72 + x, 0, 9.2 + zz], [24.72 + x, .44, 9.2 + zz], .016, .013, 8), undefined, undefined, 1, W); box(.42, .035, .40, 24.72, .445, 9.2, W, .012); for (const x of [-.17, 0, .17]) b.add('paint', limb([24.72 + x, .45, 9.38], [24.72 + x, .92, 9.42], .013, .012, 8), undefined, undefined, 1, W); box(.42, .07, .025, 24.72, .92, 9.42, W, .01); plan.boxes.push([24.48, 8.98, 25.0, 9.5]);
  for (let i = 0; i < 5; i++) b.add('cloth', new THREE.TorusGeometry(.10 + i * .135, .075, 5, 44), [24.25, .010, 7.0], [PI / 2, 0, 0], [1, 1, .22], i & 1 ? 0xffffff : 0xe9eef2); // rag rug
}
// a white frock with a frilled hem and a collar
let frock; const dress = () => { if (frock) return frock; const N = 48, R = [[.352, .040], [.345, .056], [.325, .066], [.300, .073], [.270, .078], [.255, .074], [.235, .088], [.200, .108], [.165, .124], [.135, .136], [.128, .143], [.112, .150]], p = [], ix = [], M1 = N + 1; R.forEach(([y, r], j) => { const f = Math.max(0, (j - 5) / 6); for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, q = r * (1 + .055 * f * Math.sin(a * 12) + (j > 9 ? .05 * Math.sin(a * 24) : 0)); p.push(Math.sin(a) * q * (j < 6 ? 1.06 : 1), y, Math.cos(a) * q * (j < 6 ? 1.0 : .92) + .002); } if (j) for (let i = 0; i < N; i++) { const a = (j - 1) * M1 + i, b = a + 1, c = a + M1, d = c + 1; ix.push(a, c, b, b, c, d); } }); frock = new THREE.BufferGeometry(); frock.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); frock.setIndex(ix); frock.computeVertexNormals(); frock.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); frock.setAttribute('color', new THREE.Float32BufferAttribute(p.map((_, i) => { const j = i / 3 / M1 | 0; return j === 4 || j === 5 ? [.80, .86, .93][i % 3] : 1; }), 3)); return frock; };
// the doll, in white porcelain. Only her eyes keep their colour
let coat; const porcelain = img => { if (coat) return coat; const c = document.createElement('canvas'), n = c.width = c.height = 512, g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, n, n); const d = g.getImageData(0, 0, n, n), p = d.data; for (let i = 0; i < p.length; i += 4) { const r = p[i], gg = p[i + 1], b = p[i + 2], l = (r * .3 + gg * .59 + b * .11) / 255; if (b > r + 6 && l < .42) { p[i] = r * .7; p[i + 1] = gg * .8; p[i + 2] = b; continue; } const v = 170 + 82 * Math.min(1, l * 1.5) ** .8; p[i] = v; p[i + 1] = v; p[i + 2] = Math.min(255, v + 3); } g.putImageData(d, 0, 0); coat = new THREE.CanvasTexture(c); coat.flipY = false; coat.wrapS = coat.wrapT = THREE.RepeatWrapping; coat.colorSpace = THREE.SRGBColorSpace; coat.anisotropy = 4; return coat; };
async function dolls(X) {
  const S = X.S, d = await M.load('doll'); if (!d || X.S !== S) return []; const g = new THREE.Group(), map = porcelain(d.map.image), mats = [[24, 1.4, 5.3], [23.2, 1.3, 6.4], [23.5, .9, 8.8]].map(p => { const u = dynUniforms(); u.uLD = { value: new THREE.Vector3(.35, .9, .3) }; S.plan.sample(...p, u); return [dreamMat({ map, normalMap: d.nrm, roughness: .22 }, { dyn: u, lit: true }), dreamMat({ roughness: .85, side: THREE.DoubleSide }, { dyn: u, lit: true })]; });
  const all = L.map(([x, y, z, r, s], i) => { const o = new THREE.Mesh(d.g, mats[i < 24 ? 0 : i < 34 ? 1 : 2][0]); o.add(new THREE.Mesh(dress(), mats[i < 24 ? 0 : i < 34 ? 1 : 2][1])); o.position.set(x, y, z); o.rotation.y = r + ((i * 13 % 7) - 3) * .03; o.scale.setScalar(s); o.userData.r = o.rotation.y; g.add(o); return o; }); S.group.add(g); g.visible = false; all.g = g; return all;
}
export function white(X, T, ready) {
  const { S, A, P } = X, { think, bring, put3, lookAt } = T, D = S.whiteDoor, home = [24.45, 7.6], spot = [24.72, 5.62]; let set = [], step = 0, t = 0, said = 0, turned = 0, she = null, foot = 0, room = 0, w = 0, box = null; const c0 = S.L.lamp;
  D.locked = true; D.room = 0; D.onTry = () => step > 0 ? false : (A.play('locked', [D.cx, 1, D.cz]), true); dolls(X).then(a => { set = a; });
  const talk = [[.6, '"Would you like to see my dolls?"'], [5.2, '"They\'re porcelain. Every one."'], [10.2, '"I dust them each morning. They do like to be clean."'], [16.2, '"I always leave room for one more."'], [21, '"Off you go, then, dear."']];
  bring(X, 'lady', { scale: .82 }, g => { she = g; put3(X, g, ...home, PI / 2); g.userData.step = dt => {
    const inside = P.x < X1 - .15 && P.x > X0 && P.z > Z0 && P.z < Z1; let v = 0;
    if (step >= 2) { const dx = spot[0] - g.position.x, dz = spot[1] - g.position.z, l = Math.hypot(dx, dz); if (l > .08) { v = .55; g.position.x += dx / l * v * dt; g.position.z += dz / l * v * dt; const y = Math.atan2(dx, dz) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(y), Math.cos(y)) * Math.min(1, dt * 3); if ((foot += v * dt) > .5) { foot = 0; A.play('walk', [g.position.x, .1, g.position.z], .2); } } else { if (!box) { box = [g.position.x - .2, g.position.z - .2, g.position.x + .2, g.position.z + .2]; S.plan.boxes.push(box); } const y = Math.atan2(P.x - g.position.x, P.z - g.position.z) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(y), Math.cos(y)) * Math.min(1, dt * 1.4); } }
    g.userData.pose(v, dt, v ? 0 : lookAt(X, g, .7)); S.plan.sample(g.position.x, 1.1, g.position.z, g.userData.us[0]); room = inside; } });
  return dt => {
    if (set.g) set.g.visible = P.x > 21.5 && P.z < 13; w += ((room ? 1 : 0) - w) * Math.min(1, dt * 1.6); U.uLampCol.value.setRGB(c0[0] + (1.0 - c0[0]) * w, c0[1] + (1.03 - c0[1]) * w, c0[2] + (1.10 - c0[2]) * w); if (X.mode !== 'play') return; t += dt;
    if (!step && P.x > 24.2 && P.z < 9.4 && she) { step = 1; t = 0; D.want = 1; D.speed = .6; A.clip('open', [D.cx, 1, D.cz], .7) || A.play('creak', [D.cx, 1, D.cz]); X.after(1.5, () => X.say('"Oh, hello, dear. Do come in."', 4)); }
    if (step === 1 && t > 16 && !room) { t = 0; X.say('"Come in, dear. I want to show you something."', 4); }
    if (step === 1 && room) { step = 2; t = 0; A.mix({ static: 0, room: .035 }, 4); }
    if (step === 2) { if (said < talk.length && t > talk[said][0]) X.say(talk[said++][1], 4);
      if (said > 2 && !turned && set.length) { turned = 1; } if (turned) for (const o of set) if (!o.userData.done && !X.looking(o.position.x, o.position.y + .2, o.position.z, 1.7)) { o.userData.done = 1; const y = Math.atan2(X1 - o.position.x, D.cz - o.position.z) - o.userData.r; o.rotation.y = o.userData.r + Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(y), Math.cos(y)))); } // look away and back: every one of them is watching the door
      if (!room && P.x > X1 + .35 && t > 3) { step = 3; t = 0; ready(); } }
    if (step === 3 && t > 1.2 && D.want && !X.looking(D.cx, 1.2, D.cz, 1.3)) { D.want = 0; D.speed = 1.4; D.locked = true; D.onTry = () => { A.play('locked', [D.cx, 1, D.cz]); return true; }; X.after(.7, () => A.play('off', [D.cx, 1, D.cz])); }
  };
}
