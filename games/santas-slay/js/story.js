// Story: the evil Easter Bunny's takeover of the North Pole.
//  - G.Cutscene.intro(): an in-engine opening film (letterboxed, captioned, skippable) before the first fight.
//  - G.Cutscene.beat(): short story beats inside the fight (Bunzilla's arrival, Dark Santa, late waves).
// Also the gingerbread men (a new small enemy) and the cookie crumbs they burst into.
(function () {
  const V = THREE.Vector3, UP = new V(0, 1, 0), t1 = new V(), t2 = new V();
  const $ = (id) => document.getElementById(id);
  const ease = (x) => x * x * (3 - 2 * x);

  // ------------------------------------------------------------------ gingerbread men
  G.STYLE.ginger = { suit: 0xa4642c, suit2: 0x94571f, armor: 0xa4642c, accent: 0xffffff, eye: 0xffffff, head: 'mask', bulk: 1.05 };
  // Flat iced cookies (like a real gingerbread man): a thick biscuit head, body, arms and legs cut from the same dough,
  // each piece riding one joint of the procedural rig so they still walk, swing and get knocked about.
  let GEO = null;
  function rrect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
  function slab(shape) { const g = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.028, bevelSegments: 3, curveSegments: 14 }); g.translate(0, 0, -0.035); g.computeVertexNormals(); return g; }
  function zig(w, amp, n) { const pts = []; for (let i = 0; i <= n * 2; i++) pts.push(new THREE.Vector3(-w / 2 + (w * i) / (n * 2), i % 2 ? amp : -amp, 0)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 8, 0.014, 5, false); }
  function geos() {
    if (GEO) return GEO;
    const disc = new THREE.Shape(); disc.absarc(0, 0, 0.2, 0, Math.PI * 2, false);
    GEO = {
      head: slab(disc), body: slab(rrect(0.44, 0.58, 0.16)), arm: slab(rrect(0.17, 0.44, 0.085)), leg: slab(rrect(0.22, 0.9, 0.11)),
      zigArm: zig(0.15, 0.022, 3), zigLeg: zig(0.2, 0.025, 4), dot: new THREE.SphereGeometry(1, 12, 8),
      smile: new THREE.TorusGeometry(0.06, 0.011, 6, 16, Math.PI), cheek: new THREE.CylinderGeometry(1, 1, 0.01, 16),
    };
    return GEO;
  }
  G.Ginger = {
    decorate(e) {
      const R = e.rig, J = G.J, g = geos();
      for (const m of R.meshes) m.visible = false; R.setVisible = () => {}; // the placeholder body never shows
      const face = new THREE.MeshStandardMaterial({ color: 0x9a5524, roughness: 0.62, metalness: 0 }), edge = new THREE.MeshStandardMaterial({ color: 0x6b3412, roughness: 0.75 });
      const icing = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, emissive: 0x3a3632 }), ink = new THREE.MeshStandardMaterial({ color: 0x241208, roughness: 0.4 });
      const red = new THREE.MeshStandardMaterial({ color: 0xe0211f, roughness: 0.18, metalness: 0.1, emissive: 0x400000 }), blush = new THREE.MeshBasicMaterial({ color: 0xf05a3c });
      R.mats = [face, edge];
      const put = (geo, mat, joint, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz); m.castShadow = true; R.joints[joint].add(m); return m; };
      const FZ = 0.066; // front face of the dough
      // head, with a face
      put(g.head, [face, edge], J.head, 0, 0.08, 0);
      for (const sd of [-1, 1]) {
        put(g.dot, ink, J.head, 0.07 * sd, 0.11, FZ, 0.026, 0.03, 0.012);
        put(g.dot, icing, J.head, 0.077 * sd, 0.12, FZ + 0.012, 0.008, 0.008, 0.004);
        put(g.cheek, blush, J.head, 0.12 * sd, 0.04, FZ + 0.002, 0.03, 1, 0.03, Math.PI / 2);
      }
      put(g.smile, ink, J.head, 0, 0.05, FZ + 0.004, 1, 1, 0.6, 0, Math.PI);
      // body: three red gumdrop buttons and a few sugar sprinkles
      put(g.body, [face, edge], J.chest, 0, -0.03, 0);
      [0.13, 0.0, -0.13].forEach((y) => { put(g.dot, red, J.chest, 0, y, FZ + 0.012, 0.038, 0.038, 0.022); put(g.dot, icing, J.chest, -0.012, y + 0.014, FZ + 0.03, 0.008, 0.008, 0.004); });
      [[-0.15, 0.2], [0.16, 0.1], [-0.12, -0.2], [0.13, -0.22], [0.07, 0.24]].forEach(([x, y]) => put(g.dot, icing, J.chest, x, y, FZ + 0.004, 0.009, 0.009, 0.004));
      // arms and legs, each with a wavy icing cuff
      for (const [sh, s] of [[J.shL, 1], [J.shR, -1]]) { put(g.arm, [face, edge], sh, 0.01 * s, -0.15, 0); put(g.zigArm, icing, sh, 0.01 * s, -0.3, FZ + 0.006); }
      for (const th of [J.thL, J.thR]) { put(g.leg, [face, edge], th, 0, -0.39, 0); put(g.zigLeg, icing, th, 0, -0.68, FZ + 0.006); }
    },
  };
  // cookie crumbs instead of blood
  G.Crumbs = {
    list: [],
    burst(at, dir, big = 1) {
      G.fx.sparks(at, dir || UP, Math.round(26 * big), [0.62, 0.36, 0.14], 8); G.fx.burstDust(at, Math.round(10 * big), 3, 0.5, [0.55, 0.34, 0.16], 0.8, 0.7);
      for (let i = 0; i < 9 * big; i++) {
        const m = new THREE.Mesh(this.geo || (this.geo = new THREE.DodecahedronGeometry(0.06, 0)), this.mat || (this.mat = new THREE.MeshStandardMaterial({ color: 0x8e4d20, roughness: 0.7 })));
        m.position.copy(at); m.scale.setScalar(G.rand(0.6, 1.8)); m.castShadow = true; G.scene.add(m);
        this.list.push({ m, v: new V(G.rand(-4, 4) + (dir ? dir.x * 3 : 0), G.rand(3, 8), G.rand(-4, 4) + (dir ? dir.z * 3 : 0)), w: new V(G.rand(-12, 12), G.rand(-12, 12), 0), life: G.rand(3, 5), rest: false });
      }
      G.Audio.impact(0.6); G.Audio.bodyFall && G.Audio.bodyFall(false);
    },
    update(dt) {
      for (let i = this.list.length - 1; i >= 0; i--) { const c = this.list[i]; c.life -= dt;
        if (!c.rest) { c.v.y -= 20 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt;
          const fl = G.world.groundAt(c.m.position.x, c.m.position.z) + 0.04; if (c.m.position.y < fl) { c.m.position.y = fl; if (Math.abs(c.v.y) < 2) c.rest = true; else { c.v.y *= -0.3; c.v.x *= 0.5; c.v.z *= 0.5; } } }
        if (c.life < 1) c.m.scale.multiplyScalar(0.92);
        if (c.life <= 0) { G.scene.remove(c.m); this.list.splice(i, 1); } }
    },
    shift(dx, dz) { for (const c of this.list) { c.m.position.x -= dx; c.m.position.z -= dz; } },
  };

  // ------------------------------------------------------------------ cutscene player
  const S = G.Poses;
  function overlay() {
    let el = $('cine'); if (el) return el;
    el = document.createElement('div'); el.id = 'cine';
    el.innerHTML = '<div class="cb top"></div><div class="cb bot"></div><p id="cineCap"></p><h1 id="cineTitle">Santa\'s Slay</h1><button id="cineSkip">Skip ›</button>';
    document.body.appendChild(el);
    $('cineSkip').addEventListener('click', (e) => { e.stopPropagation(); G.Cutscene.skip(); });
    return el;
  }
  function caption(txt) {
    const c = $('cineCap'); if (c._t === txt) return; c._t = txt; c.classList.remove('on');
    clearTimeout(c._h); c._h = setTimeout(() => { c.textContent = txt || ''; if (txt) c.classList.add('on'); }, txt ? 260 : 0);
  }

  // the opening film: shot list. Positions are around the plaza; cam/look are world offsets from each shot's subject.
  const INTRO = [
    { d: 6.0, subj: 'village', from: [-16, 14, -22], to: [-9, 8, -15], look: [0, 1.4, 5], cap: 'Long before the Santa you know, the North Pole had another.', act: { elves: 'TAUNT' } },
    { d: 6.0, subj: 'ice', from: [4.5, 2.2, -4.5], to: [-4.5, 2.6, -4.5], look: [0, 1.3, 0], cap: 'The first Santa — old as the northern winters. No list. No second chances.', freeze: true },
    { d: 6.0, subj: 'village', from: [9, 3, -7], to: [5, 2.4, -3], look: [0, 1.2, 6], cap: 'When the world grew soft, he was sealed in the ice, and a kinder Santa took his place.', freeze: true, act: { elves: 'GUARD' } },
    { d: 5.5, subj: 'bunny', from: [7, 1.2, -9], to: [4.5, 1.8, -6.5], look: [0, 1.6, 0], cap: 'This Christmas Eve, the Easter Bunny came for the North Pole.', act: { bunny: 'GUARD' }, show: ['bunny'], freeze: true },
    { d: 6.0, subj: 'bunny', from: [-2.2, 2.2, -4.2], to: [-1.6, 2.0, -2.8], look: [0, 1.9, 0], cap: 'He bewitched the elves… and the new Santa never came home.', act: { bunny: 'TAUNT', elves: 'PREP' }, magic: true, freeze: true },
    { d: 5.5, subj: 'village', from: [0, 22, 30], to: [0, 16, 24], look: [0, 0, 4], cap: 'He thought Christmas was his. He didn\'t know about the vault.', dark: true, freeze: true, corrupt: true, act: { rabbits: 'TAUNT' } },
    { d: 5.0, subj: 'ice', from: [0, 1.7, 3.6], to: [0, 1.6, 2.4], look: [0, 1.4, 0], cap: 'Until tonight.', crack: true, freeze: true },
    { d: 5.5, subj: 'santa', from: [0.4, 1.4, 3.2], to: [0.3, 1.5, 2.2], look: [0, 1.55, 0], cap: 'The old Santa is awake. He\'s cranky, he\'s hungry… and he has NO rules for the naughty.', burst: true, act: { santa: 'taunt' }, title: true },
  ];

  G.Cutscene = {
    on: false, beatOn: false, ov: () => overlay(),
    wantIntro() { return !G.SET.storySeen || G.forceStory; },
    props() {
      if (this.ice) return;
      const ice = this.ice = new THREE.Group();
      const im = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.55, emissive: 0x16344a, depthWrite: false });
      const blk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 1.4), im); blk.position.y = 1.15; blk.renderOrder = 2; ice.add(blk);
      const frost = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.56, 1.46), new THREE.MeshBasicMaterial({ color: 0xe8f7ff, transparent: true, opacity: 0.18, wireframe: true })); frost.position.y = 1.15; ice.add(frost);
      ice.visible = false; G.scene.add(ice);
      this.eggs = [0xff5ad7, 0x7a5cff, 0x2fe0c8].map((c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4, roughness: 0.3 })); m.scale.y = 1.3; m.visible = false; G.scene.add(m); return m; });
      this.magicLight = new THREE.PointLight(0xb040ff, 0, 18, 2); G.scene.add(this.magicLight);
    },
    // ---------------------------------------------------------------- opening film
    intro(done) {
      this.props(); this.done = done; this.on = true; this.t = 0; this.shot = -1; G.mode = 'cutscene'; G.forceStory = false;
      G.SET.storySeen = true; G.saveSettings && G.saveSettings();
      const w = G.world, fl = (x, z) => w.floorAt(x, z), p = G.player;
      p.pos.set(0, fl(0, 0), 0); p.vel.set(0, 0, 0); p.yaw = 0; p.mode = 'ground'; p.combat.action = null; p.combat.inCombat = true; p.rig.root.visible = true;
      const put = (type, x, z, yaw, pose) => { const e = G.director.get(type); e.spawn(new V(x, fl(x, z), z)); e.setState('title'); e.titlePose = S[pose] || S.GUARD; e.titleYaw = yaw; e.yaw = yaw; e.qVis.setFromAxisAngle(UP, yaw); return e; };
      const c = this.cast = { elves: [], rabbits: [] };
      [[-2.6, 5.4], [2.8, 5.8], [-4.8, 8.2], [4.6, 8.6], [0.2, 7.4]].forEach(([x, z], i) => c.elves.push(put(i === 4 ? 'ginger' : 'basic', x, z, Math.atan2(-x, -z) + Math.PI * (i % 2 ? 0 : 0.05), 'TAUNT')));
      c.rabbits.push(put('heavy', -7, 12, Math.PI + 0.4, 'GUARD'), put('heavy', 7.5, 12.5, Math.PI - 0.4, 'GUARD'));
      const bx = 0, bz = 24; c.bunny = put('shadow', bx, bz, Math.PI, 'GUARD'); c.bunny.flying = false; c.bunny.rig.root.visible = false; c.bunny.hidden = true;
      this.ice.position.set(0, fl(0, 0), 0); this.ice.visible = false; this.ice.scale.setScalar(1);
      this.eggs.forEach((e, i) => { e.position.set(bx + (i - 1) * 1.1, fl(bx, bz) + 2.4, bz - 1.2); e.visible = false; });
      this.cracked = false; this.darkK = 0;
      overlay().className = 'on'; $('cineTitle').classList.remove('on'); caption('');
      G.Audio.startMusic && G.Audio.startMusic();
      document.body.classList.add('cinema');
    },
    subj(name, out) {
      const c = this.cast;
      if (name === 'bunny') return out.copy(c.bunny.pos);
      if (name === 'village') return out.set(0, G.world.floorAt(0, 4), 0);
      return out.copy(G.player.pos);
    },
    skip() { if (this.on) this.t = INTRO.reduce((a, s) => a + s.d, 0) + 1; else if (this.beatOn) this.beatT = this.beat_.dur; },
    update(rdt, I) {
      if (!this.on) return;
      if (I && (I.pressed.menu || I.pressed.jump || I.pressed.attack) && this.t > 0.6) this.skip();
      this.t += rdt;
      let acc = 0, i = 0; while (i < INTRO.length && this.t >= acc + INTRO[i].d) { acc += INTRO[i].d; i++; }
      if (i >= INTRO.length) return this.finish();
      const s = INTRO[i], k = ease(G.clamp((this.t - acc) / s.d, 0, 1)), c = this.cast;
      if (i !== this.shot) { this.shot = i; this.enter(s); }
      // camera
      const at = this.subj(s.subj, t1), cam = G.camera;
      cam.position.set(at.x + G.lerp(s.from[0], s.to[0], k), at.y + G.lerp(s.from[1], s.to[1], k), at.z + G.lerp(s.from[2], s.to[2], k));
      const fl = G.world.terrainAt(cam.position.x, cam.position.z) + 0.4; if (cam.position.y < fl) cam.position.y = fl;
      cam.up.set(0, 1, 0); cam.lookAt(at.x + s.look[0], at.y + s.look[1], at.z + s.look[2]);
      if (Math.abs(cam.fov - 42) > 0.01) { cam.fov = 42; cam.updateProjectionMatrix(); G.updatePointScale(); }
      // actors (slow motion)
      const sdt = rdt * 0.45;
      if (!s.freeze || this.cracked) G.player.updateVisual(sdt);
      for (const e of [...c.elves, ...c.rabbits, c.bunny]) if (e.active) { e.update(sdt, G.player, G.world); if (e.hidden) e.rig.root.visible = false; }
      // shot effects
      const B = c.bunny.center;
      if (s.magic) { // eggs float up and pulse with wicked magic
        this.eggs.forEach((e, n) => { e.visible = true; e.position.y = c.bunny.pos.y + 2.2 + Math.sin(G.realNow * 2 + n) * 0.25 + k * 0.6; e.rotation.y += rdt; });
        this.magicLight.position.copy(B).add(t2.set(0, 2, -1)); this.magicLight.intensity = 3 + Math.sin(G.realNow * 9) * 1.5;
        if (Math.random() < rdt * 40) G.fx.glow.emit(B.x + G.rand(-1.5, 1.5), B.y + G.rand(0.5, 3), B.z + G.rand(-1.5, 1.5), G.rand(-0.5, 0.5), G.rand(0.5, 2), G.rand(-0.5, 0.5), 0.8, 0.25, 0.05, 0.75, 0.25, 1, 0.9, 0, 0);
      } else { this.eggs.forEach((e) => (e.visible = false)); this.magicLight.intensity = 0; }
      if (s.corrupt) { // purple bolts strike the elves; their eyes turn red
        for (const e of c.elves) if (Math.random() < rdt * 3) { G.fx.flash(e.center, 1.6, [0.7, 0.2, 1], 0.12); G.fx.sparks(e.center, UP, 10, [0.8, 0.3, 1], 6); }
        this.magicLight.position.set(0, G.world.floorAt(0, 6) + 3, 6); this.magicLight.intensity = 4 + Math.sin(G.realNow * 13) * 2;
      }
      this.darkK = G.damp(this.darkK, s.dark ? 1 : 0, 2, rdt); $('cine').style.setProperty('--dark', this.darkK.toFixed(3));
      if (s.crack) { // the block shudders and cracks, faster and faster
        const n = k * k * 30; if (Math.random() < rdt * n) { const p = t2.copy(G.player.pos).add(new V(G.rand(-0.7, 0.7), G.rand(0.3, 2.3), G.rand(-0.6, 0.7))); G.fx.sparks(p, new V(G.rand(-1, 1), G.rand(-0.2, 1), 1).normalize(), 6, [0.85, 0.95, 1], 6); G.Audio.impact(0.15 + k * 0.3); }
        this.ice.position.x = Math.sin(G.realNow * 60) * 0.02 * k;
      }
      // trailer-style fades around each cut
      const since = this.t - acc, left = s.d - since, black = Math.max(1 - G.clamp(since / 0.7, 0, 1), 1 - G.clamp(left / 0.55, 0, 1));
      const fd = $('fade'); if (fd) fd.style.opacity = (ease(black) * 0.97).toFixed(3);
      const fx = $('flash'); fx.style.opacity = Math.max(0, (parseFloat(fx.style.opacity) || 0) - rdt * 1.4);
      G.fx.update(sdt, cam, G.player);
    },
    enter(s) {
      const c = this.cast;
      if (s.show) for (const k of s.show) { c[k].hidden = false; c[k].rig.root.visible = true; }
      if (s.act) for (const k in s.act) {
        const v = s.act[k];
        if (k === 'santa') { const g = G.player.gltf; if (g && g.libMode && g.lib[v]) g.startShot(v, g.lib[v].impact, null, null); }
        else if (k === 'elves' || k === 'rabbits') for (const e of c[k]) e.titlePose = S[v] || S.GUARD;
        else if (c[k]) c[k].titlePose = S[v] || S.GUARD;
      }
      if (s.freeze && !this.cracked) this.ice.visible = true;
      if (s.corrupt) for (const e of c.elves) { e.titleYaw = Math.atan2(e.pos.x, e.pos.z) + Math.PI * 0; }
      caption(s.cap);
      if (s.burst) this.burst();
      G.Audio.whoosh(0.4);
    },
    burst() { // the ice explodes and Santa steps out
      this.cracked = true; this.ice.visible = false; const p = G.player;
      const at = t2.copy(p.pos).setY(p.pos.y + 1.2);
      for (let i = 0; i < 4; i++) G.fx.sparks(at, new V(Math.cos(i * 1.57), 0.4, Math.sin(i * 1.57)), 26, [0.85, 0.95, 1], 12);
      G.fx.snowBurst(p.pos, 2.2); G.fx.groundShock(p.pos, 12, 0.8); $('flash').style.opacity = 0.9;
      G.Audio.boom(); G.camRig.shake(0.8);
      for (const e of this.cast.elves) e.titlePose = S.PREP;
      setTimeout(() => $('cineTitle').classList.add('on'), 1400);
    },
    finish() {
      this.on = false; const c = this.cast;
      for (const e of [...c.elves, ...c.rabbits, c.bunny]) { e.active = false; e.alive = false; e.hidden = false; e.rig.root.visible = false; e.ind.visible = e.stunS.visible = false; if (e.glowLight) e.glowLight.intensity = 0; }
      this.ice.visible = false; this.eggs.forEach((e) => (e.visible = false)); this.magicLight.intensity = 0;
      overlay().className = ''; caption(''); $('cineTitle').classList.remove('on'); $('cine').style.setProperty('--dark', 0);
      document.body.classList.remove('cinema'); const fd = $('fade'); if (fd) fd.style.opacity = 0;
      G.Audio.stopMusic && G.Audio.stopMusic();
      const p = G.player; p.pos.set(0, G.world.floorAt(0, 10), 10); p.yaw = Math.PI; p.combat.inCombat = false; p.rig.root.visible = true;
      G.camRig.yaw = Math.PI; G.camRig.pitch = 0.16; G.camRig.inited = false; G.camRig.vectors(); G.camera.fov = G.CFG.cam.fov; G.camera.updateProjectionMatrix();
      G.mode = 'game'; const d = this.done; this.done = null; if (d) d();
    },
    // ---------------------------------------------------------------- in-fight story beats
    BEATS: {
      bunzilla: { lines: ['The Easter Bunny is done playing nice…', 'Say hello to his pet, Mister Fluffington! A.K.A. BUNZILLA!'], dur: 5.5 },
      dark: { lines: ['The Bunny\'s darkest trick yet…', 'Evil You. Grown from your beard clippings. Ew.'], dur: 5.5 },
      w20: { lines: ['The Bunny is getting desperate.', 'He\'s sending his cousins. And his cousins\' cousins.'], dur: 4.5 },
      w30: { lines: ['Deep in his warren, the Bunny watches…', '…eating chocolate. Angrily.'], dur: 4.5 },
      w50: { lines: ['This is the Bunny\'s LAST army.', 'Probably. He said that last time too.'], dur: 4.5 },
    },
    beat(id, focus) {
      const B = this.BEATS[id]; if (!B || this.beatOn || this.on || (G.Story && G.Story.on)) return;
      const seen = G.SET.beats || (G.SET.beats = {}); if (seen[id]) return; seen[id] = 1; G.saveSettings && G.saveSettings();
      this.beat_ = Object.assign({ id, focus }, B); this.beatOn = true; this.beatT = 0; this.prevPassive = G.DEBUG.passive; G.DEBUG.passive = true;
      G.player.inv = Math.max(G.player.inv, B.dur + 1.5);
      overlay().className = 'on beat'; caption(B.lines[0]);
    },
    beatCam(rdt) { // runs after the normal camera: takes it over for the beat
      if (!this.beatOn) return;
      const B = this.beat_; this.beatT += rdt;
      if (this.beatT > B.dur * 0.5 && B.lines[1]) caption(B.lines[1]);
      const f = B.focus && B.focus.active ? B.focus : G.player, c = f.center || f.pos, cam = G.camera, k = G.clamp(this.beatT / B.dur, 0, 1);
      const r = 5 + (f.size || 1) * 3, a = (f.yaw || 0) + 0.6 - k * 0.9, h = 1.2 + (f.size || 1) * 0.9;
      const want = t1.set(c.x + Math.sin(a) * r, c.y + h, c.z + Math.cos(a) * r);
      const fl = G.world.terrainAt(want.x, want.z) + 0.5; if (want.y < fl) want.y = fl;
      const blend = Math.min(1, this.beatT * 2.5, (B.dur - this.beatT) * 2.5);
      cam.position.lerp(want, blend); cam.lookAt(c.x, c.y + (f.size || 1) * 0.5, c.z);
      if (this.beatT >= B.dur) this.endBeat();
    },
    endBeat() { this.beatOn = false; G.DEBUG.passive = this.prevPassive; overlay().className = ''; caption(''); },
  };
})();
