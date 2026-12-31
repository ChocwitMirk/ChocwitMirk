// Arcade hover-bike physics (Jet Moto style). The bike rides a cushion of air above a smoothed
// surface: whichever is higher of the water (with the swell mostly ironed out) and the ground,
// so it flies over the water and straight up onto land.
// Pure JS numbers (no Three.js) so it runs headless,
// on a server, or in tests. Input comes from whoever occupies the driver seat.
import { clamp, damp, lerp, wrapAngle } from '../core/math.js';

/**
 * world = {
 *   waterHeight(x,z,t), floorHeight(x,z),
 *   corridor(x,z) -> { over, nx, nz }  how far outside the course (m) and the way back in
 *   colliders: [{x,z,r,top,soft?}], ramps: [{x,z,yaw,len,width,h0,h1}]
 * }
 */
export class BoatPhysics {
  constructor(params, world) {
    this.p = params;
    this.world = world;
    this.events = [];
    this.reset({ x: 0, z: 0, yaw: 0 }, 0);
  }

  reset(spawn, time) {
    this.x = spawn.x; this.z = spawn.z;
    this.surfY = this.surface(spawn.x, spawn.z, time);
    this.y = this.surfY + this.p.hoverHeight;
    this.overLand = this.world.floorHeight(spawn.x, spawn.z) > 0.1;
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.yaw = spawn.yaw; this.yawRate = 0;
    this.pitch = 0; this.roll = 0; this.pitchVel = 0; this.rollVel = 0;
    this.airborne = false; this.airTime = 0; this.inWater = true; this.onRamp = false;
    this.boost = 1; this.boosting = false;
    this.health = this.p.maxHealth;
    this.drifting = false; this.driftTime = 0; this.driftDir = 0; this.turbo = 0;
    this.dead = false; this.deadTimer = 0; this.protect = 2;
    this.speedF = 0; this.speedR = 0; this.throttle = 0;
  }

  get forward() { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }
  get speed() { return Math.hypot(this.vx, this.vz); }

  damage(amount, source) {
    if (this.shielded) amount = 0;   // Shield power-up (set each frame by the add-on pack)
    if (this.dead || this.protect > 0 || amount <= 0) return;
    this.health = Math.max(0, this.health - amount);
    this.events.push({ type: 'damage', amount, source });
    if (this.health <= 0) {
      this.dead = true;
      this.deadTimer = 2.4;
      this.events.push({ type: 'destroyed', x: this.x, y: this.y, z: this.z });
    }
  }

  /** The surface the bike feels: ground, or the water with only a little of the swell left in. */
  surface(x, z, t) {
    const water = this.world.waterHeight(x, z, t) * this.p.waveFollow;
    return Math.max(water, this.world.floorHeight(x, z));
  }

  rampHeight(x, z) {
    let best = -Infinity, slope = 0, hit = null;
    for (const r of this.world.ramps) {
      const fx = Math.sin(r.yaw), fz = Math.cos(r.yaw);
      const dx = x - r.x, dz = z - r.z;
      const along = dx * fx + dz * fz;
      const side = dx * -fz + dz * fx;
      if (Math.abs(side) < r.width / 2 && along >= 0 && along <= r.len) {
        const h = r.h0 + ((r.h1 - r.h0) * along) / r.len;
        if (h > best) { best = h; slope = (r.h1 - r.h0) / r.len; hit = { r, along, side, fx, fz }; }
      }
    }
    return { h: best, slope, hit };
  }

  step(dt, input, t) {
    const p = this.p, W = this.world;
    if (this.protect > 0) this.protect -= dt;

    if (this.dead) {
      this.deadTimer -= dt;
      this.vx *= Math.exp(-2 * dt); this.vz *= Math.exp(-2 * dt);
      this.y = lerp(this.y, this.surface(this.x, this.z, t) - 1.2, 1 - Math.exp(-1.5 * dt));
      if (this.deadTimer <= 0) this.events.push({ type: 'respawn' });
      return;
    }

    const [fx, fz] = this.forward;
    const rx = -fz, rz = fx; // starboard
    const speedF = this.vx * fx + this.vz * fz;
    const speedR = this.vx * rx + this.vz * rz;

    // ---- the surface under the bike, averaged nose to tail so small chop disappears
    const hb = this.surface(this.x + fx * 3.2, this.z + fz * 3.2, t);
    const hs = this.surface(this.x - fx * 2.6, this.z - fz * 2.6, t);
    let surf = (hb + hs + this.surface(this.x, this.z, t) * 2) / 4;
    let slopeF = (hb - hs) / 5.8;
    const spdA = Math.abs(speedF);
    this.overLand = W.floorHeight(this.x, this.z) > 0.1;

    // ---- ramps count as ground
    const ramp = this.rampHeight(this.x, this.z);
    this.onRamp = false;
    if (ramp.h > surf) {
      if (ramp.h - (this.y - p.hoverHeight) < 1.6) {
        this.onRamp = true;
        surf = ramp.h;
        slopeF = ramp.slope * (fx * ramp.hit.fx + fz * ramp.hit.fz);
      } else if (this.y < ramp.h + 0.3) this._wallFromRamp(ramp.hit);
    }
    // how fast the surface is rising under us; crests let go so the bike can fly off them
    const surfVel = clamp((surf - this.surfY) / dt, -5, 16);
    this.surfY = surf;

    // ---- hover: a damped spring to hoverHeight that fades out once the bike is well clear
    const wasAir = this.airborne;
    const prevVy = this.vy;
    const gap = this.y - surf;
    const hold = 1 - clamp((gap - p.hoverHeight - 0.5) / 1.3, 0, 1);
    let ay = -p.gravity;
    if (hold > 0) {
      const err = p.hoverHeight - gap;
      const lift = p.gravity + err * p.hoverK * (err > 0.5 ? 1.8 : 1) - (this.vy - surfVel) * p.hoverD;
      ay = Math.max(-p.gravity * 1.25, lift * hold - p.gravity);
    }
    this.vy += ay * dt;
    this.y += this.vy * dt;
    if (this.y < surf + 0.4) { this.y = surf + 0.4; this.vy = Math.max(this.vy, surfVel, 0); }
    this.airborne = this.y - surf > p.hoverHeight + 1.3;
    this.inWater = !this.airborne;          // "in contact" with the surface through the air cushion
    if (this.airborne) this.airTime += dt;

    if (wasAir && !this.airborne) {
      const impact = -prevVy;
      if (this.airTime > 0.25 || impact > 4) {
        this.events.push({ type: 'land', impact, airTime: this.airTime, x: this.x, z: this.z });
        this.pitchVel -= Math.min(impact, 12) * 0.08;
        if (impact > 11 && Math.abs(this.pitch) > 0.68) {
          this.damage(8 + impact, 'landing');
          this.vx *= 0.7; this.vz *= 0.7;
        }
      }
      this.airTime = 0;
    }

    // ---- thrust, drag, grip
    const propIn = !this.airborne;
    this.boosting = !!input.boost && this.boost > 0.02 && propIn;
    const turbo = this.turbo > 0;
    const healthMul = this.health < 30 ? 0.9 : 1;
    const powerMul = this.speedMul || 1;   // Speed power-up
    const top = (this.boosting || turbo ? p.boostSpeed : p.topSpeed) * healthMul * powerMul;
    const accel = p.accel * (this.boosting || turbo ? 1.7 : 1) * powerMul;
    let aF = 0;
    const thr = input.throttle || 0;
    this.throttle = thr;
    if (propIn) {
      if (thr > 0 || this.boosting || turbo) {
        const tt = Math.max(thr, this.boosting || turbo ? 1 : 0);
        aF += tt * accel * clamp(1 - speedF / top, -0.6, 1);
      } else if (thr < 0) {
        if (speedF > 0.5) aF += thr * p.brake;
        else if (speedF > -p.reverseSpeed) aF += thr * p.reverseAccel;
      }
      aF -= speedF * p.dragLin + speedF * Math.abs(speedF) * p.dragQuad;
      aF -= slopeF * p.gravity * p.surf;   // hills slow you, drops speed you up
    } else {
      aF -= speedF * 0.02;
    }

    const grip = this.airborne ? 0.15 : this.drifting ? p.driftGrip : p.grip;
    let newR = speedR * Math.exp(-grip * dt);
    let newF = speedF + aF * dt;
    if (this.drifting) newF += Math.abs(speedR - newR) * 0.3; // carry speed through the slide

    // ---- steering
    const steer = clamp(input.steer || 0, -1, 1);
    const wantDrift = !!input.drift && Math.abs(steer) > 0.25 && speedF > 11 && !this.airborne;
    if (wantDrift && !this.drifting) { this.drifting = true; this.driftDir = Math.sign(steer); this.driftTime = 0; }
    if (this.drifting) {
      if (!input.drift || speedF < 8) {
        if (this.driftTime > 0.9) {
          this.turbo = 0.5 + Math.min(this.driftTime, 2.6) * 0.32;
          this.events.push({ type: 'turbo', power: this.turbo });
        }
        this.drifting = false;
      } else this.driftTime += dt;
    }

    const spdN = clamp(Math.abs(speedF) / 12, 0, 1);
    const hiDamp = 1 - 0.35 * clamp(Math.abs(speedF) / p.topSpeed, 0, 1);
    let target = -steer * p.turnRate * spdN * hiDamp * (speedF < -0.5 ? -1 : 1);
    if (this.drifting) target = -(this.driftDir * 0.55 + steer * 0.6) * p.turnRate * p.driftTurnMul;
    if (this.airborne) {
      this.yawRate = damp(this.yawRate, -steer * p.turnRate * 0.45, 2, dt);
    } else {
      this.yawRate = damp(this.yawRate, target, p.yawResponse, dt);
    }
    const dYaw = this.yawRate * dt;
    this.yaw = wrapAngle(this.yaw + dYaw);

    // recompose velocity in the (old) heading frame
    this.vx = fx * newF + rx * newR;
    this.vz = fz * newF + rz * newR;
    if (this.drifting) {
      // arcade drift: momentum swings round with most of the bike's rotation,
      // so a held slide carries speed through the corner instead of scrubbing it off
      const d = dYaw * 0.82, c = Math.cos(d), s = Math.sin(d);
      const vx = this.vx;
      this.vx = vx * c + this.vz * s;
      this.vz = -vx * s + this.vz * c;
    }

    // ---- boost meter & turbo
    if (this.boosting) this.boost = Math.max(0, this.boost - p.boostDrain * dt);
    else this.boost = Math.min(1, this.boost + p.boostRegen * dt);
    if (this.turbo > 0) this.turbo = Math.max(0, this.turbo - dt);

    // ---- integrate horizontal
    this.x += this.vx * dt;
    this.z += this.vz * dt;

    this._collideCorridor();
    this._collideProps();
    this._softBounds();

    // ---- attitude: nose follows the slope and lifts under power; the bike banks hard into turns
    if (!this.airborne) {
      const lift = p.noseLift * clamp(aF / 25, -1.3, 1) + (this.boosting || turbo ? 0.05 : 0);
      const tPitch = Math.atan(slopeF) + lift;
      this.pitchVel += ((tPitch - this.pitch) * p.pitchK - this.pitchVel * p.pitchD) * dt;
    } else {
      this.pitchVel += (-0.3 - this.pitch * 0.8 + (input.airPitch || 0) * 2.6) * dt;
      this.pitchVel *= Math.exp(-0.9 * dt);
    }
    const lean = steer * p.lean * spdN + (this.drifting ? this.driftDir * 0.16 : 0);
    this.rollVel += ((lean - this.roll) * p.rollK * (this.airborne ? 0.4 : 1) - this.rollVel * p.rollD) * dt;
    this.pitch = clamp(this.pitch + this.pitchVel * dt, -0.75, 0.95);
    this.roll = clamp(this.roll + this.rollVel * dt, -0.9, 0.9);
    this.steer = steer;

    this.speedF = this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw);
    this.speedR = this.vx * -Math.cos(this.yaw) + this.vz * Math.sin(this.yaw);
  }

  /** The banks: you can ride up the shore a little, then the jungle (or canyon wall) stops you. */
  _collideCorridor() {
    const c = this.world.corridor(this.x, this.z);
    if (c.over <= 0) return;
    this.x += c.nx * c.over; this.z += c.nz * c.over;
    const vn = this.vx * c.nx + this.vz * c.nz;
    if (vn >= 0) return;
    this.vx -= 1.3 * vn * c.nx; this.vz -= 1.3 * vn * c.nz;
    if (-vn > 9) {
      this.damage((-vn - 9) * 1.8, 'crash');
      this.events.push({ type: 'collide', strength: -vn, x: this.x, z: this.z });
    }
  }

  _collideProps() {
    const R = this.p.radius;
    for (const c of this.world.colliders) {
      if (this.y - 0.6 > c.top) continue;
      const dx = this.x - c.x, dz = this.z - c.z;
      const d = Math.hypot(dx, dz);
      const min = c.r + R;
      if (d >= min || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d;
      const pen = min - d;
      this.x += nx * pen; this.z += nz * pen;
      const vn = this.vx * nx + this.vz * nz;
      if (vn < 0) {
        const e = c.soft ? 1.2 : 1.4;
        this.vx -= e * vn * nx; this.vz -= e * vn * nz;
        if (!c.soft && -vn > 6) {
          this.damage((-vn - 6) * 2.4, 'crash');
          this.events.push({ type: 'collide', strength: -vn, x: c.x + nx * c.r, z: c.z + nz * c.r });
        } else if (c.soft && -vn > 3) this.events.push({ type: 'bump', strength: -vn, x: c.x, z: c.z });
      }
    }
  }

  _wallFromRamp(hit) {
    // hit the side or the cliff of a ramp from below: push out the nearest way
    const { r, along, side, fx, fz } = hit;
    const toSide = r.width / 2 - Math.abs(side);
    const toEnd = r.len - along;
    let nx, nz, pen;
    if (toSide < toEnd) {
      const s = Math.sign(side) || 1;
      nx = -fz * s; nz = fx * s; pen = toSide;
    } else {
      nx = fx; nz = fz; pen = toEnd;
    }
    this.x += nx * (pen + 0.05); this.z += nz * (pen + 0.05);
    const vn = this.vx * nx + this.vz * nz;
    if (vn < 0) {
      this.vx -= 1.4 * vn * nx; this.vz -= 1.4 * vn * nz;
      if (-vn > 6) {
        this.damage((-vn - 6) * 2.4, 'crash');
        this.events.push({ type: 'collide', strength: -vn, x: this.x, z: this.z });
      }
    }
  }

  _softBounds() {
    const r = Math.hypot(this.x, this.z);
    const max = 900;
    if (r > max) {
      const nx = this.x / r, nz = this.z / r;
      this.x = nx * max; this.z = nz * max;
      const vn = this.vx * nx + this.vz * nz;
      if (vn > 0) { this.vx -= 1.3 * vn * nx; this.vz -= 1.3 * vn * nz; }
    }
  }
}
