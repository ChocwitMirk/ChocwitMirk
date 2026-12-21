// Monster Wake add-on: shared plumbing (hit registry, neon FX pools, synth SFX, HUD overlay).
// Every system gets the same `ctx` object built in index.js.

export const COLORS = {
  cyan: 0x27f7ff, purple: 0xb44cff, green: 0x39ff6a, orange: 0xff9a1f, yellow: 0xfff23a,
  pink: 0xff3fb4, white: 0xffffff, blue: 0x3fa9ff, red: 0xff3355,
};

export function rand(a, b) { return a + Math.random() * (b - a); }
export function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

/** Neon line material that blooms (no tone mapping, additive). */
export const NEON_GAIN = 2.0;   // >1 = HDR so the game's bloom makes lines glow
export function neonLineMat(THREE, color, opacity = 1, gain = NEON_GAIN) {
  const m = new THREE.LineBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false,
  });
  m.color.multiplyScalar(gain); return m;
}
export function neonFillMat(THREE, color, opacity = 0.18, gain = 1.4) {
  const m = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
  m.color.multiplyScalar(gain); return m;
}

// ---------------------------------------------------------------------------
// Hit registry: anything the turret can shoot (shapes, orcas, power-up targets).
// entry = { pos: Vector3, radius, alive, kind, hit(dmg, point, weapon) }
// ---------------------------------------------------------------------------
export class HitRegistry {
  constructor(THREE) {
    this.list = new Set();
    this._ab = new THREE.Vector3(); this._ap = new THREE.Vector3(); this._c = new THREE.Vector3();
  }
  add(e) { this.list.add(e); return e; }
  remove(e) { this.list.delete(e); }

  /** Param t∈[0,1] along a→b of closest approach to e, or -1 if it misses. */
  _segT(a, b, e, pad) {
    const ab = this._ab.subVectors(b, a);
    const len2 = ab.lengthSq() || 1e-9;
    let t = this._ap.subVectors(e.pos, a).dot(ab) / len2;
    t = clamp(t, 0, 1);
    this._c.copy(a).addScaledVector(ab, t);
    const r = e.radius + pad;
    return this._c.distanceToSquared(e.pos) <= r * r ? t : -1;
  }

  /** First thing hit by segment a→b. Applies damage. Returns {entry, t} or null. */
  hitSegment(a, b, dmg, weapon = 'mg', pad = 0.4) {
    let best = null, bestT = 2;
    for (const e of this.list) {
      if (!e.alive) continue;
      const t = this._segT(a, b, e, pad);
      if (t >= 0 && t < bestT) { bestT = t; best = e; }
    }
    if (!best) return null;
    const p = this._c.copy(a).lerp(b, bestT);
    best.hit(dmg, p, weapon);
    return { entry: best, t: bestT };
  }

  /** Everything along segment (piercing beam). Damage applied to each. */
  pierceSegment(a, b, dmg, weapon = 'laser', pad = 0.6) {
    let n = 0;
    for (const e of this.list) {
      if (!e.alive) continue;
      const t = this._segT(a, b, e, pad);
      if (t >= 0) { e.hit(dmg, this._c.copy(a).lerp(b, t), weapon); n++; }
    }
    return n;
  }

  /** Everything within radius r of p. */
  sphere(p, r, dmg, weapon = 'emp', filter = null) {
    let n = 0;
    for (const e of this.list) {
      if (!e.alive || (filter && !filter(e))) continue;
      const rr = r + e.radius;
      if (e.pos.distanceToSquared(p) <= rr * rr) { e.hit(dmg, e.pos, weapon); n++; }
    }
    return n;
  }
}

// ---------------------------------------------------------------------------
// Shard burst pool: Geometry-Wars style neon line fragments.
// ---------------------------------------------------------------------------
export class Shards {
  constructor(THREE, scene, max = 2600) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.col = new Float32Array(max * 3); this.len = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    this.vbuf = new Float32Array(max * 6); this.cbuf = new Float32Array(max * 6);
    g.setAttribute('position', new THREE.BufferAttribute(this.vbuf, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.cbuf, 3).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.mesh = new THREE.LineSegments(g, m);
    this.mesh.frustumCulled = false;
    this.geo = g; this.tmpC = new THREE.Color();
    scene.add(this.mesh);
  }
  /** Firework: full-sphere burst, long glowing trails, crackles out at the end. */
  firework(p, color, count = 60, speed = 22, inherit = null) {
    const c = this.tmpC.set(color);
    for (let k = 0; k < count; k++) {
      const i = this.n < this.max ? this.n++ : (Math.random() * this.max) | 0;
      // even sphere distribution, shell-like (most sparks near full speed)
      const u = rand(-1, 1), th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      const s = speed * (k % 5 === 0 ? rand(0.3, 0.6) : rand(0.85, 1));
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      this.vel[i * 3] = r * Math.cos(th) * s + (inherit ? inherit.x : 0);
      this.vel[i * 3 + 1] = u * s + 3;
      this.vel[i * 3 + 2] = r * Math.sin(th) * s + (inherit ? inherit.z : 0);
      this.life[i] = this.maxLife[i] = rand(0.9, 1.6);
      this.len[i] = rand(0.08, 0.14);
      // white-hot core sparks mixed in
      const hot = k % 4 === 0 ? 0.6 : 0;
      this.col[i * 3] = c.r + (1 - c.r) * hot; this.col[i * 3 + 1] = c.g + (1 - c.g) * hot; this.col[i * 3 + 2] = c.b + (1 - c.b) * hot;
    }
  }
  burst(p, color, count = 24, speed = 14, inherit = null) {
    const c = this.tmpC.set(color);
    for (let k = 0; k < count; k++) {
      const i = this.n < this.max ? this.n++ : (Math.random() * this.max) | 0;
      const th = Math.random() * Math.PI * 2, ph = Math.acos(rand(-0.3, 1));
      const s = speed * rand(0.35, 1);
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      this.vel[i * 3] = Math.cos(th) * Math.sin(ph) * s + (inherit ? inherit.x : 0);
      this.vel[i * 3 + 1] = Math.cos(ph) * s * 0.8 + 2;
      this.vel[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * s + (inherit ? inherit.z : 0);
      this.life[i] = this.maxLife[i] = rand(0.45, 1.0);
      this.len[i] = rand(0.04, 0.09);
      this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b;
    }
  }
  update(dt) {
    let w = 0;
    for (let i = 0; i < this.n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) continue;
      // compact
      if (w !== i) {
        for (let k = 0; k < 3; k++) {
          this.pos[w * 3 + k] = this.pos[i * 3 + k]; this.vel[w * 3 + k] = this.vel[i * 3 + k]; this.col[w * 3 + k] = this.col[i * 3 + k];
        }
        this.life[w] = this.life[i]; this.maxLife[w] = this.maxLife[i]; this.len[w] = this.len[i];
      }
      const drag = Math.exp(-2.2 * dt);
      this.vel[w * 3] *= drag; this.vel[w * 3 + 2] *= drag; this.vel[w * 3 + 1] = this.vel[w * 3 + 1] * drag - 9 * dt;
      for (let k = 0; k < 3; k++) this.pos[w * 3 + k] += this.vel[w * 3 + k] * dt;
      const f = this.life[w] / this.maxLife[w], L = this.len[w];
      const tw = f < 0.35 ? (Math.random() < 0.55 ? 1.6 : 0.1) : 1;   // crackle / twinkle as sparks die
      for (let k = 0; k < 3; k++) {
        this.vbuf[w * 6 + k] = this.pos[w * 3 + k];
        this.vbuf[w * 6 + 3 + k] = this.pos[w * 3 + k] - this.vel[w * 3 + k] * L;
        this.cbuf[w * 6 + k] = this.col[w * 3 + k] * f * 2 * tw;
        this.cbuf[w * 6 + 3 + k] = this.col[w * 3 + k] * f * 0.3 * tw;
      }
      w++;
    }
    this.n = w;
    this.geo.setDrawRange(0, w * 2);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------
// Shattered glass: tumbling glowing triangle shards (one InstancedMesh, one draw call).
// ---------------------------------------------------------------------------
export class Glass {
  constructor(THREE, scene, max = 700) {
    this.max = max; this.n = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.6, 0, -0.45, -0.35, 0, 0.5, -0.3, 0.05], 3));
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.mesh = new THREE.InstancedMesh(g, m, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.count = 0; this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    // per-shard state
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3);
    this.ax = new Float32Array(max * 3); this.ang = new Float32Array(max); this.spin = new Float32Array(max);
    this.size = new Float32Array(max); this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.c = new Float32Array(max * 3); this.tmpC = new THREE.Color();
    this.waveHeight = null;
  }
  shatter(p, color, count = 16, speed = 11, size = 1, inherit = null) {
    const c = this.tmpC.set(color);
    for (let k = 0; k < count; k++) {
      const i = this.n < this.max ? this.n++ : (Math.random() * this.max) | 0;
      const u = rand(-0.4, 1), th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), s = speed * rand(0.4, 1);
      this.p[i * 3] = p.x + rand(-0.4, 0.4) * size; this.p[i * 3 + 1] = p.y + rand(-0.4, 0.4) * size; this.p[i * 3 + 2] = p.z + rand(-0.4, 0.4) * size;
      this.v[i * 3] = r * Math.cos(th) * s + (inherit ? inherit.x : 0); this.v[i * 3 + 1] = u * s + 4; this.v[i * 3 + 2] = r * Math.sin(th) * s + (inherit ? inherit.z : 0);
      let ax = rand(-1, 1), ay = rand(-1, 1), az = rand(-1, 1); const l = Math.hypot(ax, ay, az) || 1;
      this.ax[i * 3] = ax / l; this.ax[i * 3 + 1] = ay / l; this.ax[i * 3 + 2] = az / l;
      this.ang[i] = Math.random() * 6.28; this.spin[i] = rand(6, 18) * (Math.random() < 0.5 ? -1 : 1);
      this.size[i] = size * rand(0.18, 0.45); this.life[i] = this.maxLife[i] = rand(0.8, 1.5);
      this.c[i * 3] = c.r; this.c[i * 3 + 1] = c.g; this.c[i * 3 + 2] = c.b;
    }
  }
  update(dt) {
    const M = this.mesh.instanceMatrix.array, C = this.mesh.instanceColor.array;
    let w = 0;
    for (let i = 0; i < this.n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) continue;
      if (w !== i) {
        for (let k = 0; k < 3; k++) { this.p[w * 3 + k] = this.p[i * 3 + k]; this.v[w * 3 + k] = this.v[i * 3 + k]; this.ax[w * 3 + k] = this.ax[i * 3 + k]; this.c[w * 3 + k] = this.c[i * 3 + k]; }
        this.ang[w] = this.ang[i]; this.spin[w] = this.spin[i]; this.size[w] = this.size[i]; this.life[w] = this.life[i]; this.maxLife[w] = this.maxLife[i];
      }
      const drag = Math.exp(-1.2 * dt);
      this.v[w * 3] *= drag; this.v[w * 3 + 2] *= drag; this.v[w * 3 + 1] = this.v[w * 3 + 1] * drag - 14 * dt;
      for (let k = 0; k < 3; k++) this.p[w * 3 + k] += this.v[w * 3 + k] * dt;
      const wy = this.waveHeight ? this.waveHeight(this.p[w * 3], this.p[w * 3 + 2]) : 0;
      if (this.p[w * 3 + 1] < wy) { this.p[w * 3 + 1] = wy; this.v[w * 3 + 1] *= -0.25; this.v[w * 3] *= 0.5; this.v[w * 3 + 2] *= 0.5; this.spin[w] *= 0.6; }
      this.ang[w] += this.spin[w] * dt;
      // axis-angle rotation matrix * uniform scale, column-major
      const x = this.ax[w * 3], y = this.ax[w * 3 + 1], z = this.ax[w * 3 + 2], a = this.ang[w];
      const cs = Math.cos(a), sn = Math.sin(a), t = 1 - cs, s = this.size[w], o = w * 16;
      M[o] = (t * x * x + cs) * s; M[o + 1] = (t * x * y + sn * z) * s; M[o + 2] = (t * x * z - sn * y) * s; M[o + 3] = 0;
      M[o + 4] = (t * x * y - sn * z) * s; M[o + 5] = (t * y * y + cs) * s; M[o + 6] = (t * y * z + sn * x) * s; M[o + 7] = 0;
      M[o + 8] = (t * x * z + sn * y) * s; M[o + 9] = (t * y * z - sn * x) * s; M[o + 10] = (t * z * z + cs) * s; M[o + 11] = 0;
      M[o + 12] = this.p[w * 3]; M[o + 13] = this.p[w * 3 + 1]; M[o + 14] = this.p[w * 3 + 2]; M[o + 15] = 1;
      // glint: brightness flashes as the shard's face turns toward/away from you
      const f = this.life[w] / this.maxLife[w], glint = 0.6 + 1.6 * Math.abs(Math.sin(a * 1.7)) ** 8;
      for (let k = 0; k < 3; k++) C[w * 3 + k] = Math.min(3, this.c[w * 3 + k] * 1.8 * glint * Math.min(1, f * 2.5));
      w++;
    }
    this.n = w; this.mesh.count = w;
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------
// Bright additive flash sprites (the "pop" at the centre of an explosion).
// ---------------------------------------------------------------------------
export class Flashes {
  constructor(THREE, scene, max = 24) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    this.items = [];
    for (let i = 0; i < max; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      s.visible = false; scene.add(s); this.items.push({ s, t: 0, dur: 0.3, size: 6 });
    }
    this.i = 0;
  }
  flash(p, color, size = 6, dur = 0.28) {
    const it = this.items[this.i++ % this.items.length];
    it.s.position.copy(p); it.s.material.color.set(color); it.s.visible = true; it.t = 0; it.dur = dur; it.size = size;
  }
  update(dt) {
    for (const it of this.items) {
      if (!it.s.visible) continue;
      it.t += dt; const f = it.t / it.dur;
      if (f >= 1) { it.s.visible = false; continue; }
      it.s.scale.setScalar(it.size * (0.4 + 0.8 * f)); it.s.material.opacity = (1 - f) * (1 - f) * 0.7;
    }
  }
}

// ---------------------------------------------------------------------------
// Expanding flat rings (splashes, EMP shockwave, telegraphs).
// ---------------------------------------------------------------------------
export class Rings {
  constructor(THREE, scene, max = 40) {
    this.items = [];
    const geo = new THREE.RingGeometry(0.86, 1, 48); geo.rotateX(-Math.PI / 2);
    for (let i = 0; i < max; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      m.visible = false; m.frustumCulled = false; scene.add(m);
      this.items.push({ mesh: m, t: 0, dur: 1, r0: 1, r1: 5, follow: null });
    }
    this.i = 0;
  }
  spawn(p, color, r0, r1, dur, { y = null, follow = null, sphere = false } = {}) {
    const it = this.items[this.i++ % this.items.length];
    it.mesh.position.copy(p); if (y !== null) it.mesh.position.y = y;
    it.mesh.material.color.set(color); it.mesh.visible = true;
    it.mesh.rotation.set(sphere ? Math.PI / 2 * Math.random() : 0, 0, 0);
    Object.assign(it, { t: 0, dur, r0, r1, follow });
    return it;
  }
  update(dt) {
    for (const it of this.items) {
      if (!it.mesh.visible) continue;
      it.t += dt;
      const f = it.t / it.dur;
      if (f >= 1) { it.mesh.visible = false; continue; }
      if (it.follow) it.mesh.position.addScaledVector(it.follow, dt);
      const r = it.r0 + (it.r1 - it.r0) * (1 - (1 - f) * (1 - f));
      it.mesh.scale.setScalar(r);
      it.mesh.material.opacity = (1 - f) * 1.4;
    }
  }
}

// ---------------------------------------------------------------------------
// Tiny WebAudio synth for add-on sounds (independent of the game's audio graph).
// ---------------------------------------------------------------------------
export class Sfx {
  constructor(isMuted) { this.ac = null; this.isMuted = isMuted || (() => false); this.last = {}; }
  _ctx() {
    if (!this.ac) { try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); this.out = this.ac.createGain(); this.out.gain.value = 0.35; this.out.connect(this.ac.destination); } catch { return null; } }
    if (this.ac.state === 'suspended') this.ac.resume();
    return this.ac;
  }
  tone(name, { type = 'square', f0 = 440, f1 = f0, dur = 0.12, vol = 0.3, minGap = 0.03, noise = false } = {}) {
    if (this.isMuted()) return;
    const ac = this._ctx(); if (!ac) return;
    const now = ac.currentTime;
    if (this.last[name] && now - this.last[name] < minGap) return;
    this.last[name] = now;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    g.connect(this.out);
    if (noise) {
      const len = Math.ceil(ac.sampleRate * dur), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(); s.buffer = b;
      const flt = ac.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.setValueAtTime(f0, now); flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
      s.connect(flt); flt.connect(g); s.start(now); s.stop(now + dur);
    } else {
      const o = ac.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
      o.connect(g); o.start(now); o.stop(now + dur);
    }
  }
  kill() { this.tone('kill', { type: 'square', f0: 900, f1: 120, dur: 0.18, vol: 0.12, minGap: 0.025 }); }
  boom() { this.tone('boom', { noise: true, f0: 1800, f1: 60, dur: 0.6, vol: 0.5, minGap: 0.08 }); }
  pickup() { this.tone('pu1', { type: 'triangle', f0: 400, f1: 1600, dur: 0.25, vol: 0.35 }); setTimeout(() => this.tone('pu2', { type: 'triangle', f0: 800, f1: 2400, dur: 0.25, vol: 0.3 }), 90); }
  laser() { this.tone('laser', { type: 'sawtooth', f0: 1400, f1: 1300, dur: 0.09, vol: 0.06, minGap: 0.07 }); }
  heavy() { this.tone('heavy', { noise: true, f0: 2600, f1: 300, dur: 0.07, vol: 0.18, minGap: 0.04 }); }
  charge(level) { this.tone('charge', { type: 'sine', f0: 200 + level * 900, f1: 220 + level * 950, dur: 0.08, vol: 0.08, minGap: 0.07 }); }
  emp() { this.tone('emp', { type: 'sawtooth', f0: 1200, f1: 50, dur: 0.7, vol: 0.4 }); this.boom(); }
  whale() { this.tone('whale', { type: 'sine', f0: 140, f1: 420, dur: 1.1, vol: 0.35, minGap: 0.5 }); setTimeout(() => this.tone('whale2', { type: 'sine', f0: 420, f1: 180, dur: 0.9, vol: 0.3 }), 700); }
  chomp() { this.tone('chomp', { noise: true, f0: 600, f1: 50, dur: 0.5, vol: 0.6 }); this.tone('chomp2', { type: 'square', f0: 90, f1: 40, dur: 0.4, vol: 0.4 }); }
  splash() { this.tone('splash', { noise: true, f0: 4000, f1: 400, dur: 0.45, vol: 0.25, minGap: 0.1 }); }
  shield() { this.tone('shield', { type: 'sine', f0: 300, f1: 900, dur: 0.4, vol: 0.3 }); }
  dolphin() { this.tone('dol', { type: 'sine', f0: 2200, f1: 3400, dur: 0.12, vol: 0.15, minGap: 0.15 }); }
}

// ---------------------------------------------------------------------------
// HUD overlay: callouts, active power-up chips, EMP charge meter, orca warnings.
// ---------------------------------------------------------------------------
export class AddonHud {
  constructor(parent = document.body) {
    const root = this.root = document.createElement('div');
    root.id = 'mw-addon-hud';
    root.innerHTML = `
      <style>
        #mw-addon-hud{position:fixed;inset:0;pointer-events:none;z-index:40;font-family:'Orbitron','Audiowide',Impact,sans-serif;color:#fff}
        #mw-addon-hud .callout{position:absolute;left:50%;top:22%;transform:translate(-50%,0) scale(1);font-size:clamp(18px,3vw,34px);letter-spacing:.08em;text-shadow:0 0 8px currentColor,0 0 22px currentColor;opacity:0;transition:opacity .25s,transform .25s;white-space:nowrap}
        #mw-addon-hud .callout.show{opacity:1;transform:translate(-50%,0) scale(1.08)}
        #mw-addon-hud .chips{position:absolute;left:18px;bottom:130px;display:flex;flex-direction:column;gap:6px}
        #mw-addon-hud .chip{min-width:170px;padding:5px 10px;border:2px solid currentColor;border-radius:6px;background:rgba(10,0,25,.55);font-size:13px;letter-spacing:.08em;box-shadow:0 0 10px currentColor inset,0 0 10px currentColor}
        #mw-addon-hud .chip .bar{height:4px;margin-top:4px;background:currentColor;transform-origin:left}
        #mw-addon-hud .chip .who{opacity:.75;font-size:10px}
        #mw-addon-hud .emp{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;opacity:0}
        #mw-addon-hud .warn{position:absolute;top:50%;font-size:clamp(20px,3vw,36px);color:#9ff;text-shadow:0 0 10px #4ff,0 0 24px #4ff;opacity:0;transform:translateY(-50%)}
        #mw-addon-hud .warn.l{left:4%} #mw-addon-hud .warn.r{right:4%}
        #mw-addon-hud .warn.show{opacity:1;animation:mwblink .25s steps(2) infinite}
        #mw-addon-hud .kills{position:absolute;right:18px;top:132px;font-size:14px;letter-spacing:.1em;color:#27f7ff;text-shadow:0 0 8px #27f7ff}
        @keyframes mwblink{50%{opacity:.35}}
      </style>
      <div class="callout"></div><div class="chips"></div><div class="emp"></div>
      <div class="warn l">◀ ORCA</div><div class="warn r">ORCA ▶</div><div class="kills"></div>`;
    parent.appendChild(root);
    this.callEl = root.querySelector('.callout'); this.chipsEl = root.querySelector('.chips');
    this.empEl = root.querySelector('.emp'); this.warnL = root.querySelector('.warn.l'); this.warnR = root.querySelector('.warn.r');
    this.killsEl = root.querySelector('.kills');
    this.chips = new Map(); this._callT = 0;
  }
  callout(text, color = '#27f7ff', secs = 1.8) {
    this.callEl.textContent = text; this.callEl.style.color = color;
    this.callEl.classList.add('show'); this._callT = secs;
  }
  /** key, label, who ('DRIVER'/'GUNNER'), color, fraction remaining (0..1) — fraction<=0 removes. */
  chip(key, label, who, color, frac) {
    let c = this.chips.get(key);
    if (frac <= 0) { if (c) { c.el.remove(); this.chips.delete(key); } return; }
    if (!c) {
      const el = document.createElement('div'); el.className = 'chip';
      el.innerHTML = `<div class="who"></div><div class="lbl"></div><div class="bar"></div>`;
      this.chipsEl.appendChild(el); c = { el, bar: el.querySelector('.bar') }; this.chips.set(key, c);
    }
    c.el.style.color = color; c.el.querySelector('.lbl').textContent = label; c.el.querySelector('.who').textContent = who;
    c.bar.style.transform = `scaleX(${clamp(frac, 0, 1)})`;
  }
  emp(level) {
    if (level <= 0) { this.empEl.style.opacity = 0; return; }
    const deg = level * 360;
    this.empEl.style.opacity = 1;
    this.empEl.style.background = `conic-gradient(#7ff ${deg}deg, rgba(120,255,255,.12) ${deg}deg)`;
    this.empEl.style.mask = this.empEl.style.webkitMask = 'radial-gradient(circle, transparent 54%, #000 56%)';
    this.empEl.style.filter = `drop-shadow(0 0 ${4 + level * 12}px #4ff)`;
  }
  warn(side) { this.warnL.classList.toggle('show', side === 'l'); this.warnR.classList.toggle('show', side === 'r'); }
  kills(n) { this.killsEl.textContent = n ? `SHAPES DOWN ${n}` : ''; }
  update(dt) { if (this._callT > 0 && (this._callT -= dt) <= 0) this.callEl.classList.remove('show'); }
  dispose() { this.root.remove(); }
}

/** Canvas texture with a big glyph — used for pickup / target icons. */
export function iconTexture(THREE, glyph, color, ring = true) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.shadowColor = color; g.shadowBlur = 16;
  if (ring) { g.strokeStyle = color; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = '#fff'; g.font = `bold ${glyph.length > 2 ? 34 : 58}px Impact, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(glyph, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
