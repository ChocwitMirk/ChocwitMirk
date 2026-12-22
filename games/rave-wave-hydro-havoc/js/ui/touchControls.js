/**
 * On-screen touch controls for phones and tablets.
 *
 * Driving:  left thumb = floating steering stick (auto-accelerate), right thumb = BRAKE / DRIFT / BOOST,
 *           drag on the right half of the screen to look around.
 * Gunner:   drag on the right half to aim, hold FIRE (hold-and-release charges the EMP power-up).
 *           The boat auto-steers like the keyboard gunner view; the stick still takes over steering.
 * Extras:   GUN view toggle, camera, back to last gate, help.
 *
 * Shown automatically on touch screens (or the first time the screen is touched).
 * Read by core/controls.js through `controls.touch`.
 */
export class TouchControls {
  constructor() {
    this.enabled = false;
    this.used = false;            // any touch input since the last frame
    this.steer = 0; this.steerHeld = false;
    this.brake = false; this.drift = false; this.boost = false; this.fire = false;
    this.aimDx = 0; this.aimDy = 0;
    this.actions = new Set();
    this.gunView = false;
    this._stick = null;           // { id, x0, y0 }
    this._aim = null;             // { id, x, y }
    this._build();
    const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (coarse || navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches) this.enable();
    window.addEventListener('touchstart', () => this.enable(), { once: true, passive: true });
  }

  enable() {
    if (this.enabled) return;
    this.enabled = true;
    document.body.classList.add('touch');
    this.root.hidden = false;
  }

  /** main.js tells us which view we're in so FIRE / BOOST swap places. */
  setGunView(on) {
    if (on === this.gunView) return;
    this.gunView = on;
    this.root.dataset.gun = on ? '1' : '0';
  }

  /** Called by Controls once per frame after reading. */
  endFrame() {
    this.aimDx = this.aimDy = 0;
    this.actions.clear();
    this.used = !!(this._stick || this._aim || this.brake || this.drift || this.boost || this.fire);
  }

  // ------------------------------------------------------------------ DOM
  _build() {
    const root = (this.root = document.createElement('div'));
    root.id = 'touch';
    root.hidden = true;
    root.dataset.gun = '0';
    root.innerHTML = `
      <div class="t-zone t-aim" data-zone="aim"><span class="t-hint t-aim-hint">DRAG TO AIM</span></div>
      <div class="t-zone t-steer" data-zone="steer"><div class="t-base"><div class="t-knob"></div></div><span class="t-hint">STEER</span></div>
      <div class="t-cluster">
        <button class="t-btn t-gun" data-act="gun" aria-label="Gunner view">GUN</button>
        <button class="t-btn t-drift" data-hold="drift" aria-label="Drift">DRIFT</button>
        <button class="t-btn t-brake" data-hold="brake" aria-label="Brake and reverse">BRAKE</button>
        <button class="t-btn t-boost" data-hold="boost" aria-label="Boost">BOOST</button>
        <button class="t-btn t-fire" data-hold="fire" aria-label="Fire">FIRE</button>
      </div>
      <div class="t-small">
        <button class="t-btn t-mini" data-act="camera" aria-label="Camera">CAM</button>
        <button class="t-btn t-mini" data-act="reset" aria-label="Back to last gate">↺</button>
        <button class="t-btn t-mini" data-act="help" aria-label="Help">?</button>
      </div>
      <div class="t-rotate">Turn your phone sideways for the best view</div>`;
    document.body.appendChild(root);
    this.base = root.querySelector('.t-base');
    this.knob = root.querySelector('.t-knob');

    // hold buttons
    root.querySelectorAll('[data-hold]').forEach((b) => {
      const key = b.dataset.hold;
      const on = (e) => { e.preventDefault(); this[key] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { /* ignore */ } };
      const off = (e) => { e.preventDefault(); this[key] = false; b.classList.remove('on'); };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
      b.addEventListener('lostpointercapture', off);
    });
    // tap buttons
    root.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.actions.add(b.dataset.act); b.classList.add('on'); });
      const off = () => b.classList.remove('on');
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
    });

    // steering stick: appears wherever the left thumb lands
    const steerZone = root.querySelector('.t-steer');
    steerZone.addEventListener('pointerdown', (e) => {
      if (this._stick) return;
      e.preventDefault();
      this._stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY };
      try { steerZone.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      const r = steerZone.getBoundingClientRect();
      this.base.style.left = `${e.clientX - r.left}px`;
      this.base.style.top = `${e.clientY - r.top}px`;
      steerZone.classList.add('active');
      this._moveStick(e);
    });
    steerZone.addEventListener('pointermove', (e) => { if (this._stick && e.pointerId === this._stick.id) this._moveStick(e); });
    const endStick = (e) => {
      if (!this._stick || e.pointerId !== this._stick.id) return;
      this._stick = null; this.steer = 0; this.steerHeld = false;
      this.knob.style.transform = 'translate(-50%, -50%)';
      steerZone.classList.remove('active');
    };
    steerZone.addEventListener('pointerup', endStick);
    steerZone.addEventListener('pointercancel', endStick);

    // aim / look-around pad
    const aimZone = root.querySelector('.t-aim');
    aimZone.addEventListener('pointerdown', (e) => {
      if (this._aim) return;
      e.preventDefault();
      this._aim = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { aimZone.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });
    aimZone.addEventListener('pointermove', (e) => {
      if (!this._aim || e.pointerId !== this._aim.id) return;
      this.aimDx += e.clientX - this._aim.x;
      this.aimDy += e.clientY - this._aim.y;
      this._aim.x = e.clientX; this._aim.y = e.clientY;
    });
    const endAim = (e) => { if (this._aim && e.pointerId === this._aim.id) this._aim = null; };
    aimZone.addEventListener('pointerup', endAim);
    aimZone.addEventListener('pointercancel', endAim);
  }

  _moveStick(e) {
    const R = 56;
    let dx = e.clientX - this._stick.x0, dy = e.clientY - this._stick.y0;
    const len = Math.hypot(dx, dy);
    if (len > R) { dx *= R / len; dy *= R / len; }
    this.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const s = dx / R;
    this.steer = Math.sign(s) * Math.min(1, Math.max(0, Math.abs(s) - 0.08) / 0.92);   // small deadzone
    this.steerHeld = Math.abs(this.steer) > 0.05;
  }
}
