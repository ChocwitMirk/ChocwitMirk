'use strict';
// The giants' moves, written in Plushie Punch-Out's own poses (POSE, ATK, STANCES in its js/anim.js), slowed down to a giant's pace.
// A move is { len: seconds, loop, keys: [[time, pose, ease], ...] } or { len, loop, f(t) -> pose }. What lands, lands at HIT seconds.
const HIT = { stomp: 1.5, slam: 1.6, sweep: 1.5, toss: 1.5, breath: 1.7 };
const FPS = 15, SIM = 60;
function giantMoves(def) {
  const st = STANCES.heavy, big = o => mkPose(o, st); let swing = { ram: ATK.hammer, hug: ATK.quad, boss: ATK.overhand, dino: ATK.quad }[def.id], side = { ram: ATK.hammerswing, hug: ATK.doublepunch, boss: ATK.hook, dino: ATK.hook }[def.id];
  const straight = p => { const q = p.slice(); q[PK.yaw[0]] *= .35; return q; };   // in a fight they stand side on; here they face what they hit
  // down to street level, where the people are: both fists into the ground, a low swipe from right to left
  const low = { lt: [-46, 0, 16], rt: [-20, 0, -16], lk: 66, rk: 58, le: -8, re: -8 }, pound = big({ ...low, yaw: 0, tor: [66, 0, 0], hed: [-42, 0, 0], la: [-92, 0, 8], ra: [-92, 0, -8] });
  if (def.id !== 'ram') { side = { w: big({ ...low, yaw: 0, tor: [40, -46, 0], hed: [-26, 30, 0], la: [-30, 0, 40], ra: [-34, 0, -84] }), h: big({ ...low, yaw: 0, tor: [62, 40, 0], hed: [-40, -28, 0], la: [-10, 0, 46], ra: [-84, 0, -6] }) }; }
  if (def.id === 'hug' || def.id === 'dino') swing = { w: swing.w, h: pound };
  const S = Math.sin, C = Math.cos, T = Math.PI * 2;
  const gait = (u, A, arm, lean, dip) => { const s = S(u * T), c = C(u * T), up = v => Math.max(0, v);
    return big({ yaw: 0, tor: [lean + 2 * C(u * 2 * T), -9 * s, 3 * c], hed: [-lean * .7 + 2 * S(u * 2 * T), 9 * s, -3 * c], hip: [0, 6 * s, 0], lt: [-A * s - 6, 0, 7], rt: [A * s - 6, 0, -7], lk: 12 + dip * up(C(u * T + .35)), rk: 12 + dip * up(-C(u * T + .35)), la: [arm * s - 14, 0, 26], ra: [-arm * s - 14, 0, -26], le: -48 - 12 * s, re: -48 + 12 * s }); };
  return {
    idle: { len: 3.2, loop: 1, f: t => { const s = S(t / 3.2 * T), c = C(t / 3.2 * T); return big({ yaw: 0, tor: [9 + 3 * s, 3 * c, 0], hed: [-6 - 3 * s, 10 * S(t / 3.2 * T + 1), 0], la: [-34 + 5 * s, 0, 32 + 3 * c], ra: [-30 - 4 * s, 0, -32 - 3 * c], le: -66 - 5 * c, re: -70 + 5 * c, lt: [-10, 0, 13], rt: [8, 0, -13], lk: 16 + 3 * s, rk: 16 + 3 * s, sq: 1 + .012 * s }); } },
    walk: { len: 2.4, loop: 1, stride: 1, f: t => gait(t / 2.4, 28, 24, 10, 46) },
    run: { len: 1.2, loop: 1, stride: 1, f: t => gait(t / 1.2, 40, 44, 30, 70) },
    roar: { len: 3, keys: [[0, st], [.5, big({ yaw: 0, tor: [30, 0, 0], hed: [24, 0, 0], la: [-30, 0, 20], ra: [-30, 0, -20], le: -100, re: -100, lt: [-30, 0, 14], lk: 48, rt: [0, 0, -14], rk: 46 })], [1, straight(POSE.power)], [1.4, mkPose({ hed: [-30, 14, 0] }, straight(POSE.power))], [1.8, mkPose({ hed: [-28, -14, 0] }, straight(POSE.power))], [2.3, straight(POSE.power)], [3, st]] },
    stomp: { len: 2.8, keys: [[0, st], [.7, straight(ATK.stomp.w)], [1.32, straight(ATK.stomp.w)], [HIT.stomp, straight(ATK.stomp.h), 'in'], [1.95, straight(ATK.stomp.h)], [2.8, st]] },
    slam: { len: 3, keys: [[0, st], [.8, straight(swing.w)], [1.4, straight(swing.w)], [HIT.slam, straight(swing.h), 'in'], [2.15, straight(swing.h)], [3, st]] },
    sweep: { len: 2.8, keys: [[0, st], [.75, side.w], [1.3, side.w], [HIT.sweep, side.h, 'in'], [1.95, side.h], [2.8, st]] },
    toss: { len: 2.8, keys: [[0, st], [.6, straight(POSE.crouch)], [1.1, straight(ATK.overhand.w)], [1.32, straight(ATK.overhand.w)], [HIT.toss, straight(ATK.overhand.h), 'in'], [1.9, straight(ATK.overhand.h)], [2.8, st]] },
    // v1.0.160, the dinosaur: a whole turn with the tail out, and its breath
    ...(def.id === 'dino' ? {
      sweep: { len: 2.9, keys: [[0, st], [.8, big({ yaw: -34, tor: [26, -20, 0], hed: [-16, 34, 0], lk: 40, rk: 40 })], [1.2, big({ yaw: -40, tor: [26, -24, 0], hed: [-16, 40, 0], lk: 44, rk: 44 })], [HIT.sweep, big({ yaw: 170, tor: [34, -10, 0], hed: [-20, 30, 0], la: [-60, 0, 50], ra: [-60, 0, -50], lk: 34, rk: 34 }), 'in'], [1.95, big({ yaw: 348, tor: [20, 6, 0], hed: [-14, 0, 0], lk: 40, rk: 40 })], [2.9, mkPose({ yaw: 360 }, st)]] },
      breath: { len: 4.6, keys: [[0, st], [.8, big({ yaw: 0, tor: [-22, 0, 0], hed: [-24, 0, 0], jaw: 8, la: [-20, 0, 50], ra: [-20, 0, -50], le: -80, re: -80 })], [1.45, big({ yaw: 0, tor: [-26, 0, 0], hed: [-30, 0, 0], jaw: 12, la: [-14, 0, 56], ra: [-14, 0, -56], le: -90, re: -90 })], ...[HIT.breath, 2.3, 2.9, 3.5].map((t, i) => [t, big({ yaw: 0, tor: [42 + i % 2 * 3, 0, 0], hed: [-4, i % 2 ? 5 : -5, 0], jaw: 46, la: [24, 0, 40], ra: [24, 0, -40], le: -40, re: -40, lt: [-34, 0, 13], lk: 50, rt: [8, 0, -13], rk: 40 }), i ? 'io' : 'in']), [4.6, st]] } } : null),
    flinch: { len: 1.6, keys: [[0, st], [.22, straight(POSE.hitMid)], [.7, straight(POSE.dizzy)], [1.6, st]] },
    win: { len: 4, loop: 1, keys: [[0, straight(POSE.flex)], [1, straight(POSE.win)], [2, straight(POSE.flex)], [3, straight(POSE.power)], [4, straight(POSE.flex)]] },
    die: { len: 4.2, keys: [[0, st], [.35, straight(POSE.hitHi)], [1.2, straight(POSE.dizzy)], [2, straight(POSE.getup)], [2.5, straight(POSE.getup)], [3.3, straight(POSE.face), 'in'], [3.5, mkPose({ y: .36 }, straight(POSE.face))], [3.7, straight(POSE.face)], [4.2, straight(POSE.face)]] },
  };
}
const ease = { io: u => u * u * (3 - 2 * u), in: u => u * u };
function poseAt(m, t) {
  if (m.f) return m.f(t); const K = m.keys; let i = 1; while (i < K.length - 1 && t > K[i][0]) i++;
  const [a, p] = K[i - 1], [b, q, e] = K[i], u = ease[e || 'io'](clamp((t - a) / (b - a), 0, 1)); return p.map((v, k) => v + (q[k] - v) * u);
}
// Every bone's local rotation, scale and (where it moves) place, FPS times a second. The body's own turn goes on the root bone.
function bakeMove(M, m) {
  const B = Object.values(M.bones), n = Math.round(m.len * FPS), out = B.map(() => ({ q: [], p: [], s: [] })), back = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -64 * D2R), per = SIM / FPS, q = new THREE.Quaternion(), p = V3();
  const total = n * per, pre = m.loop ? total : 30;   // ears and tails settle first
  for (let i = -pre; i <= total; i++) {
    const t = m.loop ? ((i / SIM) % m.len + m.len) % m.len : Math.max(0, i / SIM); applyPose(M, poseAt(m, i === total && m.loop ? 0 : t), 1, { x: 0, y: 0, z: 0 });
    M.group.quaternion.premultiply(back); M.group.position.applyQuaternion(back); M.group.updateMatrixWorld(true); stepSprings(M, 0);
    if (i < 0 || i % per) continue;
    const rs = M.bones.root.scale;
    B.forEach((b, k) => { if (b === M.bones.root) { q.copy(M.group.quaternion).multiply(b.quaternion); p.copy(M.group.position).divideScalar(M.S.scale); out[k].q.push(...q.toArray()); out[k].p.push(...p.toArray()); out[k].s.push(...rs.toArray()); } else { out[k].q.push(...b.quaternion.toArray()); out[k].p.push(...b.position.toArray()); out[k].s.push(...b.scale.toArray()); } });
  }
  // how far one round of steps carries the body: twice what a foot travels under it
  let lo = 1e9, hi = -1e9; if (m.stride) for (let i = 0; i < 48; i++) { applyPose(M, m.f(i / 48 * m.len), 1, { x: 0, y: 0, z: 0 }); M.group.quaternion.premultiply(back); M.group.updateMatrixWorld(true); const z = M.bones.shinL.localToWorld(V3(0, -M.S.leg / 2, 0)).z / M.S.scale; lo = Math.min(lo, z); hi = Math.max(hi, z); }
  return { len: m.len, loop: m.loop ? 1 : 0, stride: m.stride ? +((hi - lo) * 2).toFixed(3) : 0, tracks: out };
}
const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
function bakeBoss(id) {
  const def = ROSTER.find(r => r.id === id), M = buildPlush(def, def.vars[0].c, false, 0), B = Object.values(M.bones); M.group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromBufferAttribute(M.meshes.skin.geometry.attributes.position), meshes = {};
  for (const k in M.meshes) { const g = M.meshes[k].geometry, o = {}; for (const a in g.attributes) o[a] = { size: g.attributes[a].itemSize, type: g.attributes[a].array.constructor.name, data: b64(g.attributes[a].array) }; meshes[k] = { attrs: o, index: { type: g.index.array.constructor.name, data: b64(g.index.array) }, verts: g.attributes.position.count, tris: g.index.count / 3 }; }
  const bones = B.map(b => ({ name: b.name, parent: b.parent.isBone ? B.indexOf(b.parent) : -1, p: b.rest.toArray(), bind: b.bind.toArray() }));
  const moves = {}, list = giantMoves(def); for (const k in list) moves[k] = bakeMove(M, list[k]);
  const legK = M.S.leg;
  return { id, name: def.name, S: { ...M.S }, scale: M.S.scale, height: box.max.y, leg: legK, hit: HIT, fps: FPS, bones, meshes, moves };
}
