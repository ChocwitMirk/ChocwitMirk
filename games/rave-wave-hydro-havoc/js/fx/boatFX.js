import { WHITE, MIST } from './spray.js';
import { clamp } from '../core/math.js';

const FIRE = [3.2, 1.1, 0.25];
const SMOKE = [0.25, 0.12, 0.3];

/**
 * Translates boat state and physics events into water FX: rooster tail, bow spray,
 * drift fans, landing bursts, ripple rings, and camera/audio cues.
 */
export class BoatFX {
  constructor({ spray, wakeBuffer, waves, onShake, audio }) {
    this.spray = spray;
    this.wake = wakeBuffer;
    this.waves = waves;
    this.onShake = onShake || (() => {});
    this.audio = audio;
    this.acc = { rooster: 0, mist: 0, bow: 0, drift: 0, smoke: 0 };
  }

  rand(a, b) { return a + Math.random() * (b - a); }

  update(dt, time, boat) {
    const ph = boat.physics;
    if (ph.dead) return;
    const S = this.spray;
    const [fx, fz] = ph.forward;
    const rx = -fz, rz = fx;
    const spd = Math.abs(ph.speedF);
    const surface = this.waves.heightAt(ph.x, ph.z, time);
    const inWater = !ph.airborne && !ph.onRamp;

    // rooster tail behind the prop
    if (inWater && spd > 4) {
      // a narrow fan of droplets thrown up and back: reads as a plume, not a wall
      this.acc.rooster += dt * spd * 3.2 * (ph.boosting || ph.turbo > 0 ? 1.5 : 1);
      const px = ph.x - fx * 3.95, pz = ph.z - fz * 3.95;
      while (this.acc.rooster > 1) {
        this.acc.rooster--;
        const back = spd * this.rand(0.1, 0.28);
        const side = this.rand(-1.1, 1.1);
        const up = 3.5 + spd * this.rand(0.14, 0.3);
        S.emit(px + this.rand(-0.2, 0.2), surface + 0.1, pz + this.rand(-0.2, 0.2),
          ph.vx * 0.4 - fx * back + rx * side, up, ph.vz * 0.4 - fz * back + rz * side,
          this.rand(0.16, 0.34), this.rand(0.6, 1.0), 0.7, WHITE, 0.7, 0.6);
      }
      this.acc.mist += dt * spd * 0.35;
      while (this.acc.mist > 1) {
        this.acc.mist--;
        S.emit(px, surface + 0.8, pz,
          ph.vx * 0.3 - fx * spd * 0.1 + this.rand(-1, 1), this.rand(1.5, 3.5), ph.vz * 0.3 - fz * spd * 0.1 + this.rand(-1, 1),
          this.rand(1.0, 1.8), this.rand(0.9, 1.5), 0.09, MIST, 1.8, 2.4);
      }
    }

    // bow spray sheets peeling off both sides
    if (inWater && spd > 9) {
      this.acc.bow += dt * (spd - 8) * 1.6;
      while (this.acc.bow > 1) {
        this.acc.bow--;
        const s = Math.random() < 0.5 ? -1 : 1;
        const along = this.rand(0.8, 2.2);
        S.emit(ph.x + fx * along + rx * s * 0.95, surface + 0.05, ph.z + fz * along + rz * s * 0.95,
          ph.vx * 0.3 + rx * s * this.rand(3, 6), this.rand(1.5, 3.5), ph.vz * 0.3 + rz * s * this.rand(3, 6),
          this.rand(0.14, 0.3), this.rand(0.35, 0.6), 0.6, WHITE, 1.0, 1.2);
      }
    }

    // drift: a fan of spray thrown from the outside of the slide
    if (ph.drifting && inWater) {
      this.acc.drift += dt * (60 + spd * 3);
      const s = -ph.driftDir; // outside of the turn
      while (this.acc.drift > 1) {
        this.acc.drift--;
        const along = this.rand(-2.6, 1.8);
        const out = this.rand(4, 10);
        S.emit(ph.x + fx * along + rx * s * 1.1, surface + 0.1, ph.z + fz * along + rz * s * 1.1,
          ph.vx * 0.4 + rx * s * out, this.rand(2.5, 6.5), ph.vz * 0.4 + rz * s * out,
          this.rand(0.35, 0.9), this.rand(0.6, 1.1), 0.85, WHITE, 2.0, 0.9);
      }
    }

    // smoke when the hull is hurt
    if (ph.health < 45) {
      this.acc.smoke += dt * (45 - ph.health) * 0.8;
      while (this.acc.smoke > 1) {
        this.acc.smoke--;
        S.emit(ph.x - fx * 3.3, ph.y + 1.3, ph.z - fz * 3.3, this.rand(-0.5, 0.5), this.rand(1.5, 3), this.rand(-0.5, 0.5),
          this.rand(0.8, 1.4), this.rand(1.2, 2.2), 0.5, SMOKE, 3, 3.5);
      }
    }
  }

  burst(x, y, z, n, speedMin, speedMax, upMin, upMax, size, color = WHITE, life = 1.2) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = this.rand(speedMin, speedMax);
      this.spray.emit(x + Math.cos(a) * 1.2, y, z + Math.sin(a) * 1.2, Math.cos(a) * v, this.rand(upMin, upMax), Math.sin(a) * v,
        size * this.rand(0.6, 1.4), life * this.rand(0.6, 1.2), 0.9, color, 2.0, 0.8);
    }
  }

  handleEvent(e, boat, time) {
    const ph = boat.physics;
    const surface = this.waves.heightAt(ph.x, ph.z, time);
    switch (e.type) {
      case 'land': {
        const k = clamp(e.impact / 10, 0.2, 1.6);
        this.burst(ph.x, surface + 0.2, ph.z, Math.floor(60 + 160 * k), 2, 4 + 6 * k, 2, 4 + 5 * k, 0.6 + 0.4 * k);
        this.burst(ph.x, surface + 0.6, ph.z, 20, 1, 3, 1, 3, 2.4, MIST, 2);
        this.wake.addRipple(ph.x, ph.z, 0.35 + 0.4 * k, 6, 3.5);
        this.onShake(0.25 + 0.5 * k);
        this.audio?.splash(k);
        break;
      }
      case 'slam': {
        const [fx, fz] = ph.forward;
        this.burst(ph.x + fx * 2.4, surface + 0.1, ph.z + fz * 2.4, 40, 2, 6, 2, 5, 0.5);
        this.onShake(0.12);
        this.audio?.splash(0.4);
        break;
      }
      case 'collide': {
        this.burst(e.x, surface + 0.3, e.z, 60, 3, 8, 2, 6, 0.6);
        this.wake.addRipple(e.x, e.z, 0.5, 5, 2.5);
        this.onShake(clamp(e.strength / 15, 0.3, 1));
        this.audio?.crash(clamp(e.strength / 20, 0.2, 1));
        break;
      }
      case 'bump':
        this.wake.addRipple(e.x, e.z, 0.3, 4, 2);
        this.audio?.splash(0.2);
        break;
      case 'turbo':
        this.onShake(0.15);
        this.audio?.turbo();
        break;
      case 'destroyed': {
        this.burst(e.x, surface + 0.5, e.z, 260, 4, 16, 3, 14, 1.0, FIRE, 1.3);
        this.burst(e.x, surface + 0.5, e.z, 160, 3, 10, 4, 12, 0.8, WHITE, 1.6);
        this.burst(e.x, surface + 2, e.z, 40, 1, 4, 2, 5, 3.5, SMOKE, 3);
        this.wake.addRipple(e.x, e.z, 1.3, 9, 4.5);
        this.onShake(1.2);
        this.audio?.explode();
        break;
      }
    }
  }
}
