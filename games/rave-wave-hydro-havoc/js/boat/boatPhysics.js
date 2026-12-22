// Arcade powerboat physics. Pure JS numbers (no Three.js) so it runs headless,
// on a server, or in tests. Input comes from whoever occupies the driver seat.
import { clamp, damp, lerp, wrapAngle } from '../core/math.js';

/**
 * world = {
 *   waterHeight(x,z,t), floorHeight(x,z), floorGradient(x,z),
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
    this.y = this.world.waterHeight(spawn.x, spawn.z, time) + 0.1;
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.yaw = spawn.yaw; this.yawRate = 0;
    this.pitch = 0; this.roll = 0; this.pitchVel = 0; this.rollVel = 0;
    this.airborne = false; this.airTime = 0; this.inWater = true; this.onRamp = false;
    this.boost = 1; this.boosting = false;
    this.health = this.p.maxHealth;
    this.drifting = false; this.driftTime = 0; this.driftDir = 0; this.turbo = 0;
    this.dead = false; this.deadTimer = 0; this.protect = 2;
    this.sub = 0; this.prevSub = 0;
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
      this.y = lerp(this.y, W.waterHeight(this.x, this.z, t) - 1.2, 1 - Math.exp(-1.5 * dt));
      if (this.deadTimer <= 0) this.events.push({ type: 'respawn' });
      return;
    }

    const [fx, fz] = this.forward;
    const rx = -fz, rz = fx; // starboard
    const speedF = this.vx * fx + this.vz * fz;
    const speedR = this.vx * rx + this.vz * rz;

    // ---- sample the water under the hull
    const hb = W.waterHeight(this.x + fx * 2.6, this.z + fz * 2.6, t);
    const hs = W.waterHeight(this.x - fx * 2.4, this.z - fz * 2.4, t);
    const hp = W.waterHeight(this.x - rx * 1.0, this.z - rz * 1.0, t);
    const hsb = W.waterHeight(this.x + rx * 1.0, this.z + rz * 1.0, t);
    const h0 = W.waterHeight(this.x, this.z, t);
    const hc = (hb + hs + hp + hsb) * 0.125 + h0 * 0.5;
    const slopeF = (hb - hs) / 5.0;
    const slopeR = (hsb - hp) / 2.0;

    const planing = clamp(Math.abs(speedF) / p.topSpeed, 0, 1.3);
    const floatY = hc + p.restRide + planing * p.planeRide;
    this.prevSub = this.sub;
    const sub = (this.sub = floatY - this.y);

    // ---- ramps act as solid ground
    const ramp = this.rampHeight(this.x, this.z);
    const keel = this.y - 0.32;
    this.onRamp = false;
    if (ramp.h > -Infinity && keel < ramp.h + 0.02) {
      const climb = ramp.h - keel;
      if (climb < 1.1 && ramp.hit.along < ramp.hit.r.len - 0.2 + 1) {
        this.onRamp = true;
        this.y = ramp.h + 0.32;
        const vAlong = this.vx * ramp.hit.fx + this.vz * ramp.hit.fz;
        this.vy = Math.max(this.vy, vAlong * ramp.slope);
      } else {
        this._wallFromRamp(ramp.hit);
      }
    }

    // ---- vertical
    const wasAir = this.airborne;
    const prevVy = this.vy;
    let ay = -p.gravity;
    const inWater = sub > -0.04;
    if (inWater && !this.onRamp) {
      ay += Math.min(sub, 1.6) * p.buoyancy * (1 + planing * 0.15);
      ay -= this.vy * p.waterDampY;
    }
    if (!this.onRamp) {
      this.vy += ay * dt;
      this.y += this.vy * dt;
    }
    this.inWater = inWater;
    this.airborne = sub < -0.22 && !this.onRamp;
    if (this.airborne) this.airTime += dt;

    if (wasAir && !this.airborne && !this.onRamp) {
      const impact = -prevVy;
      if (this.airTime > 0.25 || impact > 3) {
        this.events.push({ type: 'land', impact, airTime: this.airTime, x: this.x, z: this.z });
        this.pitchVel -= Math.min(impact, 12) * 0.12;
        if (impact > 11 && (this.pitch > 0.7 || this.pitch < -0.62)) {
          this.damage(8 + impact, 'landing');
          this.vx *= 0.7; this.vz *= 0.7;
        }
      }
      this.airTime = 0;
    }
    // slamming into the face of a wave throws bow spray
    if (inWater && (sub - this.prevSub) / dt > 3.5 && Math.abs(speedF) > 14) {
      this.events.push({ type: 'slam', strength: (sub - this.prevSub) / dt });
    }

    // ---- thrust, drag, grip
    const propIn = sub > -0.3 || this.onRamp;
    this.boosting = !!input.boost && this.boost > 0.02 && propIn;
    const turbo = this.turbo > 0;
    const healthMul = this.health < 30 ? 0.9 : 1;
    const powerMul = this.speedMul || 1;   // Speed power-up
    const top = (this.boosting || turbo ? p.boostSpeed : p.topSpeed) * healthMul * powerMul;
    const accel = p.accel * (this.boosting || turbo ? 1.7 : 1) * powerMul;
    let aF = 0;
    const thr = input.throttle || 0;
    this.throttle = thr;
    if (propIn && !this.onRamp) {
      if (thr > 0 || this.boosting || turbo) {
        const tt = Math.max(thr, this.boosting || turbo ? 1 : 0);
        aF += tt * accel * clamp(1 - speedF / top, -0.6, 1);
      } else if (thr < 0) {
        if (speedF > 0.5) aF += thr * p.brake;
        else if (speedF > -p.reverseSpeed) aF += thr * p.reverseAccel;
      }
      aF -= speedF * p.dragLin + speedF * Math.abs(speedF) * p.dragQuad;
      aF -= slopeF * p.gravity * p.surf;
    } else {
      aF -= speedF * 0.02;
    }

    const grip = this.airborne ? 0.15 : this.onRamp ? 6 : this.drifting ? p.driftGrip : p.grip;
    let newR = speedR * Math.exp(-grip * dt);
    let newF = speedF + aF * dt;
    if (this.drifting) newF += Math.abs(speedR - newR) * 0.3; // carry speed through the slide
    newR -= (inWater ? slopeR * p.gravity * p.surf * 0.6 : 0) * dt;

    // ---- steering
    const steer = clamp(input.steer || 0, -1, 1);
    const wantDrift = !!input.drift && Math.abs(steer) > 0.25 && speedF > 11 && inWater;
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
      this.yawRate = damp(this.yawRate, this.yawRate - steer * 0.4, 1, dt);
    } else {
      this.yawRate = damp(this.yawRate, target, this.onRamp ? 2 : p.yawResponse, dt);
    }
    const dYaw = this.yawRate * dt;
    this.yaw = wrapAngle(this.yaw + dYaw);

    // recompose velocity in the (old) heading frame
    this.vx = fx * newF + rx * newR;
    this.vz = fz * newF + rz * newR;
    if (this.drifting) {
      // arcade drift: momentum swings round with most of the hull's rotation,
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

    this._collideTerrain(dt);
    this._collideProps();
    this._softBounds();

    // ---- attitude
    const bowRise =
      p.bowRise * Math.sin(Math.min(1, Math.abs(speedF) / 18) * Math.PI * 0.5) * (1 - 0.45 * clamp((speedF - 18) / 25, 0, 1)) +
      (this.boosting || turbo ? 0.035 : 0) + Math.max(0, thr) * 0.015;
    if (this.onRamp) {
      const tp = Math.atan(ramp.slope);
      this.pitch = damp(this.pitch, tp, 14, dt);
      this.pitchVel = 0;
    } else if (!this.airborne) {
      const tPitch = Math.atan(slopeF) + bowRise;
      this.pitchVel += ((tPitch - this.pitch) * p.pitchK - this.pitchVel * p.pitchD) * dt;
    } else {
      this.pitchVel += (-0.42 + (input.airPitch || 0) * 2.6) * dt;
      this.pitchVel *= Math.exp(-0.6 * dt);
    }
    const lean = steer * 0.15 * spdN + (this.drifting ? this.driftDir * 0.09 : 0);
    if (!this.airborne) {
      const tRoll = lean - Math.atan(slopeR) * 0.8;
      this.rollVel += ((tRoll - this.roll) * p.rollK - this.rollVel * p.rollD) * dt;
    } else {
      this.rollVel += (steer * 0.6 - this.roll * 1.5) * dt;
    }
    this.pitch = clamp(this.pitch + this.pitchVel * dt, -0.75, 0.95);
    this.roll = clamp(this.roll + this.rollVel * dt, -0.7, 0.7);

    this.speedF = this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw);
    this.speedR = this.vx * -Math.cos(this.yaw) + this.vz * Math.sin(this.yaw);
  }

  _collideTerrain() {
    const W = this.world;
    const [fx, fz] = this.forward;
    const probes = [
      [this.x + fx * 3.2, this.z + fz * 3.2],
      [this.x, this.z],
      [this.x - fx * 2.8, this.z - fz * 2.8],
    ];
    const keel = this.y - 0.35;
    for (const [px, pz] of probes) {
      const th = W.floorHeight(px, pz);
      const pen = th - keel;
      if (pen <= 0) continue;
      const g = W.floorGradient(px, pz);
      let nx = -g.x, nz = -g.z;
      let nl = Math.hypot(nx, nz);
      if (nl < 1e-3) { nx = -this.vx; nz = -this.vz; nl = Math.hypot(nx, nz) || 1; }
      nx /= nl; nz /= nl;
      const vn = this.vx * nx + this.vz * nz;
      if (pen > 0.45 || Math.hypot(g.x, g.z) > 0.35) {
        // shoreline wall: shove out and bounce
        const push = Math.min(pen, 1.5) * 0.6;
        this.x += nx * push; this.z += nz * push;
        if (vn < 0) {
          this.vx -= 1.35 * vn * nx; this.vz -= 1.35 * vn * nz;
          if (-vn > 7) {
            this.damage((-vn - 7) * 2.2, 'crash');
            this.events.push({ type: 'collide', strength: -vn, x: px, z: pz });
          }
        }
      } else {
        // beached on a sandbar: heavy drag, ride up
        const k = Math.exp(-2.5 * (1 / 120));
        this.vx *= k; this.vz *= k;
        this.y = Math.max(this.y, th + 0.33);
        this.vy = Math.max(this.vy, 0);
      }
    }
  }

  _collideProps() {
    const R = this.p.radius;
    for (const c of this.world.colliders) {
      if (this.y - 0.3 > c.top) continue;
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
