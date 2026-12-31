import * as THREE from 'three';

const KELVIN = Math.tan((19.47 * Math.PI) / 180); // ≈ 0.354, classic Kelvin wake half-angle

/**
 * Records where a hull has been and rebuilds three ribbons every frame:
 * two Kelvin arms that spread outward with age (the V) and a churned centre trail.
 * The ribbons are drawn into the WakeBuffer, never into the main scene.
 */
export class WakeTrail {
  constructor(maxPoints = 140, interval = 0.05) {
    this.max = maxPoints;
    this.interval = interval;
    this.points = [];
    this._acc = 0;
    const ribbons = 3;
    this.vertsPerRibbon = maxPoints * 2;
    const vcount = ribbons * this.vertsPerRibbon;
    this.pos = new Float32Array(vcount * 3);
    this.data = new Float32Array(vcount * 4);
    const idx = [];
    for (let r = 0; r < ribbons; r++) {
      const o = r * this.vertsPerRibbon;
      for (let i = 0; i < maxPoints - 1; i++) {
        const a = o + i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.dataAttr = new THREE.BufferAttribute(this.data, 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.posAttr);
    geo.setAttribute('aData', this.dataAttr);
    geo.setIndex(idx);
    geo.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(geo);
    this.mesh.frustumCulled = false;
  }

  /**
   * @param s {x,z,fx,fz,speed,inWater} transom state for this frame
   */
  update(dt, time, s) {
    this._acc += dt;
    if (this._acc >= this.interval || this.points.length === 0) {
      this._acc = 0;
      const strength = s.inWater ? Math.min(1, Math.abs(s.speed) / 16) * (s.strength ?? 1) : 0;
      this.points.unshift({ x: s.x, z: s.z, fx: s.fx, fz: s.fz, v: Math.abs(s.speed), t: time, k: strength, beam: s.beam || 1 });
      if (this.points.length > this.max) this.points.pop();
    }
    // the newest point always tracks the live transom so the wake is glued to the hull
    if (this.points.length) {
      const p0 = this.points[0];
      p0.x = s.x; p0.z = s.z; p0.fx = s.fx; p0.fz = s.fz;
    }
    this._build(time);
  }

  _build(time) {
    const P = this.points;
    const n = P.length;
    if (n < 2) { this.mesh.geometry.setDrawRange(0, 0); return; }
    const pos = this.pos, dat = this.data;

    for (let r = 0; r < 3; r++) {
      const base = r * this.vertsPerRibbon;
      for (let i = 0; i < this.max; i++) {
        const vi = base + i * 2;
        const p = P[Math.min(i, n - 1)];
        const age = time - p.t;
        // starboard/right of travel direction: (-fz, fx) rotated... right = (-cos, sin) == (-fz, fx)?
        const rx = -p.fz, rz = p.fx;
        let cx, cz, halfW, amp, kind;
        if (r < 2) {
          const side = r === 0 ? 1 : -1;
          const spread = Math.min(55, 1.0 * p.beam + KELVIN * p.v * age * 0.9);
          cx = p.x + rx * spread * side;
          cz = p.z + rz * spread * side;
          halfW = 1.1 + age * 0.65 + p.v * 0.03;
          amp = p.k * Math.exp(-age * 0.3) * (0.6 + Math.min(p.v, 45) * 0.014);
          kind = 0;
          // tangent of the arm ≈ backward + outward; cross-section uses its normal
          const tx = -p.fx + rx * side * KELVIN, tz = -p.fz + rz * side * KELVIN;
          const tl = Math.hypot(tx, tz) || 1;
          const nx = -tz / tl, nz = tx / tl;
          // make "-1" the inner side (toward the centreline)
          const inner = (nx * rx + nz * rz) * side > 0 ? -1 : 1;
          pos[vi * 3] = cx + nx * halfW * inner; pos[vi * 3 + 1] = 0; pos[vi * 3 + 2] = cz + nz * halfW * inner;
          pos[vi * 3 + 3] = cx - nx * halfW * inner; pos[vi * 3 + 4] = 0; pos[vi * 3 + 5] = cz - nz * halfW * inner;
        } else {
          cx = p.x; cz = p.z;
          halfW = 0.6 * p.beam + age * 0.4;
          amp = p.k * (0.7 + Math.min(p.v, 40) * 0.01);
          kind = 1;
          pos[vi * 3] = cx - rx * halfW; pos[vi * 3 + 1] = 0; pos[vi * 3 + 2] = cz - rz * halfW;
          pos[vi * 3 + 3] = cx + rx * halfW; pos[vi * 3 + 4] = 0; pos[vi * 3 + 5] = cz + rz * halfW;
        }
        // fade the very newest segment in, and the tail out
        const tail = i >= n - 1 ? 0 : 1 - Math.max(0, (i - (n - 12)) / 12);
        const a = amp * Math.min(1, age * 6 + 0.25) * tail;
        dat[vi * 4] = -1; dat[vi * 4 + 1] = a; dat[vi * 4 + 2] = age; dat[vi * 4 + 3] = kind;
        dat[vi * 4 + 4] = 1; dat[vi * 4 + 5] = a; dat[vi * 4 + 6] = age; dat[vi * 4 + 7] = kind;
      }
    }
    this.posAttr.needsUpdate = true;
    this.dataAttr.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, Infinity);
  }
}
