import * as THREE from 'three';
import { BoatPhysics } from './boatPhysics.js';
import { createBoatModel } from './boatModel.js';
import { WakeTrail } from './wakeTrail.js';
import { dampAngle, damp, clamp } from '../core/math.js';

/**
 * A boat entity = physics + visual model + wake trail + two seats.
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
    const ph = this.physics;
    // turret angles are set by the gunner seat's controller (combat/turret.js)
    const t = this.turret;
    const k = t.maxRate > 10 ? 30 : 8;
    const dy = clamp(dampAngle(t.yaw, t.targetYaw, k, dt) - t.yaw, -t.maxRate * dt, t.maxRate * dt);
    t.yaw += dy;
    t.pitch = damp(t.pitch, clamp(t.targetPitch, -0.4, 0.85), k, dt);

    this.syncModel(dt);

    const [fx, fz] = ph.forward;
    const sternX = ph.x - fx * 3.1, sternZ = ph.z - fz * 3.1;
    this.trail.update(dt, time, {
      x: sternX, z: sternZ, fx, fz, speed: ph.speedF,
      inWater: !ph.airborne && !ph.dead && !ph.onRamp, beam: 1.1,
    });
  }

  syncModel(dt) {
    const ph = this.physics, m = this.model;
    m.root.position.set(ph.x, ph.y, ph.z);
    m.root.rotation.set(-ph.pitch, ph.yaw, ph.roll);
    m.turretYaw.rotation.y = this.turret.yaw;
    m.gunPitch.rotation.x = -this.turret.pitch;
    this.propSpin += dt * (8 + Math.abs(ph.throttle) * 60);
    m.prop.rotation.z = this.propSpin;
    const glow = 0.6 + Math.max(0, ph.throttle) * 1.2 + (ph.boosting || ph.turbo > 0 ? 2.5 : 0);
    for (const mat of m.exhaustMats) mat.color.setRGB(3 * glow, 0.9 * glow, 0.15 * glow + (ph.boosting ? 1.5 : 0));
    m.root.visible = !ph.dead;
  }
}
