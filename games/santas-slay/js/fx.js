// Pooled visual effects: particles, shock rings, vapor cone, hand trails, speed streaks, reentry plasma.
(function () {
  const PV = `
attribute float aSize; attribute vec4 aCol; varying vec4 vCol; uniform float uScale;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0);
  gl_PointSize = clamp(aSize * uScale / max(0.1, -mv.z), 0.0, 512.0);
  gl_Position = projectionMatrix * mv; vCol = aCol;
  #include <logdepthbuf_vertex>
}`;
  const PF = `uniform float uOutPow;

varying vec4 vCol;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
  #include <logdepthbuf_fragment>
  vec2 c = gl_PointCoord*2.0-1.0; float r = dot(c,c); if (r > 1.0) discard;
  float a = 1.0 - r; a *= a; gl_FragColor = vec4(vCol.rgb, vCol.a * a);  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(uOutPow));
}`;

  class PSys {
    constructor(scene, max, additive) {
      this.max = max; this.i = 0;
      this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3);
      this.life = new Float32Array(max); this.ml = new Float32Array(max);
      this.s0 = new Float32Array(max); this.s1 = new Float32Array(max);
      this.c = new Float32Array(max * 4); this.drag = new Float32Array(max); this.grav = new Float32Array(max);
      this.size = new Float32Array(max); this.col = new Float32Array(max * 4);
      const g = new THREE.BufferGeometry();
      this.pa = new THREE.BufferAttribute(this.p, 3); this.pa.setUsage(THREE.DynamicDrawUsage);
      this.sa = new THREE.BufferAttribute(this.size, 1); this.sa.setUsage(THREE.DynamicDrawUsage);
      this.ca = new THREE.BufferAttribute(this.col, 4); this.ca.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('position', this.pa); g.setAttribute('aSize', this.sa); g.setAttribute('aCol', this.ca);
      this.mat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uScale: G.U.uPointScale, uOutPow: G.U.uOutPow } });
      this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = additive ? 5 : 4;
      scene.add(this.pts);
    }
    emit(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, drag = 1, grav = 0) {
      const i = this.i; this.i = (i + 1) % this.max;
      this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
      this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
      this.life[i] = life; this.ml[i] = life; this.s0[i] = s0; this.s1[i] = s1;
      this.c[i * 4] = r; this.c[i * 4 + 1] = g; this.c[i * 4 + 2] = b; this.c[i * 4 + 3] = a;
      this.drag[i] = drag; this.grav[i] = grav;
    }
    update(dt) {
      const { p, v, life, ml, size, col, c } = this;
      for (let i = 0; i < this.max; i++) {
        if (life[i] <= 0) { if (size[i] !== 0) { size[i] = 0; col[i * 4 + 3] = 0; } continue; }
        life[i] -= dt;
        const k = Math.exp(-this.drag[i] * dt);
        v[i * 3] *= k; v[i * 3 + 1] = v[i * 3 + 1] * k - this.grav[i] * dt; v[i * 3 + 2] *= k;
        p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt;
        const t = 1 - Math.max(0, life[i]) / ml[i];
        size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * t;
        col[i * 4] = c[i * 4]; col[i * 4 + 1] = c[i * 4 + 1]; col[i * 4 + 2] = c[i * 4 + 2];
        col[i * 4 + 3] = c[i * 4 + 3] * (1 - t) * Math.min(1, t * 8 + 0.3);
      }
      this.pa.needsUpdate = this.sa.needsUpdate = this.ca.needsUpdate = true;
    }
    shift(dx, dz) { for (let i = 0; i < this.max; i++) { this.p[i * 3] -= dx; this.p[i * 3 + 2] -= dz; } }
  }

  const RV = `attribute float aA; varying float vA;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
#include <logdepthbuf_vertex>
}`;
  const RF = `uniform float uOutPow;
uniform vec3 uColor; uniform float uOp; varying float vA;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
gl_FragColor = vec4(uColor, vA*uOp);  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(uOutPow));
}`;

  class Ribbon { // camera-facing trail strip
    constructor(scene, n, color, width) {
      this.n = n; this.w = width; this.pts = []; this.pos = new Float32Array(n * 2 * 3); this.al = new Float32Array(n * 2);
      const g = new THREE.BufferGeometry(); const idx = [];
      for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      g.setIndex(idx);
      this.pa = new THREE.BufferAttribute(this.pos, 3); this.aa = new THREE.BufferAttribute(this.al, 1);
      g.setAttribute('position', this.pa); g.setAttribute('aA', this.aa);
      this.mat = new THREE.ShaderMaterial({ vertexShader: RV, fragmentShader: RF, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color(color) }, uOp: { value: 0 }, uOutPow: G.U.uOutPow } });
      this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; scene.add(this.mesh);
    }
    push(p, t) { this.pts.unshift({ x: p.x, y: p.y, z: p.z, t }); if (this.pts.length > this.n) this.pts.pop(); }
    update(cam, now, op, maxAge) {
      this.mat.uniforms.uOp.value = op;
      while (this.pts.length && now - this.pts[this.pts.length - 1].t > maxAge) this.pts.pop();
      const P = this.pts, n = P.length; const tmp = Ribbon.t || (Ribbon.t = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
      for (let i = 0; i < this.n; i++) {
        const a = P[Math.min(i, n - 1)], b = P[Math.min(i + 1, n - 1)];
        if (!a) { this.al[i * 2] = this.al[i * 2 + 1] = 0; continue; }
        tmp[0].set(b.x - a.x, b.y - a.y, b.z - a.z);
        tmp[1].set(cam.position.x - a.x, cam.position.y - a.y, cam.position.z - a.z);
        tmp[2].crossVectors(tmp[0], tmp[1]); const l = tmp[2].length() || 1;
        const f = 1 - i / Math.max(1, n - 1), w = this.w * (0.3 + 0.7 * f) / l;
        this.pos.set([a.x + tmp[2].x * w, a.y + tmp[2].y * w, a.z + tmp[2].z * w, a.x - tmp[2].x * w, a.y - tmp[2].y * w, a.z - tmp[2].z * w], i * 6);
        this.al[i * 2] = this.al[i * 2 + 1] = i < n ? f * f : 0;
      }
      this.pa.needsUpdate = this.aa.needsUpdate = true;
    }
    shift(dx, dz) { for (const p of this.pts) { p.x -= dx; p.z -= dz; } }
  }

  const PLV = `varying vec3 vN; varying vec3 vV; varying vec3 vL;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){ vL = position; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz);
gl_Position = projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`;
  const PLF = `uniform float uOutPow;
uniform float uHeat; uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vL;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
float flick = 0.75 + 0.25*sin(uTime*40.0 + vL.z*9.0) * sin(uTime*23.0 + vL.x*13.0);
float front = smoothstep(-1.0, 1.0, vL.z);
vec3 col = mix(vec3(1.0,0.25,0.05), vec3(1.0,0.85,0.55), front*f);
gl_FragColor = vec4(col, uHeat * (0.25 + pow(f,1.6)) * flick * (0.4 + 0.6*front));  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(uOutPow));
}`;

  G.SHADERS_FX = { PV, PF, RV, RF, PLV, PLF };
  G.FX = class {
    constructor(scene) {
      this.scene = scene;
      this.dust = new PSys(scene, 2600, false);
      this.glow = new PSys(scene, 2400, true);
      // pooled rings
      this.rings = [];
      const rg = new THREE.RingGeometry(0.8, 1, 64);
      for (let i = 0; i < 16; i++) {
        const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        m.visible = false; m.renderOrder = 6; scene.add(m); this.rings.push({ m, t: 0, d: 0, r0: 0, r1: 0, op: 0 });
      }
      // vapor cone (sonic boom)
      const cg = new THREE.ConeGeometry(1, 2.2, 40, 1, true); cg.translate(0, -1.1, 0); cg.rotateX(-Math.PI / 2);
      this.cone = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xf2f6ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      this.cone.visible = false; this.cone.renderOrder = 7; scene.add(this.cone); this.coneT = 0;
      // trails
      this.trails = [new Ribbon(scene, 48, 0xbfd8ff, 0.09), new Ribbon(scene, 48, 0xbfd8ff, 0.09), new Ribbon(scene, 48, 0xffb36b, 0.12)];
      // speed streaks
      const N = 180; this.sN = N; this.sp = new Float32Array(N * 6); this.sd = [];
      for (let i = 0; i < N; i++) this.sd.push({ a: Math.random() * 6.283, r: G.rand(2.5, 16), z: G.rand(-60, 60) });
      const sg = new THREE.BufferGeometry(); this.sAttr = new THREE.BufferAttribute(this.sp, 3); sg.setAttribute('position', this.sAttr);
      this.streaks = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0, depthWrite: false }));
      this.streaks.frustumCulled = false; scene.add(this.streaks);
      // reentry plasma shell + bow shock + light
      const sph = new THREE.SphereGeometry(1, 32, 20);
      this.plasmaMat = new THREE.ShaderMaterial({ vertexShader: PLV, fragmentShader: PLF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uHeat: { value: 0 }, uTime: G.U.uTime, uOutPow: G.U.uOutPow } });
      this.plasma = new THREE.Mesh(sph, this.plasmaMat); this.plasma.renderOrder = 8; this.plasma.visible = false; scene.add(this.plasma);
      this.bow = new THREE.Mesh(sph, this.plasmaMat.clone()); this.bow.material.uniforms.uTime = G.U.uTime; this.bow.material.uniforms.uOutPow = G.U.uOutPow; this.bow.renderOrder = 8; this.bow.visible = false; scene.add(this.bow);
      this.light = new THREE.PointLight(0xff7a30, 0, 30, 2); scene.add(this.light);
      this.boomFlash = 0;
    }

    burstDust(pos, n, spd, size, col = [0.93, 0.95, 1.0], up = 0.35, life = 1.4) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, s = spd * (0.4 + Math.random() * 0.8);
        this.dust.emit(pos.x + Math.cos(a) * 0.5, pos.y + 0.2, pos.z + Math.sin(a) * 0.5, Math.cos(a) * s, s * up * Math.random(), Math.sin(a) * s,
          life * (0.6 + Math.random() * 0.6), size * 0.5, size * (1.5 + Math.random()), col[0], col[1], col[2], 0.55, 2.2, 0.6);
      }
    }
    snowBurst(pos, s = 1) { // snow thrown up from the ground: a fountain of powder plus glittering flakes
      const n = Math.round(30 + 140 * s);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, h = (2 + Math.random() * 6) * s, up = (5 + Math.random() * 12) * Math.sqrt(s);
        this.dust.emit(pos.x + Math.cos(a) * 0.4, pos.y + 0.1, pos.z + Math.sin(a) * 0.4, Math.cos(a) * h, up, Math.sin(a) * h,
          G.rand(0.9, 2.0), G.rand(0.4, 1.0) * (0.6 + s), G.rand(1.4, 3.2) * (0.6 + s), 0.95, 0.97, 1.0, 0.85, 1.1, 13);
      }
      for (let i = 0; i < n * 0.3; i++) { const a = Math.random() * 6.283, h = (1 + Math.random() * 4) * s;
        this.glow.emit(pos.x, pos.y + 0.3, pos.z, Math.cos(a) * h, (4 + Math.random() * 9) * Math.sqrt(s), Math.sin(a) * h, G.rand(0.6, 1.4), 0.12, 0.05, 0.85, 0.92, 1.0, 0.9, 0.8, 9); }
    }
    sparks(pos, dir, n, col = [1, 0.8, 0.45], spd = 9, size = 0.25) {
      for (let i = 0; i < n; i++) {
        const vx = dir.x * spd + G.rand(-1, 1) * spd * 0.6, vy = dir.y * spd + G.rand(-0.4, 1.2) * spd * 0.5, vz = dir.z * spd + G.rand(-1, 1) * spd * 0.6;
        this.glow.emit(pos.x, pos.y, pos.z, vx, vy, vz, G.rand(0.15, 0.4), size, size * 0.2, col[0], col[1], col[2], 1, 4, 6);
      }
    }
    flash(pos, size, col = [1, 0.9, 0.7], life = 0.12) { this.glow.emit(pos.x, pos.y, pos.z, 0, 0, 0, life, size, size * 1.6, col[0], col[1], col[2], 0.9, 0, 0); }
    ring(pos, normal, r0, r1, dur, color = 0xffe2b0, op = 0.8) {
      const R = this.rings.find((x) => !x.m.visible) || this.rings[0];
      R.m.visible = true; R.m.position.copy(pos); R.t = 0; R.d = dur; R.r0 = r0; R.r1 = r1; R.op = op;
      R.m.material.color.set(color);
      R.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    }
    groundShock(pos, radius, strength = 1) {
      const p = pos.clone(); p.y += 0.15;
      this.ring(p, new THREE.Vector3(0, 1, 0), 0.5, radius, 0.45 + strength * 0.25, 0xfff0d0, 0.9);
      this.ring(p, new THREE.Vector3(0, 1, 0), 0.3, radius * 0.6, 0.3, 0xffd28a, 0.6);
      this.burstDust(pos, Math.round(40 + strength * 90), 8 + strength * 16, 2 + strength * 2.5);
      for (let i = 0; i < 30 * strength; i++) { // debris chunks
        const a = Math.random() * 6.283, s = G.rand(4, 12) * strength;
        this.dust.emit(pos.x, pos.y + 0.3, pos.z, Math.cos(a) * s, G.rand(5, 13) * strength, Math.sin(a) * s, G.rand(0.6, 1.2), 0.35, 0.3, 0.86, 0.9, 0.97, 1, 0.3, 26);
      }
    }
    sonicBoom(pos, dir) {
      this.ring(pos, dir, 1, 60, 0.9, 0xffffff, 0.75);
      this.ring(pos, dir, 0.5, 26, 0.5, 0xdfe9ff, 0.9);
      this.cone.visible = true; this.coneT = 0.9; this.coneDir = dir.clone();
      for (let i = 0; i < 120; i++) {
        const a = Math.random() * 6.283; const u = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); u.applyQuaternion(q);
        const s = G.rand(10, 30);
        this.dust.emit(pos.x + u.x * 2, pos.y + u.y * 2, pos.z + u.z * 2, u.x * s, u.y * s, u.z * s, G.rand(0.8, 1.6), 3, 10, 0.92, 0.94, 0.98, 0.5, 2.5, 0);
      }
      this.boomFlash = 1;
    }
    update(dt, cam, player) {
      this.dust.update(dt); this.glow.update(dt);
      for (const R of this.rings) {
        if (!R.m.visible) continue; R.t += dt; const k = R.t / R.d;
        if (k >= 1) { R.m.visible = false; continue; }
        const e = 1 - Math.pow(1 - k, 3); const r = R.r0 + (R.r1 - R.r0) * e;
        R.m.scale.set(r, r, r); R.m.material.opacity = R.op * (1 - k);
      }
      // vapor cone follows the hero for a moment
      if (this.coneT > 0) {
        this.coneT -= dt; const k = 1 - this.coneT / 0.9;
        this.cone.position.copy(player.center);
        this.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), player.vel.lengthSq() > 1 ? player.vel.clone().normalize() : this.coneDir);
        const s = 1.2 + k * 3.5; this.cone.scale.set(s, s, s * 1.4); this.cone.material.opacity = 0.42 * (1 - k);
        if (this.coneT <= 0) this.cone.visible = false;
      }
      // trails
      const sp = player.vel.length(), heat = player.heat;
      const trailOp = G.sstep(60, 250, sp) * (1 - heat) * 0.8;
      if (trailOp > 0.01 || this.trails[0].pts.length) {
        player.rig.handWorld(0, Ribbon.h0 || (Ribbon.h0 = new THREE.Vector3())); player.rig.handWorld(1, Ribbon.h1 || (Ribbon.h1 = new THREE.Vector3()));
        player.rig.footWorld(Ribbon.f0 || (Ribbon.f0 = new THREE.Vector3()));
        if (trailOp > 0.01) { this.trails[0].push(Ribbon.h0, G.realNow); this.trails[1].push(Ribbon.f0, G.realNow); }
      }
      this.trails[0].update(cam, G.realNow, trailOp, 0.28); this.trails[1].update(cam, G.realNow, trailOp, 0.28);
      if (heat > 0.05) this.trails[2].push(player.center, G.realNow);
      this.trails[2].w = 0.6 + heat * 2.5; this.trails[2].update(cam, G.realNow, heat, 0.5);
      // streaks around the camera
      const sf = G.SET.speedFx ? G.sstep(30, 220, sp) * (0.25 + 0.75 * G.density(player.pos.y)) : 0;
      this.streaks.material.opacity = sf * 0.45;
      if (sf > 0.01) {
        const dir = player.vel.clone().normalize(); const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
        const a1 = new THREE.Vector3().crossVectors(dir, up).normalize(), a2 = new THREE.Vector3().crossVectors(a1, dir);
        const len = G.clamp(sp * 0.02, 0.8, 16), adv = Math.min(sp, 600) * dt * 0.6;
        for (let i = 0; i < this.sN; i++) {
          const s = this.sd[i]; s.z -= adv; if (s.z < -60) { s.z += 120; s.a = Math.random() * 6.283; s.r = G.rand(2.5, 16); }
          const ox = Math.cos(s.a) * s.r, oy = Math.sin(s.a) * s.r, c = cam.position;
          const bx = c.x + a1.x * ox + a2.x * oy + dir.x * s.z, by = c.y + a1.y * ox + a2.y * oy + dir.y * s.z, bz = c.z + a1.z * ox + a2.z * oy + dir.z * s.z;
          this.sp.set([bx, by, bz, bx - dir.x * len, by - dir.y * len, bz - dir.z * len], i * 6);
        }
        this.sAttr.needsUpdate = true;
      }
      // reentry plasma
      const hv = heat > 0.02;
      this.plasma.visible = this.bow.visible = hv;
      this.light.intensity = heat * 6;
      if (hv) {
        const d = player.vel.clone().normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
        this.plasma.position.copy(player.center).addScaledVector(d, 0.3); this.plasma.quaternion.copy(q); this.plasma.scale.set(1.05, 1.05, 2.6);
        this.plasmaMat.uniforms.uHeat.value = heat;
        this.bow.position.copy(player.center).addScaledVector(d, 1.2); this.bow.quaternion.copy(q);
        const b = 2.2 + heat * 1.4; this.bow.scale.set(b, b, b * 1.8); this.bow.material.uniforms.uHeat.value = heat * 0.45;
        this.light.position.copy(player.center).addScaledVector(d, 1.5);
        for (let i = 0; i < 10 * heat; i++) {
          const c = player.center;
          this.glow.emit(c.x + G.rand(-0.8, 0.8), c.y + G.rand(-0.8, 0.8), c.z + G.rand(-0.8, 0.8), -d.x * 20 + G.rand(-4, 4), -d.y * 20 + G.rand(-4, 4), -d.z * 20 + G.rand(-4, 4),
            G.rand(0.15, 0.4), 1.6 + heat * 2.5, 0.4, 1, 0.4 + Math.random() * 0.3, 0.12, 0.9 * heat, 1.5, 0);
        }
      }
      this.boomFlash = Math.max(0, this.boomFlash - dt * 2.5);
    }
    shift(dx, dz) {
      this.dust.shift(dx, dz); this.glow.shift(dx, dz);
      for (const R of this.rings) { R.m.position.x -= dx; R.m.position.z -= dz; }
      for (const t of this.trails) t.shift(dx, dz);
    }
  };
})();
