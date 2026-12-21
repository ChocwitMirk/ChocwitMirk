import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { clamp, damp, dampAngle, smoothstep } from '../core/math.js';
import { WHITE, MIST } from '../fx/spray.js';

/**
 * Ambient wildlife: a pod of neon dolphins that sometimes escorts the player at speed.
 * After you hold a fast pace for a few seconds there is a chance they catch up from behind,
 * porpoise alongside the hull (splashing and rippling the real water), then peel off and
 * dive when you slow down, near the shore, or after a while.
 *
 * Pure set dressing: no colliders, no damage. Tuning lives in CONFIG.dolphins.
 */
export class DolphinPod {
  constructor({ toon, spray, wakeBuffer, waves, terrain, audio, onAppear }) {
    this.cfg = CONFIG.dolphins;
    this.spray = spray;
    this.wake = wakeBuffer;
    this.waves = waves;
    this.terrain = terrain;
    this.audio = audio;
    this.onAppear = onAppear || (() => {});

    this.group = new THREE.Group();
    this.group.name = 'dolphins';
    this.state = 'idle'; // idle → arriving → escort → leaving → idle
    this.fastTime = 0;
    this.cooldown = this.cfg.firstDelay;
    this.checkT = 0;
    this.timer = 0;
    this.side = 1;

    const mats = createDolphinMaterials(toon);
    this.members = [];
    for (let i = 0; i < this.cfg.maxPod; i++) {
      const model = createDolphinModel(toon, mats);
      model.root.visible = false;
      this.group.add(model.root);
      this.members.push({ model, x: 0, y: -5, z: 0, yaw: 0, pitch: 0, wasAbove: false, active: false });
    }
  }

  /** Force an encounter (debug / scripted moments). */
  summon(ph, time) {
    if (this.state === 'idle') this._begin(ph, time);
  }

  update(dt, time, ph, enabled = true) {
    const cfg = this.cfg;
    const spd = ph.dead ? 0 : Math.abs(ph.speedF);

    if (this.state === 'idle') {
      this.cooldown -= dt;
      this.fastTime = spd > cfg.minSpeed && !ph.airborne ? this.fastTime + dt : Math.max(0, this.fastTime - dt * 2);
      this.checkT += dt;
      if (enabled && this.cooldown <= 0 && this.fastTime > cfg.sustain && this.checkT > 1.5) {
        this.checkT = 0;
        if (Math.random() < cfg.chance && this._openWater(ph)) this._begin(ph, time);
      }
      return;
    }

    this.timer += dt;
    if (this.state === 'arriving' && this.timer > 2.2) this.state = 'escort';
    if (this.state === 'escort') {
      const slow = spd < cfg.minSpeed * 0.6;
      this.slowT = slow ? (this.slowT || 0) + dt : 0;
      if (this.slowT > 2 || this.timer > cfg.duration || !this._openWater(ph) || ph.dead) this._leave();
    }
    if (this.state === 'leaving' && this.timer > 4) {
      this.state = 'idle';
      this.cooldown = cfg.cooldown[0] + Math.random() * (cfg.cooldown[1] - cfg.cooldown[0]);
      this.fastTime = 0;
      for (const m of this.members) { m.active = false; m.model.root.visible = false; }
      return;
    }

    const [fx, fz] = ph.forward;
    const rx = -fz, rz = fx;
    // pace slightly faster than the boat so they visibly overtake and drop back
    const paceSpd = Math.max(spd, 12);

    for (const m of this.members) {
      if (!m.active) continue;
      // slot beside the boat, gently weaving
      const weave = Math.sin(time * 0.6 + m.seed * 5) * 2.2;
      let along = m.along + Math.sin(time * 0.37 + m.seed * 9) * 3;
      if (this.state === 'arriving') along = THREE.MathUtils.lerp(-28, along, smoothstep(0, 2.2, this.timer));
      if (this.state === 'leaving') along -= this.timer * 9;
      const lateral = this.side * (m.lateral + weave + (this.state === 'leaving' ? this.timer * 3 : 0));
      const tx = ph.x + fx * along + rx * lateral;
      const tz = ph.z + fz * along + rz * lateral;

      // horizontal motion chases the slot like a swimmer, not a rigid attachment
      const k = 1 - Math.exp(-dt * 2.4);
      const px = m.x, pz = m.z;
      m.x += (tx - m.x) * k + fx * paceSpd * dt * (1 - k);
      m.z += (tz - m.z) * k + fz * paceSpd * dt * (1 - k);
      const vx = (m.x - px) / Math.max(dt, 1e-4), vz = (m.z - pz) / Math.max(dt, 1e-4);
      const hs = Math.hypot(vx, vz);
      if (hs > 0.5) m.yaw = dampAngle(m.yaw, Math.atan2(vx, vz), 6, dt);

      // porpoising: arc out of the water, glide underneath, repeat
      const surface = this.waves.heightAt(m.x, m.z, time);
      const floor = this.terrain.heightAt(m.x, m.z);
      const canLeap = floor < -3 && this.state !== 'leaving';
      m.phase += dt / m.period;
      const u = m.phase % 1;
      const airFrac = 0.42;
      let y, vy;
      if (u < airFrac && canLeap) {
        const s = u / airFrac;
        y = surface - 0.9 + 4 * m.height * s * (1 - s);
        vy = (4 * m.height * (1 - 2 * s)) / (airFrac * m.period);
      } else {
        // below the surface: dip down and come back up for the next breach
        const s = canLeap ? (u - airFrac) / (1 - airFrac) : 0.5;
        const depth = (this.state === 'leaving' ? 2.5 + this.timer : 1.6) * Math.sin(s * Math.PI);
        y = surface - 0.9 - depth;
        vy = -Math.cos(s * Math.PI) * depth * 2;
      }
      m.y = damp(m.y, y, 18, dt);
      m.pitch = damp(m.pitch, Math.atan2(vy, Math.max(hs, 4)), 10, dt);

      // splash on every breach and re-entry
      const above = m.y > surface - 0.2;
      if (above !== m.wasAbove) this._splash(m, surface, hs, above);
      m.wasAbove = above;

      const root = m.model.root;
      root.visible = m.y > surface - 4.5;
      root.position.set(m.x, m.y, m.z);
      root.rotation.set(-m.pitch, m.yaw, Math.sin(time * 1.3 + m.seed) * 0.12);
      m.model.tail.rotation.x = Math.sin(time * (above ? 6 : 11) + m.seed * 3) * (above ? 0.18 : 0.35);
    }
  }

  _openWater(ph) {
    const [fx, fz] = ph.forward;
    // need deep water around and ahead of the boat on at least one side
    let ok = 0;
    for (const s of [-1, 1]) {
      const x = ph.x + fx * 12 - fz * s * 9, z = ph.z + fz * 12 + fx * s * 9;
      if (this.terrain.heightAt(x, z) < -4) { ok++; this.side = s; }
    }
    return ok > 0;
  }

  _begin(ph, time) {
    this.state = 'arriving';
    this.timer = 0;
    this.slowT = 0;
    const n = this.cfg.minPod + Math.floor(Math.random() * (this.cfg.maxPod - this.cfg.minPod + 1));
    const [fx, fz] = ph.forward;
    this.members.forEach((m, i) => {
      m.active = i < n;
      m.model.root.visible = false;
      if (!m.active) return;
      m.seed = Math.random();
      m.along = -1 + i * 3.4 + Math.random() * 1.5;
      m.lateral = 5.5 + i * 1.9 + Math.random();
      m.period = 1.5 + Math.random() * 0.6;
      m.height = 1.3 + Math.random() * 1.0;
      m.phase = Math.random();
      m.x = ph.x - fx * 30 + (-fz) * this.side * m.lateral;
      m.z = ph.z - fz * 30 + fx * this.side * m.lateral;
      m.y = this.waves.heightAt(m.x, m.z, time) - 2;
      m.yaw = ph.yaw;
      m.pitch = 0;
      m.wasAbove = false;
    });
    this.onAppear();
    this.audio?.chirp?.();
  }

  _leave() {
    this.state = 'leaving';
    this.timer = 0;
    this.audio?.chirp?.(0.6);
  }

  _splash(m, surface, speed, exiting) {
    const S = this.spray;
    const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
    const n = exiting ? 26 : 38;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 1.6;
      S.emit(m.x + Math.cos(a) * 0.5, surface + 0.1, m.z + Math.sin(a) * 0.5,
        fx * speed * 0.3 + Math.cos(a) * r * 2, 2 + Math.random() * (exiting ? 3.5 : 4.5), fz * speed * 0.3 + Math.sin(a) * r * 2,
        0.2 + Math.random() * 0.3, 0.6 + Math.random() * 0.5, 0.8, WHITE, 1.4, 0.8);
    }
    if (!exiting) S.emit(m.x, surface + 0.5, m.z, fx * speed * 0.2, 1.2, fz * speed * 0.2, 1.4, 1.2, 0.1, MIST, 1.6, 2.2);
    this.wake.addRipple(m.x, m.z, exiting ? 0.18 : 0.28, 4.5, 2.2);
    if (!exiting && Math.random() < 0.35) this.audio?.splash(0.12);
  }
}

// ------------------------------------------------------------------------- model

function createDolphinMaterials(toon) {
  return {
    body: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon.gradient }),
    fin: toon.mat(0x3a2a9e, { side: THREE.DoubleSide }),
    stripe: toon.neon(CONFIG.palette.neonCyan),
    eye: toon.neon([3.2, 0.4, 2.6]),
  };
}

/** Procedural cel-shaded dolphin, nose along +Z, ~2.5 m long. */
function createDolphinModel(toon, mats) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';

  // spindle body: lathe profile tail → melon → beak
  const prof = [
    [0.0, -1.3], [0.07, -1.22], [0.13, -1.0], [0.22, -0.65], [0.31, -0.25], [0.36, 0.1],
    [0.35, 0.38], [0.29, 0.66], [0.2, 0.86], [0.12, 0.95], [0.085, 1.02], [0.07, 1.15], [0.03, 1.24], [0.0, 1.27],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(prof, 20);
  body.rotateX(Math.PI / 2); // lathe axis y → z
  body.scale(0.9, 1, 1);
  // two-tone: violet-blue back, pale lilac belly, cyan flank band
  const pos = body.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  const back = new THREE.Color().setRGB(0.09, 0.08, 0.42);
  const flank = new THREE.Color().setRGB(0.18, 0.32, 0.85);
  const belly = new THREE.Color().setRGB(0.85, 0.72, 0.95);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), x = pos.getX(i);
    const a = Math.atan2(y, Math.abs(x) + 1e-4); // -π/2 belly .. +π/2 back
    c.copy(belly).lerp(flank, smoothstep(-0.9, -0.2, a)).lerp(back, smoothstep(-0.1, 0.6, a));
    col.set([c.r, c.g, c.b], i * 3);
  }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  body.computeVertexNormals();
  const bodyMesh = new THREE.Mesh(body, mats.body);
  toon.outline(bodyMesh, 0.025);
  root.add(bodyMesh);

  // glowing flank stripes
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const z = -0.9 + i * 0.13;
      const r = radiusAt(prof, z) * 0.9;
      pts.push(new THREE.Vector3(s * r * 0.97, -r * 0.18 + Math.sin(i * 0.5) * 0.03, z));
    }
    root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 4), mats.stripe));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mats.eye);
    eye.position.set(s * 0.2, 0.06, 0.8);
    root.add(eye);
  }

  // dorsal fin (swept back)
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.35, 0);
  dorsalShape.quadraticCurveTo(0.05, 0.25, -0.28, 0.5);
  dorsalShape.quadraticCurveTo(-0.2, 0.2, -0.32, 0);
  dorsalShape.lineTo(0.35, 0);
  const dorsal = new THREE.Mesh(new THREE.ShapeGeometry(dorsalShape, 6), mats.fin);
  dorsal.rotation.y = -Math.PI / 2; // shape x → world z
  dorsal.position.set(0, 0.28, -0.05);
  toon.outline(dorsal, 0.015);
  root.add(dorsal);

  // pectoral fins
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0.1);
  pecShape.quadraticCurveTo(0.3, 0.02, 0.42, -0.16);
  pecShape.quadraticCurveTo(0.2, -0.06, 0, -0.1);
  for (const s of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.ShapeGeometry(pecShape, 5), mats.fin);
    pec.position.set(s * 0.26, -0.16, 0.4);
    pec.rotation.set(-Math.PI / 2 + 0.3, s > 0 ? -0.5 : Math.PI + 0.5, s * -0.4);
    root.add(pec);
  }

  // tail stock + flukes (animated)
  const tail = new THREE.Group();
  tail.position.set(0, 0, -1.05);
  root.add(tail);
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0.05);
  flukeShape.quadraticCurveTo(0.25, 0.0, 0.48, -0.22);
  flukeShape.quadraticCurveTo(0.22, -0.12, 0, -0.08);
  flukeShape.quadraticCurveTo(-0.22, -0.12, -0.48, -0.22);
  flukeShape.quadraticCurveTo(-0.25, 0.0, 0, 0.05);
  const fluke = new THREE.Mesh(new THREE.ShapeGeometry(flukeShape, 6), mats.fin);
  fluke.rotation.x = Math.PI / 2; // lie flat, tips swept back toward -z
  fluke.position.z = -0.22;
  toon.outline(fluke, 0.012);
  tail.add(fluke);

  return { root, tail };
}

function radiusAt(prof, z) {
  for (let i = 1; i < prof.length; i++) {
    if (prof[i].y >= z) {
      const a = prof[i - 1], b = prof[i];
      return a.x + ((b.x - a.x) * (z - a.y)) / (b.y - a.y || 1);
    }
  }
  return 0;
}

void clamp;
