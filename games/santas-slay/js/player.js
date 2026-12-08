// Player character: shared state + modular GroundController and FlightController.
// Combat (combat.js) takes over velocity while an attack/counter/dodge action is running.
(function () {
  const V = THREE.Vector3, C = G.CFG;
  const t1 = new V(), t2 = new V(), t3 = new V(), UP = new V(0, 1, 0), DOWN = new V(0, -1, 0);
  const m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();

  function rotateTowards(dir, target, maxAngle) {
    const d = G.clamp(dir.dot(target), -1, 1), ang = Math.acos(d);
    if (ang < 1e-5) return;
    if (ang <= maxAngle) { dir.copy(target); return; }
    t3.crossVectors(dir, target); if (t3.lengthSq() < 1e-8) t3.set(0, 1, 0); t3.normalize();
    dir.applyAxisAngle(t3, maxAngle).normalize();
  }

  G.GroundController = class {
    constructor(p) { this.p = p; this.strafing = false; }
    update(dt, I, cam) {
      const p = this.p, K = C.ground;
      const wx = cam.fwdFlat.x * I.move.y + cam.rightFlat.x * I.move.x, wz = cam.fwdFlat.z * I.move.y + cam.rightFlat.z * I.move.x;
      const mag0 = Math.min(1, Math.hypot(wx, wz));
      // click the left stick to sprint (stays on until you let go of the stick); it never takes off — only jumping does
      this.idleT = mag0 < 0.2 && p.mode === 'ground' ? (this.idleT || 0) + dt : 0; if (this.idleT > 0.35) this.sprintLatch = false;
      const mag = mag0, boost = I.held.boost || (I.boostAxis || 0) > 0.5 || !!this.sprintLatch;
      let target = 0;
      // super-speed: keep sprinting and Santa keeps winding up, past the sound barrier; let go and he skids to a stop
      const hyperOn = boost && mag > 0.3 && !p.combat.action;
      if (hyperOn) { if (p.mode === 'ground') this.sprintT = (this.sprintT || 0) + dt; } else this.sprintT = Math.max(0, (this.sprintT || 0) - dt * 4);
      const hk = G.clamp(((this.sprintT || 0) - K.hyperDelay) / K.hyperRamp, 0, 1), hyperV = K.sprint + (K.hyperMax - K.sprint) * hk * hk;
      if (mag > 0.05) target = boost ? hyperV : I.walk ? K.walk : (I.analog && mag < 0.55) ? K.walk * (0.4 + mag) : K.run;
      const nx = mag > 0.05 ? wx / mag : 0, nz = mag > 0.05 ? wz / mag : 0;
      const cur = Math.hypot(p.vel.x, p.vel.z);
      this.hyper = cur > 22;
      if (this.hyper && mag > 0.05 && target > K.run) {
        // at speed, carve: the heading swings round gradually (tighter when slower) and speed builds hard
        const h0 = Math.atan2(p.vel.x, p.vel.z), h1 = Math.atan2(nx, nz), turn = G.lerp(7, 1.6, G.sstep(22, 300, cur));
        let dh = Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)); dh = G.clamp(dh, -turn * dt, turn * dt);
        const sp = target > cur ? Math.min(target, cur + Math.max(K.accel, target * 1.2) * dt * (p.mode === 'air' ? 0.3 : 1)) : G.damp(cur, target, 3, dt), h = h0 + dh;
        p.vel.x = Math.sin(h) * sp; p.vel.z = Math.cos(h) * sp;
      } else {
        const tvx = nx * target, tvz = nz * target, dvx = tvx - p.vel.x, dvz = tvz - p.vel.z, dl = Math.hypot(dvx, dvz);
        const a = (target >= cur ? K.accel : Math.max(K.decel, cur * 2.2)) * (p.mode === 'air' ? K.airControl : 1) * dt;
        if (dl > a) { p.vel.x += (dvx / dl) * a; p.vel.z += (dvz / dl) * a; } else { p.vel.x = tvx; p.vel.z = tvz; }
        if (p.mode === 'ground' && cur > 18 && target < cur * 0.5) { const ss = this._sk || (this._sk = new THREE.Vector3()); if (Math.random() < dt * 40) G.fx.burstDust(ss.set(p.pos.x, p.floor + 0.1, p.pos.z), 4, 3 + cur * 0.04, 0.7, undefined, 0.5, 0.8); } // skid spray
      }
      if (p.mode === 'ground' && this.prevCur < 343 && cur >= 343 && G.now - (p.flight.lastBoom || -99) > 4) { p.flight.lastBoom = G.now; p.onSonicBoom(); }
      this.prevCur = cur;
      // facing: toward movement, or toward the nearest threat while strafing in a fight
      const foe = p.combat.focusEnemy();
      this.strafing = !!foe && !boost && p.mode === 'ground' && p.combat.inCombat;
      if (this.strafing) p.yaw = G.dampAngle(p.yaw, Math.atan2(foe.pos.x - p.pos.x, foe.pos.z - p.pos.z), 9, dt);
      else if (cur > 0.4 && mag > 0.05) p.yaw = G.dampAngle(p.yaw, Math.atan2(nx, nz), K.turnRate, dt);
      if (p.mode === 'air') {
        p.vel.y = Math.max(-75, p.vel.y - K.gravity * dt);
        if (I.pressed.jump || I.pressed.fly) p.enterFlight(4);
      } else {
        if (I.pressed.jump) { const hs = Math.hypot(p.vel.x, p.vel.z); p.vel.y = K.jumpV * (1 + G.sstep(10, 200, hs) * 0.7); p.mode = 'air'; G.fx.burstDust(p.pos, 10, 3, 0.8); G.Audio.whoosh(0.5); } // sprinting jumps are long leaps, not take-offs
        else if (I.pressed.fly) { p.enterFlight(C.flight.takeoffV); G.fx.burstDust(p.pos, 18, 5, 1); }
      }
    }
  };

  G.FlightController = class {
    constructor(p) { this.p = p; this.prevSpeed = 0; this.lastBoom = -99; this.prevHeading = 0; this.label = 'Hover'; }
    boostMax(alt) {
      const F = C.flight;
      if (alt < 1500) return F.boostLow;
      if (alt < 12000) return G.lerp(F.boostLow, F.boostMid, (alt - 1500) / 10500);
      return G.lerp(F.boostMid, F.boostSpace, G.sstep(12000, 38000, alt));
    }
    update(dt, I, cam) {
      const p = this.p, F = C.flight, v = p.vel, alt = p.pos.y, dens = G.density(alt);
      const planar = Math.hypot(I.move.x, I.move.y);
      const boost = I.held.boost || (I.boostAxis || 0) > 0.5;
      p.flightT = (p.flightT || 0) + dt; const free = p.flightT < F.freeClimb; // first seconds of a flight: climb and hover freely
      if (!free && !this.glideToast) { this.glideToast = true; G.UI.toast('Coasting on sleigh magic · hold Boost to climb'); }
      const up = (I.held.jump && (boost || free) ? 1 : 0) - Math.max(I.held.descend ? 1 : 0, I.descendAxis || 0);
      const d = t1.set(0, 0, 0).addScaledVector(cam.fwd, I.move.y).addScaledVector(cam.right, I.move.x); d.y += up;
      if (!boost && !free && d.y > 0) d.y = 0; // after the free climb, only boost can climb
      const mag = Math.min(1, d.length());
      let target = 0;
      if (mag > 0.06) {
        d.normalize();
        if (boost) target = this.boostMax(alt) * (I.analog ? Math.max(0.35, I.boostAxis || mag) : 1);
        else if (planar < 0.06) target = F.vertical;
        else if (I.walk || (I.analog && planar < 0.5)) target = F.hover * Math.min(1, planar / 0.5 + 0.2);
        else target = F.normal * (I.analog ? Math.max(0.5, planar) : 1);
      }
      const sp = v.length();
      let ns;
      if (target > sp) ns = Math.min(target, sp + (F.accel + (boost ? sp * F.boostAccelK : 0)) * dt);
      else ns = Math.max(target, sp - (F.decel + (sp - target) * (0.6 + 2.0 * dens)) * dt);
      if (sp < 18) { // precise hover: direct vector steering
        t2.copy(d).multiplyScalar(mag > 0.06 ? target : 0);
        const dv = t2.sub(v), mx = (F.accel * 1.4 + 10) * dt; if (dv.length() > mx) dv.setLength(mx); v.add(dv);
      } else if (mag > 0.06) { // momentum flight: wider arcs at higher speed
        const rate = Math.max(F.turnMin, F.turnResp / (1 + sp / 140));
        t2.copy(v).divideScalar(sp); rotateTowards(t2, d, rate * dt); v.copy(t2).multiplyScalar(ns);
      } else v.multiplyScalar(ns / sp);

      // the long-jump glide: without boost, a sink builds up that steering can't cancel (diving still goes faster)
      if (boost || free || p.combat.action) this.glideVy = v.y;
      else { this.glideVy = G.damp(this.glideVy == null ? v.y : this.glideVy, -F.sink, F.sinkRate, dt); if (v.y > this.glideVy) v.y = this.glideVy; }
      p.energy = Math.max(0, p.energy - dt);
      if (p.energy <= 0) { p.exitFlight(); G.UI.toast('Out of sleigh magic!'); return; }
      const s2 = v.length();
      if (this.prevSpeed < F.mach && s2 >= F.mach && G.now - this.lastBoom > F.boomCooldown && dens > 0.05) { this.lastBoom = G.now; p.onSonicBoom(); }
      this.prevSpeed = s2;
      let bankT = 0;
      const hz = Math.hypot(v.x, v.z);
      if (hz > 12) {
        const hd = Math.atan2(v.x, v.z), yr = G.wrapAngle(hd - this.prevHeading) / Math.max(dt, 1e-4); this.prevHeading = hd;
        p.yaw = G.dampAngle(p.yaw, hd, 8, dt);
        bankT = G.clamp(-yr * 0.32, -1.1, 1.1) * Math.min(1, (hz - 12) / 25);
      } else if (mag > 0.06 || I.held.attack) p.yaw = G.dampAngle(p.yaw, cam.yaw, 5, dt);
      p.bank = G.damp(p.bank, bankT, 5, dt);
      this.label = alt > 40000 ? 'Orbital' : p.heat > 0.3 ? 'Reentry' : s2 >= F.mach ? (s2 > 1300 ? 'High-altitude boost' : 'Supersonic') : s2 > 100 ? 'Fast flight' : s2 > 8 ? 'Flight' : 'Hover';
      if (I.pressed.fly || I.pressed.sprint) p.exitFlight();
    }
  };

  G.Player = class {
    constructor(scene, world) {
      this.scene = scene; this.world = world;
      this.rig = G.buildRig('hero', 1.0); scene.add(this.rig.root);
      this.anim = new G.Animator(this.rig);
      this.pos = new V(0, 4, 10); this.vel = new V(); this.yaw = Math.PI;
      this.mode = 'ground'; this.hp = 150; this.energy = G.CFG.flight.energy; this.maxHp = 150; this.inv = 0; this.heat = 0; this.bank = 0; this.flightBlend = 0;
      this.center = new V(); this.lastHitT = -10; this.lock = null; this.phase = 0; this.floor = 4; this.animState = 'idle'; this.spin = 0;
      this.ground = new G.GroundController(this); this.flight = new G.FlightController(this);
      this.gltf = null;
    }
    die(from) {
      if (this.dead) return; this.dead = true; G.Cane.drop(); this.deadT = 0; this.hp = 0;
      const c = this.combat; if (c.action && c.action.release) { try { c.action.release('hit'); } catch (e) {} } c.action = null;
      const fp = from && (from.isVector3 ? from : from.pos);
      const dir = fp ? new V().subVectors(this.pos, fp).setY(0) : new V(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
      const at = new V(this.pos.x, this.pos.y + 1.0, this.pos.z);
      this.rig.root.visible = false; this.vel.set(0, 0, 0);
      G.Death.explode(at, dir);
      G.slowmo(0.22, 1.6); G.camRig.shake(1.2); G.camRig.zoomFx = 0.5;
      G.Audio.takedown(); G.Audio.boom && G.Audio.boom();
      if (!(G.DEV && G.DEV.infLives)) G.Lives.n = Math.max(0, G.Lives.n - 1); G.UI.death(true, G.Lives.n <= 0); G.UI.lives();
      for (const e of G.director.enemies) if (e.active && e.alive && e.setState && !e.type.boss && e.pos.distanceTo(this.pos) < 10) e.setState('fear');
    }
    revive() {
      this.dead = false; this.hp = this.maxHp; this.inv = 2.5; this.rig.root.visible = true; this.vel.set(0, 0, 0);
      G.Death.clear(); G.UI.death(false); G.fx.snowBurst(this.pos, 2.5); G.fx.flash(this.center, 4, [1, 0.95, 0.7], 0.3);
      for (const e of G.director.enemies) if (e.active && e.alive && !e.airborne && !e.type.boss && e.launch) { const d = new V().subVectors(e.pos, this.pos).setY(0); const l = d.length(); if (l < 7 && l > 0.01) e.launch(d.divideScalar(l), 9, 5); }
      G.UI.toast("Santa's back on the nice list!", 'big'); G.Audio.chime && G.Audio.chime();
    }
    speedTackle(hs) { // running into enemies at super-speed sends them flying (Bunzilla stops you dead)
      const d = t1.set(this.vel.x / hs, 0, this.vel.z / hs);
      for (const e of G.director.enemies) {
        if (!e.active || !e.alive || e.flying || e.sleeping || (e._tackleT || 0) > G.now) continue;
        const r = 1.3 + e.size * 0.6; if (Math.abs(e.pos.y - this.pos.y) > 2 + e.size) continue;
        const ex = e.pos.x - this.pos.x, ez = e.pos.z - this.pos.z, along = ex * d.x + ez * d.z, side = Math.abs(ex * d.z - ez * d.x);
        if (side > r || along < -r || along > r + hs * 0.02) continue;
        e._tackleT = G.now + 0.6;
        if (e.type.boss || e.type.dark || e.type.king || e.type.decoy) { this.vel.multiplyScalar(-0.15); this.ground.sprintT = 0; G.camRig.shake(0.6); G.Audio.impact(1); G.fx.snowBurst(this.pos, 1.2); return; }
        const out = new V(d.x + (ex * d.z - ez * d.x > 0 ? 0.4 : -0.4) * -d.z, 0, d.z).normalize();
        if (e.receiveHit) e.receiveHit({ dmg: 6 + hs * 0.06, dir: out, power: 2, kind: 'heavy', from: this });
        if (e.alive && e.launch) e.launch(out, 10 + Math.min(30, hs * 0.08), 8 + Math.min(10, hs * 0.03));
        G.fx.snowBurst(e.pos, 1); G.Audio.punch(2); G.camRig.shake(0.25); if (this.combat.addCombo) this.combat.addCombo(1, 'hit');
      }
    }
    get speed() { return this.vel.length(); }
    handPosL(out) { const g = this.gltf, m = g && g.map.find((x) => x.j === G.J.haL); return m ? m.bone.getWorldPosition(out) : this.rig.handWorld(0, out); }
    handsPos(out) { this.handPos(out); const l = this.handPosL(this._hl || (this._hl = new THREE.Vector3())); return out.add(l).multiplyScalar(0.5); }
    handPos(out) { const g = this.gltf, m = g && g.map.find((x) => x.j === G.J.haR); return m ? m.bone.getWorldPosition(out) : this.rig.handWorld(1, out); }
    get airborne() { return this.mode !== 'ground'; }
    modeLabel() {
      if (this.mode === 'flight') return this.flight.label;
      if (this.mode === 'air') return this.vel.y > 0 ? 'Jumping' : 'Falling';
      const h = Math.hypot(this.vel.x, this.vel.z);
      return h < 0.2 ? 'Standing' : h < 2.5 ? 'Walking' : h < 6 ? 'Running' : 'Sprinting';
    }
    enterFlight(vy = 0) { if (this.noFlyT > 0) return; if (this.energy <= 0.5) { G.UI.toast('Sleigh magic recharging…'); return; } this.flight.glideVy = null; this.flight.glideToast = false; this.flightT = 0; this.mode = 'flight'; this.vel.y = Math.max(this.vel.y, vy); this.lock = null; this.flight.prevSpeed = this.vel.length(); }
    exitFlight() { this.mode = 'air'; }
    powerTakeoff() {
      if (this.noFlyT > 0) return;
      if (this.energy <= 0.5) { G.UI.toast('Sleigh magic recharging…'); return; }
      this.flightT = 0; this.flight.glideVy = null; this.flight.glideToast = false; this.mode = 'flight'; this.vel.set(this.vel.x * 0.3, C.flight.powerTakeoffV, this.vel.z * 0.3); this.lock = null;
      G.fx.groundShock(this.pos, 8, 0.45); this.world.impulse(this.pos, 14, 13, 1.2);
      G.director.radialKnock(this.pos, 4.5, 1.6, 0.4, false);
      G.camRig.shake(0.3); G.Audio.impact(0.4); G.Audio.whoosh(1.5);
    }
    onSonicBoom() {
      G.fx.sonicBoom(this.center, this.vel.clone().normalize()); G.Audio.boom(); if (this.pos.y - this.floor < 120) this.world.disturb(this.pos, 70, 2.5); G.camRig.shake(0.45); G.UI.toast('Jingle Blast!', 'boom');
    }
    land(down, water, sp) {
      const act = this.combat.action;
      this.vel.y = 0;
      if (water) { this.mode = 'flight'; this.pos.y = this.floor + 0.6; this.vel.multiplyScalar(0.3); G.fx.burstDust(this.pos, 50, 7, 1.6, [0.85, 0.9, 0.95], 1.2); if (down > 10) G.fx.ring(t1.copy(this.pos).setY(0.1), UP, 0.5, 6, 0.6, 0xe0f0ff, 0.6); return; }
      this.mode = 'ground'; this.pos.y = this.floor;
      if (act && act.onLand) { act.onLand(Math.max(down, sp * 0.5)); return; }
      const hard = down > C.ground.hardLandV || (sp > 30 && down > 9);
      if (hard) this.superLanding(G.clamp((Math.max(down, sp * 0.5) - 15) / 70, 0.2, 1));
      else { this.lock = { type: 'soft', t: 0, dur: 0.18, cancel: 0 }; this.vel.x *= 0.7; this.vel.z *= 0.7; G.fx.snowBurst(this.pos, G.clamp(0.25 + down / 25, 0.25, 0.7)); }
    }
    superLanding(s) {
      this.vel.set(0, 0, 0);
      this.lock = { type: 'superland', t: 0, dur: 0.45 + s * 0.3, cancel: 0.2, freeze: true };
      G.fx.groundShock(this.pos, 5 + s * 11, s); G.Snow.crater(this.pos, 1.1 + s * 1.4); if (G.Town.built && s > 0.5) G.Town.blast(this.pos, 4 + s * 6); G.fx.snowBurst(this.pos, 0.8 + s * 1.4); this.world.impulse(this.pos, 8 + s * 14, 8 + s * 14, 0.8);
      const n = G.director.radialKnock(this.pos, 4 + s * 8, 2 + s * 3, 1 + s * 2, true);
      if (!(this.combat.action && this.combat.action.kind === 'dive')) { const b = G.director.enemies.find((e) => e.type.boss && e.active && e.alive && e.slamReadyT > 0 && Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) < 2.5 + e.size * 1.3); if (b) b.slamHit(this); }
      if (n) this.combat.addCombo(n, 'landing');
      G.camRig.shake(0.3 + s * 0.6); G.Audio.impact(s);
      if (s > 0.6 && !(G.AirQTE && G.realNow - (G.AirQTE.lastBurst || -9) < 2)) G.UI.toast('Chimney Drop!', 'big');
    }
    takeHit(dmg, from, power = 1) {
      if (this.dead) return 'evaded';
        if (this.inv > 0 || this.combat.invulnerable()) { this.combat.onEvade(); return 'evaded'; }
      if (G.director && from) dmg *= G.director.dmgMul();
      if (G.DEBUG.god) dmg = 0;
      if (G.Buffs.armor > 0) { dmg *= 0.35; G.fx.flash(this.center, 2.2, [0.5, 0.85, 1], 0.18); }
      this.hp = Math.max(0, this.hp - dmg); this.lastHitT = G.now;
        if (this.hp <= 0) { this.die(from); return 'hit'; }
      this.combat.onPlayerHit(from, power);
      return 'hit';
    }
    update(dt, I, cam) {
      this.inv = Math.max(0, this.inv - dt); this.noFlyT = Math.max(0, (this.noFlyT || 0) - dt);
      if (I.pressed.sprint && this.mode !== 'flight') { this.ground.sprintLatch = !this.ground.sprintLatch; this.ground.idleT = 0; } // left-stick click: sprint toggle
      const act = this.combat.action;
      if (this.lock) {
        this.lock.t += dt;
        const wants = I.pressed.attack || I.pressed.jump || I.pressed.fly || I.pressed.dodge || I.pressed.counter || Math.hypot(I.move.x, I.move.y) > 0.3;
        if (this.lock.t >= this.lock.dur || (this.lock.t > this.lock.cancel && wants && this.lock.type !== 'soft')) this.lock = null;
      }
      if (act && act.lockMove) { if (act.gravity && this.mode !== 'flight') this.vel.y = Math.max(-75, this.vel.y - C.ground.gravity * dt); }
      else if (this.lock && this.lock.freeze) { this.vel.x = G.damp(this.vel.x, 0, 12, dt); this.vel.z = G.damp(this.vel.z, 0, 12, dt); if (I.pressed.jump || I.pressed.fly) { this.lock = null; this.ground.update(dt, I, cam); } }
      else if (this.mode === 'flight') this.flight.update(dt, I, cam);
      else this.ground.update(dt, I, cam);
      this.integrate(dt);
      this.postGround(I);
      const dens = G.density(this.pos.y), sp = this.vel.length();
      const desc = sp > 1 ? Math.max(0, -this.vel.y / sp) : 0;
      this.heat = G.damp(this.heat, G.sstep(0.18, 1.0, (dens * sp * sp) / 6e5) * (this.mode === 'flight' ? 0.3 + 0.7 * desc : 0.4), 3, dt);
      if (this.heat > 0.05) G.camRig.vibrate(this.heat * 0.22);
      if (this.mode === 'ground') this.energy = Math.min(G.CFG.flight.energy, this.energy + G.CFG.flight.recharge * dt);
      if (G.DEV && G.DEV.energy) this.energy = G.CFG.flight.energy;
      const hsp = Math.hypot(this.vel.x, this.vel.z); // kicked-up snow
      if (this.mode === 'ground' && hsp > 9) { // a rooster tail of powder behind a sprinting Santa
        const n = Math.min(6, Math.floor(dt * (20 + hsp * 0.6) + Math.random())), bx = this.pos.x - (this.vel.x / hsp) * 1.2, bz = this.pos.z - (this.vel.z / hsp) * 1.2;
        for (let i = 0; i < n; i++) G.fx.burstDust(t1.set(bx, this.floor + 0.15, bz), 2, 2 + Math.min(14, hsp * 0.06), 0.45 + Math.min(1.4, hsp * 0.006), undefined, 0.75, 0.6 + Math.min(0.8, hsp * 0.004));
        if (hsp > 40) this.world.disturb && Math.random() < dt * 6 && this.world.disturb(this.pos, 8 + hsp * 0.04, Math.min(2, hsp / 150));
        if (hsp > 30) this.speedTackle(hsp);
      }
      if (this.mode === 'flight' && this.pos.y - this.floor < 6 && sp > 30 && Math.random() < dt * 30) G.fx.burstDust(t1.set(this.pos.x, this.floor, this.pos.z), 6, 6, 1.4, undefined, 0.8, 1.1);
      this.updateVisual(dt);
    }
    integrate(dt) {
      const sp = this.vel.length(), near = this.pos.y < this.world.maxTop + 10;
      const n = near ? Math.min(24, Math.max(1, Math.ceil((sp * dt) / 2))) : 1, h = dt / n;
      let impact = null;
      for (let i = 0; i < n; i++) {
        this.pos.addScaledVector(this.vel, h);
        if (G.Town.built) G.Town.smashCheck(this, dt);
        if (near) { const pre = this.vel.length(); const hit = this.world.collide(this.pos, this.vel, 0.45, 1.9); if (hit && !impact && pre > 25 && hit.speed > 20) impact = hit; }
      }
      if (impact) this.onWallImpact(impact);
      if (this.pos.y > C.ceiling) { this.pos.y = C.ceiling; this.vel.y = Math.min(0, this.vel.y); }
    }
    onWallImpact(hit) {
      const s = G.clamp(hit.speed / 200, 0.1, 1);
      if (hit.ny) return;
      G.fx.burstDust(this.center, 30 + s * 60, 6 + s * 10, 1.5 + s * 2); G.fx.sparks(this.center, t1.set(hit.nx, 0.3, hit.nz), 20, [1, 0.85, 0.6], 12);
      G.camRig.shake(0.2 + s * 0.5); G.Audio.impact(s * 0.6);
    }
    postGround(I) {
      const floor = this.floor = this.world.floorAt(this.pos.x, this.pos.z), water = this.world.lastWater;
      const act = this.combat.action;
      if (this.mode === 'ground') {
        const hsG = Math.hypot(this.vel.x, this.vel.z);
        if (this.pos.y > floor + 0.45 + (this.vel.y < 1 ? hsG * 0.025 : 0)) this.mode = 'air'; // at speed, stay glued over crests
        else { this.pos.y = floor; if (this.vel.y < 0) this.vel.y = 0; if (water) this.land(0, true, 0); }
      } else if (this.mode === 'air') {
        if (this.pos.y <= floor && this.vel.y <= 0) this.land(-this.vel.y, water, this.vel.length());
      } else {
        if (this.pos.y <= floor + 0.5) {
          const down = -this.vel.y, sp = this.vel.length();
          const want = (act && act.onLand) || down > 2.5 || (sp < 5 && (I.held.descend || (I.descendAxis || 0) > 0.5));
          if (want) { this.pos.y = floor; this.land(down, water, sp); }
          else { this.pos.y = Math.max(this.pos.y, floor + 0.5); if (this.vel.y < 0) this.vel.y = 0; }
        }
      }
    }
    updateVisual(dt) {
      const S = G.Poses, P = G.P, tgt = this.anim.tgt, sp = this.vel.length(), hs = Math.hypot(this.vel.x, this.vel.z);
      const act = this.combat.action; let rate = 14, state = 'idle';
      // lean into flight only when travelling horizontally (or diving fast); a slow float down stays upright
      let fb = this.mode === 'flight' ? Math.max(G.sstep(4, 30, hs) * 0.82 + G.sstep(120, 420, sp) * 0.18, G.sstep(45, 120, -this.vel.y)) : 0;
      if (act && act.bodyFly != null) fb = act.bodyFly;
      this.flightBlend = G.damp(this.flightBlend, fb, act ? 14 : 6, dt);
      if (act) { act.pose(tgt); rate = act.rate || 30; state = act.anim || 'attack'; }
      else if (this.lock && this.lock.type === 'superland') { tgt.set(S.SUPERLAND); rate = 32; state = 'superland'; }
      else if (this.mode === 'flight') {
        P.blend(tgt, S.HOVER, S.FLY, G.sstep(3, 25, hs)); P.blend(tgt, tgt, S.FLYFAST, G.sstep(60, 200, sp)); P.blend(tgt, tgt, S.FLYSUPER, G.sstep(300, 650, sp));
        const b = Math.sin(G.now * 2.1); tgt[G.J.thL * 3] += b * 0.05; tgt[G.J.thR * 3] -= b * 0.05;
        state = hs < 3 ? 'hover' : sp < 60 ? 'fly' : 'flyfast'; rate = 9;
      } else if (this.mode === 'air') { P.blend(tgt, S.FALL, S.JUMP, G.sstep(-6, 3, this.vel.y)); state = this.vel.y > 0 ? 'jump' : 'fall'; rate = 10; }
      else {
        const K = C.ground;
        const k = hs < 0.15 ? 0 : hs <= K.walk ? hs / K.walk : hs <= K.run ? 1 + (hs - K.walk) / (K.run - K.walk) : 2 + Math.min(1, (hs - K.run) / (K.sprint - K.run));
        const stride = k < 1 ? 1.4 : k < 2 ? G.lerp(1.4, 2.3, k - 1) : hs <= K.sprint ? G.lerp(2.3, 3.4, k - 2) : 3.4 + (hs - K.sprint) * 0.11; // super-speed: legs blur at ~8 strides/s
        this.phase += dt * (hs / stride) * Math.PI * 2;
        G.Anim.loco(tgt, this.phase, k, this.combat.inCombat && hs < 3 ? S.GUARD : S.IDLE);
        if (k < 0.05) { const br = Math.sin(G.now * 1.7) * 0.02; tgt[G.J.chest * 3] += br; tgt[G.J.shL * 3 + 2] += br; tgt[G.J.shR * 3 + 2] -= br; }
        if (this.lock && this.lock.type === 'soft') P.blend(tgt, tgt, S.LAND, 1 - this.lock.t / this.lock.dur);
        state = k < 0.1 ? 'idle' : k < 1.5 ? 'walk' : k < 2.5 ? 'run' : 'sprint'; rate = 16;
      }
      if (G.Cane.held && !act && !this.dead) { // carrying the candy cane: both hands on the grip, resting on the shoulder
        const H = G.Poses.CANE.hold.pose, J = G.J;
        for (const j of [J.shL, J.elL, J.haL, J.shR, J.elR, J.haR]) for (let a = 0; a < 3; a++) tgt[j * 3 + a] = H[j * 3 + a];
      }
      this.anim.update(dt, rate); this.animState = state;
      // body orientation: upright (yaw) blended into "flying" (body axis along travel, belly toward ground)
      const R = this.rig.root;
      this.sinkY = G.damp(this.sinkY || 0, this.mode === 'ground' && this.pos.y - this.floor < 0.05 ? G.Snow.sink(this.pos) : 0, 10, dt);
      R.position.set(this.pos.x, this.pos.y + this.rig.hipH - this.sinkY, this.pos.z);
      qa.setFromAxisAngle(UP, this.yaw);
      if (this.flightBlend > 0.01) {
        const by = t1; if (act && act.flyDir) by.copy(act.flyDir); else if (sp > 0.5) by.copy(this.vel).divideScalar(sp); else by.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        const bz = t2.copy(DOWN).addScaledVector(by, -DOWN.dot(by));
        if (bz.lengthSq() < 0.06) bz.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).addScaledVector(by, -by.dot(t3.set(Math.sin(this.yaw), 0, Math.cos(this.yaw))));
        bz.normalize(); const bx = t3.crossVectors(by, bz).normalize(); bz.crossVectors(bx, by);
        m4.makeBasis(bx, by, bz); qb.setFromRotationMatrix(m4);
        qc.setFromAxisAngle(by, this.bank * G.SET.bank * 0.9 + this.bank * 0.1);
        qb.premultiply(qc);
        qa.slerp(qb, this.flightBlend);
      }
      // smooth the body's turn so snapping onto a new target reads as a quick pivot, not a pop
      if (!this.visQ) this.visQ = qa.clone(); else this.visQ.slerp(qa, 1 - Math.exp(-24 * dt));
      R.quaternion.copy(this.visQ);
      if (act && act.spin) R.quaternion.multiply(qc.setFromAxisAngle(act.spinAxis || UP, act.spin));
      if (this.mode === 'flight' && hs < 3) R.position.y += Math.sin(G.now * 2.2) * 0.05;
      this.center.copy(R.position);
      if (this.gltf) this.gltf.update(dt, this);
    }
    shift(dx, dz) { this.pos.x -= dx; this.pos.z -= dz; this.center.x -= dx; this.center.z -= dz; }
  };
})();
