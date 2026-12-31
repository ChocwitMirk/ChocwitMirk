import * as THREE from 'three';
import { BoatPhysics } from './boatPhysics.js';
import { createBoatModel } from './boatModel.js';
import { WakeTrail } from './wakeTrail.js';
import { dampAngle, damp, clamp } from '../core/math.js';

/**
 * A racer (a hover bike; the class keeps its old name) = physics + visual model + wake trail + two seats.
 * Seats hold input sources; single player puts one source in both, co-op splits them,
 * and a future network layer can drive either seat without touching vehicle code.
 */
export class Boat {
  constructor({ toon, params, world, wakeBuffer }) {
    this.physics = new BoatPhysics(params, world);
    this.model = createBoatModel(toon);
    this.trail = new WakeTrail();
    wakeBuffer.addTrail(this.trail.mesh);
    this.seats = { driver: null, gunner: null };
    this.turret = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0, maxRate: 3.2 };
    this._v = new THREE.Vector3();
    this.propSpin = 0;
  }

  reset(spawn, time) {
    this.physics.reset(spawn, time);
    this.trail.points.length = 0;
    this.syncModel(0);
  }

  /** The driver seat holds any object with a `driver` input block (local controls, AI, network). */
  driverInput() {
    return this.seats.driver ? this.seats.driver.driver : { throttle: 0, steer: 0 };
  }

  step(dt, time) {
    this.physics.step(dt, this.driverInput(), time);
  }

  /** per-frame visual sync (after fixed physics steps) */
  update(dt, time) {
    this._time = time;
    const ph = this.physics;
    // turret angles are set by the gunner seat's controller (combat/turret.js)
    const t = this.turret;
    const k = t.maxRate > 10 ? 30 : 8;
    const dy = clamp(dampAngle(t.yaw, t.targetYaw, k, dt) - t.yaw, -t.maxRate * dt, t.maxRate * dt);
    t.yaw += dy;
    t.pitch = damp(t.pitch, clamp(t.targetPitch, -0.4, 0.85), k, dt);

    this.syncModel(dt);

    const [fx, fz] = ph.forward;
    const sternX = ph.x - fx * 1.6, sternZ = ph.z - fz * 1.6;
    this.trail.update(dt, time, {
      x: sternX, z: sternZ, fx, fz, speed: ph.speedF,
      inWater: !ph.airborne && !ph.dead && !ph.onRamp && !ph.overLand, beam: 0.35,
      strength: 0.45,   // the bike only brushes the water with its downwash
    });
  }

  syncModel(dt) {
    const ph = this.physics, m = this.model;
    m.root.position.set(ph.x, ph.y, ph.z);
    m.root.rotation.set(-ph.pitch, ph.yaw, ph.roll);
    m.turretYaw.rotation.y = this.turret.yaw;
    m.gunPitch.rotation.x = -this.turret.pitch;
    this.propSpin += dt * (8 + Math.abs(ph.throttle) * 60);
    m.fans.forEach((f, i) => { f.rotation.z = i ? -this.propSpin : this.propSpin; });
    const glow = 0.6 + Math.max(0, ph.throttle) * 1.2 + (ph.boosting || ph.turbo > 0 ? 2.5 : 0);
    for (const mat of m.exhaustMats) mat.color.setRGB(3 * glow, 0.9 * glow, 0.15 * glow + (ph.boosting ? 1.5 : 0));
    // jet flames stretch with power
    const len = 0.35 + Math.max(0, ph.throttle) * 0.75 + (ph.boosting || ph.turbo > 0 ? 1.5 : 0);
    for (const f of m.flames) f.scale.set(1, 1, len * (0.85 + Math.random() * 0.3));
    // rider hangs off the inside of the turn
    m.rider.rotation.z = damp(m.rider.rotation.z, (ph.steer || 0) * 0.32, 8, dt);
    m.bars.rotation.y = damp(m.bars.rotation.y, -(ph.steer || 0) * 0.3, 10, dt);
    m.fork.rotation.y = m.bars.rotation.y;
    // light pool on the surface below: shows how high you are
    if (!m.glow.parent && m.root.parent) m.root.parent.add(m.glow);
    const W = this.physics.world;
    const real = Math.max(W.waterHeight(ph.x, ph.z, this._time || 0), W.floorHeight(ph.x, ph.z), ph.onRamp ? ph.surfY : -99);
    const h = Math.max(0, ph.y - real);
    m.glow.position.set(ph.x, real + 0.3, ph.z);
    m.glow.rotation.y = ph.yaw;
    m.glow.scale.setScalar(1 + h * 0.18);
    m.glow.material.opacity = 0.55 / (1 + h * 0.35);
    m.glow.visible = !ph.dead;
    m.root.visible = !ph.dead;
  }
}
