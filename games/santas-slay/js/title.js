// Title screen: a ~36 s story trailer that loops under the menu, cut to the title music (assets/music.mp3, 36.1 s).
// Hit times come from an offline analysis of the track: build-up hits, a loud stretch, near silence from 24 s, and a
// big stinger at 28.8 s where the logo slams in.
//
//   0.0  The first Santa (the jolly one with the sack) in the plaza, evil elves closing in · 1.55 they jump him
//   3.65 he staggers under the pile-on · 4.85 he goes down · 6.05 the evil Easter Bunny walks in · 7.9 elves stack the presents
//   9.65 whip → smug Bunny face · 11.15 whip → nervous elf · 13.0 the Bunny, from below · 14.45 SMASH CUT: ice cave, Norse Santa frozen
//  16.25 an elf finds him, stares, pokes · 19.5 cracks spread · 22.0 bass drop: shatter, elf attacks, punched across the cave
//  24.0 (near silence) Santa, confused and grumpy — hold the beat · 27.0 the elf stuck on the wall · 28.8 stinger/logo
//  31.0 the Bunny again, then a long fade to black → loop. No words on screen: it's all picture.
(function () {
  const V = THREE.Vector3, S = G.Poses, UP = new V(0, 1, 0);
  const STINGER = 28.8, LEN = 36.1;
  const VILLAGE = [0, 4], PILE = [9, -2], CAVE = [-150, -150], BUNNY_FROM = 30, BUNNY_TO = 11; // map coords (title runs before any origin shift)
  // subject: what the camera studies. from/to: camera offset in the subject's frame (x right, y up, z = the way it faces).
  // cut: 'fade' (dip to black), 'hard' (straight cut + flash), 'whip' (fast swing in). cap: trailer caption.
  const SHOTS = [
    { t: 0.0, subj: 'village', from: [0, 26, -30], to: [0, 9, -15], look: 1.6, fov: 50, act: { attackers: 'PREP' } },
    { t: 1.55, subj: 'oldSanta', from: [1.2, 1.4, 3.4], to: [0.8, 1.45, 2.6], look: 1.35, fov: 40, cut: 'hard', ev: 'attack' },
    { t: 3.65, subj: 'oldSanta', from: [-4.5, 2.4, 4.5], to: [-3.6, 2.0, 3.6], look: 1.0, fov: 46, cut: 'hard', ev: 'stagger' },
    { t: 4.85, subj: 'oldSanta', from: [0.8, 1.3, 4.0], to: [0.4, 1.2, 5.6], look: 1.0, fov: 50, cut: 'hard', ev: 'rip' },
    { t: 6.05, subj: 'bunny', from: [0.9, 0.35, 6.5], to: [0.6, 0.45, 4.6], look: 2.4, fov: 44, cut: 'hard', ev: 'walk' },
    { t: 7.9, subj: 'pile', from: [-9, 4, 8], to: [-3, 3.2, 9], look: 1.2, fov: 46, cut: 'hard', act: { elves: 'PREP' }, ev: 'pile' },
    { t: 9.65, subj: 'bunnyFace', from: [-3.5, 0.1, 1.2], to: [0.15, 0.05, 1.05], look: 0, fov: 30, cut: 'whip', act: { bunny: 'TAUNT' } },
    { t: 11.15, subj: 'elfFace', from: [0.25, 0.04, 0.95], to: [0.12, 0.02, 0.7], look: 0, fov: 30, cut: 'whip', act: { elfB: 'GUARD' } },
    { t: 13.0, subj: 'bunny', from: [0.6, 0.25, 3.4], to: [0.2, 0.35, 2.7], look: 2.6, fov: 46, cut: 'hard', act: { bunny: 'GUARD' } },
    { t: 14.45, subj: 'ice', from: [3.5, 2.6, 7], to: [2.2, 2.2, 5.2], look: 1.5, fov: 48, cut: 'hard', ev: 'cave' },
    { t: 16.25, subj: 'caveElf', from: [0.7, 1.0, -1.6], to: [0.5, 0.95, -1.1], look: 1.1, fov: 42, act: { caveElf: 'GUARD' }, ev: 'poke' },
    { t: 19.5, subj: 'ice', from: [0.9, 1.7, 2.9], to: [0.4, 1.65, 2.1], look: 1.55, fov: 36, ev: 'crack' },
    { t: 22.0, subj: 'ice', from: [-4.2, 1.8, 3.5], to: [-4.8, 2.0, 2.0], look: 1.2, fov: 50, cut: 'hard', ev: 'shatter' },
    { t: 24.0, subj: 'santa', from: [0.3, 1.5, 2.1], to: [0.25, 1.55, 1.75], look: 1.62, fov: 34, cut: 'hard', ev: 'line' },
    { t: 27.0, subj: 'wallElf', from: [0.4, 0.5, 2.2], to: [0.3, 0.45, 1.8], look: 0.6, fov: 36, cut: 'hard' },
    { t: STINGER, subj: 'santa', from: [-2.8, 0.7, 3.4], to: [-3.6, 1.6, 4.6], look: 1.4, fov: 52, cut: 'hard', act: { santa: 'taunt' }, slam: true },
    { t: 31.0, subj: 'bunny', from: [4, 1.6, 9], to: [6, 3.2, 12], look: 2.2, fov: 46, cut: 'hard', act: { bunny: 'TAUNT' } },
  ];
  const t1 = new V(), t2 = new V(), q = new THREE.Quaternion();
  const ease = (x) => x * x * (3 - 2 * x), fastOut = (x) => 1 - Math.pow(1 - Math.min(1, x), 4);
  const SLOW = 0.35; // slow motion for the actors and effects
  const FADE_OUT = 0.5, FADE_IN = 0.6;
  const $ = (id) => document.getElementById(id);

  function present(i) {
    const cols = [[0xc8102e, 0xffd24a], [0x1d7a35, 0xd8202a], [0x2453b8, 0xf2f2f2], [0xf2f2f2, 0xd8202a], [0x7a2bb8, 0xffd24a]][i % 5], g = new THREE.Group(), bx = new THREE.BoxGeometry(1, 1, 1);
    const a = new THREE.MeshStandardMaterial({ color: cols[0], roughness: 0.5 }), b = new THREE.MeshStandardMaterial({ color: cols[1], roughness: 0.3, metalness: 0.3 });
    for (const [m, sx, sy, sz] of [[a, 1, 0.8, 1], [b, 1.03, 0.82, 0.18], [b, 0.18, 0.82, 1.03]]) { const o = new THREE.Mesh(bx, m); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); }
    return g;
  }

  G.Title = {
    on: false, t: 0, shot: -1, cast: {},
    setup() {
      const w = G.world, p = G.player, fl = (x, z) => w.floorAt(x, z);
      this.on = true; this.t = 0; this.shot = -1; G.mode = 'title';
      const put = (type, x, z, yaw, pose) => { const e = G.director.get(type); e.spawn(new V(x, fl(x, z), z)); e.setState('title'); e.titlePose = S[pose] || S.GUARD; e.titleYaw = yaw; e.yaw = yaw; e.qVis.setFromAxisAngle(UP, yaw); return e; };
      const c = (this.cast = {});
      // the North Pole: the first Santa (a static model, moved by hand) ringed by evil elves; the Bunny waits off-screen to walk in
      c.bunny = put('king', VILLAGE[0], BUNNY_FROM, Math.PI, 'GUARD'); c.bunny.flying = false;
      this.buildOldSanta();
      c.attackers = [0, 1, 2, 3].map((k) => { const a = (k / 4) * 6.283 + 0.4, x = VILLAGE[0] + Math.cos(a) * 4.2, z = VILLAGE[1] + Math.sin(a) * 4.2; const e = put(k === 3 ? 'ginger' : 'basic', x, z, Math.atan2(VILLAGE[0] - x, VILLAGE[1] - z), 'PREP'); e.ring = new V(x, 0, z); return e; });
      c.elves = [[-2.6, -1.2], [2.4, -1.6], [0, 2.6], [-3, 2.2], [3.2, 1.8]].map(([x, z], i) => put(i === 2 ? 'ginger' : 'basic', PILE[0] + x, PILE[1] + z, Math.atan2(-x, -z), 'PREP'));
      c.elfB = c.elves[1];
      // the ice cave: Norse Santa (the player model) frozen upright, an elf in front of him
      this.buildCave();
      const cy = this.caveY;
      p.pos.set(CAVE[0], cy, CAVE[1]); p.vel.set(0, 0, 0); p.yaw = 0; p.mode = 'ground'; p.combat.inCombat = true;
      c.caveElf = put('basic', CAVE[0], CAVE[1] + 2.4, Math.PI, 'GUARD'); c.caveElf.pos.y = cy;
      c.santa = p;
      this.reset();
    },
    buildOldSanta() {
      const g = (this.oldSanta = new THREE.Group()); G.scene.add(g); this.oldSantaMesh = null;
      const attach = () => { const src = G.CHARS && G.CHARS.santasack; if (!src || !src.scene || !src.scene.clone || this.oldSantaMesh) return !!this.oldSantaMesh;
        const m = src.scene.clone(true); const box = new THREE.Box3().setFromObject(m), h = box.max.y - box.min.y, k = 1.9 / (h || 1); m.scale.setScalar(k); m.position.set(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k, -(box.min.z + box.max.z) / 2 * k);
        g.add(m); g.updateMatrixWorld(true); const gi = new THREE.Matrix4().copy(g.matrixWorld).invert(), rel = new THREE.Matrix4();
        // carve him into chunks: left/right halves × four height bands × front/back, so the elves can tear him in two
        this.pieces = []; const meshes = []; m.traverse((o) => { if (o.isMesh) meshes.push(o); });
        for (const o of meshes) {
          const geo = o.geometry.clone(); geo.applyMatrix4(rel.multiplyMatrices(gi, o.matrixWorld));
          const P = geo.attributes.position, ix = geo.index ? geo.index.array : null, n = ix ? ix.length : P.count, buckets = {};
          for (let t = 0; t + 2 < n; t += 3) {
            const a = ix ? ix[t] : t, b = ix ? ix[t + 1] : t + 1, c = ix ? ix[t + 2] : t + 2;
            const cx = (P.getX(a) + P.getX(b) + P.getX(c)) / 3, cy = (P.getY(a) + P.getY(b) + P.getY(c)) / 3, cz = (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3;
            const key = (cx < 0 ? 0 : 8) + Math.max(0, Math.min(3, Math.floor(cy / 1.9 * 4))) * 2 + (cz < 0 ? 0 : 1);
            const bk = buckets[key] || (buckets[key] = { tri: [], c: new V(), n: 0, side: cx < 0 ? -1 : 1 }); bk.tri.push(a, b, c); bk.c.x += cx; bk.c.y += cy; bk.c.z += cz; bk.n++;
          }
          for (const key in buckets) {
            const bk = buckets[key], sub = new THREE.BufferGeometry(); bk.c.multiplyScalar(1 / bk.n);
            for (const nm in geo.attributes) sub.setAttribute(nm, geo.attributes[nm]);
            sub.setIndex(new THREE.BufferAttribute(new Uint32Array(bk.tri), 1));
            const pm = new THREE.Mesh(sub, o.material); pm.position.copy(bk.c).negate(); pm.castShadow = true; pm.frustumCulled = false;
            const pg = new THREE.Group(); pg.add(pm); pg.position.copy(bk.c); g.add(pg);
            this.pieces.push({ g: pg, home: bk.c.clone(), side: bk.side, v: new V(), w: new V(), rest: false });
          }
        }
        g.remove(m); this.oldSantaMesh = m; return true; };
      if (!attach()) { const iv = setInterval(() => { if (attach() || !this.on) clearInterval(iv); }, 500); }
    },
    oldSantaPose(rdt) { // sways and waves, staggers under the pile-on, then the elves rip him in half and he comes apart in pieces
      const g = this.oldSanta, r = this.ripT, st = this.staggerT, fl = G.world.floorAt(VILLAGE[0], VILLAGE[1]); let rx = 0, rz = 0, dx = 0;
      g.position.set(VILLAGE[0], fl, VILLAGE[1]);
      if (r == null) {
        if (st != null) { rz = Math.sin(st * 17) * 0.09; rx = Math.sin(st * 11) * 0.05 + Math.min(0.12, st * 0.08); dx = Math.sin(st * 23) * 0.05; }
        else rz = Math.sin(this.t * 2) * 0.03;
        g.rotation.set(-rx, 0, rz); g.position.x += dx; return;
      }
      g.rotation.set(0, 0, 0); const P = this.pieces || [];
      if (r < 0.4) { // the two halves tear apart, each tipping outward from the hips
        const e = (r / 0.4) * (r / 0.4), shake = Math.sin(r * 90) * 0.02 * (1 - e);
        for (const p of P) { const ang = -p.side * e * 0.55, hx = p.home.x, hy = p.home.y - 0.95, c = Math.cos(ang), sn = Math.sin(ang);
          p.g.position.set(hx * c - hy * sn + p.side * (e * 0.45 + shake), hx * sn + hy * c + 0.95 + e * 0.12, p.home.z); p.g.rotation.set(0, 0, ang); }
        if (!this.ripSnd && r > 0.12) { this.ripSnd = true; G.Audio.punch && G.Audio.punch(3); }
        return;
      }
      if (!this.fallen) { // POP: the pieces burst everywhere with the presents from his sack
        this.fallen = true; const at = t2.set(g.position.x, fl + 1.0, g.position.z);
        for (const p of P) { p.v.set(p.side * G.rand(2.5, 7) + G.rand(-1.5, 1.5), G.rand(3, 8.5), G.rand(-3.5, 3.5) + (p.home.z > 0 ? 1.5 : -1.5)); p.w.set(G.rand(-8, 8), G.rand(-8, 8), G.rand(-8, 8)); p.rest = false; }
        G.safe('rip burst', () => G.Death && G.Death.items && G.Death.explode(at, new V(0, 0, 1)));
        G.fx.snowBurst(at, 2); $('flash').style.opacity = 0.8; G.Audio.boom && G.Audio.boom(); G.Audio.impact && G.Audio.impact(1.6);
      }
      for (const p of P) { if (p.rest) continue; // tumble and settle in the snow (local to the group, which sits on the snow)
        p.v.y -= 20 * rdt; p.g.position.addScaledVector(p.v, rdt); p.g.rotation.x += p.w.x * rdt; p.g.rotation.y += p.w.y * rdt; p.g.rotation.z += p.w.z * rdt;
        const ground = G.world.floorAt(g.position.x + p.g.position.x, g.position.z + p.g.position.z) - fl + 0.12;
        if (p.g.position.y < ground) { p.g.position.y = ground; p.v.y = Math.abs(p.v.y) > 2 ? -p.v.y * 0.3 : 0; p.v.x *= 0.55; p.v.z *= 0.55; p.w.multiplyScalar(0.5); if (Math.hypot(p.v.x, p.v.y, p.v.z) < 0.3) p.rest = true; }
      }
    },
    resetOldSanta() {
      for (const p of this.pieces || []) { p.g.position.copy(p.home); p.g.rotation.set(0, 0, 0); p.v.set(0, 0, 0); p.rest = false; }
      if (G.Death && G.Death.items) for (const it of G.Death.items) { it.g.visible = false; it.rest = true; }
      this.ripSnd = false;
    },
    buildCave() {
      if (this.cave) return;
      const W = G.world, sc = G.scene; let top = -1e9; for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; for (const r of [0, 4, 8, 12]) top = Math.max(top, W.terrainAt(CAVE[0] + Math.cos(a) * r, CAVE[1] + Math.sin(a) * r)); }
      const y = (this.caveY = top + 0.05), g = (this.cave = new THREE.Group()); g.position.set(CAVE[0], y, CAVE[1]); sc.add(g);
      // rough, faceted ice walls (inside of a squashed, lumpy sphere)
      const dome = new THREE.IcosahedronGeometry(15, 3), pa = dome.attributes.position;
      if (pa && pa.getX) for (let i = 0; i < pa.count; i++) { t1.set(pa.getX(i), pa.getY(i), pa.getZ(i)); const n = 1 + 0.12 * Math.sin(t1.x * 0.7 + t1.y * 1.3) * Math.cos(t1.z * 0.9) + 0.06 * Math.sin(t1.x * 2.1 - t1.z * 1.7); t1.multiplyScalar(n); t1.y = t1.y * 0.62; pa.setXYZ(i, t1.x, t1.y, t1.z); }
      if (dome.computeVertexNormals) dome.computeVertexNormals();
      const iceMat = new THREE.MeshStandardMaterial({ color: 0x8ccff5, roughness: 0.22, metalness: 0.15, emissive: 0x0b3552, emissiveIntensity: 0.9, flatShading: true, side: THREE.BackSide });
      const wall = new THREE.Mesh(dome, iceMat); wall.position.y = 1.5; wall.receiveShadow = true; g.add(wall);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshStandardMaterial({ color: 0xcde9fb, roughness: 0.35, metalness: 0.05, emissive: 0x07253a })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
      const ic = new THREE.ConeGeometry(1, 1, 6), icMat = new THREE.MeshStandardMaterial({ color: 0xbfeaff, roughness: 0.1, transparent: true, opacity: 0.85, emissive: 0x1a5a80 });
      for (let k = 0; k < 46; k++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 11, m = new THREE.Mesh(ic, icMat), L = G.rand(0.8, 3.2); m.scale.set(G.rand(0.12, 0.35), L, G.rand(0.12, 0.35)); m.rotation.x = Math.PI; m.position.set(Math.cos(a) * r, 1.5 + 9.3 * Math.sqrt(Math.max(0, 1 - (r / 15) ** 2)) * 0.98 - L / 2, Math.sin(a) * r); g.add(m); }
      for (let k = 0; k < 14; k++) { const a = Math.random() * 6.283, r = G.rand(6, 12), m = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), icMat); m.scale.set(G.rand(0.3, 0.6), G.rand(0.9, 2.4), G.rand(0.3, 0.6)); m.position.set(Math.cos(a) * r, 0.6, Math.sin(a) * r); m.rotation.set(G.rand(-0.4, 0.4), Math.random() * 3, G.rand(-0.4, 0.4)); g.add(m); }
      const l1 = new THREE.PointLight(0x7fd8ff, 2.2, 26, 2); l1.position.set(-3, 6, 3); g.add(l1); const l2 = new THREE.PointLight(0xb8f0ff, 1.4, 20, 2); l2.position.set(4, 3, -4); g.add(l2);
      // the block of ice, its cracks, and the shards it bursts into
      const blkMat = (this.blkMat = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.55, emissive: 0x16344a, depthWrite: false }));
      const blk = (this.block = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 1.4), blkMat)); blk.position.y = 1.2; blk.renderOrder = 2; g.add(blk);
      const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }); this.cracks = [];
      for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, G.rand(0.2, 0.6), 0.02), cm); const face = k % 2 ? 0.71 : -0.71; m.position.set(G.rand(-0.7, 0.7), G.rand(0.1, 2.4), face); m.rotation.z = G.rand(-1.2, 1.2); m.visible = false; g.add(m); this.cracks.push(m); }
      this.shardGeo = new THREE.BoxGeometry(1, 1, 1); this.shards = [];
      this.hat = new THREE.Group(); const hr = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.7 })); hr.position.y = 0.25; hr.rotation.z = 0.5; this.hat.add(hr);
      const hb = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })); hb.rotation.x = Math.PI / 2; this.hat.add(hb);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), hb.material); pom.position.set(0.2, 0.45, 0); this.hat.add(pom); this.hat.visible = false; sc.add(this.hat);
      this.pile = new THREE.Group(); this.gifts = []; for (let i = 0; i < 34; i++) { const g2 = present(i), a = Math.random() * 6.283, r = Math.random() * 2.8, s = G.rand(0.5, 1.1); g2.scale.setScalar(s); g2.position.set(Math.cos(a) * r, 0.3 + Math.max(0, 3 - r) * G.rand(0.5, 1.1), Math.sin(a) * r); g2.rotation.set(G.rand(-0.3, 0.3), Math.random() * 6, G.rand(-0.3, 0.3)); g2.userData.home = g2.position.clone(); this.pile.add(g2); this.gifts.push(g2); }
      this.pile.position.set(PILE[0], W.floorAt(PILE[0], PILE[1]), PILE[1]); sc.add(this.pile);
    },
    reset() { // back to the top of the loop
      const c = this.cast; this.done = {};
      this.staggerT = this.ripT = this.attackT2 = null; this.fallen = false; this.resetOldSanta(); this.walkOn = false; this.hat.visible = false;
      c.bunny.pos.set(VILLAGE[0], G.world.floorAt(VILLAGE[0], BUNNY_FROM), BUNNY_FROM); c.bunny.titleWalk = null; c.bunny.titleYaw = c.bunny.yaw = Math.PI;
      for (const e of c.attackers) { e.pos.set(e.ring.x, G.world.floorAt(e.ring.x, e.ring.z), e.ring.z); e.titlePose = S.PREP; e.titleYaw = Math.atan2(VILLAGE[0] - e.ring.x, VILLAGE[1] - e.ring.z); }
      this.block.visible = true; this.blkMat.opacity = 0.55; for (const m of this.cracks) m.visible = false; for (const s of this.shards) G.scene.remove(s.m); this.shards = [];
      c.caveElf.pos.set(CAVE[0], this.caveY, CAVE[1] + 2.4); c.caveElf.titleYaw = Math.PI; c.caveElf.titlePose = S.GUARD; this.elfFly = null;
      this.gifts.forEach((g, i) => { g.visible = i < 8; g.position.copy(g.userData.home); });
      this.applyAct({ santa: 'guard' }); this.frozen = true; c.bunny.titlePose = S.GUARD;
      if (c.bunny.laser) G.King.off(c.bunny);
      this.cap('');
    },
    begin() { this.t = 0; this.shot = -1; G.Audio.start(); G.Audio.startMusic(); },
    exit() {
      this.on = false; G.mode = 'game'; this.cap(''); this.inCave = false;
      const c = this.cast; if (this.oldSanta) this.oldSanta.visible = false; this.resetOldSanta(); for (const e of [c.bunny, c.caveElf, ...c.elves, ...c.attackers]) { if (!e) continue; e.active = false; e.alive = false; e.rig.root.visible = false; e.ind.visible = e.stunS.visible = false; if (e.glowLight) e.glowLight.intensity = 0; if (e.laser) G.King.off(e); }
      this.pile.visible = false; this.hat.visible = false; this.cave.visible = false; for (const s of this.shards) G.scene.remove(s.m); this.shards = [];
      const p = G.player; p.pos.set(0, G.world.floorAt(0, 10), 10); p.yaw = Math.PI; p.combat.inCombat = false;
      G.Audio.stopMusic(); $('flash').style.opacity = 0; const fd = $('fade'); if (fd) fd.style.opacity = 0;
      G.camRig.yaw = Math.PI; G.camRig.pitch = 0.16; G.camRig.inited = false; G.camRig.vectors();
    },
    cap(txt, who) { // trailer caption, top of the screen (clear of the menu)
      let el = $('tcap'); if (!el) { el = document.createElement('div'); el.id = 'tcap'; document.body.appendChild(el); }
      const html = txt ? (who ? `<b>${who}</b>` : '') + txt : '';
      if (el._h === html) return; el._h = html; el.classList.remove('on'); clearTimeout(el._t);
      if (html) el._t = setTimeout(() => { el.innerHTML = html; el.className = 'on' + (who ? ' talk' : ''); }, 120);
    },
    head(e, out) { // a character's head (for face close-ups)
      if (e._hf !== e.gl) { e._hf = e.gl; e._head = null; if (e.gl && e.gl.obj) e.gl.obj.traverse((o) => { if (!e._head && !o.isMesh && /head/i.test(o.name) && !/end|top|nub/i.test(o.name)) e._head = o; }); }
      if (e._head) return e._head.getWorldPosition(out);
      return out.copy(e.pos).setY(e.pos.y + e.rig.hipH * 1.72 * (e.size || 1));
    },
    subjPos(name, out) {
      const c = this.cast;
      if (name === 'village') return out.set(VILLAGE[0], G.world.floorAt(VILLAGE[0], VILLAGE[1]), VILLAGE[1]);
      if (name === 'pile') return out.copy(this.pile.position);
      if (name === 'ice') return out.set(CAVE[0], this.caveY, CAVE[1]);
      if (name === 'bunnyFace') return this.head(c.bunny, out);
      if (name === 'oldSanta') return out.copy(this.oldSanta.position);
      if (name === 'elfFace') return this.head(c.elfB, out);
      if (name === 'wallElf') return out.copy(c.caveElf.pos);
      const a = c[name]; return out.copy(a.pos);
    },
    subjYaw(name) {
      const c = this.cast;
      if (name === 'village') return 0; if (name === 'pile') return Math.PI * 0.75; if (name === 'ice' || name === 'santa') return 0;
      if (name === 'bunnyFace') return c.bunny.titleYaw; if (name === 'elfFace') return c.elfB.titleYaw; if (name === 'wallElf') return c.caveElf.titleYaw;
      if (name === 'oldSanta') return 0; const a = c[name]; return a.titleYaw;
    },
    applyAct(act) {
      for (const k in act) {
        const v = act[k];
        if (k === 'santa') { const g = G.player.gltf; if (!g || !g.libMode) continue; if (v === 'guard') { if (g.shot) g.shot.ending = true; } else if (g.lib[v]) g.startShot(v, g.lib[v].impact, null, null); }
        else if (k === 'elves' || k === 'attackers') for (const e of this.cast[k]) e.titlePose = S[v] || S.GUARD;
        else if (this.cast[k]) this.cast[k].titlePose = S[v] || S.GUARD;
      }
    },
    // one-shot moments, fired when their shot begins
    event(ev) {
      const c = this.cast, B = c.bunny;
      if (ev === 'attack') { this.attackT2 = 0; G.Audio.whoosh && G.Audio.whoosh(1.2); }
      if (ev === 'stagger') this.staggerT = 0;
      if (ev === 'rip') { this.ripT = 0; this.staggerT = null; }
      if (ev === 'walk') { this.walkOn = true; G.Audio.impact && G.Audio.impact(0.8); }
      if (ev === 'pile') this.pileT = 0;
      if (ev === 'cave') { $('flash').style.opacity = 0.7; G.Audio.impact && G.Audio.impact(1); }
      if (ev === 'poke') this.pokeT = 0;
      if (ev === 'crack') this.crackT = 0;
      if (ev === 'shatter') this.shatter();
      if (ev === 'line') this.applyAct({ santa: 'guard' }); // the confused, grumpy beat (no words on screen)
    },
    shatter() {
      this.frozen = false; this.block.visible = false; for (const m of this.cracks) m.visible = false;
      const at = t1.set(CAVE[0], this.caveY + 1.2, CAVE[1]);
      for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(this.shardGeo, this.blkMat); m.scale.set(G.rand(0.08, 0.35), G.rand(0.15, 0.6), G.rand(0.05, 0.2)); m.position.copy(at).add(new V(G.rand(-0.7, 0.7), G.rand(-1.1, 1.2), G.rand(-0.6, 0.6))); m.renderOrder = 2; G.scene.add(m);
        const d = m.position.clone().sub(at).setY(0).normalize(); this.shards.push({ m, v: new V(d.x * G.rand(3, 9), G.rand(1, 6), d.z * G.rand(3, 9)), w: new V(G.rand(-8, 8), G.rand(-8, 8), G.rand(-8, 8)) }); }
      $('flash').style.opacity = 0.95; G.fx.snowBurst(at, 2); G.fx.sparks(at, UP, 40, [0.85, 0.95, 1], 10); G.Audio.boom && G.Audio.boom(); G.Audio.impact && G.Audio.impact(1.4);
      this.applyAct({ santa: 'guard' }); this.cast.caveElf.titlePose = S.HIT; this.attackT = 0;
    },
    update(rdt) {
      const music = G.Audio.music;
      const prevT = this.t;
      this.t = music && !music.paused ? music.currentTime : (this.t + rdt) % LEN;
      let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].t <= this.t) i++;
      if (i < this.shot || this.t < prevT - 1) { this.reset(); this.shot = -1; } // the track looped
      if (i !== this.shot) {
        this.shot = i; const s = SHOTS[i]; if (s.act) this.applyAct(s.act); if (s.ev) this.event(s.ev);
        if (s.cut === 'hard') $('flash').style.opacity = Math.max(0.45, parseFloat($('flash').style.opacity) || 0);
        if (s.slam) this.slam(); this.whipFrom = s.cut === 'whip' ? G.camera.position.clone() : null;
      }
      const s = SHOTS[i], end = i + 1 < SHOTS.length ? SHOTS[i + 1].t : LEN, since = this.t - s.t, c = this.cast;
      this.inCave = s.subj === 'ice' || s.subj === 'caveElf' || s.subj === 'santa' || s.subj === 'wallElf'; this.cave.visible = this.inCave;
      // camera
      const k = s.cut === 'whip' ? fastOut(since / 0.35) * 0.85 + ease(G.clamp(since / Math.max(0.1, end - s.t), 0, 1)) * 0.15 : ease(G.clamp(since / Math.max(0.1, end - s.t), 0, 1)) * 0.75;
      const at = this.subjPos(s.subj, t2); q.setFromAxisAngle(UP, this.subjYaw(s.subj));
      t1.set(G.lerp(s.from[0], s.to[0], k), G.lerp(s.from[1], s.to[1], k), G.lerp(s.from[2], s.to[2], k)).applyQuaternion(q);
      const cam = G.camera; cam.position.copy(at).add(t1);
      if (!this.inCave) { const fl = G.world.terrainAt(cam.position.x, cam.position.z) + 0.3; if (cam.position.y < fl) cam.position.y = fl; }
      if (this.whipFrom && since < 0.3) cam.position.lerp(this.whipFrom, 1 - fastOut(since / 0.3)); // the whip
      cam.up.set(0, 1, 0); cam.lookAt(at.x, at.y + s.look, at.z);
      if (s.subj === 'elfFace' && this.t > 11.4) { cam.position.x += Math.sin(this.t * 61) * 0.006; cam.position.y += Math.cos(this.t * 47) * 0.006; } // the elf is trembling
      if (Math.abs(cam.fov - s.fov) > 0.01) { cam.fov = s.fov; cam.updateProjectionMatrix(); G.updatePointScale(); }
      // ---------------------------------------------------------- the beats
      const B = c.bunny;
      if (this.t > 6.05 && this.t < 14.45 && B.laser) G.King.eyesOn(B, G.King.eyePos(B, t1), 0.55 + 0.2 * Math.sin(this.t * 5)); else if (B.eyes) B.eyes.forEach((e) => (e.visible = false));
      // the first Santa goes down under a pile of elves
      if (this.staggerT != null) this.staggerT += rdt; if (this.ripT != null) this.ripT += rdt;
      if (this.oldSanta) this.oldSantaPose(rdt);
      if (this.attackT2 != null) {
        this.attackT2 += rdt; const a = this.attackT2, sy = G.world.floorAt(VILLAGE[0], VILLAGE[1]);
        c.attackers.forEach((e, k) => {
          const u = G.clamp((a - k * 0.12) / 0.55, 0, 1), ang = (k / 4) * 6.283 + 0.4, r = G.lerp(4.2, this.ripT != null ? 1.1 + Math.min(1, this.ripT * 2) * 0.9 : 0.95, u);
          const hop = u < 1 ? Math.sin(u * Math.PI) * 1.4 : this.ripT == null ? 0.5 + 0.15 * Math.sin(a * 20 + k) : 0;
          e.pos.set(VILLAGE[0] + Math.cos(ang) * r, sy + hop, VILLAGE[1] + Math.sin(ang) * r);
          e.titleYaw = Math.atan2(VILLAGE[0] - e.pos.x, VILLAGE[1] - e.pos.z);
          e.titlePose = this.fallen ? S.TAUNT : u < 1 ? S.JUMP : [S.ATK.jabL[1], S.ATK.crossR[1], S.ATK.hookL[1]][Math.floor(a * 7 + k) % 3];
          if (u >= 1 && !this.fallen && Math.random() < rdt * 6) G.fx.sparks(t2.copy(e.pos).lerp(this.oldSanta.position, 0.5).setY(sy + 1.2), UP, 4, [1, 0.9, 0.6], 5);
        });
        if (a > 9) this.attackT2 = null;
      }
      // …then the evil Easter Bunny walks in
      if (this.walkOn) { B.titleYaw = Math.PI; if (B.pos.z > BUNNY_TO) B.titleWalk = B.titleWalk || new V(0, 0, -3.2); else { B.titleWalk = null; this.walkOn = false; B.titlePose = S.TAUNT; } }
      if (this.pileT != null) { // presents land on the stash, one after another
        this.pileT += rdt; const n = Math.min(this.gifts.length, 8 + Math.floor(this.pileT * 7));
        this.gifts.forEach((g, j) => { if (j >= n) { g.visible = false; return; } if (!g.visible) { g.visible = true; g.userData.drop = 0; } if (g.userData.drop != null) { g.userData.drop += rdt * 3; const u = Math.min(1, g.userData.drop); g.position.copy(g.userData.home).setY(g.userData.home.y + (1 - u) * 3); if (u >= 1) g.userData.drop = null; } });
        if (this.pileT > 4) this.pileT = null;
      }
      if (this.pokeT != null) { this.pokeT += rdt; c.caveElf.titlePose = Math.sin(this.pokeT * 6) > 0.6 ? S.ATK.jabL[1] : S.GUARD; if (this.pokeT > 3) this.pokeT = null; }
      if (this.crackT != null) { this.crackT += rdt; const n = Math.floor((this.crackT / 2.4) ** 1.5 * this.cracks.length); this.cracks.forEach((m, j) => (m.visible = j < n)); this.block.position.x = Math.sin(this.t * 70) * 0.015 * Math.min(1, this.crackT / 2); if (Math.random() < rdt * 10 * this.crackT) G.fx.sparks(t1.set(CAVE[0] + G.rand(-0.7, 0.7), this.caveY + G.rand(0.2, 2.4), CAVE[1] + 0.72), UP, 4, [0.8, 0.95, 1], 4); if (this.crackT > 2.6) this.crackT = null; }
      if (this.attackT != null) { // elf panics, attacks… and gets punched across the cave
        this.attackT += rdt; const E = c.caveElf, a = this.attackT;
        if (a > 0.35 && a < 0.9) { E.titlePose = a < 0.6 ? S.PREP : S.ATK.crossR[1]; E.pos.z = G.lerp(CAVE[1] + 2.4, CAVE[1] + 1.4, (a - 0.35) / 0.55); }
        if (a > 0.82 && !this.punched) { this.punched = true; this.applyAct({ santa: 'heavyR' }); }
        if (a > 1.0 && !this.elfFly) { this.elfFly = { t: 0 }; $('flash').style.opacity = 0.6; G.Audio.punch && G.Audio.punch(3); G.Audio.impact && G.Audio.impact(1.2); G.fx.sparks(E.center, new V(0, 0.3, 1), 20, [1, 0.9, 0.6], 9); }
        if (this.elfFly) { const f = (this.elfFly.t += rdt), u = Math.min(1, f / 0.5); E.titlePose = S.HIT; E.pos.set(CAVE[0] + u * 1.5, this.caveY + Math.sin(u * Math.PI) * 1.6 + u * 1.2, G.lerp(CAVE[1] + 1.4, CAVE[1] + 12.2, u)); E.titleYaw = Math.PI;
          if (u >= 1 && !this.elfFly.hit) { this.elfFly.hit = true; G.fx.snowBurst(E.pos, 1.4); G.fx.sparks(E.pos, new V(0, 0, -1), 30, [0.85, 0.95, 1], 8); G.Audio.impact && G.Audio.impact(1); } }
        if (a > 2.2) { this.attackT = null; this.punched = false; }
      }
      if (this.elfFly && this.elfFly.hit) { const E = c.caveElf; E.pos.set(CAVE[0] + 1.5, this.caveY + 1.2 + Math.sin(this.t * 3) * 0.02, CAVE[1] + 12.2); E.titlePose = S.HIT; E.titleYaw = Math.PI; }
      // shards tumble
      for (const sh of this.shards) { sh.v.y -= 9.8 * rdt * SLOW * 2; sh.m.position.addScaledVector(sh.v, rdt * SLOW * 2); sh.m.rotation.x += sh.w.x * rdt * SLOW; sh.m.rotation.y += sh.w.y * rdt * SLOW; if (sh.m.position.y < this.caveY + 0.05) { sh.m.position.y = this.caveY + 0.05; sh.v.multiplyScalar(0.3); sh.w.multiplyScalar(0.4); } }
      // actors (slow motion; Santa stays frozen until the ice breaks)
      const sdt = rdt * SLOW; G.player.updateVisual(this.frozen ? sdt * 0.02 : sdt);
      for (const e of [B, c.caveElf, ...c.elves, ...c.attackers]) { if (!e || !e.active) continue; const keep = e.pos.clone(); e.update(sdt, G.player, G.world); if ((e === B && !B.titleWalk) || e === c.caveElf || c.attackers.includes(e)) e.pos.copy(keep); }
      const fx = $('flash'); fx.style.opacity = Math.max(0, (parseFloat(fx.style.opacity) || 0) - rdt * 2.2);
      G.fx.update(sdt, cam, G.player);
      if (this.fallen) { G.safe('title death', () => G.Death.update(sdt)); G.safe('title gore', () => { G.Gore.update(sdt); G.Blood.update(sdt); G.BloodFX.update(sdt, cam); }); }
      // dips to black only on 'fade' cuts, and the long fade at the end of the loop
      const toNext = end - this.t, fadeCut = (x) => !x || (!x.cut && !x.slam);
      const black = Math.max(fadeCut(s) ? 1 - G.clamp(since / FADE_IN, 0, 1) : 0, fadeCut(SHOTS[i + 1]) || i + 1 >= SHOTS.length ? 1 - G.clamp(toNext / (i + 1 >= SHOTS.length ? 2.2 : FADE_OUT), 0, 1) : 0);
      const fd = $('fade'); if (fd) fd.style.opacity = (ease(black) * 0.98).toFixed(3);
    },
    slam() {
      $('flash').style.opacity = 0.85;
      const logo = $('logo'); logo.classList.remove('slam'); void logo.offsetWidth; logo.classList.add('slam');
      G.fx.snowBurst(G.player.pos, 1.6); this.cap('');
    },
  };
})();
