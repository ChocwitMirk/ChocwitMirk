// The arena around Santa's clearing: festive set dressing (North Pole marker, decorated tree, candy canes, lanterns,
// snowmen, ice rocks, a frozen pond, aurora), elf igloos that keep spawning elves until you smash them, and power-ups.
(function () {
  const V = THREE.Vector3, N = G.noise;
  const tH = (x, z) => Math.max(0, N.terrainH(x, z)); // absolute ground height
  const rnd = (() => { let s = 1337; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const tv = new V(), tv2 = new V(), tv3 = new V(), tq = new THREE.Quaternion();

  // merge geometries (position/normal/uv + colour), each transformed by its matrix
  function merge(list) {
    const P = [], Nn = [], U = [], C = [];
    for (const { geo, m, color } of list) {
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()); if (m) g.applyMatrix4(m);
      const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv ? g.attributes.uv.array : null;
      for (let i = 0; i < p.length; i++) { P.push(p[i]); Nn.push(n[i]); }
      for (let i = 0; i < p.length / 3; i++) { U.push(uv ? uv[i * 2] : 0, uv ? uv[i * 2 + 1] : 0); C.push(color[0], color[1], color[2]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
  }
  const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(s, s, s));
  const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t; };
  const stripeTex = () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fbf8f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8101e'; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 16, h); g.lineTo(i * 32 + 16 + h, 0); g.lineTo(i * 32 + h, 0); g.fill(); } });
  const glowTex = (() => { let t = null; return () => t || (t = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })); })();
  const halo = (color, size, op = 0.8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; };

  // ------------------------------------------------------------------ set dressing
  G.Decor = {
    spots: [], snowmen: [], // spots: [x, z, r] kept clear for igloos
    build(scene) {
      const grp = (this.group = new THREE.Group()); scene.add(grp); this.rebase();
      const put = (o, x, z, yOff = 0, ry = 0) => { o.position.set(x, tH(x, z) + yOff, z); o.rotation.y = ry; grp.add(o); return o; };
      const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
      const std = (o) => new THREE.MeshStandardMaterial(o);
      const stripes = stripeTex();

      // North Pole marker
      { const g = new THREE.Group(); const t = stripeTex(); t.repeat.set(2, 8);
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 9, 24), std({ map: t, roughness: 0.35 })));
        g.children[0].position.y = 4.5;
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 16), std({ color: 0xffc94d, metalness: 1, roughness: 0.18, emissive: 0x4a3000 })); ball.position.y = 9.6; g.add(ball);
        const sign = std({ color: 0x7a4a26, roughness: 0.8 });
        for (const [y, ry, w] of [[6.6, 0.5, 2.6], [5.7, -0.9, 2.2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.12), sign); b.position.set(Math.cos(ry) * w * 0.45, y, -Math.sin(ry) * w * 0.45); b.rotation.y = ry; g.add(b); }
        shadow(put(g, 0, -64)); this.spots.push([0, -64, 6]); }

      // the big decorated tree
      { const g = new THREE.Group(), x = -34, z = -58, needles = std({ color: 0x1d5a35, roughness: 0.9 }), snow = std({ color: 0xf4f7fb, roughness: 0.7 });
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 2, 10), std({ color: 0x4a2f1c, roughness: 0.9 })));
        [[7.5, 5.2, 4], [6.2, 4.2, 7], [4.8, 3.2, 9.8], [3.4, 2.2, 12.4]].forEach(([h, r, y]) => {
          const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18), needles); c.position.y = y - 1.4; g.add(c);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, h * 0.45, 18), snow); cap.position.y = y - 1.4 + h * 0.32; g.add(cap);
        });
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), std({ color: 0xffd25a, emissive: 0xffb020, emissiveIntensity: 2.2, metalness: 0.6, roughness: 0.3 }));
        star.position.y = 14.4; star.scale.set(1, 1.4, 0.4); g.add(star); this.star = star;
        const sh = halo(0xffd27a, 7, 0.7); sh.position.y = 14.4; g.add(sh);
        // ornaments + fairy lights
        const orn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 12, 8), std({ roughness: 0.15, metalness: 0.7 }), 60), bulbs = [];
        const cols = [0xd61f2b, 0xffc94d, 0x2f6fe0, 0xf2f2f2], col = new THREE.Color(), m = new THREE.Matrix4();
        for (let i = 0; i < 60; i++) { const y = 1.2 + rnd() * 11.5, rr = (1 - (y - 1) / 13.5) * 4.9 + 0.1, a = rnd() * 6.283; m.makeTranslation(Math.cos(a) * rr, y, Math.sin(a) * rr); orn.setMatrixAt(i, m); orn.setColorAt(i, col.set(cols[i % 4])); }
        g.add(orn);
        const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.5 }), 120);
        for (let i = 0; i < 120; i++) { const k = i / 120, y = 1.3 + k * 11.8, rr = (1 - (y - 1) / 13.5) * 5.1 + 0.15, a = k * 6.283 * 7; m.makeTranslation(Math.cos(a) * rr, y, Math.sin(a) * rr); lights.setMatrixAt(i, m); lights.setColorAt(i, col.setHSL([0, 0.12, 0.33, 0.55][i % 4], 1, 0.6)); bulbs.push(i); }
        g.add(lights); this.fairy = lights;
        shadow(put(g, x, z)); this.spots.push([x, z, 7]); }

      // candy canes ringing the clearing
      { const t = stripeTex(); t.repeat.set(1, 4);
        const geo = merge([{ geo: new THREE.CylinderGeometry(0.14, 0.14, 3.2, 12), m: M4(0, 1.6, 0), color: [1, 1, 1] }, { geo: new THREE.TorusGeometry(0.5, 0.14, 10, 18, Math.PI), m: M4(-0.5, 3.2, 0), color: [1, 1, 1] }]);
        const n = 26, im = new THREE.InstancedMesh(geo, std({ map: t, roughness: 0.3 }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion();
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + 0.06, r = 60 + (i % 2) * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; m.compose(new V(x, tH(x, z) - 0.2, z), q.setFromAxisAngle(new V(0, 1, 0), -a + Math.PI / 2), new V(1, 1, 1)); im.setMatrixAt(i, m); (this.canes || (this.canes = [])).push({ x, z, m: m.clone(), taken: 0 }); }
        im.castShadow = true; im.receiveShadow = true; grp.add(im); this.caneIM = im; }

      // lantern posts: warm pools of light around the fighting ring
      { this.lanterns = [];
        const post = std({ color: 0x1b1d22, roughness: 0.5, metalness: 0.6 }), glass = std({ color: 0xffd59a, emissive: 0xffa53a, emissiveIntensity: 2.6, roughness: 0.2 });
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * 6.283 + 0.3, r = 47, x = Math.cos(a) * r, z = Math.sin(a) * r, g = new THREE.Group();
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.6, 8), post); p.position.y = 1.8; g.add(p);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.7), post); arm.position.set(0, 3.5, 0.3); g.add(arm);
          const l = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.5, 0.38), glass); l.position.set(0, 3.15, 0.62); g.add(l);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.25, 4), post); cap.position.set(0, 3.52, 0.62); cap.rotation.y = Math.PI / 4; g.add(cap);
          const h = halo(0xffb560, 3.4, 0.55); h.position.set(0, 3.15, 0.62); g.add(h); this.lanterns.push({ h, l, ph: rnd() * 6 });
          shadow(put(g, x, z, 0, -a - Math.PI / 2)); this.spots.push([x, z, 2]);
        } }

      // snowmen
      { const snow = std({ color: 0xf6f8fb, roughness: 0.75 }), coal = std({ color: 0x111111, roughness: 0.6 }), carrot = std({ color: 0xff7a1a, roughness: 0.6 }), wood = std({ color: 0x5a3a22, roughness: 0.9 }), hat = std({ color: 0x15161a, roughness: 0.5 }), scarfs = [0xc8101e, 0x0f6b3a, 0x2f6fe0];
        for (let i = 0; i < 6; i++) {
          const a = i * 1.07 + 0.5, r = 34 + rnd() * 14, x = Math.cos(a) * r, z = Math.sin(a) * r, g = new THREE.Group(), s = 0.85 + rnd() * 0.4;
          [[0.95, 0.85], [0.68, 2.15], [0.48, 3.1]].forEach(([rr, y]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(rr, 20, 14), snow); b.position.y = y; g.add(b); });
          const nose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 10), carrot); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.1, 0.68); g.add(nose);
          for (const sx of [-0.17, 0.17]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), coal); e.position.set(sx, 3.25, 0.42); g.add(e); }
          for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), coal); b.position.set(0, 2.45 - k * 0.3, 0.66 - k * 0.02); g.add(b); }
          for (const sx of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.4, 6), wood); arm.position.set(sx * 1.05, 2.4, 0); arm.rotation.z = sx * -1.0; g.add(arm); }
          const sc = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 8, 20), std({ color: scarfs[i % 3], roughness: 0.8 })); sc.rotation.x = Math.PI / 2; sc.position.y = 2.68; g.add(sc);
          if (i % 2 === 0) { const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 18), hat), h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.55, 18), hat); h1.position.y = 3.5; h2.position.y = 3.78; g.add(h1, h2); }
          g.scale.setScalar(s); shadow(put(g, x, z, -0.1, Math.atan2(-x, -z))); this.spots.push([x, z, 2.5]);
          this.snowmen.push({ g, x, z, s, yaw: g.rotation.y, down: 0, fall: 0, axis: new V(), t: 0 });
        } }

      // ice rocks, snow-capped (normals pointing up get the snow)
      { const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position, c = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) { tv.fromBufferAttribute(p, i); tv.multiplyScalar(0.8 + N.hash(tv.x * 9 + 3, tv.z * 7 + tv.y * 5) * 0.4); p.setXYZ(i, tv.x, tv.y, tv.z); }
        geo.computeVertexNormals(); const nn = geo.attributes.normal;
        for (let i = 0; i < p.count; i++) { const k = G.clamp((nn.getY(i) - 0.35) * 3, 0, 1); c[i * 3] = G.lerp(0.62, 0.97, k); c[i * 3 + 1] = G.lerp(0.82, 0.98, k); c[i * 3 + 2] = G.lerp(0.95, 1, k); }
        geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
        const n = 46, im = new THREE.InstancedMesh(geo, std({ vertexColors: true, roughness: 0.22, metalness: 0.05 }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
        for (let i = 0; i < 400 && k < n; i++) {
          const a = rnd() * 6.283, r = 40 + rnd() * 130, x = Math.cos(a) * r, z = Math.sin(a) * r;
          if (this.spots.some(([sx, sz, sr]) => Math.hypot(sx - x, sz - z) < sr + 3)) continue;
          const s = 0.6 + rnd() * rnd() * 3.2; m.compose(new V(x, tH(x, z) - s * 0.3, z), q.setFromEuler(new THREE.Euler(rnd() * 0.5, rnd() * 6, rnd() * 0.5)), new V(s * (1 + rnd() * 0.6), s * 0.75, s)); im.setMatrixAt(k++, m);
        }
        im.count = k; im.castShadow = true; im.receiveShadow = true; grp.add(im); }

      // frozen pond hugging the ground
      { const cx = 74, cz = 38, R = 15, segs = 48, rings = 10, pos = [], idx = [];
        const b = tH(cx, cz);
        for (let i = 0; i <= rings; i++) for (let s = 0; s < (i ? segs : 1); s++) { const r = (i / rings) * R * (1 + 0.12 * Math.sin(s * 0.7)), a = (s / segs) * 6.283, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; pos.push(x, Math.max(tH(x, z), b - 0.3) + 0.06, z); }
        for (let s = 0; s < segs; s++) idx.push(0, 1 + ((s + 1) % segs), 1 + s);
        for (let i = 1; i < rings; i++) for (let s = 0; s < segs; s++) { const a = 1 + (i - 1) * segs + s, b2 = 1 + (i - 1) * segs + ((s + 1) % segs); idx.push(a, b2, a + segs, b2, b2 + segs, a + segs); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        const ice = new THREE.Mesh(g, std({ color: 0x9cc9e6, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.6 })); ice.receiveShadow = true; grp.add(ice); this.spots.push([cx, cz, R + 2]); }

      // aurora borealis: slow curtains of green and violet high in the northern sky
      { const geo = new THREE.PlaneGeometry(1, 1, 64, 1), mat = new THREE.ShaderMaterial({
          uniforms: { uTime: G.U.uTime, uOutPow: { value: G.SET.post ? 2.2 : 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
          vertexShader: `varying vec2 vUv; uniform float uTime; void main(){ vUv = uv; vec3 p = position; p.z += sin(uv.x*6.0 + uTime*0.15)*0.08 + sin(uv.x*13.0 - uTime*0.1)*0.03; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
          fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uOutPow;
            float h(float x){ return fract(sin(x*127.1)*43758.5); }
            float n(float x){ float i=floor(x), f=fract(x); return mix(h(i),h(i+1.0),f*f*(3.0-2.0*f)); }
            void main(){
              float rays = 0.55 + 0.45*n(vUv.x*90.0 + uTime*0.6) * n(vUv.x*23.0 - uTime*0.25);
              float band = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
              float edge = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
              vec3 col = mix(vec3(0.15,1.0,0.55), vec3(0.6,0.25,1.0), smoothstep(0.25, 0.95, vUv.y));
              float a = band * edge * rays * (0.6 + 0.4*sin(uTime*0.2 + vUv.x*4.0));
              gl_FragColor = vec4(pow(col * a * 0.55, vec3(uOutPow)), 1.0);
            }` });
        this.aurora = new THREE.Group(); this.auroraMat = mat;
        [[-0.3, 5200, 2600, 9000], [0.25, 6400, 3200, 11000], [0.05, 7600, 3900, 8000]].forEach(([yaw, d, y, w]) => {
          const m = new THREE.Mesh(geo, mat); m.scale.set(w, 2600, 1); m.position.set(Math.sin(yaw) * d, y, -Math.cos(yaw) * d); m.rotation.y = -yaw; m.frustumCulled = false; m.renderOrder = -1; this.aurora.add(m);
        });
        scene.add(this.aurora); }
    },
    rebase() { if (this.group) this.group.position.set(-G.origin.x, 0, -G.origin.z); },
    update(dt, cam) {
      if (!this.group) return;
      const t = G.now;
      if (this.aurora) { this.aurora.position.set(cam.position.x, 0, cam.position.z); if (this.auroraMat) this.auroraMat.uniforms.uOutPow.value = G.SET.post ? 2.2 : 1; }
      for (const L of this.lanterns || []) { const f = 0.85 + 0.15 * Math.sin(t * 9 + L.ph) * Math.sin(t * 4.3 + L.ph * 2); L.h.material.opacity = 0.5 * f; }
      if (this.star) this.star.rotation.y += dt * 0.8;
      // snowmen: Santa barrelling into one knocks it flat; it's rebuilt a while later
      const p = G.player, px = p.pos.x + G.origin.x, pz = p.pos.z + G.origin.z, sp = Math.hypot(p.vel.x, p.vel.z);
      for (const m of this.snowmen) {
        if (!m.down) {
          const dx = m.x - px, dz = m.z - pz, d = Math.hypot(dx, dz);
          if (d < 1.3 * m.s && p.pos.y < m.g.position.y + 3.5 && sp > 2.5) this.topple(m, dx || p.vel.x, dz || p.vel.z, sp);
          continue;
        }
        m.t += dt;
        if (m.t < 1.2) { // tip over, thud, settle with a small bounce
          const k = Math.min(1, m.t / 0.55), ang = (Math.PI / 2) * (k * k) - (m.t > 0.55 ? Math.sin(Math.min(1, (m.t - 0.55) / 0.5) * Math.PI) * 0.12 * Math.exp(-(m.t - 0.55) * 3) : 0);
          m.g.quaternion.setFromAxisAngle(m.axis, ang).multiply(tq.setFromAxisAngle(UPV, m.yaw));
          if (!m.thud && m.t > 0.55) { m.thud = true; const fx = m.x + m.dir.x * 2.3 * m.s - G.origin.x, fz = m.z + m.dir.z * 2.3 * m.s - G.origin.z; G.fx.snowBurst(tv.set(fx, G.world.floorAt(fx, fz), fz), 1.1); G.Audio.bodyFall(true); G.camRig.shake(0.12); }
        } else if (m.t > 40) { // rebuilt: pop back up
          const k = Math.min(1, (m.t - 40) / 0.5); if (k === 0 || !m.rebuilt) { m.rebuilt = true; m.g.quaternion.setFromAxisAngle(UPV, m.yaw); G.fx.snowBurst(tv.set(m.x - G.origin.x, m.g.position.y, m.z - G.origin.z), 0.6); }
          m.g.scale.setScalar(m.s * (k + Math.sin(k * Math.PI) * 0.15)); if (k >= 1) { m.down = 0; m.rebuilt = false; m.thud = false; m.g.scale.setScalar(m.s); }
        }
      }
    },
    topple(m, dx, dz, power = 4) {
      if (m.down) return; const l = Math.hypot(dx, dz) || 1; m.dir = new V(dx / l, 0, dz / l);
      m.axis.set(m.dir.z, 0, -m.dir.x).normalize(); m.down = 1; m.t = 0; m.thud = false;
      G.fx.snowBurst(tv.set(m.x - G.origin.x, m.g.position.y + 1, m.z - G.origin.z), 0.7); G.Audio.impact(0.3);
      if (power > 6 && G.player.combat) G.player.combat.addCombo(1, 'hit');
      if (!this.toldSnowman) { this.toldSnowman = true; G.UI.toast('Timber! Snowman down', 'hint'); }
    },
    blast(pos, r) { // shockwaves (local coords) bowl snowmen over and shake the trees
      G.world.disturb && G.world.disturb(pos, Math.max(10, r * 2.2), Math.min(2.5, 0.6 + r * 0.12));
      for (const m of this.snowmen) { if (m.down) continue; const dx = m.x - (pos.x + G.origin.x), dz = m.z - (pos.z + G.origin.z); if (Math.hypot(dx, dz) < r + 1) this.topple(m, dx, dz, 8); }
    },
  };

  // ------------------------------------------------------------------ elf igloos (spawners)
  // Elf igloos: built block by block (rows of ice bricks spiralling up to a snowy cap, an arched entrance tunnel,
  // a dark interior with an evil red glow). Bricks get knocked out as it takes damage and it bursts apart at the end.
  const IG = (() => {
    const R = 2.6, rows = 7, dLat = (Math.PI / 2 * 0.84) / rows, list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
    for (let i = 0; i < rows; i++) {
      const lat = (i + 0.5) * dLat, rr = R * Math.cos(lat), circ = 2 * Math.PI * rr, n = Math.max(6, Math.round(circ / 0.95)), w = (circ / n) * 0.93, h = R * dLat * 0.9;
      for (let k = 0; k < n; k++) {
        const th = ((k + (i % 2) * 0.5) / n) * Math.PI * 2, rel = Math.atan2(Math.sin(th), Math.cos(th));
        if (i < 3 && Math.abs(rel) < 0.5) continue; // the doorway
        e.set(-lat * 0.92, th, 0); q.setFromEuler(e);
        list.push({ p: new V(rr * Math.sin(th), R * Math.sin(lat) * 0.86, rr * Math.cos(th)), q: q.clone(), s: new V(w, h, 0.34), row: i });
      }
    }
    for (const z of [2.45, 3.12]) for (let k = 0; k < 5; k++) { // tunnel arches
      const ph = ((k + 0.5) / 5) * Math.PI; e.set(0, 0, ph - Math.PI / 2); q.setFromEuler(e);
      list.push({ p: new V(Math.cos(ph) * 1.08, Math.sin(ph) * 1.08 * 0.95, z), q: q.clone(), s: new V(0.66, 0.34, 0.64), row: -1 });
    }
    // which bricks hold each brick up: overlapping bricks in the row below (bricks with nothing under them fall)
    for (const b of list) { b.th = Math.atan2(b.p.x, b.p.z); b.rr = Math.hypot(b.p.x, b.p.z); }
    for (const b of list) {
      b.sup = []; if (b.row < 1) continue;
      list.forEach((o, j) => { if (o.row !== b.row - 1) return; let d = Math.abs(o.th - b.th); d = Math.min(d, 6.2832 - d); if (d < (b.s.x / b.rr + o.s.x / o.rr) * 0.5 * 0.95) b.sup.push(j); });
      if (!b.sup.length) list.forEach((o, j) => { if (o === b || o.row !== b.row) return; let d = Math.abs(o.th - b.th); d = Math.min(d, 6.2832 - d); if (d < (b.s.x / b.rr) * 1.2) b.sup.push(j); }); // over the doorway: held by its neighbours
    }
    return { R, rows, dLat, list };
  })();
  G.IG_LAYOUT = IG; let IGMAT = null;
  class Igloo {
    constructor(scene) {
      this.isIgloo = true; this.type = { name: 'igloo', label: 'Elf igloo' }; this.size = 2.6; this.state = 'idle'; this.sleeping = false; this.airborne = false; this.flying = false; this.juggle = false;
      this.pos = new V(); this.center = new V(); this.active = false; this.alive = false;
      IGMAT = IGMAT || {
        ice: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.02, envMapIntensity: 1.2 }),
        snow: new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.85 }),
        dark: new THREE.MeshBasicMaterial({ color: 0x05070d, side: THREE.BackSide }),
        door: new THREE.MeshBasicMaterial({ color: 0x0a0306 }),
        glow: new THREE.MeshBasicMaterial({ color: 0xff2a18, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
      };
      const g = (this.mesh = new THREE.Group()), L = IG.list, n = L.length;
      // a packed-snow footing that runs down into the slope, so the igloo never looks sunk in or perched on a hill
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 3.7, 4.2, 28, 1, true), IGMAT.snow); foot.position.y = -2.05; foot.receiveShadow = true; g.add(foot);
      const pad = new THREE.Mesh(new THREE.CircleGeometry(2.75, 28), IGMAT.snow); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.02; pad.receiveShadow = true; g.add(pad);
      const box = new THREE.BoxGeometry(1, 1, 1);
      this.blocks = new THREE.InstancedMesh(box, IGMAT.ice, n); this.blocks.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      const c = new THREE.Color(), mm = new THREE.Matrix4();
      for (let i = 0; i < n; i++) { const b = L[i]; mm.compose(b.p, b.q, b.s); this.blocks.setMatrixAt(i, mm); const v = 0.86 + Math.random() * 0.14; c.setRGB(v * 0.95, v * 0.98, v); this.blocks.setColorAt(i, c); }
      this.blocks.castShadow = true; this.blocks.receiveShadow = true; g.add(this.blocks);
      this.alive0 = new Uint8Array(n).fill(1);
      // snowy cap, a drift round the base, dark interior, the red glow deep inside
      const top = IG.rows * IG.dLat * 0.98, cap = new THREE.Mesh(new THREE.SphereGeometry(IG.R * 1.01, 24, 6, 0, Math.PI * 2, 0, Math.PI / 2 - top + 0.06), IGMAT.snow);
      cap.scale.y = 0.88; g.add(cap); this.cap = cap;
      const drift = new THREE.Mesh(new THREE.TorusGeometry(IG.R * 1.02, 0.42, 8, 36), IGMAT.snow); drift.rotation.x = Math.PI / 2; drift.scale.z = 0.45; drift.position.y = 0.02; g.add(drift);
      const back = new THREE.Mesh(new THREE.CircleGeometry(0.98, 18, 0, Math.PI), IGMAT.door); back.position.set(0, 0.01, 1.9); g.add(back);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(0.7, 18, 0, Math.PI), IGMAT.glow.clone()); gl.position.set(0, 0.02, 1.95); g.add(gl); this.glowMesh = gl;
      this.glow = halo(0xff2a18, 2.4, 0.35); this.glow.position.set(0, 0.55, 2.2); g.add(this.glow);
      g.traverse((o) => { if (o.isMesh && o !== back && o !== gl) { o.castShadow = true; o.receiveShadow = true; } });
      // health bar (only shown once it's been hit)
      const bg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x1a0204, transparent: true, opacity: 0.7, depthTest: false })); bg.scale.set(2.6, 0.24, 1); bg.position.y = 3.15; bg.renderOrder = 10;
      const fg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xff5040, depthTest: false })); fg.scale.set(2.5, 0.15, 1); fg.position.y = 3.15; fg.renderOrder = 11; fg.center.set(0, 0.5); fg.position.x = -1.25;
      g.add(bg, fg); this.bar = fg; this.barBg = bg;
      g.visible = false; scene.add(g);
    }
    spawn(x, z, faceX, faceZ, hp) {
      // sit on the highest ground under the footprint (the footing covers the downhill side)
      const W = G.world; let fl = W.terrainAt(x, z); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; fl = Math.max(fl, W.terrainAt(x + Math.cos(a) * 2.6, z + Math.sin(a) * 2.6)); }
      const L = IG.list, mm = new THREE.Matrix4();
      this.pos.set(x, fl, z); this.center.set(x, fl + 1.1, z); this.hp = this.maxHp = hp; this.alive = this.active = true; this.spawnT = 3 + Math.random() * 2; this.flashT = 0; this.shake = 0;
      for (let i = 0; i < L.length; i++) { this.alive0[i] = 1; mm.compose(L[i].p, L[i].q, L[i].s); this.blocks.setMatrixAt(i, mm); } this.blocks.instanceMatrix.needsUpdate = true; this.lost = 0;
      this.yaw = Math.atan2(faceX - x, faceZ - z); this.mesh.position.copy(this.pos); this.mesh.rotation.y = this.yaw; this.mesh.visible = true; this.mesh.scale.setScalar(0.01); this.grow = 0;
      this.bar.visible = this.barBg.visible = false; this.cap.visible = true;
      this.box = { x0: x + G.origin.x - 2.2, x1: x + G.origin.x + 2.2, z0: z + G.origin.z - 2.2, z1: z + G.origin.z + 2.2, top: fl + 2.1, base: fl - 1 }; G.Igloos.addBox(this.box);
      G.fx.snowBurst(this.pos, 1.4);
    }
    isThreat() { return false; }
    receiveHit(h) { this.damage(h.dmg * (h.special ? 3 : 1) * (G.Buffs.rush > 0 ? 1.5 : 1), h.dir); return this.alive ? 'hit' : 'ko'; }
    knockBlock(dir, force = 1) { // a brick pops out and tumbles away
      const L = IG.list, cand = []; for (let i = 0; i < L.length; i++) if (this.alive0[i] && L[i].row >= 1) cand.push(i);
      if (!cand.length) return; const i = cand[(Math.random() * cand.length) | 0], b = L[i]; this.alive0[i] = 0;
      const mm = new THREE.Matrix4().makeScale(0, 0, 0); this.blocks.setMatrixAt(i, mm); this.blocks.instanceMatrix.needsUpdate = true;
      this.mesh.updateMatrixWorld(true); const wp = b.p.clone().applyMatrix4(this.mesh.matrixWorld), out = wp.clone().sub(this.center).setY(0).normalize();
      G.Igloos.debris(wp, out.multiplyScalar(G.rand(3, 6) * force).add(dir ? tv.copy(dir).multiplyScalar(2) : tv.set(0, 0, 0)).setY(G.rand(3, 7) * force), b.s);
      G.fx.burstDust(wp, 8, 2.5, 0.5);
      this.settle();
    }
    settle() { // any brick left with nothing under it drops straight down (cascades upward row by row)
      const L = IG.list, mm = new THREE.Matrix4().makeScale(0, 0, 0); let any = false;
      for (let r = 1; r < IG.rows; r++) for (let i = 0; i < L.length; i++) {
        const b = L[i]; if (b.row !== r || !this.alive0[i] || !b.sup.length || b.sup.some((j) => this.alive0[j])) continue;
        this.alive0[i] = 0; this.blocks.setMatrixAt(i, mm); any = true;
        const wp = b.p.clone().applyMatrix4(this.mesh.matrixWorld), out = wp.clone().sub(this.center).setY(0).normalize();
        G.Igloos.debris(wp, out.multiplyScalar(G.rand(0.4, 1.4)).setY(G.rand(-1, 0.5)), b.s);
      }
      if (any) this.blocks.instanceMatrix.needsUpdate = true;
      // the snow cap goes once the top ring has mostly fallen
      if (this.cap.visible) { let top = 0, left = 0; L.forEach((b, i) => { if (b.row === IG.rows - 1) { top++; if (this.alive0[i]) left++; } }); if (left < top * 0.5) { this.cap.visible = false; this.mesh.updateMatrixWorld(true); G.fx.snowBurst(tv.copy(this.center).setY(this.pos.y + 2.2), 1.2); } }
    }
    damage(d, dir) {
      { const p = G.player; if (p && !p.dead && p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + 2.5); G.fx.glow && G.fx.glow.emit(p.center.x, p.center.y, p.center.z, 0, 1.5, 0, 0.5, 0.3, 0.6, 0.3, 1, 0.4, 0.8, 0, 0); } } // smashing igloos patches Santa up
      if (!this.alive) return;
      this.hp -= d; this.flashT = 0.12; this.shake = 0.25; G.Audio.impact(0.35);
      G.fx.burstDust(tv.copy(this.center).addScaledVector(UPV, 0.6), 10, 4, 0.5);
      const want = Math.floor((1 - Math.max(0, this.hp) / this.maxHp) * IG.list.length * 0.45);
      while (this.lost < want) { this.knockBlock(dir); this.lost++; }
      this.bar.visible = this.barBg.visible = true;
      if (this.hp <= 0) this.destroy(dir);
    }
    destroy(dir) {
      this.alive = false; this.active = false; G.Igloos.removeBox(this.box);
      { const p = G.player; if (p && !p.dead) { const h = Math.min(p.maxHp - p.hp, 18); if (h > 0) { p.hp += h; G.UI.toast(`+${Math.round(h)} health`, 'hint'); G.fx.flash(p.center, 2, [0.3, 1, 0.4], 0.2); } } }
      this.mesh.updateMatrixWorld(true); const L = IG.list; let n = 0;
      for (let i = 0; i < L.length; i++) if (this.alive0[i] && n++ < 150) { const wp = L[i].p.clone().applyMatrix4(this.mesh.matrixWorld), out = wp.clone().sub(this.center).normalize(); G.Igloos.debris(wp, out.multiplyScalar(G.rand(5, 11)).setY(G.rand(4, 11)), L[i].s); }
      this.mesh.visible = false;
      G.fx.snowBurst(this.pos, 2.4); G.fx.groundShock(this.pos, 8, 0.6); G.fx.flash(this.center, 4, [1, 0.5, 0.45], 0.25);
      for (let i = 0; i < 2; i++) G.fx.burstDust(tv.copy(this.center), 30, 12, 0.9);
      G.Audio.impact(1); G.Audio.bodyFall(true); G.camRig.shake(0.45); G.hitstop(0.08);
      G.UI.toast('Igloo smashed!', 'big'); if (G.player.combat) G.player.combat.addCombo(3, 'hit');
      G.Powerups.drop(tv.copy(this.pos).add(tv2.set(Math.sin(this.yaw) * 3.5, 0, Math.cos(this.yaw) * 3.5)));
      G.Igloos.smashed++;
    }
    update(dt) {
      if (!this.alive) return;
      this.grow = Math.min(1, this.grow + dt * 2.2); const g = this.grow, pop = 1 + Math.sin(g * Math.PI) * 0.1;
      this.shake = Math.max(0, this.shake - dt); const sx = this.shake > 0 ? Math.sin(G.now * 80) * this.shake * 0.2 : 0;
      this.mesh.scale.setScalar(Math.max(0.01, g * pop)); this.mesh.position.set(this.pos.x + sx, this.pos.y, this.pos.z);
      this.flashT -= dt; const k = this.hp / this.maxHp, fl = this.flashT > 0 ? 0.35 : 0;
      if (fl) { this.flashMat = this.flashMat || IGMAT.ice.clone(); this.flashMat.emissive.setRGB(fl, fl, fl); this.blocks.material = this.flashMat; } else this.blocks.material = IGMAT.ice; // brief white flash when hit
      this.bar.scale.x = 2.5 * Math.max(0, k); this.bar.material.color.setHSL(0.02 + 0.1 * k, 0.9, 0.55);
      const pulse = 0.45 + 0.2 * Math.sin(G.now * 4); this.glowMesh.material.opacity = pulse; this.glow.material.opacity = pulse * 0.6;
      // spawn elves while the wave is live
      const d = G.director;
      if (!d.hold && !G.locked && !G.QTE.active) {
        this.spawnT -= dt;
        const alive = d.enemies.filter((e) => e.active && e.alive).length;
        if (this.spawnT <= 0) {
          this.spawnT = Math.max(4.5, 9 - (d.wave || 1) * 0.6) + Math.random() * 2;
          if (alive < Math.max(5, (G.SET.enemyCount | 0) + 3)) {
            const ty = Math.random() < 0.25 && d.wave > 1 ? 'ranged' : 'basic', e = d.get(ty);
            const x = this.pos.x + Math.sin(this.yaw) * 4, z = this.pos.z + Math.cos(this.yaw) * 4;
            e.spawn(new V(x, G.world.floorAt(x, z), z)); e.yaw = this.yaw; G.fx.snowBurst(e.pos, 0.6); G.Audio.swing(0.6);
          }
        }
      }
    }
    shift(dx, dz) { this.pos.x -= dx; this.pos.z -= dz; this.center.x -= dx; this.center.z -= dz; this.mesh.position.x -= dx; this.mesh.position.z -= dz; }
  }
  const UPV = new V(0, 1, 0);

  G.Igloos = {
    list: [], smashed: 0, boxes: [],
    init(scene) { this.scene = scene; },
    get(i) { if (!this.list[i]) this.list[i] = new Igloo(this.scene); return this.list[i]; },
    aliveCount() { return this.list.filter((g) => g.alive).length; },
    alive() { return this.list.filter((g) => g.alive); },
    addBox(b) { const w = G.world; for (let cx = Math.floor(b.x0 / 80); cx <= Math.floor(b.x1 / 80); cx++) for (let cz = Math.floor(b.z0 / 80); cz <= Math.floor(b.z1 / 80); cz++) { const k = cx * 1000 + cz; if (!w.grid.has(k)) w.grid.set(k, []); w.grid.get(k).push(b); } w.maxTop = Math.max(w.maxTop, b.top); },
    removeBox(b) { for (const list of G.world.grid.values()) { const i = list.indexOf(b); if (i >= 0) list.splice(i, 1); } },
    spawnFor(wave, center) { // a ring of igloos facing the player
      const n = Math.min(3 + Math.floor(Math.max(0, wave - 1) / 12), 1 + Math.floor(wave / 2), 6); let k = 0; const a0 = Math.random() * 6.283;
      for (let i = 0; i < n; i++) {
        let slot = this.list.findIndex((g) => !g.alive); if (slot < 0) slot = this.list.length;
        for (let tries = 0; tries < 16; tries++) {
          const a = a0 + (i / n) * 6.283 + G.rand(-0.35, 0.35), r = G.rand(22, 34) + tries * 0.8;
          const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r, ax = x + G.origin.x, az = z + G.origin.z;
          if (G.Decor.spots.some(([sx, sz, sr]) => Math.hypot(sx - ax, sz - az) < sr + 4)) continue;
          if (this.list.some((g) => g.alive && Math.hypot(g.pos.x - x, g.pos.z - z) < 9)) continue;
          const h = G.world.floorAt(x, z); if (Math.abs(G.world.floorAt(x + 3, z) - h) > 1.2 || Math.abs(G.world.floorAt(x, z + 3) - h) > 1.2 || Math.abs(h - center.y) > 6) continue;
          this.get(slot).spawn(x, z, center.x, center.z, 12 + wave * 3); k++; break;
        }
      }
      if (k) setTimeout(() => G.UI.toast(k > 1 ? `${k} elf igloos! Smash them to stop the elves` : 'Elf igloo! Smash it to stop the elves', 'hint'), 1600);
    },
    debris(p, v, size) { // flying ice bricks (shared pool)
      if (!this.deb) {
        this.debN = 170; this.deb = []; this.debIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), IGMAT.ice, this.debN);
        // must carry instance colours too: it shares the igloo material, whose shader expects them (three.js crashed without)
        this.debIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.debN * 3).fill(0.93), 3); this.debIM.castShadow = true; this.debIM.frustumCulled = false; this.debK = 0;
        const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < this.debN; i++) this.debIM.setMatrixAt(i, z); this.scene.add(this.debIM);
      }
      const i = this.debK++ % this.debN; this.deb[i] = { p: p.clone(), v: v.clone(), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), w: new V(G.rand(-8, 8), G.rand(-8, 8), G.rand(-8, 8)), s: size.clone(), life: G.rand(6, 8), rest: false };
    },
    blast(pos, r, dmg) { for (const g of this.list) if (g.alive) { const d = g.pos.distanceTo(pos); if (d < r + 2.4) g.damage(dmg * (1 - Math.max(0, d - 2.4) / r * 0.5)); } },
    update(dt) {
      for (const g of this.list) g.update(dt);
      if (this.deb) { const m = this.m4 || (this.m4 = new THREE.Matrix4()), q = this.q4 || (this.q4 = new THREE.Quaternion()), w = G.world;
        for (let i = 0; i < this.debN; i++) { const d = this.deb[i]; if (!d) continue; d.life -= dt;
          if (!d.rest) { d.v.y -= 22 * dt; d.p.addScaledVector(d.v, dt); d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; d.r.z += d.w.z * dt;
            const fl = w.groundAt(d.p.x, d.p.z) + d.s.z * 0.5; if (d.p.y < fl) { d.p.y = fl; if (Math.abs(d.v.y) < 2) { d.rest = true; d.gy = fl; } else { d.v.y *= -0.3; d.v.x *= 0.5; d.v.z *= 0.5; d.w.multiplyScalar(0.4); } } }
          else { // lie flat on the snow (thin face down)
            const tx = Math.round((d.r.x - 1.5708) / 3.1416) * 3.1416 + 1.5708, tz = Math.round(d.r.z / 3.1416) * 3.1416;
            d.r.x = G.damp(d.r.x, tx, 10, dt); d.r.z = G.damp(d.r.z, tz, 10, dt); d.p.y = G.damp(d.p.y, d.gy, 10, dt); }
          const k = d.life > 0 ? Math.min(1, d.life / 0.8) : 0; m.compose(d.p, q.setFromEuler(d.r), tv.copy(d.s).multiplyScalar(k)); this.debIM.setMatrixAt(i, m); if (d.life <= 0) this.deb[i] = null; }
        this.debIM.instanceMatrix.needsUpdate = true; }
    },
    shift(dx, dz) { for (const g of this.list) if (g.alive) g.shift(dx, dz); if (this.deb) for (const d of this.deb) if (d) { d.p.x -= dx; d.p.z -= dz; } },
  };

  // ------------------------------------------------------------------ power-ups + buffs
  G.Buffs = { rush: 0, armor: 0, update(dt) { this.rush = Math.max(0, this.rush - dt); this.armor = Math.max(0, this.armor - dt); G.UI.buffs && G.UI.buffs(this); } };
  const TYPES = {
    cocoa: { name: 'Hot Cocoa', color: 0x9a5a2c, glow: 0xffb070, w: 3, desc: '+40 health', apply(p) { p.hp = Math.min(p.maxHp, p.hp + 40); } },
    cane: { name: 'Peppermint Rush', color: 0xffffff, glow: 0xff4a5a, w: 2, desc: 'Faster, harder hits', apply() { G.Buffs.rush = 12; } },
    flake: { name: 'Frost Armor', color: 0xbfe8ff, glow: 0x6fd0ff, w: 2, desc: 'Take far less damage', apply() { G.Buffs.armor = 12; } },
    star: { name: 'Naughty Star', color: 0xffd25a, glow: 0xffd25a, w: 1, desc: 'Naughty List ready', apply(p) { p.combat.meter = 1; } },
    bell: { name: 'Sleigh Fuel', color: 0xf2c14e, glow: 0x9dff8a, w: 2, desc: 'Flight energy full', apply(p) { p.energy = G.CFG.flight.energy; } },
  };
  function model(kind) {
    const g = new THREE.Group(), std = (o) => new THREE.MeshStandardMaterial(o);
    if (kind === 'cocoa') {
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.8, 20, 1, true), std({ color: 0xc8101e, roughness: 0.35, side: THREE.DoubleSide })); g.add(mug);
      const bot = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), mug.material); bot.rotation.x = Math.PI / 2; bot.position.y = -0.4; g.add(bot);
      const drink = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), std({ color: 0x5a2f16, roughness: 0.3 })); drink.rotation.x = -Math.PI / 2; drink.position.y = 0.32; g.add(drink);
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 16), mug.material); h.position.set(0.46, 0, 0); g.add(h);
      for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), std({ color: 0xffffff, roughness: 0.8 })); m.position.set(-0.15 + i * 0.15, 0.38, (i % 2) * 0.1); g.add(m); }
    } else if (kind === 'cane') {
      const t = stripeTex(); t.repeat.set(1, 3);
      const m = new THREE.Mesh(merge([{ geo: new THREE.CylinderGeometry(0.11, 0.11, 1.3, 10), m: M4(0, -0.2, 0), color: [1, 1, 1] }, { geo: new THREE.TorusGeometry(0.3, 0.11, 8, 14, Math.PI), m: M4(-0.3, 0.45, 0), color: [1, 1, 1] }]), std({ map: t, roughness: 0.3 })); g.add(m);
    } else if (kind === 'flake') {
      const mat = std({ color: 0xd8f4ff, emissive: 0x3aa8ff, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.3 });
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.06), mat); b.rotation.z = (i * Math.PI) / 3; g.add(b); for (const s of [-1, 1]) for (const q of [-1, 1]) { const tw = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.05), mat); const a = (i * Math.PI) / 3; tw.position.set(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42, 0); tw.rotation.z = a + q * 0.8; g.add(tw); } }
    } else if (kind === 'star') {
      const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.25 : 0.6, a = (i / 10) * 6.283 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }); geo.center();
      g.add(new THREE.Mesh(geo, std({ color: 0xffd25a, emissive: 0xffa010, emissiveIntensity: 1.2, metalness: 0.7, roughness: 0.25 })));
    } else {
      const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(new THREE.Vector2(0.12 + 0.45 * Math.pow(k, 1.6) + (k > 0.92 ? 0.06 : 0), 0.45 - k * 0.8)); }
      g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), std({ color: 0xf2c14e, metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide })));
      const cl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std({ color: 0x8a6a20, metalness: 0.8, roughness: 0.3 })); cl.position.y = -0.42; g.add(cl);
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.05, 6, 12), std({ color: 0xc8101e })); bow.position.y = 0.55; g.add(bow);
    }
    g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    return g;
  }
  G.Powerups = {
    items: [],
    init(scene) { this.scene = scene; },
    pick() { const ks = Object.keys(TYPES), tot = ks.reduce((a, k) => a + TYPES[k].w, 0); let r = Math.random() * tot; for (const k of ks) { r -= TYPES[k].w; if (r <= 0) return k; } return ks[0]; },
    drop(pos, kind) {
      kind = kind || this.pick(); const T = TYPES[kind], g = new THREE.Group(), m = model(kind);
      m.scale.setScalar(1.3); g.add(m); const h = halo(T.glow, 3.2, 0.7); g.add(h);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 7, 16, 1, true), new THREE.MeshBasicMaterial({ color: T.glow, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.y = 2.6; g.add(beam);
      const fl = G.world.floorAt(pos.x, pos.z); g.position.set(pos.x, fl + 1.3, pos.z); this.scene.add(g);
      this.items.push({ kind, g, m, h, beam, pos: new V(pos.x, fl + 1.3, pos.z), life: 28, t: 0 });
      G.fx.flash(g.position, 2.5, [1, 0.95, 0.7], 0.2);
    },
    update(dt, p) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i]; it.t += dt; it.life -= dt;
        it.g.position.set(it.pos.x, it.pos.y + Math.sin(it.t * 2.4) * 0.2, it.pos.z); it.m.rotation.y += dt * 1.8;
        const blink = it.life < 5 ? (Math.sin(it.t * 18) > 0 ? 1 : 0.25) : 1; it.g.visible = blink > 0.5 || it.life > 5;
        it.h.material.opacity = 0.55 + 0.2 * Math.sin(it.t * 4);
        if (it.life <= 0) { this.scene.remove(it.g); this.items.splice(i, 1); continue; }
        if (p.center.distanceTo(it.g.position) < 2.4) {
          const T = TYPES[it.kind]; T.apply(p); this.scene.remove(it.g); this.items.splice(i, 1);
          G.fx.flash(it.g.position, 4, [1, 0.95, 0.75], 0.25); G.fx.burstDust(it.g.position, 24, 6, 0.4, [1, 0.95, 0.75]);
          G.Audio.chime(2); G.UI.toast(`${T.name}! ${T.desc}`, 'big');
        }
      }
    },
    shift(dx, dz) { for (const it of this.items) { it.pos.x -= dx; it.pos.z -= dz; } },
    clear() { for (const it of this.items) this.scene.remove(it.g); this.items.length = 0; },
  };

  // ------------------------------------------------------------------ gore: a killing slam bursts the enemy over the snow
  const splatTex = (seed) => canvasTex(256, 256, (g, w, h) => {
    let s = seed * 9301 + 49297; const rn = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const C = 128, R0 = 46 + rn() * 14;
    // body: an irregular pool with a lumpy edge
    g.fillStyle = 'rgb(118,2,10)'; g.beginPath();
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * 6.283, r = R0 * (0.78 + 0.32 * rn()) ; i ? g.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r) : g.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
    g.closePath(); g.fill();
    // spikes flung outward, each ending in a droplet
    for (let i = 0; i < 16; i++) {
      const a = rn() * 6.283, L = R0 * (1.1 + rn() * 1.1), wd = 3 + rn() * 7;
      g.strokeStyle = 'rgb(112,2,9)'; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(C + Math.cos(a) * R0 * 0.6, C + Math.sin(a) * R0 * 0.6); g.lineTo(C + Math.cos(a) * L, C + Math.sin(a) * L); g.stroke();
      g.fillStyle = 'rgb(108,2,9)'; g.beginPath(); g.arc(C + Math.cos(a) * L, C + Math.sin(a) * L, wd * 0.9, 0, 6.283); g.fill();
    }
    for (let i = 0; i < 40; i++) { const a = rn() * 6.283, d = R0 * (1.2 + rn() * 1.5); g.fillStyle = `rgba(105,2,8,${0.6 + rn() * 0.4})`; g.beginPath(); g.arc(C + Math.cos(a) * d, C + Math.sin(a) * d, 1 + rn() * 4, 0, 6.283); g.fill(); }
    // depth: darker, drier rim and a deep centre; a little sheen
    const img = g.getImageData(0, 0, w, h), d = img.data, a0 = new Uint8ClampedArray(w * h);
    for (let i = 0; i < w * h; i++) a0[i] = d[i * 4] > 40 ? 255 : 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!a0[i]) { d[i * 4 + 3] = 0; continue; }
      const edge = !a0[i - 1] || !a0[i + 1] || !a0[i - w] || !a0[i + w], rr = Math.hypot(x - C, y - C) / R0;
      const k = edge ? 0.55 : 1 - 0.35 * Math.max(0, 1 - rr);
      d[i * 4] = 165 * k; d[i * 4 + 1] = 4 * k; d[i * 4 + 2] = 14 * k; d[i * 4 + 3] = edge ? 255 : 235; }
    g.putImageData(img, 0, 0);
  });
  // Blood: glossy liquid droplets (instanced, stretched along their velocity) that stain the snow where they land
  G.Blood = {
    N: 700,
    init(scene) {
      const n = this.N; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.r = new Float32Array(n); this.k = 0; this.live = 0;
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.24, metalness: 0, envMapIntensity: 0.45 });
      this.im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mat, n);
      this.im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); const c = new THREE.Color();
      for (let i = 0; i < n; i++) { c.setRGB(G.rand(0.32, 0.5), G.rand(0.0, 0.006), G.rand(0.006, 0.014)); this.im.setColorAt(i, c); } // the same saturated crimson as the splash VFX
      this.im.count = n; this.im.frustumCulled = false; scene.add(this.im);
      this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new V(); this.z = new V(0, 0, 1); this.d = new V(); this.o = new V();
      for (let i = 0; i < n; i++) { this.m4.makeScale(0, 0, 0); this.im.setMatrixAt(i, this.m4); }
    },
    // n droplets from pos, thrown along dir (spread 0..1), at speed sp, plus an upward kick
    spray(pos, dir, n, sp, spread = 0.5, up = 3, size = 1) {
      if (!this.im || G.SET.gore === false) return;
      for (let j = 0; j < n; j++) {
        const i = this.k++ % this.N, a = Math.random() * 6.283, sd = spread * G.rand(0.2, 1), s = sp * G.rand(0.45, 1.15);
        let vx = dir.x + Math.cos(a) * sd, vy = dir.y + G.rand(-0.3, 1) * sd, vz = dir.z + Math.sin(a) * sd; const l = Math.hypot(vx, vy, vz) || 1;
        this.p[i * 3] = pos.x + G.rand(-0.05, 0.05); this.p[i * 3 + 1] = pos.y; this.p[i * 3 + 2] = pos.z + G.rand(-0.05, 0.05);
        this.v[i * 3] = (vx / l) * s; this.v[i * 3 + 1] = (vy / l) * s + up * G.rand(0.4, 1.2); this.v[i * 3 + 2] = (vz / l) * s;
        this.life[i] = G.rand(1.2, 2.4); this.r[i] = G.rand(0.035, 0.1) * size * (Math.random() < 0.15 ? 1.9 : 1);
      }
    },
    // thick ropes of blood: each jet is a tight stream whose drops string out along the arc
    jets(pos, dir, jets, per, sp, cone = 0.6, size = 1) {
      for (let j = 0; j < jets; j++) {
        const a = Math.random() * 6.283, c = cone * Math.sqrt(Math.random());
        const d = tv3.set(dir.x + Math.cos(a) * c, dir.y + G.rand(-0.15, 0.35) * c, dir.z + Math.sin(a) * c).normalize();
        this.spray(pos, d, per, sp * G.rand(0.75, 1.15), 0.07, 0, size);
      }
    },
    update(dt) {
      if (!this.im) return;
      const w = G.world, P = this.p, Vv = this.v; let any = false;
      for (let i = 0; i < this.N; i++) {
        if (this.life[i] <= 0) continue; any = true;
        this.life[i] -= dt; Vv[i * 3 + 1] -= 24 * dt; const dr = Math.exp(-0.6 * dt); Vv[i * 3] *= dr; Vv[i * 3 + 2] *= dr;
        P[i * 3] += Vv[i * 3] * dt; P[i * 3 + 1] += Vv[i * 3 + 1] * dt; P[i * 3 + 2] += Vv[i * 3 + 2] * dt;
        const fl = w.floorAt(P[i * 3], P[i * 3 + 2]);
        if (P[i * 3 + 1] <= fl || this.life[i] <= 0) { // landed: a small wet stain (not every drop, so the pool lasts)
          if (P[i * 3 + 1] <= fl && Math.random() < 0.35) G.Gore.splat(P[i * 3], P[i * 3 + 2], this.r[i] * G.rand(8, 16), true);
          this.life[i] = 0; this.m4.makeScale(0, 0, 0); this.im.setMatrixAt(i, this.m4); continue;
        }
        this.d.set(Vv[i * 3], Vv[i * 3 + 1], Vv[i * 3 + 2]); const sp = this.d.length(); if (sp > 1e-3) this.d.divideScalar(sp); else this.d.set(0, -1, 0);
        this.q.setFromUnitVectors(this.z, this.d); const r = this.r[i];
        this.m4.compose(this.o.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), this.q, this.s.set(r * 0.8, r * 0.8, r * (1 + Math.min(6, sp * 0.3))));
        this.im.setMatrixAt(i, this.m4);
      }
      if (any || this.was) this.im.instanceMatrix.needsUpdate = true; this.was = any;
    },
    shift(dx, dz) { for (let i = 0; i < this.N; i++) { this.p[i * 3] -= dx; this.p[i * 3 + 2] -= dz; } },
  };

  // Splash blood: painted liquid "bursts" and tendrils (billboards) like a fighting game's gore VFX.
  // Textures are generated once: organic shapes → blurred height field → lit like a glossy liquid surface.
  function bloodTex(kind, seed) {
    const S = 192, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
    let st = seed * 7919 + 13; const rn = () => ((st = (st * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round';
    const C = S / 2, dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); };
    const tendril = (x, y, a, L, w0) => { // a tapering, slightly curving rope that ends in a drop
      let px = x, py = y, aa = a; const n = 14;
      for (let i = 1; i <= n; i++) { const k = i / n; aa += (rn() - 0.5) * 0.25; const nx = px + Math.cos(aa) * (L / n), ny = py + Math.sin(aa) * (L / n);
        g.lineWidth = Math.max(1.2, w0 * (1 - k * 0.85)); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny; }
      dot(px, py, w0 * (0.35 + rn() * 0.4)); if (rn() < 0.6) dot(px + Math.cos(aa) * w0 * 1.6, py + Math.sin(aa) * w0 * 1.6, w0 * 0.25);
    };
    if (kind === 'clump') { // a splash cloud: a lumpy core, ropes flung outward, loose drops
      // fragmented: a few loose clots rather than one disc, lots of thin ropes, a cloud of specks
      for (let i = 0; i < 6; i++) { const a = rn() * 6.283, d = rn() * 34; dot(C + Math.cos(a) * d, C + Math.sin(a) * d, 7 + rn() * 15); }
      for (let i = 0; i < 18; i++) { const a = rn() * 6.283, d = 8 + rn() * 26; tendril(C + Math.cos(a) * d, C + Math.sin(a) * d, a + (rn() - 0.5) * 0.8, 22 + rn() * 55, 2.5 + rn() * 7); }
      for (let i = 0; i < 55; i++) { const a = rn() * 6.283, d = 25 + rn() * 65; dot(C + Math.cos(a) * d, C + Math.sin(a) * d, 0.8 + rn() * 3.5); }
    } else { // a streak: one long rope pointing up the texture, with a fat head and spray off its sides
      tendril(C, S * 0.95, -Math.PI / 2 + (rn() - 0.5) * 0.2, S * 0.8, 9 + rn() * 5);
      for (let i = 0; i < 7; i++) { const y = S * (0.2 + rn() * 0.65); tendril(C + (rn() - 0.5) * 8, y, -Math.PI / 2 + (rn() - 0.5) * 1.9, 14 + rn() * 34, 2 + rn() * 4); }
      for (let i = 0; i < 30; i++) dot(C + (rn() - 0.5) * 70, S * (0.05 + rn() * 0.9), 0.7 + rn() * 3);
    }
    const src = g.getImageData(0, 0, S, S), A = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) A[i] = src.data[i * 4] / 255;
    const blur = (a, r) => { // separable box blur, twice ≈ gaussian
      const t = new Float32Array(S * S), o = new Float32Array(S * S);
      for (let pass = 0; pass < 2; pass++) {
        const I = pass ? o : a;
        for (let y = 0; y < S; y++) { let acc = 0; for (let x = -r; x <= r; x++) acc += I[y * S + Math.min(S - 1, Math.max(0, x))]; for (let x = 0; x < S; x++) { t[y * S + x] = acc / (2 * r + 1); acc += I[y * S + Math.min(S - 1, x + r + 1)] - I[y * S + Math.max(0, x - r)]; } }
        for (let x = 0; x < S; x++) { let acc = 0; for (let y = -r; y <= r; y++) acc += t[Math.min(S - 1, Math.max(0, y)) * S + x]; for (let y = 0; y < S; y++) { o[y * S + x] = acc / (2 * r + 1); acc += t[Math.min(S - 1, y + r + 1) * S + x] - t[Math.max(0, y - r) * S + x]; } }
      }
      return o;
    };
    const M = blur(A, 2), H = blur(A, 5), out = g.createImageData(S, S), d = out.data;
    const L = [-0.45, -0.6, 0.66], hl = Math.hypot(...L);
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const i = y * S + x, m = M[i]; const a = Math.min(1, Math.max(0, (m - 0.42) / 0.12)); if (a <= 0) continue;
      const nx = (H[i - 1] - H[i + 1]) * 4, ny = (H[i - S] - H[i + S]) * 4, nz = 1, nl = Math.hypot(nx, ny, nz);
      const dif = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / (nl * hl)), hz = (nz / nl);
      const spec = Math.pow(Math.max(0, dif), 16) * 1.35, edge = Math.min(1, Math.max(0, (m - 0.42) / 0.35)), thick = Math.min(1, H[i] * 1.6);
      const base = 0.3 + 0.7 * dif * dif * (0.55 + 0.45 * (1 - thick * 0.5)); // deep crimson in the folds, wet bright highlights on top
      d[i * 4] = Math.min(255, 215 * base * (0.65 + 0.35 * edge) + spec * 255);
      d[i * 4 + 1] = Math.min(255, 8 * base + spec * 190);
      d[i * 4 + 2] = Math.min(255, 18 * base + spec * 180);
      d[i * 4 + 3] = 255 * a * (0.85 + 0.15 * hz);
    }
    g.putImageData(out, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  }
  G.BloodFX = {
    N: 140,
    init(scene) {
      this.tex = { clump: [0, 1, 2, 3].map((k) => bloodTex('clump', k + 3)), streak: [0, 1, 2].map((k) => bloodTex('streak', k + 11)) };
      this.list = [];
      for (let i = 0; i < this.N; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.clump[0], transparent: true, depthWrite: false, alphaTest: 0.02, fog: true }));
        sp.visible = false; sp.renderOrder = 5; scene.add(sp); this.list.push({ sp, p: new V(), v: new V(), t: 0, life: 0, s0: 0, s1: 0, streak: false, spin: 0, landed: false });
      }
      this.k = 0; this.v2 = new V(); this.v3 = new V();
    },
    emit(pos, vel, size, streak, life = 0.9) {
      if (!this.list || G.SET.gore === false) return;
      const b = this.list[this.k++ % this.N], T = streak ? this.tex.streak : this.tex.clump;
      b.sp.material.map = T[(Math.random() * T.length) | 0]; b.sp.material.needsUpdate = true; b.sp.material.opacity = 1;
      b.p.copy(pos); b.v.copy(vel); b.t = 0; b.life = life * G.rand(0.8, 1.2); b.s0 = size * 0.35; b.s1 = size; b.streak = streak; b.landed = false;
      b.spin = G.rand(-1.5, 1.5); b.sp.material.rotation = Math.random() * 6.283; b.sp.visible = true; b.sp.position.copy(pos);
    },
    // the decapitation burst: a cloud of splash shapes with ropes flung up and out
    burst(pos, dir, big = 1) {
      const up = this.v3;
      for (let i = 0; i < 9 * big; i++) { const a = Math.random() * 6.283, h = G.rand(1, 4.5); up.set(Math.cos(a) * h + dir.x * 2.5, G.rand(2.5, 7), Math.sin(a) * h + dir.z * 2.5); this.emit(pos, up, G.rand(0.7, 1.5) * big, false, G.rand(0.8, 1.2)); }
      for (let i = 0; i < 14 * big; i++) { const a = Math.random() * 6.283, h = G.rand(2, 7); up.set(Math.cos(a) * h + dir.x * 3, G.rand(6, 13), Math.sin(a) * h + dir.z * 3); this.emit(pos, up, G.rand(0.8, 1.6) * big, true, G.rand(0.7, 1.0)); }
    },
    update(dt, cam) {
      if (!this.list) return;
      const w = G.world;
      for (const b of this.list) {
        if (!b.sp.visible) continue;
        b.t += dt; const k = b.t / b.life;
        if (k >= 1) { b.sp.visible = false; continue; }
        if (!b.landed) {
          b.v.y -= 15 * dt; b.v.multiplyScalar(Math.exp(-1.2 * dt)); b.p.addScaledVector(b.v, dt);
          const fl = w.floorAt(b.p.x, b.p.z);
          if (b.p.y < fl + 0.15) { b.landed = true; b.p.y = fl + 0.15; G.Gore.splat(b.p.x, b.p.z, b.s1 * G.rand(0.8, 1.4), true); b.t = Math.max(b.t, b.life * 0.75); }
        }
        b.sp.position.copy(b.p);
        const grow = 1 - Math.pow(1 - Math.min(1, b.t / 0.18), 3), sc = b.s0 + (b.s1 - b.s0) * grow;
        if (b.streak) { // point the rope along its screen-space motion
          const a = this.v2.copy(b.p).project(cam), c2 = this.v3.copy(b.p).addScaledVector(b.v, 0.05).project(cam);
          b.sp.material.rotation = Math.atan2(c2.y - a.y, c2.x - a.x) - Math.PI / 2; b.sp.scale.set(sc * 0.55, sc * (1.2 + Math.min(1.5, b.v.length() * 0.08)), 1);
        } else { b.sp.material.rotation += b.spin * dt; b.sp.scale.set(sc, sc, 1); }
        b.sp.material.opacity = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      }
    },
    shift(dx, dz) { if (this.list) for (const b of this.list) { b.p.x -= dx; b.p.z -= dz; } },
  };

  G.Gore = {
    init(scene) {
      this.scene = scene; this.n = 90; this.chunks = [];
      const geo = new THREE.IcosahedronGeometry(1, 0);
      this.im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.05 }), this.n);
      this.im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 3).fill(1), 3);
      this.im.count = 0; this.im.frustumCulled = false; this.im.castShadow = true; scene.add(this.im);
      this.texs = [0, 1, 2, 3].map((k) => splatTex(k + 1)); this.decals = [];
      const dg = new THREE.PlaneGeometry(1, 1); dg.rotateX(-Math.PI / 2);
      for (let i = 0; i < 110; i++) {
        const m = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ map: this.texs[i % 4], transparent: true, alphaTest: 0.05, depthWrite: false, roughness: 0.12, metalness: 0.05, envMapIntensity: 1.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        m.visible = false; m.renderOrder = 2; m.receiveShadow = true; scene.add(m); this.decals.push({ m, life: 0 });
      }
      this.di = 0; this.ci = 0; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.s = new V(); this.col = new THREE.Color();
    },
    splat(x, z, size, small) {
      if (small && this.smallT === G.now) return; if (small) this.smallT = G.now; // at most one droplet stain per frame
      const d = this.decals[this.di++ % this.decals.length], w = G.world, y = w.floorAt(x, z);
      d.m.position.set(x, y + 0.04, z); d.m.rotation.set(0, Math.random() * 6.283, 0); d.m.scale.set(size, 1, size * (0.7 + Math.random() * 0.6));
      d.m.material.opacity = 0.95; d.m.visible = true; d.life = 45;
    },
    burst(pos, dir, big = 1) {
      if (G.SET.gore === false) { G.fx.snowBurst(pos, 1.2 * big); return; }
      // spray: a wide burst of liquid droplets plus a jet in the slam direction, and a faint mist
      const at = tv2.set(pos.x, pos.y + 0.4, pos.z);
      G.BloodFX.burst(at, dir, 1.2 * big);
      G.Blood.spray(at, tv.set(0, 1, 0), Math.round(50 * big), 8 * big, 1.3, 2, 0.6);
      // chunks
      const cols = [[0.55, 0.03, 0.05], [0.75, 0.25, 0.28], [0.38, 0.02, 0.04], [0.9, 0.55, 0.5]];
      for (let i = 0; i < 18 * big; i++) {
        const k = this.ci++ % this.n, a = Math.random() * 6.283, h = G.rand(3, 10) * big;
        const c = this.chunks[k] || (this.chunks[k] = { p: new V(), v: new V(), r: new V(), w: new V(), s: 0, rest: false, life: 0 });
        c.p.set(pos.x, pos.y + 0.5, pos.z); c.v.set(Math.cos(a) * h + dir.x * 6, G.rand(5, 13), Math.sin(a) * h + dir.z * 6);
        c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); c.w.set(G.rand(-12, 12), G.rand(-12, 12), G.rand(-12, 12));
        c.s = G.rand(0.08, 0.26) * (0.8 + big * 0.3); c.rest = false; c.life = 30; c.splat = false;
        const cc = cols[(Math.random() * cols.length) | 0]; this.im.setColorAt(k, this.col.setRGB(cc[0], cc[1], cc[2]));
      }
      this.im.count = Math.min(this.n, Math.max(this.im.count, this.ci)); this.im.instanceColor.needsUpdate = true;
      // the big stain where they hit, plus a few satellites
      this.splat(pos.x, pos.z, 4.5 * big); G.Snow.crater(pos, 0.55 + 0.35 * big, 0.6);
      for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, d = G.rand(1.5, 4.5) * big; this.splat(pos.x + Math.cos(a) * d + dir.x * 2, pos.z + Math.sin(a) * d + dir.z * 2, G.rand(1, 2.4)); }
      G.camRig.shake(0.5); G.hitstop(0.14); G.Audio.impact(1); G.Audio.bodyFall(true); G.Audio.punch(3);
    },
    update(dt) {
      if (!this.im) return;
      const w = G.world;
      for (let k = 0; k < this.im.count; k++) {
        const c = this.chunks[k]; if (!c) continue;
        c.life -= dt;
        if (!c.rest) {
          c.v.y -= 22 * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.w, dt);
          const fl = w.groundAt(c.p.x, c.p.z) + c.s * 0.6;
          if (c.p.y < fl) { c.p.y = fl; if (!c.splat) { c.splat = true; this.splat(c.p.x, c.p.z, G.rand(0.5, 1.3)); } if (Math.abs(c.v.y) < 2.5) { c.rest = true; c.v.set(0, 0, 0); } else { c.v.y *= -0.3; c.v.x *= 0.5; c.v.z *= 0.5; c.w.multiplyScalar(0.5); } }
        }
        const s = c.life > 0 ? c.s * Math.min(1, c.life / 3) : 0;
        this.m4.compose(c.p, this.q.setFromEuler(this.e.set(c.r.x, c.r.y, c.r.z)), this.s.set(s * 1.3, s * 0.8, s));
        this.im.setMatrixAt(k, this.m4);
      }
      this.im.instanceMatrix.needsUpdate = true;
      for (const d of this.decals) if (d.m.visible) { d.life -= dt; if (d.life < 8) d.m.material.opacity = Math.max(0, d.life / 8) * 0.95; if (d.life <= 0) d.m.visible = false; }
    },
    shift(dx, dz) { for (const c of this.chunks) if (c) { c.p.x -= dx; c.p.z -= dz; } for (const d of this.decals) { d.m.position.x -= dx; d.m.position.z -= dz; } },
  };

  // ------------------------------------------------------------------ Naughty List fatality: the uppercut takes their head clean off
  G.Fatality = {
    heads: [], fountains: [], headless: [],
    headBone(e) { const m = e.gl && e.gl.map && e.gl.map.find((x) => x.j === G.J.head); return m ? m.bone : e.rig.joints && e.rig.joints[G.J.head]; },
    restore(e) { const b = this.headBone(e); if (b) b.scale.set(1, 1, 1); const i = this.headless.findIndex((h) => h.e === e); if (i >= 0) { const h = this.headless[i]; if (h.stump) G.Gore.scene.remove(h.stump); this.headless.splice(i, 1); } },
    headGeo(mesh, keep) {
      const src = mesh.geometry, key = src.uuid + ':' + [...keep].map((b) => b.name).sort().join(',');
      this.geoCache = this.geoCache || new Map(); if (this.geoCache.has(key)) return this.geoCache.get(key);
      const bones = mesh.skeleton.bones, isKeep = bones.map((b) => keep.has(b));
      const si = src.attributes.skinIndex, sw = src.attributes.skinWeight, n = si.count;
      const g = src.clone(), ni = g.attributes.skinIndex, nw = g.attributes.skinWeight, head = new Uint8Array(n);
      let fallback = 0; for (let k = 0; k < bones.length; k++) if (isKeep[k]) { fallback = k; break; }
      for (let v = 0; v < n; v++) {
        let hw = 0, tot = 0; const idx = [si.getX(v), si.getY(v), si.getZ(v), si.getW(v)], w = [sw.getX(v), sw.getY(v), sw.getZ(v), sw.getW(v)];
        for (let k = 0; k < 4; k++) { tot += w[k]; if (isKeep[idx[k]]) hw += w[k]; }
        if (tot > 0 && hw / tot >= 0.5) {
          head[v] = 1; const ww = w.map((x, k) => (isKeep[idx[k]] ? x / hw : 0));
          nw.setXYZW(v, ww[0], ww[1], ww[2], ww[3]);
        } else { ni.setXYZW(v, fallback, fallback, fallback, fallback); nw.setXYZW(v, 1, 0, 0, 0); }
      }
      const out = [], tri = (a, b, c) => { if (head[a] && head[b] && head[c]) out.push(a, b, c); };
      if (src.index) { const I = src.index.array; for (let i = 0; i < I.length; i += 3) tri(I[i], I[i + 1], I[i + 2]); } else for (let i = 0; i < n; i += 3) tri(i, i + 1, i + 2);
      g.setIndex(out); this.geoCache.set(key, g); return g;
    },
    makeHead(e, bone) { // a copy of the enemy's real head: clone the model, keep only the head bone's skin visible
      try {
        if (e.gl && THREE.SkeletonUtils && e.gl.obj) {
          const src = e.gl.obj; src.updateMatrixWorld(true);
          const c = THREE.SkeletonUtils.clone(src), mw = src.matrixWorld, p = new V(), q = new THREE.Quaternion(), s = new V();
          mw.decompose(p, q, s); c.position.copy(p); c.quaternion.copy(q); c.scale.copy(s); G.Gore.scene.add(c); c.updateMatrixWorld(true);
          let hb = null; c.traverse((o) => { if (o.isBone && o.name === bone.name) hb = o; });
          if (!hb) { G.Gore.scene.remove(c); return null; }
          const keep = new Set(); hb.traverse((o) => keep.add(o));
          G.Gore.scene.attach(hb); // head bone now lives on its own, at the same spot in the world
          c.traverse((o) => { if (o.isBone && !keep.has(o)) o.scale.set(1e-4, 1e-4, 1e-4); if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; } });
          // keep only triangles that belong to the head, and bind them to head bones alone; otherwise vertices shared
          // between neck and head stretch into a long spike between the flying head and the body
          c.traverse((o) => { if (o.isSkinnedMesh) o.geometry = this.headGeo(o, keep); });
          return { obj: hb, extra: c };
        }
      } catch (err) { console.warn('head', err); }
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28 * e.size, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe0b090, roughness: 0.6 }));
      bone.getWorldPosition(ball.position); G.Gore.scene.add(ball); return { obj: ball, extra: null };
    },
    decap(e, dir) {
      const bone = this.headBone(e); if (!bone) return false;
      const neck = new V(); bone.getWorldPosition(neck);
      const h = this.makeHead(e, bone); bone.scale.set(1e-4, 1e-4, 1e-4); // the body keeps going without it
      // the animation mixer rewrites bone scale whenever it blends, so the head is hidden again every frame (see update)
      this.headless.push({ e, bone });
      if (h) this.heads.push({ ...h, v: new V(dir.x * 5, 19, dir.z * 5), w: new V(G.rand(-14, -8), G.rand(-4, 4), G.rand(-3, 3)), life: 30, rest: false, splat: false, trail: 0, r: 0.25 * e.size });
      this.fountains.push({ e, bone, t: 0 });
      // the body staggers and drops where it stands
      e.vel.set(dir.x * 1.5, 0, dir.z * 1.5); e.airborne = false; e.pos.y = G.world.floorAt(e.pos.x, e.pos.z); e.defeat();
      G.Gore.splat(neck.x + dir.x * 1.5, neck.z + dir.z * 1.5, 3);
      G.BloodFX.burst(neck, dir, e.size > 1.2 ? 1.4 : 1.1); G.Blood.spray(neck, tv.set(dir.x * 0.4, 1, dir.z * 0.4).normalize(), 40, 9, 1.0, 2, 0.6);
      G.slowmo(0.25, 1.3); G.camRig.zoomFx = 1; G.camRig.shake(0.6); G.hitstop(0.18);
      for (const o of G.director.enemies) if (o !== e && o.active && o.alive && !o.type.boss && !o.flying && o.pos.distanceTo(e.pos) < 14 && ['circle', 'approach', 'alert', 'recover', 'hit'].includes(o.state)) o.setState('fear'); // the others panic
      G.Audio.punch(3.5); G.Audio.bodyFall(e.size > 1.2); G.Audio.special();
      G.UI.toast('Jolly Good Night!', 'fatal');
      return true;
    },
    update(dt) {
      const w = G.world;
      for (let i = this.heads.length - 1; i >= 0; i--) {
        const h = this.heads[i], o = h.obj; h.life -= dt;
        if (!h.rest) {
          h.v.y -= 24 * dt; o.position.addScaledVector(h.v, dt);
          o.rotation.x += h.w.x * dt; o.rotation.y += h.w.y * dt; o.rotation.z += h.w.z * dt;
          h.trail -= dt; if (h.trail <= 0) { h.trail = 0.06; G.BloodFX.emit(o.position, tv.set(-h.v.x * 0.15, -h.v.y * 0.15, -h.v.z * 0.15), G.rand(0.35, 0.6), false, 0.6); }
          const fl = w.floorAt(o.position.x, o.position.z) + h.r;
          if (o.position.y < fl) {
            o.position.y = fl; if (!h.splat) { h.splat = true; G.Gore.splat(o.position.x, o.position.z, 1.6); G.Audio.bodyFall(false); }
            if (Math.abs(h.v.y) < 3) { h.rest = true; } else { h.v.y *= -0.35; h.v.x *= 0.6; h.v.z *= 0.6; h.w.multiplyScalar(0.5); }
          }
        }
        if (h.life <= 0) { G.Gore.scene.remove(o); if (h.extra) G.Gore.scene.remove(h.extra); this.heads.splice(i, 1); }
      }
      for (let i = this.headless.length - 1; i >= 0; i--) { // keep the head gone
        const h = this.headless[i];
        if (h.e.alive) { h.bone.scale.set(1, 1, 1); if (h.stump) G.Gore.scene.remove(h.stump); this.headless.splice(i, 1); continue; }
        h.bone.scale.set(1e-4, 1e-4, 1e-4); h.bone.updateMatrixWorld(true);
      }
      for (let i = this.fountains.length - 1; i >= 0; i--) { // blood pumping from the neck
        const f = this.fountains[i]; f.t += dt; if (f.t > 2.2) { this.fountains.splice(i, 1); continue; }
        const p = f.bone.getWorldPosition(tv2), k = 1 - f.t / 2.2, beat = Math.pow(Math.max(0, Math.sin(f.t * 9)), 3); // heartbeat spurts that weaken
        const bi = Math.floor(f.t * 9 / Math.PI); if (beat > 0.6 && f.lastBeat !== bi) { f.lastBeat = bi; // one spurt per heartbeat
          for (let j = 0; j < 3; j++) G.BloodFX.emit(p, tv.set(G.rand(-1.5, 1.5), G.rand(5, 9) * (0.4 + 0.6 * k), G.rand(-1.5, 1.5)), G.rand(0.6, 1.1) * (0.5 + 0.5 * k), true, 0.8);
          G.BloodFX.emit(p, tv.set(G.rand(-1, 1), G.rand(2, 4), G.rand(-1, 1)), G.rand(0.5, 0.9) * (0.5 + 0.5 * k), false, 0.7); }
      }
    },
    shift(dx, dz) { for (const h of this.heads) { h.obj.position.x -= dx; h.obj.position.z -= dz; if (h.extra) { h.extra.position.x -= dx; h.extra.position.z -= dz; } } },
  };

  // ------------------------------------------------------------------ grounding: soft contact shadows + footprints in the snow
  G.Ground = {
    init(scene) {
      const shadowTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(40,55,80,0.55)'); r.addColorStop(0.55, 'rgba(40,55,80,0.28)'); r.addColorStop(1, 'rgba(40,55,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
      const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
      this.sh = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 48);
      this.sh.frustumCulled = false; this.sh.renderOrder = 1; scene.add(this.sh);
      const printTex = canvasTex(64, 128, (g) => { // a boot print: sole + heel, soft edges
        g.fillStyle = 'rgba(70,95,130,0.9)'; g.filter = 'blur(2px)';
        g.beginPath(); g.ellipse(32, 44, 17, 30, 0, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(32, 100, 13, 18, 0, 0, 6.283); g.fill();
      });
      this.fpN = 140; this.fp = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: printTex, transparent: true, depthWrite: false, opacity: 0.32, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), this.fpN);
      this.fp.frustumCulled = false; this.fp.renderOrder = 1; this.fp.count = 0; scene.add(this.fp); this.fpK = 0; this.fpL = new Float32Array(this.fpN); this.fpP = [];
      this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new V(); this.p = new V(); this.walkers = new Map();
    },
    print(x, z, yaw, size, side) {
      const i = this.fpK++ % this.fpN, ox = Math.cos(yaw) * 0.13 * size * side, oz = -Math.sin(yaw) * 0.13 * size * side, w = G.world;
      const px = x + ox, pz = z + oz; this.fpP[i] = { x: px, z: pz, y: w.floorAt(px, pz) + 0.03, yaw, s: size }; this.fpL[i] = 22; this.fp.count = Math.min(this.fpN, Math.max(this.fp.count, i + 1));
    },
    track(key, pos, yaw, size, grounded) { // drop a print every stride while walking on the ground
      let w = this.walkers.get(key); if (!w) this.walkers.set(key, (w = { x: pos.x, z: pos.z, side: 1 }));
      if (!grounded) { w.x = pos.x; w.z = pos.z; return; }
      const d = Math.hypot(pos.x - w.x, pos.z - w.z); if (d < 0.75 * size) return;
      w.x = pos.x; w.z = pos.z; w.side = -w.side; this.print(pos.x, pos.z, yaw, size, w.side);
    },
    update(dt, p) {
      if (!this.sh) return;
      const w = G.world, list = [{ c: p.center, pos: p.pos, s: 1.1, k: 'p', yaw: p.yaw, g: p.mode === 'ground' && !p.airborne }];
      for (const e of G.director.enemies) if (e.active && (e.alive || e.state === 'defeated') && !e.sleeping && e.rig.root.visible) list.push({ c: e.center, pos: e.pos, s: e.size * 0.9, k: e, yaw: e.yaw, g: e.alive && !e.airborne && !e.flying && !e.bossAir });
      let n = 0;
      for (const o of list) {
        if (n >= 48) break; const fl = w.floorAt(o.pos.x, o.pos.z), h = Math.max(0, o.pos.y - fl), k = Math.max(0, 1 - h / 9); if (k <= 0.02) continue;
        const sz = o.s * (1.5 + h * 0.15);
        this.m.compose(this.p.set(o.pos.x, fl + 0.04, o.pos.z), this.q.identity(), this.s.set(sz * k + 0.01, 1, sz * k + 0.01)); this.sh.setMatrixAt(n++, this.m);
        G.Snow.walk(o.k, o.pos, o.yaw, o.s, o.g, o.k === 'p' ? G.sstep(1, 9, Math.hypot(p.vel.x, p.vel.z)) : 0, o.k === 'p' ? Math.hypot(p.vel.x, p.vel.z) : 0);
        if (o.k !== 'p') { const e = o.k; if (e.alive) e._imp = false; else if (!e._imp && !e.airborne && e.lieK > 0.8 && h < 0.4) { e._imp = true; G.Snow.imprint(e.pos, e.yaw, e.size); } }
      }
      this.sh.count = n; this.sh.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < this.fp.count; i++) {
        const f = this.fpP[i]; if (!f) continue; this.fpL[i] -= dt; const life = this.fpL[i];
        const sc = life > 0 ? Math.min(1, life / 4) : 0;
        this.m.compose(this.p.set(f.x, f.y, f.z), this.q.setFromAxisAngle(UPV, f.yaw), this.s.set(0.26 * f.s * sc, 1, 0.42 * f.s * sc)); this.fp.setMatrixAt(i, this.m);
      }
      this.fp.instanceMatrix.needsUpdate = true;
      if (this.walkers.size > 80) for (const k of this.walkers.keys()) if (k !== 'p' && !(k.active)) this.walkers.delete(k);
    },
    shift(dx, dz) { for (const f of this.fpP) if (f) { f.x -= dx; f.z -= dz; } for (const w of this.walkers.values()) { w.x -= dx; w.z -= dz; } },
  };

  // ------------------------------------------------------------------ character rim light: a cool sky-coloured edge so fighters read against the snow
  G.rimify = (root, color = [0.45, 0.58, 0.85], strength = 0.4, hurt = false) => {
    root.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      for (const m of [].concat(o.material)) {
        if (!(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) || m.userData.rim) continue; m.userData.rim = true;
        const prev = m.onBeforeCompile;
        m.onBeforeCompile = (sh, r) => {
          if (prev) prev(sh, r);
          sh.uniforms.uHurt = hurt ? G.U.uHurt : { value: 0 }; sh.uniforms.uRim = { value: new THREE.Vector3(color[0] * strength, color[1] * strength, color[2] * strength) };
          sh.fragmentShader = 'uniform vec3 uRim;\nuniform float uHurt;\n' + sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
            '{ float fr = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); outgoingLight += uRim * pow(fr, 3.0); outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.0, 0.35, 0.3) + vec3(0.9, 0.04, 0.03) * (0.25 + 1.6 * pow(fr, 2.0)), uHurt); }\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');
        };
        const key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
        m.customProgramCacheKey = () => key() + '|rim'; m.needsUpdate = true;
      }
    });
  };

  // Santa's last stand: when his health runs out he bursts into blood, gore, tinsel garland and a shower of tiny presents
  G.Death = {
    init(scene) {
      this.scene = scene; this.items = [];
      const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0.1 }, o));
      const tinsel = M(0x1f8a3a, { roughness: 0.28, metalness: 0.65, emissive: 0x06240e }), gold = M(0xffc94a, { roughness: 0.2, metalness: 0.9, emissive: 0x3a2400 });
      const baub = [M(0xd8202a, { roughness: 0.15, metalness: 0.5 }), gold, M(0x2a6ad8, { roughness: 0.15, metalness: 0.5 }), M(0xf4f4f8, { roughness: 0.15, metalness: 0.4 })];
      const bg = new THREE.SphereGeometry(0.075, 10, 8);
      for (let i = 0; i < 9; i++) { // garland strands: a wavy tinsel tube with baubles along it
        const pts = []; for (let k = 0; k <= 6; k++) pts.push(new V((k - 3) * 0.22, Math.sin(k * 1.7 + i) * 0.09, Math.cos(k * 1.3 + i) * 0.09));
        const curve = new THREE.CatmullRomCurve3(pts), g = new THREE.Group();
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.05, 6, false), i % 3 === 2 ? gold : tinsel); tube.castShadow = true; g.add(tube);
        for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(bg, baub[(i + k) % 4]); b.position.copy(curve.getPoint((k + 0.5) / 4)); b.position.y -= 0.06; b.castShadow = true; g.add(b); }
        this.add(g, 0.1);
      }
      const box = new THREE.BoxGeometry(1, 1, 1), bow = new THREE.TorusGeometry(0.13, 0.05, 6, 10);
      const wraps = [[0xc8102e, 0xffd24a], [0x1d7a35, 0xd8202a], [0x2453b8, 0xf2f2f2], [0xf2f2f2, 0xd8202a], [0x7a2bb8, 0xffd24a], [0xffc94a, 0x1d7a35]];
      const wm = wraps.map(([a, b]) => [M(a, { roughness: 0.55 }), M(b, { roughness: 0.3, metalness: 0.35 })]);
      for (let i = 0; i < 18; i++) { // tiny presents: wrapped box, two ribbons and a bow
        const [wa, wb] = wm[i % wm.length], g = new THREE.Group(), w = G.rand(0.8, 1.25), h = G.rand(0.7, 1.15);
        const b = new THREE.Mesh(box, wa); b.scale.set(w, h, 1); b.castShadow = true; g.add(b);
        const r1 = new THREE.Mesh(box, wb); r1.scale.set(w * 1.02, h * 1.02, 0.2); g.add(r1);
        const r2 = new THREE.Mesh(box, wb); r2.scale.set(0.2, h * 1.02, 1.02); g.add(r2);
        for (const s of [-1, 1]) { const t = new THREE.Mesh(bow, wb); t.position.set(s * 0.12, h / 2 + 0.08, 0); t.rotation.set(0, Math.PI / 2, s * 0.5); g.add(t); }
        g.userData.hh = h / 2; this.add(g, 0);
      }
      this.t = -1;
    },
    add(g, hh) { g.visible = false; this.scene.add(g); this.items.push({ g, p: new V(), v: new V(), w: new V(), s: 1, hh, rest: false, fade: 0 }); },
    explode(pos, dir) {
      const at = tv3.set(pos.x, pos.y, pos.z);
      if (G.SET.gore !== false) {
        G.Gore.burst(at, dir, 2.4); G.BloodFX.burst(at, tv.set(0, 1, 0), 2.6);
        G.Blood.spray(tv2.set(at.x, at.y + 0.8, at.z), tv.set(0, 1, 0), 120, 14, 1.6, 2.5, 0.8);
      } else G.fx.snowBurst(at, 3);
      G.fx.flash(at, 5, [1, 0.35, 0.25], 0.3); G.fx.snowBurst(at, 2);
      for (const it of this.items) {
        const a = Math.random() * 6.283, sp = G.rand(3, 11), big = it.hh === 0.1;
        it.s = big ? G.rand(0.9, 1.3) : G.rand(0.16, 0.3);
        it.p.set(at.x + G.rand(-0.3, 0.3), at.y + G.rand(0.2, 1.2), at.z + G.rand(-0.3, 0.3));
        it.v.set(Math.cos(a) * sp + dir.x * 4, G.rand(6, 15), Math.sin(a) * sp + dir.z * 4);
        it.w.set(G.rand(-9, 9), G.rand(-9, 9), G.rand(-9, 9)); it.rest = false; it.fade = 0;
        it.g.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); it.g.scale.setScalar(it.s); it.g.position.copy(it.p); it.g.visible = true;
      }
      this.t = 0;
    },
    clear() { for (const it of this.items) if (it.g.visible) it.fade = 1.2; },
    update(dt) {
      if (this.t < 0) return; this.t += dt; const w = G.world; let any = false;
      for (const it of this.items) {
        if (!it.g.visible) continue; any = true;
        if (it.fade > 0) { it.fade -= dt; const k = Math.max(0, it.fade / 1.2); it.g.scale.setScalar(it.s * k); if (it.fade <= 0) it.g.visible = false; }
        if (it.rest) continue;
        it.v.y -= 20 * dt; it.p.addScaledVector(it.v, dt);
        const hh = (it.hh === 0.1 ? 0.08 : (it.g.userData.hh || 0.5)) * it.s, fl = w.groundAt(it.p.x, it.p.z) + hh;
        if (it.p.y < fl) {
          it.p.y = fl; it.v.y = Math.abs(it.v.y) > 2 ? -it.v.y * 0.32 : 0; it.v.x *= 0.62; it.v.z *= 0.62; it.w.multiplyScalar(0.55);
          if (it.hh === 0) { it.g.rotation.x = G.damp(it.g.rotation.x, Math.round(it.g.rotation.x / 1.5708) * 1.5708, 10, dt); it.g.rotation.z = G.damp(it.g.rotation.z, Math.round(it.g.rotation.z / 1.5708) * 1.5708, 10, dt); }
          else it.g.rotation.x = G.damp(it.g.rotation.x, 0, 8, dt);
          if (Math.hypot(it.v.x, it.v.y, it.v.z) < 0.4) it.rest = true;
        }
        it.g.rotation.x += it.w.x * dt; it.g.rotation.y += it.w.y * dt; it.g.rotation.z += it.w.z * dt;
        it.g.position.copy(it.p);
      }
      if (!any) this.t = -1;
    },
    rebase(dx, dz) { for (const it of this.items) { it.p.x -= dx; it.p.z -= dz; it.g.position.copy(it.p); } },
  };
})();
