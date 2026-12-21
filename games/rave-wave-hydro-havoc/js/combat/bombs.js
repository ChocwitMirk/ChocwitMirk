import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { clamp } from '../core/math.js';
import { WHITE, MIST } from '../fx/spray.js';

const PINK = [3.2, 0.3, 2.4];
const CYAN = [0.3, 2.6, 3.2];
const GOLD = [3.2, 1.6, 0.3];

/**
 * Synth ball bombs: humming neon orbs that surface from the lagoon or fall from the sky
 * somewhere around the player, then home in. Touching the hull detonates them (heavy damage);
 * shooting them out of the air pops them harmlessly.
 *
 * Movement is relative to the boat (closing speed `relSpeed`), so a bomb takes a similar,
 * fair amount of time to reach you from any direction.
 */
export class SynthBombs {
  constructor({ spray, wakeBuffer, waves, terrain, audio, onShake, onHitBoat, onPopped }) {
    this.cfg = CONFIG.bombs;
    this.spray = spray;
    this.wake = wakeBuffer;
    this.waves = waves;
    this.terrain = terrain;
    this.audio = audio;
    this.onShake = onShake || (() => {});
    this.onHitBoat = onHitBoat || (() => {});
    this.onPopped = onPopped || (() => {});
    this.group = new THREE.Group();
    this.group.name = 'synth-bombs';
    this.enabled = false;
    this.level = 0;
    this.timer = this.cfg.firstDelay;
    this.popped = 0;
    this.hits = 0;
    this.pool = [];
    for (let i = 0; i < 8; i++) this.pool.push(this._make());
  }

  get active() { return this.pool.filter((b) => b.active); }

  reset() {
    for (const b of this.pool) this._deactivate(b);
    this.timer = this.cfg.firstDelay;
  }

  _make() {
    const root = new THREE.Group();
    root.visible = false;
    const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(), fog: true });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 14), coreMat);
    root.add(core);
    // faceted cage
    const cageMat = new THREE.LineBasicMaterial({ color: new THREE.Color().setRGB(...CYAN), fog: true });
    const cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.3, 1)), cageMat);
    root.add(cage);
    // orbiting equalizer rings
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...GOLD), fog: true });
    const rings = [];
    for (let i = 0; i < 2; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1.65 + i * 0.25, 0.05, 6, 40), ringMat);
      root.add(r);
      rings.push(r);
    }
    // spikes = little speaker cones
    const spikeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.2, 0.2, 1.6), fog: true });
    const spikeGeo = new THREE.ConeGeometry(0.16, 0.55, 6);
    const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const d of dirs) {
      const s = new THREE.Mesh(spikeGeo, spikeMat);
      const v = new THREE.Vector3(...d);
      s.position.copy(v).multiplyScalar(0.95);
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      cage.add(s);
    }
    this.group.add(root);
    return { root, core, coreMat, cage, rings, active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, hp: 0, flash: 0, beepT: 0, state: 'seek', seed: 0 };
  }

  _deactivate(b) {
    b.active = false;
    b.root.visible = false;
  }

  /** Start spawning (race start) or stop (title screen / finish). */
  setEnabled(on) {
    this.enabled = on;
    if (on) this.timer = Math.min(this.timer, this.cfg.firstDelay);
  }

  spawn(ph, time, opts = {}) {
    const b = this.pool.find((q) => !q.active);
    if (!b) return null;
    const c = this.cfg;
    // somewhere around the boat, biased toward the front half so a solo gunner can see it coming
    const [fx, fz] = ph.forward;
    const ahead = Math.random() < 0.75;
    const ang = (ahead ? (Math.random() - 0.5) * 2.2 : Math.PI + (Math.random() - 0.5) * 2.6) + Math.atan2(fx, fz);
    const dist = opts.dist ?? c.spawnDist[0] + Math.random() * (c.spawnDist[1] - c.spawnDist[0]);
    let x = ph.x + Math.sin(ang) * dist, z = ph.z + Math.cos(ang) * dist;
    const floor = this.terrain.heightAt(x, z);
    const fromWater = floor < -3 && Math.random() < 0.6;
    const surface = this.waves.heightAt(x, z, time);
    b.active = true;
    b.root.visible = true;
    b.x = x; b.z = z;
    b.y = fromWater ? surface - 2.5 : Math.max(surface, floor) + 55 + Math.random() * 20;
    b.vx = 0; b.vz = 0; b.vy = fromWater ? 9 : -24;
    b.state = fromWater ? 'rise' : 'fall';
    b.cruise = 3 + Math.random() * 3;
    b.age = 0; b.hp = c.hp; b.flash = 0; b.beepT = 0;
    b.seed = Math.random() * 100;
    if (fromWater) this._splash(x, surface, z, 1.0);
    this.audio?.bombSpawn?.();
    return b;
  }

  update(dt, time, ph) {
    const c = this.cfg;
    // spawning
    if (this.enabled && !ph.dead) {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (this.active.length < c.maxActive) this.spawn(ph, time);
        this.timer = c.interval[0] + Math.random() * (c.interval[1] - c.interval[0]);
        this.timer *= Math.max(0.55, 1 - this.level * 0.15);
      }
    }

    const rel = c.relSpeed + c.relSpeedPerLap * this.level;
    for (const b of this.pool) {
      if (!b.active) continue;
      b.age += dt;
      const surface = this.waves.heightAt(b.x, b.z, time);
      const ground = Math.max(surface, this.terrain.heightAt(b.x, b.z));
      const tx = ph.x + ph.vx * 0.5, tz = ph.z + ph.vz * 0.5;
      const dx = tx - b.x, dz = tz - b.z;
      const dh = Math.hypot(dx, dz) || 1;

      if (b.state === 'rise') {
        b.vy = Math.max(2, b.vy - 9 * dt);
        b.y += b.vy * dt;
        if (b.y > ground + b.cruise) b.state = 'seek';
      } else if (b.state === 'fall') {
        b.y += b.vy * dt;
        if (b.y < ground + b.cruise + 4) b.state = 'seek';
      }

      // homing: ride along with the boat's velocity, close in at `rel`, weave like a synth LFO
      const wob = Math.sin(time * 2.3 + b.seed) * 0.35;
      const sx = dx / dh, sz = dz / dh;
      const wx = sx * Math.cos(wob) - sz * Math.sin(wob), wz = sx * Math.sin(wob) + sz * Math.cos(wob);
      const k = b.state === 'seek' ? 1 : 0.4;
      const tvx = ph.vx + wx * rel * k, tvz = ph.vz + wz * rel * k;
      const steer = 1 - Math.exp(-dt * 3);
      b.vx += (tvx - b.vx) * steer;
      b.vz += (tvz - b.vz) * steer;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      if (b.state === 'seek') {
        // hover above the water, dropping to hull height for the final approach
        const want = dh < 25 ? ph.y + 0.8 : ground + b.cruise + Math.sin(time * 3 + b.seed) * 0.8;
        b.y += (want - b.y) * (1 - Math.exp(-dt * 2.5));
        b.y = Math.max(b.y, ground + 0.6);
      }

      // look & sound: pulse faster as it closes in
      const d3 = Math.hypot(ph.x - b.x, ph.y + 0.5 - b.y, ph.z - b.z);
      const urgency = clamp(1 - d3 / 120, 0, 1);
      const rate = 2 + urgency * 14;
      const pulse = 0.5 + 0.5 * Math.sin(time * rate * Math.PI + b.seed);
      const col = b.flash > 0 ? [5, 5, 5] : mix(PINK, CYAN, pulse);
      const glow = 0.8 + urgency * 0.8;
      b.coreMat.color.setRGB(col[0] * glow, col[1] * glow, col[2] * glow);
      b.flash = Math.max(0, b.flash - dt);
      b.core.scale.setScalar(1 + 0.12 * pulse + (b.flash > 0 ? 0.25 : 0));
      b.cage.rotation.set(time * 0.7 + b.seed, time * 1.1, 0);
      b.rings[0].rotation.set(time * 2.1, b.seed, 0);
      b.rings[1].rotation.set(b.seed, time * -1.7, Math.PI / 2);
      b.root.position.set(b.x, b.y, b.z);

      b.beepT -= dt;
      if (b.beepT <= 0 && d3 < 130) {
        b.beepT = 0.12 + (1 - urgency) * 0.9;
        this.audio?.bombBeep?.(urgency);
      }

      // contact with the boat
      if (!ph.dead && d3 < c.hitRadius) {
        this._detonate(b, true);
        const nx = (ph.x - b.x) / (d3 || 1), nz = (ph.z - b.z) / (d3 || 1);
        this.onHitBoat(b, nx, nz);
        continue;
      }
      if (b.age > c.life) this._detonate(b, false, true);
    }
  }

  /** Segment test for tracers. Returns true if a bomb absorbed the round. */
  hitSegment(x0, y0, z0, x1, y1, z1, damage) {
    const R = this.cfg.radius + 0.6;
    let best = null, bestT = Infinity;
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const L2 = dx * dx + dy * dy + dz * dz || 1;
    for (const b of this.pool) {
      if (!b.active) continue;
      const t = clamp(((b.x - x0) * dx + (b.y - y0) * dy + (b.z - z0) * dz) / L2, 0, 1);
      const px = x0 + dx * t - b.x, py = y0 + dy * t - b.y, pz = z0 + dz * t - b.z;
      if (px * px + py * py + pz * pz < R * R && t < bestT) { bestT = t; best = b; }
    }
    if (!best) return false;
    best.hp -= damage;
    best.flash = 0.06;
    this._sparks(x0 + dx * bestT, y0 + dy * bestT, z0 + dz * bestT);
    if (best.hp <= 0) {
      this._detonate(best, false);
      this.popped++;
      this.onPopped(best);
    } else this.audio?.ping?.();
    return true;
  }

  /** Ray (THREE.Ray) → distance to the nearest bomb, or null. Used to snap the co-op crosshair. */
  rayDistance(ray) {
    let best = null;
    const v = new THREE.Vector3();
    for (const b of this.pool) {
      if (!b.active) continue;
      v.set(b.x, b.y, b.z);
      const d = ray.distanceSqToPoint(v);
      if (d < (this.cfg.radius + 1.2) ** 2) {
        const t = v.sub(ray.origin).dot(ray.direction);
        if (t > 0 && (best === null || t < best)) best = t;
      }
    }
    return best;
  }

  _detonate(b, onBoat, fizzle = false) {
    const surface = this.waves.heightAt(b.x, b.z, 0);
    const S = this.spray;
    const n = fizzle ? 40 : onBoat ? 220 : 160;
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      const v = (fizzle ? 4 : 9) + Math.random() * (fizzle ? 4 : 14);
      const col = i % 3 === 0 ? CYAN : i % 3 === 1 ? PINK : GOLD;
      S.emit(b.x, b.y, b.z, Math.cos(a) * s * v, u * v + 3, Math.sin(a) * s * v,
        0.25 + Math.random() * 0.45, 0.5 + Math.random() * 0.7, 0.95, col, 1.2, 1.6);
    }
    if (!fizzle) {
      for (let i = 0; i < 18; i++) {
        S.emit(b.x, b.y, b.z, (Math.random() - 0.5) * 4, 1 + Math.random() * 2, (Math.random() - 0.5) * 4,
          2 + Math.random() * 1.5, 1.2 + Math.random(), 0.25, [0.5, 0.15, 0.6], 1.6, 2.5);
      }
    }
    // low over the water → a column of spray and a ring on the surface
    if (b.y - surface < 6) {
      this._splash(b.x, surface, b.z, fizzle ? 0.6 : 1.6);
    }
    this.onShake(fizzle ? 0.1 : onBoat ? 1.1 : 0.45);
    if (fizzle) this.audio?.splash?.(0.3);
    else this.audio?.bombPop?.(onBoat);
    this._deactivate(b);
  }

  _splash(x, surface, z, k) {
    const S = this.spray;
    for (let i = 0; i < 70 * k; i++) {
      const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 4 * k;
      S.emit(x + Math.cos(a) * 0.8, surface + 0.1, z + Math.sin(a) * 0.8, Math.cos(a) * v, 3 + Math.random() * 7 * k, Math.sin(a) * v,
        0.3 + Math.random() * 0.4, 0.8 + Math.random() * 0.6, 0.85, WHITE, 1.6, 0.6);
    }
    S.emit(x, surface + 1, z, 0, 1.5, 0, 2.5 * k, 1.4, 0.15, MIST, 2, 2);
    this.wake.addRipple(x, z, 0.35 * k, 6, 3);
  }

  _sparks(x, y, z) {
    for (let i = 0; i < 6; i++) {
      this.spray.emit(x, y, z, (Math.random() - 0.5) * 10, (Math.random() - 0.2) * 8, (Math.random() - 0.5) * 10,
        0.12 + Math.random() * 0.1, 0.25 + Math.random() * 0.2, 1, GOLD, 0.5, 2);
    }
  }
}

function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
