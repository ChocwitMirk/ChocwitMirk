// X-ray moments (Mortal Kombat style): on a rare brutal hit, time stops, the world goes dark blue, and we see the bones
// inside the victim — skull, ribcage or spine — crack and split, before the hit plays out. Rare by design: usually once
// a run (guaranteed by wave 8), a second only if you're playing really well.
(function () {
  const V = THREE.Vector3, UP = new V(0, 1, 0), t1 = new V();
  const NAMES = { skull: ['Skull Crusher!', 'Cranium Cracker!', 'Nutcracker!'], ribs: ['Rib Breaker!', 'Sternum Smasher!', 'Candy Cage Crunch!'], spine: ['Spine Snapper!', 'Backbreaker!', 'Silent Night, Broken Spine!'] };

  const BONE_V = `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const BONE_F = `uniform float uA; uniform float uOutPow; uniform vec3 uCol; varying vec3 vN; varying vec3 vV;
void main(){ float fr = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  vec3 c = mix(uCol * 0.55, vec3(0.85, 0.95, 1.0), pow(fr, 1.5)) + vec3(0.25, 0.4, 0.55) * pow(fr, 4.0);
  gl_FragColor = vec4(pow(c, vec3(uOutPow)), uA * (0.55 + 0.45 * fr)); }`;
  const SHADE_V = `void main(){ gl_Position = vec4(position.xy, 0.999, 1.0); }`;
  const SHADE_F = `uniform float uA; uniform vec2 uRes; void main(){ vec2 p = gl_FragCoord.xy / uRes - 0.5; float v = smoothstep(0.75, 0.1, length(p));
  gl_FragColor = vec4(mix(vec3(0.0, 0.01, 0.03), vec3(0.03, 0.09, 0.16), v), uA * 0.93); }`;

  G.XRay = {
    active: false, run: 0, last: -999, always: false,
    init(scene) {
      this.scene = scene;
      this.U = { uA: { value: 0 }, uOutPow: G.U.uOutPow, uCol: { value: new THREE.Color(0.75, 0.85, 0.95) } };
      this.boneMat = new THREE.ShaderMaterial({ vertexShader: BONE_V, fragmentShader: BONE_F, uniforms: this.U, transparent: true, depthTest: false, depthWrite: false });
      this.holeMat = new THREE.MeshBasicMaterial({ color: 0x02060c, transparent: true, depthTest: false, depthWrite: false });
      this.crackMat = new THREE.MeshBasicMaterial({ color: 0x0a0002, transparent: true, depthTest: false, depthWrite: false });
      this.bloodMat = new THREE.MeshBasicMaterial({ color: 0xb00010, transparent: true, depthTest: false, depthWrite: false });
      this.SU = { uA: { value: 0 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) } };
      const shade = this.shade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: SHADE_V, fragmentShader: SHADE_F, uniforms: this.SU, transparent: true, depthTest: false, depthWrite: false }));
      shade.frustumCulled = false; shade.renderOrder = 900; shade.visible = false; scene.add(shade);
      this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
      const cap = document.createElement('div'); cap.id = 'xrayCap'; document.body.appendChild(cap); this.cap = cap;
    },
    // ---------------------------------------------------------------- rarity
    tryFor(kind, e) {
      if (!this.boneMat || this.active || !e || e.isIgloo || G.mode !== 'game' || (e.type && e.type.king) || G.Bonus.on) return false;
      if (!this.always) {
        const w = G.director.wave, combo = G.player.combat.combo || 0;
        if (this.run >= 2 || G.realNow - this.last < 120) return false;
        let p = 0;
        if (this.run === 0) p = w >= 8 ? 1 : w >= 3 ? 0.1 : 0; // first one: a small chance from wave 3, guaranteed by wave 8
        else p = combo >= 30 || w >= 15 ? 0.06 : 0; // second: only when you're tearing it up
        if (kind === 'skull') p *= 1.6;
        if (Math.random() >= p) return false;
      }
      this.start(kind, e); return true;
    },
    // ---------------------------------------------------------------- bones
    part(geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.renderOrder = mat === this.boneMat ? 950 : 951; m.frustumCulled = false; (parent || this.group).add(m); return m; },
    build(kind, s) {
      const g = this.group; for (const c of g.children.slice()) g.remove(c);
      const B = this.boneMat, sph = new THREE.SphereGeometry(1, 20, 14), pieces = [];
      const half = (side) => new THREE.SphereGeometry(1, 18, 14, side > 0 ? 0 : Math.PI, Math.PI); // left / right hemisphere
      if (kind === 'skull') {
        for (const sd of [-1, 1]) { const h = new THREE.Group(); g.add(h); this.part(half(sd), B, 0, 0, 0, 0.12 * s, 0.13 * s, 0.135 * s, h);
          this.part(sph, this.holeMat, 0.042 * s * sd, 0.0, 0.112 * s, 0.032 * s, 0.028 * s, 0.012 * s, h);
          this.part(new THREE.BoxGeometry(1, 1, 1), B, 0.04 * s * sd, -0.1 * s, 0.05 * s, 0.07 * s, 0.04 * s, 0.1 * s, h); // jaw half
          pieces.push({ o: h, dir: new V(sd, 0.3, 0.2), spin: new V(0, 0, sd * 0.8) }); }
        this.part(sph, this.holeMat, 0, -0.04 * s, 0.125 * s, 0.014 * s, 0.022 * s, 0.01 * s);
        for (let i = 0; i < 6; i++) this.part(new THREE.BoxGeometry(1, 1, 1), B, (i - 2.5) * 0.017 * s, -0.075 * s, 0.11 * s, 0.012 * s, 0.018 * s, 0.01 * s);
        this.cracks = this.crackLines(s, [[0, 0.13, 0.04], [0.01, 0.08, 0.11], [-0.012, 0.03, 0.13], [0.008, -0.02, 0.13]]);
      } else if (kind === 'ribs') {
        for (let i = 0; i < 7; i++) this.part(new THREE.CylinderGeometry(1, 1, 1, 10), B, 0, (i - 3) * 0.06 * s, -0.08 * s, 0.025 * s, 0.045 * s, 0.025 * s);
        this.part(new THREE.BoxGeometry(1, 1, 1), B, 0, 0.02 * s, 0.11 * s, 0.035 * s, 0.24 * s, 0.015 * s); // sternum
        for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) {
          const r = (0.13 + 0.012 * (2 - Math.abs(i - 2))) * s, y = (0.12 - i * 0.055) * s;
          const rib = new THREE.Group(); rib.position.set(0, y, -0.02 * s); rib.rotation.set(0.25, sd > 0 ? 0 : Math.PI, 0); g.add(rib);
          for (const seg of [0, 1]) { const m = this.part(new THREE.TorusGeometry(r, 0.011 * s, 6, 12, Math.PI * 0.45), B, 0, 0, 0, 1, 1, 1, rib); m.rotation.set(Math.PI / 2, 0, -Math.PI / 2 + seg * Math.PI * 0.45);
            if (sd > 0 && i >= 1 && i <= 3) pieces.push({ o: m, dir: new V(seg ? 0.6 : 1, (Math.random() - 0.5) * 0.6, seg ? 1 : 0.4), spin: new V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(3) }); }
        }
        this.cracks = this.crackLines(s, [[0.1, 0.05, 0.09], [0.12, -0.02, 0.07], [0.11, -0.08, 0.06]]);
      } else { // spine + pelvis
        for (let i = 0; i < 9; i++) { const m = this.part(new THREE.CylinderGeometry(1, 1.1, 1, 10), B, 0, (i - 4) * 0.055 * s, 0, 0.035 * s, 0.04 * s, 0.032 * s);
          this.part(new THREE.BoxGeometry(1, 1, 1), B, 0, (i - 4) * 0.055 * s, -0.05 * s, 0.012 * s, 0.03 * s, 0.04 * s); // spinous process
          if (i === 4 || i === 5) pieces.push({ o: m, dir: new V(i === 4 ? 1 : -1, i === 4 ? 0.5 : -0.5, 0.3), spin: new V(1.5, 0.5, i === 4 ? 2 : -2) }); }
        this.part(new THREE.TorusGeometry(0.1 * s, 0.03 * s, 8, 16), B, 0, -0.28 * s, 0, 1.2, 0.8, 1).rotation.x = Math.PI / 2;
        this.cracks = this.crackLines(s, [[0.03, 0.01, 0.03], [-0.03, -0.03, 0.03]]);
      }
      return pieces;
    },
    crackLines(s, pts) { // jagged dark lines that appear at the moment of impact
      const out = []; const geo = new THREE.BoxGeometry(1, 1, 1);
      for (const [x, y, z] of pts) { let px = x * s, py = y * s; for (let k = 0; k < 3; k++) { const nx = px + (Math.random() - 0.5) * 0.05 * s, ny = py - 0.03 * s; const m = this.part(geo, this.crackMat, (px + nx) / 2, (py + ny) / 2, z * s + 0.005, 0.005 * s, Math.hypot(nx - px, ny - py), 0.004 * s); m.rotation.z = Math.atan2(nx - px, -(ny - py)); m.visible = false; out.push(m); px = nx; py = ny; } }
      return out;
    },
    // ---------------------------------------------------------------- the moment
    start(kind, e) {
      this.active = true; this.t = 0; this.kind = kind; this.e = e; this.run++; this.last = G.realNow; this.hit = false;
      const s = Math.max(0.8, e.size || 1) * 1.25;
      // where: the head for skulls, the chest for ribs, the middle for spines
      const g = e.gl, hb = g && g.map && g.map.find((x) => x.j === G.J.head);
      const at = kind === 'skull' ? (hb ? hb.bone.getWorldPosition(new V()).add(new V(0, 0.08 * s, 0)) : e.center.clone().add(new V(0, 0.55 * e.size, 0)))
        : kind === 'ribs' ? e.center.clone().add(new V(0, 0.2 * e.size, 0)) : e.center.clone();
      this.at = at; this.yaw = Math.atan2(G.player.pos.x - e.pos.x, G.player.pos.z - e.pos.z); // bones face Santa
      this.pieces = this.build(kind, s); this.size = s;
      this.group.position.copy(at); this.group.rotation.set(0, this.yaw, 0); this.group.visible = true; this.shade.visible = true;
      this.blood = [];
      this.SU.uRes.value.set(G.renderer.domElement.width, G.renderer.domElement.height);
      this.camFrom = G.camera.position.clone();
      this.cap.textContent = NAMES[kind][(Math.random() * 3) | 0]; this.cap.className = '';
      G.Audio.whoosh(1.6); G.camRig.zoomFx = 1;
    },
    // called each frame (real time) after the normal camera update
    update(rdt) {
      if (!this.active) return;
      const t = (this.t += rdt), U = this.U, s = this.size, cam = G.camera;
      const IMPACT = 0.5, END = 1.65;
      const fadeIn = G.clamp(t / 0.15, 0, 1), fadeOut = 1 - G.clamp((t - END + 0.3) / 0.3, 0, 1), a = Math.min(fadeIn, fadeOut);
      U.uA.value = a; this.SU.uA.value = a;
      // camera: swing in close, slowly orbit the bones
      const ang = this.yaw + 0.5 - t * 0.35, r = 0.75 * s + 0.35, want = t1.set(this.at.x + Math.sin(ang) * r, this.at.y + 0.08 * s, this.at.z + Math.cos(ang) * r);
      cam.position.lerpVectors(this.camFrom, want, Math.min(1, t / 0.2) * fadeOut); cam.lookAt(this.at);
      // the rumble before the break, then the crack
      if (t < IMPACT) { const k = t / IMPACT; this.group.position.copy(this.at).add(t1.set((Math.random() - 0.5) * 0.004 * k * s, 0, (Math.random() - 0.5) * 0.004 * k * s)); }
      else if (!this.hit) {
        this.hit = true; this.group.position.copy(this.at);
        for (const c of this.cracks) c.visible = true;
        document.getElementById('flash').style.opacity = 0.75; this.cap.className = 'on';
        G.Audio.punch(3); G.Audio.impact(1.3); G.Audio.bodyFall && G.Audio.bodyFall(true); G.camRig.shake(0.5);
        for (let i = 0; i < 16; i++) { // blood mist bursting through the crack, drawn on top like the bones
          const m = new THREE.Mesh(this.dropGeo || (this.dropGeo = new THREE.SphereGeometry(1, 6, 5)), this.bloodMat); m.renderOrder = 952; m.frustumCulled = false;
          m.scale.setScalar(G.rand(0.006, 0.018) * s); this.group.add(m); m.position.set(G.rand(-0.03, 0.03) * s, G.rand(-0.03, 0.05) * s, 0.1 * s);
          this.blood.push({ m, v: new V(G.rand(-0.4, 0.4), G.rand(-0.1, 0.5), G.rand(0.2, 0.7)).multiplyScalar(s) });
        }
      } else { // pieces drift apart in slow motion
        const k = rdt * 0.35;
        for (const p of this.pieces) { p.o.position.addScaledVector(p.dir, k * 0.12 * s); p.o.rotation.x += p.spin.x * k; p.o.rotation.y += p.spin.y * k; p.o.rotation.z += p.spin.z * k; }
        for (const b of this.blood) { b.m.position.addScaledVector(b.v, k); b.v.y -= k * 0.6 * s; }
      }
      this.bloodMat.opacity = this.crackMat.opacity = this.holeMat.opacity = a;
      if (t >= END) this.end();
    },
    end() {
      this.active = false; this.group.visible = false; this.shade.visible = false; this.cap.className = 'out';
      G.camRig.zoomFx = 0.6; G.slowmo(0.25, 0.6);
    },
  };
})();
