// Jet Chase: evil elves bolt with the stolen presents in little jet planes. Boost to catch them, punch them out of the sky
// (two hits: the first sends one spinning, the second blows it up). Get every jet before the clock runs out.
// Also: G.Comic, the comic-book hit words ("HALLS ARE DECKED!") that now and then pop on a big hit.
(() => {
  const V = THREE.Vector3, $ = (id) => document.getElementById(id);
  const t1 = new V(), t2 = new V(), t3 = new V(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4();
  const UP = new V(0, 1, 0), FWD = new V(0, 0, 1);

  G.Comic = {
    words: ['HALLS ARE DECKED!', 'MISTLEFOES!', 'SLEIGHED!', 'JINGLE SMELLS!', 'FA-LA-LA-LAMBASTED!', 'HO-HO-HOLY SMOKES!', 'YULE BE SORRY!', 'SNOW WAY!', 'GIFT WRAPPED!',
      'EGG-NOGGINED!', 'TINSEL-TOWNED!', 'BAH! HUMBUGGED!', 'COAL DELIVERY!', 'BLITZENED!', 'STOCKING STUFFED!', 'DECK THE JAWS!', 'ELF-DESTRUCT!', 'NUTCRACKED!', 'SNOWPLOWED!', 'FROSTY THE NO-MAN!'],
    cd: 0, last: '',
    maybe(pos, power, chance) { // now and then, never twice in a row
      if (G.realNow < this.cd || G.mode !== 'game') return;
      if (Math.random() > (chance != null ? chance : power >= 3 ? 0.4 : 0.22)) return;
      this.pop(pos);
    },
    pop(pos, word) {
      const cam = G.camera; if (!cam || !pos) return;
      const v = t3.copy(pos); v.y += 1.2; v.project(cam); if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) return;
      let w = word; if (!w) { do w = this.words[(Math.random() * this.words.length) | 0]; while (w === this.last); } this.last = w;
      const el = document.createElement('div'); el.className = 'comic c' + ((Math.random() * 3) | 0); el.textContent = w;
      const x = G.clamp((v.x * 0.5 + 0.5) * innerWidth, 110, innerWidth - 110), y = G.clamp((-v.y * 0.5 + 0.5) * innerHeight - 40, 90, innerHeight - 140);
      el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.setProperty('--r', (Math.random() * 20 - 10).toFixed(1) + 'deg');
      document.body.appendChild(el); setTimeout(() => el.remove(), 1250); this.cd = G.realNow + 3.5;
    },
  };

  const local = (a, out) => out.set(a.x - G.origin.x, a.y, a.z - G.origin.z);

  G.Chase = {
    on: false, jets: [], bits: [],
    template() { // the jet model, sized to ~3.4 m nose to tail and turned to fly along +z
      if (this.tpl) return this.tpl;
      const g = G.CHARS && G.CHARS.jet; if (!g || !g.scene || !g.scene.clone) return null;
      const src = g.scene, box = new THREE.Box3().setFromObject(src), cx = (box.min.x + box.max.x) / 2, cy = (box.min.y + box.max.y) / 2, cz = (box.min.z + box.max.z) / 2;
      const s = 3.4 / Math.max(0.01, box.max.x - box.min.x);
      const rot = new THREE.Group(); rot.rotation.y = Math.PI / 2; // the model's nose points down -x
      const c = src.clone(true); c.scale.setScalar(s); c.position.set(-cx * s, -cy * s, -cz * s); rot.add(c);
      c.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      return (this.tpl = rot);
    },
    simple() { // only if the model never loaded
      const g = new THREE.Group(), grey = new THREE.MeshStandardMaterial({ color: 0x8a93a3, roughness: 0.5 }), red = new THREE.MeshStandardMaterial({ color: 0xc0182a, roughness: 0.5 });
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 3, 10), grey); b.rotation.x = Math.PI / 2; g.add(b);
      const w = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.9), red); g.add(w);
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.6), red); f.position.set(0, 0.45, -1.2); g.add(f);
      return g;
    },
    mats() {
      if (this.M) return this.M;
      return (this.M = {
        hat: new THREE.MeshStandardMaterial({ color: 0x1f8a3a, roughness: 0.7 }), pom: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }),
        gift: new THREE.MeshStandardMaterial({ color: 0xd4202c, roughness: 0.5 }), ribbon: new THREE.MeshStandardMaterial({ color: 0xffd34a, roughness: 0.35, metalness: 0.4 }),
        flame: new THREE.MeshBasicMaterial({ color: 0xff9a30, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
        core: new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
        bit: [new THREE.MeshStandardMaterial({ color: 0x8a93a3, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: 0xc0182a, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.6 })],
      });
    },
    build() {
      const M = this.mats(), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
      const tpl = this.template(); body.add(tpl ? tpl.clone(true) : this.simple());
      // the elf pilot's pointy hat sticking out of the cockpit
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.62, 10), M.hat); hat.position.set(0, 1.02, 0.35); hat.rotation.x = -0.5; body.add(hat);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M.pom); pom.position.set(0, 0.32, 0); hat.add(pom);
      // the stolen present, slung underneath
      const gift = new THREE.Group(); gift.position.set(0, -0.95, -0.1); body.add(gift);
      gift.add(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.6, 0.75), M.gift));
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.62, 0.14), M.ribbon), r2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.78), M.ribbon); gift.add(r1, r2);
      // afterburner
      const flame = new THREE.Group(); flame.position.set(0, 0.05, -1.75); body.add(flame);
      const fo = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.6, 10, 1, true), M.flame); fo.rotation.x = -Math.PI / 2; fo.position.z = -0.75; flame.add(fo);
      const fc = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 8, 1, true), M.core); fc.rotation.x = -Math.PI / 2; fc.position.z = -0.42; flame.add(fc);
      root.traverse((o) => { o.frustumCulled = false; });
      G.scene.add(root);
      return { root, body, flame, gift, a: new V(), vel: new V(), hp: 2, alive: true, spinT: 0, seed: Math.random() * 100, alt: 40, roll: 0 };
    },
    pos(j, out) { return local(j.a, out); },
    near(p) { // the jet in punching range, if any
      if (!this.on) return null; let best = null, bd = 24;
      for (const j of this.jets) { if (!j.alive) continue; const d = local(j.a, t1).distanceTo(p.center); if (d < bd) { bd = d; best = j; } }
      return best;
    },
    start(done, o = {}) {
      const p = G.player; this.abort(); this.done = done; this.opts = o; this.on = true;
      this.n = o.n || 6; this.t = this.time = o.time || 60; this.sp = o.speed || 64; this.downed = 0; this.wayT = 0;
      if (p.mode !== 'flight') { p.energy = G.CFG.flight.energy; p.enterFlight(16); }
      const yaw = p.yaw; this.center = new V(p.pos.x + G.origin.x + Math.sin(yaw) * 160, 0, p.pos.z + G.origin.z + Math.cos(yaw) * 160);
      for (let k = 0; k < this.n; k++) {
        const j = this.build(), a = yaw + ((k + 0.5) / this.n - 0.5) * 1.7, d = 60 + (k % 3) * 28;
        j.a.set(p.pos.x + G.origin.x + Math.sin(a) * d, 0, p.pos.z + G.origin.z + Math.cos(a) * d);
        const fl = G.world.floorAt(j.a.x - G.origin.x, j.a.z - G.origin.z); j.alt = G.rand(30, 85); j.a.y = Math.max(fl + 30, p.pos.y + G.rand(6, 26));
        j.vel.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(this.sp);
        this.jets.push(j);
      }
      $('bonusTitle').textContent = '✈️ Jet Elf Chase'; $('bonusLbl').textContent = 'Jets down'; $('bonus').hidden = false; this.hud();
      G.UI.toast('JET ELVES! They\'re flying off with the presents! Boost to catch up · Attack to punch', 'boom'); G.Audio.chime && G.Audio.chime(2); G.Audio.boom && G.Audio.boom();
    },
    hud() { const s = Math.max(0, Math.ceil(this.t)); $('bonusT').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('bonusN').textContent = `${this.downed}/${this.n}`; $('bonusHint').textContent = 'Boost to catch them · punch twice to blow one up'; },
    fly(j, dt, p) {
      const lp = local(j.a, t1), to = t2.subVectors(lp, p.pos), d = to.length(), sp = this.sp;
      const ground = G.world.floorAt(lp.x, lp.z);
      // heading: away from Santa with a lazy weave; swing back toward the course if they stray too far
      const want = t3.set(to.x, 0, to.z); if (want.lengthSq() < 1e-4) want.set(0, 0, 1); want.normalize();
      const weave = Math.sin(G.now * 0.45 + j.seed) * 0.9 + (d < 50 ? Math.sin(G.now * 3.1 + j.seed) * 0.8 : 0), cw = Math.cos(weave), sw = Math.sin(weave);
      want.set(want.x * cw + want.z * sw, 0, -want.x * sw + want.z * cw);
      const ox = j.a.x - this.center.x, oz = j.a.z - this.center.z, od = Math.hypot(ox, oz), back = G.sstep(520, 760, od);
      if (back > 0) { want.x = G.lerp(want.x, -ox / od, back); want.z = G.lerp(want.z, -oz / od, back); want.normalize(); }
      const ty = ground + j.alt + Math.sin(G.now * 0.7 + j.seed) * 14;
      want.y = G.clamp((ty - j.a.y) / 25, -0.5, 0.5) + (j.a.y < ground + 12 ? 0.8 : 0);
      // speed: they run when Santa's close, ease off when he's way behind (so a good boost always catches them)
      let s = d < 45 ? sp * 1.3 : d > 260 ? sp * 0.65 : sp; if (j.spinT > 0) s *= 0.35; if (j.escaping) s = sp * 2.5;
      want.normalize().multiplyScalar(s);
      j.vel.lerp(want, Math.min(1, dt * (j.spinT > 0 ? 0.6 : 1.6)));
      j.a.addScaledVector(j.vel, dt); if (j.a.y < ground + 4) { j.a.y = ground + 4; j.vel.y = Math.abs(j.vel.y); }
      // pose: nose along the velocity, banking into turns, spinning after a punch
      local(j.a, j.root.position);
      const dir = t3.copy(j.vel).normalize(); q1.setFromUnitVectors(FWD, dir);
      j.root.quaternion.copy(q1); // local +z along the flight path
      const yaw = Math.atan2(j.vel.x, j.vel.z), dyaw = j.lastYaw == null ? 0 : ((yaw - j.lastYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; j.lastYaw = yaw;
      j.roll = G.damp(j.roll, G.clamp(-dyaw / Math.max(dt, 1e-3) * 0.6, -1, 1), 4, dt);
      if (j.spinT > 0) { j.spinT -= dt; j.body.rotation.z += dt * 14; } else j.body.rotation.z = G.damp(j.body.rotation.z % 6.283, j.roll, 5, dt);
      const fl = 0.8 + Math.random() * 0.4 + (d < 45 || j.escaping ? 0.6 : 0); j.flame.scale.set(1, 1, fl);
      if (j.hp < 2 && Math.random() < dt * 30) G.fx.sparks(t2.copy(j.root.position).addScaledVector(dir, -1.8), UP, 2, [0.25, 0.25, 0.28], 2);
    },
    update(dt) {
      this.bitsTick(dt);
      if (!this.on) { for (const j of this.jets) if (j.escaping) { j.escT -= dt; this.fly(j, dt, G.player); if (j.escT <= 0) { G.scene.remove(j.root); j.escaping = false; } } return; }
      const p = G.player; this.t -= dt;
      if (p.mode === 'flight') { p.energy = G.CFG.flight.energy; p.flightT = Math.min(p.flightT || 0, 3); } // no running out of sleigh magic mid-chase
      for (const j of this.jets) if (j.alive) this.fly(j, dt, p);
      if ((this.wayT -= dt) <= 0) { // the finder points at the nearest jet
        this.wayT = 0.25; let best = null, bd = 1e9; for (const j of this.jets) if (j.alive) { const d = local(j.a, t1).distanceTo(p.pos); if (d < bd) { bd = d; best = j; } }
        G.Finder.setWay(best ? { ax: best.a.x, az: best.a.z, ay: best.a.y, name: `Jet elf · ${Math.round(bd)} m`, color: 0xff6040, r: 5 } : null);
      }
      this.hud();
      if (this.downed >= this.n) this.finish(true); else if (this.t <= 0) this.finish(false);
    },
    hit(j, dir) {
      if (!j.alive) return; const at = local(j.a, t1).clone();
      j.hp--; G.Audio.punch(3); G.hitstop(0.06); G.camRig.shake(0.3); G.fx.sparks(at, dir, 30, [1, 0.85, 0.5], 12); G.fx.flash(at, 3, [1, 0.8, 0.5], 0.15);
      if (j.hp <= 0) return this.explode(j, dir);
      j.spinT = 1.5; j.vel.addScaledVector(dir, 22); G.Comic.maybe(at, 3, 0.35);
    },
    explode(j, dir) {
      const p = G.player, at = local(j.a, t1).clone(); j.alive = false; j.root.visible = false; this.downed++;
      G.fx.flash(at, 12, [1, 0.6, 0.2], 0.45); G.fx.sparks(at, UP, 90, [1, 0.55, 0.15], 22); G.fx.sparks(at, dir, 40, [1, 0.9, 0.5], 16); G.fx.sparks(at, UP, 40, [0.2, 0.2, 0.22], 7);
      G.Audio.boom && G.Audio.boom(); G.Audio.impact && G.Audio.impact(1.6); G.camRig.shake(0.6); G.slowmo(0.25, 0.45);
      G.Comic.cd = 0; G.Comic.maybe(at, 5, 0.5);
      // jet bits, the elf's hat and the present tumble out of the sky
      const M = this.mats(), base = j.vel.clone().multiplyScalar(0.4);
      for (let k = 0; k < 10; k++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(G.rand(0.2, 0.7), G.rand(0.08, 0.3), G.rand(0.2, 0.9)), M.bit[k % 3]); m.position.copy(at); G.scene.add(m);
        this.bits.push({ m, v: base.clone().add(new V(G.rand(-1, 1), G.rand(-0.2, 1), G.rand(-1, 1)).multiplyScalar(18)), w: new V(G.rand(-9, 9), G.rand(-9, 9), G.rand(-9, 9)), life: 5 });
      }
      for (const part of [j.gift]) { const w = new THREE.Group(); w.add(...part.children.map((c) => { const m = new THREE.Mesh(c.geometry, c.material); m.position.copy(c.position); return m; })); w.position.copy(at); G.scene.add(w); this.bits.push({ m: w, v: base.clone().setY(6), w: new V(2, 3, 1), life: 6, gift: true }); }
      p.hp = Math.min(p.maxHp, p.hp + 6); if (p.combat) p.combat.addCombo(2, 'hit');
      G.UI.toast(this.downed >= this.n ? 'Every jet down!' : `Jet down! ${this.n - this.downed} to go`, 'big');
      setTimeout(() => G.scene.remove(j.root), 50);
    },
    bitsTick(dt) {
      for (let i = this.bits.length - 1; i >= 0; i--) {
        const b = this.bits[i]; b.life -= dt; b.v.y -= 9.8 * dt * (b.gift ? 0.5 : 1); b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; b.m.rotation.z += b.w.z * dt;
        const fl = G.world.floorAt(b.m.position.x, b.m.position.z);
        if (b.m.position.y < fl + 0.15) { b.m.position.y = fl + 0.15; b.v.set(0, 0, 0); b.w.multiplyScalar(0); if (!b.landed) { b.landed = true; G.fx.snowBurst && G.fx.snowBurst(b.m.position, b.gift ? 0.8 : 0.4); } }
        if (b.life <= 0) { G.scene.remove(b.m); this.bits.splice(i, 1); }
      }
    },
    shift(dx, dz) { for (const b of this.bits) { b.m.position.x -= dx; b.m.position.z -= dz; } },
    finish(all) {
      this.on = false; const p = G.player, n = this.downed; $('bonus').hidden = true; G.Finder.setWay(G.Story.on ? G.Story.way : null);
      for (const j of this.jets) if (j.alive) { j.alive = false; j.escaping = true; j.escT = 3; } // the rest get away
      if (!all && this.opts && this.opts.story) { // in the story you go again until you catch them all
        G.UI.toast(`${this.n - n} got away with the presents! Again!`, 'boom'); const d = this.done, o = this.opts; this.done = null;
        setTimeout(() => { if (G.mode === 'game') this.start(d, o); }, 2600); return;
      }
      const lines = [];
      if (all) { G.Lives.n = Math.min(6, G.Lives.n + 1); G.UI.lives(); p.combat.meter = Math.max(p.combat.meter, 1); lines.push('+1 life', 'Naughty meter full'); }
      else if (n >= this.n / 2) { G.Buffs.armor = 15; lines.push('Frost Armor'); }
      G.UI.toast(`${all ? 'ALL JETS DOWN!' : `${n}/${this.n} jets down — the rest got away`}` + (lines.length ? ' ' + lines.join(' · ') : ''), 'boom');
      const d = this.done; this.done = null; setTimeout(() => d && d(), 2200);
    },
    abort() { // clear everything (game over, restarts)
      this.on = false; this.done = null; for (const j of this.jets) G.scene.remove(j.root); this.jets = [];
      const b = $('bonus'); if (b && $('bonusTitle').textContent.startsWith('✈️')) b.hidden = true;
    },
  };
})();
