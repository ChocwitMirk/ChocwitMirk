// Story mode, the true Easter Bunny boss, the enemy/waypoint finder, and the Present Rush bonus round.
//
//  G.Talk    - dialogue with speaker names (letterboxed, camera on whoever's talking); G.Talk.say() for a quick line in play
//  G.Story   - the campaign: chapters at different places on the map, flown between via waypoints
//  G.King    - the real Easter Bunny: all black, flies, laser vision, summons his army; the last enemy
//  G.Finder  - screen-edge arrows to off-screen enemies and the current waypoint, plus a light beam on the waypoint
//  G.Bonus   - Present Rush: 60 s of grabbing presents from a pile and flying them to kids' houses
(function () {
  const V = THREE.Vector3, UP = new V(0, 1, 0), t1 = new V(), t2 = new V(), t3 = new V();
  const $ = (id) => document.getElementById(id);
  const local = (ax, az, out) => out.set(ax - G.origin.x, 0, az - G.origin.z);
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  // ------------------------------------------------------------------ dialogue
  G.Talk = {
    on: false,
    run(lines, done) {
      if (!lines || !lines.length) { if (done) done(); return; }
      this.lines = lines; this.i = -1; this.done = done; this.on = true; this.prevPassive = G.DEBUG.passive; G.DEBUG.passive = true;
      G.Cutscene.ov().className = 'on beat'; document.body.classList.add('cinema'); this.next(); // HUD and touch buttons step aside while people talk
    },
    next() {
      this.i++; if (this.i >= this.lines.length) return this.end();
      const L = this.lines[this.i]; this.t = 0; this.dur = L.dur || Math.min(6.5, 1.8 + L.text.length * 0.05); this.camFrom = G.camera.position.clone();
      const c = $('cineCap'); c.classList.remove('on'); clearTimeout(c._h);
      c._h = setTimeout(() => { c.innerHTML = (L.who ? `<b class="who w-${(L.who || '').replace(/\W/g, '').toLowerCase()}">${esc(L.who)}</b>` : '') + esc(L.text); c.classList.add('on'); }, 160); c._t = null;
      if (L.do) L.do();
    },
    focusOf(L) { const f = typeof L.focus === 'function' ? L.focus() : typeof L.focus === 'string' ? (L.focus === 'santa' ? G.player : G.Story.ents[L.focus]) : L.focus; return f && (f === G.player || f.active) ? f : G.player; },
    update(rdt) {
      if (!this.on) return;
      this.t += rdt; G.player.inv = Math.max(G.player.inv, 0.5);
      const P = G.Cutscene.rawPressed || {}; if (this.t > 0.45 && (P.jump || P.attack || P.menu)) return this.next();
      const L = this.lines[this.i]; if (!L) return;
      const f = this.focusOf(L), c = f.center || f.pos, cam = G.camera, sz = f === G.player ? 1 : Math.max(1, f.size || 1);
      const fy = f === G.player ? G.player.yaw : f.yaw || 0, a = fy + 0.55 + this.t * 0.05, r = 3.2 + sz * 2.6;
      const want = t1.set(c.x + Math.sin(a) * r, c.y + 0.4 + sz * 0.5, c.z + Math.cos(a) * r);
      const fl = G.world.terrainAt(want.x, want.z) + 0.6; if (want.y < fl) want.y = fl;
      cam.position.lerpVectors(this.camFrom, want, Math.min(1, this.t * 2.2)); cam.lookAt(c.x, c.y + sz * 0.45, c.z);
      if (this.t >= this.dur) this.next();
    },
    end() {
      this.on = false; G.DEBUG.passive = this.prevPassive; G.Cutscene.ov().className = ''; if (G.mode !== 'cutscene') document.body.classList.remove('cinema'); const c = $('cineCap'); c.classList.remove('on'); c._t = null;
      const d = this.done; this.done = null; if (d) d();
    },
    // a line during play: a small see-through thought bubble over the speaker's head, so it never blocks the fight
    say(who, text, dur = 3.6, anchor) {
      if (!anchor) anchor = who === 'Santa' ? G.player : who === 'Easter Bunny' ? G.director.enemies.find((e) => e.type.king && e.active) : null;
      if (!anchor) { const el = $('sayCap'); if (!el) return; el.innerHTML = `<b>${esc(who)}</b>${esc(text)}`; el.classList.add('on'); clearTimeout(el._h); el._h = setTimeout(() => el.classList.remove('on'), dur * 1000); return; }
      this.bubbles = this.bubbles || [];
      let b = this.bubbles.find((x) => x.anchor === anchor) || this.bubbles.find((x) => x.t <= 0);
      if (!b) { if (this.bubbles.length >= 4) b = this.bubbles[0]; else { const el = document.createElement('div'); el.className = 'bub'; document.body.appendChild(el); b = { el }; this.bubbles.push(b); } }
      b.anchor = anchor; b.t = dur; b.el.className = 'bub' + (who === 'Santa' ? ' santa' : who === 'Easter Bunny' ? ' bunny' : ''); b.el.innerHTML = `<span>${esc(text)}</span><i></i><i></i>`;
    },
    bubbleTick(rdt) {
      if (!this.bubbles) return; const cam = G.camera, W = innerWidth, H = innerHeight;
      for (const b of this.bubbles) {
        b.t -= rdt; const a = b.anchor;
        if (b.t <= 0 || !a || (a !== G.player && a.active === false) || this.on || G.mode !== 'game') { b.el.style.opacity = 0; continue; }
        const c = a.center || a.pos, h = a === G.player ? 1.25 : (a.size || 1) * 1.2 + 0.4;
        t1.set(c.x, c.y + h, c.z).project(cam); if (t1.z > 1) { b.el.style.opacity = 0; continue; }
        const x = G.clamp((t1.x * 0.5 + 0.5) * W, 90, W - 90), y = G.clamp((-t1.y * 0.5 + 0.5) * H, 70, H - 40);
        b.el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-100%)`; b.el.style.opacity = Math.min(1, b.t * 2).toFixed(2);
      }
    },
  };

  // ------------------------------------------------------------------ the real Easter Bunny
  G.King = {
    build(e, scene) {
      const beam = (r, col, op) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; };
      e.laser = { outer: beam(0.16, 0xff1a0a, 0.55), core: beam(0.05, 0xfff0e0, 0.95), aim: beam(0.03, 0xff3020, 0.35), end: new V(), tick: 0 };
      const eyeMat = new THREE.SpriteMaterial({ map: G.director.tex.yellow, color: 0xff2010, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      e.eyes = [0, 1].map(() => { const s = new THREE.Sprite(eyeMat); s.scale.setScalar(0.35); s.visible = false; scene.add(s); return s; });
    },
    eyePos(e, out) {
      const g = e.gl; if (g && !e._head) g.obj.traverse((o) => { if (!e._head && !o.isMesh && /head/i.test(o.name) && !/end|top|nub/i.test(o.name)) e._head = o; });
      if (e._head) e._head.getWorldPosition(out); else out.copy(e.center).setY(e.center.y + 0.75 * e.size);
      return out.add(t3.set(Math.sin(e.yaw) * 0.35 * e.size, 0.12 * e.size, Math.cos(e.yaw) * 0.35 * e.size));
    },
    think(e, dt, p, pd) { // in the 'sky' state: pick the next move
      const k = e.hp / e.maxHp;
      if (!e.kingSummons) e.kingSummons = 0;
      if ((k < 0.66 && e.kingSummons === 0) || (k < 0.33 && e.kingSummons === 1)) { e.kingSummons++; e.setState('skySummon'); return true; }
      e.skyCD -= dt;
      if (e.skyCD <= 0 && pd < 40 && !G.DEBUG.passive && !G.locked) {
        const r = Math.random();
        if (r < 0.5) { e.setState('skyLaserP'); e.laser.end.copy(p.center); G.Audio.warn(); G.Talk.say('Easter Bunny', ['Pew pew! Laser eyes!', 'Hold still, I\'m aiming!', 'Eye-yi-yi-yi!', 'I paid extra for these!'][(Math.random() * 4) | 0], 1.6); return true; }
        if (r < 0.62 && G.director.enemies.filter((x) => x.active && x.alive).length < 6) { e.setState('skySummon'); return true; }
      }
      return false; // fall through to the normal swoop attack
    },
    state(e, dt, p, world) {
      const S = G.Poses, L = e.laser, T = e.type;
      const hold = () => { const tx = p.center.x - Math.sin(e.yaw) * 10, tz = p.center.z - Math.cos(e.yaw) * 10, ty = Math.max(p.center.y + 3, world.floorAt(tx, tz) + 4); e.mv.set((tx - e.pos.x) * 1.2, (ty - e.pos.y) * 1.2, (tz - e.pos.z) * 1.2); };
      switch (e.state) {
        case 'skyLaserP': { // eyes flare; a thin aiming line tracks Santa
          hold(); const eye = this.eyePos(e, t1); L.end.lerp(p.center, Math.min(1, dt * 5));
          this.drawBeam(L.aim, eye, L.end, 1); L.aim.visible = true; this.eyesOn(e, eye, 0.3 + e.st * 0.5);
          if (e.st > 1.1 * Math.max(0.6, G.director.teleMul())) { L.aim.visible = false; e.setState('skyLaserA'); G.Audio.boom(); G.camRig.shake(0.3); }
          return [S.TAUNT, 8];
        }
        case 'skyLaserA': { // the beam: sweeps after Santa, slower than he can fly
          e.mv.set(0, 0, 0); const eye = this.eyePos(e, t1);
          const to = t2.copy(p.center).sub(L.end), d = to.length(), sp = 7 + (1 - e.hp / e.maxHp) * 5; if (d > 0.01) L.end.addScaledVector(to, Math.min(1, (sp * dt) / d));
          // run the beam on past the target until it hits the ground
          const dir = t3.subVectors(L.end, eye).normalize(); let hit = L.end.clone(); for (let s = 0; s < 60; s += 1.5) { const q = eye.clone().addScaledVector(dir, s); if (q.y < world.floorAt(q.x, q.z)) { hit = q; break; } if (s > eye.distanceTo(L.end) + 30) { hit = q; break; } }
          this.drawBeam(L.outer, eye, hit, 1 + Math.sin(G.realNow * 40) * 0.15); this.drawBeam(L.core, eye, hit, 1); L.outer.visible = L.core.visible = true; this.eyesOn(e, eye, 0.9);
          if (Math.random() < dt * 30) { G.fx.sparks(hit, UP, 5, [1, 0.35, 0.15], 7); if (Math.random() < 0.3) G.Snow.crater(hit, 0.5, 0.5); }
          // burn: anywhere along the beam
          const ab = t2.subVectors(hit, eye), ap = t3.subVectors(p.center, eye), u = G.clamp(ap.dot(ab) / ab.lengthSq(), 0, 1), dist = ap.sub(ab.multiplyScalar(u)).length();
          L.tick -= dt; if (dist < 0.95 && L.tick <= 0) { L.tick = 0.22; p.takeHit(7, e.pos, 0.6); G.fx.flash(p.center, 1.5, [1, 0.3, 0.1], 0.1); }
          if (e.st > 1.9) { L.outer.visible = L.core.visible = false; e.setState('skyTired'); G.Talk.say('Santa', ['He\'s wheezing! Get him!', 'Lasers off — my turn!', 'Somebody\'s out of breath!'][(Math.random() * 3) | 0], 1.8); }
          return [S.TAUNT, 10];
        }
        case 'skyTired': { // worn out: sinks to Santa's height, wide open
          const ty = Math.max(p.center.y - 0.5, world.floorAt(e.pos.x, e.pos.z) + 1.2); e.mv.set(0, (ty - e.pos.y) * 1.5, 0); this.eyesOn(e, this.eyePos(e, t1), 0.15);
          if (e.st > 2.6) { e.setState('sky'); e.skyCD = G.rand(1, 2); }
          return [S.STUN, 6];
        }
        case 'skySummon': { // calls in his army
          hold(); this.eyesOn(e, this.eyePos(e, t1), 0.6);
          if (!e.summoned && e.st > 0.6) {
            e.summoned = true; const w = G.director.wave;
            G.director.spawnSet(['basic', 'ginger', 'ginger', w > 6 ? 'heavy' : 'basic', e.kingSummons >= 2 ? 'shadow' : 'defensive'], p.pos, 9, 16);
            G.fx.flash(e.center, 5, [0.7, 0.1, 1], 0.3); G.Audio.boom(); G.UI.toast('The Easter Bunny calls his army!', 'boom');
          }
          if (e.st > 1.6) { e.summoned = false; e.setState('sky'); e.skyCD = 1.5; }
          return [S.TAUNT, 8];
        }
      }
      return [S.HOVER, 10];
    },
    drawBeam(m, a, b, w) { const d = t2.subVectors(b, a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(w, l, w); m.quaternion.setFromUnitVectors(UP, d.normalize()); },
    eyesOn(e, eye, k) { const rx = Math.cos(e.yaw), rz = -Math.sin(e.yaw); e.eyes.forEach((s, i) => { s.visible = true; const sd = i ? 1 : -1; s.position.set(eye.x + rx * 0.14 * sd * e.size, eye.y, eye.z + rz * 0.14 * sd * e.size); s.scale.setScalar((0.25 + k * 0.7) * e.size * 0.5); s.material.opacity = 0.5 + k * 0.5; }); },
    receive(e, h) { // keeps going through hits while firing; stagger only when worn out or idle
      if (e.state === 'skyTalk') return 'blocked';
      if (['skyLaserP', 'skyLaserA', 'skySummon'].includes(e.state)) {
        e.hp -= h.dmg * 0.6 * (h.special ? 1.4 : 1); G.fx.sparks(e.center, h.dir, 10, [1, 0.3, 0.2], 7);
        if (e.hp <= 0) { this.off(e); e.flying = false; e.launch(h.dir, 6, 5); return 'ko'; }
        return 'hit';
      }
      return null;
    },
    off(e) { if (!e.laser) return; e.laser.outer.visible = e.laser.core.visible = e.laser.aim.visible = false; e.eyes.forEach((s) => (s.visible = false)); },
    tick(e) { if (e.type.king && (!e.active || !e.alive || !['skyLaserP', 'skyLaserA'].includes(e.state))) { if (e.laser) { e.laser.outer.visible = e.laser.core.visible = false; if (e.state !== 'skyLaserP') e.laser.aim.visible = false; } if (!e.active || !e.alive || e.state === 'sky' || e.state === 'skyHit') e.eyes.forEach((s) => (s.visible = false)); } },
  };

  // ------------------------------------------------------------------ waypoint beam + edge arrows
  G.Finder = {
    marks: [], way: null,
    init(scene) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 900, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.frustumCulled = false; m.visible = false; scene.add(m); this.beam = m;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(14, 0.5, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffe080, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
      ring.rotation.x = Math.PI / 2; ring.visible = false; scene.add(ring); this.ring = ring;
      const box = document.createElement('div'); box.id = 'finder'; document.body.appendChild(box); this.box = box;
    },
    setWay(w) { this.way = w; }, // { ax, az, name, color, r }
    mark(i, cls) { let m = this.marks[i]; if (!m) { m = document.createElement('div'); m.innerHTML = '<i></i><span></span>'; this.box.appendChild(m); this.marks[i] = m; } if (m._c !== cls) { m._c = cls; m.className = 'fm ' + cls; } m.hidden = false; return m; },
    place(m, pos, label, alwaysShow) {
      const cam = G.camera, v = t1.copy(pos).project(cam), W = innerWidth, H = innerHeight, mg = 46;
      let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H; const behind = v.z > 1;
      const on = !behind && x > mg && x < W - mg && y > mg && y < H - mg;
      if (on && !alwaysShow) { m.hidden = true; return; }
      if (behind) { x = W - x; y = H - y; if (Math.abs(x - W / 2) < 1 && Math.abs(y - H / 2) < 1) y = H; }
      let ang = 0;
      if (!on) { // pin to the screen edge, pointing toward it
        const cx = W / 2, cy = H / 2, dx = x - cx, dy = (behind ? Math.max(y, cy + 1) : y) - cy, sx = (W / 2 - mg) / Math.max(1e-3, Math.abs(dx)), sy = (H / 2 - mg) / Math.max(1e-3, Math.abs(dy)), s = Math.min(sx, sy);
        x = cx + dx * s; y = cy + dy * s; ang = Math.atan2(dy, dx); m.classList.add('edge');
      } else { m.classList.remove('edge'); ang = Math.PI / 2; }
      m.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; m.firstChild.style.transform = `rotate(${ang.toFixed(3)}rad)`;
      const sp = m.lastChild; if (sp._t !== label) { sp._t = label; sp.textContent = label; }
    },
    update() {
      const p = G.player, w = this.way, game = G.mode === 'game' && !G.Talk.on && !G.XRay.active && !G.paused;
      let n = 0;
      // the waypoint: a tall light beam plus an arrow
      if (w && game) {
        local(w.ax, w.az, t2); const fy = w.ay != null ? w.ay : G.world.floorAt(t2.x, t2.z); t2.y = fy;
        this.beam.visible = this.ring.visible = w.ay == null; this.beam.position.set(t2.x, fy + 450, t2.z); this.ring.position.set(t2.x, fy + 0.4, t2.z);
        this.beam.material.color.set(w.color || 0xffd060); this.ring.scale.setScalar((w.r || 14) / 14); this.ring.rotation.z += 0.01;
        const d = w.ay != null ? t2.distanceTo(p.pos) : Math.hypot(t2.x - p.pos.x, t2.z - p.pos.z);
        this.place(this.mark(n++, 'way'), t2.setY(fy + (w.ay != null ? 0 : 6)), `${w.name} · ${d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}`, d > 40);
      } else { this.beam.visible = this.ring.visible = false; }
      // enemies: the nearest few that are off screen or far away (bosses always)
      if (game) {
        const list = G.director.enemies.filter((e) => e.active && e.alive && e.state !== 'skyTalk').map((e) => ({ e, d: e.pos.distanceTo(p.pos) })).sort((a, b) => a.d - b.d);
        let shown = 0;
        for (const { e, d } of list) {
          const big = e.type.boss || e.type.dark || e.type.king || e.type.decoy;
          if (shown >= 5 && !big) continue;
          const m = this.mark(n++, big ? 'boss' : 'foe'); this.place(m, t2.copy(e.center).setY(e.center.y + e.size * 0.9), d > 30 ? `${Math.round(d)} m` : '', d > 60);
          if (!m.hidden) shown++;
        }
        const ig = G.Igloos.list.filter((g) => g.alive);
        for (const g of ig) { const d = g.pos.distanceTo(p.pos); if (d < 25) continue; const m = this.mark(n++, 'igloo'); this.place(m, t2.copy(g.pos).setY(g.pos.y + 3), `${Math.round(d)} m`, d > 80); }
      }
      for (let i = n; i < this.marks.length; i++) this.marks[i].hidden = true;
    },
  };

  // ------------------------------------------------------------------ Present Rush
  const WRAP = [[0xc8102e, 0xffd24a], [0x1d7a35, 0xd8202a], [0x2453b8, 0xf2f2f2], [0xf2f2f2, 0xd8202a], [0x7a2bb8, 0xffd24a]];
  function present(i, s = 1) {
    const [a, b] = WRAP[i % WRAP.length], g = new THREE.Group(), bx = new THREE.BoxGeometry(1, 1, 1);
    const m1 = new THREE.MeshStandardMaterial({ color: a, roughness: 0.5 }), m2 = new THREE.MeshStandardMaterial({ color: b, roughness: 0.3, metalness: 0.3, emissive: b, emissiveIntensity: 0.15 });
    const add = (mat, sx, sy, sz) => { const m = new THREE.Mesh(bx, mat); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); };
    add(m1, 1, 0.8, 1); add(m2, 1.03, 0.82, 0.18); add(m2, 0.18, 0.82, 1.03);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 6, 10), m2); bow.position.y = 0.48; bow.rotation.y = 0.6; g.add(bow);
    g.scale.setScalar(s); return g;
  }
  function house() {
    const g = new THREE.Group(), M = (c, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: e ? c : 0, emissiveIntensity: e });
    const body = new THREE.Mesh(new THREE.BoxGeometry(7, 4.5, 6), M(0x6b4226)); body.position.y = 2.25; g.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.4, 4), M(0xf4f8ff)); roof.position.y = 6.2; roof.rotation.y = Math.PI / 4; roof.scale.set(1.1, 1, 0.95); g.add(roof);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1), M(0x8b2b22)); ch.position.set(1.8, 6.6, 0.6); g.add(ch);
    const win = M(0xffc860, 1.2); for (const x of [-1.8, 1.8]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 0.1), win); w.position.set(x, 2.6, 3.02); g.add(w); }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.1), M(0x3a2214)); door.position.set(0, 1.1, 3.02); g.add(door);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.userData.win = win; g.userData.chim = ch; return g;
  }
  G.Bonus = {
    on: false,
    preview() { // set the pile down in front of Santa before anyone talks about it
      const p = G.player; this.build(); const fwd = t1.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
      this.pileA = [p.pos.x + fwd.x * 9 + G.origin.x, p.pos.z + fwd.z * 9 + G.origin.z]; this.previewed = true; this.pile.visible = true; local(this.pileA[0], this.pileA[1], t2); this.pile.position.set(t2.x, G.world.floorAt(t2.x, t2.z), t2.z);
      G.fx.snowBurst(this.pile.position, 1.2); G.Audio.chime && G.Audio.chime();
    },
    focus() { const P = this.pile; return P ? { pos: P.position, center: P.position.clone().setY(P.position.y + 1.2), size: 1.4, yaw: G.player.yaw + Math.PI, active: true } : null; },
    build() {
      if (this.pile) return; const sc = G.scene;
      this.pile = new THREE.Group(); for (let i = 0; i < 26; i++) { const g = present(i, G.rand(0.6, 1.2)); const a = Math.random() * 6.283, r = Math.random() * 2.4, h = Math.max(0, 2.6 - r) * G.rand(0.4, 1); g.position.set(Math.cos(a) * r, 0.35 + h, Math.sin(a) * r); g.rotation.set(G.rand(-0.3, 0.3), Math.random() * 6, G.rand(-0.3, 0.3)); this.pile.add(g); }
      sc.add(this.pile); this.held = present(1, 0.7); sc.add(this.held); this.house = house(); sc.add(this.house); this.pile.visible = this.held.visible = this.house.visible = false;
    },
    start(done) {
      const p = G.player, sc = G.scene; this.done = done; this.on = true; this.t = 60; this.n = 0; this.carry = false;
      this.build();
      if (!this.previewed) { const fwd = t1.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); this.pileA = [p.pos.x + fwd.x * 9 + G.origin.x, p.pos.z + fwd.z * 9 + G.origin.z]; }
      this.previewed = false;
      this.pile.visible = true; this.held.visible = false; this.house.visible = false; this.target = null;
      G.Finder.setWay({ ax: this.pileA[0], az: this.pileA[1], name: 'Present pile', color: 0x60ff90, r: 6 });
      $('bonusTitle').textContent = '🎁 Present Rush'; $('bonusLbl').textContent = 'Delivered'; $('bonus').hidden = false; this.hud();
      G.UI.toast('PRESENT RUSH! Grab presents and fly them to the kids\' houses', 'boom'); G.Audio.chime && G.Audio.chime(); G.Audio.counter && G.Audio.counter();
    },
    hud() { const s = Math.max(0, Math.ceil(this.t)); $('bonusT').textContent = `0:${String(s).padStart(2, '0')}`; $('bonusN').textContent = this.n; $('bonusHint').textContent = this.carry ? 'Fly it to the kid\'s house!' : 'Grab a present from the pile'; },
    update(dt) {
      if (!this.on) return;
      const p = G.player, w = G.world; this.t -= dt;
      local(this.pileA[0], this.pileA[1], t2); this.pile.position.set(t2.x, w.floorAt(t2.x, t2.z), t2.z);
      if (!this.carry) {
        if (Math.hypot(p.pos.x - t2.x, p.pos.z - t2.z) < 5 && p.pos.y - this.pile.position.y < 6) { // grab one
          this.carry = true; G.Audio.whoosh(0.6); G.Audio.chime && G.Audio.chime();
          const a = Math.random() * 6.283, r = G.rand(180, 460); let hx = this.pileA[0] + Math.cos(a) * r, hz = this.pileA[1] + Math.sin(a) * r;
          for (let k = 0; k < 8; k++) { local(hx, hz, t3); w.floorAt(t3.x, t3.z); if (!w.lastWater) break; hx = this.pileA[0] + Math.cos(a + k) * r; hz = this.pileA[1] + Math.sin(a + k) * r; }
          this.target = [hx, hz]; this.house.visible = true; this.house.userData.win.emissiveIntensity = 0.4;
          G.Finder.setWay({ ax: hx, az: hz, name: 'Kid\'s house', color: 0xffd060, r: 9 });
        }
      } else {
        local(this.target[0], this.target[1], t3); const fy = w.floorAt(t3.x, t3.z);
        this.house.position.set(t3.x, fy, t3.z); this.house.rotation.y = Math.atan2(this.pile.position.x - t3.x, this.pile.position.z - t3.z);
        const hd = Math.hypot(p.pos.x - t3.x, p.pos.z - t3.z);
        if (hd < 16 && p.pos.y - fy < 90) { // down the chimney!
          this.n++; this.carry = false; this.house.userData.win.emissiveIntensity = 2.4; const ch = this.house.userData.chim.getWorldPosition(new V());
          G.fx.sparks(ch.setY(ch.y + 1.5), UP, 30, [1, 0.85, 0.4], 9); G.fx.flash(ch, 4, [1, 0.9, 0.5], 0.25); G.Audio.counter && G.Audio.counter(); G.UI.toast(`Delivered! ×${this.n}`, 'big');
          G.Finder.setWay({ ax: this.pileA[0], az: this.pileA[1], name: 'Present pile', color: 0x60ff90, r: 6 });
          setTimeout(() => { if (!this.carry) this.house.visible = false; }, 1500);
        }
      }
      this.held.visible = this.carry;
      if (this.carry) { const f = t1.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); this.held.position.copy(p.center).addScaledVector(f, 0.55).add(t3.set(0, 0.35, 0)); this.held.rotation.y = p.yaw; }
      this.hud();
      if (this.t <= 0) this.finish();
    },
    finish() {
      this.on = false; const n = this.n, p = G.player;
      this.pile.visible = this.held.visible = this.house.visible = false; G.Finder.setWay(G.Story.on ? G.Story.way : null); $('bonus').hidden = true;
      // rewards: health per present, extra lives at 4 / 8 / 12, a full Naughty meter at 6, Peppermint Rush at 10
      const lines = []; const heal = Math.min(p.maxHp - p.hp, n * 12); if (heal > 0) { p.hp += heal; lines.push(`+${Math.round(heal)} health`); }
      const lives = (n >= 4) + (n >= 8) + (n >= 12); if (lives) { G.Lives.n = Math.min(6, G.Lives.n + lives); lines.push(`+${lives} ${lives > 1 ? 'lives' : 'life'}`); G.UI.lives(); }
      if (n >= 6) { p.combat.meter = Math.max(p.combat.meter, 1); lines.push('Naughty meter full'); }
      if (n >= 10) { G.Buffs.rush = 15; lines.push('Peppermint Rush'); }
      G.UI.toast(`${n} present${n === 1 ? '' : 's'} delivered!` + (lines.length ? ' ' + lines.join(' · ') : ''), 'boom');
      if (n > (G.SET.bestRush || 0)) { G.SET.bestRush = n; G.saveSettings && G.saveSettings(); }
      const d = this.done; this.done = null; setTimeout(() => d && d(), 2500);
    },
  };

  // ------------------------------------------------------------------ Sky Rings: fly a course of rings against the clock
  G.Rings = {
    on: false, list: [],
    start(done, count = 10) {
      const p = G.player, sc = G.scene; this.done = done; this.on = true; this.i = 0; this.n = count; this.t = 30; this.prev = p.pos.clone();
      if (!this.mat) { this.mat = new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }); this.geo = new THREE.TorusGeometry(7, 0.55, 10, 48); }
      for (const r of this.list) sc.remove(r.m); this.list = [];
      // a winding course that climbs and dives, starting just ahead of Santa
      let yaw = p.yaw, ax = p.pos.x + G.origin.x, az = p.pos.z + G.origin.z, y = p.pos.y;
      for (let k = 0; k < count; k++) {
        const step = k === 0 ? 45 : G.rand(70, 105); yaw += k === 0 ? 0 : G.rand(-0.7, 0.7);
        const nx = ax + Math.sin(yaw) * step, nz = az + Math.cos(yaw) * step; local(nx, nz, t1); const ground = G.world.floorAt(t1.x, t1.z);
        y = Math.max(ground + 18, G.clamp(y + G.rand(-25, 30), ground + 18, ground + 120));
        const m = new THREE.Mesh(this.geo, this.mat.clone()); m.frustumCulled = false; sc.add(m);
        const nrm = new V(Math.sin(yaw), 0, Math.cos(yaw)); m.quaternion.setFromUnitVectors(new V(0, 0, 1), nrm);
        this.list.push({ m, ax: nx, az: nz, y, nrm, done: false }); ax = nx; az = nz;
      }
      $('bonusTitle').textContent = '🎯 Sky Rings'; $('bonusLbl').textContent = 'Rings'; $('bonus').hidden = false; this.hud();
      G.UI.toast(p.mode === 'flight' ? 'SKY RINGS! Fly through every ring before time runs out' : 'SKY RINGS! Jump twice to fly — then thread every ring', 'boom'); G.Audio.chime && G.Audio.chime();
      this.aim();
    },
    aim() { const r = this.list[this.i]; G.Finder.setWay(r ? { ax: r.ax, az: r.az, ay: r.y, name: `Ring ${this.i + 1}/${this.n}` } : null); },
    hud() { const s = Math.max(0, Math.ceil(this.t)); $('bonusT').textContent = `0:${String(s).padStart(2, '0')}`; $('bonusN').textContent = `${this.i}/${this.n}`; $('bonusHint').textContent = 'Every ring adds 5 seconds'; },
    update(dt) {
      if (!this.on) return;
      const p = G.player; this.t -= dt;
      this.list.forEach((r, k) => { local(r.ax, r.az, t1); r.m.position.set(t1.x, r.y, t1.z); if (r.done) return;
        const next = k === this.i; r.m.material.opacity = next ? 0.7 + Math.sin(G.realNow * 8) * 0.25 : k === this.i + 1 ? 0.35 : 0.12; r.m.material.color.set(next ? 0xffe070 : 0xffb040); r.m.scale.setScalar(next ? 1 + Math.sin(G.realNow * 5) * 0.04 : 0.9); });
      // passing through: crossing the ring's plane inside its hoop (generous)
      const r = this.list[this.i];
      if (r) {
        local(r.ax, r.az, t1); t1.y = r.y;
        const a = t2.subVectors(this.prev, t1).dot(r.nrm), b = t3.subVectors(p.pos, t1).dot(r.nrm);
        if ((a <= 0 && b > 0) || (a >= 0 && b < 0) || p.pos.distanceTo(t1) < 4) {
          const u = Math.abs(a) / Math.max(1e-4, Math.abs(a) + Math.abs(b)), hit = this.prev.clone().lerp(p.pos, u);
          if (hit.distanceTo(t1) < 8.5) {
            r.done = true; r.m.visible = false; this.i++; this.t += 5; p.hp = Math.min(p.maxHp, p.hp + 8);
            G.fx.sparks(t1, r.nrm, 40, [1, 0.85, 0.35], 12); G.fx.flash(t1, 6, [1, 0.9, 0.5], 0.2); G.Audio.counter && G.Audio.counter(); G.Audio.whoosh(1);
            this.aim(); if (this.i >= this.n) return this.finish(true);
          }
        }
      }
      this.prev.copy(p.pos); this.hud();
      if (this.t <= 0) this.finish(false);
    },
    shift(dx, dz) { this.prev.x -= dx; this.prev.z -= dz; },
    finish(all) {
      this.on = false; const p = G.player, n = this.i; for (const r of this.list) r.m.visible = false; $('bonus').hidden = true; G.Finder.setWay(G.Story.on ? G.Story.way : null);
      const lines = [];
      if (all) { G.Lives.n = Math.min(6, G.Lives.n + 1); G.UI.lives(); p.combat.meter = Math.max(p.combat.meter, 1); lines.push('+1 life', 'Naughty meter full'); }
      else if (n >= 7) { G.Buffs.armor = 15; lines.push('Frost Armor'); }
      G.UI.toast(`${all ? 'ALL RINGS!' : `${n}/${this.n} rings`}` + (lines.length ? ' ' + lines.join(' · ') : ''), 'boom');
      const d = this.done; this.done = null; setTimeout(() => d && d(), 2200);
    },
  };

  // ------------------------------------------------------------------ campaign
  const PLACES = {
    vault: { name: 'The Old Vault', a: [0, 10] }, yard: { name: 'The Igloo Yard', a: [1400, -900] }, forest: { name: 'Candy Cane Forest', a: [-1800, 1300] },
    lake: { name: 'The Frozen Lake', a: [2600, 2200] }, warren: { name: 'The Bunny\'s Warren', a: [-900, -3000] }, city: { name: 'Christmas City', a: [1600, 1200] },
  };
  const ON = 'Santa', EB = 'Easter Bunny';
  const CH = [
    { title: 'Chapter 1 — Awakening', place: 'vault', level: 1, steps: [
      { talk: [{ who: ON, text: 'Hrrmph! How long was I in the freezer? My beard has frostbite on its frostbite.' }, { who: ON, text: 'And why does my workshop smell like… carrots?' }] },
      { wave: ['basic', 'basic', 'basic', 'basic'], say: [ON, 'Elves?! MY elves?! I gave you dental! Why are you punching me?!'] },
      { wave: ['basic', 'basic', 'ginger', 'basic', 'basic', 'ginger'], say: [ON, 'Fine! Coal for everyone! COAL! And also punches!'] },
      { spawn: 'decoy', as: 'decoy' },
      { talk: [{ who: EB, focus: 'decoy', text: 'Well, well! The Popsicle-sicle finally thawed out!' }, { who: EB, focus: 'decoy', text: 'I bewitched your elves with chocolate eggs. HOLLOW chocolate eggs, old man!' }, { who: ON, text: 'Hollow eggs?! You absolute MONSTER.' }] },
      { boss: 'decoy', add: ['basic', 'basic'] },
      { spawn: 'king', as: 'king' },
      { talk: [{ who: '???', focus: 'king', text: 'Ha-HA! You beat up Kevin!' }, { who: EB, focus: 'king', text: 'That wasn\'t the Easter Bunny. That was Kevin. Kevin was an intern. I am the REAL Easter Bunny!' }, { who: EB, focus: 'king', text: 'I already got rid of the new Santa. My army will handle you, Grandpa Snowcone!' }, { who: ON, text: 'Grandpa SNOWCONE?! Oh, you are SO on the list.' }, { who: EB, focus: 'king', text: 'Toodle-oo!' }] },
      { vanish: 'king' },
    ] },
    { title: 'Chapter 2 — The Bunny\'s Army', place: 'vault', level: 3, steps: [
      { wave: ['basic', 'basic', 'ginger', 'ginger', 'ginger', 'defensive', 'basic'], say: [ON, 'Elves, cookies, bunnies… it\'s like a bakery got angry.'] },
      { wave: ['heavy', 'basic', 'basic', 'ginger', 'ginger', 'ranged', 'defensive'], say: [ON, 'Is that rabbit wearing a tiny scarf? Adorable. Still punching it.'] },
      { wave: ['heavy', 'heavy', 'ginger', 'ginger', 'ranged', 'basic', 'basic', 'shadow'] },
      { talk: [{ who: ON, text: 'That\'s the last of them! …I think I pulled a muscle in my beard.' }, { who: ON, text: 'My flying is rustier than a sleigh bell in a car wash. Practice time!' }] },
      { rings: true },
      { talk: [{ who: ON, text: 'Elves hauling ice blocks east… either they\'re building something, or they REALLY love ice cubes.' }] },
    ] },
    { title: 'Chapter 3 — The Igloo Yard', place: 'yard', level: 4, steps: [
      { fly: true },
      { buildIgloos: 5 },
      { talk: [{ who: ON, focus: () => G.Story.igloo(0), text: 'Igloos! A whole neighborhood of them!' }, { who: ON, focus: () => G.Story.igloo(2), text: 'He\'s mass-producing henchmen like fruitcake in there!' }, { who: ON, focus: () => G.Story.igloo(4), text: 'And NOBODY wants that much fruitcake. Smash \'em!' }] },
      { igloos: 5, add: ['basic', 'basic', 'ginger', 'defensive'], say: [ON, 'Hah! Smashing igloos is better than a spa day!'] },
      { gifts: true },
      { talk: [{ who: ON, focus: () => G.Bonus.focus(), text: 'Presents! A whole pile the new Santa never got to deliver.' }, { who: ON, focus: () => G.Bonus.focus(), text: 'Nice kids get THESE. Naughty kids get coal. Grumpy old me gets… cardio.' }] },
      { bonus: true },
    ] },
    { title: 'Chapter 4 — Candy Cane Forest', place: 'forest', level: 6, steps: [
      { fly: true },
      { talk: [{ who: ON, text: 'A forest of candy canes. It\'s like walking through a dentist\'s nightmare.' }] },
      { wave: ['ginger', 'ginger', 'ginger', 'ginger', 'ranged', 'ranged', 'heavy', 'basic'], say: [ON, 'Not by the hair of my chinny-chin-chin! Wait, wrong story.'] },
      { wave: ['heavy', 'heavy', 'defensive', 'ranged', 'ginger', 'ginger', 'shadow'] },
      { talk: [{ who: EB, text: 'You like pets, old man? Say hi to Mister Fluffington!' }, { who: ON, text: 'That\'s not a Mister Fluffington, that\'s a Mister BUILDING!' }] },
      { boss: 'boss', add: ['basic', 'ginger'] },
      { talk: [{ who: ON, text: 'Big bunny, bigger fall. Somebody get that thing a carrot and a nap.' }, { who: ON, text: 'Ooh, the treetops! Perfect for stretching my sleigh-legs.' }] },
      { rings: true },
    ] },
    { title: 'Chapter 5 — The Frozen Lake', place: 'lake', level: 8, steps: [
      { fly: true },
      { spawn: 'king', as: 'king' },
      { talk: [{ who: EB, focus: 'king', text: 'I knew about you all along, Frosty Grandpa!' }, { who: EB, focus: 'king', text: 'So I made a backup plan. And a backup to the backup plan. And a snack.' }, { who: EB, focus: 'king', text: 'A clone grown from your beard clippings! Meet Evil You. He has a cooler jacket.' }, { who: ON, text: 'That jacket is NOT cooler!' }, { who: EB, focus: 'king', text: 'It\'s a little cooler. Byeee!' }] },
      { vanish: 'king' },
      { boss: 'dark', add: ['basic', 'basic', 'ginger', 'ginger'], say: [ON, 'Fighting yourself is weird. He even has my bad knee!'] },
      { talk: [{ who: ON, text: 'A copy of me with no heart and worse manners. He didn\'t even say please.' }, { who: ON, text: 'Now where\'s that cotton-tailed weasel hiding?' }] },
      { talk: [{ who: ON, text: 'Wait. Is that… the sound of tiny jet engines?' }, { who: EB, text: 'Fly, my little sky-thieves! Every present to the Bunny Burrow! Full throttle!' }, { who: ON, text: 'Elves. In JETS. With MY presents. Who gave them pilot licenses?!' }, { who: EB, text: 'Nobody! That\'s what makes it EXCITING!' }, { who: ON, text: 'Right. Nobody outflies Santa. Boost, punch, repeat!' }] },
      { chase: true, n: 6, time: 70 },
      { talk: [{ who: ON, text: 'Got the presents back! Now to get them to the kids. Sleigh, my old friend — we ride!' }, { who: EB, text: 'Jet squadron! Blast that flying furniture out of the sky!' }, { who: ON, text: 'FURNITURE?! This is a vintage 1843 Model-S Sleigh. It has a cup holder!' }] },
      { sleigh: true },
      { gifts: true },
      { talk: [{ who: ON, focus: () => G.Bonus.focus(), text: 'Ooh, MORE presents! Hang on, kids — Grandpa\'s coming!' }] },
      { bonus: true },
    ] },
    { title: 'Chapter 6 — The Warren', place: 'warren', level: 10, steps: [
      { fly: true },
      { wave: ['heavy', 'heavy', 'shadow', 'shadow', 'ginger', 'ginger', 'ranged', 'defensive', 'basic'], say: [ON, 'A secret lair full of bunnies. Shocking. Truly nobody saw this coming.'] },
      { spawn: 'king', as: 'king' },
      { talk: [{ who: EB, focus: 'king', text: 'UGH, fine! If you want something done right…' }, { who: EB, focus: 'king', text: '…you do it yourself! Behold my LASER EYES! I got them on sale!' }, { who: ON, text: 'Your name\'s at the very top of my list. In red. Underlined. TWICE.' }] },
      { boss: 'king', existing: true },
      { talk: [{ who: EB, text: 'Heh… heh… you may have won, Grandpa Snowcone…' }, { who: EB, text: '…but my thugs are already in the city. And they\'re RE-GIFTING!' }, { who: ON, text: 'Not on Christmas Eve, they\'re not! The CHILDREN!' }] },
    ] },
    { title: 'Chapter 7 — Christmas Eve in the City', place: 'city', level: 12, steps: [
      { fly: true },
      { talk: [{ who: ON, text: 'Lights, chimneys, carolers… and rabbits in hoodies. Christmas Eve is in trouble!' }, { who: ON, focus: () => G.Town.pileFocus(), text: 'Gifts are at my sleigh. Down the chimneys they go — and anyone who bothers these nice people gets a one-way ticket to Coal Town!' }] },
      { city: true },
      { ending: true },
    ] },
  ];
  const ENDING = [
    { who: '', text: 'The real Easter Bunny was defeated, and his chocolate spell melted away.' },
    { who: '', text: 'The elves woke up, remembered who they were, and apologized. Very, very awkwardly.' },
    { who: '', text: 'The old Santa took up the sleigh again. A little harder. A lot meaner. Slightly more cardio.' },
    { who: ON, text: 'Ho. Ho. HO! Christmas is back on the list!' },
  ];

  G.Story = {
    on: false, ents: {}, way: null, CH, PLACES,
    begin() {
      this.on = true; G.director.hold = true; this.ch = Math.min(G.SET.storyCh | 0, CH.length - 1); this.ents = {}; if (this.ch >= 6) { G.Town.build(); G.Town.peopleOn = true; }
      this.startChapter(this.ch, true);
    },
    startChapter(i, fresh) {
      const C = CH[i]; this.ch = i; this.step = -1; this.wait = null; this.obj(''); G.SET.storyCh = i; G.saveSettings && G.saveSettings();
      G.director.wave = C.level; G.Unlocks.reach(C.level);
      if (fresh && i > 0 && CH[i].steps[0].fly) { const prev = PLACES[CH[i - 1].place]; this.teleport(prev.a); } // continuing: start where the last chapter ended
      this.card(C.title); setTimeout(() => this.next(), 1800);
    },
    teleport(a) { const p = G.player; local(a[0], a[1], t1); p.pos.set(t1.x, G.world.floorAt(t1.x, t1.z), t1.z); p.vel.set(0, 0, 0); p.mode = 'ground'; G.camRig.inited = false; },
    card(t) { const el = $('chapter'); el.textContent = t; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); },
    obj(t) { const el = $('objective'); if (el._t !== t) { el._t = t; el.textContent = t || ''; el.hidden = !t; } },
    igloo(i) { const s = this.iglooSet || G.Igloos.list.filter((g) => g.alive); const g = s[i % Math.max(1, s.length)]; return g && g.alive ? { pos: g.pos, center: g.center, size: 1.8, yaw: Math.atan2(G.player.pos.x - g.pos.x, G.player.pos.z - g.pos.z), active: true } : null; },
    alive() { return G.director.enemies.filter((e) => e.active && e.alive && e.state !== 'skyTalk'); },
    next() {
      if (!this.on) return;
      const C = CH[this.ch]; this.step++;
      if (this.step >= C.steps.length) { if (this.ch + 1 < CH.length) return this.startChapter(this.ch + 1); return; }
      const s = C.steps[this.step], p = G.player, D = G.director;
      this.wait = null; this.obj('');
      if (s.say) G.Talk.say(s.say[0], s.say[1], 4.5);
      if (s.talk) return G.Talk.run(s.talk, () => this.next());
      if (s.fly) {
        const P = PLACES[C.place]; this.way = { ax: P.a[0], az: P.a[1], name: P.name, color: 0xffd060, r: 18 }; G.Finder.setWay(this.way);
        this.obj(`Fly to ${P.name}`); G.UI.toast(`Waypoint: ${P.name} — jump twice to fly!`, 'big');
        this.wait = () => { local(P.a[0], P.a[1], t1); return Math.hypot(p.pos.x - t1.x, p.pos.z - t1.z) < 40; };
        this.after = () => { this.way = null; G.Finder.setWay(null); G.UI.toast(P.name, 'big'); if (p.mode === 'flight') p.exitFlight && p.exitFlight(); };
        return;
      }
      if (s.wave) { D.spawnSet(s.wave, p.pos); this.wait = () => !this.alive().length; this.objLeft = 'Defeat the Bunny\'s henchmen'; return; }
      if (s.buildIgloos) { this.iglooSet = []; const I = G.Igloos; for (let k = 0; k < s.buildIgloos; k++) { const a = (k / s.buildIgloos) * 6.283 + 0.4, r = 26 + (k % 2) * 8, x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r; let slot = I.list.findIndex((g) => !g.alive); if (slot < 0) slot = I.list.length; const g = I.get(slot); g.spawn(x, z, p.pos.x, p.pos.z, 12 + C.level * 3); g.spawnT = 12; this.iglooSet.push(g); } return this.next(); } // built before the dialogue so the camera can show them
      if (s.igloos && this.iglooSet && this.iglooSet.some((g) => g.alive)) { this.iglooSet = null; if (s.add) D.spawnSet(s.add, p.pos); this.wait = () => !G.Igloos.aliveCount() && !this.alive().length; this.objLeft = 'Smash the igloos'; return; }
      if (s.igloos) {
        const I = G.Igloos; for (let k = 0; k < s.igloos; k++) { const a = (k / s.igloos) * 6.283 + 0.4, r = 26 + (k % 2) * 8, x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r; let slot = I.list.findIndex((g) => !g.alive); if (slot < 0) slot = I.list.length; I.get(slot).spawn(x, z, p.pos.x, p.pos.z, 12 + C.level * 3); }
        if (s.add) D.spawnSet(s.add, p.pos);
        this.wait = () => !I.aliveCount() && !this.alive().length; this.objLeft = 'Smash the igloos'; return;
      }
      if (s.spawn) {
        const fwd = t1.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)), x = p.pos.x + fwd.x * 12, z = p.pos.z + fwd.z * 12, fy = G.world.floorAt(x, z), e = D.get(s.spawn);
        if (s.spawn === 'king') { e.spawn(new V(x, fy + 6, z)); e.setState('skyTalk'); e.talkPos = new V(x, fy + 4.5, z); e.talkPose = G.Poses.TAUNT; e.flying = true; G.fx.flash(e.center, 6, [0.8, 0.1, 0.2], 0.35); G.Audio.boom(); }
        else { e.spawn(new V(x, fy, z)); e.setState('alert'); G.fx.snowBurst(e.pos, 1.5); G.camRig.shake(0.4); }
        e.yaw = Math.atan2(p.pos.x - x, p.pos.z - z); this.ents[s.as] = e; return this.next();
      }
      if (s.vanish) { const e = this.ents[s.vanish]; if (e) { G.fx.flash(e.center, 7, [0.8, 0.1, 0.2], 0.4); G.fx.sparks(e.center, UP, 40, [1, 0.2, 0.3], 10); G.Audio.whoosh(2); G.King.off(e); e.active = false; e.alive = false; e.rig.root.visible = false; if (e.glowLight) e.glowLight.intensity = 0; } return this.next(); }
      if (s.boss) {
        let b;
        if (s.existing && this.ents[s.boss]) { b = this.ents[s.boss]; b.setState('sky'); b.skyCD = 1.5; }
        else if (s.boss === 'decoy' && this.ents.decoy) b = this.ents.decoy;
        else b = D.spawnSet([s.boss], p.pos, 14, 20)[0];
        if (s.add) D.spawnSet(s.add, p.pos);
        this.ents.boss = b; this.wait = () => !b.alive && !this.alive().length; this.objLeft = `Defeat ${b.type.label}`; return;
      }
      if (s.gifts) { G.Bonus.preview(); return this.next(); }
      if (s.city) G.Town.build();
      if (s.bonus) { G.Bonus.start(() => this.next()); this.obj('Present Rush!'); return; }
      if (s.rings) { G.Rings.start(() => this.next()); this.obj('Sky Rings!'); return; }
      if (s.sleigh) { G.Sleigh.start(() => this.next(), { story: true, time: 85, jets: 4 }); this.obj('Fly the sleigh to the green beacon!'); return; }
      if (s.chase) { G.Chase.start(() => this.next(), { story: true, n: s.n || 6, time: s.time || 70 }); this.obj('Catch every jet elf!'); return; }
      if (s.city) { G.Talk.say(ON, 'Fun fact: I can smash buildings. Less fun fact: I should NOT smash the ones I\'m delivering to.', 5); G.Town.begin(() => this.next()); return; }
      if (s.ending) return this.ending();
      this.next();
    },
    update(dt) {
      if (this.roam) { const p = G.player; if (Math.hypot(p.pos.x + G.origin.x, p.pos.z + G.origin.z - 10) < 40) { this.roam = false; G.Finder.setWay(null); this.startEndless(); } }
      if (!this.on || G.Talk.on) return;
      if (this.wait) {
        if (this.objLeft) { const a = this.alive().length, ig = G.Igloos.aliveCount(); this.obj(`${this.objLeft}${ig ? ` · ${ig} igloo${ig > 1 ? 's' : ''}` : ''}${a ? ` · ${a} left` : ''}`); }
        if (this.wait()) { this.wait = null; this.objLeft = null; const a = this.after; this.after = null; if (a) a(); setTimeout(() => this.next(), 1400); }
      }
    },
    // lost all lives: back to the start of this chapter's fighting
    retry() {
      const C = CH[this.ch], first = C.steps[0].fly ? 1 : 0; this.wait = null; this.objLeft = null; G.Talk.on && G.Talk.end();
      if (C.place !== 'vault' || this.ch > 0) this.teleport(PLACES[C.place].a);
      if (G.Town.on) { G.Town.on = false; G.Town.done = null; }
      this.step = first - 1; G.UI.toast(`${C.title} — try again!`, 'big'); setTimeout(() => this.next(), 1500);
    },
    startEndless() { // after the story: the North Pole, wave after wave, harder every time
      G.playMode = 'endless'; G.director.wave = 0; G.director.hold = false; G.director.waveT = 0; G.Unlocks.reach(99);
      G.UI.toast('ENDLESS WAVES — the Bunny\'s leftovers just keep coming. How long can you last?', 'boom');
    },
    ending() {
      const k = this.ents.king; if (k) G.King.off(k);
      G.Talk.run(ENDING, () => {
        $('cineTitle').textContent = 'The End'; $('cineTitle').classList.add('on'); setTimeout(() => { $('cineTitle').classList.remove('on'); $('cineTitle').textContent = 'Santa\'s Slay'; }, 4000);
        G.SET.storyDone = true; G.SET.storyCh = 0; G.saveSettings && G.saveSettings();
        this.on = false; this.obj(''); this.roam = true;
        setTimeout(() => { G.UI.toast('The city is yours to fly around. When you\'re ready, fly home to the North Pole for Endless Waves.', 'boom'); G.Finder.setWay({ ax: 0, az: 10, name: 'North Pole — Endless Waves', color: 0x9ad0ff, r: 18 }); }, 4500);
      });
    },
  };
})();
