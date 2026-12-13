// Deformable snow (RDR2-style): a 64 m trail map that follows Santa. Everyone who walks through the snow ploughs a
// trench with boot pockets in it, pushing up a soft berm either side; bodies leave imprints, slams leave craters.
// Fresh snowfall slowly fills it all back in. The terrain shader reads the map for depth shading, normals and colour.
(function () {
  const N = 512, SIZE = 64, TX = SIZE / N; // 12.5 cm per texel
  const data = new Uint8Array(N * N).fill(128);
  const tex = new THREE.DataTexture(data, N, N, THREE.LuminanceFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const mod = (a) => ((a % N) + N) % N;

  G.Snow = {
    U: { uTrail: { value: tex }, uTrailI: { value: new THREE.Vector4(SIZE, 1 / SIZE, 0, 0) } },
    cx: null, cz: null, dirty: false, upT: 0, relaxT: 0, walkers: new Map(),
    // GLSL: signed trail height in -1 (deepest trench) .. +1 (berm), faded out at the edge of the window
    GLSL: `
uniform sampler2D uTrail; uniform vec4 uTrailI;
float trailH(vec2 a) { vec2 d = abs(a - uTrailI.zw); float m = 1.0 - smoothstep(uTrailI.x * 0.36, uTrailI.x * 0.46, max(d.x, d.y));
  return (texture2D(uTrail, a * uTrailI.y).r - 0.502) * 2.0 * m; }
`,
    abs(x, z) { return [x + G.origin.x, z + G.origin.z]; },
    follow(pos) { // keep the window centred on Santa, wiping texels that scroll in from the far side
      const [ax, az] = this.abs(pos.x, pos.z), cx = Math.floor(ax / TX), cz = Math.floor(az / TX);
      if (this.cx === null || Math.abs(cx - this.cx) >= N || Math.abs(cz - this.cz) >= N) { data.fill(128); this.dirty = true; }
      else {
        for (let x = Math.min(this.cx, cx); x < Math.max(this.cx, cx); x++) { const col = mod(x + (cx > this.cx ? N / 2 : -N / 2)); for (let z = 0; z < N; z++) data[z * N + col] = 128; this.dirty = true; }
        for (let z = Math.min(this.cz, cz); z < Math.max(this.cz, cz); z++) { const row = mod(z + (cz > this.cz ? N / 2 : -N / 2)); data.fill(128, row * N, row * N + N); this.dirty = true; }
      }
      this.cx = cx; this.cz = cz; this.U.uTrailI.value.set(SIZE, 1 / SIZE, (cx + 0.5) * TX, (cz + 0.5) * TX);
    },
    inWin(ax, az) { return this.cx !== null && Math.abs(ax / TX - this.cx) < N * 0.45 && Math.abs(az / TX - this.cz) < N * 0.45; },
    // press an ellipse (radii rx across, rz along, metres) into the snow; depth 0..1, berm 0..1
    stamp(x, z, rx, rz, yaw, depth, berm = 0.5) {
      const [ax, az] = this.abs(x, z); if (!this.inWin(ax, az)) return;
      const c = Math.cos(yaw), s = Math.sin(yaw), R = Math.max(rx, rz) * (berm > 0 ? 1.7 : 1.05);
      const x0 = Math.floor((ax - R) / TX), x1 = Math.ceil((ax + R) / TX), z0 = Math.floor((az - R) / TX), z1 = Math.ceil((az + R) / TX);
      for (let iz = z0; iz <= z1; iz++) {
        const wz = (iz + 0.5) * TX - az, row = mod(iz) * N;
        for (let ix = x0; ix <= x1; ix++) {
          const wx = (ix + 0.5) * TX - ax, lx = wx * c - wz * s, lz = wx * s + wz * c, d = Math.sqrt((lx / rx) * (lx / rx) + (lz / rz) * (lz / rz)), k = row + mod(ix);
          if (d < 1) { const t = d < 0.55 ? 1 : 1 - (d - 0.55) / 0.45, v = 128 - depth * 122 * t * t * (3 - 2 * t); if (v < data[k]) data[k] = v; }
          else if (berm > 0 && d < 1.7 && data[k] >= 122) { const t = 1 - Math.abs(d - 1.3) / 0.4; if (t > 0) { const v = Math.min(250, 128 + berm * 70 * t); if (v > data[k]) data[k] = v; } }
        }
      }
      this.dirty = true;
    },
    crater(pos, r, depth = 0.85) { this.stamp(pos.x, pos.z, r, r, 0, depth, 0.9); },
    imprint(pos, yaw, size) { this.stamp(pos.x, pos.z, 0.5 * size, 0.95 * size, yaw, 0.75, 0.55); }, // a body lying in the snow
    // walking: a shallow plough trench along the path plus a deeper boot pocket every stride, and a kick of powder
    walk(key, pos, yaw, size, grounded, puff, spd) {
      let w = this.walkers.get(key);
      if (!w) this.walkers.set(key, (w = { x: pos.x, z: pos.z, sx: pos.x, sz: pos.z, side: 1 }));
      if (!grounded) { w.x = w.sx = pos.x; w.z = w.sz = pos.z; return; }
      const dx = pos.x - w.x, dz = pos.z - w.z, d = Math.hypot(dx, dz);
      if (d > 30) { w.x = w.sx = pos.x; w.z = w.sz = pos.z; return; } // teleported / respawned
      if (d >= 0.14) {
        const n = Math.ceil(d / 0.14), my = Math.atan2(dx, dz);
        const fast = G.sstep(9, 60, spd || 0), n2 = Math.min(n, 60);
        for (let i = 1; i <= n2; i++) this.stamp(w.x + (dx * i) / n2, w.z + (dz * i) / n2, (0.27 + fast * 0.2) * size, 0.3 * size, my, 0.4 + fast * 0.25, 0.45 + fast * 0.3);
        w.x = pos.x; w.z = pos.z;
      }
      if (Math.hypot(pos.x - w.sx, pos.z - w.sz) >= 0.62 * size) {
        w.sx = pos.x; w.sz = pos.z; w.side = -w.side;
        const ox = Math.cos(yaw) * 0.12 * size * w.side, oz = -Math.sin(yaw) * 0.12 * size * w.side;
        this.stamp(pos.x + ox, pos.z + oz, 0.11 * size, 0.18 * size, yaw, 0.85, 0);
        if (puff && G.fx && d < 0.3) { const fx = pos.x + ox + Math.sin(yaw) * 0.25, fz = pos.z + oz + Math.cos(yaw) * 0.25; G.fx.burstDust(this._v.set(fx, pos.y + 0.05, fz), 3, 1.1 + puff * 0.8, 0.28 * size, undefined, 0.55, 0.55); }
      }
    },
    _v: new THREE.Vector3(),
    // how far a foot sinks here: deep in fresh powder, barely at all in an already-trodden trench
    sink(pos) {
      const [ax, az] = this.abs(pos.x, pos.z); if (!this.inWin(ax, az)) return 0.1;
      const v = data[mod(Math.floor(az / TX)) * N + mod(Math.floor(ax / TX))];
      return v >= 128 ? 0.11 : 0.11 * Math.max(0.25, 1 - (128 - v) / 110);
    },
    update(dt, p) {
      this.follow(p.pos);
      this.relaxT += dt;
      if (this.relaxT > 0.9) { this.relaxT = 0; for (let i = 0; i < data.length; i++) { const v = data[i]; if (v !== 128) data[i] = v < 128 ? v + 1 : v - 1; } this.dirty = true; } // light snowfall fills tracks in ~2 min
      this.upT -= dt; if (this.dirty && this.upT <= 0) { tex.needsUpdate = true; this.dirty = false; this.upT = 0.04; }
    },
  };
})();
