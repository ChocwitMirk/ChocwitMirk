import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { clamp, wrapAngle } from '../core/math.js';
import { MachineGun } from './weapons.js';

/**
 * Owns where the boat's turret points and what it fires.
 *
 *  - Driving (solo):  the turret idles toward where the chase camera looks.
 *  - Gunner view (solo, toggled with Y): first-person; aim is held in world space so the
 *    sights stay on target while the hull turns underneath. Mouse / right stick aim.
 *  - Co-op: player 2's crosshair is cast into the scene and the turret swings to the hit point.
 */
export class TurretController {
  constructor({ boat, tracers, audio }) {
    this.boat = boat;
    this.tracers = tracers;
    this.audio = audio;
    this.gun = new MachineGun();
    this.gunView = false;
    this.aimYaw = 0;
    this.aimPitch = 0.04;
    this.flash = 0;
    this.recoil = 0;
    this.pivot = new THREE.Vector3();
    this.aimDir = new THREE.Vector3(0, 0, 1);
    this.aimPoint = new THREE.Vector3();
    this._ray = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this.shotsFired = 0;
  }

  setGunView(on, chase) {
    this.gunView = on;
    const ph = this.boat.physics;
    if (on) {
      // start aiming where the camera was looking
      this.aimYaw = ph.yaw + (chase ? chase.orbitYaw : 0);
      this.aimPitch = 0.05;
    }
  }

  /**
   * @param controls Controls instance
   * @param mode 'solo' | 'coop'
   * @param camera current render camera (co-op ray cast)
   * @param rayTarget (ray) → distance or null, for co-op crosshair snapping onto targets
   */
  update(dt, controls, mode, chase, camera, rayTarget) {
    const ph = this.boat.physics;
    const g = controls.gunner;
    const t = this.boat.turret;
    this.boat.model.gunPitch.getWorldPosition(this.pivot);

    if (mode === 'coop') {
      this._ndc.set(g.cursorX * 2 - 1, -(g.cursorY * 2 - 1));
      this._ray.setFromCamera(this._ndc, camera);
      const ray = this._ray.ray;
      let dist = rayTarget ? rayTarget(ray) : null;
      if (dist === null) {
        dist = 160;
        if (ray.direction.y < -0.01) dist = Math.min(dist, (ray.origin.y - 0.2) / -ray.direction.y);
      }
      ray.at(dist, this.aimPoint);
      const dx = this.aimPoint.x - this.pivot.x, dy = this.aimPoint.y - this.pivot.y, dz = this.aimPoint.z - this.pivot.z;
      this.aimYaw = Math.atan2(dx, dz);
      this.aimPitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.35, 0.8);
      t.maxRate = 9;
    } else if (this.gunView) {
      this.aimYaw = wrapAngle(this.aimYaw + g.dYaw);
      this.aimPitch = clamp(this.aimPitch + g.dPitch, -0.3, 0.75);
      t.maxRate = 40;
    } else {
      this.aimYaw = ph.yaw + (chase ? chase.orbitYaw : 0);
      this.aimPitch = 0.06 - (chase ? chase.orbitPitch * 0.3 : 0);
      t.maxRate = 3.2;
    }

    const cp = Math.cos(this.aimPitch);
    this.aimDir.set(Math.sin(this.aimYaw) * cp, Math.sin(this.aimPitch), Math.cos(this.aimYaw) * cp);

    // local turret angles, compensating roughly for the hull's own pitch
    const localYaw = wrapAngle(this.aimYaw - ph.yaw);
    t.targetYaw = localYaw;
    t.targetPitch = this.aimPitch - ph.pitch * Math.cos(localYaw) + ph.roll * Math.sin(localYaw) * 0.5;

    // ---- fire
    const canFire = (this.gunView || mode === 'coop') && !ph.dead;
    this.firing = !!(canFire && g.fire);
    // a gunner power-up weapon (heavy MG / laser / EMP) replaces the machine gun while it lasts
    const shots = this.gun.update(dt, this.firing && !this.overrideGun);
    const c = this.gun.cfg;
    for (let i = 0; i < shots; i++) {
      const sp = this.gun.spread;
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * sp;
      // perturb within a cone around the aim direction
      const d = this.aimDir.clone();
      const right = new THREE.Vector3(d.z, 0, -d.x).normalize();
      const up = new THREE.Vector3().crossVectors(d, right).normalize();
      d.addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
      this.gun.barrel ^= 1;
      const side = this.gun.barrel ? 0.1 : -0.1;
      const ox = this.pivot.x + d.x * 1.5 + right.x * side;
      const oy = this.pivot.y + d.y * 1.5 + 0.02;
      const oz = this.pivot.z + d.z * 1.5 + right.z * side;
      this.tracers.fire(ox, oy, oz, d.x, d.y, d.z, c.speed, c.range, c.damage);
      this.flash = 0.05;
      this.recoil = Math.min(1, this.recoil + 0.35);
      this.shotsFired++;
      this.audio?.gunshot?.(this.gun.heat);
    }
    if (shots && this.gun.overheated) this.audio?.overheat?.();
    this.flash = Math.max(0, this.flash - dt);
    this.recoil = Math.max(0, this.recoil - dt * 8);

    // muzzle flash + recoil on the model
    const m = this.boat.model;
    if (m.muzzleFlash) {
      m.muzzleFlash.visible = this.flash > 0;
      m.muzzleFlash.scale.setScalar(0.7 + Math.random() * 0.6);
      m.muzzleFlash.rotation.z = Math.random() * Math.PI;
    }
    if (m.gunSlide) m.gunSlide.position.z = -this.recoil * 0.08;
    return shots;
  }
}
