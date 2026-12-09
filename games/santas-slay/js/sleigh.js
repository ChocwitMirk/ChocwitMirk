// Sleigh Escape: Santa flies his sleigh, piled high with presents, to a drop-off far across the North Pole while a
// squadron of elf jets chases him down and shoots candy-coloured bolts at the cargo. Every bolt that lands knocks a
// present off the pile. Weave, boost, dodge-roll (a dodge is a barrel roll: bolts pass through) and punch the jets
// out of the sky. Reach the drop-off before time runs out with presents left to win.
(() => {
  const V = THREE.Vector3, $ = (id) => document.getElementById(id);
  const t1 = new V(), t2 = new V(), t3 = new V(), UP = new V(0, 1, 0), FWD = new V(0, 0, 1), q1 = new THREE.Quaternion();
  const local = (a, out) => out.set(a.x - G.origin.x, a.y, a.z - G.origin.z);
  const WRAPS = [[0xc8102e, 0xffd24a], [0x1d7a35, 0xd8202a], [0x2453b8, 0xf2f2f2], [0xf2f2f2, 0xd8202a], [0x7a2bb8, 0xffd24a], [0xffc94a, 0x1d7a35]];

  G.Sleigh = {
    on: false, jets: [], bolts: [], drops: [],
    buildSleigh() {
      const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0.15 }, o));
      const red = M(0xb3121f, { roughness: 0.35 }), gold = M(0xffc94a, { roughness: 0.25, metalness: 0.85 }), dark = M(0x3a0a0e, { roughness: 0.6 });
      const g = new THREE.Group(), add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
      add(new THREE.BoxGeometry(1.5, 0.55, 2.3), red, 0, 0, 0);                       // the tub
      add(new THREE.BoxGeometry(1.5, 1.0, 0.22), red, 0, 0.45, -1.05, -0.18);        // high back
      add(new THREE.BoxGeometry(1.52, 0.08, 2.32), gold, 0, 0.3, 0);                 // gold trim
      add(new THREE.BoxGeometry(1.3, 0.12, 0.6), dark, 0, 0.3, -0.55);               // seat
      const curl = new THREE.TorusGeometry(0.42, 0.11, 8, 18, Math.PI * 1.2);
      add(curl, red, 0, 0.2, 1.15, 0, Math.PI / 2, 0.3);                             // curled front
      const rail = new THREE.BoxGeometry(0.07, 0.07, 2.9), hook = new THREE.TorusGeometry(0.3, 0.05, 6, 12, Math.PI);
      for (const sx of [-0.62, 0.62]) {
        add(rail, gold, sx, -0.62, 0.05); add(hook, gold, sx, -0.32, 1.48, 0, Math.PI / 2, -Math.PI / 2);   // runners curling up at the front
        for (const sz of [-0.75, 0.75]) add(new THREE.BoxGeometry(0.06, 0.36, 0.06), gold, sx, -0.42, sz);   // struts
      }
      // the present pile
      const box = new THREE.BoxGeometry(1, 1, 1), gifts = [];
      for (let i = 0; i < this.n; i++) {
        const [a, b] = WRAPS[i % WRAPS.length], gg = new THREE.Group(), w = G.rand(0.32, 0.5), h = G.rand(0.28, 0.45);
        const m = new THREE.Mesh(box, M(a, { roughness: 0.55 })); m.scale.set(w, h, w); m.castShadow = true; gg.add(m);
        const r1 = new THREE.Mesh(box, M(b, { roughness: 0.3, metalness: 0.4 })); r1.scale.set(w * 1.03, h * 1.03, 0.07); gg.add(r1);
        const r2 = new THREE.Mesh(box, r1.material); r2.scale.set(0.07, h * 1.03, w * 1.03); gg.add(r2);
        const row = Math.floor(i / 4), col = i % 4;
        gg.position.set((col % 2 ? 0.3 : -0.3) + G.rand(-0.05, 0.05), 0.5 + row * 0.38 + h / 2, (col < 2 ? 0.25 : 0.75) + G.rand(-0.05, 0.05)); gg.rotation.y = G.rand(-0.5, 0.5);
        g.add(gg); gifts.push(gg);
      }
      g.traverse((o) => { o.frustumCulled = false; }); G.scene.add(g);
      this.gifts = gifts; return g;
    },
    pos(j, out) { return local(j.a, out); },
    near(p) { if (!this.on) return null; let best = null, bd = 24; for (const j of this.jets) { if (!j.alive) continue; const d = local(j.a, t1).distanceTo(p.center); if (d < bd) { bd = d; best = j; } } return best; },
    start(done, o = {}) {
      const p = G.player; this.abort(); this.done = done; this.opts = o; this.on = true;
      this.n = o.gifts || 12; this.left = this.n; this.t = o.time || 80; this.maxJ = o.jets || 4; this.spawned = 0; this.downed = 0; this.spawnT = 1.5; this.wayT = 0;
      if (p.mode !== 'flight') { p.energy = G.CFG.flight.energy; p.enterFlight(18); }
      const yaw = p.yaw; this.dest = new V(p.pos.x + G.origin.x + Math.sin(yaw) * 1100, 0, p.pos.z + G.origin.z + Math.cos(yaw) * 1100);
      this.sleigh = this.buildSleigh(); this.syaw = yaw;
      this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 400, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x60ff90, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      this.beacon.frustumCulled = false; G.scene.add(this.beacon);
      $('bonusTitle').textContent = '🛷 Sleigh Escape'; $('bonusLbl').textContent = 'Presents'; $('bonus').hidden = false; this.hud();
      G.UI.toast('SLEIGH ESCAPE! Fly the presents to the green beacon — elf jets incoming!', 'boom'); G.Audio.chime && G.Audio.chime(2);
      setTimeout(() => this.on && G.UI.toast('Dodge does a barrel roll (bolts pass through) · punch the jets out of the sky', 'hint'), 3200);
    },
    hud() { const s = Math.max(0, Math.ceil(this.t)), d = this.dest ? Math.round(Math.hypot(this.dest.x - G.player.pos.x - G.origin.x, this.dest.z - G.player.pos.z - G.origin.z)) : 0;
      $('bonusT').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('bonusN').textContent = `${this.left}/${this.n}`; $('bonusHint').textContent = `Drop-off ${d} m · roll (dodge) through the bolts`; },
    spawnJet(p) {
      const j = G.Chase.build(), back = this.syaw + Math.PI + G.rand(-0.7, 0.7), d = G.rand(140, 200);
      j.a.set(p.pos.x + G.origin.x + Math.sin(back) * d, p.pos.y + G.rand(-10, 25), p.pos.z + G.origin.z + Math.cos(back) * d);
      j.vel.set(Math.sin(this.syaw), 0, Math.cos(this.syaw)).multiplyScalar(60); j.slot = new V(G.rand(-16, 16), G.rand(-4, 9), G.rand(-38, -22)); j.fireT = G.rand(1.5, 3); j.hp = 2;
      this.jets.push(j); this.spawned++;
    },
    flyJet(j, dt, p, fwd) {
      // hold a slot behind and beside the sleigh, close in fast, then sit there firing
      const side = t1.set(fwd.z, 0, -fwd.x), lp = local(j.a, t2);
      const want = t3.copy(p.pos).addScaledVector(side, j.slot.x).addScaledVector(fwd, j.slot.z); want.y = p.pos.y + j.slot.y + Math.sin(G.now * 1.3 + j.seed) * 3;
      want.x += Math.sin(G.now * 0.9 + j.seed) * 5;
      const to = want.sub(lp), d = to.length(), ps = Math.max(40, Math.hypot(p.vel.x, p.vel.z));
      const sp = j.spinT > 0 ? ps * 0.5 : Math.min(ps * 1.25 + d * 0.8, ps + 120);
      const v = to.normalize().multiplyScalar(sp); j.vel.lerp(v, Math.min(1, dt * (j.spinT > 0 ? 0.5 : 2.2)));
      j.a.addScaledVector(j.vel, dt); const ground = G.world.floorAt(j.a.x - G.origin.x, j.a.z - G.origin.z); if (j.a.y < ground + 6) j.a.y = ground + 6;
      local(j.a, j.root.position);
      const look = t1.subVectors(p.center, j.root.position).normalize().lerp(t2.copy(j.vel).normalize(), 0.5).normalize(); q1.setFromUnitVectors(FWD, look); j.root.quaternion.copy(q1);
      if (j.spinT > 0) { j.spinT -= dt; j.body.rotation.z += dt * 14; } else j.body.rotation.z = G.damp(j.body.rotation.z % 6.283, Math.sin(G.now * 2 + j.seed) * 0.35, 4, dt);
      j.flame.scale.set(1, 1, 0.9 + Math.random() * 0.6);
      // shoot: a lead shot at the sleigh
      j.fireT -= dt; const pd = j.root.position.distanceTo(p.center);
      if (j.fireT <= 0 && pd < 120 && j.spinT <= 0) { j.fireT = G.rand(1.1, 2.2); this.fire(j, p, pd); }
    },
    fire(j, p, pd) {
      let b = this.bolts.find((x) => !x.alive);
      if (!b) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7dff5a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })); m.frustumCulled = false; G.scene.add(m); b = { m, a: new V(), v: new V() }; this.bolts.push(b); }
      const from = local(j.a, t1).clone(), T = pd / 110, aim = t2.copy(p.center).addScaledVector(p.vel, T * 0.85);
      b.v.subVectors(aim, from).setLength(110); b.a.set(from.x + G.origin.x, from.y, from.z + G.origin.z); b.alive = true; b.life = 2.2; b.m.visible = true;
      b.m.material.color.set(Math.random() < 0.5 ? 0x7dff5a : 0xff4a3a); G.Audio.whoosh && G.Audio.whoosh(3);
    },
    loseGift(at) {
      if (this.left <= 0) return; this.left--; const g = this.gifts[this.left]; if (!g) return;
      g.updateMatrixWorld(true); const w = new THREE.Vector3(); g.getWorldPosition(w); this.sleigh.remove(g); G.scene.add(g); g.position.copy(w);
      this.drops.push({ g, a: new V(w.x + G.origin.x, w.y, w.z + G.origin.z), v: new V(G.rand(-6, 6), G.rand(2, 8), G.rand(-6, 6)).addScaledVector(G.player.vel, 0.3), w: new V(G.rand(-6, 6), G.rand(-6, 6), G.rand(-6, 6)), life: 6 });
      G.fx.sparks(at, UP, 20, [1, 0.6, 0.3], 9); G.fx.flash(at, 2.5, [1, 0.6, 0.3], 0.15); G.camRig.shake(0.25); G.Audio.impact && G.Audio.impact(0.6);
      G.UI.toast(this.left ? `A present fell off! ${this.left} left` : 'The sleigh is empty!', 'big');
    },
    hit(j, dir) { // punched or lasered
      if (!j.alive) return; const at = local(j.a, t1).clone(); j.hp--; G.Audio.punch(3); G.hitstop(0.05); G.camRig.shake(0.25);
      G.fx.sparks(at, dir, 26, [1, 0.85, 0.5], 12); G.fx.flash(at, 3, [1, 0.8, 0.5], 0.15);
      if (j.hp > 0) { j.spinT = 1.4; j.vel.addScaledVector(dir, 20); G.Comic.maybe(at, 3, 0.3); return; }
      j.alive = false; j.root.visible = false; this.downed++;
      G.fx.flash(at, 12, [1, 0.6, 0.2], 0.45); G.fx.sparks(at, UP, 80, [1, 0.55, 0.15], 22); G.fx.sparks(at, UP, 30, [0.2, 0.2, 0.22], 7);
      G.Audio.boom && G.Audio.boom(); G.camRig.shake(0.5); G.slowmo(0.2, 0.4); G.Comic.cd = 0; G.Comic.maybe(at, 5, 0.5);
      const p = G.player; p.hp = Math.min(p.maxHp, p.hp + 5); if (p.combat) p.combat.addCombo(2, 'hit');
      G.UI.toast('Jet down!', 'big'); setTimeout(() => G.scene.remove(j.root), 50);
    },
    update(dt) {
      // presents that fell off keep tumbling even after the round
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i]; d.life -= dt; d.v.y -= 9.8 * dt; d.a.addScaledVector(d.v, dt); d.g.rotation.x += d.w.x * dt; d.g.rotation.z += d.w.z * dt;
        const fl = G.world.floorAt(d.a.x - G.origin.x, d.a.z - G.origin.z) + 0.2; if (d.a.y < fl) { d.a.y = fl; d.v.set(0, 0, 0); d.w.set(0, 0, 0); }
        local(d.a, d.g.position); if (d.life <= 0) { G.scene.remove(d.g); this.drops.splice(i, 1); }
      }
      if (!this.on) return;
      const p = G.player; this.t -= dt;
      if (p.mode !== 'flight' && p.mode !== 'air') { p.energy = G.CFG.flight.energy; p.enterFlight(10); }
      if (p.mode === 'flight') { p.energy = G.CFG.flight.energy; p.flightT = Math.min(p.flightT || 0, 3); }
      // the sleigh rides under Santa, nose along his flight path
      const hs = Math.hypot(p.vel.x, p.vel.z); if (hs > 3) this.syaw = G.dampAngle(this.syaw, Math.atan2(p.vel.x, p.vel.z), 6, dt);
      const fwd = t3.set(Math.sin(this.syaw), 0, Math.cos(this.syaw)).clone();
      const S = this.sleigh; S.position.copy(p.pos).addScaledVector(UP, -0.35).addScaledVector(fwd, -0.3); S.rotation.set(G.clamp(-p.vel.y / 120, -0.4, 0.4), this.syaw, 0);
      if (p.combat.action && p.combat.action.kind === 'dodge') S.rotation.z += (p.combat.action.t || 0) * 18; // barrel roll
      if (hs > 30 && Math.random() < dt * 25) G.fx.glow.emit(S.position.x - fwd.x * 1.6, S.position.y - 0.5, S.position.z - fwd.z * 1.6, G.rand(-1, 1), G.rand(-1, 0.5), G.rand(-1, 1), 0.7, 0.3, 0.05, 1, 0.9, 0.5, 0.8, 1, 0); // sleigh-magic trail
      // jets
      if ((this.spawnT -= dt) <= 0 && this.jets.filter((j) => j.alive).length < this.maxJ) { this.spawnJet(p); this.spawnT = G.rand(3, 6); }
      for (const j of this.jets) if (j.alive) this.flyJet(j, dt, p, fwd);
      // bolts
      const rolling = p.combat.invulnerable() || (p.combat.action && p.combat.action.kind === 'dodge');
      for (const b of this.bolts) {
        if (!b.alive) continue; b.life -= dt; b.a.addScaledVector(b.v, dt); local(b.a, b.m.position);
        if (Math.random() < 0.6) G.fx.glow.emit(b.m.position.x, b.m.position.y, b.m.position.z, 0, 0, 0, 0.2, 0.5, 0.1, b.m.material.color.r, b.m.material.color.g, b.m.material.color.b, 0.7, 1, 0);
        if (b.m.position.distanceTo(S.position) < 2.3 || b.m.position.distanceTo(p.center) < 1.4) {
          b.alive = false; b.m.visible = false;
          if (rolling) { if (!this.toldRoll) { this.toldRoll = true; G.UI.toast('Barrel roll!', 'big'); } continue; }
          this.loseGift(b.m.position.clone()); p.hp = Math.max(1, p.hp - 3); G.fx.flash(p.center, 2, [1, 0.3, 0.2], 0.12);
        }
        if (b.life <= 0) { b.alive = false; b.m.visible = false; }
      }
      // the beacon and the finder
      local(this.dest, this.beacon.position); this.beacon.position.y = G.world.floorAt(this.beacon.position.x, this.beacon.position.z) + 200; this.beacon.material.opacity = 0.16 + Math.sin(G.realNow * 4) * 0.06;
      if ((this.wayT -= dt) <= 0) { this.wayT = 0.3; G.Finder.setWay({ ax: this.dest.x, az: this.dest.z, name: 'Drop-off', color: 0x60ff90, r: 6 }); }
      this.hud();
      const dd = Math.hypot(this.dest.x - p.pos.x - G.origin.x, this.dest.z - p.pos.z - G.origin.z);
      if (dd < 45) this.finish(true); else if (this.left <= 0 || this.t <= 0) this.finish(false);
    },
    finish(arrived) {
      this.on = false; const p = G.player, left = this.left, win = arrived && left > 0; $('bonus').hidden = true; G.Finder.setWay(G.Story.on ? G.Story.way : null);
      for (const j of this.jets) if (j.alive) { j.alive = false; G.scene.remove(j.root); }
      for (const b of this.bolts) { b.alive = false; b.m.visible = false; }
      if (this.beacon) { G.scene.remove(this.beacon); this.beacon = null; }
      setTimeout(() => { if (this.sleigh && !this.on) { G.scene.remove(this.sleigh); this.sleigh = null; } }, win ? 1800 : 300);
      if (win) { G.fx.flash(p.center, 10, [0.5, 1, 0.6], 0.4); for (let i = 0; i < 40; i++) G.fx.glow.emit(p.center.x, p.center.y, p.center.z, G.rand(-8, 8), G.rand(2, 12), G.rand(-8, 8), 1.2, 0.4, 0.1, G.rand(0.6, 1), G.rand(0.6, 1), 0.3, 1, 1, -6); }
      if (!win && this.opts && this.opts.story) {
        G.UI.toast(left <= 0 ? 'Every present got knocked off! Again!' : 'Too slow — the kids are waking up! Again!', 'boom'); const d = this.done, o = this.opts; this.done = null;
        setTimeout(() => { if (G.mode === 'game') this.start(d, o); }, 2600); return;
      }
      const lines = [];
      if (win && left >= this.n * 0.66) { G.Lives.n = Math.min(6, G.Lives.n + 1); G.UI.lives(); p.combat.meter = Math.max(p.combat.meter, 1); lines.push('+1 life', 'Naughty meter full'); }
      else if (win) { G.Buffs.armor = 15; lines.push('Frost Armor'); }
      G.UI.toast((win ? `DELIVERED! ${left}/${this.n} presents` : 'The sleigh didn\'t make it') + (lines.length ? ' · ' + lines.join(' · ') : ''), 'boom');
      const d = this.done; this.done = null; setTimeout(() => d && d(), 2200);
    },
    abort() {
      this.on = false; this.done = null; for (const j of this.jets) G.scene.remove(j.root); this.jets = [];
      for (const b of this.bolts) { b.alive = false; b.m.visible = false; }
      if (this.sleigh) { G.scene.remove(this.sleigh); this.sleigh = null; } if (this.beacon) { G.scene.remove(this.beacon); this.beacon = null; }
      const b = $('bonus'); if (b && $('bonusTitle').textContent.startsWith('🛷')) b.hidden = true;
    },
  };
})();
