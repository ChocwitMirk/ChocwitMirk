import { WHITE, MIST } from './spray.js';
import { clamp } from '../core/math.js';

const FIRE = [3.2, 1.1, 0.25];
const DUST = [0.85, 0.5, 0.42];
const SMOKE = [0.25, 0.12, 0.3];

/**
 * Translates boat state and physics events into FX: spray blown up by the downwash over
 * water, dust over land, drift fans, landing bursts, ripple rings, and camera/audio cues.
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

  /** Real surface under the bike: water or ground, whichever is on top. */
  surface(ph, time) { return Math.max(this.waves.heightAt(ph.x, ph.z, time), ph.world.floorHeight(ph.x, ph.z), ph.onRamp ? ph.surfY : -99); }

  rand(a, b) { return a + Math.random() * (b - a); }

  update(dt, time, boat) {
    const ph = boat.physics;
    if (ph.dead) return;
    const S = this.spray;
    const [fx, fz] = ph.forward;
    const rx = -fz, rz = fx;
    const spd = Math.abs(ph.speedF);
    const surface = this.surface(ph, time);
    const near = !ph.airborne && !ph.onRamp;
    const col = ph.overLand ? DUST : WHITE, haze = ph.overLand ? DUST : MIST;
    const hot = ph.boosting || ph.turbo > 0;

    // downwash: the air cushion blows a low ring of droplets (or dust) out to both sides
    if (near) {
      this.acc.bow += dt * (10 + spd * 1.7);
      while (this.acc.bow > 1) {
        this.acc.bow--;
        const s = Math.random() < 0.5 ? -1 : 1, along = this.rand(-1.8, 0.6), out = this.rand(3, 7);
        S.emit(ph.x + fx * along + rx * s * 0.35, surface + 0.1, ph.z + fz * along + rz * s * 0.35,
          ph.vx * 0.25 + rx * s * out, this.rand(0.8, 2.4), ph.vz * 0.25 + rz * s * out,
          this.rand(0.12, 0.28), this.rand(0.3, 0.6), 0.5, col, 1.0, 1.2);
      }
    }
    // jet blast: a low trail kicked up behind, much bigger on boost
    if (near && spd > 10) {
      this.acc.rooster += dt * spd * (hot ? 2.2 : 0.9);
      const px = ph.x - fx * 3.4, pz = ph.z - fz * 3.4;
      while (this.acc.rooster > 1) {
        this.acc.rooster--;
        const back = spd * this.rand(0.1, 0.25), side = this.rand(-1.6, 1.6);
        S.emit(px + this.rand(-0.4, 0.4), surface + 0.1, pz + this.rand(-0.4, 0.4),
          ph.vx * 0.3 - fx * back + rx * side, this.rand(1.5, 3.5) + (hot ? spd * 0.07 : 0), ph.vz * 0.3 - fz * back + rz * side,
          this.rand(0.14, 0.32), this.rand(0.4, 0.8), 0.6, col, 0.8, 0.8);
      }
      this.acc.mist += dt * spd * (ph.overLand ? 0.5 : 0.22);
      while (this.acc.mist > 1) {
        this.acc.mist--;
        S.emit(px, surface + 0.5, pz,
          ph.vx * 0.25 + this.rand(-1, 1), this.rand(0.8, 2), ph.vz * 0.25 + this.rand(-1, 1),
          this.rand(1.0, 1.8), this.rand(0.8, 1.4), ph.overLand ? 0.16 : 0.08, haze, 1.8, 2.4);
      }
    }

    // drift: a fan of spray thrown from the outside of the slide
    if (ph.drifting && near) {
      this.acc.drift += dt * (40 + spd * 2);
      const s = -ph.driftDir; // outside of the turn
      while (this.acc.drift > 1) {
        this.acc.drift--;
        const along = this.rand(-2.6, 1.8);
        const out = this.rand(4, 10);
        S.emit(ph.x + fx * along + rx * s * 1.1, surface + 0.1, ph.z + fz * along + rz * s * 1.1,
          ph.vx * 0.4 + rx * s * out, this.rand(2.5, 6.5), ph.vz * 0.4 + rz * s * out,
          this.rand(0.35, 0.9), this.rand(0.6, 1.1), 0.7, col, 2.0, 0.9);
      }
    }

    // smoke when the hull is hurt
    if (ph.health < 45) {
      this.acc.smoke += dt * (45 - ph.health) * 0.8;
      while (this.acc.smoke > 1) {
        this.acc.smoke--;
        S.emit(ph.x - fx * 1.8, ph.y + 0.6, ph.z - fz * 1.8, this.rand(-0.5, 0.5), this.rand(1.5, 3), this.rand(-0.5, 0.5),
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
    const surface = this.surface(ph, time);
    const land = ph.overLand;
    switch (e.type) {
      case 'land': {
        const k = clamp(e.impact / 10, 0.2, 1.6);
        this.burst(ph.x, surface + 0.2, ph.z, Math.floor(30 + 90 * k), 2, 4 + 6 * k, 1, 2 + 4 * k, 0.4 + 0.3 * k, land ? DUST : WHITE);
        this.burst(ph.x, surface + 0.6, ph.z, 14, 1, 3, 1, 3, 2.2, land ? DUST : MIST, 2);
        if (!land) this.wake.addRipple(ph.x, ph.z, 0.35 + 0.4 * k, 6, 3.5);
        this.onShake(0.12 + 0.35 * k);
        this.audio?.splash(k);
        break;
      }
      case 'collide': {
        this.burst(e.x, surface + 0.3, e.z, 50, 3, 8, 2, 6, 0.5, land ? DUST : WHITE);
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
