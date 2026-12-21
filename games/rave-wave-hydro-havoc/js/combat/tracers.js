import * as THREE from 'three';

/**
 * Pooled glowing tracer rounds. Each frame a round sweeps a segment; the caller's hit test
 * decides what (if anything) the segment struck.
 */
export class Tracers {
  constructor(max = 180) {
    this.max = max;
    this.list = [];
    const geo = new THREE.BoxGeometry(0.1, 0.1, 3.6);
    geo.translate(0, 0, -1.8); // head at the origin, tail trailing behind
    this.mesh = new THREE.InstancedMesh(
      geo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3.4, 2.4, 0.7), fog: false }),
      max
    );
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._p = new THREE.Vector3();
    this._d = new THREE.Vector3();
    this._s = new THREE.Vector3(1, 1, 1);
    this._z = new THREE.Vector3(0, 0, 1);
  }

  fire(ox, oy, oz, dx, dy, dz, speed, range, damage = 1, owner = 'player') {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ x: ox, y: oy, z: oz, vx: dx * speed, vy: dy * speed, vz: dz * speed, dist: 0, range, damage, owner, age: 0 });
  }

  /** hit(x0,y0,z0,x1,y1,z1, round) → true if the round stopped. */
  update(dt, hit) {
    const L = this.list;
    let w = 0;
    for (let i = 0; i < L.length; i++) {
      const r = L[i];
      const x1 = r.x + r.vx * dt, y1 = r.y + r.vy * dt - 2 * dt * r.age, z1 = r.z + r.vz * dt;
      const stopped = hit(r.x, r.y, r.z, x1, y1, z1, r);
      r.dist += Math.hypot(x1 - r.x, y1 - r.y, z1 - r.z);
      r.x = x1; r.y = y1; r.z = z1; r.age += dt;
      if (!stopped && r.dist < r.range) L[w++] = r;
    }
    L.length = w;

    for (let i = 0; i < L.length; i++) {
      const r = L[i];
      this._d.set(r.vx, r.vy, r.vz).normalize();
      this._q.setFromUnitVectors(this._z, this._d);
      // the very first frame is drawn short so rounds appear to leave the muzzle
      this._s.set(1, 1, Math.min(1, r.age * 30 + 0.2));
      this._m.compose(this._p.set(r.x, r.y, r.z), this._q, this._s);
      this.mesh.setMatrixAt(i, this._m);
    }
    this.mesh.count = L.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
