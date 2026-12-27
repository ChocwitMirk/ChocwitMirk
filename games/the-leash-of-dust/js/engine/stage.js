// Stage directions, shared by the chapters: who speaks, who walks where, what they hold, and the ache that comes and goes.
import { THREE } from './world.js';
import { opt } from './save.js';
import * as A from './audio.js';
import * as Pad from './pad.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), PI = Math.PI;
// Someone walking with you. They go by the way you are walking, never by where you look; when you stop they stop, turn to you and stay put.
// ahead, gap: metres in front and to the side. x0, x1: how far out they may go
export function beside(g, w, { ahead = 1.25, gap = 1.05, x0 = -1e9, x1 = 1e9 } = {}) {
  const P = g.P, you = { get x() { return P.x; }, get y() { return P.y + P.eye; }, get z() { return P.z; } }; let on = false, move = 0, rest = 0, hx = Math.sin(w.yaw), hz = Math.cos(w.yaw), side = 0, tx = w.pos.x, tz = w.pos.z; w.goal = null; w.arrived = true;
  return dt => {
    const sp = Math.hypot(P.vx, P.vz), dx = P.x - w.pos.x, dz = P.z - w.pos.z, d = Math.hypot(dx, dz) || 1; if (sp > .55) { move += dt; rest = 0; } else { rest += dt; if (rest > .25) move = 0; }
    if (!on && (d > 3.4 || (move > .8 && d > 1.7) || move > 1.6)) { on = true; side = 0; if (sp > .55) { hx = P.vx / sp; hz = P.vz / sp; } else { hx = dx / d; hz = dz / d; } } if (on && rest > .4 && d < 3.0) { on = false; w.goal = null; w.arrived = true; }
    if (!on) { const a = Math.atan2(dx, dz); if (w.face === undefined || Math.abs(wrap(a - w.face)) > .5) w.face = a; w.look = you; return; }
    if (sp > .55) { const k = 1 - Math.exp(-dt * 1.3), nx = hx + (P.vx / sp - hx) * k, nz = hz + (P.vz / sp - hz) * k, l = Math.hypot(nx, nz); if (l > .2) { hx = nx / l; hz = nz / l; } else side = 0; }
    const lat = (w.pos.x - P.x) * hz - (w.pos.z - P.z) * hx; if (!side) side = lat >= 0 ? 1 : -1; let X = P.x + hx * ahead + hz * side * gap; if (X > x1 || X < x0) { side = -side; X = clamp(P.x + hx * ahead + hz * side * gap, x0, x1); } const Z = P.z + hz * ahead - hx * side * gap, q = Math.hypot(X - w.pos.x, Z - w.pos.z); w.face = undefined; w.look = d < 3 && Math.sin(g.T * .7) > .2 ? you : null;
    if (Math.hypot(X - tx, Z - tz) > .12) { tx = X; tz = Z; } if (q > .45) w.goTo(tx, tz, { speed: clamp(sp * .95 + (q - .4) * .75, .7, 3.0), stop: .3 }); else if (sp > .55) w.goTo(w.pos.x + hx * 1.4, w.pos.z + hz * 1.4, { speed: sp * .94, stop: .2 }); };
}
// cast: { m: walker }, names: { m: 'MILO' }, light: { m: [times, add] }
export function stage(g, L, { cast, names, light = {}, surface = 'stone' }) {
  const P = g.P, all = Object.values(cast), still = opt.motion ? 1 : .3, held = []; let lt = 0;
  for (const w of all) { L.group.add(w.group); Object.assign(w, { look: null, lean: 0, talk: 0, face: undefined, hold: false, stairs: null, hand: { L: null, R: null } }); w.hw.L = w.hw.R = 0; w.group.visible = true; w.step0 ||= w.onStep; w.onStep = q => { if (q.group.visible) A.play('step', surface, false, [q.pos.x, q.pos.y, q.pos.z]); }; }
  const S = {
    you: { get x() { return P.x; }, get y() { return P.y + P.eye; }, get z() { return P.z; } },
    eyes: w => ({ get x() { return w.pos.x; }, get y() { return w.headPos.y; }, get z() { return w.pos.z; } }),
    face: (x, z, tx = P.x, tz = P.z) => Math.atan2(tx - x, tz - z),
    lightAll() { for (const k in cast) if (cast[k].group.visible) cast[k].light(L, ...(light[k] || [1, 0])); for (const h of held) { const p = L.planAt ? L.planAt(h.m.position.y) : L.plan; h.m.userData.u && p.sample(h.m.position.x, h.m.position.y, h.m.position.z, h.m.userData.u); } },
    tick(dt) { for (const w of all) if (w.group.visible) w.update(dt); if ((lt -= dt) < 0) { lt = .2; S.lightAll(); } },
    // put something in someone's hands (see `carry` in walker.js), and take it out again
    carry(m, w, o) { S.drop(m); held.push({ m, w }); return w.carry(m, o); }, drop(m) { const i = held.findIndex(h => h.m === m); if (i >= 0) { const w = held[i].w; if (w.load?.m === m) w.release(); held.splice(i, 1); } },
    // help the eye find someone, but only when she is looking somewhere else
    find(w, d = 1.5) { const yaw = Math.atan2(-(w.pos.x - P.x), -(w.pos.z - P.z)), off = Math.abs(wrap(yaw - P.yaw)); if (off < .52 && Math.abs(P.pitch) < .5 || P.lock || g.grab) return; const h = V(), hd = () => w.bones[w.head].getWorldPosition(h), q = g.turnTo = { get x() { return hd().x; }, get y() { return Math.min(w.headPos.y - .06, P.y + P.eye + .42); }, get z() { return hd().z; } }; g.turnRate = 1.7; g.wait(d).then(() => { if (g.turnTo === q) g.turnTo = null; }); },
    say(who, text, d = 2.4) { const w = cast[who]; if (w && P.seat) S.find(w); if (w) w.talk = .5 + text.length * .050; g.say.sub(names[who] || '', text, d); },
    // lines: [who, words]. A line with no words marks something that happens: acts[name]
    async tell(lines, acts = {}) { for (const [who, text] of lines) { if (!text) { await acts[who]?.(); continue; } S.say(who, text); await g.wait(.4); await g.say.spoken(); await g.wait(.3); } },
    async walk(w, pts, o = {}) { for (let i = 0; i < pts.length; i++) { const last = i === pts.length - 1; w.face = undefined; w.goTo(pts[i][0], pts[i][1], { speed: o.speed || w.pace, stop: last ? o.stop ?? .10 : .32, face: last ? o.face : undefined, via: !last }); await g.until(() => w.arrived, 14); } if (o.face !== undefined) w.face = o.face; },
    free(w) { w.release(); w.hand.L = w.hand.R = null; }, cross(w) { w.rest(); }, clasp(w) { w.fold2(); },
    // a pulse of pain or strangeness: k is how strong, d how long
    throb(k, d = 2.4) { A.play('heart', .5 + .5 * k); Pad.rumble(.2 * k, .1 * k, 160); return g.tween(d, (e, u) => { const q = Math.sin(u * PI); g.fx.wob = .30 * k * q * still; g.fx.ghost = (.06 + .34 * k * q) * still; g.bond.hurt = Math.max(g.bond.hurt || 0, .30 * k * q); A.muffle(.50 * k * q, .1); A.mix({ ring: .006 * k * q }, .1); }); },
    beside: (w, o) => beside(g, w, o),
    // sit her down somewhere and get her up again
    async seat(x, z, yaw, eye, d = 1.6, pitch = -.06) { P.seat = true; P.slow = 0; P.lock = 1; const a = { x: P.x, z: P.z, y: P.yaw, p: P.pitch, r: P.roll }, dy = wrap(yaw - a.y); g.eyeAt = eye; g.eyeRate = 2.6; await g.tween(d, k => { P.x = lerp(a.x, x, k); P.z = lerp(a.z, z, k); P.yaw = a.y + dy * k; P.pitch = lerp(a.p, pitch, k); P.roll = a.r * (1 - k); }); g.eyeRate = 7; P.lock = 0; },
    async stand(x, z, d = 1.2) { P.lock = 1; g.eyeAt = null; g.eyeRate = 3.4; const a = { x: P.x, z: P.z }; await g.tween(d, k => { P.x = lerp(a.x, x, k); P.z = lerp(a.z, z, k); }); g.eyeRate = 7; P.seat = false; P.slow = 1; P.lock = 0; },
    end() { for (const w of all) { w.sit = w.kneel = w.sk = w.kk = 0; w.stairs = null; if (w.step0) w.onStep = w.step0; w.group.removeFromParent(); } held.length = 0; },
  }; return S;
}
