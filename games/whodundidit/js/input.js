// Keyboard, mouse, touch and controller in one place. The game reads `move`, and receives
// named actions: interact, notebook, evidence, tricks, accuse, photo, camera, menu, back.
export class Input {
  constructor(canvas, { action, look, zoom, menuOpen }) {
    this.keys = new Set(); this.stick = { x: 0, z: 0 }; this.pad = { x: 0, z: 0, run: false }; this.act = action; this.menuOpen = menuOpen; this.look = look; this.zoom = zoom; this.held = {}; this.device = matchMedia('(pointer:coarse)').matches ? 'touch' : 'keyboard';
    const map = { e: 'interact', n: 'notebook', i: 'evidence', t: 'tricks', g: 'accuse', p: 'photo', c: 'camera', h: 'menu' };
    addEventListener('keydown', e => {
      if (e.key === 'Escape') { this.act('back'); return; }
      if (menuOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase(); this.device = 'keyboard';
      if (map[k] || /^(arrow|[wasdqr+=-]$|shift| )/.test(k)) e.preventDefault();
      this.keys.add(k); if (e.repeat) return;
      if (map[k]) this.act(map[k]); if (k === '+' || k === '=') zoom(-0.18); if (k === '-') zoom(0.18);
    });
    addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.reset());
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY * 0.0011); }, { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    this.touch(canvas);
  }
  // Left side of the screen: a stick appears under the thumb. Right side: drag to turn, pinch to zoom.
  touch(canvas) {
    const base = document.querySelector('#stick'), knob = base.firstElementChild, drags = new Map(); let stickId = null, sx = 0, sy = 0, pinch = 0;
    const end = e => { if (e.pointerId === stickId) { stickId = null; this.stick = { x: 0, z: 0 }; knob.style.transform = ''; base.classList.remove('on'); base.style.left = base.style.top = ''; } drags.delete(e.pointerId); pinch = 0; };
    this.endTouch = () => { if (stickId !== null) end({ pointerId: stickId }); drags.clear(); };
    canvas.addEventListener('pointerdown', e => {
      try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      if (e.pointerType !== 'mouse') this.device = 'touch';
      if (e.pointerType !== 'mouse' && stickId === null && e.clientX < innerWidth * 0.5 && e.clientY > innerHeight * 0.35) { stickId = e.pointerId; sx = Math.max(62, e.clientX); sy = Math.min(innerHeight - 62, e.clientY); base.style.left = sx - 56 + 'px'; base.style.top = sy - 56 + 'px'; base.classList.add('on'); } else drags.set(e.pointerId, [e.clientX, e.clientY]);
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerId === stickId) { const dx = e.clientX - sx, dy = e.clientY - sy, d = Math.hypot(dx, dy), m = Math.min(1, d / 48), k = d > 7 ? m / d : 0; this.stick = { x: dx * k, z: dy * k }; knob.style.transform = `translate(${dx * k * 40}px,${dy * k * 40}px)`; return; }
      const p = drags.get(e.pointerId); if (!p) return;
      if (drags.size === 2) { p[0] = e.clientX; p[1] = e.clientY; const [a, b] = [...drags.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoom((pinch - d) * 0.005); pinch = d; return; }
      this.look((e.clientX - p[0]) * -0.006, (e.clientY - p[1]) * 0.004); p[0] = e.clientX; p[1] = e.clientY;
    });
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  }
  reset() { this.keys.clear(); this.endTouch(); this.pad = { x: 0, z: 0, run: false }; }
  pollPad(dt) {
    let g; try { g = [...(navigator.getGamepads?.() || [])].find(p => p?.connected); } catch { g = null; /* blocked inside some embedded pages */ } if (!g) { this.pad = { x: 0, z: 0, run: false }; return; }
    const ax = i => { const v = g.axes[i] || 0; return Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82; }, down = i => !!g.buttons[i]?.pressed;
    const hit = i => { const was = this.held[i]; this.held[i] = down(i); return down(i) && !was; };
    const rep = (key, on) => { const s = this.held[key] ??= { t: 0 }; if (!on) { s.t = 0; return false; } const first = s.t === 0; s.t += dt; if (first) return true; if (s.t > 0.4) { s.t = 0.28; return true; } return false; };
    if (g.buttons.some(b => b.pressed) || g.axes.some(a => Math.abs(a) > 0.4)) this.device = 'pad';
    const open = this.menuOpen(), h = {}; for (let i = 0; i < 16; i++) h[i] = hit(i);
    if (open) {
      this.pad = { x: 0, z: 0, run: false }; const y = ax(1), x = ax(0);
      if (h[1] || h[9]) this.act('back'); else if (h[0]) this.act('press');
      if (rep('u', down(12) || y < -0.6)) this.act('up'); if (rep('d', down(13) || y > 0.6)) this.act('down');
      if (rep('l', down(14) || x < -0.6)) this.act('left'); if (rep('r', down(15) || x > 0.6)) this.act('right');
      if (ax(3)) this.act('scroll', ax(3) * dt * 700); if (h[4]) this.act('prevTab'); if (h[5]) this.act('nextTab'); return;
    }
    this.pad = { x: ax(0), z: ax(1), run: down(7) || down(10) };
    if (ax(2) || ax(3)) this.look(ax(2) * -dt * 2.2, ax(3) * dt * 1.2);
    if (down(4)) this.zoom(dt * 0.9); if (down(5)) this.zoom(-dt * 0.9);
    for (const [i, a] of [[0, 'interact'], [2, 'notebook'], [3, 'evidence'], [1, 'tricks'], [8, 'accuse'], [9, 'menu'], [6, 'photo'], [11, 'camera']]) if (h[i]) { this.act(a); break; }
  }
  // Returns the wanted direction on screen (length 0..1) and whether to run.
  read() {
    const k = this.keys, on = (...a) => a.some(v => k.has(v));
    let x = (on('d', 'arrowright') ? 1 : 0) - (on('a', 'arrowleft') ? 1 : 0), z = (on('s', 'arrowdown') ? 1 : 0) - (on('w', 'arrowup') ? 1 : 0), run = k.has('shift') || this.pad.run;
    const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
    if (!l) { const s = Math.hypot(this.stick.x, this.stick.z) ? this.stick : this.pad; x = s.x; z = s.z; if (s === this.stick && Math.hypot(x, z) > 0.96) run = true; }
    const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; }
    return { x, z, run, turn: (on('q') ? 1 : 0) - (on('r') ? 1 : 0) };
  }
}
