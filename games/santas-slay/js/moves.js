// Moves added on top of the core combat:
//  G.Combo   - mixed-move combos: chain DIFFERENT moves (punch → snowball → slam…) inside ~2.4 s for bonus damage and a COMBO! pop
//  G.Exhaust - the Chimney Drop's exhaust gauge: drop again and again, but three in a row overheats it until it vents
//  G.Laser   - Laser Vision, unlocked by beating Dark Santa: hold L / hold D-pad ▼ / the Laser button to burn a beam from Santa's eyes
//  G.Gauges  - the two small HUD gauges for the above
(() => {
  const V = THREE.Vector3, $ = (id) => document.getElementById(id);
  const t1 = new V(), t2 = new V(), t3 = new V(), UP = new V(0, 1, 0);
  const local = (a, out) => out.set(a.x - G.origin.x, a.y, a.z - G.origin.z);

  // ------------------------------------------------------------------ combos
  const NAMES = { 2: 'COMBO!', 3: 'SUPER COMBO!', 4: 'MEGA COMBO!', 5: 'YULETIDE COMBO!', 6: 'NORSE GOD COMBO!' };
  G.Combo = {
    WINDOW: 2.4,
    MAP: { hit: 'punch', takedown: 'punch', snowball: 'snow', landing: 'slam', slam: 'slam', stun: 'frost', shock: 'wave', counter: 'counter', reflect: 'counter', laser: 'laser', grab: 'grab', launch: 'launch', cane: 'cane' },
    chain: [], last: -99, shown: 1, mulV: 1,
    note(src) {
      const k = this.MAP[src] || src; if (!k || G.mode !== 'game') return;
      if (G.now - this.last > this.WINDOW) { this.chain = []; this.shown = 1; this.mulV = 1; }
      this.last = G.now;
      if (this.chain[this.chain.length - 1] === k) return;
      this.chain.push(k); if (this.chain.length > 8) this.chain.shift();
      const n = new Set(this.chain).size; this.mulV = Math.min(2.2, 1 + 0.3 * (n - 1));
      if (n > this.shown) {
        this.shown = n; const c = this.chain, tail = c.slice(-3).join('>');
        const word = tail === 'punch>snow>slam' ? 'SNOWPLOW COMBO!' : tail === 'snow>punch>slam' ? 'SNOWBALL SLAMMER!' : tail === 'launch>punch>slam' ? 'CHIMNEY SWEEP!' : NAMES[Math.min(6, n)];
        const p = G.player; G.Comic.cd = 0; G.Comic.pop(t1.copy(p.center).addScaledVector(UP, 0.6), word); G.Comic.cd = G.realNow + 1.2;
        G.UI.toast(`${word.replace('!', '')} · ×${this.mulV.toFixed(1)} damage`, 'big'); G.Audio.chime && G.Audio.chime(Math.min(3, n - 1));
        G.Tut && G.Tut.ev('mix');
      }
    },
    mul() { return G.now - this.last > this.WINDOW ? 1 : this.mulV; },
    reset() { this.chain = []; this.shown = 1; this.mulV = 1; this.last = -99; },
  };

  // ------------------------------------------------------------------ Chimney Drop exhaust
  G.Exhaust = {
    heat: 0, over: false, warnT: 0, usedT: -99,
    blocked() { return this.over; },
    use() { this.heat = Math.min(1, this.heat + 0.34); this.usedT = G.now; if (this.heat >= 0.999) { this.over = true; G.UI.toast('Chimney overheated! Venting…', 'hint'); } },
    deny() { if (G.realNow > this.warnT) { this.warnT = G.realNow + 1.5; G.UI.toast('Chimney\'s still smoking — it vents in a sec!', 'hint'); } },
    update(dt) {
      const vent = this.over ? 0.75 : G.now - this.usedT > 0.6 ? 0.45 : 0;
      this.heat = Math.max(0, this.heat - vent * dt); if (this.over && this.heat <= 0) { this.over = false; G.UI.toast('Chimney Drop ready', 'hint'); }
      if (this.heat > 0.05 && Math.random() < dt * (this.over ? 30 : 10)) { // a puff of chimney smoke off Santa's back
        const p = G.player; G.fx.dust.emit(p.center.x, p.center.y + 0.6, p.center.z, G.rand(-0.4, 0.4), G.rand(1, 2.2), G.rand(-0.4, 0.4), G.rand(0.8, 1.4), 0.25, 1.1, 0.22, 0.2, 0.2, 0.5, 0.6, -0.5);
      }
    },
  };

  // ------------------------------------------------------------------ Laser Vision
  G.Laser = {
    heat: 0, over: false, firing: false, holdT: -1, tick: 0, hitCD: new Map(),
    has() { return !!G.SET.laser; },
    unlock() {
      if (G.SET.laser) return; G.SET.laser = true; G.saveSettings && G.saveSettings();
      setTimeout(() => { G.UI.toast('LASER VISION UNLOCKED!', 'boom'); G.Audio.chime && G.Audio.chime(3); if (G.Unlocks) { G.Unlocks.queue.push('laser'); G.Unlocks.showNext(); } }, 2200);
    },
    build() {
      const beam = (r, col, op) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.frustumCulled = false; G.scene.add(m); return m; };
      const eyeMat = new THREE.SpriteMaterial({ map: G.director.tex.yellow, color: 0xff3018, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      this.m = { outer: [beam(0.13, 0xff1a0a, 0.5), beam(0.13, 0xff1a0a, 0.5)], core: [beam(0.04, 0xfff0e0, 0.95), beam(0.04, 0xfff0e0, 0.95)], eyes: [0, 1].map(() => { const s = new THREE.Sprite(eyeMat); s.scale.setScalar(0.3); s.visible = false; G.scene.add(s); return s; }) };
    },
    draw(m, a, b, w) { const d = t2.subVectors(b, a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(w, l, w); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.visible = true; },
    hide() { if (!this.m) return; for (const k of ['outer', 'core', 'eyes']) this.m[k].forEach((x) => (x.visible = false)); },
    eye(p, out) {
      const g = p.gltf, m = g && g.map && g.map.find((x) => x.j === G.J.head);
      if (m && m.bone) { m.bone.getWorldPosition(out); out.y += 0.05; } else out.copy(p.center).addScaledVector(UP, 0.55);
      return out.add(t3.set(Math.sin(p.yaw) * 0.16, 0, Math.cos(p.yaw) * 0.16));
    },
    targets() { // everything a beam can burn
      const out = [];
      for (const e of G.director.enemies) if (e.active && e.alive && !e.sleeping) out.push({ e, c: e.center, r: 0.55 * e.size + 0.35 });
      for (const sys of [G.Chase, G.Sleigh]) if (sys && sys.on) for (const j of sys.jets) if (j.alive) out.push({ j, sys, c: local(j.a, new V()), r: 2.2 });
      return out;
    },
    // gamepad: hold D-pad ▼ (a tap is still the Jingle Wave); keyboard: hold L; touch: the Laser button
    input(I, dt) {
      if (!this.has()) return false;
      const want = !!I.held.laser; let pad = false;
      if (I.pressed.shock) this.holdT = 0;
      if (this.holdT >= 0) {
        if (I.held.shock) { this.holdT += dt; if (this.holdT > 0.3) pad = true; }
        else { if (this.holdT <= 0.3) G.player.combat.request('shock', I); this.holdT = -1; }
      }
      return want || pad;
    },
    update(dt, I) {
      const p = G.player; if (!p || p.dead || G.mode !== 'game') { this.firing = false; this.hide(); return; }
      if (!this.m) this.build();
      const want = this.input(I, dt) && !G.locked && !G.Talk.on && !(p.combat.action && p.combat.action.kind === 'grab');
      if (this.over && this.heat <= 0.2) this.over = false;
      const on = want && !this.over;
      if (want && this.over && G.realNow > (this.warnT || 0)) { this.warnT = G.realNow + 1.5; G.UI.toast('Eyes overheated! Blink it off…', 'hint'); }
      if (!on) { this.firing = false; this.hide(); this.heat = Math.max(0, this.heat - dt * (this.over ? 0.45 : 0.6)); return; }
      if (!this.firing) { this.firing = true; G.Audio.whoosh && G.Audio.whoosh(2.4); G.Tut && G.Tut.ev('laser'); }
      this.heat += dt / 3.2; if (this.heat >= 1) { this.heat = 1; this.over = true; this.firing = false; this.hide(); return; }
      // aim: where the camera looks, snapping onto the closest enemy near the crosshair
      const eye = this.eye(p, new V()), dir = G.camera.getWorldDirection ? G.camera.getWorldDirection(new V()) : new V(0, 0, -1).applyQuaternion(G.camera.quaternion);
      let best = null, ba = 0.28;
      for (const t of this.targets()) { const to = t1.subVectors(t.c, eye), d = to.length(); if (d > 75 || d < 0.5) continue; const a = Math.acos(G.clamp(to.divideScalar(d).dot(dir), -1, 1)); if (a < ba) { ba = a; best = t; } }
      if (best) dir.subVectors(best.c, eye).normalize();
      if (p.mode === 'ground') p.yaw = G.dampAngle(p.yaw, Math.atan2(dir.x, dir.z), 14, dt);
      // march the beam until it hits snow or a body
      let end = null, hit = null;
      for (let s = 1; s <= 75 && !end; s += 1) {
        const q = t1.copy(eye).addScaledVector(dir, s);
        for (const t of this.targets()) if (t.c.distanceTo(q) < t.r) { hit = t; end = q.clone(); break; }
        if (!end && q.y < G.world.floorAt(q.x, q.z)) end = q.clone();
      }
      if (!end) end = eye.clone().addScaledVector(dir, 75);
      // two beams, one from each eye
      const rx = Math.cos(p.yaw) * 0.045, rz = -Math.sin(p.yaw) * 0.045, w = 1 + Math.sin(G.realNow * 45) * 0.18;
      for (let i = 0; i < 2; i++) {
        const sd = i ? 1 : -1, a = t3.set(eye.x + rx * sd, eye.y, eye.z + rz * sd);
        this.draw(this.m.outer[i], a, end, w); this.draw(this.m.core[i], a, end, 1); this.m.eyes[i].position.copy(a); this.m.eyes[i].visible = true;
      }
      if (Math.random() < 0.7) G.fx.sparks(end, t2.copy(dir).negate(), 3, [1, 0.5, 0.25], 6, 0.2);
      if (!hit && Math.random() < dt * 14) G.fx.dust.emit(end.x, end.y + 0.1, end.z, G.rand(-0.5, 0.5), G.rand(1.5, 3), G.rand(-0.5, 0.5), G.rand(0.6, 1), 0.3, 1.2, 0.9, 0.92, 0.95, 0.5, 0.6, -0.5); // melting snow steam
      // damage, a few times a second
      this.tick -= dt;
      if (hit && this.tick <= 0) {
        this.tick = 0.12; const key = hit.e || hit.j, now = G.now;
        if (hit.j) { if ((this.hitCD.get(key) || 0) < now) { this.hitCD.set(key, now + 0.55); hit.sys.hit(hit.j, dir.clone()); G.Combo.note('laser'); } }
        else {
          const e = hit.e, r = e.receiveHit({ dmg: 0.9 * G.Combo.mul(), power: 1.3, dir: t2.copy(dir).setY(0).normalize().clone(), laser: true });
          G.fx.flash(end, 1.2, [1, 0.35, 0.2], 0.08); if (r !== 'none') { G.Combo.note('laser'); p.combat.addCombo(1, 'laser'); }
          if (r === 'ko') G.Comic.maybe(e.center, 3, 0.3);
        }
      }
    },
  };

  // ------------------------------------------------------------------ HUD gauges
  G.Gauges = {
    build() {
      const box = document.createElement('div'); box.id = 'gauges';
      box.innerHTML = '<div class="gg" id="ggChim"><span>Chimney</span><b><i></i></b></div><div class="gg" id="ggLaser"><span>Laser</span><b><i></i></b></div>';
      document.body.appendChild(box); this.el = box; this.ch = $('ggChim'); this.la = $('ggLaser');
    },
    update() {
      if (!this.el) { if (!document.body) return; this.build(); }
      const ex = G.Exhaust, la = G.Laser, showC = G.mode === 'game' && (ex.heat > 0.01 || ex.over), showL = G.mode === 'game' && la.has() && (la.heat > 0.01 || la.firing);
      this.ch.style.display = showC ? '' : 'none'; this.la.style.display = showL ? '' : 'none';
      if (showC) { this.ch.querySelector('i').style.transform = `scaleX(${ex.heat.toFixed(3)})`; this.ch.classList.toggle('over', ex.over); }
      if (showL) { this.la.querySelector('i').style.transform = `scaleX(${la.heat.toFixed(3)})`; this.la.classList.toggle('over', la.over); }
    },
  };
})();
