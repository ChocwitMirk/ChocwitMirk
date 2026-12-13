// Freeflow combat controller: intent-based targeting, attack movement, timed impacts, input buffering,
// counters (single/double/triple), evades, stuns, launches + aerial juggles, takedowns, combo + milestones, elemental hooks.
(function () {
  const V = THREE.Vector3, CC = G.CFG.combat, S = G.Poses, P = G.P;
  const t1 = new V(), t2 = new V(), UP = new V(0, 1, 0);
  const ease = (x) => { x = G.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const easeIn = (x) => { x = G.clamp(x, 0, 1); return x * x * x; };

  // timing: dur = whole move, hit = impact frame (damage lands here, never on button press)
  const D = {
    jabL: { dur: 0.36, hit: 0.13, power: 1.0, dmg: 1 }, crossR: { dur: 0.4, hit: 0.15, power: 1.2, dmg: 1 },
    hookL: { dur: 0.42, hit: 0.17, power: 1.35, dmg: 1 }, uppercutR: { dur: 0.46, hit: 0.2, power: 1.6, dmg: 1.2 },
    kickR: { dur: 0.46, hit: 0.19, power: 1.8, dmg: 1.2, contact: 1.4, kick: true }, roundL: { dur: 0.5, hit: 0.22, power: 2.0, dmg: 1.3, contact: 1.45, kick: true },
    spinR: { dur: 0.56, hit: 0.27, power: 2.3, dmg: 1.4, contact: 1.45, spin: true, kick: true }, elbowR: { dur: 0.38, hit: 0.14, power: 1.3, dmg: 1, contact: 1.0 },
    kneeL: { dur: 0.42, hit: 0.16, power: 1.5, dmg: 1.1, contact: 0.95, kick: true }, heavyR: { dur: 0.62, hit: 0.28, power: 2.8, dmg: 1.6 },
    lungeR: { dur: 0.55, hit: 0.26, power: 1.9, dmg: 1.2, maxSpeed: 30 },
    flyPunch: { dur: 1.1, homing: true, power: 3, dmg: 2 },
    airL: { dur: 0.34, hit: 0.13, power: 1, dmg: 1, aerial: true }, airR: { dur: 0.34, hit: 0.13, power: 1, dmg: 1, aerial: true },
    airKickR: { dur: 0.4, hit: 0.16, power: 1.5, dmg: 1.2, aerial: true, kick: true, contact: 1.5 }, airSpinL: { dur: 0.5, hit: 0.24, power: 1.9, dmg: 1.4, aerial: true, kick: true, contact: 1.55, spin: true },
    spike: { dur: 0.52, hit: 0.22, power: 3, dmg: 2, aerial: true, spike: true, kick: true, contact: 1.5 },
    launch: { dur: 0.5, hit: 0.2, power: 2, dmg: 1, launch: true, anim: 'uppercutR', maxSpeed: 26 },
    beatL: { dur: 0.2, hit: 0.07, power: 0.7, dmg: 1, beat: true, anim: 'jabL' }, beatR: { dur: 0.2, hit: 0.07, power: 0.7, dmg: 1, beat: true, anim: 'crossR' },
    special: { dur: 0.85, hit: 0.36, power: 6, dmg: 99, special: true, anim: 'uppercutR', maxSpeed: 40 },
  };
  const CLOSE_NEAR = ['jabL', 'crossR', 'elbowR', 'hookL', 'kneeL', 'crossR', 'uppercutR'];
  const AIR = ['airL', 'airKickR', 'airR', 'airSpinL']; // aerial string: punch, snap kick, punch, spinning roundhouse... then the axe-kick spike
  const CLOSE_FAR = ['crossR', 'kickR', 'hookL', 'roundL', 'crossR', 'spinR', 'heavyR'];

  // ---- elemental hooks: each element can modify any hit ----
  G.Elements = {
    order: ['none', 'wind', 'fire'],
    none: { name: 'No magic', col: [1, 0.85, 0.55], ring: 0xffe2b0 },
    wind: { name: 'Blizzard', col: [0.7, 0.88, 1], ring: 0xcfe8ff, onHit(h) { h.power *= 1.12; } },
    fire: { name: 'Yule Log Fire (preview)', col: [1, 0.45, 0.12], ring: 0xff8a3c, onHit(h) { h.dmg *= 1.15; },
      fx(pos, dir) { for (let i = 0; i < 14; i++) G.fx.glow.emit(pos.x, pos.y, pos.z, dir.x * 4 + G.rand(-2, 2), G.rand(1, 4), dir.z * 4 + G.rand(-2, 2), G.rand(0.2, 0.5), 0.8, 0.2, 1, G.rand(0.3, 0.6), 0.08, 0.9, 2, -3); } },
  };

  class AttackAction {
    constructor(c, name, e, def) {
      this.c = c; this.p = c.p; this.kind = def.special ? 'special' : 'attack'; this.name = name; this.def = def; this.e = e;
      this.t = 0; this.hitDone = false; this.done = false; this.lockMove = true; this.rate = 32; this.anim = 'attack';
      this.poses = S.ATK[def.anim || name] || S.ATK.crossR; this.mul = c.speedMul();
      const p = this.p;
      if (def.homing || def.aerial || e.airborne || e.flying) { if ((e.airborne || p.airborne || (e.flying && e.center.y - p.center.y > 1.5)) && p.mode !== 'flight' && p.energy > 0.5) { p.mode = 'flight'; c.combatFlight = true; } }
      this.gravity = !(def.homing || def.aerial || p.mode === 'flight');
      this.base = p.mode === 'flight' ? S.HOVER : S.GUARD;
      if (def.homing) { this.bodyFly = p.mode === 'flight' ? 0.85 : 0.45; this.flyDir = new V(); this.speed = Math.max(45, p.speed); }
      this.hitTime = def.hit || 0;
      this.spinAxis = UP; this.spin = 0;
    }
    get chainable() { return this.hitDone && this.t >= this.hitTime + 0.05; }
    get iframes() { return this.def.special; }
    update(dt) {
      if (this.done) return;
      const p = this.p, e = this.e, def = this.def;
      this.t += dt * this.mul;
      const to = t1.subVectors(e.center, p.center), dist = to.length(), hd = Math.hypot(to.x, to.z) || 1;
      const contact = (def.contact || CC.contact) * (e.size || 1);
      p.yaw = G.dampAngle(p.yaw, Math.atan2(to.x, to.z), 26, dt);
      if (!this.hitDone) {
        if (def.homing) {
          this.speed = Math.min(this.speed + 140 * dt, Math.max(90, this.speed));
          this.flyDir.copy(to).divideScalar(dist || 1);
          p.vel.copy(this.flyDir).multiplyScalar(this.speed);
          if (p.mode !== 'flight') p.vel.y = 0;
          if (dist <= contact + 0.5) this.strike(dist, contact); else if (this.t > 1.2) { this.hitDone = true; this.hitTime = this.t; this.c.miss(); this.done = true; }
        } else {
          const tl = Math.max(0.03, def.hit - this.t), remain = Math.max(0, dist - contact);
          const s = Math.min(remain / tl, def.maxSpeed || 15);
          p.vel.x = (to.x / hd) * s; p.vel.z = (to.z / hd) * s;
          if (p.mode === 'flight') p.vel.y = G.clamp(to.y / tl, -25, 25);
          if (this.t >= def.hit) this.strike(dist, contact);
        }
      } else {
        p.vel.x = G.damp(p.vel.x, 0, 14, dt); p.vel.z = G.damp(p.vel.z, 0, 14, dt);
        if (p.mode === 'flight') p.vel.y = G.damp(p.vel.y, 0, 10, dt);
      }
      if (def.spin) this.spin = this.t < def.hit ? -Math.PI * 2 * ease(this.t / def.hit) : 0;
      if (this.t >= def.dur) this.end();
    }
    strike(dist, contact) {
      this.hitDone = true; this.hitTime = this.t;
      const e = this.e, dir = t2.set(e.pos.x - this.p.pos.x, 0, e.pos.z - this.p.pos.z).normalize();
      if (dist <= contact + 0.9 && e.alive) this.c.landHit(e, this.def, dir.clone());
      else this.c.miss();
      if (this.def.homing) this.p.vel.multiplyScalar(0.12);
    }
    end() {
      this.done = true; const p = this.p;
      if (this.def.homing && !this.e.airborne && p.pos.y - p.floor < 3 && p.mode === 'flight') p.mode = 'air';
    }
    pose(out) {
      const [W, X] = this.poses, def = this.def, t = this.t;
      if (!this.hitDone) {
        if (def.homing) { const d = this.p.center.distanceTo(this.e.center); P.blend(out, W, X, G.sstep(6, 2, d)); return; }
        const h = def.hit;
        P.blend(out, this.base, W, ease(t / (h * 0.55)));
        if (t > h * 0.55) P.blend(out, out, X, easeIn((t - h * 0.55) / (h * 0.45)) * 0.85 + 0.15 * ((t - h * 0.55) / (h * 0.45)));
      } else {
        const r = t - this.hitTime;
        if (r < 0.08) out.set(X); else P.blend(out, X, this.base, ease((r - 0.08) / Math.max(0.06, def.dur - this.hitTime - 0.08)));
      }
    }
  }

  // Grapple: grab a dazed (3 hits in a row) or blocking enemy, then pick a move while you hold them.
  //   Strike = knees (3rd is a Spartan kick) · Grab again = Candy Cane Slam · Dodge (+direction) = Sleigh Toss · Stun = Silent Night throat lift
  // The held enemy is pinned to Santa's actual hand bones every frame, so they move with the mocap.
  G.GRAB = { slamFrom: 0.35, slamSpeed: 1.75, slamHit: 0.86, tossFrom: 2.3, tossSpeed: 1.35, tossRel: 0.72 };
  const ss = (a, b, x) => { x = G.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  class GrabAction {
    constructor(c, e) {
      Object.assign(this, { c, p: c.p, e, kind: 'grab', t: 0, done: false, lockMove: true, gravity: true, rate: 22, anim: 'grab', move: null, mt: 0, knees: 0, kneeT: 9, hitDone: false, phase: 0 });
      const p = this.p; p.yaw = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); p.vel.set(0, p.vel.y, 0);
      e.setState('grabbed'); e.heldTilt = 0; e.vel.set(0, 0, 0); e.grabPose = this.flail = new Float32Array(P.N);
      this.tossDir = new V(); this.h = new V(); this.f = new V();
      G.Audio.whoosh(1.1); G.Audio.punch(0.8); G.camRig.shake(0.08); G.hitstop(0.05); c.lastEngage = G.now;
      G.UI.grabMenu(true); G.Tut && G.Tut.ev('grab');
    }
    get chainable() { return this.done; }
    get iframes() { return this.move === 'slam' || this.move === 'toss'; }
    input(I) {
      if (this.move) return;
      if (I.pressed.counter) { this.release(); this.c.startCounter(); return; }
      if (I.pressed.attack) { this.knee(); return; }
      if (I.pressed.launch) return this.go('slam');
      if (I.swipe) { // phones: flick the screen to throw them that way
        const cr = G.camRig, d = t1.set(cr.rightFlat.x * I.swipe.x - cr.fwdFlat.x * I.swipe.y, 0, cr.rightFlat.z * I.swipe.x - cr.fwdFlat.z * I.swipe.y).normalize().clone();
        this.tossAt = this.aimToss(d); this.tossDir.copy(this.tossAt ? t1.subVectors(this.tossAt.pos, this.p.pos).setY(0).normalize() : d); return this.go('toss');
      }
      if (I.pressed.dodge) { const d = this.c.inputDir(I); this.tossAt = this.aimToss(d); this.tossDir.copy(this.tossAt ? t1.subVectors(this.tossAt.pos, this.p.pos) : d || t1.set(Math.sin(this.p.yaw), 0, Math.cos(this.p.yaw))).setY(0).normalize(); return this.go('toss'); }
      if (I.pressed.stun) return this.go('choke');
    }
    go(m) {
      this.move = m; this.mt = 0; this.hitDone = false; this.phase++; G.UI.grabMenu(false); G.Tut && G.Tut.ev('gmove');
      G.Audio.whoosh(m === 'choke' ? 0.6 : 1.6);
    }
    aimToss(d) { // the nearest other enemy (in the pushed direction, if any) gets a flying elf to the face
      const p = this.p; let best = null, bs = 1e9;
      for (const o of G.director.enemies) {
        if (o === this.e || !o.active || !o.alive || o.airborne || o.flying || o.sleeping) continue;
        const v = t2.subVectors(o.pos, p.pos).setY(0), dist = v.length(); if (dist > 18 || dist < 1) continue; v.divideScalar(dist);
        if (d && v.dot(d) < 0.95) continue; // aimed throws only snap to an enemy within ~18° of where you pointed const s = dist - (d ? v.dot(d) * 6 : 0); if (s < bs) { bs = s; best = o; }
      }
      return best;
    }
    knee() { if (this.kneeT < 0.24 || this.knees >= 3) return; this.kneeT = 0; this.knees++; this.kneeHit = false; this.phase++; this.c.lastEngage = G.now; }
    release(state = 'hit') { const e = this.e; if (e.state === 'grabbed') { e.heldTilt = 0; e.pos.y = this.p.world.floorAt(e.pos.x, e.pos.z); e.setState(state); } this.done = true; G.UI.grabMenu(false); }
    // pin the enemy so that a point `up` above its feet sits at `at`
    pin(at, up, fwd = 0) {
      const e = this.e, p = this.p; e.pos.set(at.x + Math.sin(p.yaw) * fwd, at.y - up, at.z + Math.cos(p.yaw) * fwd);
      const fl = p.world.floorAt(e.pos.x, e.pos.z); if (e.pos.y < fl) e.pos.y = fl;
    }
    update(dt) {
      if (this.done) return;
      const p = this.p, e = this.e, c = this.c, w = p.world, hip = e.rig.hipH, sz = e.size; this.t += dt; this.kneeT += dt;
      p.vel.x = G.damp(p.vel.x, 0, 14, dt); p.vel.z = G.damp(p.vel.z, 0, 14, dt);
      if (e.state !== 'grabbed') { this.done = true; G.UI.grabMenu(false); return; }
      P.blend(this.flail, S.FLAIL1, S.FLAIL2, 0.5 + 0.5 * Math.sin(this.t * 14)); e.grabPose = this.flail;
      const H = p.handsPos(this.h);
      if (!this.move) {
        // holding them up by the collar in front of Santa; knees jolt them upward
        const k = this.kneeT < 0.3 ? Math.sin(G.clamp(this.kneeT / 0.25, 0, 1) * Math.PI) : 0;
        this.pin(H, hip + 0.66 * sz - k * 0.3, 0.3 * sz); e.yaw = p.yaw; e.heldTilt = 0.12 - k * 0.3; // in a choke hold: back to Santa's chest, feet kicking
        if (this.knees && !this.kneeHit && this.kneeT >= (this.knees >= 3 ? 0.16 : 0.12)) {
          this.kneeHit = true; e.hp -= this.knees >= 3 ? 1.2 : 0.7; c.addCombo(1, 'hit'); G.Audio.punch(this.knees >= 3 ? 2.4 : 1.4, 'kick'); G.camRig.shake(this.knees >= 3 ? 0.25 : 0.1); G.hitstop(this.knees >= 3 ? 0.08 : 0.04);
          G.fx.sparks(t1.copy(e.center), t2.set(Math.sin(p.yaw), 0.5, Math.cos(p.yaw)), 12, [1, 0.85, 0.5], 7);
          if (this.knees >= 3 || e.hp <= 0) { // the Spartan kick sends them flying
            const d = t2.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); this.release(); e.launch(d.clone(), 16, 5);
            G.UI.toast('Naughty Knees!', 'big'); c.lastEngage = G.now; return;
          }
        }
        if (this.t > 2.6) this.go('slam'); // hold too long and Santa slams them anyway
        return;
      }
      this.mt += dt; const m = this.mt, R = p.handPos(this.f);
      if (this.move === 'slam') { // grab by the scruff, raise them high, then hammer them into the snow
        const G0 = G.GRAB, up = ss(0.05, 0.4, m) * (1 - ss(G0.slamHit - 0.2, G0.slamHit, m));
        if (m < G0.slamHit) { this.pin(R, hip + 0.55 * sz * (1 - up), 0.15); e.heldTilt = up * 1.35; e.yaw = p.yaw + Math.PI; }
        else if (!this.hitDone) {
          this.hitDone = true; const at = e.pos.clone(); at.y = w.floorAt(at.x, at.z); e.pos.copy(at); e.heldTilt = 0;
          e.hp -= e.type.needsStun ? 4 : 3.5;
          if (e.hp <= 0) { // the finishing slam: they burst all over the snow
            G.XRay.tryFor('spine', e);
            e.gib(t2.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)).clone()); G.fx.groundShock(at, 9, 0.8); c.addCombo(3, 'hit'); G.UI.toast(G.SET.gore === false ? 'Candy Cane Slam!' : 'Naughty & Splattered!', 'boom');
            for (const o of G.director.enemies) if (o.active && o.alive && !o.airborne && !o.flying && o.pos.distanceTo(at) < 3.8 && !o.type.needsStun) { const d = t1.subVectors(o.pos, at).setY(0).normalize(); o.launch(d.clone(), 7, 7); o.hp -= 0.5; }
            this.done = true; return;
          }
          e.setState('knocked'); e.lieK = 1;
          G.fx.groundShock(at, 7, 0.6); G.fx.snowBurst(at, 1.8); G.Audio.impact(1); G.Audio.bodyFall(true); G.camRig.shake(0.55); G.hitstop(0.13);
          for (const o of G.director.enemies) if (o !== e && o.active && o.alive && !o.airborne && !o.flying && o.pos.distanceTo(at) < 3.8 && !o.type.needsStun) { const d = t2.subVectors(o.pos, at).setY(0).normalize(); o.launch(d.clone(), 7, 7); o.hp -= 0.5; }
          c.addCombo(2, 'hit'); G.UI.toast('Candy Cane Slam!', 'big');
          if (e.hp <= 0) e.defeat();
        }
        if (m > G0.slamHit + 0.45) this.done = true;
      } else if (this.move === 'toss') { // hoist them up over the shoulder and hurl them
        const G0 = G.GRAB;
        if (!this.hitDone) {
          p.yaw = G.dampAngle(p.yaw, Math.atan2(this.tossDir.x, this.tossDir.z), 6, dt);
          this.pin(H, hip + 0.45 * sz, 0.1); e.heldTilt = ss(0, 0.4, m) * 1.2; e.yaw = p.yaw + Math.PI;
        }
        if (m >= G0.tossRel && !this.hitDone) {
          this.hitDone = true; e.heldTilt = 0; e.setState('hit'); e.hp -= 1.5; e.launch(this.tossDir.clone(), 26, 7); e.thrown = 1.4; e.tossDir = this.tossDir.clone();
          const tg = this.tossAt; if (tg && tg.alive) { // aimed throw: a flat arc that lands on the target
            const to = t2.subVectors(tg.center, e.center), hd = Math.hypot(to.x, to.z), T = Math.max(0.25, hd / 30);
            e.vel.set(to.x / T, to.y / T + 13 * T, to.z / T); e.thrownAt = tg; }
          G.camRig.shake(0.3); G.Audio.whoosh(2.2); c.addCombo(1, 'hit'); G.UI.toast('Sleigh Toss!', 'big');
        }
        if (m > G0.tossRel + 0.5) this.done = true;
      } else if (this.move === 'choke') { // lifted by the throat in one hand until they go limp
        const lim = ss(0.9, 1.4, m);
        P.blend(this.flail, this.flail, S.LIMP, lim); P.blend(this.flail, S.LIMP, this.flail, 1 - lim);
        this.pin(H, hip + 0.7 * sz, 0.28 * sz); e.yaw = p.yaw; e.heldTilt = 0.2 + Math.sin(m * 18) * 0.06 * (1 - lim); // squeezing the choke hold until they go limp
        if (m > 1.5 && !this.hitDone) {
          this.hitDone = true; const big = e.type.needsStun;
          if (big) { e.hp -= 5; this.release('stunned'); e.stunT = 2.5; if (e.hp <= 0) e.defeat(); }
          else { e.heldTilt = 0; e.pos.y = w.floorAt(e.pos.x, e.pos.z); e.hp = 0; e.defeat(); }
          G.Audio.bodyFall(big); c.addCombo(2, 'hit'); G.UI.toast('Silent Night', 'big'); this.done = true;
        }
      }
    }
    pose(out) { // used by the procedural rig (custom heroes) and as the base the mocap retargets from
      const m = this.mt, mv = this.move, G0 = G.GRAB;
      if (!mv) { P.blend(out, S.GUARD, S.CHOKE, ease(this.t / 0.15)); if (this.kneeT < 0.3) P.blend(out, out, this.knees >= 3 ? S.ATK.kickR[1] : S.GRABKNEE, Math.sin(G.clamp(this.kneeT / 0.25, 0, 1) * Math.PI)); return; }
      if (mv === 'slam') { if (m < 0.45) P.blend(out, S.GRAB, S.LIFT, ease(m / 0.4)); else if (m < G0.slamHit) P.blend(out, S.LIFT, S.SLAMD, easeIn((m - 0.45) / (G0.slamHit - 0.45))); else P.blend(out, S.SLAMD, S.GUARD, ease((m - G0.slamHit - 0.15) / 0.3)); return; }
      if (mv === 'toss') { if (m < G0.tossRel - 0.2) P.blend(out, S.GRAB, S.LIFT, ease(m / 0.35)); else P.blend(out, S.LIFT, S.SLAMD, ease((m - G0.tossRel + 0.2) / 0.3)); return; }
      if (mv === 'choke') { out.set(S.CHOKE); out[G.J.spine * 3] -= Math.min(1, m / 0.4) * 0.2; out[52] -= Math.min(1, m / 0.4) * 0.08; } // leans back, squeezing
    }
  }

  class TimedAction { // generic helper for short non-attack actions
    constructor(c, o) { Object.assign(this, { c, p: c.p, t: 0, done: false, lockMove: true, gravity: true, rate: 28, anim: 'action' }, o); }
    get chainable() { return this.t >= (this.chainAt != null ? this.chainAt : this.dur); }
    update(dt) { if (this.done) return; this.t += dt; if (this.tick) this.tick(dt); if (this.t >= this.dur) { this.done = true; if (this.finish) this.finish(); } }
  }

  class DodgeAction extends TimedAction {
    constructor(c, dir) {
      const p = c.p, f = t1.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
      const d = dir ? dir.clone() : f.clone().negate();
      const air = p.mode === 'flight';
      const fwd = d.dot(f), side = d.x * Math.cos(p.yaw) - d.z * Math.sin(p.yaw);
      const sprinting = Math.hypot(p.vel.x, p.vel.z) > 7;
      const type = air ? 'air' : (fwd > 0.6 || sprinting) ? 'roll' : fwd < -0.6 ? 'back' : side > 0 ? 'left' : 'right';
      super(c, { kind: 'dodge', dir: d, type, dur: type === 'roll' ? 0.5 : air ? 0.3 : 0.32, dist: type === 'roll' ? 6.5 : air ? 11 : 5.2, anim: type === 'roll' ? 'roll' : 'dodge', gravity: !air, chainAt: 0 });
      this.chainAt = this.dur * 0.65; this.spinAxis = new V(1, 0, 0); this.spin = 0;
      if (air && dir) { this.dir.y = 0; }
      G.Audio.whoosh(0.8);
      if (!air) G.fx.burstDust(p.pos, 8, 3, 0.6);
    }
    get iframes() { return this.t < this.dur * 0.8; }
    tick() {
      const v = ((2 * this.dist) / this.dur) * Math.max(0, 1 - this.t / this.dur);
      this.p.vel.x = this.dir.x * v; this.p.vel.z = this.dir.z * v; if (this.type === 'air') this.p.vel.y = this.dir.y * v;
      if (this.type === 'roll') { this.spin = Math.PI * 2 * ease(this.t / this.dur); if (this.spin > 6.2) this.spin = 0; this.p.yaw = G.dampAngle(this.p.yaw, Math.atan2(this.dir.x, this.dir.z), 20, 0.016); }
    }
    pose(out) {
      const k = Math.sin(Math.min(1, this.t / this.dur) * Math.PI);
      const tg = this.type === 'roll' ? S.ROLL : this.type === 'back' ? S.DODGE_B : this.type === 'left' ? S.DODGE_L : this.type === 'right' ? S.DODGE_R : S.HOVER;
      P.blend(out, this.p.mode === 'flight' ? S.HOVER : S.GUARD, tg, this.type === 'roll' ? Math.min(1, k * 2) : k);
    }
  }

  class CounterAction extends TimedAction {
    constructor(c, foes) {
      const n = foes.length, times = foes.map((_, i) => 0.1 + i * 0.17);
      super(c, { kind: 'counter', foes, times, struck: foes.map(() => false), dur: times[n - 1] + 0.3, anim: 'counter', rate: 34, gravity: c.p.mode !== 'flight' });
      this.strikes = ['crossR', 'heavyR', 'kickR'];
      foes.forEach((e) => e.counterGrab());
      G.Audio.counter();
      if (n > 1) G.UI.toast(n === 2 ? 'Double Ho-Ho!' : 'Triple Ho-Ho-Ho!', 'big');
    }
    get iframes() { return true; }
    get chainable() { return this.struck.every(Boolean) && this.t > this.times[this.times.length - 1] + 0.06; }
    idx() { const i = this.struck.indexOf(false); return i < 0 ? this.foes.length - 1 : i; }
    tick(dt) {
      const i = this.idx(), e = this.foes[i], p = this.p;
      const to = t1.subVectors(e.pos, p.pos); to.y = 0; const d = to.length() || 1;
      p.yaw = G.dampAngle(p.yaw, Math.atan2(to.x, to.z), 30, dt);
      if (!this.struck[i]) {
        const tl = Math.max(0.03, this.times[i] - this.t), s = Math.min(Math.max(0, d - 1.1) / tl, 32);
        p.vel.x = (to.x / d) * s; p.vel.z = (to.z / d) * s;
        if (this.t >= this.times[i]) { this.struck[i] = true; this.c.landHit(e, { dmg: 2, power: i === this.foes.length - 1 ? 2.8 : 2.4, counter: true }, to.clone().normalize()); }
      } else { p.vel.x = G.damp(p.vel.x, 0, 12, dt); p.vel.z = G.damp(p.vel.z, 0, 12, dt); }
    }
    pose(out) {
      const i = this.idx(), t = this.t, s = this.times[i], s0 = i ? this.times[i - 1] : 0, X = S.ATK[this.strikes[i % 3]][1];
      if (!this.struck[i]) { const u = (t - s0) / Math.max(0.05, s - s0); P.blend(out, S.ATK.catchL[1], X, easeIn((u - 0.45) / 0.55)); }
      else { const r = t - s; P.blend(out, X, S.GUARD, ease((r - 0.06) / 0.22)); }
    }
  }

  G.Combat = class {
    constructor(p) {
      this.p = p; p.combat = this;
      this.combo = 0; this.best = 0; this.lastEngage = -99; this.misses = 0; this.meter = 0; this.meterProg = 0;
      this.action = null; this.buffer = null; this.target = null; this.closeIdx = 0; this.airHits = 0; this.chainE = null; this.chainN = 0; this.chainT = 0; this.grabE = null; this.grabUntil = 0;
      this.shockCD = 0; this.launchCD = 0; this.counterLock = 0; this.inCombat = false; this.centroid = new V(); this.spread = 0; this._focus = null;
      this.element = G.SET.element || 'wind';
      this.snowball = false; this.balls = [];
    }
    speedMul() { return (this.combo >= 50 ? 1.22 : this.combo >= 30 ? 1.15 : this.combo >= 5 ? 1.08 : 1) * (G.Buffs.rush > 0 ? 1.25 : 1); }
    tier() { let t = 0; CC.milestones.forEach((m, i) => { if (this.combo >= m) t = i + 1; }); return t; }
    invulnerable() { return !!(this.action && this.action.iframes); }
    focusEnemy() { return this._focus; }
    inputDir(I) {
      const c = G.camRig, mx = I.move.x, my = I.move.y; if (Math.hypot(mx, my) < 0.25) return null;
      return new V(c.fwdFlat.x * my + c.rightFlat.x * mx, 0, c.fwdFlat.z * my + c.rightFlat.z * mx).normalize();
    }
    awareness() {
      const p = this.p; let n = 0, best = null, bd = 8; this.centroid.set(0, 0, 0); this.spread = 0;
      for (const e of G.director.enemies) {
        if (!e.alive || e.sleeping) continue;
        const d = e.pos.distanceTo(p.pos);
        if (d < 12) { n++; this.centroid.add(e.pos); this.spread = Math.max(this.spread, d); }
        if (d < bd && e.state !== 'knocked' && !e.airborne) { bd = d; best = e; }
      }
      if (n) this.centroid.divideScalar(n).lerp(p.pos, 0.5); else this.centroid.copy(p.pos);
      this.inCombat = n > 0 && p.pos.y - p.floor < 6; this._focus = best;
    }
    pickTarget(dir, range, airPref, includeDown) {
      const p = this.p, f = t1.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)), cf = G.camRig.fwdFlat;
      let best = null, bs = -1e9;
      for (const e of G.director.enemies.concat(G.Igloos.alive())) {
        if (!e.alive || e.sleeping || (!includeDown && e.state === 'knocked')) continue;
        const dx = e.center.x - p.center.x, dy = e.center.y - p.center.y, dz = e.center.z - p.center.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > range) continue;
        const hd = Math.hypot(dx, dz) || 1, fx = dx / hd, fz = dz / hd;
        const ds = dir ? fx * dir.x + fz * dir.z : (fx * cf.x + fz * cf.z) * 0.6 + (fx * f.x + fz * f.z) * 0.4;
        if (dir && ds < -0.1 && d > 2) continue;
        let s = ds * 2.4 - d / 10 + (e === this.target ? 0.4 : 0) + (e.isThreat() ? 0.25 : 0) + (e.state === 'stunned' ? 0.2 : 0) - (e.isIgloo ? 1.4 : 0);
        if (e.airborne && !e.juggle && !p.airborne) continue;
        if (airPref && e.airborne) s += 2; if (e.airborne && !p.airborne && !airPref) s -= 0.6;
        if (s <= bs) continue;
        if (!e.isIgloo && this.p.world.segmentBlocked(p.center, e.center)) continue;
        bs = s; best = e;
      }
      return best;
    }
    request(type, I) {
      const a = this.action;
      const busy = a && !a.chainable;
      if (type === 'counter') { if (!a || !['counter', 'takedown', 'special', 'hit'].includes(a.kind)) return this.start(type, I); }
      else if (type === 'dodge') { if (!a || a.chainable || a.kind === 'attack' || a.kind === 'whiff') return this.start(type, I); }
      else if (!busy) return this.start(type, I);
      this.buffer = { type, t: 0, dir: this.inputDir(I) };
    }
    start(type, I, dirOverride) {
      if (type === 'snowball' && !this.snowball && G.Cane.interact(this.p)) return; // pick up / put down a candy cane
      const need = { stun: 'frost', snowball: 'snow', launch: 'launch', slam: 'slam', shock: 'wave', special: 'naughty' }[type];
      if (need && !G.Unlocks.has(need) && !(type === 'launch' && this.grabE && G.Unlocks.has('grab'))) { G.Unlocks.locked(need); return; }
      const p = this.p, dir = dirOverride !== undefined ? dirOverride : this.inputDir(I);
      switch (type) {
        case 'attack': return this.startAttack(dir);
        case 'counter': return this.startCounter();
        case 'dodge': G.Tut && G.Tut.ev('dodge'); this.action = new DodgeAction(this, dir); if (p.mode === 'flight' && !dir) this.action.dir.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)); return;
        case 'stun': return p.mode === 'ground' && !p.airborne && this.shoutCD <= 0 && G.Unlocks.has('shout') ? this.startShoutCharge(dir) : this.startStun(dir);
        case 'launch': {
          if (this.grabE && G.Unlocks.has('grab') && this.grabE.pos.distanceTo(p.pos) < 4.5 && !p.airborne) { const g = this.grabE; this.grabE = null; this.target = g; this.action = new GrabAction(this, g); return; }
          if (this.launchCD > 0) return; const e = this.pickTarget(dir, CC.lunge, false);
          if (!e) return this.whiff(dir);
          if (e.type.needsStun && e.state !== 'stunned') { G.UI.toast('Frost the big ones first!'); return this.startAttack(dir); }
          this.target = e; this.launchCD = 0.9; this.action = new AttackAction(this, 'uppercutR', e, D.launch); G.Audio.whoosh(1.2); return;
        }
        case 'slam': return this.startSlam(dir);
        case 'special': {
          if (this.meter < 1) { G.UI.toast(`Naughty List needs a ${CC.milestones[1]}-gift combo`); return; }
          const e = this.pickTarget(dir, CC.lunge + 5, p.airborne); if (!e) return this.whiff(dir);
          this.meter--; this.target = e; this.action = new AttackAction(this, 'uppercutR', e, D.special); G.slowmo(0.3, 0.75); G.camRig.zoomFx = 1; return;
        }
        case 'shock': return this.startShock();
        case 'snowball': return this.snowball ? this.startCharge(dir) : this.startScoop();
      }
    }
    startAttack(dir) {
      const p = this.p;
      if (G.Cane.held) return this.startCaneSwing(dir);
      if (G.Chase.on) { const j = G.Chase.near(p); if (j) return this.startJetPunch(j, G.Chase); }
      if (G.Sleigh.on) { const j = G.Sleigh.near(p); if (j) return this.startJetPunch(j, G.Sleigh); }
      const range = p.mode === 'flight' ? CC.air : p.mode === 'air' ? 30 : CC.fly;
      const e = this.pickTarget(dir, range, p.airborne);
      if (!e) return this.whiff(dir);
      this.target = e;
      const d = p.center.distanceTo(e.center);
      let name;
      if (e.state === 'stunned' && e.type.needsStun) name = this.closeIdx++ % 2 ? 'beatR' : 'beatL';
      else if (e.airborne && p.airborne && d < 9) name = this.airHits >= AIR.length ? 'spike' : AIR[this.airHits];
      else if (e.flying && (p.airborne || e.center.y - p.center.y > 2.2)) name = p.airborne && d < 4.5 ? (this.airHits >= AIR.length ? 'spike' : AIR[this.airHits]) : 'flyPunch';
      else if (p.mode === 'flight' && (p.speed > 12 || d > 9)) name = 'flyPunch';
      else if (d <= CC.close) name = this.nextClose(d);
      else if (d <= CC.lunge) name = 'lungeR';
      else name = 'flyPunch';
      const def = D[name];
      this.action = new AttackAction(this, name, e, def);
      G.Audio.whoosh(def.power * 0.6);
    }
    startJetPunch(j, sys = G.Chase) { // lunge onto a jet elf's plane and clobber it
      const p = this.p, c = this, hand = this.closeIdx++ % 2 ? S.ATK.crossR : S.ATK.hookL;
      if (p.mode !== 'flight') p.enterFlight(8);
      this.action = new TimedAction(this, { kind: 'jetpunch', dur: 0.34, chainAt: 0.24, anim: 'attack', rate: 30, gravity: false, hitDone: false,
        pose(out) { P.blend(out, S.HOVER, hand[1], Math.sin(Math.min(1, this.t / 0.34) * Math.PI)); },
        tick(dt) {
          const at = sys.pos(j, new V()), to = at.sub(p.center), d = to.length(); p.yaw = Math.atan2(to.x, to.z);
          if (!this.hitDone) { p.pos.addScaledVector(to, Math.min(1, dt * 16)); p.vel.copy(j.vel); }
          if (!this.hitDone && this.t > 0.12 && d < 6.5) { this.hitDone = true; sys.hit(j, to.normalize()); c.addCombo(1, 'hit'); }
        } });
      G.Audio.whoosh(2);
    }
    // Candy cane: swung two-handed like a bat — forehand, backhand, overhead smash — hitting everything in the arc
    startCaneSwing(dir) {
      const p = this.p, c = this, CS = S.CANE;
      if (G.realNow - (this.caneT || -9) > 1.1) this.caneStep = 0; this.caneT = G.realNow;
      const step = (this.caneStep || 0) % 3; this.caneStep = step + 1;
      const e = this.pickTarget(dir, 7, p.airborne); this.target = e;
      if (e) p.yaw = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); else if (dir) p.yaw = Math.atan2(dir.x, dir.z);
      const seq = step === 0 ? [[0, 'wind'], [0.1, 'wind'], [0.16, 'mid'], [0.2, 'contact'], [0.32, 'follow'], [0.46, 'follow']]
        : step === 1 ? [[0, 'follow'], [0.1, 'follow'], [0.2, 'contact'], [0.32, 'back'], [0.46, 'back']]
        : [[0, 'over'], [0.15, 'over'], [0.24, 'smash'], [0.56, 'smash']];
      const hitAt = step === 2 ? 0.23 : 0.19, dur = seq[seq.length - 1][0], tmp = new Float32Array(P.N), dv = new V();
      const at = (t) => { let i = 0; while (i < seq.length - 2 && t > seq[i + 1][0]) i++; const [t0, k0] = seq[i], [t1_, k1] = seq[i + 1]; const u = G.clamp((t - t0) / Math.max(1e-3, t1_ - t0), 0, 1); return [CS[k0], CS[k1], u * u * (3 - 2 * u)]; };
      G.Audio.whoosh(step === 2 ? 1.6 : 1.2);
      this.action = new TimedAction(this, { kind: 'cane', dur, chainAt: dur - 0.14, anim: 'cane', rate: 30, gravity: p.mode !== 'flight', hitDone: false, step,
        tick(dt) {
          const pp = this.p;
          if (e && e.alive && this.t < hitAt) { // close in on the target
            const d = Math.hypot(e.pos.x - pp.pos.x, e.pos.z - pp.pos.z), want = 1.7 + e.size * 0.5;
            if (d > want) { const s = Math.min(14, (d - want) / Math.max(0.05, hitAt - this.t)); pp.vel.x = ((e.pos.x - pp.pos.x) / d) * s; pp.vel.z = ((e.pos.z - pp.pos.z) / d) * s; } else { pp.vel.x *= 0.5; pp.vel.z *= 0.5; }
            pp.yaw = G.dampAngle(pp.yaw, Math.atan2(e.pos.x - pp.pos.x, e.pos.z - pp.pos.z), 20, dt);
          } else { pp.vel.x = G.damp(pp.vel.x, 0, 10, dt); pp.vel.z = G.damp(pp.vel.z, 0, 10, dt); }
          if (!this.hitDone && this.t >= hitAt) { this.hitDone = true; c.caneHit(step); }
        },
        caneDir() { const [a, b, u] = at(this.t); return dv.set(a.dir[0] + (b.dir[0] - a.dir[0]) * u, a.dir[1] + (b.dir[1] - a.dir[1]) * u, a.dir[2] + (b.dir[2] - a.dir[2]) * u).normalize(); },
        pose(out) { const [a, b, u] = at(this.t); P.blend(tmp, a.pose, b.pose, u); out.set(tmp); } });
    }
    caneHit(step) { // everything in the arc in front of Santa gets clobbered
      const p = this.p, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), reach = step === 2 ? 3.1 : 2.9, cosMax = step === 2 ? 0.55 : 0.05;
      const def = { dmg: step === 2 ? 2.6 : 1.8, power: step === 2 ? 2.8 : 2.1, cane: true, kick: false, launch: false };
      let n = 0; const hitAt = new V();
      const list = G.director.enemies.concat(G.Igloos.list.filter((g) => g.alive));
      for (const e of list) {
        if (!e.alive || e.sleeping) continue;
        const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz) - (e.isIgloo ? 2.4 : e.size * 0.35);
        if (d > reach || Math.abs(e.center.y - p.center.y) > 2.4 + (e.size || 1)) continue;
        if (d > 0.6 && (dx * fx + dz * fz) / Math.max(0.01, Math.hypot(dx, dz)) < cosMax) continue;
        const dir = new V(dx, 0, dz).normalize(); if (step === 1) dir.add(new V(-fz, 0, fx).multiplyScalar(0.6)).normalize(); else if (step === 0) dir.add(new V(fz, 0, -fx).multiplyScalar(0.6)).normalize();
        const r = this.landHit(e, def, dir); if (r === 'blocked') continue;
        n++; hitAt.copy(e.center).lerp(p.center, 0.3);
        if (step === 2 && e.alive && !e.isIgloo && !e.type.boss && e.knock) e.knock(p.pos, 2, 0);
      }
      if (n) { G.Cane.used(hitAt, new V(fx, 0, fz)); if (step === 2) { G.fx.groundShock(p.pos, 5, 0.4); G.camRig.shake(0.3); } }
      else G.Audio.swing && G.Audio.swing(0.8);
    }
    nextClose(d) {
      const list = d < 1.65 ? CLOSE_NEAR : CLOSE_FAR; let n = list[this.closeIdx++ % list.length];
      if (n === 'heavyR' && this.combo < 5) n = 'roundL';
      if (n === this.lastName) n = list[this.closeIdx++ % list.length];
      this.lastName = n; return n;
    }
    whiff(dir) {
      const p = this.p; if (dir) p.yaw = Math.atan2(dir.x, dir.z);
      this.action = new TimedAction(this, { kind: 'whiff', dur: 0.3, chainAt: 0.18, gravity: p.mode !== 'flight', anim: 'attack',
        pose(out) { const k = Math.sin(Math.min(1, this.t / 0.3) * Math.PI); P.blend(out, S.GUARD, S.ATK.crossR[1], k); },
        tick() { this.p.vel.x *= 0.8; this.p.vel.z *= 0.8; } });
      G.Audio.whoosh(0.5); this.miss();
    }
    startCounter() {
      const p = this.p; const foes = [];
      let unblockable = false;
      for (const e of G.director.enemies) {
        if (!e.alive || !e.isThreat()) continue;
        if (e.pos.distanceTo(p.pos) > CC.counterRange) continue;
        if (e.type.unblockable || e.unblock) { unblockable = true; continue; }
        foes.push(e);
      }
      let reflected = 0;
      for (const b of G.director.bolts) if (b.alive && b.owner !== 'player' && b.pos.distanceTo(p.center) < 6) { G.director.reflect(b); reflected++; }
      if (reflected) { this.addCombo(reflected, 'counter'); G.Audio.counter(); }
      if (!foes.length) {
        if (unblockable) G.UI.toast('Red bolt! Dash away, don\'t counter');
        if (!reflected) this.action = new TimedAction(this, { kind: 'whiff', dur: 0.26, chainAt: 0.2, gravity: p.mode !== 'flight', pose(out) { out.set(S.BLOCK); } });
        return;
      }
      foes.sort((a, b) => a.timeToHit() - b.timeToHit());
      this.action = new CounterAction(this, foes.slice(0, 3)); G.Tut && G.Tut.ev('counter');
      if (G.realNow > (this.slowCD || 0)) { this.slowCD = G.realNow + 1.5; G.slowmo(0.3, 0.35); G.camRig.zoomFx = 0.5; } // a beat of slow motion as the counter lands
    }
    // Frost Shout: tap = the usual frost blast; hold = Santa sucks the snow and air in around him, then
    // roars it out as a ring of ice that throws everything around him backwards
    startShoutCharge(dir) {
      const c = this, p = this.p;
      this.action = new TimedAction(this, { kind: 'shoutC', dur: 99, chainAt: 99, anim: 'shout', gravity: true, charge: 0, sndT: 0,
        tick(dt) {
          this.p.vel.x = G.damp(this.p.vel.x, 0, 10, dt); this.p.vel.z = G.damp(this.p.vel.z, 0, 10, dt);
          const held = c.I && c.I.held.stun;
          if (this.t < 0.22) { if (!held) c.startStun(dir); return; } // a tap
          this.charge = Math.min(1, (this.t - 0.22) / 1.3); const ch = this.charge, P0 = this.p.center;
          // snow and air rushing in toward Santa
          for (let i = 0; i < 6 + ch * 14; i++) {
            const a = Math.random() * 6.283, el = G.rand(-0.2, 0.9), r = G.rand(5, 10), x = P0.x + Math.cos(a) * Math.cos(el) * r, y = P0.y + Math.sin(el) * r * 0.6, z = P0.z + Math.sin(a) * Math.cos(el) * r, T = G.rand(0.35, 0.6);
            G.fx.dust.emit(x, y, z, (P0.x - x) / T, (P0.y + 0.5 - y) / T, (P0.z - z) / T, T, G.rand(0.3, 0.7), 0.1, 0.92, 0.96, 1, 0.55 + ch * 0.3, 0, 0);
            if (i % 3 === 0) G.fx.glow.emit(x, y, z, (P0.x - x) / T, (P0.y + 0.5 - y) / T, (P0.z - z) / T, T, 0.18, 0.05, 0.7, 0.88, 1, 0.9, 0, 0);
          }
          this.sndT -= dt; if (this.sndT <= 0) { this.sndT = 0.32 - ch * 0.15; G.Audio.swing(0.3 + ch); }
          if (ch > 0.3) G.camRig.shake(0.02 + ch * 0.05);
          if (!held || this.t > 4) c.shoutRelease(this.charge);
        },
        pose(out) { P.blend(out, S.GUARD, S.INHALE, ease(Math.min(1, Math.max(0, this.t - 0.12) / 0.5))); out[G.J.chest * 3] -= Math.sin(this.t * 3) * 0.03; } });
    }
    shoutRelease(ch) {
      const c = this, p = this.p; this.shoutCD = 2.5;
      this.action = new TimedAction(this, { kind: 'shoutR', dur: 0.75, chainAt: 0.5, anim: 'shout', gravity: true, done1: false,
        tick(dt) { this.p.vel.x = G.damp(this.p.vel.x, 0, 12, dt); this.p.vel.z = G.damp(this.p.vel.z, 0, 12, dt); if (!this.done1 && this.t >= 0.06) { this.done1 = true; c.shoutBlast(ch); } },
        pose(out) { if (this.t < 0.1) P.blend(out, S.INHALE, S.SHOUT, ease(this.t / 0.08)); else P.blend(out, S.SHOUT, S.GUARD, ease((this.t - 0.4) / 0.35)); } });
    }
    shoutBlast(ch) {
      const p = this.p, R = 6 + 9 * ch, at = p.pos.clone(); let n = 0;
      for (const e of G.director.enemies) {
        if (!e.active || !e.alive || e.sleeping) continue;
        const to = t2.subVectors(e.center, p.center), d = to.length(); if (d > R) continue;
        to.y = 0; const dir = to.lengthSq() > 1e-4 ? to.normalize().clone() : new V(Math.sin(p.yaw), 0, Math.cos(p.yaw)), f = 1 - (d / R) * 0.5; n++;
        if (e.flying) { e.receiveHit({ dmg: 1 + 2 * ch, power: 3 + 5 * ch, dir, launch: true }); continue; }
        if (e.state === 'grabbed') continue;
        e.hp -= 0.5 + 2 * ch;
        if (e.type.needsStun && ch < 0.6) { e.stun(2 + ch * 2); e.vel.addScaledVector(dir, 4); continue; }
        e.launch(dir, (e.type.needsStun ? 10 : 15 + 17 * ch) * f, 6 + 7 * ch * f);
      }
      G.Igloos.blast(at, R, 3 + 8 * ch); G.Decor.blast(at, R); p.world.impulse(at, R * 1.5, 10 + 16 * ch, 0.8);
      // the burst: ground wave, expanding frost rings, ice shards flying outward
      G.fx.groundShock(at, R * 1.6, 0.6 + 0.6 * ch); G.fx.snowBurst(at, 0.8 + ch);
      const up = new V(0, 1, 0), mid = p.center.clone();
      G.fx.ring(t1.copy(at).setY(at.y + 0.3), up, 0.6, R * 1.35, 0.45 + ch * 0.2, 0xcff0ff, 0.9);
      G.fx.ring(mid.clone(), up, 0.4, R * 0.9, 0.35, 0xffffff, 0.75);
      G.fx.ring(mid.clone(), new V(Math.sin(p.yaw), 0, Math.cos(p.yaw)), 0.3, 3 + ch * 5, 0.3, 0xbfe8ff, 0.7);
      for (let i = 0; i < 160 + ch * 200; i++) {
        const a = Math.random() * 6.283, sp = G.rand(18, 34) * (0.6 + ch * 0.6), vy = G.rand(-1, 4);
        G.fx.glow.emit(mid.x, mid.y + G.rand(-0.6, 0.6), mid.z, Math.cos(a) * sp, vy, Math.sin(a) * sp, G.rand(0.25, 0.55), G.rand(0.15, 0.3), 0.05, 0.75, 0.9, 1, 0.95, 2.5, 4);
        if (i % 2) G.fx.dust.emit(at.x, at.y + 0.3, at.z, Math.cos(a) * sp * 0.7, G.rand(1, 5), Math.sin(a) * sp * 0.7, G.rand(0.6, 1.2), 0.6, G.rand(1.5, 3), 0.94, 0.97, 1, 0.75, 2.2, 6);
      }
      G.fx.flash(mid, 3 + ch * 4, [0.8, 0.92, 1], 0.2);
      G.Audio.impact(0.7 + ch * 0.5); G.Audio.whoosh(2.4); G.camRig.shake(0.3 + ch * 0.45); G.hitstop(0.05 + ch * 0.05);
      if (n) this.addCombo(n, 'stun'); G.Tut && G.Tut.ev('stun');
      G.UI.toast(ch >= 0.9 ? 'FROST · ROH · DAH!' : 'Frost Shout!', ch >= 0.9 ? 'boom' : 'big');
    }
    startStun(dir) {
      const p = this.p, c = this; const e = this.pickTarget(dir, 5, false);
      if (e) p.yaw = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); else if (dir) p.yaw = Math.atan2(dir.x, dir.z);
      const [W, X] = S.ATK.stun;
      this.action = new TimedAction(this, { kind: 'stun', dur: 0.42, chainAt: 0.24, anim: 'stun', gravity: p.mode !== 'flight', hitDone: false,
        tick(dt) { this.p.vel.x = G.damp(this.p.vel.x, 0, 10, dt); this.p.vel.z = G.damp(this.p.vel.z, 0, 10, dt);
          if (!this.hitDone && this.t >= 0.15) { this.hitDone = true; c.stunBlast(); } },
        pose(out) { if (this.t < 0.15) P.blend(out, W, X, easeIn(this.t / 0.15)); else P.blend(out, X, S.GUARD, ease((this.t - 0.22) / 0.2)); } });
      G.Audio.whoosh(1);
    }
    stunBlast() {
      const p = this.p, f = t1.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); let n = 0;
      for (const e of G.director.enemies) {
        if (!e.alive) continue; const to = t2.subVectors(e.pos, p.pos); to.y = 0; const d = to.length();
        if (d < 4.8 && to.divideScalar(d || 1).dot(f) > 0.3 && e.stun(2.4)) n++;
      }
      const col = (G.Elements[this.element] || G.Elements.none).col;
      for (let i = 0; i < 40; i++) { const a = G.rand(-0.6, 0.6), s = G.rand(8, 16), dx = f.x * Math.cos(a) - f.z * Math.sin(a), dz = f.x * Math.sin(a) + f.z * Math.cos(a);
        G.fx.glow.emit(p.center.x + f.x * 0.6, p.center.y + 0.2, p.center.z + f.z * 0.6, dx * s, G.rand(-1, 2), dz * s, G.rand(0.2, 0.4), 0.7, 1.6, col[0], col[1], col[2], 0.45, 3, 0); }
      if (n) { this.addCombo(n, 'stun'); G.Audio.block(); G.Tut && G.Tut.ev('stun'); }
    }
    followDive(e) { // air finisher: Santa rides the elf down into the snow
      const c = this;
      G.Audio.whoosh(1.5);
      return new TimedAction(this, { kind: 'dive', dur: 3, anim: 'dive', gravity: false, rate: 22, bodyFly: 1, flyDir: new V(0, -1, 0), iframes: true,
        tick() {
          const tgt = e.alive || e.state === 'defeated' ? t1.set(e.pos.x, e.pos.y + 1.4, e.pos.z) : t1.set(this.p.pos.x, this.p.floor, this.p.pos.z);
          const d = t2.subVectors(tgt, this.p.pos); if (d.y > -1) d.y = -1; d.normalize();
          this.p.vel.copy(d).multiplyScalar(48); if (this.p.mode === 'ground') this.p.mode = 'air'; this.flyDir.copy(this.p.vel).normalize();
        },
        onLand() { this.done = true; c.p.superLanding(0.85); },
        pose(out) { out.set(S.FLYSUPER); out[G.J.shL * 3] = 0.25; out[G.J.shL * 3 + 2] = 0.25; } });
    }
    startSlam(dir) {
      const p = this.p, c = this;
      if (p.mode === 'ground') {
        let down = null, bd = 3.8;
        for (const e of G.director.enemies) if (e.alive && e.state === 'knocked') { const d = e.pos.distanceTo(p.pos); if (d < bd) { bd = d; down = e; } }
        if (down) return this.groundTakedown(down);
        if (G.Exhaust.blocked()) { G.Exhaust.deny(); return; }
        p.vel.y = 9; p.mode = 'air';
      }
      // dive: aim at the densest group below, otherwise straight down. The Chimney Drop runs on an exhaust gauge
      if (G.Exhaust.blocked()) { G.Exhaust.deny(); return; }
      G.Exhaust.use(); G.Combo.note('slam');
      let aim = G.director.enemies.find((e) => e.type.boss && e.active && e.alive && e.slamReadyT > 0 && e.pos.distanceTo(p.pos) < 40) || null, bd = aim ? -1 : 32;
      for (const e of G.director.enemies) { if (!e.alive || e.airborne) continue; const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z); if (d < bd && e.pos.y < p.pos.y) { bd = d; aim = e; } }
      const up0 = p.mode === 'air' && p.pos.y - p.floor < 1.5;
      this.action = new TimedAction(this, { kind: 'dive', dur: 5, anim: 'dive', gravity: false, rate: 20, aim, bodyFly: up0 ? 0 : 1, flyDir: new V(0, -1, 0),
        tick(dt) {
          if (up0 && this.t < 0.22) { this.p.vel.set(0, 8 * (1 - this.t / 0.22), 0); return; }
          this.bodyFly = 1; // head-first: body points along the dive
          const tgt = this.aim && this.aim.alive ? t1.copy(this.aim.pos) : t1.set(this.p.pos.x + this.p.vel.x * 0.05, this.p.floor, this.p.pos.z + this.p.vel.z * 0.05);
          const d = t2.subVectors(tgt, this.p.pos); if (d.y > -2) d.y = -2; d.normalize();
          this.p.vel.copy(d).multiplyScalar(Math.min(80, 20 + this.t * 200)); if (this.p.vel.y > -30) this.p.vel.y = -30;
          if (this.p.mode === 'ground') this.p.mode = 'air';
          this.flyDir.copy(this.p.vel).normalize();
        },
        onLand(speed) { this.done = true; const s = G.clamp(0.45 + speed / 120, 0.5, 1);
          const b = G.director.enemies.find((e) => e.type.boss && e.active && e.alive && Math.hypot(e.pos.x - c.p.pos.x, e.pos.z - c.p.pos.z) < 2.5 + e.size * 1.3);
          c.p.superLanding(s); if (b) b.slamHit(c.p); },
        pose(out) { if (this.bodyFly < 0.5) P.blend(out, S.ATK.slam[0], S.FALL, 0.15); else { out.set(S.FLYSUPER); out[G.J.shL * 3] = 0.25; out[G.J.shL * 3 + 2] = 0.25; } } }); // one fist out front, like the boost pose
      G.Audio.whoosh(1.5);
    }
    groundTakedown(e) {
      const p = this.p, c = this; e.pinned = true;
      const [W, X] = S.ATK.groundPunch;
      this.action = new TimedAction(this, { kind: 'takedown', dur: 0.85, chainAt: 0.7, anim: 'takedown', hitDone: false, e,
        get iframes() { return true; },
        tick(dt) {
          const to = t1.subVectors(this.e.pos, this.p.pos); to.y = 0; const d = to.length() || 1;
          this.p.yaw = G.dampAngle(this.p.yaw, Math.atan2(to.x, to.z), 20, dt);
          const s = this.t < 0.42 ? Math.min(Math.max(0, d - 0.9) / Math.max(0.05, 0.42 - this.t), 14) : 0;
          this.p.vel.x = (to.x / d) * s; this.p.vel.z = (to.z / d) * s;
          if (this.t < 0.1 && this.p.mode === 'ground') { this.p.vel.y = 6.5; this.p.mode = 'air'; }
          if (!this.hitDone && this.t >= 0.47) { this.hitDone = true; G.Audio.takedown(); this.e.defeat(); c.addCombo(1, 'takedown');
            G.fx.groundShock(this.e.pos, 5, 0.35); G.camRig.shake(0.35); G.Audio.impact(0.5); G.hitstop(0.08); G.UI.toast('Lump of Coal!', 'big'); }
        },
        pose(out) { if (this.t < 0.47) P.blend(out, W, X, easeIn((this.t - 0.2) / 0.27)); else P.blend(out, X, S.GUARD, ease((this.t - 0.6) / 0.25)); } });
    }
    startShock() {
      if (this.shockCD > 0) return; this.shockCD = 4;
      const p = this.p, c = this, el = G.Elements[this.element] || G.Elements.none;
      this.action = new TimedAction(this, { kind: 'shock', dur: 0.5, chainAt: 0.3, anim: 'stun', gravity: p.mode !== 'flight', fired: false,
        tick() { this.p.vel.multiplyScalar(0.85);
          if (!this.fired && this.t > 0.13) { this.fired = true;
            const n = G.director.radialKnock(this.p.pos, 9, 3, 1.5, true); if (n) c.addCombo(n, 'shock');
            this.p.world.impulse(this.p.pos, 14, 16, 1);
            G.fx.ring(t1.copy(this.p.center), G.camRig.fwd.clone().negate(), 0.5, 10, 0.4, el.ring, 0.7);
            G.fx.groundShock(this.p.mode === 'ground' ? this.p.pos : this.p.center, 9, 0.5);
            G.camRig.shake(0.3); G.Audio.impact(0.6); } },
        pose(out) { out.set(this.t < 0.13 ? S.ATK.stun[0] : S.ATK.stun[1]); } });
    }
    // ---- supersonic snowballs: scoop one up, then throw it ----
    startScoop() {
      const p = this.p, c = this;
      if (p.mode !== 'ground') { G.UI.toast('Land to scoop up snow!'); return; }
      this.action = new TimedAction(this, { kind: 'scoop', dur: 0.5, chainAt: 0.42, anim: 'scoop', got: false,
        tick(dt) { this.p.vel.x = G.damp(this.p.vel.x, 0, 12, dt); this.p.vel.z = G.damp(this.p.vel.z, 0, 12, dt);
          if (!this.got && this.t >= 0.24) { this.got = true; c.snowball = true; const h = this.p.handPos(t1); G.fx.snowBurst(t2.set(h.x, this.p.pos.y, h.z), 0.15); G.Audio.whoosh(0.4); } },
        pose(out) { P.blend(out, S.GUARD, S.SCOOP, Math.sin(Math.min(1, this.t / this.dur) * Math.PI)); } });
    }
    startCharge(dir) { // hold the button to charge; release to throw (a quick tap is a normal throw)
      const p = this.p, c = this, [W] = S.ATK.throwR;
      this.action = new TimedAction(this, { kind: 'charge', dur: 99, chainAt: 99, anim: 'charge', gravity: p.mode !== 'flight', charge: 0, released: false,
        tick(dt) {
          this.p.vel.x = G.damp(this.p.vel.x, 0, 10, dt); this.p.vel.z = G.damp(this.p.vel.z, 0, 10, dt); if (this.p.mode === 'flight') this.p.vel.y = G.damp(this.p.vel.y, 0, 6, dt);
          this.charge = Math.min(1, this.charge + dt / 1.1);
          const held = c.I && c.I.held.snowball;
          const e = c.pickTarget(c.I ? c.inputDir(c.I) : null, 90, this.p.airborne, false); if (e) this.p.yaw = G.dampAngle(this.p.yaw, Math.atan2(e.pos.x - this.p.pos.x, e.pos.z - this.p.pos.z), 10, dt);
          if (this.charge > 0.2) { const h = this.p.handPos(t1), r = 0.25 + this.charge * 0.35; for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283; G.fx.glow.emit(h.x + Math.cos(a) * r, h.y + G.rand(-r, r), h.z + Math.sin(a) * r, -Math.cos(a) * 2, 0.5, -Math.sin(a) * 2, 0.25, 0.25, 0.05, 0.8, 0.92, 1, 0.9, 1, 0); } }
          if (!held || this.t > 4) { this.released = true; c.startThrow(c.I ? c.inputDir(c.I) : null, this.t < 0.2 ? 0 : this.charge); }
        },
        pose(out) { P.blend(out, S.GUARD, W, ease(this.t / 0.15)); out[52] -= 0.08 * Math.min(1, this.t * 4); } });
    }
    startThrow(dir, charge = 0) {
      const p = this.p, c = this;
      const e = this.pickTarget(dir, 90, p.airborne, false);
      if (e) p.yaw = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); else if (dir) p.yaw = Math.atan2(dir.x, dir.z);
      const [W, X] = S.ATK.throwR;
      this.action = new TimedAction(this, { kind: 'throw', dur: 0.46, chainAt: 0.3, anim: 'throw', gravity: p.mode !== 'flight', thrown: false, e, charge,
        tick(dt) { this.p.vel.x = G.damp(this.p.vel.x, 0, 8, dt); this.p.vel.z = G.damp(this.p.vel.z, 0, 8, dt);
          if (!this.thrown && this.t >= 0.17) { this.thrown = true; c.snowball = false; c.fireBall(this.e, this.charge); } },
        pose(out) { if (this.t < 0.17) P.blend(out, S.GUARD, W, ease(this.t / 0.12)); else P.blend(out, X, S.GUARD, ease((this.t - 0.24) / 0.2)); if (this.t >= 0.17 && this.t < 0.24) out.set(X); } });
      G.Audio.whoosh(1.4);
    }
    ballMesh() {
      if (!this._ballGeo) { this._ballGeo = new THREE.SphereGeometry(0.17, 18, 12); this._ballMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.55, emissive: 0x2a3a55, emissiveIntensity: 0.25 }); }
      const m = new THREE.Mesh(this._ballGeo, this._ballMat); m.castShadow = true; G.scene.add(m); return m;
    }
    fireBall(target, charge = 0) {
      G.Tut && G.Tut.ev('throw', charge);
      const p = this.p, start = p.handPos(new V());
      let b = this.balls.find((x) => !x.alive); if (!b) { b = { mesh: this.ballMesh(), pos: new V(), vel: new V() }; this.balls.push(b); }
      const aim = target ? t1.copy(target.center) : t1.copy(start).addScaledVector(G.camRig.fwd, 60);
      b.alive = true; b.life = 3; b.target = target; b.charge = charge; b.pos.copy(start); b.vel.subVectors(aim, start).setLength(95 + 45 * charge); b.mesh.visible = true; b.mesh.scale.setScalar(1 + charge * 1.4);
      G.fx.ring(start.clone(), b.vel.clone().normalize(), 0.2, 3.5 + charge * 7, 0.35 + charge * 0.2, 0xf2f8ff, 0.8);
      G.camRig.shake(0.08 + charge * 0.3); if (charge >= 0.95) { G.UI.toast('Blizzard Bomb!', 'boom'); G.Audio.boom(); } else G.Audio.whoosh(1 + charge);
    }
    updateBalls(dt) {
      const p = this.p;
      // the snowball sits in Santa's hand while held
      if (!this.heldMesh) { this.heldMesh = this.ballMesh(); this.heldMesh.visible = false; }
      this.heldMesh.visible = this.snowball && !(this.action && this.action.kind === 'throw' && this.action.thrown);
      if (this.heldMesh.visible) { p.handPos(this.heldMesh.position); const a = this.action; this.heldMesh.scale.setScalar(a && a.kind === 'charge' ? 1 + a.charge * 1.4 : 1); }
      for (const b of this.balls) {
        if (!b.alive) continue; b.life -= dt;
        if (b.target && b.target.alive) { const sp = b.vel.length(); t2.subVectors(b.target.center, b.pos).normalize(); b.vel.addScaledVector(t2, sp * 4 * dt).setLength(sp); }
        b.vel.y -= 4 * dt;
        let hit = null;
        for (let k = 0; k < 4 && !hit; k++) {
          b.pos.addScaledVector(b.vel, dt / 4);
          for (const e of G.director.enemies.concat(G.Igloos.alive())) if (e.active && e.alive && !e.sleeping && e.center.distanceTo(b.pos) < 0.95 * e.size + 0.2 + b.charge * 0.6) { hit = e; break; }
          if (!hit && b.pos.y < p.world.terrainAt(b.pos.x, b.pos.z)) { hit = 'ground'; }
        }
        for (let i = 0; i < 3; i++) G.fx.glow.emit(b.pos.x, b.pos.y, b.pos.z, G.rand(-1, 1), G.rand(-1, 1), G.rand(-1, 1), 0.35, 0.5, 0.1, 0.85, 0.93, 1, 0.7, 2, 0);
        b.mesh.position.copy(b.pos);
        if (hit || b.life <= 0) { b.alive = false; b.mesh.visible = false; if (hit) this.ballImpact(hit, b); }
      }
    }
    ballImpact(e, b) {
      if (e.isIgloo) { const ch = b.charge || 0; G.fx.snowBurst(b.pos, 0.8 + ch * 1.4); G.fx.ring(b.pos.clone(), b.vel.clone().normalize().negate(), 0.3, 5 + ch * 9, 0.4, 0xffffff, 0.75); G.camRig.shake(0.12 + ch * 0.3); e.damage(2 + ch * 7); return; }
      const ch = b.charge || 0, at = b.pos.clone(); G.fx.snowBurst(t1.set(at.x, at.y - 0.5, at.z), 0.7 + ch * 1.3); G.fx.ring(at.clone(), b.vel.clone().normalize().negate(), 0.3, 5 + ch * 9, 0.4 + ch * 0.3, 0xffffff, 0.75);
      if (ch > 0.5) G.fx.groundShock(t1.set(at.x, this.p.world.floorAt(at.x, at.z), at.z), 4 + ch * 8, ch * 0.6);
      G.Audio.impact(0.45 + ch * 0.5); G.camRig.shake(0.12 + ch * 0.4);
      if (e === 'ground') return;
      const dir = b.vel.clone().setY(0).normalize();
      G.Combo.note('snowball');
      if (e.type && e.type.boss) { e.snowHit(ch, dir); this.addCombo(1, 'snowball'); return; }
      const pw = (1 + ch * 1.2) * G.Combo.mul();
      const blast = (x, power) => {
        if (x.flying) { x.receiveHit({ dmg: 2 * power, power: 3 * power, dir }); return true; }
        if (x.type.needsStun && x.state !== 'stunned' && ch < 0.9) { x.hp -= 0.5; x.vel.addScaledVector(dir, 3); x.setState('hit'); return false; }
        x.hp -= 2 * power; x.launch(dir.clone(), (x.type.needsStun ? 14 : 24) * power, 9 * power); return true;
      };
      const flew = blast(e, pw);
      for (const o of G.director.enemies) if (o !== e && o.active && o.alive && !o.flying && (!o.type.needsStun || ch >= 0.9) && o.pos.distanceTo(e.pos) < 3.2 + ch * 4) blast(o, 0.55 * pw); // splash
      this.addCombo(1, 'snowball');
      if (flew && ch < 0.95) G.UI.toast('Frosty Fastball!');
      else if (!this.warnedBall) { this.warnedBall = true; G.UI.toast('Too big for snowballs! Frost it first'); }
    }
    shiftBalls(dx, dz) { for (const b of this.balls) { b.pos.x -= dx; b.pos.z -= dz; } }
    qteCounter(boss) { // boss clash won: block, then a heavy counter that leaves the boss dazed and open to a grab
      const p = this.p, c = this; p.yaw = Math.atan2(boss.pos.x - p.pos.x, boss.pos.z - p.pos.z);
      this.action = new TimedAction(this, { kind: 'qtewin', dur: 0.5, chainAt: 0.38, anim: 'counter', gravity: true, hitDone: false,
        tick(dt) {
          this.p.vel.x = G.damp(this.p.vel.x, 0, 12, dt); this.p.vel.z = G.damp(this.p.vel.z, 0, 12, dt);
          if (!this.hitDone && this.t >= 0.12) {
            this.hitDone = true; if (!boss.alive) return;
            const dir = t1.subVectors(boss.pos, this.p.pos).setY(0).normalize();
            boss.hp -= 3; G.fx.sparks(t2.copy(boss.center).lerp(this.p.center, 0.3), dir, 26, [1, 0.85, 0.5], 10); G.fx.flash(boss.center, 1.4);
            G.Audio.punch(3); G.camRig.shake(0.4); G.hitstop(0.12); boss.vel.addScaledVector(dir, 4);
            if (boss.hp <= 0) { boss.launch(dir.clone(), 10, 6); return; }
            boss.stun(3.5); c.offerGrab(boss);
          }
        },
        pose(out) { P.blend(out, S.ATK.catchL[1], S.ATK.heavyR[1], easeIn(this.t / 0.12)); if (this.t > 0.2) P.blend(out, S.ATK.heavyR[1], S.GUARD, ease((this.t - 0.2) / 0.3)); } });
    }
    canGrab(e) { return e && e.active && e.alive && !e.type.boss && !e.type.dark && !e.type.king && !e.type.decoy && !e.airborne && !e.flying && !e.sleeping && e.state !== 'knocked' && e.state !== 'getup' && (!e.type.needsStun || e.state === 'stunned') && this.p.mode === 'ground'; }
    offerGrab(e, guard) {
      if (!G.Unlocks.has('grab') || !this.canGrab(e) || (this.action && this.action.kind === 'grab')) return;
      const fresh = this.grabE !== e; this.grabE = e; this.grabUntil = G.now + 2.6; this.chainN = 0;
      if (fresh) { G.UI.grabPrompt(e, guard); if (!this.toldGrab) { this.toldGrab = true; G.UI.toast(guard ? 'Blocked! Grab them to break the guard' : 'Dazed! Grab them', 'hint'); } }
    }
    landHit(e, def, dir) {
      const p = this.p;
      if (def.special && e.type && e.type.boss) { G.UI.toast("Naughty List won't work on Bunzilla. Snowball him dizzy, punch 10 times, then SLAM!", 'hint'); this.meter = Math.min(1, this.meter + 1); return 'blocked'; }
      if (def.special && !e.isIgloo) { // bunnies can block the Naughty attack: rabbits 1 in 10, the Shadow Bunny 1 in 2, Bunzilla 1 in 2 (never while dazed)
        const T = e.type, dazed = ['stunned', 'bDizzy', 'countered', 'qte'].includes(e.state);
        const chance = dazed ? 0 : T.boss || T.flyer || T.dark ? 0.5 : T.needsStun ? 0.1 : 0;
        if (Math.random() < chance) {
          e.setState(e.flying ? 'skyRec' : T.boss ? 'bBlock' : 'block'); e.vel.addScaledVector(dir, 2);
          G.fx.sparks(t2.copy(e.center).lerp(p.center, 0.45), dir.clone().negate(), 40, [0.75, 0.9, 1], 11); G.fx.flash(t2, 2.2, [0.8, 0.9, 1], 0.15);
          G.Audio.block(); G.Audio.punch(2.2); G.camRig.shake(0.35); G.hitstop(0.1); p.vel.addScaledVector(dir, -10);
          G.UI.toast(`${T.label} blocked your Naughty attack!`, 'big'); return 'blocked';
        }
      }
      if (e.isIgloo) { // smashing an igloo wall
        const cn = !!def.cane; e.receiveHit({ dmg: def.dmg * (def.power || 1) * (cn ? 1.8 : 1), dir, special: def.special }); this.addCombo(1, 'hit'); G.Audio.punch(def.power || 1, def.kick ? 'kick' : 0);
        G.fx.sparks(t2.copy(p.center).lerp(e.center, 0.6), dir, 10, [0.9, 0.95, 1], 6); G.camRig.shake(0.08 + (def.power || 1) * 0.04); G.hitstop(0.04);
        return e.alive ? 'hit' : 'ko';
      }
      const cane = !!def.cane;
      if (G.DEV.oneHit && !e.type.boss) def = Object.assign({}, def, { dmg: 999 });
      G.Combo.note(cane ? 'cane' : def.launch ? 'launch' : 'hit');
      const h = { dmg: def.dmg * (G.Buffs.rush > 0 ? 1.5 : 1) * (cane ? 1.8 : 1) * G.Combo.mul(), power: def.power * (this.combo >= 20 ? 1.15 : 1) + (cane ? 0.6 : 0), dir, launch: def.launch, spike: def.spike,
        aerial: def.aerial || p.mode === 'flight', flying: def.homing, special: def.special, counter: def.counter, beat: def.beat };
      if (def.homing) { const s = Math.min(p.speed, 400); h.power = 2.5 + Math.min(3, s / 50); h.dmg = 2 + Math.min(4, s / 60); }
      const el = G.Elements[this.element]; if (el && el.onHit) el.onHit(h, e);
      const r = e.receiveHit(h);
      const hp = t1.copy(e.center).lerp(p.center, 0.35);
      if (r === 'ko' && !def.special && !e.isIgloo && !e.type.boss && (h.power >= 2.4 || def.cane)) G.XRay.tryFor('ribs', e);
      if (cane && r !== 'blocked') G.fx.sparks(hp, dir, 10, [1, 0.3, 0.3], 8);
      if (r === 'blocked' || r === 'bounced') {
        G.fx.sparks(hp, dir.clone().negate(), 14, [0.7, 0.85, 1], 7); G.Audio.block(); this.lastEngage = G.now;
        p.vel.addScaledVector(dir, -4);
        if (r === 'bounced' && !this.warnedHeavy) { this.warnedHeavy = true; G.UI.toast('Frost the monster rabbit first! (E / LB)'); }
        if (r === 'blocked') this.offerGrab(e, true);
        return r;
      }
      if (e === this.chainE && G.now - this.chainT < 1.6) this.chainN++; else this.chainN = 1; this.chainE = e; this.chainT = G.now;
      if (this.chainN >= 3 && !def.launch && !def.special) this.offerGrab(e);
      this.addCombo(1, 'hit'); G.Tut && G.Tut.ev('hit'); if (def.launch) G.Tut && G.Tut.ev('launch'); if (def.aerial || (e.airborne && p.airborne)) G.Tut && G.Tut.ev('air'); if (def.special) G.Tut && G.Tut.ev('special');
      const pw = h.power;
      if (pw >= 2.2 || def.spike) G.Comic.maybe(hp, pw, def.spike ? 0.45 : null);
      G.fx.sparks(hp, dir, Math.round(5 + pw * 4), [1, 0.85, 0.5], 6 + pw * 2); G.fx.flash(hp, 0.6 + pw * 0.25);
      if (pw >= 2) G.fx.burstDust(e.pos, Math.round(6 + pw * 5), 3 + pw, 0.9);
      if (this.combo >= 20) G.fx.ring(hp.clone(), dir.clone(), 0.2, 1.6 + pw * 0.4, 0.25, (el || G.Elements.none).ring, 0.6);
      if (el && el.fx) el.fx(hp, dir);
      G.Audio.punch(pw, def.kick ? 'kick' : 0);
      // cinematic slow motion: the last enemy standing, and now and then a big punch or kick
      const lastOne = (r === 'ko' || e.hp <= 0) && !G.director.enemies.some((o) => o !== e && o.active && o.alive && !o.sleeping) && !G.Igloos.aliveCount();
      if (lastOne) { G.slowmo(0.14, 1.1); G.camRig.zoomFx = 1; G.camRig.shake(0.3); this.slowCD = G.realNow + 2; G.UI.toast(['Silent Night!', 'Wrapped Up!', 'Sleigh Ride Over!'][(Math.random() * 3) | 0], 'big'); }
      else if (!def.special && G.realNow > (this.slowCD || 0) && (pw >= 2.2 || (def.kick && pw >= 1.6) || this.combo % 10 === 9) && Math.random() < (pw >= 2.6 ? 0.55 : 0.3)) {
        this.slowCD = G.realNow + 2.2; G.slowmo(pw >= 2.6 ? 0.2 : 0.3, pw >= 2.6 ? 0.55 : 0.4); G.camRig.zoomFx = 0.6;
      }
      if (def.special) G.Audio.special();
      G.hitstop(pw >= 2.5 ? 0.075 + (this.combo >= 30 ? 0.02 : 0) : pw >= 1.8 ? 0.035 : 0.012);
      if (pw >= 2) G.camRig.shake(0.06 * pw);
      if (def.launch && p.energy > 0.5) { p.mode = 'flight'; this.combatFlight = true; p.vel.set(dir.x * 2, 13.5, dir.z * 2); this.airHits = 0; G.UI.toast('Up the Chimney!'); }
      if (def.aerial) this.airHits = def.spike ? 0 : this.airHits + 1;
      if (def.aerial && !def.spike && this.airHits >= 3 && r !== 'ko' && G.AirQTE.can(e)) G.AirQTE.start(e);
      if (def.spike) { G.UI.toast('Down the Chimney!', 'big'); G.camRig.shake(0.3); G.hitstop(0.09); }
      else if (def.kick && def.aerial) G.camRig.shake(0.1);
      if (def.special) { // the Naughty List uppercut: a fatality (or just a launch with gore off)
        if (r === 'ko' && !e.isIgloo && !e.type.boss) G.XRay.tryFor('skull', e); // rare x-ray before the head comes off
        if (r === 'ko' && G.SET.gore !== false && !e.isIgloo && G.Fatality.decap(e, dir)) return r;
        G.UI.toast('Naughty List!', 'big');
      }
      return r;
    }
    addCombo(n, src) {
      G.Combo.note(src);
      const prev = this.combo; this.combo += n; this.best = Math.max(this.best, this.combo); this.lastEngage = G.now; this.misses = 0;
      this.meterProg += n;
      while (this.meterProg >= CC.milestones[1]) { this.meterProg -= CC.milestones[1]; if (this.meter < 3) { this.meter++; G.UI.toast('Naughty List ready! (T / D-pad up)'); } }
      CC.milestones.forEach((m, i) => { if (prev < m && this.combo >= m) { G.UI.milestone(m, CC.milestoneNames[i]); G.Audio.chime(i); } });
    }
    miss() { this.misses++; if (this.misses >= CC.missLimit) this.reset('miss'); }
    reset(reason) {
      if (this.combo >= 5) G.UI.toast(`All wrapped up · ${this.combo} gifts`);
      this.combo = 0; this.meterProg = 0; this.misses = 0;
    }
    onEvade() { this.lastEngage = G.now; if (G.now - (this._evT || 0) > 1.5) { this._evT = G.now; G.UI.toast('Dashed Away!'); } }
    onPlayerHit(from, power) {
      if (this.action && this.action.kind === 'grab') this.action.release(); // getting hit breaks the hold
      this.reset('hit'); this.buffer = null;
      const p = this.p, away = t1.subVectors(p.pos, from); away.y = 0; away.normalize();
      this.action = new TimedAction(this, { kind: 'hit', dur: 0.38 + power * 0.08, chainAt: 0.3, anim: 'hit', gravity: p.mode !== 'flight', away: away.clone(),
        tick(dt) { const s = 6 * Math.max(0, 1 - this.t / this.dur); this.p.vel.x = this.away.x * s; this.p.vel.z = this.away.z * s; },
        finish() { this.p.inv = 0.45; if (this.p.hp <= 0) { this.p.hp = this.p.maxHp * 0.5; G.UI.toast('Back on your boots!'); } },
        pose(out) { out.set(S.HIT); } });
      G.camRig.shake(0.25); G.Audio.hurt(); G.UI.damage();
      if (this.snowball) { // getting hit knocks the snowball out of Santa's hand
        this.snowball = false; const h = p.handPos(t1); G.fx.snowBurst(h, 0.35); G.UI.toast('Dropped your snowball!', 'hint');
      }
    }
    update(dt, I) {
      if (G.DEV && G.DEV.meter && this.meter < 1) this.meter = 1;
      this.I = I;
      if (this.p.mode === 'ground' && !this.p.airborne) this.airHits = 0; // a fresh air string every time you take off
      this.awareness();
      this.shockCD = Math.max(0, this.shockCD - dt); this.launchCD = Math.max(0, this.launchCD - dt); this.shoutCD = Math.max(0, (this.shoutCD || 0) - dt);
      const a = this.action;
      if (a) { a.update(dt); if (a.done) this.action = null; }
      if (this.action && this.action.kind === 'grab') this.action.input(I);
      else for (const k of ['counter', 'dodge', 'attack', 'stun', 'launch', 'slam', 'special', 'shock', 'snowball']) if (I.pressed[k] && !(k === 'shock' && G.Laser.has())) this.request(k, I); // with Laser Vision, G.Laser decides tap (wave) vs hold (laser)
      if (this.grabE && (G.now > this.grabUntil || !this.canGrab(this.grabE))) this.grabE = null;
      this.updateBalls(dt);
      if (I.pressed.elemNext || I.pressed.elemPrev) {
        const o = G.Elements.order, i = o.indexOf(this.element);
        this.element = o[(i + (I.pressed.elemNext ? 1 : o.length - 1)) % o.length]; G.SET.element = this.element; G.saveSettings();
        G.UI.toast(`Element: ${G.Elements[this.element].name}`);
      }
      if (this.buffer) {
        this.buffer.t += dt;
        if (this.buffer.t > CC.buffer) this.buffer = null;
        else if (!this.action || this.action.chainable) { const b = this.buffer; this.buffer = null; this.start(b.type, I, b.dir); }
      }
      if (this.combo > 0 && G.now - this.lastEngage > CC.grace) this.reset('timeout');
      // flight that combat started (launch / aerial chase) ends by itself once nobody is left in the air
      const p = this.p;
      if (this.combatFlight) {
        if (I.held.jump || I.held.descend || I.held.boost || I.pressed.fly || p.mode !== 'flight') this.combatFlight = false;
        else if (!this.action && !G.director.enemies.some((e) => e.alive && ((e.airborne && e.juggle) || e.flying) && e.center.distanceTo(p.center) < 14)) {
          if (p.pos.y - p.floor < 14) p.mode = 'air';
          this.combatFlight = false;
        }
      }
    }
  };
  G.Combat.prototype.Counter = CounterAction;
})();
