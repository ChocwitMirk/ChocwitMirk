// Christmas City: the final chapter. A snowy town of houses, shops and apartment blocks strung with lights, full of
// townsfolk going about Christmas Eve while the Bunny's leftover army (elves, gingerbread men, Bunny Thugs…) runs riot.
// Santa picks up gifts at his sleigh in the square and drops them down the chimneys of marked houses, while the thugs
// pick on the people. Ram a building at speed (or dive-slam next to it) and it comes down.
(function () {
  const V = THREE.Vector3, UP = new V(0, 1, 0), t1 = new V(), t2 = new V();
  const $ = (id) => document.getElementById(id);
  const local = (ax, az, out) => out.set(ax - G.origin.x, 0, az - G.origin.z);
  const C = [1600, 1200]; // the town centre (map coords; inside the area where building collision works)

  function windowsTex(lit) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 128);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const on = Math.random() < lit; g.fillStyle = on ? (Math.random() < 0.3 ? '#ffd27a' : '#ffbf55') : '#2a3446'; g.fillRect(4 + x * 15, 6 + y * 15, 9, 10); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const WALL = [0xb24a3a, 0xe9dcc0, 0x7d8fa6, 0x4f7a5a, 0xc98b4a, 0x9a5a7a, 0xd9d0c4];
  const LIGHTS = [0xff3030, 0x30ff60, 0xffd040, 0x40a0ff, 0xff60e0];

  G.Town = {
    built: false, on: false, list: [], people: [], debris: [],
    build() {
      if (this.built) return; this.built = true;
      const W = G.world, sc = G.scene, root = (this.root = new THREE.Group()); sc.add(root);
      this.tex = [windowsTex(0.55), windowsTex(0.35), windowsTex(0.75)];
      const roofMat = new THREE.MeshStandardMaterial({ color: 0xf3f7ff, roughness: 0.9 }), flatMat = new THREE.MeshStandardMaterial({ color: 0x3a3f48, roughness: 0.9 }), chimMat = new THREE.MeshStandardMaterial({ color: 0x7a2a22, roughness: 0.85 });
      const bulbs = []; const H = (x, z) => W.terrainAt(x - G.origin.x, z - G.origin.z);
      // 9×9 grid of blocks, 46 m apart, streets in between; the middle block is the square
      for (let bx = -3; bx <= 3; bx++) for (let bz = -3; bz <= 3; bz++) {
        const ring = Math.max(Math.abs(bx), Math.abs(bz)); if (ring === 0) continue;
        const cx = C[0] + bx * 46, cz = C[1] + bz * 46, lots = ring <= 1 ? 1 : ring <= 2 ? 2 : 4;
        for (let l = 0; l < lots; l++) {
          const ox = lots === 1 ? 0 : lots === 2 ? (l ? 9 : -9) : (l % 2 ? 9 : -9), oz = lots === 4 ? (l < 2 ? -9 : 9) : 0;
          const kind = ring <= 1 ? 'tower' : ring <= 2 ? 'shop' : 'house';
          const w = kind === 'tower' ? G.rand(20, 26) : kind === 'shop' ? G.rand(13, 16) : G.rand(10, 13), d = kind === 'tower' ? G.rand(20, 26) : lots === 2 ? G.rand(22, 28) : G.rand(10, 13);
          const h = kind === 'tower' ? G.rand(28, 52) : kind === 'shop' ? G.rand(9, 14) : G.rand(6, 8);
          const x = cx + ox, z = cz + oz;
          let base = -1e9, lo = 1e9; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const y = H(x + (sx * w) / 2, z + (sz * d) / 2); base = Math.max(base, y); lo = Math.min(lo, y); }
          const g = new THREE.Group(); root.add(g);
          const wallMat = this.wallMat(); // shared: windows are laid out by the UVs below
          const foot = base - lo + 1.5, bg = new THREE.BoxGeometry(w, h + foot, d), uv = bg.attributes.uv; // box faces: ±x, ±y, ±z
          if (uv) for (let f = 0; f < 6; f++) { const fw = f < 2 ? d : w, fh = f === 2 || f === 3 ? d : h + foot; for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(fw / 6)), uv.getY(i) * Math.max(1, Math.round(fh / 9))); } }
          const body = new THREE.Mesh(bg, wallMat); body.position.y = (h - foot) / 2; body.castShadow = body.receiveShadow = true; g.add(body);
          let top = base + h;
          if (kind === 'house') {
            const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 4.5, 4), roofMat); roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); roof.position.y = h + 2.25; roof.castShadow = true; g.add(roof);
            const ch = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.2, 1.2), chimMat); ch.position.set(w * 0.22, h + 3, d * 0.15); g.add(ch); g.userData.chim = ch; top += 4.5;
          } else { const r = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.6, d + 0.6), kind === 'tower' ? flatMat : roofMat); r.position.y = h + 0.3; g.add(r); }
          // fairy lights along the roofline
          const n = Math.round((w + d) * 0.9); for (let k = 0; k < n; k++) { const u = k / n * 2 * (w + d); let px, pz; if (u < w) { px = -w / 2 + u; pz = d / 2 + 0.1; } else if (u < w + d) { px = w / 2 + 0.1; pz = d / 2 - (u - w); } else if (u < 2 * w + d) { px = w / 2 - (u - w - d); pz = -d / 2 - 0.1; } else { px = -w / 2 - 0.1; pz = -d / 2 + (u - 2 * w - d); } bulbs.push([x + px, base + h - 0.4 - Math.abs(Math.sin(k * 0.9)) * 0.35, z + pz, LIGHTS[k % LIGHTS.length]]); }
          const b = { x, z, w, d, h, base, kind, g, wallMat, alive: true, box: { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, base: lo - 2, top: base + h } };
          this.list.push(b); W.staticBoxes.push(b.box);
        }
      }
      W.rebuildGrid();
      // the bulbs, all in one batch
      const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshBasicMaterial(), bulbs.length); bm.frustumCulled = false;
      bm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(bulbs.length * 3), 3); const m4 = new THREE.Matrix4(), col = new THREE.Color();
      bulbs.forEach(([x, y, z, c], i) => { m4.makeTranslation(x, y, z); bm.setMatrixAt(i, m4); bm.setColorAt(i, col.set(c)); }); root.add(bm); this.bulbs = bm; this.bulbData = bulbs;
      // the square: a giant tree, Santa's sleigh and a heap of gifts
      const sqY = H(C[0], C[1]); const sq = (this.square = new THREE.Group()); root.add(sq);
      for (let k = 0; k < 5; k++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(7 - k * 1.2, 6, 12), new THREE.MeshStandardMaterial({ color: 0x1f5a2c, roughness: 0.8 })); cone.position.set(0, 3 + k * 4, 0); cone.castShadow = true; sq.add(cone); }
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), new THREE.MeshBasicMaterial({ color: 0xffe070 })); star.position.y = 24; sq.add(star);
      this.mats = null;
      const pile = (this.pile = new THREE.Group()); for (let i = 0; i < 18; i++) { const bx = new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 1), new THREE.MeshStandardMaterial({ color: LIGHTS[i % 5], roughness: 0.5 })); const a = Math.random() * 6.28, r = Math.random() * 2; bx.position.set(Math.cos(a) * r, 0.4 + Math.max(0, 2 - r) * Math.random(), Math.sin(a) * r); bx.rotation.y = Math.random() * 3; pile.add(bx); }
      pile.position.set(12, 0, 4); sq.add(pile);
      this.sqY = sqY;
      // townsfolk
      for (let i = 0; i < 26; i++) this.people.push(this.person(i));
      this.carry = false; this.delivered = 0; this.goal = 12; this.target = null; this.spawnT = 3; this.smashed = 0; this.hurt = 0;
      this.held = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.7), new THREE.MeshStandardMaterial({ color: 0xd8202a, roughness: 0.4, emissive: 0x400000 })); this.held.visible = false; sc.add(this.held);
    },
    wallMat() { if (!this.mats) this.mats = []; if (this.mats.length < 12) { const m = new THREE.MeshStandardMaterial({ color: WALL[this.mats.length % WALL.length], map: this.tex[this.mats.length % 3], roughness: 0.8, emissive: 0xffc070, emissiveMap: this.tex[this.mats.length % 3], emissiveIntensity: 0.6 }); this.mats.push(m); return m; } return this.mats[(Math.random() * this.mats.length) | 0]; },
    person(i) { // a simple townsperson in a winter coat
      const g = new THREE.Group(), coat = new THREE.MeshStandardMaterial({ color: [0x2a4a8a, 0x8a2a2a, 0x2a6a4a, 0x6a4a2a, 0x5a2a6a, 0x333333][i % 6], roughness: 0.8 }), skin = new THREE.MeshStandardMaterial({ color: [0xf0c8a0, 0xc68a5a, 0x8a5a3a, 0xe8b890][i % 4], roughness: 0.6 });
      const hat = new THREE.MeshStandardMaterial({ color: [0xd03030, 0x3060d0, 0xf0f0f0, 0x30a050][i % 4], roughness: 0.7 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.9, 10), coat); body.position.y = 1.05; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skin); head.position.y = 1.68; g.add(head);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8, 0, 6.3, 0, 1.6), hat); cap.position.y = 1.72; g.add(cap);
      const legs = [-1, 1].map((s) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.62, 6), new THREE.MeshStandardMaterial({ color: 0x22252c })); l.geometry.translate(0, -0.31, 0); l.position.set(0.1 * s, 0.62, 0); g.add(l); return l; });
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.visible = false; G.scene.add(g);
      const a = Math.random() * 6.283, r = G.rand(30, 170);
      const p = { g, legs, ax: C[0] + Math.cos(a) * r, az: C[1] + Math.sin(a) * r, to: null, state: 'walk', t: 0, phase: Math.random() * 6, pos: new V(), center: new V(), mode: 'ground', yaw: 0 };
      p.proxy = { pos: p.pos, center: p.center, mode: 'ground', vel: new V(), takeHit: () => { this.knock(p); return 'hit'; } };
      return p;
    },
    knock(p) { if (p.state === 'down') return; p.state = 'down'; p.t = 0; this.hurt++; G.fx.snowBurst(p.pos, 0.4); if (Math.random() < 0.5) G.Talk.say('Townsperson', ['Help! A gingerbread man stole my scarf!', 'Santa! These bunnies have NO manners!', 'Is that a rabbit in a hoodie?!', 'Get off my lawn, you cookie!', 'Santa! Over here! Bring presents!'][(Math.random() * 5) | 0], 2.2, p); },
    pickDest(p) { // walk along a street: next intersection
      const sx = Math.round((p.ax - C[0]) / 46 - 0.5) + 0.5, sz = Math.round((p.az - C[1]) / 46 - 0.5) + 0.5;
      const k = (Math.random() * 4) | 0, dx = [1, -1, 0, 0][k], dz = [0, 0, 1, -1][k];
      p.to = [C[0] + G.clamp(sx + dx, -4.5, 4.5) * 46, C[1] + G.clamp(sz + dz, -4.5, 4.5) * 46];
    },
    // ---------------------------------------------------------------- the chapter
    begin(done) {
      this.build(); this.on = true; this.done = done; this.delivered = 0; this.carry = false; this.target = null; this.spawnT = 2; this.finished = false;
      for (const p of this.people) { p.state = 'walk'; p.g.visible = true; } this.peopleOn = true;
      this.toPile(); this.hud();
    },
    toPile() { G.Finder.setWay({ ax: C[0] + 12, az: C[1] + 4, name: 'Gifts at the sleigh', color: 0x60ff90, r: 5 }); },
    hud() { const el = $('objective'); if (!this.on) return; const a = G.director.enemies.filter((e) => e.active && e.alive).length; G.Story.obj(`Gifts delivered ${this.delivered}/${this.goal}${this.carry ? ' · fly it to the marked house' : ' · grab a gift at the sleigh'}${a ? ` · ${a} thugs` : ''}`); },
    pickHouse() { const houses = this.list.filter((b) => b.alive && b.kind === 'house'); if (!houses.length) return null; return houses[(Math.random() * houses.length) | 0]; },
    smashCheck(p, dt) { // ram a building at speed and it comes down
      if (!this.built) return; const sp = p.vel.length(); if (sp < 24) return;
      const ax = p.pos.x + G.origin.x + p.vel.x * dt * 2, az = p.pos.z + G.origin.z + p.vel.z * dt * 2, y = p.pos.y + p.vel.y * dt * 2;
      for (const b of this.list) { if (!b.alive) continue; const B = b.box; if (ax > B.x0 - 0.8 && ax < B.x1 + 0.8 && az > B.z0 - 0.8 && az < B.z1 + 0.8 && y < B.top + 0.5 && y > B.base) { this.smash(b, p.vel.clone().normalize()); p.vel.multiplyScalar(0.75); } }
    },
    blast(pos, r) { if (!this.built) return; const ax = pos.x + G.origin.x, az = pos.z + G.origin.z; for (const b of this.list) if (b.alive && Math.hypot(b.x - ax, b.z - az) < r + Math.max(b.w, b.d) / 2) this.smash(b, t1.set(b.x - ax, 0, b.z - az).normalize().clone()); },
    smash(b, dir) {
      b.alive = false; const W = G.world; W.staticBoxes.splice(W.staticBoxes.indexOf(b.box), 1); W.rebuildGrid(); this.smashed++;
      b.fall = 0; b.dir = dir.clone(); // sinks and tilts away (see update)
      local(b.x, b.z, t1); const at = t1.setY(b.base + b.h * 0.4);
      for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(this.chunkGeo || (this.chunkGeo = new THREE.BoxGeometry(1, 1, 1)), b.wallMat); m.scale.set(G.rand(0.8, 2.6), G.rand(0.6, 1.8), G.rand(0.8, 2.6)); m.position.copy(at).add(new V(G.rand(-b.w / 2, b.w / 2), G.rand(-2, b.h * 0.6), G.rand(-b.d / 2, b.d / 2))); m.castShadow = true; G.scene.add(m);
        this.debris.push({ m, v: new V(dir.x * G.rand(4, 14) + G.rand(-5, 5), G.rand(2, 12), dir.z * G.rand(4, 14) + G.rand(-5, 5)), w: new V(G.rand(-3, 3), G.rand(-3, 3), G.rand(-3, 3)), life: G.rand(6, 9) }); }
      for (let k = 0; k < 4; k++) G.fx.burstDust(t2.copy(at).add(new V(G.rand(-5, 5), G.rand(-3, 6), G.rand(-5, 5))), 14, 9, 3.2, [0.75, 0.72, 0.7], 0.6, 2.4);
      G.fx.snowBurst(at, 3); G.camRig.shake(0.8); G.Audio.boom(); G.Audio.impact(1.4); G.UI.toast(['CRASH!', 'Oops!', 'Timber!', 'Bill it to the Bunny!', 'It was like that when I got here!'][(Math.random() * 4) | 0], 'big');
      if (this.target === b) { this.target = this.pickHouse(); this.aimHouse(); }
    },
    aimHouse() { const b = this.target; if (b) G.Finder.setWay({ ax: b.x, az: b.z, name: 'Deliver here', color: 0xffd060, r: 8 }); },
    update(dt) {
      if (!this.built) return;
      const p = G.player, W = G.world;
      // positions follow the floating origin
      local(C[0], C[1], t1); this.root.position.set(-G.origin.x, 0, -G.origin.z); this.square.position.set(t1.x + G.origin.x, this.sqY, t1.z + G.origin.z);
      // buildings coming down
      for (const b of this.list) { b.g.position.set(b.x, b.base, b.z); if (!b.alive && b.g.visible) { b.fall += dt; b.g.position.y = b.base - b.fall * b.fall * 6; b.g.rotation.set(b.dir.z * b.fall * 0.25, 0, -b.dir.x * b.fall * 0.25); if (b.g.position.y < b.base - b.h - 6) b.g.visible = false; if (Math.random() < dt * 20) { local(b.x, b.z, t2); G.fx.burstDust(t2.setY(b.base + 1), 4, 6, 3, [0.78, 0.75, 0.72], 0.4, 2); } } }
      for (let i = this.debris.length - 1; i >= 0; i--) { const d = this.debris[i]; d.life -= dt; d.v.y -= 20 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.z += d.w.z * dt; const fl = W.groundAt(d.m.position.x, d.m.position.z) + 0.4; if (d.m.position.y < fl) { d.m.position.y = fl; d.v.multiplyScalar(0.3); d.v.y = Math.abs(d.v.y) * 0.3; d.w.multiplyScalar(0.5); } if (d.life < 1) d.m.scale.multiplyScalar(0.95); if (d.life <= 0) { G.scene.remove(d.m); this.debris.splice(i, 1); } }
      // the windows glow as it gets dark
      const far = Math.hypot(p.pos.x + G.origin.x - C[0], p.pos.z + G.origin.z - C[1]) > 1100; this.root.visible = !far; for (const h of this.people) if (far) h.g.visible = false; else if (this.peopleOn) h.g.visible = true; // skip drawing the town from far away
      this.people.forEach((h) => this.walk(h, dt));
      if (!this.on) return;
      // gifts
      const pa = [C[0] + 12, C[1] + 4]; local(pa[0], pa[1], t1);
      if (!this.carry) { if (Math.hypot(p.pos.x - t1.x, p.pos.z - t1.z) < 6 && p.pos.y - this.sqY < 8) { this.carry = true; this.target = this.pickHouse(); this.aimHouse(); G.Audio.whoosh(0.6); G.Audio.chime && G.Audio.chime(); } }
      else if (this.target) {
        const b = this.target, ch = b.g.userData.chim, cp = ch ? ch.getWorldPosition(t2) : local(b.x, b.z, t2).setY(b.base + b.h);
        if (Math.hypot(p.pos.x - cp.x, p.pos.z - cp.z) < 10 && p.pos.y - cp.y < 45 && p.pos.y - cp.y > -6) {
          this.carry = false; this.delivered++; G.fx.sparks(cp.clone().setY(cp.y + 2), UP, 30, [1, 0.85, 0.4], 9); G.fx.flash(cp, 5, [1, 0.9, 0.5], 0.25); G.Audio.counter && G.Audio.counter();
          G.UI.toast(`Gift delivered! ${this.delivered}/${this.goal}`, 'big'); p.hp = Math.min(p.maxHp, p.hp + 10); this.toPile();
        }
      }
      this.held.visible = this.carry; if (this.carry) { const f = t2.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); this.held.position.copy(p.center).addScaledVector(f, 0.55).add(new V(0, 0.35, 0)); this.held.rotation.y = p.yaw; }
      // the Bunny's leftovers keep coming, mostly where the people are
      const D = G.director, alive = D.enemies.filter((e) => e.active && e.alive);
      this.spawnT -= dt;
      if (this.spawnT <= 0 && alive.length < (this.delivered >= this.goal ? 0 : 9)) {
        this.spawnT = G.rand(9, 14); const near = this.people.filter((h) => h.state !== 'down')[(Math.random() * this.people.length) | 0] || this.people[0];
        const lvl = this.delivered; const set = ['basic', 'ginger', 'thug', lvl > 3 ? 'thug' : 'basic', lvl > 6 ? 'heavy' : 'ginger', lvl > 8 ? 'shadow' : 'defensive'];
        D.spawnSet(set.slice(0, 3 + Math.min(3, (lvl / 3) | 0)), near.pos, 6, 12);
      }
      // thugs far from Santa go after the townsfolk
      for (const e of alive) {
        if (e.type.flyer || e.type.boss || e.type.dark) { e.victim = null; continue; }
        if (e.pos.distanceTo(p.pos) < 26) { e.victim = null; continue; }
        let best = null, bd = 60; for (const h of this.people) { if (h.state === 'down') continue; const d = h.pos.distanceTo(e.pos); if (d < bd) { bd = d; best = h; } }
        e.victim = best ? best.proxy : null;
        if (best && bd < 2.4 && (e.state === 'circle' || e.state === 'approach') && Math.random() < dt * 1.2) e.beginPrepare(1.2);
      }
      this.hud();
      if (this.delivered >= this.goal && !alive.length && !this.finished) { this.finished = true; this.on = false; G.Finder.setWay(null); for (const e of D.enemies) e.victim = null; const d = this.done; this.done = null; if (d) d(); }
    },
    walk(h, dt) {
      local(h.ax, h.az, t1); const W = G.world; h.pos.set(t1.x, W.groundAt(t1.x, t1.z), t1.z); h.center.set(h.pos.x, h.pos.y + 1, h.pos.z);
      if (!h.g.visible) return;
      h.t += dt; let sp = 0;
      // scared of anything nasty nearby
      let threat = null, td = 14; if (h.state !== 'down') for (const e of G.director.enemies) { if (!e.active || !e.alive) continue; const d = e.pos.distanceTo(h.pos); if (d < td) { td = d; threat = e; } }
      if (h.state === 'down') { h.g.rotation.x = G.damp(h.g.rotation.x, -1.45, 8, dt); if (h.t > 4) { h.state = 'flee'; h.t = 0; } }
      else { h.g.rotation.x = G.damp(h.g.rotation.x, 0, 8, dt);
        if (threat) { h.state = 'flee'; const ax = h.pos.x - threat.pos.x, az = h.pos.z - threat.pos.z, l = Math.hypot(ax, az) || 1; h.yaw = Math.atan2(ax, az); sp = 5.5; h.ax += (ax / l) * sp * dt; h.az += (az / l) * sp * dt; }
        else { if (h.state === 'flee' && h.t > 3) h.state = 'walk'; if (!h.to || Math.hypot(h.to[0] - h.ax, h.to[1] - h.az) < 2) this.pickDest(h); const dx = h.to[0] - h.ax, dz = h.to[1] - h.az, l = Math.hypot(dx, dz) || 1; sp = h.state === 'flee' ? 4 : 1.4; h.yaw = G.dampAngle(h.yaw, Math.atan2(dx, dz), 5, dt); h.ax += (dx / l) * sp * dt; h.az += (dz / l) * sp * dt; }
        // keep out of the buildings
        for (const b of this.list) { if (!b.alive) continue; const B = b.box; if (h.ax > B.x0 - 0.4 && h.ax < B.x1 + 0.4 && h.az > B.z0 - 0.4 && h.az < B.z1 + 0.4) { const px = Math.min(h.ax - B.x0, B.x1 - h.ax), pz = Math.min(h.az - B.z0, B.z1 - h.az); if (px < pz) h.ax = h.ax - B.x0 < B.x1 - h.ax ? B.x0 - 0.5 : B.x1 + 0.5; else h.az = h.az - B.z0 < B.z1 - h.az ? B.z0 - 0.5 : B.z1 + 0.5; h.to = null; } }
      }
      h.phase += dt * sp * 3; h.legs[0].rotation.x = Math.sin(h.phase) * 0.6 * Math.min(1, sp); h.legs[1].rotation.x = -Math.sin(h.phase) * 0.6 * Math.min(1, sp);
      h.g.position.copy(h.pos); h.g.rotation.y = h.yaw;
    },
    pileFocus() { this.build(); const w = this.pile.getWorldPosition(new V()); return { pos: w, center: w.clone().setY(w.y + 1.2), size: 1.4, yaw: G.player.yaw + Math.PI, active: true }; },
    near(p) { return this.built && Math.hypot(p.pos.x + G.origin.x - C[0], p.pos.z + G.origin.z - C[1]) < 280; },
    C,
  };
})();
