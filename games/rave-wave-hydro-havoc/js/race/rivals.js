import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Boat } from '../boat/boat.js';
import { clamp } from '../core/math.js';

/**
 * AI rival powerboats (Hydro Thunder / VR Powerboat Racing style): same physics as the player,
 * each racing its own line through the gates, using boost on the straights, bumping into
 * other boats, and kept close with light catch-up (rubber banding).
 * Also owns the race overlay: 3-2-1-GO countdown, live position and the results board.
 */
const R = CONFIG.rivals;

export class Rivals {
  constructor({ toon, world, wakeBuffer, course, terrain, scene, audio }) {
    this.course = course; this.terrain = terrain; this.audio = audio;
    this.list = R.boats.map((cfg, i) => {
      const boat = new Boat({ toon, params: { ...CONFIG.boat }, world, wakeBuffer });
      recolor(boat.model.root, cfg.colors);
      scene.add(boat.model.root);
      const seat = { driver: { throttle: 0, steer: 0, drift: false, boost: false, airPitch: 0 } };
      boat.seats.driver = seat;
      return { cfg, boat, seat, lane: R.lanes[i % R.lanes.length], next: 0, lap: 0, prevSide: null,
        lastGate: -1, finished: false, finishTime: 0, boosting: false, slow: 0, hitCd: 0, progress: 0 };
    });
    this.hold = true;
    this.raceStart = 0;
    this._tmp = new THREE.Vector3();
    this.ui = new RaceUI();
  }

  /** Line everyone up on the grid behind the start gate. Returns the player's grid spot. */
  reset(time) {
    const g0 = this.course.gates[0];
    // grid: rows of two behind gate 0, facing through it
    const slots = R.grid.map(([side, back]) => ({
      x: g0.x - g0.dx * back + -g0.dz * side, z: g0.z - g0.dz * back + g0.dx * side, yaw: g0.yaw,
    }));
    const playerSlot = slots[R.playerSlot];
    let k = 0;
    for (const r of this.list) {
      if (k === R.playerSlot) k++;
      r.boat.reset(slots[k++], time);
      r.boat.physics.boost = R.startBoost;
      Object.assign(r, { next: 0, lap: 0, prevSide: null, lastGate: -1, finished: false, finishTime: 0, boosting: false, slow: 0, progress: 0 });
    }
    this.hold = true;
    return playerSlot;
  }

  /** Fixed-step: AI driving + physics. */
  step(dt, time, playerProgress) {
    for (const r of this.list) {
      const ph = r.boat.physics, e = r.seat.driver;
      if (this.hold || ph.dead) { e.throttle = 0; e.steer = 0; e.boost = false; }
      else {
        e.steer = this.course.steerToward(ph, this.terrain, r.next, r.lane);
        const sharp = Math.abs(e.steer) > 0.85 && ph.speedF > 30;
        e.throttle = r.finished ? 0.5 : sharp ? 0.55 : 1;
        // boost on straights, in bursts
        if (!r.boosting && ph.boost > 0.45 && Math.abs(e.steer) < 0.2 && Math.random() < dt * 0.8) r.boosting = true;
        if (r.boosting && (ph.boost < 0.08 || Math.abs(e.steer) > 0.5)) r.boosting = false;
        e.boost = r.boosting && !r.finished;
        e.drift = false; e.airPitch = 0;
      }
      // catch-up: boats far ahead of the player ease off, boats far behind push harder
      const gap = r.progress - playerProgress;
      let mul = r.cfg.skill * clamp(1 - gap * R.rubberBand, R.rubberMin, R.rubberMax);
      if (r.slow > 0) mul *= R.hitSlow;
      ph.speedMul = mul;
      ph.health = ph.p.maxHealth;   // rivals don't wreck on the scenery (Hydro Thunder AI)
      r.boat.step(dt, time);
    }
  }

  /** Per rendered frame: visuals, lap tracking, respawns. */
  update(dt, time) {
    const laps = CONFIG.course.laps, n = this.course.gates.length, hw = CONFIG.course.gateHalfWidth;
    for (const r of this.list) {
      const ph = r.boat.physics;
      r.slow = Math.max(0, r.slow - dt); r.hitCd = Math.max(0, r.hitCd - dt);
      for (const e of ph.events) {
        if (e.type === 'respawn') {
          const g = this.course.gates[Math.max(0, r.lastGate)];
          r.boat.reset({ x: g.x + g.dx * 8 + -g.dz * r.lane, z: g.z + g.dz * 8 + g.dx * r.lane, yaw: g.yaw }, time);
          r.prevSide = null;
        }
      }
      ph.events.length = 0;
      // gate crossing (same rule as the player's)
      const g = this.course.gates[r.next];
      const rx = ph.x - g.x, rz = ph.z - g.z;
      const along = rx * g.dx + rz * g.dz, lateral = Math.abs(rx * -g.dz + rz * g.dx), side = along >= 0;
      if (r.prevSide === false && side && lateral < hw + 22 && Math.abs(along) < 30 && !ph.dead) {
        r.lastGate = r.next;
        if (r.next === 0) {
          if (r.lap === 0) r.lap = 1;
          else if (r.lap >= laps && !r.finished) { r.finished = true; r.finishTime = time - this.raceStart; }
          else if (!r.finished) r.lap++;
        }
        r.next = (r.next + 1) % n;
        r.prevSide = false;
      } else r.prevSide = side;
      r.progress = r.finished ? (laps + 1) * this.course.length - r.finishTime : this.course.progressOf(ph, r.next, r.lap);
      r.boat.update(dt, time);
    }
  }

  /** Simple hull-to-hull bumping between every pair of boats (player included). */
  collide(playerBoat, onPlayerBump) {
    const boats = [playerBoat, ...this.list.map((r) => r.boat)];
    const rad = R.hullRadius * 2;
    for (let i = 0; i < boats.length; i++) {
      for (let j = i + 1; j < boats.length; j++) {
        const a = boats[i].physics, b = boats[j].physics;
        if (a.dead || b.dead) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        if (d >= rad || d < 1e-3 || Math.abs(a.y - b.y) > 3) continue;
        const nx = dx / d, nz = dz / d, push = (rad - d) / 2;
        a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
        const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (rv < 0) {
          const imp = -rv * 0.8;
          a.vx -= nx * imp * 0.5; a.vz -= nz * imp * 0.5; b.vx += nx * imp * 0.5; b.vz += nz * imp * 0.5;
          a.rollVel += (Math.random() - 0.5) * imp * 0.15; b.rollVel += (Math.random() - 0.5) * imp * 0.15;
          if (i === 0 && imp > 3) onPlayerBump?.(imp);
        }
      }
    }
  }

  /** Turret rounds hit rival boats: a hit slows that boat for a moment. */
  hitSegment(x0, y0, z0, x1, y1, z1, onHit) {
    for (const r of this.list) {
      const ph = r.boat.physics;
      if (ph.dead) continue;
      const abx = x1 - x0, aby = y1 - y0, abz = z1 - z0, l2 = abx * abx + aby * aby + abz * abz || 1;
      let t = ((ph.x - x0) * abx + (ph.y + 0.8 - y0) * aby + (ph.z - z0) * abz) / l2;
      t = clamp(t, 0, 1);
      const px = x0 + abx * t - ph.x, py = y0 + aby * t - (ph.y + 0.8), pz = z0 + abz * t - ph.z;
      if (px * px + py * py + pz * pz < 2.8 * 2.8) {
        r.slow = R.hitSlowTime;
        ph.rollVel += (Math.random() - 0.5) * 0.6;
        onHit?.(x0 + abx * t, y0 + aby * t, z0 + abz * t, r);
        return true;
      }
    }
    return false;
  }

  /** Race order, leader first: [{ name, isPlayer, finished, time }] */
  standings(playerProgress, player) {
    const rows = this.list.map((r) => ({ name: r.cfg.name, color: r.cfg.css, isPlayer: false, progress: r.progress, finished: r.finished, time: r.finishTime }));
    rows.push({ name: 'YOU', color: '#45ff8a', isPlayer: true, progress: playerProgress, finished: player.finished, time: player.time });
    rows.sort((a, b) => (a.finished && b.finished ? a.time - b.time : b.progress - a.progress));
    return rows;
  }

  /** Minimap dots. */
  dots() { return this.list.map((r) => ({ x: r.boat.physics.x, z: r.boat.physics.z, color: r.cfg.css, dead: r.boat.physics.dead })); }
}

/** Swap the Viper's green / purple for a rival's own colours. */
function recolor(root, colors) {
  const map = new Map([[0x39ff7a, colors.main], [0x16c25a, colors.dark], [0x6a22e8, colors.trim], [0x2a0b4f, colors.deep]]);
  root.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.color || o.material.isShaderMaterial) return;
    const hex = o.material.color.getHex();
    if (!map.has(hex)) return;
    o.material = o.material.clone();
    o.material.color.setHex(map.get(hex));
  });
}

// ---------------------------------------------------------------------------- overlay
const ordinal = (n) => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

class RaceUI {
  constructor() {
    const root = (this.root = document.createElement('div'));
    root.id = 'race-ui';
    root.innerHTML = `
      <div class="ru-count" hidden></div>
      <div class="ru-pos" hidden><b>1</b><small>ST</small><span>/ 6</span></div>
      <div class="ru-results panel" hidden>
        <h2>RACE RESULTS</h2>
        <ol></ol>
        <button type="button" class="cta small ru-again">Race again</button>
        <button type="button" class="cta small ru-next"></button>
      </div>`;
    document.body.appendChild(root);
    this.count = root.querySelector('.ru-count');
    this.pos = root.querySelector('.ru-pos');
    this.results = root.querySelector('.ru-results');
    this.again = root.querySelector('.ru-again');
    this.nextTrack = root.querySelector('.ru-next');
    this._lastCount = null;
  }
  countdown(v) {
    if (v === null) { this.count.hidden = true; this._lastCount = null; return; }
    if (v === this._lastCount) return;
    this._lastCount = v;
    this.count.hidden = false;
    this.count.textContent = v;
    this.count.classList.toggle('go', v === 'GO!');
    this.count.style.animation = 'none'; void this.count.offsetWidth; this.count.style.animation = '';
  }
  position(p, total) {
    if (!p) { this.pos.hidden = true; return; }
    this.pos.hidden = false;
    const o = ordinal(p);
    this.pos.querySelector('b').textContent = p;
    this.pos.querySelector('small').textContent = o.slice(String(p).length).toUpperCase();
    this.pos.querySelector('span').textContent = `/ ${total}`;
    this.pos.dataset.p = p;
  }
  showResults(rows, fmt) {
    this.results.querySelector('ol').innerHTML = rows.map((r) =>
      `<li class="${r.isPlayer ? 'me' : ''}"><i style="background:${r.color}"></i><span>${r.name}</span><em>${r.finished ? fmt(r.time) : 'still racing'}</em></li>`).join('');
    this.results.hidden = false;
  }
  hideResults() { this.results.hidden = true; }
}
