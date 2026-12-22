/**
 * Raw devices: keyboard, mouse (relative motion, buttons, absolute cursor, pointer lock)
 * and every connected gamepad tracked separately with edge-triggered buttons.
 * Seat logic (who drives, who aims) lives in controls.js.
 *
 * Standard (Xbox) gamepad layout: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT,
 * 8 View, 9 Menu, 10 LS, 11 RS, 12–15 D-pad. Axes: 0/1 left stick, 2/3 right stick.
 */
export const deadzone = (v, z = 0.15) => (Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z));

export class InputHub {
  constructor(target) {
    this.target = target;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { dx: 0, dy: 0, left: false, leftPressed: false, rightPressed: false, dragging: false, x: 0.5, y: 0.5, moved: false };
    this.locked = false;
    this.pads = [];
    this._prev = new Map();

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.left = false; this.mouse.dragging = false; });

    target.addEventListener('contextmenu', (e) => e.preventDefault());
    target.addEventListener('pointerdown', (e) => {
      if (e.button === 0) { this.mouse.left = true; this.mouse.leftPressed = true; }
      if (e.button === 2) this.mouse.rightPressed = true;
      this.mouse.dragging = true;
      try { target.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    });
    const up = (e) => {
      if (!e || e.button === 0) this.mouse.left = false;
      this.mouse.dragging = false;
    };
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', () => up());
    target.addEventListener('pointermove', (e) => {
      this.mouse.dx += e.movementX || 0;
      this.mouse.dy += e.movementY || 0;
      const r = target.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) / Math.max(1, r.width);
      this.mouse.y = (e.clientY - r.top) / Math.max(1, r.height);
      this.mouse.moved = true;
    });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === target; });
  }

  requestLock() {
    if (this.locked || !this.target.requestPointerLock) return;
    try {
      const p = this.target.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch { /* not allowed here: aiming still works with plain mouse movement */ }
  }

  releaseLock() {
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch { /* ignore */ }
  }

  key(...codes) { return codes.some((c) => this.keys.has(c)); }
  wasPressed(code) { return this.pressed.has(code); }

  /** Call once per frame before reading. */
  poll() {
    const raw = navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected) : [];
    raw.sort((a, b) => a.index - b.index);
    this.pads = raw.map((p) => {
      const prev = this._prev.get(p.index) || [];
      const now = p.buttons.map((b) => b.value > 0.5);
      this._prev.set(p.index, now);
      return {
        index: p.index,
        b: (i) => (p.buttons[i] ? p.buttons[i].value : 0),
        held: (i) => !!now[i],
        pressed: (i) => !!now[i] && !prev[i],
        axis: (i, z) => deadzone(p.axes[i] || 0, z),
        rumble: (strong, weak, ms) => {
          try { p.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch { /* ignore */ }
        },
      };
    });
  }

  pad(slot) { return this.pads[slot] || null; }
  anyPadPressed(i) { return this.pads.some((p) => p.pressed(i)); }

  consumeMouse() {
    const m = { dx: this.mouse.dx, dy: this.mouse.dy };
    this.mouse.dx = this.mouse.dy = 0;
    return m;
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.leftPressed = false;
    this.mouse.rightPressed = false;
    this.mouse.moved = false;
  }
}
