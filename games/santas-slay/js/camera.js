// Activity-aware third-person camera: ground / combat framing / hover / speed-scaled flight, collision, banking, shake.
(function () {
  const V = THREE.Vector3, K = G.CFG.cam;
  const t1 = new V(), t2 = new V(), t3 = new V();
  G.CameraRig = class {
    constructor(cam, world) {
      this.cam = cam; this.world = world;
      this.yaw = Math.PI; this.pitch = 0.16; this.dist = K.ground; this.fov = K.fov; this.roll = 0;
      this.focus = new V(); this.lag = new V(); this.trauma = 0; this.vib = 0; this.combatW = 0; this.zoomFx = 0;
      this.fwd = new V(); this.right = new V(); this.fwdFlat = new V(); this.rightFlat = new V();
      this.inited = false; this.collDist = 99; this.lastLook = -99; this.autoW = 0;
    }
    shake(a) { this.trauma = Math.min(1.1, this.trauma + a); }
    vibrate(a) { this.vib = Math.max(this.vib, a); }
    input(I) {
      if (Math.abs(I.look.x) + Math.abs(I.look.y) > 1e-4) this.lastLook = G.realNow; // manual look takes over from the auto camera for a moment
      this.yaw -= I.look.x; this.pitch = G.clamp(this.pitch + I.look.y, -1.25, 1.4);
      this.vectors();
    }
    vectors() {
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      this.fwd.set(sy * cp, -sp, cy * cp); this.right.set(-cy, 0, sy);
      this.fwdFlat.set(sy, 0, cy); this.rightFlat.copy(this.right);
    }
    update(dt, rdt, p) {
      const sp = p.vel.length(), fly = p.mode === 'flight';
      const combat = p.combat.inCombat && !fly ? 1 : 0;
      this.combatW = G.damp(this.combatW, combat, 3, rdt);
      // combat camera: swing round behind Santa so the enemy you're fighting (or the one about to hit you) is in view
      const look = this.fightFocus(p), wantAuto = G.SET.combatCam !== false && look && !fly && this.combatW > 0.3 && G.realNow - this.lastLook > 1.1 && !G.Title.on;
      this.autoW = G.damp(this.autoW, wantAuto ? 1 : 0, 2.5, rdt);
      if (look && this.autoW > 0.01) {
        const dx = look.pos.x - p.pos.x, dz = look.pos.z - p.pos.z, dd = Math.hypot(dx, dz);
        if (dd > 0.8) {
          const yawT = Math.atan2(dx, dz) + 0.32; // a little off-axis so Santa doesn't block the enemy
          let dy = ((yawT - this.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
          const step = Math.sign(dy) * Math.min(Math.abs(dy), Math.abs(dy) * (1 - Math.exp(-2.6 * rdt)) * this.autoW, 3.2 * rdt);
          this.yaw += step;
          const big = look.type && look.type.boss ? 0.42 : 0.3; this.pitch = G.damp(this.pitch, big, 2 * this.autoW, rdt);
          this.vectors();
        }
      }
      // distance by activity
      let want;
      if (fly) want = G.lerp(K.hover, K.flightMax, G.sstep(5, 420, sp)) + 3 * G.sstep(1500, 6000, sp);
      else want = G.lerp(K.ground, K.combat + p.combat.spread * 0.25, this.combatW);
      const boss = !fly && G.director.enemies.find((e) => e.type.boss && e.active && e.alive && e.pos.distanceTo(p.pos) < 40);
      if (boss) want += 4.5; // frame the giant
      if (G.TOUCH && !fly) want += 1.2 * this.combatW; // phones: a little wider in fights
      if (p.lock && p.lock.type === 'superland') want += 1.2;
      want -= this.zoomFx * 1.8;
      this.dist = G.damp(this.dist, want, 3.2, rdt);
      // focus: chest height, slight combat bias toward the fight, bounded velocity lag in flight
      const tgt = t1.copy(p.center); tgt.y += fly ? 0.35 : 0.55 - (p.lock && p.lock.type === 'superland' ? 0.3 : 0);
      if (this.combatW > 0.01 && p.combat.centroid) tgt.lerp(t2.copy(p.combat.centroid).setY(tgt.y), 0.22 * this.combatW);
      const lagT = t2.copy(p.vel).multiplyScalar(fly ? -0.012 : -0.03); if (lagT.length() > 2.2) lagT.setLength(2.2);
      this.lag.x = G.damp(this.lag.x, lagT.x, 4, rdt); this.lag.y = G.damp(this.lag.y, lagT.y, 4, rdt); this.lag.z = G.damp(this.lag.z, lagT.z, 4, rdt);
      if (!this.inited || fly || sp > 30) this.focus.copy(tgt);
      else { this.focus.x = G.damp(this.focus.x, tgt.x, 18, rdt); this.focus.y = G.damp(this.focus.y, tgt.y, 12, rdt); this.focus.z = G.damp(this.focus.z, tgt.z, 18, rdt); }
      this.inited = true;
      const f = t3.copy(this.focus).add(this.lag);
      // fov
      // portrait phones: widen the vertical FOV so the horizontal view stays about 70°
      const asp = this.cam.aspect || 1.6, hfov = 70 * Math.PI / 180;
      let fov = asp < 1.25 ? Math.min(98, Math.max(K.fov, (2 * Math.atan(Math.tan(hfov / 2) / asp) * 180) / Math.PI)) : K.fov;
      if (G.SET.fovFx) fov += (fly ? 22 * G.sstep(30, 600, sp) + 6 * G.sstep(1500, 6000, sp) : 16 * G.sstep(15, 340, sp)) + 3 * this.combatW - this.zoomFx * 8;
      this.fov = G.damp(this.fov, fov, 4, rdt);
      if (Math.abs(this.cam.fov - this.fov) > 0.01) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); G.updatePointScale(); }
      // position + collision
      const sh = (1 - G.sstep(5, 60, sp)) * 0.32;
      const desired = t2.copy(f).addScaledVector(this.fwd, -this.dist).addScaledVector(this.right, sh);
      const frac = this.world.camRay(f, desired, 0.25);
      const target = Math.max(0.9, this.dist * frac);
      this.collDist = target < this.collDist ? target : G.damp(this.collDist, target, 3, rdt);
      const pos = this.cam.position.copy(f).addScaledVector(this.fwd, -this.collDist).addScaledVector(this.right, sh * frac);
      const fl = this.world.terrainAt(pos.x, pos.z) + 0.5; if (pos.y < fl) pos.y = fl;
      // shake & reentry vibration (scaled by setting)
      this.trauma = Math.max(0, this.trauma - rdt * 1.6);
      const s = (this.trauma * this.trauma + this.vib) * G.SET.shake; this.vib = 0;
      const T = G.realNow;
      if (s > 0.0005) pos.add(t1.set(Math.sin(T * 47) * s * 0.35, Math.sin(T * 39 + 1) * s * 0.3, Math.cos(T * 43) * s * 0.35));
      // banking
      this.roll = G.damp(this.roll, fly ? -p.bank * 0.22 * G.SET.bank : 0, 4, rdt);
      this.cam.up.set(0, 1, 0).applyAxisAngle(this.fwd, this.roll + (s > 0.0005 ? Math.sin(T * 31) * s * 0.02 : 0));
      this.cam.lookAt(t1.copy(pos).add(this.fwd));
    }
    fightFocus(p) { // an attacker about to strike beats your current target
      let best = null, bt = 9;
      for (const e of G.director.enemies) if (e.active && e.alive && !e.sleeping && e.isThreat() && e.pos.distanceTo(p.pos) < 12) { const t = e.timeToHit(); if (t < bt) { bt = t; best = e; } }
      if (best) return best;
      const t = p.combat.target; if (t && t.alive && t.active && t.pos.distanceTo(p.pos) < 15) return t;
      return p.combat._focus || null;
    }
    shift(dx, dz) { this.focus.x -= dx; this.focus.z -= dz; this.cam.position.x -= dx; this.cam.position.z -= dz; }
  };
})();
