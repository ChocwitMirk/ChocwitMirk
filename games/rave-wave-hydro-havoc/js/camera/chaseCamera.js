import * as THREE from 'three';
import { clamp, damp, dampAngle } from '../core/math.js';

const MODES = ['CHASE', 'FAR CHASE', 'COCKPIT', 'ORBIT'];

/**
 * Arcade chase camera with orbit look-around, speed FOV and shake.
 * The look offset also aims the turret, so the gunner seat already has a camera to plug into.
 */
export class ChaseCamera {
  constructor(camera) {
    this.camera = camera;
    this.mode = 0;
    this.yaw = Math.PI;
    this.orbitYaw = 0;
    this.orbitPitch = 0.08;
    this.idle = 0;
    this.shake = 0;
    this.pos = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.smY = 0;
    this.fov = 68;
    this.autoOrbit = 0;
    this.first = true;
  }

  get modeName() { return MODES[this.mode]; }

  cycle() {
    this.mode = (this.mode + 1) % MODES.length;
    this.first = true;
  }

  addShake(a) { this.shake = Math.min(1.5, this.shake + a); }

  /**
   * @param gun optional {active, pivot: Vector3, dir: Vector3} — first-person turret view
   */
  update(dt, boat, look, waves, terrain, time, gun) {
    const ph = boat.physics;
    const cam = this.camera;

    if (gun && gun.active) {
      // first person from just behind and above the gun pivot, rigidly riding the hull
      const d = gun.dir;
      const hx = d.x, hz = d.z, hl = Math.hypot(hx, hz) || 1;
      cam.position.set(gun.pivot.x - (hx / hl) * 0.75, gun.pivot.y + 0.82, gun.pivot.z - (hz / hl) * 0.75);
      if (this.shake > 0) {
        const s = this.shake * this.shake * 0.12;
        cam.position.x += (Math.random() - 0.5) * s;
        cam.position.y += (Math.random() - 0.5) * s;
        cam.position.z += (Math.random() - 0.5) * s;
        this.shake = Math.max(0, this.shake - dt * 2.2);
      }
      this.look.set(gun.pivot.x + d.x * 80, gun.pivot.y + 0.82 + d.y * 80, gun.pivot.z + d.z * 80);
      cam.lookAt(this.look);
      const fovT = 66 + (gun.zoom ? -22 : 0);
      this.fov = damp(this.fov, fovT, 10, dt);
      if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
      this.pos.copy(cam.position);
      this.first = true; // snap back cleanly when leaving gunner view
      return;
    }

    if (look.active || Math.abs(look.dx) + Math.abs(look.dy) > 0) {
      this.orbitYaw -= look.dx * 0.006;
      this.orbitPitch = clamp(this.orbitPitch + look.dy * 0.004, -0.15, 1.1);
      this.idle = 0;
    } else {
      this.idle += dt;
      if (this.idle > 1.2 && this.mode !== 3) {
        this.orbitYaw = dampAngle(this.orbitYaw, 0, 2.5, dt);
        this.orbitPitch = damp(this.orbitPitch, 0.08, 2.5, dt);
      }
    }

    const spd = Math.abs(ph.speedF);
    // follow the velocity direction a little when sliding sideways
    let target = ph.yaw;
    if (spd > 6) {
      const vyaw = Math.atan2(ph.vx, ph.vz);
      target = ph.speedF > 0 ? dampAngle(ph.yaw, vyaw, 1, 0.35) : ph.yaw;
    }
    this.yaw = this.first ? target : dampAngle(this.yaw, target, ph.airborne ? 1.5 : 4.5, dt);
    const boatY = ph.y;
    this.smY = this.first ? boatY : damp(this.smY, boatY, ph.airborne ? 5 : 4.5, dt);

    const desired = new THREE.Vector3();
    const lookAt = new THREE.Vector3();
    let fovTarget = 68 + clamp(spd / 40, 0, 1) * 12 + (ph.boosting || ph.turbo > 0 ? 7 : 0);

    if (this.mode === 2) {
      // cockpit: rigidly attached, banks with the bike
      const m = boat.model.root;
      desired.set(0, 1.55, 0.95).applyMatrix4(m.matrixWorld);
      lookAt.set(Math.sin(this.orbitYaw) * 10, 1.2 - this.orbitPitch * 6, Math.cos(this.orbitYaw) * 10).applyMatrix4(m.matrixWorld);
      fovTarget += 6;
      cam.position.copy(desired);
      this.pos.copy(desired);
    } else {
      let dist, height;
      if (this.mode === 3) {
        if (!look.active) this.autoOrbit += dt * 0.12;
        dist = 9.5; height = 1.2;
      } else {
        dist = (this.mode === 1 ? 12.5 : 6.6) + spd * 0.055;
        height = (this.mode === 1 ? 4.6 : 2.3) + spd * 0.012;
      }
      const yaw = this.yaw + this.orbitYaw + (this.mode === 3 ? this.autoOrbit : 0);
      const pitch = this.orbitPitch;
      desired.set(
        ph.x - Math.sin(yaw) * dist * Math.cos(pitch),
        this.smY + height + Math.sin(pitch) * dist,
        ph.z - Math.cos(yaw) * dist * Math.cos(pitch)
      );
      lookAt.set(
        ph.x + Math.sin(this.yaw) * (this.mode === 3 ? 0 : 4),
        this.smY + 1.1,
        ph.z + Math.cos(this.yaw) * (this.mode === 3 ? 0 : 4)
      );
      if (this.first) this.pos.copy(desired);
      const k = 1 - Math.exp(-dt * 11);
      this.pos.x += (desired.x - this.pos.x) * k;
      this.pos.z += (desired.z - this.pos.z) * k;
      this.pos.y += (desired.y - this.pos.y) * (1 - Math.exp(-dt * 6));
      // stay above water and terrain
      const minY = Math.max(waves.heightAt(this.pos.x, this.pos.z, time) + 0.7, terrain.heightAt(this.pos.x, this.pos.z) + 1.2);
      if (this.pos.y < minY) this.pos.y = minY;
      cam.position.copy(this.pos);
    }

    if (this.shake > 0) {
      const s = this.shake * this.shake * 0.35;
      cam.position.x += (Math.random() - 0.5) * s;
      cam.position.y += (Math.random() - 0.5) * s;
      cam.position.z += (Math.random() - 0.5) * s;
      this.shake = Math.max(0, this.shake - dt * 2.2);
    }

    this.look.copy(this.first ? lookAt : this.look.lerp(lookAt, 1 - Math.exp(-dt * 14)));
    cam.lookAt(this.look);
    if (this.mode === 2) cam.rotateZ(-ph.roll * 0.6);
    this.fov = damp(this.fov, fovTarget, 4, dt);
    if (Math.abs(cam.fov - this.fov) > 0.01) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
    this.first = false;
  }
}
