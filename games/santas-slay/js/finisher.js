// Two extra ways to make a mess:
//  G.Cane    - pull a candy cane out of the snow and club elves with it (hits harder and reaches further, snaps after 3–10 hits)
//  G.AirQTE  - mid-juggle, a random button flashes (a swipe on phones): hit it and Santa piledrives the elf into the
//              snow, where it bursts in a bloody finisher
(function () {
  const V = THREE.Vector3, t1 = new V(), t2 = new V(), t3 = new V(), UP = new V(0, 1, 0), q1 = new THREE.Quaternion();
  const el = (id) => document.getElementById(id);

  function stripes() {
    const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, 32, 128); g.fillStyle = '#d4111f';
    for (let i = -2; i < 10; i++) { g.beginPath(); g.moveTo(0, i * 16); g.lineTo(32, i * 16 + 14); g.lineTo(32, i * 16 + 22); g.lineTo(0, i * 16 + 8); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t;
  }
  function caneMesh(mat, len) { // shaft along +Y from 0 to len, hook on top
    const g = new THREE.Group(), r = 0.045;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat); s.position.y = len / 2; g.add(s);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.15, r, 8, 14, Math.PI), mat); h.position.set(-0.15, len, 0); g.add(h);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
  }

  G.Cane = {
    held: null, spots: [], shards: [], near: null,
    init(scene) {
      this.scene = scene; const tex = stripes();
      this.mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0.05 });
      this.hand = caneMesh(this.mat, 1.25); this.hand.visible = false; scene.add(this.hand);
      this.shardGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.14, 6);
      // small canes stuck in the snow around the fighting ring (plus the giant ones ringing the clearing, from G.Decor)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.283 + 0.35, r = 16 + (i % 3) * 9, x = Math.cos(a) * r, z = Math.sin(a) * r;
        this.spots.push(this.plant(x, z, a, null));
      }
      const tag = this.tag = document.createElement('div'); tag.id = 'pickTag'; tag.hidden = true; document.body.appendChild(tag);
    },
    plant(x, z, a, hits) { const m = caneMesh(this.mat, 1.05); m.rotation.set(0.12 * Math.sin(a * 3), a, 0.12 * Math.cos(a * 2)); this.scene.add(m); return { x, z, mesh: m, taken: 0, hits, temp: hits != null }; },
    durability() { return 3 + Math.floor(Math.random() * 8); },
    // the pick-up button (the snowball button): grab the nearest cane, or put yours down
    interact(p) {
      if (p.dead || p.mode !== 'ground') return false;
      if (this.held) { this.putDown(p); return true; }
      const n = this.near; if (!n) return false;
      if (n.decor != null) { const D = G.Decor, c = D.canes[n.decor]; c.taken = 35; D.caneIM.setMatrixAt(n.decor, new THREE.Matrix4().makeScale(0, 0, 0)); D.caneIM.instanceMatrix.needsUpdate = true; this.take(p, null); }
      else { const s = n.spot; this.take(p, s.hits); if (s.temp) { this.scene.remove(s.mesh); this.spots.splice(this.spots.indexOf(s), 1); } else s.taken = 25; }
      this.near = null; return true;
    },
    putDown(p) {
      const ax = p.pos.x + G.origin.x + Math.sin(p.yaw) * 0.9, az = p.pos.z + G.origin.z + Math.cos(p.yaw) * 0.9;
      this.spots.push(this.plant(ax, az, p.yaw, this.held.hits)); this.held = null; G.Audio.whoosh(0.5); G.fx.snowBurst(t1.set(ax - G.origin.x, p.pos.y, az - G.origin.z), 0.4);
    },
    update(dt, p) {
      if (!this.mat) return;
      const ox = G.origin.x, oz = G.origin.z, w = G.world;
      for (const s of this.spots) {
        if (s.taken > 0) { s.taken -= dt; s.mesh.visible = false; if (s.taken <= 0) G.fx.snowBurst(t1.set(s.x - ox, w.floorAt(s.x - ox, s.z - oz), s.z - oz), 0.5); continue; }
        s.mesh.visible = true; s.mesh.position.set(s.x - ox, w.groundAt(s.x - ox, s.z - oz) - 0.15, s.z - oz);
      }
      const D = G.Decor; if (D && D.canes) for (let i = 0; i < D.canes.length; i++) { const c = D.canes[i];
        if (c.taken > 0) { c.taken -= dt; if (c.taken <= 0) { D.caneIM.setMatrixAt(i, c.m); D.caneIM.instanceMatrix.needsUpdate = true; } } }
      // the nearest cane within reach gets a button prompt
      this.near = null;
      if (!this.held && !p.dead && p.mode === 'ground') {
        const ax = p.pos.x + ox, az = p.pos.z + oz; let bd = 2.0;
        for (const s of this.spots) { const d = Math.hypot(s.x - ax, s.z - az); if (s.taken <= 0 && d < bd) { bd = d; this.near = { spot: s, x: s.x, z: s.z, h: 1.3 }; } }
        if (D && D.canes) for (let i = 0; i < D.canes.length; i++) { const c = D.canes[i], d = Math.hypot(c.x - ax, c.z - az); if (c.taken <= 0 && d < Math.max(bd, 2.3)) { bd = d; this.near = { decor: i, x: c.x, z: c.z, h: 2.4 }; } }
      }
      this.prompt(p);
      // in Santa's fists: the grip runs through both hands, the shaft along the swing
      const h = this.hand; h.visible = !!this.held && !p.dead && p.rig.root.visible;
      p.armHold = h.visible && !(p.combat.action && p.combat.action.kind !== 'cane');
      if (h.visible) {
        const act = p.combat.action, dir = act && act.caneDir ? act.caneDir() : (act ? t3.set(0, 0.3, 1) : t3.set(...G.Poses.CANE.hold.dir)).normalize();
        const wd = t2.copy(dir).applyQuaternion(p.rig.root.quaternion).normalize();
        const R = this.palm(p, 'R', t1), Lp = this.palm(p, 'L', new V()), grip = R.add(Lp).multiplyScalar(0.5);
        h.quaternion.setFromUnitVectors(UP, wd); h.position.copy(grip).addScaledVector(wd, -0.22);
      }
      // peppermint shards from a snapped cane
      for (let i = this.shards.length - 1; i >= 0; i--) { const s = this.shards[i]; s.life -= dt;
        if (!s.rest) { s.v.y -= 20 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.w.x * dt; s.m.rotation.z += s.w.z * dt;
          const fl = w.groundAt(s.m.position.x, s.m.position.z) + 0.04; if (s.m.position.y < fl) { s.m.position.y = fl; if (Math.abs(s.v.y) < 2) { s.rest = true; s.m.rotation.x = 1.5708; } else { s.v.y *= -0.35; s.v.x *= 0.6; s.v.z *= 0.6; } } }
        if (s.life < 1) s.m.scale.setScalar(Math.max(0.01, s.life));
        if (s.life <= 0) { this.scene.remove(s.m); this.shards.splice(i, 1); } }
    },
    palm(p, side, out) { // the middle of the fist: a little past the wrist, along the forearm
      const g = p.gltf, hm = g && g.map.find((x) => x.j === (side === 'R' ? G.J.haR : G.J.haL)), em = g && g.map.find((x) => x.j === (side === 'R' ? G.J.elR : G.J.elL));
      if (!hm) return side === 'R' ? p.handPos(out) : p.handPosL(out);
      hm.bone.getWorldPosition(out); if (em) { const e = em.bone.getWorldPosition(new V()), f = new V().subVectors(out, e); const l = f.length(); if (l > 1e-4) out.addScaledVector(f, 0.3); }
      return out;
    },
    prompt(p) {
      const tag = this.tag, n = this.near; if (!tag) return;
      if (!n || G.paused || G.locked) { if (!tag.hidden) tag.hidden = true; return; }
      t1.set(n.x - G.origin.x, p.pos.y + n.h, n.z - G.origin.z).project(G.camera);
      if (t1.z > 1) { tag.hidden = true; return; }
      const dev = G.UI.device, key = G.TOUCH && dev !== 'pad' ? '' : dev === 'pad' ? '◀' : 'B';
      const txt = key ? `<b>${key}</b>Pick up cane` : 'Tap <b>Pick up</b>';
      if (tag._t !== txt) { tag._t = txt; tag.innerHTML = txt; }
      tag.hidden = false; tag.style.transform = `translate(${((t1.x + 1) / 2) * innerWidth}px,${((1 - t1.y) / 2) * innerHeight}px) translate(-50%,-100%)`;
    },
    take(p, hits) {
      this.held = { hits: hits != null ? hits : this.durability() }; G.Audio.whoosh(0.6); G.Audio.chime && G.Audio.chime();
      G.fx.snowBurst(p.pos, 0.6); if (!this.told) G.UI.toast('Candy cane! Swing it like a bat — it shatters after a few hits', 'big'); this.told = true;
    },
    // one swing that connected
    used(at, dir) {
      if (!this.held) return; this.held.hits--;
      G.fx.sparks(at, dir, 8, [1, 0.35, 0.35], 7); G.Audio.impact(0.5);
      if (this.held.hits <= 0) { this.held = null; this.shatter(at, dir); }
    },
    shatter(at, dir) {
      const from = this.hand.position.clone().add(new V(0, 0.4, 0));
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(this.shardGeo, this.mat); m.position.copy(i < 7 ? at : from).add(new V(G.rand(-0.3, 0.3), G.rand(-0.2, 0.4), G.rand(-0.3, 0.3)));
        m.scale.setScalar(G.rand(0.6, 1.4)); m.castShadow = true; this.scene.add(m);
        this.shards.push({ m, v: new V(dir.x * G.rand(2, 7) + G.rand(-4, 4), G.rand(3, 9), dir.z * G.rand(2, 7) + G.rand(-4, 4)), w: new V(G.rand(-14, 14), 0, G.rand(-14, 14)), life: G.rand(4, 6), rest: false });
      }
      G.fx.sparks(at, dir, 34, [1, 1, 1], 11); G.fx.sparks(at, dir.clone().negate(), 26, [0.95, 0.1, 0.15], 9); G.fx.flash(at, 2.4, [1, 0.6, 0.6], 0.16);
      G.Audio.impact(1); G.Audio.punch(2.4); G.camRig.shake(0.25); G.hitstop(0.06); G.UI.toast('Cane shattered!');
    },
    drop() { this.held = null; },
  };

  // ------------------------------------------------------------------------------------------------- air finisher
  const PAD = [{ n: 'A', i: 0, c: '#3fbf6a' }, { n: 'B', i: 1, c: '#e5484d' }, { n: 'X', i: 2, c: '#3b82f6' }, { n: 'Y', i: 3, c: '#f5c518' }];
  const KEYS = ['J', 'K', 'L', 'U', 'I', 'O', 'N'];
  const SWIPES = ['↑', '↓', '←', '→'];
  const NAMES = ['North Pole Driver!', 'Fruitcake Finisher!', 'Sleigh Bell Slam!', 'Krampus Crusher!'];
  let keyQ = [], swipeQ = [], sw = null, padPrev = [];
  addEventListener('keydown', (e) => {
    if (!G.AirQTE || !G.AirQTE.active || G.AirQTE.res) return;
    const k = e.key && e.key.length === 1 ? e.key.toUpperCase() : null;
    if (k && /[A-Z]/.test(k)) { keyQ.push(k); e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  G.AirQTE = {
    active: false, nextT: 0, seen: 0,
    can(e) { const p = G.player; return !this.active && !G.QTE.active && G.realNow > this.nextT && e && e.alive && e.airborne && !e.type.boss && !e.type.dark && !e.flying && !p.dead && !G.Tut.active; },
    start(e) {
      const m = G.QTE.mode(), pool = m === 'pad' ? PAD.map((b) => b.n) : m === 'kbm' ? KEYS : SWIPES;
      const want = pool[Math.floor(Math.random() * pool.length)], win = this.seen < 2 ? 1.5 : 1.05;
      Object.assign(this, { active: true, e, m, want, win, t: 0, res: null, hold: e.pos.clone(), phold: G.player.pos.clone() }); this.seen++;
      keyQ = []; swipeQ = []; padPrev = G.QTE.padState();
      G.slowmo(0.08, win + 0.3); G.camRig.zoomFx = 1; G.Audio.warn(); G.Audio.whoosh(1.2);
      const box = el('aqte'); box.hidden = false; box.className = 'm-' + m;
      const glyph = m === 'pad' ? `<b class="qg pad" style="--c:${PAD.find((x) => x.n === want).c}">${want}</b>` : `<b class="qg ${m}">${want}</b>`;
      el('aqteKey').innerHTML = glyph; el('aqteHint').textContent = m === 'touch' ? 'Swipe!' : 'Slam!';
      const ring = el('aqteRing'); ring.style.transition = 'none'; ring.style.strokeDashoffset = 0; void ring.getBoundingClientRect();
      ring.style.transition = `stroke-dashoffset ${win}s linear`; ring.style.strokeDashoffset = 283;
      if (G.TOUCH) {
        box.onpointerdown = (ev) => { sw = { x: ev.clientX, y: ev.clientY, id: ev.pointerId }; ev.preventDefault(); };
        box.onpointermove = (ev) => { if (!sw || ev.pointerId !== sw.id) return; const dx = ev.clientX - sw.x, dy = ev.clientY - sw.y;
          if (Math.hypot(dx, dy) > 40) { swipeQ.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '→' : '←') : (dy > 0 ? '↓' : '↑')); sw = null; } };
      }
    },
    poll() {
      if (this.m === 'kbm') return keyQ.shift() || null;
      if (this.m === 'touch') return swipeQ.shift() || null;
      const now = G.QTE.padState(); let got = null;
      for (const b of PAD) if (now[b.i] && !padPrev[b.i]) { got = b.n; break; }
      padPrev = now; return got;
    },
    update(rdt) {
      if (!this.active) return;
      const e = this.e, p = G.player, box = el('aqte');
      // keep the elf pinned at the top of its arc and the prompt on it
      if (!this.res) { e.pos.copy(this.hold); e.vel.set(0, 0, 0); p.pos.copy(this.phold); p.vel.set(0, 0, 0); }
      t1.copy(e.center).project(G.camera);
      box.style.setProperty('--x', ((t1.x * 0.5 + 0.5) * innerWidth).toFixed(0) + 'px'); box.style.setProperty('--y', ((-t1.y * 0.5 + 0.5) * innerHeight - 70).toFixed(0) + 'px');
      if (this.res) { this.t += rdt; if (this.t > 0.35) this.close(); return; }
      if (!e.alive || p.dead) return this.close();
      this.t += rdt;
      const got = this.poll();
      if (got && got === this.want) this.win_();
      else if (got || this.t > this.win) this.lose();
    },
    win_() {
      const e = this.e, p = G.player, c = p.combat; this.res = 'win'; this.t = 0;
      el('aqte').classList.add('win'); el('aqteHint').textContent = 'SLAM!';
      G.slowT = 0; G.slowScale = 1; G.camRig.zoomFx = 0.6; G.Audio.counter(); G.Audio.punch(3); G.hitstop(0.08); G.camRig.shake(0.3);
      // the elf is driven straight down; Santa rides it into the snow
      this.lastBurst = G.realNow; e.vel.set(0, -46, 0); e.spiked = true; e._slamKill = true; e.juggle = false; this.nextT = G.realNow + 1.5;
      c.action = null; c.buffer = null; p.mode = 'air'; p.vel.set(0, -10, 0);
      c.action = c.followDive(e);
    },
    lose() {
      this.res = 'lose'; this.t = 0; el('aqte').classList.add('lose'); el('aqteHint').textContent = 'Missed!';
      G.slowT = 0; G.slowScale = 1; G.camRig.zoomFx = 0; this.nextT = G.realNow + 3; G.Audio.block();
    },
    close() { this.active = false; const box = el('aqte'); box.hidden = true; box.className = ''; box.onpointerdown = box.onpointermove = null; },
    // the payoff, called by the elf when it hits the ground
    burst(e) {
      const dir = t1.set(Math.sin(G.player.yaw), 0, Math.cos(G.player.yaw));
      this.lastBurst = G.realNow; G.XRay.tryFor('spine', e); e.gib(dir.clone()); G.Comic.maybe(e.center, 5, 0.55);
      if (G.SET.gore !== false) { const at = t2.set(e.pos.x, e.pos.y + 0.4, e.pos.z); G.Gore.burst(at, dir, 1.7); G.BloodFX.burst(at, UP, 2.2); }
      G.Snow.crater(e.pos, 1.6, 0.9); G.fx.groundShock(e.pos, 9, 0.7); G.Decor.blast(e.pos, 6);
      G.slowmo(0.2, 0.7); G.camRig.zoomFx = 1; G.camRig.shake(0.9); G.Audio.takedown(); G.Audio.rareHoho && G.Audio.rareHoho();
      G.UI.toast(NAMES[(Math.random() * NAMES.length) | 0], 'fatal');
      G.director.radialKnock && G.director.radialKnock(e.pos, 6, 2, 1, true);
      G.player.combat.addCombo(5, 'hit');
    },
  };
})();
