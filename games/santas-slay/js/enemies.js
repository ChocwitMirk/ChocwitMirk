// Enemies + combat director (attack tokens, spacing slots, waves), projectiles. Entities are pooled and sleep when far away.
(function () {
  const V = THREE.Vector3, S = G.Poses, P = G.P;
  const t1 = new V(), t2 = new V(), UP = new V(0, 1, 0), XA = new V(1, 0, 0), ZA = new V(0, 0, 1);
  G.Boss = {};
  // three lives per run; lose them all and the waves start over from wave 1 (unlocked moves are kept)
  G.Lives = {
    n: 3,
    gameOver() {
      const D = G.director, p = G.player; if (G.Chase) G.Chase.abort(); if (G.Sleigh) G.Sleigh.abort(); if (G.Combo) G.Combo.reset();
      for (const e of D.enemies) { e.active = false; e.alive = false; e.hp = 0; e.rig.root.visible = false; e.ind.visible = e.stunS.visible = false; if (e.glowLight) e.glowLight.intensity = 0; if (e.dark) e.dark.aura.visible = false; }
      for (const g of G.Igloos.list) if (g.alive) { g.alive = g.active = false; g.mesh.visible = false; G.Igloos.removeBox(g.box); }
      for (const b of D.bolts) { b.alive = false; b.mesh.visible = false; }
      if (G.QTE.active) { G.QTE.active = false; document.getElementById('qte').hidden = true; document.body.classList.remove('qte'); }
      if (G.AirQTE.active) G.AirQTE.close();
      G.UI.bossBar(); G.UI.fireWarn && G.UI.fireWarn(false);
      D.wave = 0; D.hold = true; this.n = 3; G.XRay.run = 0; G.XRay.last = -999; p.combat.combo = 0; p.combat.meter = 0;
      p.revive(); if (!G.Story.on) G.debugTeleport && G.debugTeleport(0); G.UI.death(false); G.UI.lives();
      if (G.Story.on) { G.UI.lives(); return G.Story.retry(); }
      G.UI.toast('Back to wave 1 — 3 lives', 'big');
      setTimeout(() => { D.spawnWave(p.pos); G.Countdown.run(() => { D.hold = false; }); }, 900);
    },
  };
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();

  const TYPES = G.ENEMY_TYPES = {
    ginger: { name: 'ginger', label: 'Gingerbread Man', hp: 3, size: 0.8, speed: 6.4, tele: 0.68, dmg: 8, reach: 1.6, lunge: 3.6, style: 'ginger', cookie: true },
    basic: { name: 'basic', label: 'Elf', hp: 4, size: 0.8, speed: 4.6, tele: 0.75, dmg: 10, reach: 1.75, lunge: 3.0, style: 'basic', model: 'elf' },
    heavy: { name: 'heavy', label: 'Monster rabbit', hp: 12, size: 1.5, speed: 3.2, tele: 1.0, dmg: 22, reach: 3.1, lunge: 4.2, style: 'heavy', needsStun: true, unblockable: true, model: 'rabbit' },
    defensive: { name: 'defensive', label: 'Shield elf', hp: 5, size: 0.84, speed: 4.2, tele: 0.8, dmg: 10, reach: 1.8, lunge: 3.0, style: 'defensive', blocks: true, model: 'elf' },
    boss: { name: 'boss', label: 'Bunzilla', hp: 110, size: 3.0, speed: 7, tele: 0.6, dmg: 24, reach: 6, lunge: 0, style: 'heavy', model: 'rabbit', boss: true },
    decoy: { name: 'decoy', label: 'The "Easter Bunny"', hp: 34, size: 2.0, speed: 3.6, tele: 0.95, dmg: 24, reach: 3.6, lunge: 4.4, style: 'heavy', needsStun: true, unblockable: true, model: 'rabbit', decoy: true, noScale: true },
    thug: { name: 'thug', label: 'Bunny Thug', hp: 7, size: 1.2, speed: 5.4, tele: 0.8, dmg: 13, reach: 2.4, lunge: 3.8, style: 'heavy', model: 'rabbit', thug: true },
    modern: { name: 'modern', label: 'Santa (the new one)', hp: 1, size: 1.0, speed: 0, tele: 1, dmg: 0, reach: 1, lunge: 0, style: 'hero', model: 'santa', modern: true, noScale: true },
    king: { name: 'king', label: 'The Easter Bunny', hp: 150, size: 2.4, speed: 15, tele: 0.8, dmg: 20, reach: 4.2, lunge: 0, style: 'heavy', model: 'rabbit', flyer: true, shadow: true, king: true, noScale: true },
    shadow: { name: 'shadow', label: 'Shadow Bunny', hp: 26, size: 1.55, speed: 11, tele: 0.75, dmg: 16, reach: 3.2, lunge: 0, style: 'heavy', model: 'rabbit', flyer: true, shadow: true },
    dark: { name: 'dark', label: 'Dark Santa', hp: 70, size: 1.0, speed: 9, tele: 0.45, dmg: 13, reach: 2.2, lunge: 0, style: 'hero', model: 'santa', dark: true },
    ranged: { name: 'ranged', label: 'Caster elf', hp: 3, size: 0.78, speed: 4.8, tele: 0.9, dmg: 8, reach: 0, lunge: 0, style: 'ranged', ranged: true, keep: 16, model: 'elf' },
  };

  function iconTex(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    if (kind === 'stun') {
      x.fillStyle = '#ffe27a';
      for (let i = 0; i < 3; i++) { const a = i * 2.094; x.beginPath(); const cx = 32 + Math.cos(a) * 20, cy = 32 + Math.sin(a) * 9; for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 7, b = k * 0.628; x.lineTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r); } x.fill(); }
    } else {
      x.fillStyle = kind === 'red' ? '#ff3b2f' : '#ffd23c'; x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(38, 4); x.lineTo(16, 36); x.lineTo(30, 36); x.lineTo(24, 60); x.lineTo(48, 26); x.lineTo(34, 26); x.closePath(); x.stroke(); x.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  class Enemy {
    constructor(typeName, scene) {
      this.type = TYPES[typeName]; this.scene = scene;
      this.rig = G.buildRig(this.type.style, this.type.size); scene.add(this.rig.root);
      if (this.type.model && !G.modelsBroken) this.rig.setVisible(false); // never show the stand-in body: the real model drops in when it has loaded
      this.anim = new G.Animator(this.rig);
      this.pos = new V(); this.vel = new V(); this.mv = new V(); this.center = new V(); this.qVis = new THREE.Quaternion();
      this.ind = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.director.tex.yellow, depthTest: false, transparent: true }));
      this.ind.scale.setScalar(0.55); this.ind.renderOrder = 20; this.ind.visible = false; scene.add(this.ind);
      this.stunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.director.tex.stun, depthTest: false, transparent: true }));
      this.stunS.scale.set(0.8, 0.8, 1); this.stunS.renderOrder = 20; this.stunS.visible = false; scene.add(this.stunS);
      this.active = false; this.phase = Math.random() * 6;
      this.adapter = { animState: 'idle', vel: this.mv, mode: 'ground', combat: { action: null }, lock: null };
      if (this.type.shadow) { this.glowLight = new THREE.PointLight(0xff2a1a, 0, 12, 2); scene.add(this.glowLight); this.tintShadow(this.rig.mats); }
      if (this.type.boss) { this.glowLight = new THREE.PointLight(0xff3020, 0, 22, 2); scene.add(this.glowLight); }
      if (this.type.cookie) G.Ginger.decorate(this);
      if (this.type.king) { this.glowLight.distance = 26; G.King.build(this, scene); }
      if (this.type.dark) { G.DarkSanta.build(this, scene); for (const m of this.rig.mats || []) { if (m.color) m.color.setRGB(0.06, 0.05, 0.055); if (m.emissive) m.emissive.setRGB(0, 0, 0); } }
      this.attachModel();
    }
    attachModel() { // swap the placeholder body for this type's character model once it has loaded
      const src = G.CHARS && G.CHARS[this.type.model];
      if (this.gl || !src || !THREE.SkeletonUtils) return;
      const hero = new G.GltfHero({ scene: THREE.SkeletonUtils.clone(src.scene), animations: src.animations }, this.rig);
      if (!hero.ok) { this.rig.root.remove(hero.obj); return; }
      this.gl = hero; this.rig.setVisible(false); this.anim.snap();
      if (this.type.modern) { hero.obj.scale.x *= 1.32; hero.obj.scale.z *= 1.38; } // the jolly, heavyset modern Santa
      if (this.type.thug) hero.obj.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); if (o.material.color) o.material.color.multiply(new THREE.Color(0.42, 0.4, 0.48)); if (o.material.emissive) o.material.emissive.setRGB(0.05, 0.02, 0.08); } });
      if (this.type.decoy) hero.obj.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); if (o.material.color) o.material.color.multiply(new THREE.Color(0.9, 0.75, 1.15)); if (o.material.emissive) { o.material.emissive.setRGB(0.18, 0.04, 0.3); o.material.emissiveIntensity = 0.5; } } });
      if (this.type.boss) { hero.obj.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); if (o.material.emissive) { o.material.emissive.setRGB(0.5, 0.05, 0.02); o.material.emissiveIntensity = 0.16; } if (o.material.color) o.material.color.multiplyScalar(0.8); } }); }
      if (this.type.shadow) { const mats = []; hero.obj.traverse((o) => { if (o.isMesh && o.material) { o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone(); mats.push(...[].concat(o.material)); } }); this.tintShadow(mats); }
      if (this.type.dark) G.DarkSanta.tint(hero.obj);
      G.rimify(hero.obj, this.type.shadow ? [1, 0.2, 0.1] : [0.75, 0.7, 0.85], this.type.shadow ? 0.6 : 0.3);
    }
    tintShadow(mats) { // all black, with a faint red glow
      for (const m of mats) { if (m.color && m.color.setRGB) m.color.setRGB(0.05, 0.045, 0.05); if (m.emissive && m.emissive.setRGB) { m.emissive.setRGB(0.6, 0.03, 0.02); m.emissiveIntensity = 0.32; } m.roughness = 0.55; m.metalness = 0.15; m.needsUpdate = true; }
    }
    get size() { return this.type.size; }
    spawn(pos) {
      G.Fatality.restore(this);
      this.pos.copy(pos); this.vel.set(0, 0, 0); this.hp = this.maxHp = this.type.hp * (this.type.boss || this.type.noScale || !G.director ? 1 : G.director.hpMul()); this.alive = true; this.active = true; this.airborne = false;
      this.state = 'alert'; this.st = 0; this.slot = Math.random() * 6.283; this.slotT = this.slot; this.ringR = G.rand(4.2, 5.8);
      this.lastAtk = G.now - G.rand(0, 2); this.resolved = false; this.pinned = false; this.beat = 0; this.tumble = 0; this.spinV = 0; this.spiked = false;
      this.rig.root.visible = true; this.rig.setOpacity(1); this.sleeping = false; this.flying = false; this.unblock = false; this.skyCD = 2; this.orbit = Math.random() * 6.28; this.yaw = Math.random() * 6.28; this.qVis.setFromAxisAngle(UP, this.yaw);
      this.anim.tgt.set(S.GUARD); this.anim.snap();
    }
    setState(s) { this.state = s; this.st = 0; }
    isThreat() { return this.alive && (this.state === 'prepare' || this.state === 'dPrep' || (this.state === 'dAtk' && !this.resolved) || this.state === 'skyPrep' || this.state === 'bSwipeP' || this.state === 'bChargeP' || this.state === 'bLeapP' || ((this.state === 'attack' || this.state === 'skyAtk') && !this.resolved)); }
    timeToHit() { if (this.state === 'dPrep') return this.tele - this.st + 0.1; return this.state === 'prepare' || this.state === 'skyPrep' || this.state[0] === 'b' && this.state.endsWith('P') ? this.tele - this.st + 0.25 : 0.25 - this.st; }
    beginPrepare(mul) {
      if (this.type.needsStun && G.QTE.want(this)) { this.lastAtk = G.now; G.QTE.start(this); return; }
      this.tele = this.type.tele * mul; this.setState('prepare'); this.lastAtk = G.now; G.Audio.warn(); }
    counterGrab() { this.setState('countered'); this.mv.set(0, 0, 0); }
    stun(t) {
      if (this.type.boss) { if (G.now < (this.nextStunAt || 0) || this.state === 'bLeapA') return false; t = Math.max(t, 6); this.nextStunAt = G.now + t + 4; }
      if (this.type.dark) t = Math.min(t, 2.2);
      if (!this.alive || this.airborne || ['knocked', 'getup', 'defeated'].includes(this.state)) return false; this.setState('stunned'); this.stunT = t; this.beat = 0; return true; }
    gib(dir) { // burst apart (killing slam)
      const at = this.center.clone(); at.y = this.pos.y + 0.3; this.hp = 0; this.alive = false; this.airborne = false; this.setState('defeated'); this.st = 99;
      this.active = false; this.rig.root.visible = false; this.ind.visible = this.stunS.visible = false; if (this.glowLight) this.glowLight.intensity = 0;
      G.director.onDefeat(this); if (this.type.cookie) G.Crumbs.burst(at, dir, 1.4); else G.Gore.burst(at, dir, this.type.boss ? 3.2 : this.size > 1.2 ? 1.6 : 1);
    }
    defeat() { if (this.type.cookie && this.active) { const d = new V(this.pos.x - G.player.pos.x, 0, this.pos.z - G.player.pos.z).normalize(); return this.gib(d); } // gingerbread crumbles
      this.hp = 0; this.alive = false; this.setState('defeated'); this.airborne = false; G.director.onDefeat(this); }
    launch(d, horiz, up) {
      if (this.type.boss && this.hp > 0) { this.vel.x += d.x * Math.min(3, horiz * 0.2); this.vel.z += d.z * Math.min(3, horiz * 0.2); return; }
      this.juggle = false; this.airborne = true; this.setState('airborne'); this.vel.set(d.x * horiz, up, d.z * horiz); this.spinV = G.rand(4, 9) * (horiz > 6 ? 1.5 : 1); this.hitDir = d.clone(); this.bounced = false; G.Rag.start(this, 0.5 + horiz / 10); }
    // Bunzilla, the boss rabbit: a three-hit swipe combo (counter it), a leaping ground slam (get out of the ring or
    // jump), a horn-down charge (dodge it, then punish it while it's dizzy), roars that call in elves, and boss clashes.
    bossAI(dt, p, world, dist, face) {
      const T = this.type, B = this.boss || (this.boss = { next: 2, combo: 0, roared: [false, false] }), sz = this.size;
      let pose = S.GUARD, rate = 10;
      if (this.state[0] !== 'b') this.setState('bIdle');
      const turn = (r) => { this.yaw = G.dampAngle(this.yaw, face, r, dt); }, hpK = this.hp / T.hp;
      if (this.glowLight) { this.glowLight.intensity = 2.5 + Math.sin(G.realNow * 4) * 0.6; this.glowLight.position.copy(this.center); }
      // stay in the sky or keep your distance too long and it starts pitching giant snowballs at you
      const highOrFar = p.pos.y - p.floor > 4 || dist > 18;
      B.farT = highOrFar ? (B.farT || 0) + dt : Math.max(0, (B.farT || 0) - dt * 2);
      if (this.state === 'bIdle' && B.farT > 2.5 && !(B.throwAt > G.now) && !G.DEBUG.passive && !G.locked) { this.setState('bThrowP'); B.throwAt = G.now + 3.2; G.Audio.warn(); }
      if (this.state === 'bIdle' && ((!B.roared[0] && hpK < 0.66) || (!B.roared[1] && hpK < 0.33))) { B.roared[B.roared[0] ? 1 : 0] = true; this.setState('bRoar'); B.summon = true; }
      if (B.lockP && this.state !== 'bChoke') { B.lockP = false; G.locked = false; } // never leave Santa stuck
      if (this.state === 'bChoke' || this.state === 'bKick') return this.punishAI(dt, p, world, face);
      if (!B.told && this.state === 'bIdle') { B.told = true; setTimeout(() => G.UI.toast('Beat Bunzilla: ❶ snowball him 3–5 times from range ❷ punch him 10 times while he\'s dizzy ❸ jump and SLAM!', 'hint'), 600); }
      const reach = T.reach;
      switch (this.state) {
        case 'bIntro': { // drops out of the sky
          pose = S.HOVER; this.bossAir = true; this.pos.y -= 30 * dt; const fl = world.floorAt(this.pos.x, this.pos.z);
          if (this.pos.y <= fl) { this.pos.y = fl; this.bossAir = false; this.slamFx(10); B.summon = false; this.setState('bRoar'); }
          break;
        }
        case 'bIdle': {
          this.unblock = false; turn(4); const keep = reach * 0.7;
          if (dist > keep + 1) { const sp = Math.min(T.speed, (dist - keep) * 1.5); this.mv.set(Math.sin(face) * sp, 0, Math.cos(face) * sp); pose = S.GUARD; }
          B.next -= dt;
          if (B.next <= 0 && !G.DEBUG.passive && !G.locked && !G.Tut.active) {
            const r = Math.random();
            if (dist > 4 && dist < 18 && Math.random() < 0.32 && !(B.lastFire > G.now - 8)) { B.lastFire = G.now; this.setState('bFireP'); this.tele = 1.5; break; }
            if (dist > 14) this.setState(r < 0.55 ? 'bLeapP' : 'bChargeP');
            else if (dist < reach + 1.5 && r < 0.55) {
              if (Math.random() < 0.4 && G.QTE.want(this)) { G.QTE.start(this); B.next = 2.5; break; }
              B.combo = 0; this.tele = 0.62 * G.director.teleMul(); this.setState('bSwipeP'); G.Audio.warn();
            } else this.setState(r < 0.78 ? 'bLeapP' : 'bChargeP');
            if (this.state === 'bLeapP') { this.tele = 0.75; this.unblock = true; G.Audio.warn(); }
            if (this.state === 'bChargeP') { this.tele = 0.9; this.unblock = true; G.Audio.warn(); }
          }
          break;
        }
        case 'bSwipeP': pose = S.PREP; rate = 9; turn(7); if (this.st >= this.tele) { this.setState('bSwipeA'); this.resolved = false; G.Audio.whoosh(2); } break;
        case 'bSwipeA': {
          pose = B.combo % 2 ? S.ATK.hookL[1] : S.ATK.heavyR[1]; rate = 26; turn(5);
          if (this.st < 0.16 && dist > reach * 0.5) this.mv.set(Math.sin(face) * 9, 0, Math.cos(face) * 9);
          if (!this.resolved && this.st > 0.1) { this.resolved = true; if (B.combo === 0) B.landed = 0; if (dist < reach + 0.5 && p.pos.y - this.pos.y < 4) { if (p.takeHit(T.dmg * 0.45, this.pos, 2) === 'hit') B.landed++; G.camRig.shake(0.3); } }
          if (this.st > 0.38) { B.combo++; if (B.combo < 3) { this.tele = 0.4 * G.director.teleMul(); this.setState('bSwipeP'); } else if (B.landed > 0 && dist < reach + 4) { this.punish(p); } else { this.setState('bRecover'); B.next = G.rand(1.1, 2); } }
          break;
        }
        case 'bLeapP': { // crouches and marks where it will land
          pose = S.PREP; rate = 6; turn(6); this.root && 0;
          if (!B.mark || this.st < dt * 1.5) { B.to = p.pos.clone(); const dd = t1.subVectors(B.to, this.pos).setY(0), l = dd.length(); if (l > 26) B.to.copy(this.pos).addScaledVector(dd.divideScalar(l), 26); B.mark = true; }
          if (this.st > 0.2 && Math.floor(this.st * 6) !== Math.floor((this.st - dt) * 6)) G.fx.ring(t2.set(B.to.x, world.floorAt(B.to.x, B.to.z) + 0.2, B.to.z), UP, 7.5, 8.5, 0.25, 0xff3a2a, 0.85);
          if (this.st >= this.tele) { B.from = this.pos.clone(); B.T = 1.05; B.mark = false; this.setState('bLeapA'); G.Audio.whoosh(2.4); G.fx.snowBurst(this.pos, 1.2); }
          break;
        }
        case 'bLeapA': {
          pose = S.HOVER; rate = 10; this.bossAir = true; const k = Math.min(1, this.st / B.T), fl = world.floorAt(B.to.x, B.to.z);
          this.pos.x = G.lerp(B.from.x, B.to.x, k); this.pos.z = G.lerp(B.from.z, B.to.z, k); this.pos.y = G.lerp(B.from.y, fl, k) + Math.sin(Math.PI * k) * 11;
          if (k >= 1) {
            this.bossAir = false; this.pos.y = fl; this.slamFx(8.5);
            const d2 = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
            if (d2 < 8.5 && p.pos.y - this.pos.y < 1.5 && p.mode === 'ground') p.takeHit(T.dmg, this.pos, 2.6);
            this.setState('bRecover'); B.next = G.rand(1.2, 2);
          }
          break;
        }
        case 'bChargeP': pose = S.PREP; rate = 8; turn(9); if (this.st >= this.tele) { B.dir = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.setState('bChargeA'); this.resolved = false; G.Audio.whoosh(2.6); } break;
        case 'bChargeA': {
          pose = S.ATK.lungeR[1]; rate = 18; this.mv.copy(B.dir).multiplyScalar(25);
          if (Math.random() < 0.6) G.fx.snowBurst(this.pos, 0.35);
          if (!this.resolved && dist < 1 + sz * 0.6 && p.pos.y - this.pos.y < 3) { this.resolved = true; p.takeHit(T.dmg, this.pos, 2.8); G.camRig.shake(0.4); }
          const past = (p.pos.x - this.pos.x) * B.dir.x + (p.pos.z - this.pos.z) * B.dir.z;
          if (this.st > 1.4 || (past < -4 && this.st > 0.4)) { this.setState('bDizzy'); G.UI.toast('Bunzilla is dizzy! Hit it now!', 'hint'); G.camRig.shake(0.2); }
          break;
        }
        case 'bDizzy': pose = S.STUN; rate = 6; if (Math.random() < 0.15) G.fx.glow.emit(this.center.x + G.rand(-1, 1), this.center.y + sz * 0.9, this.center.z + G.rand(-1, 1), 0, 1, 0, 0.6, 0.3, 0.1, 1, 0.9, 0.4, 1, 0, 0); if (this.st > 2.6) { this.setState('bIdle'); B.next = 1; } break;
        case 'bRoar': {
          pose = S.TAUNT; rate = 8; turn(3);
          if (!B.roarDone && this.st > 0.4) {
            B.roarDone = true; G.camRig.shake(0.6); G.Audio.impact(1); G.Audio.whoosh(2.8);
            G.fx.ring(this.center.clone(), UP, 1, 14, 0.5, 0xffd0c0, 0.7);
            const away = t1.subVectors(p.pos, this.pos).setY(0); const d0 = away.length(); if (d0 < 12 && d0 > 0.01 && p.mode === 'ground') p.vel.addScaledVector(away.divideScalar(d0), 14);
            if (B.summon) { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, e = G.director.get('basic'), x = this.pos.x + Math.cos(a) * 7, z = this.pos.z + Math.sin(a) * 7; e.spawn(new V(x, world.floorAt(x, z), z)); G.fx.snowBurst(e.pos, 0.8); } G.UI.toast('Bunzilla calls for backup!', 'big'); }
            else G.UI.toast('BUNZILLA!', 'boom');
          }
          if (this.st > 1.7) { B.roarDone = false; this.setState('bIdle'); B.next = 1.2; }
          break;
        }
        case 'bFireP': { // rears back, smoke and embers at the mouth: get airborne!
          pose = S.INHALE; rate = 6; turn(5);
          if (!B.fireOn) { B.fireOn = true; G.UI.fireWarn(true); G.Audio.warn(); }
          const m = this.mouth(t1);
          for (let i = 0; i < 3; i++) G.fx.dust.emit(m.x, m.y, m.z, G.rand(-0.6, 0.6), G.rand(0.8, 2), G.rand(-0.6, 0.6), G.rand(0.8, 1.4), 0.4, 1.4, 0.18, 0.16, 0.16, 0.5, 0.5, -1);
          if (Math.random() < 0.5) G.fx.glow.emit(m.x, m.y, m.z, G.rand(-1, 1), G.rand(0.5, 2.5), G.rand(-1, 1), 0.5, 0.25, 0.05, 1, 0.55, 0.15, 1, 0.5, -2);
          if (this.glowLight) { this.glowLight.color.setRGB(1, 0.45, 0.1); this.glowLight.intensity = 3 + this.st * 5; }
          if (Math.floor(this.st * 3) !== Math.floor((this.st - dt) * 3)) G.Audio.impact(0.25);
          if (this.st >= this.tele) { B.fireYaw = this.yaw; B.tick = 0; this.setState('bFireA'); G.Audio.whoosh(3); G.camRig.shake(0.3); }
          break;
        }
        case 'bFireA': { // a sweeping cone of fire along the ground
          pose = S.SHOUT; rate = 10; const k = this.st / 1.7, sweep = B.fireYaw + Math.sin((k - 0.5) * Math.PI) * 0.55; this.yaw = sweep;
          const m = this.mouth(t1), fx = Math.sin(sweep), fz = Math.cos(sweep);
          for (let i = 0; i < 26; i++) {
            const sp = G.rand(16, 26), a = G.rand(-0.16, 0.16), vx = fx * Math.cos(a) - fz * Math.sin(a), vz = fx * Math.sin(a) + fz * Math.cos(a), hot = Math.random();
            G.fx.glow.emit(m.x, m.y, m.z, vx * sp, G.rand(-6, -2), vz * sp, G.rand(0.45, 0.8), G.rand(0.4, 0.8), G.rand(2, 3.6), 1, 0.35 + hot * 0.45, 0.05 + hot * 0.1, 1, 1.6, -3);
          }
          for (let i = 0; i < 4; i++) G.fx.dust.emit(m.x + fx * G.rand(4, 14), m.y - G.rand(1, 3), m.z + fz * G.rand(4, 14), G.rand(-1, 1), G.rand(2, 4), G.rand(-1, 1), G.rand(1, 1.8), 1, 3.5, 0.12, 0.1, 0.1, 0.4, 0.4, -1.5);
          if (this.glowLight) { this.glowLight.intensity = 10; this.glowLight.position.set(m.x + fx * 5, m.y - 1, m.z + fz * 5); }
          B.tick -= dt;
          if (B.tick <= 0) { // burns anyone on (or near) the ground inside the cone
            B.tick = 0.2; const px = p.pos.x - this.pos.x, pz = p.pos.z - this.pos.z, pd = Math.hypot(px, pz), ang = Math.acos(G.clamp((px * fx + pz * fz) / (pd || 1), -1, 1));
            if (pd < 18 && ang < 0.32 + 1.2 / Math.max(2, pd) && p.pos.y - p.floor < 2.2) { p.takeHit(7, this.pos, 0.9); G.fx.flash(p.center, 2.5, [1, 0.5, 0.15], 0.15); if (!B.burnTold) { B.burnTold = true; G.UI.toast('Burning! Jump or fly up!', 'hint'); } }
          }
          if (this.st > 1.7) { G.UI.fireWarn(false); B.burnTold = false; if (this.glowLight) this.glowLight.color.setRGB(1, 0.19, 0.13); this.setState('bRecover'); B.next = G.rand(1.2, 2); }
          break;
        }
        case 'bThrowP': { // winds up with a boulder of snow
          pose = S.ATK.throwR[0]; rate = 8; turn(8);
          if (Math.random() < 0.4) { const h = this.mouth(t1); G.fx.dust.emit(h.x + G.rand(-1, 1), h.y + 1, h.z + G.rand(-1, 1), 0, -1, 0, 0.6, 0.6, 1.4, 0.95, 0.97, 1, 0.8, 0.5, 2); }
          if (this.st > 0.75) { this.throwBall(p); this.setState('bThrowA'); }
          break;
        }
        case 'bThrowA': pose = S.ATK.throwR[1]; rate = 22; if (this.st > 0.5) { this.setState('bIdle'); B.next = Math.max(B.next, 0.8); } break;
        case 'bRush': { // sprints over to where you crashed down
          pose = S.ATK.lungeR[0]; rate = 12; turn(10); const sp = 18; this.mv.set(Math.sin(face) * sp, 0, Math.cos(face) * sp);
          if (Math.random() < 0.5) G.fx.snowBurst(this.pos, 0.4);
          if (dist < reach + 0.5 || this.st > 3) { B.combo = 0; this.tele = 0.45; this.setState('bSwipeP'); G.Audio.warn(); }
          break;
        }
        case 'bBlock': pose = S.BLOCK; rate = 14; if (this.st > 0.6) this.setState('bIdle'); break;
        case 'bRecover': pose = S.GUARD; rate = 8; if (this.st > 0.7) this.setState('bIdle'); break;
      }
      return [pose, rate];
    }
    throwBall(p) {
      const B = this.boss; B.balls = B.balls || [];
      if (!G.Boss.ballGeo) { G.Boss.ballGeo = new THREE.IcosahedronGeometry(1, 2); G.Boss.ballMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.7 }); }
      const m = new THREE.Mesh(G.Boss.ballGeo, G.Boss.ballMat); m.scale.setScalar(0.75); m.castShadow = true; this.scene.add(m);
      const from = this.mouth(new V()).add(t1.set(0, this.size * 0.3, 0)), aim = p.center.clone().addScaledVector(p.vel, 0.45);
      const T = Math.max(0.5, from.distanceTo(aim) / 38), vel = new V((aim.x - from.x) / T, (aim.y - from.y) / T + 0.5 * 12 * T, (aim.z - from.z) / T);
      B.balls.push({ m, p: from, v: vel, life: 4 }); m.position.copy(from); G.Audio.whoosh(2.6); G.camRig.shake(0.15);
    }
    updateBalls(dt, p, world) {
      const B = this.boss; if (!B || !B.balls) return;
      for (let i = B.balls.length - 1; i >= 0; i--) {
        const b = B.balls[i]; b.life -= dt; b.v.y -= 12 * dt; b.p.addScaledVector(b.v, dt); b.m.position.copy(b.p); b.m.rotation.x += dt * 6;
        if (Math.random() < 0.6) G.fx.dust.emit(b.p.x, b.p.y, b.p.z, G.rand(-0.5, 0.5), G.rand(-0.5, 0.5), G.rand(-0.5, 0.5), 0.6, 0.4, 0.9, 0.95, 0.97, 1, 0.7, 1, 0);
        const hitP = b.p.distanceTo(p.center) < 1.4, hitG = b.p.y < world.floorAt(b.p.x, b.p.z);
        if (hitP || hitG || b.life <= 0) {
          G.fx.snowBurst(b.p, 1.1); G.Audio.impact(0.6); this.scene.remove(b.m); B.balls.splice(i, 1);
          if (hitP && p.takeHit(12, b.p, 2) !== 'evaded') { // knocked out of the sky: you drop, it charges
            if (p.mode === 'flight' || p.pos.y - p.floor > 2) { p.mode = 'air'; p.combat.combatFlight = false; p.vel.set(b.v.x * 0.15, -10, b.v.z * 0.15); p.noFlyT = 2.5; G.UI.toast('Knocked out of the sky!', 'big'); }
            if (this.alive && !['stunned', 'bDizzy', 'qte'].includes(this.state)) this.setState('bRush');
          }
        }
      }
    }
    mouth(out) { // roughly where the snout is
      const hb = G.Fatality.headBone(this); if (hb) hb.getWorldPosition(out); else out.copy(this.center).setY(this.pos.y + this.rig.hipH * 1.7);
      return out.add(t2.set(Math.sin(this.yaw) * this.size * 0.3, -this.size * 0.05, Math.cos(this.yaw) * this.size * 0.3));
    }
    slamHit(p) { // Santa's dive slam landing on Bunzilla
      if (!(this.slamReadyT > 0) || (this.bossHits || 0) < 10) {
        this.hp = Math.max(1, this.hp - 2); G.UI.toast('Snowball him dizzy and land 10 punches first, then SLAM!', 'hint'); return;
      }
      const dir = t1.subVectors(this.pos, p.pos).setY(0); if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
      G.Combo.note('slam'); const k = G.Combo.mul(); this.hp -= this.type.hp * 0.14 * k; this.bossHits = 0; this.slamReadyT = 0; if (this.boss) this.boss.snow = 0;
      if (k > 1.05) { G.Comic.cd = 0; G.Comic.pop(this.center, k >= 1.9 ? 'MEGA SLAM!' : 'COMBO SLAM!'); }
      G.fx.groundShock(this.pos, 14, 1); G.camRig.shake(0.8); G.hitstop(0.15); G.Audio.impact(1.3);
      if (this.hp <= 0) { // the final slam: it explodes
        this.exploded = true; G.UI.toast('BUNZILLA EXPLODED!', 'fatal'); G.slowmo(0.3, 1.2);
        for (let i = 0; i < 3; i++) setTimeout(() => G.fx.flash(this.center, 8, [1, 0.6, 0.4], 0.25), i * 120);
        G.UI.fireWarn(false); this.gib(dir.clone()); return;
      }
      G.UI.toast('CANDY CANE CRATER! Again: snowballs → punches → SLAM', 'boom'); this.setState('bRecover'); this.nextStunAt = G.now + 2;
    }
    snowHit(ch, dir) { // Bunzilla: 3–5 snowballs (a big charged one counts double) knock him dizzy
      const B = this.boss || (this.boss = { next: 2, combo: 0, roared: [false, false] });
      G.fx.flash(this.center, 2, [0.85, 0.92, 1], 0.12); this.armorFx = 0.12;
      if (['stunned', 'bDizzy', 'countered', 'qte'].includes(this.state)) return this.receiveHit({ dmg: 2, power: 1 + ch, dir });
      if (this.bossAir || this.state === 'bIntro' || this.state === 'bChoke' || this.state === 'bKick') return;
      if (!B.snowNeed) B.snowNeed = 3 + Math.floor(Math.random() * 3);
      B.snow = (B.snow || 0) + (ch > 0.6 ? 2 : 1);
      if (B.snow >= B.snowNeed) {
        B.snow = 0; B.snowNeed = 3 + Math.floor(Math.random() * 3); this.bossHits = 0; this.nextStunAt = 0;
        if (this.stun(7)) { G.UI.toast(G.UI.device === 'pad' ? 'DIZZY! Get in close and punch (X) — up to 10 hits!' : G.TOUCH ? 'DIZZY! Get in close and Strike — up to 10 hits!' : 'DIZZY! Get in close and punch — up to 10 hits!', 'boom'); G.Audio.chime && G.Audio.chime(2); G.fx.ring(this.center.clone(), UP, 1, 6, 0.4, 0xbfe4ff, 0.8); G.Comic.cd = 0; G.Comic.pop(this.center, 'BRAIN FREEZE!'); }
      } else if (this.state === 'bIdle' || this.state === 'bRecover') { this.yaw += G.rand(-0.15, 0.15); }
    }
    punish(p, kind) { // you fumbled the block: a signature move
      if (!this.alive || this.state === 'bChoke' || this.state === 'bKick') return;
      kind = kind || (Math.random() < 0.5 ? 'bChoke' : 'bKick'); this.setState(kind); this.boss.pun = { grabbed: false, hit: false, from: this.pos.clone() };
      if (p.combat) p.combat.action = null; G.Audio.warn();
    }
    punishAI(dt, p, world, face) {
      const B = this.boss, U = B.pun, T = this.type, sz = this.size, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); let pose = S.GUARD, rate = 14;
      const S2 = G.Poses; S2.CHOKE = S2.CHOKE || G.P.make({ spine: [-0.2], neck: [-0.1], shR: [-2.75, 0, -0.25], elR: [-0.15], shL: [-0.4, 0, 0.6], elL: [-0.8] }, S.GUARD);
      if (this.state === 'bChoke') { // grabs Santa by the beard, lifts him overhead and slams him into the snow
        if (this.st < 0.3) { pose = S.ATK.lungeR[1]; this.yaw = G.dampAngle(this.yaw, face, 12, dt); const d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z); if (d > 1.6 * sz) this.mv.set(Math.sin(face) * 14, 0, Math.cos(face) * 14); }
        else {
          if (!U.grabbed) { U.grabbed = true; G.locked = true; B.lockP = true; p.inv = 0; G.UI.toast('CHOKE SLAM!', 'fatal'); G.Audio.punch(2); G.camRig.shake(0.3); }
          const up = this.st < 1.0 ? G.sstep(0.3, 0.95, this.st) : 1 - G.sstep(1.05, 1.22, this.st);
          const hx = this.pos.x + fx * 1.1 * sz, hz = this.pos.z + fz * 1.1 * sz, fl = world.floorAt(hx, hz), hy = this.pos.y + G.lerp(0.9, 2.2, up) * sz;
          pose = this.st < 1.05 ? S2.CHOKE : S.ATK.heavyR[1]; rate = this.st < 1.05 ? 10 : 30;
          p.mode = 'air'; p.vel.set(0, 0, 0); p.pos.set(hx, Math.max(fl, hy - 1.5), hz); p.yaw = this.yaw + Math.PI;
          if (this.st >= 1.22 && !U.hit) {
            U.hit = true; G.locked = false; B.lockP = false; p.pos.y = fl; p.mode = 'ground';
            p.takeHit(T.dmg * 1.6, this.pos, 3); p.vel.set(0, 0, 0); p.inv = 1.2;
            G.Snow.crater(p.pos, 1.6); G.fx.groundShock(p.pos, 9, 0.9); G.fx.snowBurst(p.pos, 2); G.camRig.shake(0.9); G.hitstop(0.12); G.Audio.impact(1.3); G.Audio.bodyFall && G.Audio.bodyFall(true);
          }
          if (this.st > 1.9) { this.setState('bRecover'); B.next = G.rand(1.4, 2.2); }
        }
      } else { // drop kick: hops in and plants both feet in Santa's chest
        const k = Math.min(1, this.st / 0.5);
        if (this.st < 0.5) { this.yaw = G.dampAngle(this.yaw, face, 10, dt); pose = this.st < 0.2 ? S.PREP : S.JUMP; rate = 16;
          if (this.st > 0.2) { this.bossAir = true; const to = t1.set(p.pos.x - fx * 1.4 * sz, 0, p.pos.z - fz * 1.4 * sz); this.pos.x = G.lerp(this.pos.x, to.x, Math.min(1, dt * 9)); this.pos.z = G.lerp(this.pos.z, to.z, Math.min(1, dt * 9)); this.pos.y = world.floorAt(this.pos.x, this.pos.z) + Math.sin(Math.PI * (k - 0.4) / 0.6) * 2.2 * sz; } }
        else {
          pose = S.ATK.kickR ? S.ATK.kickR[1] : S.LAND; rate = 26;
          if (!U.hit) { U.hit = true; const d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
            if (d < 3 * sz && p.pos.y - this.pos.y < 4) { p.inv = 0; p.takeHit(T.dmg * 1.4, this.pos, 3); p.mode = 'air'; p.vel.set(fx * 26, 10, fz * 26); p.noFlyT = 1.2; G.UI.toast('DROP KICK!', 'fatal'); G.camRig.shake(0.7); G.hitstop(0.1); G.Audio.punch(3, 'kick'); G.fx.sparks(p.center, t2.set(fx, 0.3, fz), 30, [1, 0.85, 0.5], 12); }
            else G.UI.toast('Dodged the drop kick!', 'big'); }
          const fl = world.floorAt(this.pos.x, this.pos.z); this.pos.y = Math.max(fl, this.pos.y - 14 * dt); if (this.pos.y <= fl + 0.01) { if (this.bossAir) { this.bossAir = false; this.slamFx(5); } pose = S.LAND; }
          if (this.st > 1.5) { this.bossAir = false; this.pos.y = world.floorAt(this.pos.x, this.pos.z); this.setState('bRecover'); B.next = G.rand(1.2, 2); }
        }
      }
      return [pose, rate];
    }
    slamFx(r) {
      G.Snow.crater(this.pos, Math.min(3.2, r * 0.3));
      G.fx.groundShock(this.pos, r * 1.5, 1); G.fx.snowBurst(this.pos, 2.2); G.fx.ring(t2.set(this.pos.x, this.pos.y + 0.3, this.pos.z), UP, 1, r * 1.3, 0.45, 0xffffff, 0.8);
      G.Audio.impact(1.2); G.Audio.bodyFall(true); G.camRig.shake(0.8); G.hitstop(0.06);
      G.Decor.blast(this.pos, r); this.world && 0;
      for (const o of G.director.enemies) if (o !== this && o.active && o.alive && !o.airborne && !o.flying && o.pos.distanceTo(this.pos) < r) { const d = t1.subVectors(o.pos, this.pos).setY(0).normalize(); o.launch(d.clone(), 8, 6); }
    }
    receiveHit(h) {
      if (!this.alive) return 'none';
      if (this.type.dark) { const r = G.DarkSanta.receive(this, h); if (r) return r; }
      if (this.type.king) { const r = G.King.receive(this, h); if (r) return r; }
      if (this.flying) { // sky fighter: knocked about in the air, falls when beaten
        this.hp -= h.dmg * (h.special ? (this.type.king ? 1.6 : 3) : 1) * (this.type.king && this.state === 'skyTired' ? 1.6 : 1); const d = h.dir;
        if (this.hp <= 0 || h.spike) { this.flying = false; this.launch(d, 6, h.spike ? -26 : 5); return this.hp <= 0 ? 'ko' : 'hit'; }
        this.vel.addScaledVector(d, 2.5 + h.power * 1.6); this.vel.y += h.launch ? 7 : 1.2; this.setState('skyHit'); return 'hit';
      }
      const T = this.type, d = h.dir, ground = !this.airborne && this.state !== 'knocked';
      if (T.boss && ground) { // armoured: only a stun opens it up; 10 hits while stunned set up the finishing slam
        const open = ['stunned', 'bDizzy', 'countered', 'qte'].includes(this.state);
        this.hitDir = d.clone(); this.armorFx = 0.12;
        if (!open) { this.hp = Math.max(1, this.hp - h.dmg * 0.12); if (!this.toldArmor) { this.toldArmor = true; G.UI.toast('Too tough! Snowball Bunzilla from a distance to stun him', 'hint'); } return 'hit'; }
        if ((this.bossHits || 0) >= 10) return 'hit'; // 10 is the most a stun allows — now SLAM
        this.hp = Math.max(1, this.hp - T.hp * 0.016 * G.Combo.mul() * G.clamp(h.power || 1, 0.8, 1.25));
        this.bossHits = (this.bossHits || 0) + 1;
        if (this.state === 'stunned') this.stunT = Math.max(this.stunT, this.st + 0.6);
        if (this.bossHits === 10) { // the opening: keep it stunned long enough to jump and slam
          this.slamReadyT = 8; this.nextStunAt = 0; if (this.state !== 'stunned') this.stun(8); this.stunT = Math.max(this.stunT || 0, this.st + 8);
          G.UI.toast(G.UI.device === 'pad' ? '10 HITS! JUMP (A), THEN SLAM (RS)!' : G.TOUCH ? '10 HITS! JUMP, THEN TAP SLAM!' : '10 HITS! JUMP (SPACE), THEN SLAM (X)!', 'boom'); G.Audio.chime(3);
        }
        return 'hit';
      }
      if (T.blocks && ground && this.state !== 'stunned' && !h.counter && !h.special && !h.launch && !h.flying && !h.aerial) {
        const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
        if (-(fx * d.x + fz * d.z) > 0.2) { this.setState('block'); this.vel.addScaledVector(d, 2.5); return 'blocked'; }
      }
      if (T.needsStun && ground && this.state !== 'stunned' && !h.counter && !h.special && !(h.flying && h.power > 4.5)) { this.hp -= 0.15; this.setState('block'); this.vel.addScaledVector(d, 1.5); return 'bounced'; }
      this.hp -= h.dmg; this.hitDir = d.clone();
      if (h.special) { this.hp = 0; this.launch(d, 18, 13); return 'ko'; }
      if (h.launch) { this.launch(d, 1.5, 15.5); this.juggle = true; return 'hit'; }
      if (h.spike) { this.airborne = true; this.setState('airborne'); this.vel.set(d.x * 5, -32, d.z * 5); this.spiked = true; return this.hp <= 0 ? 'ko' : 'hit'; }
      if (this.airborne) { G.Rag.kick(this, 0.6); this.vel.y = Math.max(this.vel.y, 4.5); this.vel.x = d.x * 1.5; this.vel.z = d.z * 1.5; this.st = 0; return this.hp <= 0 ? 'ko' : 'hit'; }
      if (this.state === 'stunned' && T.needsStun) {
        this.stunT = Math.max(this.stunT, this.st + 0.45); this.beat++;
        if (this.hp <= 0 || this.beat >= 8) { this.launch(d, 9, 6); return 'ko'; }
        return 'hit';
      }
      if (h.power >= 2.4 || this.hp <= 0) { this.launch(d, 3 + h.power * 2.6, 3 + h.power * 1.1); return this.hp <= 0 ? 'ko' : 'hit'; }
      this.setState('hit'); this.vel.set(d.x * (1.6 + h.power), 0, d.z * (1.6 + h.power));
      return 'hit';
    }
    knock(from, power, dmg) {
      if (!this.alive) return false;
      if (this.type.boss) { this.hp = Math.max(1, this.hp - dmg * 0.2); return false; }
      if (this.flying) { const d0 = t1.subVectors(this.center, from).normalize(); this.vel.addScaledVector(d0, 4 + power * 2); this.hp -= dmg * 0.5; this.setState('skyHit'); return true; }
      const d = t1.subVectors(this.pos, from); d.y = 0; const l = d.length() || 1; d.divideScalar(l);
      if (this.type.dark && this.state !== 'stunned') { this.vel.addScaledVector(d, 3 + power); this.hp -= dmg * 0.4; if (this.hp <= 0) this.launch(d.clone(), 6, 5); else this.setState('hit'); return true; }
      if (this.type.needsStun && this.state !== 'stunned') { this.vel.addScaledVector(d, 3 + power); this.hp -= dmg * 0.3; this.setState('hit'); return true; }
      this.hp -= dmg; this.launch(d.clone(), 4 + power * 3, 4 + power * 1.5); return true;
    }
    update(dt, p, world) {
      const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, dist = Math.hypot(dx, dz);
      this.sleeping = dist > 220 && this.state !== 'defeated';
      if (this.sleeping) { this.rig.root.visible = dist < 400; this.ind.visible = this.stunS.visible = false; return; }
      this.rig.root.visible = true; this.st += dt;
      const T = this.type, face = Math.atan2(dx, dz); this.mv.set(0, 0, 0);
      if (T.boss && this.alive) {
        if (this.hp < 1) this.hp = 1; // only the slam finishes Bunzilla
        this.updateBalls(dt, p, world);
        if (this.slamReadyT > 0) this.slamReadyT -= dt;
        if (!['stunned', 'bDizzy', 'countered', 'qte'].includes(this.state) && !(this.slamReadyT > 0)) this.bossHits = 0;
        if (this.boss && this.boss.fireOn && this.state !== 'bFireP' && this.state !== 'bFireA') { this.boss.fireOn = false; G.UI.fireWarn(false); if (this.glowLight) this.glowLight.color.setRGB(1, 0.19, 0.13); }
      }
      let pose = S.GUARD, rate = 14, k = 0; const R0 = this.rig.root;
      if (T.flyer && this.alive && !this.airborne && !['knocked', 'getup', 'defeated', 'title'].includes(this.state)) {
        this.flying = true;
        if (!this.state.startsWith('sky') && this.state !== 'stunned' && this.state !== 'countered') this.setState('sky');
        const c = this.center, tx = p.center.x + Math.cos(this.orbit) * 6.5, tz = p.center.z + Math.sin(this.orbit) * 6.5, ty = Math.max(p.center.y + 0.6, world.floorAt(tx, tz) + 2.5);
        const pdx = p.center.x - c.x, pdy = p.center.y - c.y, pdz = p.center.z - c.z, pd = Math.hypot(pdx, pdy, pdz) || 1;
        this.yaw = G.dampAngle(this.yaw, Math.atan2(pdx, pdz), 7, dt); this.orbit += dt * 0.5;
        switch (this.state) {
          case 'sky': {
            if (T.king && G.King.think(this, dt, p, pd)) break;
            const mx = tx - this.pos.x, my = ty - (this.pos.y + this.rig.hipH), mz = tz - this.pos.z, md = Math.hypot(mx, my, mz) || 1, sp = Math.min(T.speed, md * 1.8);
            this.mv.set((mx / md) * sp, (my / md) * sp, (mz / md) * sp); pose = S.HOVER;
            this.skyCD -= dt; if (this.skyCD <= 0 && pd < 16 && !G.DEBUG.passive && !G.locked && G.QTE.want(this)) { this.lastAtk = G.now; this.skyCD = 2.5; G.QTE.start(this); }
            else if (this.skyCD <= 0 && pd < 16 && !G.DEBUG.passive && !G.locked) { this.unblock = Math.random() < 0.35; this.tele = T.tele * G.director.teleMul(); this.setState('skyPrep'); this.lastAtk = G.now; G.Audio.warn(); }
            break;
          }
          case 'skyPrep': pose = S.PREP; rate = 8; if (this.st >= this.tele) { G.Audio.whoosh(1.6); this.setState('skyAtk'); this.resolved = false; this.dash = new V(pdx / pd, pdy / pd, pdz / pd); } break;
          case 'skyAtk': pose = S.ATK.heavyR[1]; rate = 30; if (this.st < 0.32) this.mv.copy(this.dash).multiplyScalar(26);
            if (!this.resolved && pd < T.reach) { this.resolved = true; p.takeHit(T.dmg, this.pos, 1.6); }
            if (this.st > 0.32 && !this.resolved) this.resolved = true;
            if (this.st > 0.55) { this.setState('skyRec'); this.skyCD = G.rand(1.6, 3) * G.director.teleMul(); this.unblock = false; } break;
          case 'skyQte': pose = S.PREP; rate = 8; this.mv.set(0, 0, 0); break;
          case 'skyRec': pose = S.HOVER; if (this.st > 0.6) this.setState('sky'); break;
          case 'skyHit': pose = S.HIT; rate = 24; if (this.st > 0.35) this.setState('sky'); break;
          case 'skyTalk': pose = this.talkPose || S.HOVER; rate = 6; this.mv.set(0, 0, 0); if (this.talkPos) this.pos.lerp(this.talkPos, Math.min(1, dt * 2)); break;
          case 'skyLaserP': case 'skyLaserA': case 'skyTired': case 'skySummon': [pose, rate] = G.King.state(this, dt, p, world); break;
          case 'stunned': pose = S.STUN; if (this.st > this.stunT) this.setState('sky'); break;
          case 'countered': pose = S.HIT; if (this.st > 0.9) this.setState('sky'); break;
        }
        // red aura: light + embers (+ a trail while it swoops)
        this.glowLight.intensity = 2.2 + Math.sin(G.realNow * 9) * 0.4; this.glowLight.position.copy(c);
        for (let i = 0; i < (this.state === 'skyAtk' ? 6 : 1); i++) G.fx.glow.emit(c.x + G.rand(-0.6, 0.6), c.y + G.rand(-1, 1), c.z + G.rand(-0.6, 0.6), G.rand(-0.5, 0.5), G.rand(0.5, 1.5), G.rand(-0.5, 0.5), G.rand(0.4, 0.9), 0.5, 0.1, 1, 0.12, 0.05, 0.8, 1, -0.5);
      } else if (T.dark && this.alive && !this.airborne && !['knocked', 'getup', 'defeated', 'title', 'qte', 'stunned', 'countered', 'grabbed', 'hit', 'fear', 'recover'].includes(this.state)) {
        [pose, rate] = G.DarkSanta.ai(this, dt, p, world, dist, face);
      } else if (T.boss && this.alive && !this.airborne && !['knocked', 'getup', 'defeated', 'title', 'qte', 'stunned', 'countered', 'grabbed'].includes(this.state)) {
        [pose, rate] = this.bossAI(dt, p, world, dist, face);
      } else {
      if (this.glowLight) this.glowLight.intensity = this.alive ? (T.boss ? 3 : 1.2) : 0;
      this.flying = false;
      switch (this.state) {
        case 'title': pose = this.titlePose || S.GUARD; rate = 5; this.yaw = G.dampAngle(this.yaw, this.titleYaw, 4, dt); if (this.titleWalk) { this.mv.copy(this.titleWalk); k = 1; } break; // the trailer can walk an actor
        case 'alert': this.yaw = G.dampAngle(this.yaw, face, 6, dt); if (this.st > 0.5) this.setState('approach'); break;
        case 'approach': case 'circle': case 'taunt': {
          this.slot = G.dampAngle(this.slot, this.slotT, 1.5, dt);
          let tx, tz;
          if (T.ranged) { const kd = T.keep; tx = p.pos.x - (dx / (dist || 1)) * kd; tz = p.pos.z - (dz / (dist || 1)) * kd; }
          else { tx = p.pos.x + Math.cos(this.slot) * this.ringR; tz = p.pos.z + Math.sin(this.slot) * this.ringR; }
          const mx = tx - this.pos.x, mz = tz - this.pos.z, md = Math.hypot(mx, mz);
          const far = md > 3.5, spd = far ? T.speed * G.director.spdMul() : Math.min(1.7, md * 1.5);
          if (md > 0.35 && this.state !== 'taunt') { this.mv.set((mx / md) * spd, 0, (mz / md) * spd); }
          if (this.state === 'approach' && md < 1.5) this.setState('circle');
          if (this.state === 'circle' && md > 6) this.setState('approach');
          if (this.state === 'circle' && this.st > 2.5 && Math.random() < dt * 0.25) this.setState('taunt');
          if (this.state === 'taunt' && this.st > 1.1) this.setState('circle');
          this.yaw = G.dampAngle(this.yaw, far && this.state === 'approach' ? Math.atan2(mx, mz) : face, 8, dt);
          const ms = this.mv.length(); k = ms > 3 ? 2 : ms > 0.3 ? 1 : 0;
          pose = this.state === 'taunt' ? S.TAUNT : S.GUARD; break;
        }
        case 'prepare':
          this.yaw = G.dampAngle(this.yaw, face, 10, dt); pose = T.ranged ? S.AIM : S.PREP; rate = 8;
          if (!T.ranged && dist > 3.2) this.mv.set((dx / dist) * 2.6, 0, (dz / dist) * 2.6);
          if (this.st >= this.tele) {
            if (T.ranged) { G.director.fire(this, p); this.setState('recover'); }
            else { this.setState('attack'); this.resolved = false; G.Audio.swing(T.style === 'heavy' ? 1.4 : 0.7); }
          }
          break;
        case 'attack': {
          this.yaw = G.dampAngle(this.yaw, face, 6, dt); rate = 30;
          pose = this.st < 0.25 ? S.PREP : (T.needsStun ? S.ATK.heavyR[1] : S.ATK.crossR[1]);
          if (this.st < 0.25 && dist > T.reach * 0.6) { const ls = Math.min(26, (dist - T.reach * 0.6) / Math.max(0.05, 0.25 - this.st)); this.mv.set((dx / dist) * ls, 0, (dz / dist) * ls); }
          if (!this.resolved && this.st >= 0.25) {
            this.resolved = true;
            const dy = Math.abs(p.pos.y - this.pos.y);
            const front = (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / (dist || 1);
            if (dist < T.reach && dy < 2.2 && front > 0.3) p.takeHit(T.dmg, this.pos, T.needsStun ? 2 : 1);
          }
          if (this.st > 0.6) this.setState('recover');
          break;
        }
        case 'recover': if (this.st > 0.6) this.setState('circle'); break;
        case 'hit': pose = S.HIT; rate = 30; if (this.st > 0.35) this.setState('circle'); break;
        case 'grabbed': pose = this.grabPose || S.HIT; rate = 20; break;
        case 'fear': { pose = S.HIT; rate = 10; const k = this.st < 0.35 ? 0 : (T.speed || 5) * 1.2; this.mv.set(-Math.sin(face) * k, 0, -Math.cos(face) * k); this.yaw = G.dampAngle(this.yaw, this.st < 0.35 ? face : face + Math.PI, 8, dt); if (this.st > 2.2) this.setState('circle'); break; } // running scared after a fatality
        case 'qte': pose = S.PREP; rate = 8; this.yaw = G.dampAngle(this.yaw, face, 8, dt); break;
        case 'block': pose = S.BLOCK; rate = 30; if (this.st > 0.45) this.setState('circle'); break;
        case 'stunned': pose = S.STUN; rate = 10; if (this.st > this.stunT) this.setState('circle'); break;
        case 'countered': pose = S.HIT; rate = 24; if (this.st > 0.9) this.setState('circle'); break;
        case 'airborne': pose = G.Anim.tumble(this._tp || (this._tp = new Float32Array(P.N)), G.now); rate = 12; break;
        case 'knocked': pose = S.LIE; rate = 10; if (this.st > 2.3 && !this.pinned) this.setState(this.hp <= 0 ? 'defeated' : 'getup'); if (this.state === 'defeated') this.defeat(); break;
        case 'getup': pose = S.GUARD; if (this.st > 0.7) this.setState('circle'); break;
        case 'defeated': pose = S.LIE; rate = 8;
          if (this.st > 6 && !this.gl) this.rig.setOpacity(Math.max(0, 1 - (this.st - 6) / 1.5));
          if (this.st > 7.5) { this.active = false; this.rig.root.visible = false; if (this.glowLight) this.glowLight.intensity = 0; }
          break;
      }
      }
      // physics: knockback velocity + AI movement, separation, building collision
      if (this.state === 'grabbed') { /* held: Santa's grapple moves this enemy */ }
      else if (this.flying) {
        this.vel.multiplyScalar(Math.exp(-3 * dt)); this.pos.addScaledVector(this.vel, dt).addScaledVector(this.mv, dt);
        const fl = world.floorAt(this.pos.x, this.pos.z) + (T.dark ? 0 : 0.6); if (this.pos.y < fl) this.pos.y = fl;
      } else if (this.airborne) {
        this.vel.y -= 26 * dt; this.pos.addScaledVector(this.vel, dt); world.collide(this.pos, this.vel, 0.4, 1.8);
        if (this.thrown > 0) { // a tossed enemy bowls over anyone it flies into
          this.thrown -= dt;
          for (const o of G.director.enemies) if (o !== this && o.active && o.alive && !o.airborne && !o.flying && o.center.distanceTo(this.center) < 1.3 + o.size * 0.5) {
            const d = t2.subVectors(o.pos, this.pos).setY(0).normalize(), direct = o === this.thrownAt; o.hp -= direct ? 2.5 : 1; o.launch(d.clone().add(this.tossDir || d).normalize(), direct ? 16 : 12, direct ? 9 : 7);
            if (direct) { this.vel.multiplyScalar(-0.2); this.thrownAt = null; this.thrown = 0; G.UI.toast('Elf Bowling!', 'big'); G.camRig.shake(0.3); G.hitstop(0.08); G.fx.flash(o.center, 2.5); }
            G.fx.snowBurst(o.pos, 0.6); G.Audio.punch(2); G.camRig.shake(0.15); if (G.player.combat) G.player.combat.addCombo(1, 'hit');
          }
        }
        this.tumble += this.spinV * dt;
        const f = world.floorAt(this.pos.x, this.pos.z);
        if (this.pos.y <= f && this.vel.y <= 0) {
          if (this._slamKill) { this._slamKill = false; this.pos.y = f; this.airborne = false; G.AirQTE.burst(this); return; }
          const imp = -this.vel.y;
          if (!this.bounced && imp > 9 && !this.spiked) { // ragdoll bounce: one hop off the snow before flopping down
            this.bounced = true; this.pos.y = f; this.vel.set(this.vel.x * 0.6, imp * 0.3, this.vel.z * 0.6); this.spinV *= 0.45; G.Rag.impact(this, imp);
            G.fx.burstDust(this.pos, 10, 3, 1); G.Audio.bodyFall && G.Audio.bodyFall(this.size > 1.2);
          } else {
          this.lieDir = Math.sin(this.tumble) >= 0 ? -Math.PI / 2 : Math.PI / 2; this.lieRoll = G.rand(-0.35, 0.35); G.Rag.impact(this, imp);
          this.pos.y = f; this.airborne = false; this.thrown = 0; this.thrownAt = null; this.juggle = false; this.vel.set(this.vel.x * 0.3, 0, this.vel.z * 0.3);
          if (imp > 14 || this.spiked) { if (this.spiked) this.hp -= 2; G.fx.groundShock(this.pos, 3 + Math.min(imp, 40) / 10, 0.25); G.camRig.shake(0.12); G.Audio.impact(0.3); G.Audio.bodyFall(this.size > 1.2); world.impulse(this.pos, 5, 6); }
          else G.fx.burstDust(this.pos, 12, 3, 1);
          this.spiked = false;
          if (this.hp <= 0) this.defeat(); else this.setState('knocked');
          }
        }
      } else {
        this.vel.x = G.damp(this.vel.x, 0, 6, dt); this.vel.z = G.damp(this.vel.z, 0, 6, dt);
        t2.copy(this.vel).add(this.mv);
        if (this.alive) for (const o of G.director.enemies) {
          if (o === this || !o.active || !o.alive || o.airborne) continue;
          const sx = this.pos.x - o.pos.x, sz = this.pos.z - o.pos.z, sd = Math.hypot(sx, sz);
          const rr = 0.45 * (this.size + o.size); if (sd < rr && sd > 0.001) { t2.x += (sx / sd) * (rr - sd) * 6; t2.z += (sz / sd) * (rr - sd) * 6; }
        }
        if (this.alive && dist < 0.4 + this.size * 0.45 && p.mode === 'ground') { t2.x -= (dx / (dist || 1)) * 4; t2.z -= (dz / (dist || 1)) * 4; }
        this.pos.addScaledVector(t2, dt); world.collide(this.pos, t2, 0.4, 1.8);
        if (!this.bossAir) this.pos.y = world.floorAt(this.pos.x, this.pos.z);
      }
      // animation
      if (k > 0) { this.phase += dt * (this.mv.length() / (k > 1 ? 2.3 : 1.4)) * 6.283; G.Anim.loco(this.anim.tgt, this.phase, k === 2 ? 2 : 0.9, S.GUARD); }
      else this.anim.tgt.set(pose);
      this.anim.update(dt, rate);
      const flop = this.airborne || this.state === 'knocked' || this.state === 'defeated';
      if (flop && this.state !== 'title') G.safe('ragdoll', () => G.Rag.step(this, dt, !this.airborne)); else if (this.rag && this.rag.on) G.Rag.stop(this);
      // orientation: upright / tumbling / lying on back
      const R = this.rig.root;
      q1.setFromAxisAngle(UP, this.yaw);
      const lying = this.state === 'knocked' || this.state === 'defeated';
      if (this.airborne) q1.multiply(q2.setFromAxisAngle(XA, -this.tumble));
      else if (this.state === 'grabbed' && this.heldTilt) q1.multiply(q2.setFromAxisAngle(XA, -this.heldTilt));
      else if (lying) { q1.multiply(q2.setFromAxisAngle(XA, this.lieDir || -Math.PI / 2)); if (this.lieRoll) q1.multiply(q2.setFromAxisAngle(ZA, this.lieRoll)); }
      this.qVis.slerp(q1, 1 - Math.exp(-(this.airborne ? 20 : this.state === 'grabbed' ? 28 : 9) * dt));
      R.quaternion.copy(this.qVis);
      const hip = this.rig.hipH; this.lieK = G.damp(this.lieK || 0, lying ? 1 : 0, 8, dt);
      this.sinkY = G.damp(this.sinkY || 0, !this.airborne && !this.flying && this.state !== 'grabbed' ? G.Snow.sink(this.pos) * Math.min(1.4, this.size) : 0, 10, dt);
      R.position.set(this.pos.x, this.pos.y + G.lerp(hip, 0.2 * this.size, this.lieK) - this.sinkY, this.pos.z);
      this.center.set(this.pos.x, this.pos.y + G.lerp(hip + 0.35 * this.size, 0.25, this.lieK), this.pos.z);
      if (T.dark) G.DarkSanta.fx(this, dt);
      if (this.gl) {
        const a = this.adapter; a.animState = k === 2 ? 'run' : k === 1 ? 'walk' : 'idle'; a.mode = this.airborne ? 'air' : 'ground'; a.combat.action = k > 0 ? null : 1;
        if (this.state === 'defeated' && this.st > 6) R.position.y -= (this.st - 6) * 0.9;
        this.gl.update(dt, a);
      }
      // indicators
      const thr = this.isThreat();
      this.ind.visible = thr; this.stunS.visible = this.state === 'stunned';
      if (thr) { this.ind.material.map = T.unblockable || this.unblock ? G.director.tex.red : G.director.tex.yellow; this.ind.position.set(this.pos.x, this.pos.y + 2.35 * this.size, this.pos.z); this.ind.scale.setScalar(0.5 + 0.12 * Math.sin(G.realNow * 18)); }
      if (this.stunS.visible) { this.stunS.position.set(this.pos.x, this.pos.y + 2.15 * this.size, this.pos.z); this.stunS.material.rotation = G.realNow * 4; }
    }
    shift(dx, dz) { this.pos.x -= dx; this.pos.z -= dz; }
  }

  G.Director = class {
    constructor(scene, world) {
      this.scene = scene; this.world = world; this.enemies = []; this.cool = 1.2; this.wave = 0; this.waveT = 0; this.slotT = 0; this.defeated = 0;
      this.tex = { yellow: iconTex('yellow'), red: iconTex('red'), stun: iconTex('stun') };
      this.bolts = [];
      const bg = new THREE.SphereGeometry(0.2, 12, 8);
      for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xb6ff5a })); m.visible = false; scene.add(m); this.bolts.push({ mesh: m, pos: new V(), vel: new V(), alive: false }); }
    }
    get diff() { return G.clamp(G.SET.difficulty | 0, 1, 3); }
    // endless waves: everything ramps with the wave number — wave 30 is brutal, wave 50 is close to impossible
    get ramp() { return Math.min(70, Math.max(0, this.wave - 1)); }
    hpMul() { return Math.min(4.2, 1 + 0.045 * this.ramp); }
    dmgMul() { return Math.min(3.3, 1 + 0.035 * this.ramp); }
    spdMul() { return Math.min(1.65, 1 + 0.011 * this.ramp); }
    maxAttackers() { return Math.min(6, [1, 1, 2, 3][this.diff] + Math.floor(this.ramp / 10)); }
    teleMul() { return [1.3, 1.3, 1, 0.78][this.diff] * Math.max(0.42, 1 - 0.012 * this.ramp); }
    get(type) { let e = this.enemies.find((x) => !x.active && x.type.name === type); if (!e) { e = new Enemy(type, this.scene); this.enemies.push(e); } return e; }
    spawnSet(types, center, rMin = 12, rMax = 22) { // a scripted group (story mode)
      const n = types.length, out = [];
      types.forEach((ty, i) => {
        let pos = null;
        for (let tries = 0; tries < 14 && !pos; tries++) {
          const a = (i / n) * 6.283 + G.rand(-0.3, 0.3) + tries, r = G.rand(rMin, rMax) + tries;
          const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r;
          if (!this.world.insideBox(x + G.origin.x, z + G.origin.z, this.world.terrainAt(x, z) + 1, 0.6)) { const y = this.world.floorAt(x, z); if (!this.world.lastWater) pos = new V(x, y, z); }
        }
        if (!pos) pos = new V(center.x + G.rand(-6, 6), 0, center.z + G.rand(-6, 6)), pos.y = this.world.floorAt(pos.x, pos.z);
        const e = this.get(ty);
        if (ty === 'shadow') { e.spawn(pos.setY(pos.y + 12)); e.setState('sky'); }
        else if (ty === 'boss') { e.spawn(pos.setY(pos.y + 40)); e.boss = null; e.setState('bIntro'); e.bossAir = true; }
        else if (ty === 'dark') { e.spawn(pos.setY(pos.y + 30)); e.ds = null; e.setState('dIntro'); e.flying = true; }
        else if (ty === 'king') { e.spawn(pos.setY(pos.y + 14)); e.setState('sky'); }
        else { e.spawn(pos); }
        out.push(e);
      });
      return out;
    }
    spawnWave(center) {
      this.wave++; G.Unlocks.reach(this.wave); const w = this.wave, r = this.ramp;
      if (w > (G.SET.bestWave || 0)) { G.SET.bestWave = w; G.saveSettings && G.saveSettings(); }
      const n = G.clamp((G.SET.enemyCount | 0) + Math.floor(r * 0.3), 1, G.TOUCH ? 14 : 22); const types = [];
      if (w > 1 && n >= 3) {
        const heavy = Math.min(Math.ceil(n * 0.35), 1 + Math.floor(r / 6)), shield = Math.min(Math.ceil(n * 0.25), 1 + Math.floor(r / 6)), caster = w >= 3 ? Math.min(Math.ceil(n * 0.2), 1 + Math.floor(r / 8)) : 0;
        for (let i = 0; i < heavy; i++) types.push('heavy');
        for (let i = 0; i < shield && types.length < n - 1; i++) types.push('defensive');
        for (let i = 0; i < caster && types.length < n - 1; i++) types.push('ranged');
      }
      if (w >= 2) { const gb = Math.min(Math.ceil(n * 0.3), 1 + Math.floor(r / 3)); for (let i = 0; i < gb && types.length < n; i++) types.push('ginger'); if (!G.SET.gingerSeen) { G.SET.gingerSeen = 1; setTimeout(() => G.UI.toast('Run, run, as fast as you can… the gingerbread men are here!', 'big'), 2600); } }
      while (types.length < n) types.push('basic');
      types.forEach((ty, i) => {
        let pos = null;
        for (let tries = 0; tries < 12 && !pos; tries++) {
          const a = (i / n) * 6.283 + G.rand(-0.3, 0.3) + tries, r = G.rand(12, 22) + tries;
          const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r;
          if (!this.world.insideBox(x + G.origin.x, z + G.origin.z, this.world.terrainAt(x, z) + 1, 0.6)) {
            const y = this.world.floorAt(x, z); if (!this.world.lastWater && Math.abs(y - center.y) < 8) pos = new V(x, y, z);
          }
        }
        if (pos) this.get(ty).spawn(pos);
      });
      G.UI.toast(`Naughty Wave ${w}${w >= 45 ? ' — IMPOSSIBLE?' : w >= 30 ? ' — INSANE' : w >= 20 ? ' — Brutal' : w >= 10 ? ' — Hard' : ''}!`, 'big');
      if (w === 20 || w === 30 || w === 50) setTimeout(() => G.Cutscene.beat('w' + w, null), 2200);
      G.Igloos.spawnFor(this.wave, center);
      if (this.wave > 1) { const a = Math.random() * 6.283, r = G.rand(8, 16); G.Powerups.drop(new V(center.x + Math.cos(a) * r, 0, center.z + Math.sin(a) * r)); }
      const shadows = this.wave >= 20 && this.wave % 5 !== 0 ? 1 + Math.floor((this.wave - 20) / 8) : 0;
      for (let i = 0; i < shadows; i++) { const a = Math.random() * 6.283, sb = this.get('shadow'); sb.spawn(new V(center.x + Math.cos(a) * 18, this.world.floorAt(center.x + Math.cos(a) * 18, center.z + Math.sin(a) * 18) + 14, center.z + Math.sin(a) * 18)); sb.setState('sky'); }
      if (this.wave >= 30 && this.wave % 10 === 0) { const b = this.get('boss'), a = Math.random() * 6.283; b.spawn(new V(center.x + Math.cos(a) * 22, this.world.floorAt(center.x + Math.cos(a) * 22, center.z + Math.sin(a) * 22) + 40, center.z + Math.sin(a) * 22)); b.boss = null; b.setState('bIntro'); b.bossAir = true; }
      if (this.wave >= 35 && this.wave % 5 === 0 && this.wave % 10 !== 0) { const a = Math.random() * 6.283, x = center.x + Math.cos(a) * 12, z = center.z + Math.sin(a) * 12, d = this.get('dark'); d.spawn(new V(x, this.world.floorAt(x, z) + 30, z)); d.ds = null; d.setState('dIntro'); d.flying = true; }
      if (this.wave % 10 === 0) { // Dark Santa
        const a = Math.random() * 6.283, x = center.x + Math.cos(a) * 12, z = center.z + Math.sin(a) * 12, d = this.get('dark');
        d.spawn(new V(x, this.world.floorAt(x, z) + 30, z)); d.ds = null; d.setState('dIntro'); d.flying = true;
        setTimeout(() => G.UI.toast('Something dark is coming down the chimney…', 'boom'), 500);
        setTimeout(() => G.Cutscene.beat('dark', d), 1200);
      } else if (this.wave % 5 === 0) {
        const b = this.get('boss'), a = Math.random() * 6.283; b.spawn(new V(center.x + Math.cos(a) * 20, this.world.floorAt(center.x + Math.cos(a) * 20, center.z + Math.sin(a) * 20) + 40, center.z + Math.sin(a) * 20)); b.boss = null; b.setState('bIntro'); b.bossAir = true; setTimeout(() => G.Cutscene.beat('bunzilla', b), 1400);
        setTimeout(() => G.UI.toast('BUNZILLA IS COMING!', 'boom'), 600);
      } else if (this.wave === 3 || (this.wave > 3 && this.wave % 2 === 1)) {
        const sb = this.get('shadow'); sb.spawn(new V(center.x, this.world.floorAt(center.x, center.z + 18) + 14, center.z + 18)); sb.setState('sky');
        setTimeout(() => G.UI.toast('The Shadow Bunny rises!', 'boom'), 900);
      }
    }
    onDefeat(e) { this.defeated++;
      if (e && e.type && e.type.king) { G.King.off(e); G.UI.toast('THE EASTER BUNNY IS DOWN!', 'boom'); G.slowmo(0.12, 1.6); G.camRig.zoomFx = 1; G.fx.flash(e.center, 8, [1, 0.2, 0.3], 0.5); G.fx.groundShock(e.pos, 20, 1.2); G.Audio.boom(); G.Audio.rareHoho && G.Audio.rareHoho(); for (let i = 0; i < 4; i++) G.Powerups.drop(e.pos.clone().add(new V(G.rand(-5, 5), 0, G.rand(-5, 5)))); return; }
      if (e && e.type && e.type.decoy) { G.UI.toast('The "Easter Bunny" is down!', 'boom'); G.slowmo(0.2, 1); }
      if (e && e.type && e.type.dark) { G.Laser.unlock(); G.UI.toast('Dark Santa is on the Naughty List!', 'boom'); G.slowmo(0.15, 1.2); G.camRig.zoomFx = 1; G.fx.flash(e.center, 6, [1, 0.2, 0.1], 0.4); G.fx.groundShock(e.pos, 16, 1); G.Audio.boom(); G.Audio.rareHoho && G.Audio.rareHoho();
        for (let i = 0; i < 3; i++) G.Powerups.drop(e.pos.clone().add(new V(G.rand(-4, 4), 0, G.rand(-4, 4)))); return; }
      if (e && e.type && e.type.boss) { if (!e.exploded) G.UI.toast('Bunzilla is toast!', 'boom'); for (let i = 0; i < 3; i++) G.Powerups.drop(e.pos.clone().add(new V(G.rand(-4, 4), 0, G.rand(-4, 4)))); return; } if (e && e.type && !G.Tut.active && Math.random() < (e.type.needsStun || e.type.flyer ? 0.6 : 0.08)) G.Powerups.drop(e.pos.clone()); }
    attachModels() { for (const e of this.enemies) e.attachModel(); }
    radialKnock(pos, r, power, dmg, count) {
      let n = 0;
      for (const e of this.enemies) { if (!e.active || !e.alive) continue; const d = e.pos.distanceTo(pos); if (d < r && e.knock(pos, power * (1 - (d / r) * 0.5), dmg)) n++; }
      G.Igloos.blast(pos, r, Math.max(1, dmg) * 1.5); G.Decor.blast(pos, r);
      return count ? n : 0;
    }
    fire(e, p) {
      const b = this.bolts.find((x) => !x.alive); if (!b) return;
      b.alive = true; b.owner = 'enemy'; b.shooter = e; b.life = 4; b.mesh.visible = true; b.mesh.material.color.set(0xb6ff5a);
      b.pos.copy(e.center).addScaledVector(UP, 0.2); b.vel.subVectors(p.center, b.pos).setLength(22);
    }
    reflect(b) { b.owner = 'player'; b.life = 2; b.mesh.material.color.set(0xffe08a); b.vel.subVectors(b.shooter.center, b.pos).setLength(38); }
    update(dt, p) {
      const alive = this.enemies.filter((e) => e.active && e.alive);
      if (!alive.length && !G.Igloos.aliveCount() && this.hadAlive) { this.hadAlive = false; if (p.gltf && p.gltf.cheer) setTimeout(() => p.gltf && p.gltf.cheer(), 600); }
      if (alive.length) this.hadAlive = true;
      const igl = G.Igloos.aliveCount();
      if (!alive.length && !igl) {
        this.waveT += dt;
        if (!this.hold && this.wave % 5 === 3 && this.ringsAt !== this.wave && this.waveT > 2.5 && !G.Story.on) { this.ringsAt = this.wave; this.hold = true; G.Rings.start(() => { this.hold = false; this.waveT = 2; }); }
        else if (!this.hold && this.wave % 10 === 7 && this.sleighAt !== this.wave && this.waveT > 2.5 && !G.Story.on) { this.sleighAt = this.wave; this.hold = true; G.Sleigh.start(() => { this.hold = false; this.waveT = 2; }, { time: 80, jets: Math.min(6, 3 + Math.floor(this.wave / 15)) }); }
        else if (!this.hold && this.wave % 5 === 4 && this.chaseAt !== this.wave && this.waveT > 2.5 && !G.Story.on) { this.chaseAt = this.wave; this.hold = true; G.Chase.start(() => { this.hold = false; this.waveT = 2; }, { n: Math.min(10, 5 + Math.floor(this.wave / 10)), time: 60, speed: Math.min(95, 60 + this.wave) }); }
        else if (!this.hold && this.wave > 0 && this.wave % 5 === 0 && this.bonusAt !== this.wave && this.waveT > 2.5 && !G.Story.on) { this.bonusAt = this.wave; this.hold = true; G.Bonus.start(() => { this.hold = false; this.waveT = 2; }); }
        else if (!this.hold && this.waveT > 3.5 && p.mode === 'ground' && !this.world.lastWater && p.pos.y < 700) { this.waveT = 0; this.spawnWave(p.pos); }
      } else this.waveT = 0;
      // spacing slots: keep melee enemies spread evenly around the player without crossing
      this.slotT -= dt;
      if (this.slotT <= 0) {
        this.slotT = 0.5;
        const melee = alive.filter((e) => !e.type.ranged && !e.type.flyer && !e.type.boss && !e.sleeping).map((e) => ({ e, a: Math.atan2(e.pos.z - p.pos.z, e.pos.x - p.pos.x) })).sort((a, b) => a.a - b.a);
        const n = melee.length; if (n) { const base = melee[0].a; melee.forEach((m, i) => { m.e.slotT = base + (i * 6.283) / n + 0.25 * Math.sin(G.now * 0.3 + i); m.e.ringR = (n > 5 ? 5.4 : 4.4) + (i % 2) * 0.8; }); }
      }
      // attack tokens
      const threats = alive.filter((e) => e.isThreat()).length;
      this.cool -= dt;
      const reachable = p.pos.y - p.floor < 3;
      if (this.cool <= 0 && threats < this.maxAttackers() && reachable && !G.DEBUG.passive && !G.locked) {
        let best = null, bs = -1e9;
        for (const e of alive) {
          if (e.type.ranged || e.type.flyer || !(e.state === 'circle' || e.state === 'approach') || e.st < 0.3 || e.sleeping) continue;
          const d = e.pos.distanceTo(p.pos); if (d > 8) continue;
          const behind = -((e.pos.x - p.pos.x) * Math.sin(p.yaw) + (e.pos.z - p.pos.z) * Math.cos(p.yaw)) / (d || 1);
          const s = G.now - e.lastAtk + behind * 0.8 + Math.random();
          if (s > bs) { bs = s; best = e; }
        }
        if (best) {
          best.beginPrepare(this.teleMul());
          this.cool = G.rand(0.55, 1.25) * (this.diff === 3 ? 0.7 : 1) * Math.max(0.35, 1 - 0.013 * this.ramp);
          if ((this.diff === 3 && Math.random() < 0.35) || (this.diff === 2 && Math.random() < 0.12)) this.cool = 0.12;
        }
      }
      for (const e of alive) if (e.type.ranged && (e.state === 'circle' || e.state === 'approach') && !e.sleeping && G.now - e.lastAtk > 3.5 + Math.random() * 2) {
        const d = e.pos.distanceTo(p.pos); if (d > 6 && d < 32 && !G.DEBUG.passive && !G.locked) e.beginPrepare(this.teleMul());
      }
      for (const e of this.enemies) if (e.active) e.update(dt, e.victim && e.alive ? e.victim : p, this.world); // in the city, thugs may be picking on a townsperson
      // projectiles
      for (const b of this.bolts) {
        if (!b.alive) continue; b.life -= dt;
        if (b.owner === 'enemy') { t1.subVectors(p.center, b.pos).normalize(); const sp = b.vel.length(); b.vel.addScaledVector(t1, sp * 0.9 * dt).setLength(sp); }
        b.pos.addScaledVector(b.vel, dt); b.mesh.position.copy(b.pos);
        G.fx.glow.emit(b.pos.x, b.pos.y, b.pos.z, 0, 0, 0, 0.18, 0.7, 0.1, b.owner === 'player' ? 1 : 0.7, 1, b.owner === 'player' ? 0.5 : 0.35, 0.8, 0, 0);
        let kill = b.life <= 0 || b.pos.y < this.world.terrainAt(b.pos.x, b.pos.z);
        if (!kill && b.owner === 'enemy' && b.pos.distanceTo(p.center) < 0.9) { p.takeHit(b.shooter.type.dmg, b.pos, 1); kill = true; }
        if (!kill && b.owner === 'player') for (const e of alive) if (e.center.distanceTo(b.pos) < 1.1) { e.receiveHit({ dmg: 3, power: 3, dir: b.vel.clone().setY(0).normalize(), counter: true }); p.combat.addCombo(1, 'reflect'); G.fx.sparks(b.pos, UP, 20); kill = true; break; }
        if (kill) { b.alive = false; b.mesh.visible = false; G.fx.flash(b.pos, 1.2, [0.8, 1, 0.5]); }
      }
    }
    shift(dx, dz) { for (const e of this.enemies) e.shift(dx, dz); for (const b of this.bolts) { b.pos.x -= dx; b.pos.z -= dz; } }
  };
})();
