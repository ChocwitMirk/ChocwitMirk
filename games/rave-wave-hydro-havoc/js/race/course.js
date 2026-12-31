import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { clamp, wrapAngle } from '../core/math.js';
import { corridor } from '../world/terrainShape.js';

const TAU = Math.PI * 2;

/** Pure course geometry (no Three.js), shared by props, autopilot and the minimap. */
export function courseGeometry(points = CONFIG.course.gates) {
  const n = points.length;
  const gates = points.map(([x, z], i) => {
    const [px, pz] = points[(i - 1 + n) % n];
    const [nx, nz] = points[(i + 1) % n];
    // travel direction through the gate = bisector of incoming and outgoing legs
    const ix = x - px, iz = z - pz, il = Math.hypot(ix, iz);
    const ox = nx - x, oz = nz - z, ol = Math.hypot(ox, oz);
    let dx = ix / il + ox / ol, dz = iz / il + oz / ol;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl; dz /= dl;
    return { i, x, z, dx, dz, yaw: Math.atan2(dx, dz) };
  });
  const segs = gates.map((g, i) => {
    const h = gates[(i + 1) % n];
    const len = Math.hypot(h.x - g.x, h.z - g.z);
    return { a: g, b: h, len, ux: (h.x - g.x) / len, uz: (h.z - g.z) / len };
  });
  return { gates, segs, length: segs.reduce((s, q) => s + q.len, 0) };
}

/** Lane buoys: a pair at the middle of every leg, either side of the racing line. */
export function courseBuoys() {
  const { segs } = courseGeometry();
  const out = [];
  for (const s of segs) {
    for (const f of [0.35, 0.65]) {
      const mx = s.a.x + s.ux * s.len * f, mz = s.a.z + s.uz * s.len * f;
      for (const side of [-1, 1]) out.push([mx - s.uz * 17 * side, mz + s.ux * 17 * side, side]);
    }
  }
  return out;
}

/**
 * The race: neon arch gates, a guide line of chevrons on the water leading to the next gate,
 * a sky beam over the next gate, lap / checkpoint tracking, respawn points and the
 * autopilot target used for assisted steering while gunning.
 */
export class Course {
  constructor({ toon, waves, terrain }) {
    this.terrain = terrain;
    this.cfg = CONFIG.course;
    this.waves = waves;
    const geo = courseGeometry();
    this.gates = geo.gates;
    this.segs = geo.segs;
    this.length = geo.length;
    this.group = new THREE.Group();
    this.group.name = 'course';
    this.reset();
    this._buildGates(toon);
    this._buildGuide();
  }

  reset() {
    this.next = 0;          // gate the player must pass next
    this.lap = 0;           // 0 = before the start line
    this.lapStart = 0;
    this.lapTimes = [];
    this.best = null;
    this.raceStart = 0;
    this.finished = false;
    this.finishTime = 0;
    this.lastGate = -1;
    this.wrongWayT = 0;
    this._prevSide = null;
  }

  /** Forget which side of the next gate we were on (after teleports). */
  resync() { this._prevSide = null; }

  get nextGate() { return this.gates[this.next]; }

  get started() { return this.lap > 0 && !this.finished; }

  /** Where to put a destroyed / reset boat. */
  respawnPoint(fallback) {
    if (this.lastGate < 0) return fallback;
    const g = this.gates[this.lastGate];
    return { x: g.x + g.dx * 8, z: g.z + g.dz * 8, yaw: g.yaw };
  }

  /** Call every frame. Returns an array of race events. */
  update(dt, time, ph) {
    const events = [];
    const g = this.nextGate;
    const rx = ph.x - g.x, rz = ph.z - g.z;
    const along = rx * g.dx + rz * g.dz;
    const lateral = Math.abs(rx * -g.dz + rz * g.dx);
    const side = along >= 0;
    // passed = crossed the gate plane forwards, between the pylons (with some forgiveness)
    if (this._prevSide === false && side && lateral < this.cfg.gateHalfWidth + 4 && Math.abs(along) < 25 && !ph.dead) {
      events.push(...this._pass(time));
    } else {
      this._prevSide = side;
    }

    // wrong way: heading away from the next gate while moving
    const tg = this.nextGate;
    const toYaw = Math.atan2(tg.x - ph.x, tg.z - ph.z);
    const off = Math.abs(wrapAngle(toYaw - ph.yaw));
    const far = Math.hypot(tg.x - ph.x, tg.z - ph.z) > 30;
    this.wrongWayT = off > 2.2 && ph.speedF > 6 && far ? this.wrongWayT + dt : 0;

    this._animate(time, ph);
    return events;
  }

  _pass(time) {
    const ev = [];
    const i = this.next;
    this.lastGate = i;
    if (i === 0) {
      if (this.lap === 0 || this.finished) {
        // start (or restart after a finish)
        this.lap = 1; this.finished = false; this.lapTimes = [];
        this.raceStart = time; this.lapStart = time;
        ev.push({ type: 'start' });
      } else {
        const lt = time - this.lapStart;
        this.lapTimes.push(lt);
        const isBest = this.best === null || lt < this.best;
        if (isBest) this.best = lt;
        if (this.lap >= this.cfg.laps) {
          this.finished = true;
          this.finishTime = time - this.raceStart;
          ev.push({ type: 'finish', total: this.finishTime, lapTime: lt, best: isBest });
        } else {
          this.lap++;
          this.lapStart = time;
          ev.push({ type: 'lap', lap: this.lap, lapTime: lt, best: isBest, final: this.lap === this.cfg.laps });
        }
      }
    } else {
      ev.push({ type: 'gate', gate: i });
    }
    this.next = (i + 1) % this.gates.length;
    this._prevSide = false;
    return ev;
  }

  /**
   * Distance raced, for ranking boats: laps done × course length + how far along this lap.
   * `lap` 0 = still behind the start line (negative = distance to it).
   */
  progressOf(ph, next, lap) {
    const n = this.gates.length;
    if (lap <= 0) return -Math.hypot(ph.x - this.gates[0].x, ph.z - this.gates[0].z);
    if (!this._cum) { this._cum = []; let c = 0; for (const s of this.segs) { this._cum.push(c); c += s.len; } }
    const si = (next - 1 + n) % n, seg = this.segs[si];
    const t = clamp((ph.x - seg.a.x) * seg.ux + (ph.z - seg.a.z) * seg.uz, 0, seg.len);
    return (lap - 1) * this.length + this._cum[si] + t;
  }

  /** The player's progress (see progressOf). */
  progress(ph) { return this.progressOf(ph, this.next, this.finished ? this.cfg.laps + 1 : this.lap); }

  lapTime(time) { return this.lap > 0 && !this.finished ? time - this.lapStart : 0; }
  raceTime(time) { return this.finished ? this.finishTime : this.lap > 0 ? time - this.raceStart : 0; }

  /**
   * Assisted steering: steer toward a point further along the racing line, and away from
   * the banks. Returns a steer value in the boat's input convention.
   */
  autopilot(ph, terrain) { return this.steerToward(ph, terrain, this.next, 0); }

  /**
   * Steering toward the racing line for any boat: `next` is the gate that boat must pass next,
   * `lane` shifts its line sideways (metres, + = right of travel) so a pack of boats spreads out.
   */
  steerToward(ph, terrain, next, lane = 0, look = this.cfg.autopilotLookahead) {
    // project onto the leg that ends at the next gate
    const n = this.gates.length;
    const seg = this.segs[(next - 1 + n) % n];
    let t = (ph.x - seg.a.x) * seg.ux + (ph.z - seg.a.z) * seg.uz;
    t = clamp(t, 0, seg.len);
    let remaining = look, si = (next - 1 + n) % n, pos = t;
    let tx = seg.a.x + seg.ux * t, tz = seg.a.z + seg.uz * t;
    for (let k = 0; k < 3 && remaining > 0; k++) {
      const s = this.segs[si];
      const step = Math.min(remaining, s.len - pos);
      tx = s.a.x + s.ux * (pos + step) - s.uz * lane;
      tz = s.a.z + s.uz * (pos + step) + s.ux * lane;
      remaining -= step;
      si = (si + 1) % n; pos = 0;
    }
    const want = Math.atan2(tx - ph.x, tz - ph.z);
    let steer = clamp(-wrapAngle(want - ph.yaw) * 2.2, -1, 1);
    // feelers for the banks
    if (terrain) {
      const [fx, fz] = ph.forward;
      for (const s of [-1, 1]) {
        const px = ph.x + fx * 22 - fz * s * 9, pz = ph.z + fz * 22 + fx * s * 9;
        if (corridor(px, pz).over > -3) steer += 0.7 * s; // obstacle on side s → steer the other way
      }
    }
    return clamp(steer, -1, 1);
  }

  // ------------------------------------------------------------------ visuals

  _buildGates(toon) {
    const P = CONFIG.palette;
    const hw = this.cfg.gateHalfWidth;
    this.gateViews = [];
    const archGeo = new THREE.TorusGeometry(hw, 0.5, 10, 64, Math.PI);
    const pylonGeo = new THREE.CylinderGeometry(0.75, 0.95, 12, 12);
    const capGeo = new THREE.OctahedronGeometry(1.1, 0);
    const pylonMat = toon.mat(0x241044);

    for (const g of this.gates) {
      const root = new THREE.Group();
      root.position.set(g.x, Math.max(0, this.terrain.heightAt(g.x, g.z)), g.z);
      root.rotation.y = g.yaw; // local x spans across the course, arch faces the racer
      this.group.add(root);

      const archMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(), fog: true });
      const arch = new THREE.Mesh(archGeo, archMat);
      root.add(arch);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(hw - 1.4, 0.14, 6, 64, Math.PI), archMat);
      root.add(inner);

      const capMat = new THREE.MeshBasicMaterial({ color: new THREE.Color() });
      for (const s of [-1, 1]) {
        const pylon = new THREE.Mesh(pylonGeo, pylonMat);
        pylon.position.set(s * hw, 2, 0);
        toon.outline(pylon, 0.06);
        root.add(pylon);
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(s * hw, 8.8, 0);
        root.add(cap);
      }

      // number board floating over the arch
      const label = g.i === 0 ? 'FINISH' : String(g.i);
      const tex = labelTexture(label);
      const board = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(), transparent: true, depthWrite: false, fog: false }));
      const w = g.i === 0 ? 14 : 6;
      board.scale.set(w, w * (tex.image.height / tex.image.width), 1);
      board.position.set(0, hw + 4.2, 0);
      root.add(board);

      this.gateViews.push({ root, archMat, capMat, board, glow: 0 });
    }

    // tall beam over the next gate
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 260, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(P.neonCyan[0] * 0.12, P.neonCyan[1] * 0.12, P.neonCyan[2] * 0.12), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
    );
    this.beam.position.y = 130;
    this.group.add(this.beam);
  }

  _buildGuide() {
    // flat chevrons that float on the swell, pointing along the racing line
    const shape = new THREE.Shape();
    shape.moveTo(0, 1.0);
    shape.lineTo(1.6, -0.4);
    shape.lineTo(1.0, -0.9);
    shape.lineTo(0, 0.1);
    shape.lineTo(-1.0, -0.9);
    shape.lineTo(-1.6, -0.4);
    shape.lineTo(0, 1.0);
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2); // lie flat; shape +y → world -z
    geo.rotateY(Math.PI);      // point along +z
    this.maxChevrons = 26;
    this.chevrons = new THREE.InstancedMesh(
      geo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
      this.maxChevrons
    );
    this.chevrons.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.maxChevrons * 3), 3);
    this.chevrons.frustumCulled = false;
    this.chevrons.renderOrder = 2;
    this.group.add(this.chevrons);
    this._m4 = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._v = new THREE.Vector3();
    this._s = new THREE.Vector3(1.6, 1, 1.6);
    this._c = new THREE.Color();
  }

  _animate(time, ph) {
    const P = CONFIG.palette;
    const n = this.gates.length;
    const pulse = 0.75 + 0.25 * Math.sin(time * 6) + (this.beat || 0) * 0.6;
    this.gateViews.forEach((v, i) => {
      const k = (i - this.next + n) % n; // 0 = next, 1 = the one after...
      let r, g, b, vis = 1;
      if (k === 0) { r = P.neonCyan[0] * 0.7 * pulse; g = P.neonCyan[1] * 0.7 * pulse; b = P.neonCyan[2] * 0.7 * pulse; }
      else if (k === 1) { r = P.neonPink[0] * 0.5; g = P.neonPink[1] * 0.5; b = P.neonPink[2] * 0.5; }
      else { r = 0.35; g = 0.12; b = 0.55; vis = 0.6; }
      if (i === 0 && k !== 0) { r = 1.6; g = 1.2; b = 0.2; } // finish line stays gold
      v.archMat.color.setRGB(r, g, b);
      v.capMat.color.setRGB(r, g, b);
      v.board.material.color.setRGB(Math.min(r, 2), Math.min(g, 2), Math.min(b, 2));
      v.board.material.opacity = vis;
      v.root.scale.setScalar(k === 0 ? 1 + 0.03 * Math.sin(time * 6) : 1);
    });

    const ng = this.nextGate;
    this.beam.position.x = ng.x;
    this.beam.position.z = ng.z;
    this.beam.material.opacity = 0.3 + 0.15 * pulse;

    // chevron guide line: from just ahead of the boat, along the course, toward the next gates
    const seg0 = this.segs[(this.next - 1 + n) % n];
    let t = clamp((ph.x - seg0.a.x) * seg0.ux + (ph.z - seg0.a.z) * seg0.uz, 0, seg0.len);
    // before the start, lead from the boat straight to gate 0
    let si = (this.next - 1 + n) % n;
    let pos = t + 10;
    const spacing = 9;
    let count = 0;
    const flow = (time * 14) % spacing;
    pos += spacing - flow;
    const boatToGate = this.lap === 0 && this.next === 0;
    for (let c = 0; c < this.maxChevrons; c++) {
      let x, z, yaw;
      if (boatToGate) {
        const dx = ng.x - ph.x, dz = ng.z - ph.z, L = Math.hypot(dx, dz);
        const d = 6 + c * spacing - flow;
        if (d > L + 30) break;
        x = ph.x + (dx / L) * d; z = ph.z + (dz / L) * d; yaw = Math.atan2(dx, dz);
      } else {
        while (pos > this.segs[si].len && count < 50) { pos -= this.segs[si].len; si = (si + 1) % n; count++; }
        const s = this.segs[si];
        x = s.a.x + s.ux * pos; z = s.a.z + s.uz * pos; yaw = Math.atan2(s.ux, s.uz);
        pos += spacing;
      }
      const wy = this.waves.heightAt(x, z, time), gy = this.terrain.heightAt(x, z);
      const y = gy > wy ? gy + 0.45 : wy + 0.18;
      this._e.set(0, yaw, 0);
      this._q.setFromEuler(this._e);
      this._m4.compose(this._v.set(x, y, z), this._q, this._s);
      this.chevrons.setMatrixAt(c, this._m4);
      // fade in near the boat and out in the distance; brighter on the leg to the next gate
      const fade = Math.min(1, c / 2) * (1 - c / this.maxChevrons);
      const near = boatToGate || si === (this.next - 1 + n) % n ? 1 : 0.55;
      this._c.setRGB(P.neonCyan[0] * 0.6 * fade * near + 0.3 * fade, P.neonCyan[1] * 0.6 * fade * near, P.neonCyan[2] * 0.6 * fade * near + 0.2 * fade);
      this.chevrons.setColorAt(c, this._c);
      count = c + 1;
    }
    this.chevrons.count = count;
    this.chevrons.instanceMatrix.needsUpdate = true;
    this.chevrons.instanceColor.needsUpdate = true;
  }
}

function labelTexture(text) {
  const c = document.createElement('canvas');
  const wide = text.length > 2;
  c.width = wide ? 512 : 256; c.height = 256;
  const g = c.getContext('2d');
  g.font = 'italic 400 190px "Racing Sans One", Impact, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 18; g.strokeStyle = 'rgba(18,4,31,0.95)';
  g.strokeText(text, c.width / 2, 140, c.width - 20);
  g.fillStyle = '#ffffff';
  g.fillText(text, c.width / 2, 140, c.width - 20);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

void TAU;
