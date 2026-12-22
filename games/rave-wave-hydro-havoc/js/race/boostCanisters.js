import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Hydro Thunder-style boost canisters floating on the course.
 * Blue ones sit on the racing line (+ some boost); bigger red ones sit off the line (+ lots).
 * Any boat that runs through one gets the boost; it comes back after a few seconds.
 */
const B = CONFIG.boostCanisters;

export class BoostCanisters {
  constructor({ course, terrain, waves }) {
    this.waves = waves;
    this.group = new THREE.Group();
    this.group.name = 'boost-canisters';
    this.items = [];
    const body = new THREE.CylinderGeometry(0.9, 0.9, 2.2, 16);
    const cap = new THREE.SphereGeometry(0.9, 16, 8);
    const ring = new THREE.TorusGeometry(1.6, 0.12, 8, 32);
    const mats = {
      blue: { core: new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.4, 2.2, 4.0) }), ring: new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.2, 1.4, 3.0), transparent: true, opacity: 0.8 }) },
      red: { core: new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(4.0, 0.5, 0.35) }), ring: new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3.2, 0.9, 0.2), transparent: true, opacity: 0.8 }) },
    };
    const add = (x, z, kind) => {
      if (terrain.heightAt(x, z) > -1.5) return;      // only on open water
      const g = new THREE.Group();
      const m = mats[kind];
      const s = kind === 'red' ? 1.35 : 1;
      const core = new THREE.Group();
      core.add(new THREE.Mesh(body, m.core));
      const c1 = new THREE.Mesh(cap, m.core); c1.position.y = 1.1; core.add(c1);
      const c2 = new THREE.Mesh(cap, m.core); c2.position.y = -1.1; core.add(c2);
      core.rotation.z = Math.PI / 2;
      core.scale.setScalar(s);
      const r = new THREE.Mesh(ring, m.ring); r.scale.setScalar(s);
      g.add(core, r);
      g.position.set(x, 0, z);
      this.group.add(g);
      this.items.push({ g, core, ring: r, x, z, kind, amount: kind === 'red' ? B.redAmount : B.blueAmount, gone: 0, phase: Math.random() * 6 });
    };
    // place along every leg: blues on the racing line, reds off to one side
    course.segs.forEach((s, i) => {
      for (const f of B.blueAt) add(s.a.x + s.ux * s.len * f, s.a.z + s.uz * s.len * f, 'blue');
      if (i % B.redEvery === 1) {
        const side = i % 2 ? 1 : -1, f = 0.55;
        add(s.a.x + s.ux * s.len * f - s.uz * B.redOffset * side, s.a.z + s.uz * s.len * f + s.ux * B.redOffset * side, 'red');
      }
    });
  }

  reset() { for (const it of this.items) { it.gone = 0; it.g.visible = true; } }

  /** boats: [{ physics, isPlayer }]. Calls onCollect(item, boat) for each pickup. */
  update(dt, time, boats, onCollect) {
    for (const it of this.items) {
      if (it.gone > 0) {
        it.gone -= dt;
        if (it.gone <= 0) it.g.visible = true;
        continue;
      }
      it.g.position.y = this.waves.heightAt(it.x, it.z, time) + 1.6 + Math.sin(time * 2.5 + it.phase) * 0.25;
      it.core.rotation.y = time * 2.2 + it.phase;
      it.ring.rotation.x = Math.PI / 2;
      it.ring.rotation.z = time * 1.5;
      const pulse = 1 + Math.sin(time * 6 + it.phase) * 0.08;
      it.ring.scale.setScalar((it.kind === 'red' ? 1.35 : 1) * pulse);
      for (const b of boats) {
        const ph = b.physics;
        if (ph.dead || ph.airborne && ph.y > it.g.position.y + 3) continue;
        const dx = ph.x - it.x, dz = ph.z - it.z;
        if (dx * dx + dz * dz < B.radius * B.radius) {
          ph.boost = Math.min(1, ph.boost + it.amount);
          it.gone = B.respawn; it.g.visible = false;
          onCollect?.(it, b);
          break;
        }
      }
    }
  }

  /** Minimap dots. */
  dots() { return this.items.filter((it) => it.gone <= 0).map((it) => ({ x: it.x, z: it.z, color: it.kind === 'red' ? '#ff6a3c' : '#3cb8ff' })); }
}
