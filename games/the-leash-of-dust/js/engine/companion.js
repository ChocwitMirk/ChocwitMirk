// Mind of a companion: she explores, waits, worries and asks to be loved. The body is in actors/quadruped.js.
import { THREE } from './world.js';
import * as A from './audio.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), R = (a, b) => a + Math.random() * (b - a);
export class Companion {
  constructor(g, dog, name) { this.g = g; this.dog = dog; this.name = name; this.mode = 'stay'; this.goal = null; this.t = 0; this.idle = 0; this.stuck = 0; this.ghost = 0; this.speed = 0; this.surface = 'stone'; this.voice = 1; this.breath = 0; dog.onStep = (l, v) => { if (dog.group.visible) A.play('paw', this.surface, [l.foot.x, .02, l.foot.z]); }; }
  // turning has weight: it builds and settles instead of switching on
  swing(dt, want) { const d = this.dog; this.yr = (this.yr || 0) + (want - (this.yr || 0)) * (1 - Math.exp(-dt * 7)); d.turn = this.yr; d.yaw += this.yr * dt; }
  at() { return this.dog.pos; }
  // --- orders a chapter can give ---
  stay(o = {}) { this.mode = 'stay'; this.goal = null; this.pose = o.pose || null; this.watch = o.watch ?? true; this.face = o.face; }
  follow() { this.mode = 'follow'; this.goal = null; this.pose = null; this.next = 3; }
  goTo(x, z, o = {}) { this.mode = 'go'; this.goal = { x, z }; this.o = o; this.pose = null; this.arrived = false; return this; }
  reach() { this.answer = 2.2; }
  bark(v = 1) { const m = this.dog.mouthPos; A.play('bark', [m.x, m.y, m.z], v, this.voice); this.dog.want.mouth = 1; this.mt = .35; }
  whine() { const m = this.dog.mouthPos; A.play('whine', [m.x, m.y, m.z]); }
  pathStep(tx, tz) { const D = this.dog.pos, pl = this.g.level.plan; if (!pl) return [tx, tz]; if (pl.vis(D.x, D.z, tx, tz) || this.ghost > 0) return [tx, tz]; const p = pl.path(D.x, D.z, tx, tz); if (!p) return null; let best = p[0]; for (const q of p.slice(0, 7)) { if (pl.vis(D.x, D.z, q[0], q[1])) best = q; else break; } return best || [tx, tz]; }
  move(dt, tx, tz, top, stop = .25) {
    const d = this.dog, D = d.pos, far = Math.hypot(tx - D.x, tz - D.z); let sp = 0; if (far > stop) { const s = this.pathStep(tx, tz); if (s) { let a = Math.atan2(s[0] - D.x, s[1] - D.z) + (this.side || 0); const da = wrap(a - d.yaw), tr = clamp(da * 5, -4.2, 4.2); this.swing(dt, tr); sp = top * clamp(1.15 - Math.abs(da) * .75, .12, 1) * clamp((far - stop) / 1 + .25, .25, 1); this.blocked = false; } else { this.blocked = true; this.swing(dt, 0); } } else if (!this.facing) this.swing(dt, 0); this.facing = false;
    { const ac = clamp((sp - d.vel) * 5, -6.5, 4.2); this.ac = (this.ac || 0) + (ac - (this.ac || 0)) * (1 - Math.exp(-dt * 12)); d.vel = Math.max(0, d.vel + this.ac * dt); } if (d.vel < .03 && !sp) d.vel = 0; const ox = D.x, oz = D.z; D.x += Math.sin(d.yaw) * d.vel * dt; D.z += Math.cos(d.yaw) * d.vel * dt; const pl = this.g.level.plan; if (pl && this.ghost <= 0) { pl.collide(D, .22, .7); const n = { x: D.x + Math.sin(d.yaw) * (d.S.nose || .46), z: D.z + Math.cos(d.yaw) * (d.S.nose || .46) }, nx = n.x, nz = n.z; pl.collide(n, .10, .7); D.x += (n.x - nx) * .5; D.z += (n.z - nz) * .5; } // her nose is solid too
    const moved = Math.hypot(D.x - ox, D.z - oz);
    if (sp > .2 && moved < sp * dt * .25) this.stuck += dt; else this.stuck = Math.max(0, this.stuck - dt * 2); this.side = this.stuck > .35 ? (Math.floor(this.t / 1.1) % 2 ? 1.1 : -1.1) : 0; if (this.stuck > 2.2) { this.ghost = .9; this.stuck = 0; } this.ghost -= dt; return far <= stop;
  }
  tick(dt) {
    const g = this.g, d = this.dog, P = g.P, D = d.pos, w = d.want; if (!d.group.visible) return; this.t += dt; if (this.mt > 0 && (this.mt -= dt) <= 0) w.mouth = this.hold ? .25 : 0; const eye = new THREE.Vector3(P.x, P.eye, P.z), dist = Math.hypot(P.x - D.x, P.z - D.z); this.idle = Math.hypot(P.vx, P.vz) < .1 ? this.idle + dt : 0; let sit = 0, lie = 0, sniff = 0, wag = .22, look = eye, alert = 0, pant = 0;
    if (this.answer > 0) { this.answer -= dt; alert = 1; wag = .9; look = eye; }
    if (this.mode === 'stay') { this.move(dt, D.x, D.z, 0); const p = this.pose; sit = p === 'sit' ? 1 : 0; lie = p === 'lie' ? 1 : 0; sniff = p === 'sniff' ? 1 : 0; if (!this.watch) look = null; if (this.face !== undefined) { this.facing = true; this.swing(dt, clamp(wrap(this.face - d.yaw) * 3, -2, 2)); } if (dist < 2) wag = .55; }
    else if (this.mode === 'go') { const o = this.o, there = this.move(dt, this.goal.x, this.goal.z, o.speed || 2.6, o.stop || .3); if (there && !this.arrived) { this.arrived = true; o.then?.(); } if (there && this.mode === 'go') { if (o.face !== undefined) { this.facing = true; this.swing(dt, clamp(wrap(o.face - d.yaw) * 3, -2.4, 2.4)); } sit = o.pose === 'sit' ? 1 : 0; sniff = o.pose === 'sniff' ? 1 : 0; alert = o.alert ? 1 : 0; } else if (dist > 2) look = null; pant = there ? 0 : .5; if (o.look) look = o.look; if (this.blocked) sit = 1; }
    else if (this.mode === 'follow') {
      const poi = this.poi; if (poi) { const there = this.move(dt, poi.x, poi.z, 1.25, .45); sniff = there ? 1 : 0; look = there ? null : look; if (there) { this.poiT -= dt; if (Math.random() < dt * 1.1) A.play('sniff', [d.mouthPos.x, .1, d.mouthPos.z]); } if (this.poiT < 0 || dist > 5.5) { this.poi = null; this.next = R(5, 10); } }
      else if (dist > 2.6 || (this.going && dist > 1.5)) { this.going = true; this.move(dt, P.x, P.z, dist > 4.5 ? 3.9 : clamp(Math.hypot(P.vx, P.vz) * 1.1, 1.25, 3.6), 1.4); pant = dist > 4.5 ? .6 : 0; }
      else { this.going = false; this.move(dt, D.x, D.z, 0); if (this.idle > 5) { sit = 1; const a = clamp(wrap(Math.atan2(P.x - D.x, P.z - D.z) - d.yaw) * 2, -1.6, 1.6); if (Math.abs(a) > .3) { this.facing = true; this.swing(dt, a); } wag = .45; } if (dist < .55) { D.x -= (P.x - D.x) * dt * 1.2; D.z -= (P.z - D.z) * dt * 1.2; } this.next -= dt; const L = g.level.interest || []; if (this.next < 0 && L.length) { const q = L.filter(i => Math.hypot(i[0] - P.x, i[1] - P.z) < 4.5 && Math.hypot(i[0] - D.x, i[1] - D.z) > .8); if (q.length) { const c = q[Math.random() * q.length | 0]; this.poi = { x: c[0], z: c[1] }; this.poiT = R(1.6, 3.4); } this.next = R(4, 8); } }
      if (dist > 11 && !this.g.sees(D.x, .5, D.z) && this.blocked !== true) { const q = g.level.plan?.path(P.x, P.z, D.x, D.z); if (q && q.length > 7) d.place(q[5][0], q[5][1], Math.atan2(P.x - q[5][0], P.z - q[5][1])); } }
    if (this.petting) { sit = Math.max(sit, .0); wag = .95; look = eye; alert = 0; w.eyes = .55; w.ears = .8; pant = .25; this.move(dt, D.x, D.z, 0); } else { w.eyes = 0; w.ears = this.fear ? 1 : 0; } if (this.fear) { w.tuck = this.fear; wag = 0; } else w.tuck = 0;
    if (this.mode !== 'puppet') Object.assign(w, { sit, lie, sniff, wag, look, alert, pant, chin: 0 }); if (pant > .2 || this.near) { this.breath -= dt; if (this.breath < 0) { this.breath = pant > .2 ? .42 : 2.4; A.play(pant > .2 ? 'pant' : 'sigh', [d.mouthPos.x, d.mouthPos.y, d.mouthPos.z]); } } const far = dist > 5.5 ? 4 : dist > 2.4 ? 2 : 1, skip = Math.max(far, g.lens.auto < .75 ? 2 : 1); d.shells.forEach((m, i) => { m.visible = i % skip === 0; }); d.update(dt); if (g.level.plan && (this.ls = (this.ls || 0) - dt) < 0) { this.ls = .08; g.light(D.x, .55, D.z, d.u); }
  }
}
