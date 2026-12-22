import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { wrapAngle } from '../core/math.js';
import { courseGeometry } from '../race/course.js';

const fmt = (t) => {
  if (t === null || t === undefined) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
};

/**
 * DOM HUD: speed / boost / hull, race panel, next-gate compass, minimap, crosshair with
 * heat gauge, bomb threat markers, mode badge, toasts and help.
 */
export class HUD {
  constructor(terrain) {
    const $ = (id) => document.getElementById(id);
    this.el = {
      hud: $('hud'), speed: $('speed'), boost: $('boost-fill'), hull: $('hull-fill'), hullVal: $('hull-val'),
      flags: $('flags'), fps: $('fps'), quality: $('quality'), cam: $('cam'), toast: $('toast'),
      help: $('help'), air: $('air'), lap: $('lap'), laptime: $('laptime'), best: $('best'), gate: $('gate-count'),
      nav: $('nav'), navArrow: $('nav-arrow'), navDist: $('nav-dist'), wrong: $('wrong-way'),
      minimap: $('minimap'), cross: $('crosshair'), heat: $('heat-arc'), heatLabel: $('heat-label'),
      threats: $('threats'), mode: $('mode-badge'), score: $('score'),
    };
    this._t = 0; this._frames = 0; this._fpsT = 0; this.fps = 60; this._toastT = 0; this._mapT = 0;
    this._v = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this.markers = [];
    for (let i = 0; i < 8; i++) {
      const d = document.createElement('div');
      d.className = 'threat';
      d.innerHTML = '<i></i><span></span>';
      d.hidden = true;
      this.el.threats.appendChild(d);
      this.markers.push(d);
    }
    this._buildMap(terrain);
  }

  toast(msg, secs = 2.2) {
    this.el.toast.textContent = msg;
    this.el.toast.hidden = false;
    this._toastT = secs;
  }

  toggleHelp(force) {
    this.el.help.hidden = force === undefined ? !this.el.help.hidden : !force;
  }

  /**
   * s = { ph, course, time, camera, turret, mode ('solo'|'coop'), gunView, bombs, camMode, quality, cursor }
   */
  update(dt, s) {
    const { ph } = s;
    this._frames++;
    this._fpsT += dt;
    if (this._fpsT >= 0.5) {
      this.fps = this._frames / this._fpsT;
      this._frames = 0; this._fpsT = 0;
      this.el.fps.textContent = Math.round(this.fps) + ' FPS';
    }
    if (this._toastT > 0) {
      this._toastT -= dt;
      if (this._toastT <= 0) this.el.toast.hidden = true;
    }

    // per-frame: crosshair, compass, threat markers (they track moving things)
    this._crosshair(s);
    this._compass(s);
    this._threats(s);

    this._t += dt;
    if (this._t < 1 / 20) return;
    this._t = 0;
    const kmh = Math.round(Math.abs(ph.speedF) * 3.6);
    this.el.speed.textContent = String(kmh).padStart(3, '0');
    this.el.boost.style.transform = `scaleX(${ph.boost.toFixed(3)})`;
    const hp = ph.health / 100;
    this.el.hull.style.transform = `scaleX(${hp.toFixed(3)})`;
    this.el.hull.dataset.level = hp < 0.3 ? 'critical' : hp < 0.6 ? 'damaged' : 'ok';
    this.el.hullVal.textContent = Math.ceil(ph.health);

    const flags = [];
    if (ph.dead) flags.push('<b class="f-red">HULL DESTROYED</b>');
    else {
      if (ph.turbo > 0) flags.push('<b class="f-amber">DRIFT TURBO</b>');
      else if (ph.boosting) flags.push('<b class="f-cyan">BOOST</b>');
      if (ph.drifting) flags.push(`<b class="f-pink">DRIFT ${ph.driftTime > 0.9 ? '●●' : ph.driftTime > 0.45 ? '●○' : '○○'}</b>`);
      if (ph.protect > 0) flags.push('<b class="f-cyan">SHIELD</b>');
      if (s.turret.gun.overheated) flags.push('<b class="f-red">GUN OVERHEATED</b>');
    }
    this.el.flags.innerHTML = flags.join('');
    this.el.air.textContent = ph.airborne && ph.airTime > 0.35 ? `AIR ${ph.airTime.toFixed(1)}s` : '';
    this.el.cam.textContent = s.gunView ? 'GUNNER' : s.camMode;
    this.el.quality.textContent = s.quality;

    // race panel
    const c = s.course;
    const laps = CONFIG.course.laps;
    if (c.lap === 0) {
      this.el.lap.textContent = 'GRID';
      this.el.laptime.textContent = 'Cross the start line';
    } else if (c.finished) {
      this.el.lap.textContent = 'FINISHED';
      this.el.laptime.textContent = fmt(c.finishTime);
    } else {
      this.el.lap.textContent = `LAP ${c.lap}/${laps}`;
      this.el.laptime.textContent = fmt(c.lapTime(s.time));
    }
    this.el.best.textContent = 'BEST ' + fmt(c.best);
    const gi = c.next === 0 ? 'FINISH' : `GATE ${c.next}/${c.gates.length - 1}`;
    this.el.gate.textContent = gi;
    this.el.wrong.hidden = !(c.wrongWayT > 1.2);
    this.el.score.textContent = s.bombs.popped;

    this.el.mode.textContent = s.mode === 'coop'
      ? 'CO-OP · P2 AIMS WITH MOUSE OR CONTROLLER 2'
      : s.gunView ? 'GUNNER · AUTO-STEER ON · Y TO DRIVE' : 'DRIVING · Y FOR GUNNER';
    this.el.mode.dataset.gun = s.gunView || s.mode === 'coop' ? '1' : '0';

    this._mapT++;
    if (this._mapT % 2 === 0) this._drawMap(s);
  }

  _crosshair(s) {
    const show = s.gunView || s.mode === 'coop';
    this.el.cross.hidden = !show || s.ph.dead;
    if (!show) return;
    const x = s.mode === 'coop' ? s.cursor.x * 100 : 50;
    const y = s.mode === 'coop' ? s.cursor.y * 100 : 50;
    this.el.cross.style.left = x + '%';
    this.el.cross.style.top = y + '%';
    const gun = s.turret.gun;
    const C = 2 * Math.PI * 30;
    this.el.heat.style.strokeDasharray = `${(gun.heat * C * 0.5).toFixed(1)} ${C}`;
    this.el.cross.dataset.hot = gun.overheated ? '2' : gun.heat > 0.7 ? '1' : '0';
    this.el.heatLabel.textContent = gun.overheated ? 'OVERHEAT' : '';
  }

  _compass(s) {
    const { camera, course, ph } = s;
    const g = course.nextGate;
    camera.getWorldDirection(this._dir);
    const camYaw = Math.atan2(this._dir.x, this._dir.z);
    const toYaw = Math.atan2(g.x - camera.position.x, g.z - camera.position.z);
    const rel = wrapAngle(toYaw - camYaw);
    this.el.navArrow.style.transform = `rotate(${(-rel * 180) / Math.PI}deg)`;
    const d = Math.hypot(g.x - ph.x, g.z - ph.z);
    this.el.navDist.textContent = `${Math.round(d)} m`;
  }

  _threats(s) {
    const { camera, bombs, ph } = s;
    const W = innerWidth, H = innerHeight;
    const list = bombs.active;
    this.markers.forEach((m, i) => {
      const b = list[i];
      if (!b) { m.hidden = true; return; }
      const dist = Math.hypot(b.x - ph.x, b.y - ph.y, b.z - ph.z);
      const v = this._v.set(b.x, b.y, b.z).project(camera);
      const behind = v.z > 1;
      let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
      const onScreen = !behind && x > 20 && x < W - 20 && y > 20 && y < H - 20;
      m.hidden = false;
      m.dataset.edge = onScreen ? '0' : '1';
      m.dataset.near = dist < 35 ? '2' : dist < 70 ? '1' : '0';
      if (!onScreen) {
        // push to the screen edge in the bomb's direction
        let dx = x - W / 2, dy = y - H / 2;
        if (behind) { dx = -dx; dy = -dy; }
        if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) dy = 1;
        const sx = (W / 2 - 34) / Math.abs(dx || 1e-3), sy = (H / 2 - 34) / Math.abs(dy || 1e-3);
        const k = Math.min(sx, sy);
        x = W / 2 + dx * k; y = H / 2 + dy * k;
        m.firstChild.style.transform = `rotate(${Math.atan2(dy, dx) * 180 / Math.PI + 90}deg)`;
      } else {
        m.firstChild.style.transform = '';
      }
      m.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
      m.lastChild.textContent = `${Math.round(dist)}m`;
    });
  }

  // ---------------------------------------------------------------- minimap

  _buildMap(terrain) {
    const geo = courseGeometry();
    this.geo = geo;
    const xs = geo.gates.map((g) => g.x), zs = geo.gates.map((g) => g.z);
    const pad = 45;
    this.bounds = { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad };
    const cv = this.el.minimap;
    const S = (cv.width = cv.height = 220);
    const b = this.bounds;
    const span = Math.max(b.x1 - b.x0, b.z1 - b.z0);
    this.mapScale = (S - 16) / span;
    this.mapCx = (b.x0 + b.x1) / 2;
    this.mapCz = (b.z0 + b.z1) / 2;
    // static layer: land + course line
    const base = document.createElement('canvas');
    base.width = base.height = S;
    const g = base.getContext('2d');
    const img = g.createImageData(S, S);
    for (let py = 0; py < S; py++) {
      for (let px = 0; px < S; px++) {
        const [x, z] = this.fromMap(px, py);
        const h = terrain.heightAt(x, z);
        const o = (py * S + px) * 4;
        if (h > 0) { img.data[o] = 30; img.data[o + 1] = 70; img.data[o + 2] = 80; img.data[o + 3] = 230; }
        else if (h > -3) { img.data[o] = 60; img.data[o + 1] = 150; img.data[o + 2] = 160; img.data[o + 3] = 120; }
        else { img.data[o] = 20; img.data[o + 1] = 10; img.data[o + 2] = 50; img.data[o + 3] = 120; }
      }
    }
    g.putImageData(img, 0, 0);
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(60,242,255,0.35)';
    g.lineWidth = 7;
    this._path(g);
    g.strokeStyle = 'rgba(60,242,255,0.9)';
    g.lineWidth = 2;
    this._path(g);
    this.mapBase = base;
  }

  toMap(x, z) { return [(x - this.mapCx) * this.mapScale + 110, (z - this.mapCz) * this.mapScale + 110]; }
  fromMap(px, py) { return [(px - 110) / this.mapScale + this.mapCx, (py - 110) / this.mapScale + this.mapCz]; }

  _path(g) {
    g.beginPath();
    this.geo.gates.forEach((q, i) => { const [x, y] = this.toMap(q.x, q.z); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.closePath();
    g.stroke();
  }

  _drawMap(s) {
    const g = this.el.minimap.getContext('2d');
    g.clearRect(0, 0, 220, 220);
    g.drawImage(this.mapBase, 0, 0);
    const c = s.course;
    c.gates.forEach((q, i) => {
      const [x, y] = this.toMap(q.x, q.z);
      const next = i === c.next;
      g.fillStyle = next ? '#3cf2ff' : i === 0 ? '#ffb43c' : 'rgba(255,61,242,0.8)';
      g.beginPath();
      g.arc(x, y, next ? 5.5 : 3, 0, Math.PI * 2);
      g.fill();
      if (next) {
        g.strokeStyle = '#3cf2ff';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(x, y, 8 + 2 * Math.sin(s.time * 6), 0, Math.PI * 2);
        g.stroke();
      }
    });
    for (const d of s.dots || []) {
      if (d.dead) continue;
      const [x, y] = this.toMap(d.x, d.z);
      g.fillStyle = d.color;
      g.beginPath();
      g.arc(x, y, d.color.startsWith('#3cb8') || d.color.startsWith('#ff6a') ? 2 : 4.2, 0, Math.PI * 2);
      g.fill();
    }
    for (const b of s.bombs.active) {
      const [x, y] = this.toMap(b.x, b.z);
      g.fillStyle = '#ff3d5a';
      g.beginPath();
      g.arc(x, y, 3.5, 0, Math.PI * 2);
      g.fill();
    }
    // boat arrow
    const [bx, by] = this.toMap(s.ph.x, s.ph.z);
    g.save();
    g.translate(bx, by);
    g.rotate(Math.PI - s.ph.yaw);
    g.fillStyle = '#45ff8a';
    g.strokeStyle = '#12041f';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -8); g.lineTo(5.5, 6); g.lineTo(0, 3); g.lineTo(-5.5, 6); g.closePath();
    g.stroke(); g.fill();
    g.restore();
  }
}
