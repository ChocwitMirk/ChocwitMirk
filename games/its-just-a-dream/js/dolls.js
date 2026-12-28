// The author's doll. Her head comes up where the wallpaper flowers were, and three of her sit rocking in the blood.
import { THREE, CS, H, DADO, U, dreamMat, dynUniforms } from './world.js';
import * as M from './models.js';
const PI = Math.PI, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const NECK = .378, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// cut the model up by triangle: keep(cx, cy, cz) decides, move(p, n) puts each corner where it belongs, tint(p, n) colours it
function carve(g, keep, move, tint) {
  const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, I = g.index, map = new Map(), p = [], n = [], t = [], c = [], ix = [], a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < I.count; i += 3) { const v = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], m = f => v.reduce((s, k) => s + f.call(P, k), 0) / 3; if (!keep(m(P.getX), m(P.getY), m(P.getZ))) continue; for (const k of v) { if (!map.has(k)) { map.set(k, p.length / 3); a.fromBufferAttribute(P, k); b.fromBufferAttribute(N, k); move?.(a, b); p.push(a.x, a.y, a.z); n.push(b.x, b.y, b.z); t.push(T.getX(k), T.getY(k)); c.push(...(tint ? tint(a, b) : [1, 1, 1])); } ix.push(map.get(k)); } }
  const o = new THREE.BufferGeometry(); for (const [k, d, s] of [['position', p, 3], ['normal', n, 3], ['uv', t, 2], ['color', c, 3]]) o.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); o.setIndex(ix); return o;
}

// ---------- one that sits, with a head that turns ----------
export async function sitter(X, x, z, ry, scale = 1.25) {
  const S = X.S, d = await M.load('doll'); if (!d || X.S !== S) return null; const hip = .165, low = .062, wet = p => { const k = Math.max(ss(.15, .035, p.y - low + .022 * Math.sin(p.x * 60 + p.z * 41)), .9 * ss(.13, .15, Math.abs(p.x))); return [1 + .55 * k, 1 - .975 * k, 1 - .97 * k]; };
  const legs = p => p.y < hip + .03 && !(p.y > .12 && Math.abs(p.x) > .094), body = carve(d.g, (a, y) => y < NECK, (p, n) => { if (!legs(p)) return; const a = -1.5 * ss(hip + .03, hip - .03, p.y), c = Math.cos(a), s = Math.sin(a), y = p.y - hip; const zz = p.z; p.y = hip + y * c - zz * s; p.z = y * s + zz * c; p.x *= 1 + .5 * ss(0, .16, p.z); const ny = n.y; n.y = ny * c - n.z * s; n.z = ny * s + n.z * c; }, wet);
  const head = carve(d.g, (a, y) => y >= NECK, p => { p.y -= NECK - .012; }, () => [1, 1, 1]), u = dynUniforms(); u.uLD = { value: new THREE.Vector3(.35, .9, .3) }; const mat = dreamMat({ map: d.map, normalMap: d.nrm, roughness: .42, side: THREE.DoubleSide }, { dyn: u, lit: true });
  const g = new THREE.Group(), rock = new THREE.Group(), hd = new THREE.Group(); const bm = new THREE.Mesh(body, mat), hm = new THREE.Mesh(head, mat); bm.position.y = -low; hd.position.y = NECK - .012 - low; hd.add(hm); rock.add(bm, hd); g.add(rock); for (const m of [bm, hm]) m.castShadow = m.receiveShadow = true;
  g.scale.setScalar(scale); g.position.set(x, 0, z); g.rotation.y = ry; S.group.add(g); S.plan.sample(x, .5, z, u); Object.assign(g.userData, { rock, hd, u }); return g;
}
// three of them in the pool. They keep time with the blood: when it slows they slow, when it goes back up they rock backwards
export function rockers(X, speed, wet) {
  const { S, A, P } = X, L = []; let ph = 0, last = 0, met = 0;
  for (const [x, z, r, o, k] of [[23.80, 7.10, .85, 0, 1.3], [23.46, 7.90, 1.5, .55, 1.42], [23.86, 8.68, 2.1, 1.05, 1.22]]) sitter(X, x, z, r, k).then(g => { if (!g) return; g.userData.o = o; L.push(g); S.plan.boxes.push([x - .16, z - .16, x + .16, z + .16]); });
  S.rockers = L; (S.cast ||= []).push({ visible: true, position: { x: 0, z: 0 }, userData: { step: dt => {
    const v = speed(); ph += dt * 3.1 * (v < 0 ? Math.min(v, -.45) : Math.max(v, .45)); const inside = P.x < 25.15 && P.z > 6 && P.z < 9.6; met += ((inside ? 1 : 0) - met) * Math.min(1, dt * .5);
    for (const g of L) { const D = g.userData, a = Math.sin(ph + D.o * (1 - met)); D.rock.rotation.x = .03 + a * (X.opt.calm ? .16 : .25); D.rock.position.z = a * .012; // apart until you come in. Then all together
      const y = wrap(Math.atan2(P.x - g.position.x, P.z - g.position.z) - g.rotation.y), t = Math.max(-1.35, Math.min(1.35, y)) * (.25 + .75 * met); D.hd.rotation.y += (t - D.hd.rotation.y) * Math.min(1, dt * 1.3); D.hd.rotation.x = -D.rock.rotation.x * .75 * met - .22 * met; D.hd.rotation.z = .10 * Math.sin(ph * .5 + D.o * 4); S.plan.sample(g.position.x, .5, g.position.z, D.u); }
    const q = Math.floor(ph / PI); if (q !== last) { last = q; if (L.length && Math.hypot(P.x - 23.6, P.z - 8) < 4.5 && wet()) { const g = L[Math.abs(q) % 3 % L.length]; A.play(q % 2 ? 'creak' : 'slap', [g.position.x, .1, g.position.z], .03); } } } } });
}

// ---------- the flowers ----------
// every flower on a plain stretch of wall, worked out the same way the paper is hung
function flowers(plan, z0, z1, x1) {
  const L = [], h = CS / 2; for (let z = z0; z < z1; z++) for (let x = 0; x < x1; x++) { if (!plan.at(x, z)) continue; const cx = (x + .5) * CS, cz = (z + .5) * CS;
    for (const [o, ex, ez, px, pz, ry, ou] of [['h', x, z, cx, z * CS + .07, 0, cx], ['h', x, z + 1, cx, (z + 1) * CS - .07, PI, -cx], ['v', x, z, x * CS + .07, cz, PI / 2, -cz], ['v', x + 1, z, (x + 1) * CS - .07, cz, -PI / 2, cz]]) {
      const s = plan.edge(o, ex, ez); if (s !== 1 && s !== 3 && s !== 5) continue;
      for (let j = -1; j < 6; j++) { const y = 2.4 * (1 - (((j + 8) % 8) * 128 + 40) / 1024) + (j < 0 ? 2.4 : 0); if (y < DADO + .1 || y > H - .1 || (s !== 1 && y < 2.27)) continue; const off = j & 1 ? .225 : .075; for (let i = Math.ceil((ou - h - off) / .3); .3 * i + off < ou + h; i++) { const lx = .3 * i + off - ou; if (Math.abs(lx) > h - .02) continue; L.push([px + Math.cos(ry) * lx, y, pz - Math.sin(ry) * lx, ry]); } } } }
  return L;
}
export async function bloom(X, area) {
  const S = X.S, d = await M.load('doll'); if (!d || X.S !== S) return null; const L = flowers(S.plan, ...area), K = .235 / .182, n = L.length;
  const src = carve(d.g, (x, y, z) => y >= NECK && z > -.052, p => { p.y -= .468; }, (p, m) => { const l = .50 + .34 * Math.max(0, m.y * .75 + m.z * .5) + .30 * Math.max(0, m.z); return [l, l, l]; }), g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
  const bl = new Float32Array(n * 4), bd = new Float32Array(n * 2), u = dynUniforms(); L.forEach(([x, y, z, r], i) => { S.plan.sample(x + Math.sin(r) * .15, y, z + Math.cos(r) * .15, u); u.uDL.value.toArray(bl, i * 4); bd[i * 2] = u.uDD.value.x; bd[i * 2 + 1] = .8; }); g.setAttribute('bl', new THREE.InstancedBufferAttribute(bl, 4)); g.setAttribute('bd', new THREE.InstancedBufferAttribute(bd, 2));
  const mat = dreamMat({ map: d.map, normalMap: d.nrm, roughness: .5 }), obc = mat.onBeforeCompile; mat.onBeforeCompile = q => { obc(q); q.vertexShader = q.vertexShader.replace('vW=(modelMatrix*vec4(transformed,1.)).xyz;', 'vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;'); }; const key = mat.customProgramCacheKey; mat.customProgramCacheKey = () => key() + 'heads';
  const me = new THREE.InstancedMesh(g, mat, n), O = new THREE.Object3D(), st = L.map(() => ({ y: (Math.random() - .5) * .7, p: 0, r: (Math.random() - .5) * .3, k: 1 })), gone = new THREE.Matrix4().makeScale(0, 0, 0), sph = new THREE.Sphere(new THREE.Vector3(), .2), fr = new THREE.Frustum(), pm = new THREE.Matrix4(); me.frustumCulled = false; me.visible = false; S.group.add(me); O.rotation.order = 'YXZ';
  const put = i => { const [x, y, z, r] = L[i], q = st[i]; O.position.set(x + Math.sin(r) * .035, y, z + Math.cos(r) * .035); O.rotation.set(q.p, r + q.y, q.r); O.scale.setScalar(K); O.updateMatrix(); me.setMatrixAt(i, O.matrix); }; for (let i = 0; i < n; i++) put(i);
  let left = n, seen = 0, away = 0; const T = { me, L, get left() { return left; }, get on() { return me.visible; }, show() { me.visible = true; },
    // while you look, they look. Whatever leaves the picture goes back to being a flower, and nothing you can see ever changes
    step(dt) { if (!me.visible) return; const { cam, P } = X; cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let vis = 0; const out = [];
      for (let i = 0; i < n; i++) { const q = st[i]; if (!q.k) continue; const [x, y, z, r] = L[i]; sph.center.set(x, y, z); const dx = cam.position.x - x, dz = cam.position.z - z, ds = Math.hypot(dx, dz), inv = fr.intersectsSphere(sph); if (inv) { q.s = 1; if (ds < 9) vis++; } else out.push(i); if (ds > 9 && !inv) continue;
        const front = dx * Math.sin(r) + dz * Math.cos(r) > .05, ty = front ? Math.max(-.95, Math.min(.95, wrap(Math.atan2(dx, dz) - r))) : 0, tp = -Math.max(-.5, Math.min(.5, Math.atan2(cam.position.y - y, ds))), e = Math.min(1, dt * (1.1 + (i % 7) * .22)) * Math.min(1, seen * .8); q.y += (ty - q.y) * e; q.p += (tp - q.p) * e; q.r += (.12 * Math.sin(X.T * .9 + i) - q.r) * e; put(i); }
      if (vis > 5) seen += dt; if (seen > 1.6) { for (const i of out) if (!away ? st[i].s : 1) { if (!away) away = 1; st[i].k = 0; me.setMatrixAt(i, gone); left--; } } me.instanceMatrix.needsUpdate = true; if (!left) { me.visible = false; me.removeFromParent(); T.done = 1; } } };
  return T;
}
// Hallway C, one time only: the lights go, and when they come back it isn't flowers on the paper
export function dollPaper(X, think) {
  const { S, A, P } = X; let b = null, on = 0, said = 0, t = 0; bloom(X, [8, 10, 21]).then(q => { b = q; S.bloom = q; });
  (S.cast ||= []).push({ visible: true, position: { x: 0, z: 0 }, userData: { step: dt => {
    if (!b || b.done || X.mode !== 'play') { if (b?.done && !said) { said = 1; X.after(1.4, () => think(X, 'They were flowers.|They were always flowers.')); } return; }
    if (!on && P.x > 3.4 * CS && P.x < 15 * CS && P.z > 8 * CS && P.z < 10 * CS && !X.dark && !X.G.nurse && !X.Z.busy && Math.abs(Math.sin(P.yaw)) > .55) { on = 1; A.hush?.(6); X.lampsOut(1.1); X.after(.55, () => { b.show(); }); X.after(1.2, () => { A.clip('musicbox', [P.x - Math.sin(P.yaw) * 4, 1.4, P.z], .55, { from: 3, dur: 8, rate: .8 }); X.scare(.5); }); }
    if (b.on) { t += dt; b.step(dt); if (!X.G.cp) X.G.quiet = b.done ? 0 : 1; if (b.done) A.play('breathOut'); } } } });
}
