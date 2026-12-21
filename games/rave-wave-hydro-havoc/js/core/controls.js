import { CONFIG } from '../config.js';
import { clamp } from './math.js';

/**
 * Maps devices onto the boat's two seats.
 *
 * Solo:  keyboard + mouse + controller 1 do everything. Y toggles gunner view.
 * Co-op: Player 1 drives with keyboard (WASD/arrows) or controller 1.
 *        Player 2 aims a crosshair with the mouse or controller 2 and fires.
 *
 * Output (read by main.js each frame):
 *   driver  {throttle, steer, drift, boost, airPitch, steerHeld, throttleHeld}
 *   gunner  {dYaw, dPitch, fire, cursorX, cursorY}   (aim deltas in radians; cursor in 0..1 screen)
 *   look    {dx, dy, active}                          (chase-camera orbit)
 *   actions Set of 'start','gun','camera','reset','help','quality','mute'
 */
export class Controls {
  constructor(hub) {
    this.hub = hub;
    this.coop = false;
    this._steer = 0;
    this.driver = { throttle: 0, steer: 0, drift: false, boost: false, airPitch: 0, steerHeld: false, throttleHeld: false };
    this.gunner = { dYaw: 0, dPitch: 0, fire: false, cursorX: 0.5, cursorY: 0.45 };
    this.look = { dx: 0, dy: 0, active: false };
    this.actions = new Set();
    this.lastDevice = 'keyboard';
    this.touch = null;   // TouchControls (ui/touchControls.js), set by main.js
  }

  /** gunView: solo player is in first-person turret mode. */
  update(dt, gunView) {
    const H = this.hub;
    const W = CONFIG.weapons;
    const A = this.actions;
    A.clear();
    const p1 = H.pad(0);
    const p2 = this.coop ? H.pad(1) : null;
    const mouse = H.consumeMouse();

    // ---------------- actions
    if (H.wasPressed('Enter') || H.anyPadPressed(0) && !this._started) A.add('start');
    if (H.wasPressed('Space') && !this._started) A.add('start');
    if (!this.coop && (H.wasPressed('KeyY') || H.mouse.rightPressed || (p1 && p1.pressed(3)))) A.add('gun');
    if (H.wasPressed('KeyC') || (p1 && p1.pressed(4))) A.add('camera');
    if (H.wasPressed('KeyR') || (p1 && p1.pressed(8))) A.add('reset');
    if (H.wasPressed('KeyH') || H.wasPressed('Escape') || (p1 && p1.pressed(9))) A.add('help');
    if (H.wasPressed('KeyP')) A.add('quality');
    if (H.wasPressed('KeyM')) A.add('mute');
    if (H.wasPressed('KeyN')) A.add('music');

    // ---------------- driver seat
    const d = this.driver;
    const up = H.key('KeyW', 'ArrowUp') ? 1 : 0;
    const down = H.key('KeyS', 'ArrowDown') ? 1 : 0;
    const left = H.key('KeyA', 'ArrowLeft') ? 1 : 0;
    const right = H.key('KeyD', 'ArrowRight') ? 1 : 0;
    const want = right - left;
    this._steer += (want - this._steer) * Math.min(1, dt * (want === 0 ? 10 : 6));
    let throttle = up - down, steer = this._steer;
    let drift = H.key('Space'), boost = H.key('ShiftLeft', 'ShiftRight');
    let airPitch = up - down;
    let steerHeld = want !== 0, throttleHeld = up + down > 0;
    if (up + down + left + right > 0) this.lastDevice = 'keyboard';

    if (p1) {
      const ls = p1.axis(0);
      const rt = p1.b(7), lt = p1.b(6);
      // in solo gun view RT fires, so it no longer drives
      const padThrottle = gunView ? -lt : rt - lt;
      if (Math.abs(ls) > 0 || Math.abs(padThrottle) > 0.05 || p1.held(0) || p1.held(1) || p1.held(2) || p1.held(5)) this.lastDevice = 'pad';
      if (this.lastDevice === 'pad') {
        steer = ls;
        throttle = padThrottle;
        steerHeld = Math.abs(ls) > 0.1;
        throttleHeld = Math.abs(padThrottle) > 0.05;
        drift = !gunView && (p1.held(1) || p1.held(2) || p1.held(5));
        boost = !gunView && p1.held(0);
        airPitch = -p1.axis(1);
      }
    }
    // touch screen: steering stick, auto-accelerate, BRAKE / DRIFT / BOOST buttons
    const T = this.touch;
    if (T && T.enabled) {
      if (T.used) this.lastDevice = 'touch';
      if (this.lastDevice === 'touch') {
        steer = T.steer;
        steerHeld = T.steerHeld;
        throttle = T.brake ? -1 : 1;
        throttleHeld = T.brake || !gunView;   // in gunner view the auto-steer holds cruise speed
        drift = !gunView && T.drift;
        boost = T.boost;
        airPitch = T.brake ? -1 : 0;
      }
      for (const a of T.actions) A.add(a);
    }
    d.throttle = clamp(throttle, -1, 1);
    d.steer = clamp(steer, -1, 1);
    d.drift = drift; d.boost = boost; d.airPitch = airPitch;
    d.steerHeld = steerHeld; d.throttleHeld = throttleHeld;

    // ---------------- gunner seat
    const g = this.gunner;
    g.dYaw = 0; g.dPitch = 0; g.fire = false;
    if (!this.coop) {
      // solo first-person aiming: mouse (locked or not) and controller 1 right stick
      if (gunView) {
        g.dYaw -= mouse.dx * W.aimSensitivity;
        g.dPitch -= mouse.dy * W.aimSensitivity;
        g.fire = H.mouse.left || H.key('KeyF');
        if (T && T.enabled) {
          g.dYaw -= T.aimDx * W.touchAimSensitivity;
          g.dPitch -= T.aimDy * W.touchAimSensitivity;
          g.fire = g.fire || T.fire;
        }
        if (p1) {
          g.dYaw -= curve(p1.axis(2)) * W.padAimRate[0] * dt;
          g.dPitch -= curve(p1.axis(3)) * W.padAimRate[1] * dt;
          g.fire = g.fire || p1.b(7) > 0.3;
        }
      }
    } else {
      // co-op: player 2 moves a crosshair over the shared view
      if (H.mouse.moved) { g.cursorX = H.mouse.x; g.cursorY = H.mouse.y; }
      g.fire = H.mouse.left || H.key('KeyF');
      if (p2) {
        const ax = p2.axis(2) || p2.axis(0), ay = p2.axis(3) || p2.axis(1);
        g.cursorX = clamp(g.cursorX + curve(ax) * dt * 0.75, 0.02, 0.98);
        g.cursorY = clamp(g.cursorY + curve(ay) * dt * 0.75, 0.04, 0.96);
        g.fire = g.fire || p2.b(7) > 0.3 || p2.held(0);
      }
    }

    // ---------------- chase camera look-around (driving view only)
    const l = this.look;
    l.dx = 0; l.dy = 0; l.active = false;
    if (!gunView) {
      if (!this.coop && H.mouse.dragging) { l.dx += mouse.dx; l.dy += mouse.dy; l.active = true; }
      if (T && T.enabled && (T.aimDx || T.aimDy)) { l.dx += T.aimDx; l.dy += T.aimDy; l.active = true; }
      if (p1) {
        const rx = p1.axis(2), ry = p1.axis(3);
        if (rx || ry) { l.dx += rx * dt * 260; l.dy += ry * dt * 160; l.active = true; }
      }
    }
  }

  markStarted() { this._started = true; }

  /** after main.js has read everything this frame */
  endFrame() { if (this.touch) this.touch.endFrame(); }
}

const curve = (v) => Math.sign(v) * Math.abs(v) ** 1.6;
