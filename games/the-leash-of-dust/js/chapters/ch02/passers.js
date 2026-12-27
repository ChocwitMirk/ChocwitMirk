// The street is nearly empty. Now and then someone comes round a corner, passes, and is gone: there is more city than you can see.
import { Walker } from '../../actors/walker.js';
import { PASSERSBY } from '../../actors/roster.js';
import * as A from '../../engine/audio.js';
const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
// every way in or out is out of sight: round a corner of the cross streets, or the end of the alley
const NEAR = [
  [[-9, -3.6], [6.6, -3.4], [7.7, 0], [7.7, 13], [6.3, 16.2], [1.0, 17.5]],
  [[28, -3.6], [13.4, -3.4], [12.5, 0], [12.5, 15], [9.4, 18.6], [6.2, 17.7], [1.0, 17.5]],
  [[-9, -3.2], [6.4, -3.2], [7.7, 0], [7.7, 12], [12.4, 16], [12.4, 41], [11.7, 44], [12.4, 47], [12.4, 57]],
];
const FAR = [[[-9, -4.6], [28, -4.2]], [[-9, 63.6], [28, 64.2]]]; // only crossing the end of the street
export class Passers {
  constructor(g) { this.g = g; this.out = []; this.kept = {}; this.on = true; this.wait = [5, 14]; this.last = ''; this.next = null; }
  // one person is made ready ahead of time, so nobody is waited for
  warm() { if (this.next) return this.next; const q = Math.random(), pool = PASSERSBY.filter(k => k !== this.last && !this.out.some(f => f.who === k)), who = q < .18 ? 'police' : q < .34 ? 'rick' : pick(pool); if (who === this.last || this.out.some(f => f.who === who)) return this.warm(); return this.next = Promise.resolve(this.kept[who] || Walker.load(who).then(w => { w.who = who; w.onStep = q => A.play('step', 'stone', false, [q.pos.x, 0, q.pos.z]); return this.kept[who] = w; })).then(w => { this.ready = w; }).catch(e => { console.warn(who, e); this.next = null; }); }
  hide(f) { f.group.visible = false; f.group.removeFromParent(); this.out = this.out.filter(q => q !== f); }
  clear() { for (const f of [...this.out]) this.hide(f); }
  reset(L) { this.clear(); this.L = L; this.wait = [5, 14]; }
  sees(p, r = 0) { const P = this.g.P, d = Math.hypot(p[0] - P.x, p[1] - P.z); return d < r || this.g.sees(p[0], 1.2, p[1], .5); }
  send(slot) {
    const w = this.ready; if (!w || this.out.includes(w)) { this.warm(); return false; } let way = [...pick(slot ? FAR : NEAR)]; if (Math.random() < .5) way.reverse(); if (this.sees(way[0], 7)) { way.reverse(); if (this.sees(way[0], 7)) return false; }
    this.ready = this.next = null; this.last = w.who; w.slot = slot; w.way = way; w.leg = 1; w.look = null; w.hold = false; w.place(way[0][0], way[0][1], Math.atan2(way[1][0] - way[0][0], way[1][1] - way[0][1])); w.goTo(...way[1], { stop: .5 }); w.group.visible = true; this.L.group.add(w.group); this.out.push(w); this.L.plan.sample(w.pos.x, 1.2, w.pos.z, w.u); this.warm(); return true;
  }
  update(dt) {
    const g = this.g, P = g.P; for (const s of [0, 1]) if (this.on && !this.out.some(f => f.slot === s) && (this.wait[s] -= dt) < 0) this.wait[s] = this.send(s) ? (s ? R(22, 45) : R(12, 28)) : 1.5;
    for (const f of [...this.out]) {
      // they stop for whoever is in the way, and look up as you pass
      const sx = Math.sin(f.yaw), sz = Math.cos(f.yaw), ahead = (x, z) => { const a = x - f.pos.x, b = z - f.pos.z, d = a * sx + b * sz; return d > 0 && d < 1.25 && Math.abs(a * sz - b * sx) < .55; }, d = Math.hypot(P.x - f.pos.x, P.z - f.pos.z);
      f.hold = ahead(P.x, P.z) || g.dogs.some(q => q.dog.group.visible && ahead(q.dog.pos.x, q.dog.pos.z)); f.look = d < (f.who === 'police' ? 9 : 4.2) ? { x: P.x, y: P.eye, z: P.z } : null;
      const seen = this.sees([f.pos.x, f.pos.z], 6); if (f.arrived) { if (f.leg < f.way.length - 1) f.goTo(...f.way[++f.leg], { stop: f.leg === f.way.length - 1 ? .2 : .5 }); else if (!seen) { this.hide(f); continue; } else { f.way = [...f.way].reverse(); f.leg = 1; f.goTo(...f.way[1], { stop: .5 }); } } // nobody ever vanishes while you are looking
      if (!this.on && !seen) { this.hide(f); continue; } f.update(dt);
    }
  }
}
