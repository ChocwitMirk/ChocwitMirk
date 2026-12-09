// Unified input: keyboard + mouse, Xbox controller (Gamepad API), touch. Produces one "intent" per frame.
G.Input = (function () {
  const keys = new Set(), edge = new Set();
  let mdx = 0, mdy = 0, lmb = false, rmb = false, locked = false, canvas = null;
  let drag = null; // fallback drag-look when pointer lock is refused
  const padPrev = [];
  let device = 'kbm', walkToggle = false;
  const touch = { mx: 0, my: 0, lx: 0, ly: 0, held: {}, edge: {} };

  // Action → keyboard codes
  const KB = {
    jump: ['Space'], descend: ['KeyC'], boost: ['ShiftLeft', 'ShiftRight'], fly: ['KeyF'],
    dodge: ['KeyQ'], stun: ['KeyE'], launch: ['KeyR'], slam: ['KeyX'], special: ['KeyT'], shock: ['KeyG'], laser: ['KeyL'],
    counter: ['KeyV'], debug: ['Tab', 'Backquote'], menu: ['KeyP', 'Escape'], help: ['KeyH'], spawn: ['KeyK'],
    walk: ['KeyZ'], elemNext: ['Digit2'], elemPrev: ['Digit1'], mute: ['KeyM'], snowball: ['KeyB'],
  };
  // Action → standard-mapping gamepad button index
  const PAD = { jump: 0, dodge: 1, attack: 2, counter: 3, stun: 4, launch: 5, descend: 6, boost: 7,
    debug: 8, menu: 9, sprint: 10, slam: 11, special: 12, shock: 13, snowball: 14, elemNext: 15 };

  function init(cv) {
    canvas = cv;
    addEventListener('keydown', (e) => {
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!keys.has(e.code)) edge.add(e.code);
      keys.add(e.code); device = 'kbm';
    });
    addEventListener('keyup', (e) => keys.delete(e.code));
    addEventListener('blur', () => { keys.clear(); lmb = rmb = false; });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('mousedown', (e) => {
      device = 'kbm';
      if (!locked) {
        try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) {}
        drag = { x: e.clientX, y: e.clientY, moved: 0, button: e.button };
        if (e.button === 2) { rmb = true; edge.add('Mouse2'); }
        return;
      }
      if (e.button === 0) { lmb = true; edge.add('Mouse0'); }
      if (e.button === 2) { rmb = true; edge.add('Mouse2'); }
    });
    addEventListener('mouseup', (e) => {
      if (drag && !locked && e.button === 0 && drag.moved < 6) edge.add('Mouse0'); // click without drag = attack
      drag = null;
      if (e.button === 0) lmb = false;
      if (e.button === 2) rmb = false;
    });
    addEventListener('mousemove', (e) => {
      if (locked) { mdx += e.movementX; mdy += e.movementY; }
      else if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); mdx += dx; mdy += dy; }
    });
    document.addEventListener('pointerlockchange', () => {
      const was = locked; locked = document.pointerLockElement === cv;
      if (was && !locked && G.UI) G.UI.onLockLost();
    });
    initTouch();
  }

  function initTouch() {
    const stick = document.getElementById('stick'), knob = document.getElementById('knob'), look = document.getElementById('lookzone'), zone = document.getElementById('movezone');
    if (!stick || !zone) return;
    let sid = null, sx = 0, sy = 0, lid = null, lx = 0, ly = 0, R = 55;
    const place = (x, y) => { stick.style.left = x + 'px'; stick.style.top = y + 'px'; };
    const home = () => { const u = stick.offsetWidth / 2.3 || 54; place(u * 1.55 + 14 + (window.safeL || 0), innerHeight - u * 1.65 - 14); };
    G.Input.stickHome = home; home(); addEventListener('resize', () => { if (sid == null) home(); });
    // floating stick: it appears wherever your left thumb lands
    zone.addEventListener('pointerdown', (e) => {
      if (sid != null) return; sid = e.pointerId; try { zone.setPointerCapture(sid); } catch (_) {} device = 'touch';
      const u = stick.offsetWidth / 2.3 || 54; R = u * 0.85;
      sx = G.clamp(e.clientX, u * 1.2, innerWidth * 0.42 - u * 0.4); sy = G.clamp(e.clientY, u * 1.2, innerHeight - u * 1.2);
      place(sx, sy); stick.classList.add('act'); mv(e);
    });
    const mv = (e) => {
      if (e.pointerId !== sid) return;
      let dx = (e.clientX - sx) / R, dy = (e.clientY - sy) / R; const l = Math.hypot(dx, dy);
      if (l > 1) { // drag past the rim and the stick follows your thumb
        if (l > 1.6) { sx += (dx / l) * (l - 1.6) * R; sy += (dy / l) * (l - 1.6) * R; place(sx, sy); }
        dx /= l; dy /= l;
      }
      const dz = Math.hypot(dx, dy) < 0.12 ? 0 : 1; touch.mx = dx * dz; touch.my = -dy * dz;
      knob.style.transform = `translate(${dx * R}px,${dy * R}px)`;
    };
    zone.addEventListener('pointermove', mv);
    const up = (e) => { if (e.pointerId !== sid) return; sid = null; touch.mx = touch.my = 0; knob.style.transform = ''; stick.classList.remove('act'); home(); };
    zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
    let sx0 = 0, sy0 = 0, st0 = 0; const grabbing = () => { const a = G.player && G.player.combat.action; return a && a.kind === 'grab' && !a.move; };
    look.addEventListener('pointerdown', (e) => { if (lid != null) return; lid = e.pointerId; lx = e.clientX; ly = e.clientY; sx0 = lx; sy0 = ly; st0 = performance.now(); try { look.setPointerCapture(lid); } catch (_) {} device = 'touch'; });
    look.addEventListener('pointermove', (e) => { if (e.pointerId !== lid) return; if (!grabbing()) { touch.lx += (e.clientX - lx) * 1.6; touch.ly += (e.clientY - ly) * 1.6; } lx = e.clientX; ly = e.clientY; });
    const lup = (e) => { // a quick flick counts as a swipe (used to throw a grabbed elf that way)
      if (e.pointerId !== lid) return; lid = null;
      const dx = e.clientX - sx0, dy = e.clientY - sy0, l = Math.hypot(dx, dy);
      if (l > 45 && performance.now() - st0 < 450) touch.swipe = { x: dx / l, y: dy / l };
    };
    look.addEventListener('pointerup', lup); look.addEventListener('pointercancel', lup);
    document.querySelectorAll('[data-btn]').forEach((b) => {
      const a = b.dataset.btn;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (_) {} touch.held[a] = true; touch.edge[a] = true; device = 'touch'; b.classList.add('on'); if (navigator.vibrate && G.SET.haptics !== false) navigator.vibrate(8); });
      const off = () => { touch.held[a] = false; b.classList.remove('on'); };
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  const kHeld = (a) => (KB[a] || []).some((c) => keys.has(c));
  const kEdge = (a) => (KB[a] || []).some((c) => edge.has(c));

  function sample() {
    const I = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, held: {}, pressed: {}, device, walk: false, analog: false };
    // keyboard
    I.move.x = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    I.move.y = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
    const l = Math.hypot(I.move.x, I.move.y); if (l > 1) { I.move.x /= l; I.move.y /= l; }
    const sens = 0.0024 * G.SET.sens;
    I.look.x = mdx * sens + ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * 0.035;
    I.look.y = mdy * sens + ((keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)) * 0.03;
    mdx = mdy = 0;
    for (const a in KB) { I.held[a] = kHeld(a); I.pressed[a] = kEdge(a); }
    I.held.attack = lmb; I.pressed.attack = edge.has('Mouse0');
    I.held.counter = I.held.counter || rmb; I.pressed.counter = I.pressed.counter || edge.has('Mouse2');
    if (I.pressed.walk) walkToggle = !walkToggle;
    edge.clear();

    // gamepad
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      const dz = (x, y, d) => { const m = Math.hypot(x, y); if (m < d) return [0, 0]; const s = (m - d) / (1 - d) / m; return [x * s, y * s]; };
      const [lx, ly] = dz(gp.axes[0] || 0, gp.axes[1] || 0, 0.16);
      const [rx, ry] = dz(gp.axes[2] || 0, gp.axes[3] || 0, 0.12);
      const prev = padPrev[gp.index] || [];
      const bv = (i) => (gp.buttons[i] ? gp.buttons[i].value > 0.4 || gp.buttons[i].pressed : false);
      let any = Math.hypot(lx, ly) > 0 || Math.hypot(rx, ry) > 0;
      if (Math.hypot(lx, ly) > 0) { I.move.x = lx; I.move.y = -ly; I.analog = true; }
      if (Math.hypot(rx, ry) > 0) { I.look.x += rx * Math.abs(rx) * 0.075 * G.SET.sens; I.look.y += ry * Math.abs(ry) * 0.055 * G.SET.sens; }
      for (const a in PAD) {
        const i = PAD[a], v = bv(i);
        if (v) { I.held[a] = true; any = true; }
        if (v && !prev[i]) I.pressed[a] = true;
      }
      I.descendAxis = gp.buttons[6] ? gp.buttons[6].value : 0;
      I.boostAxis = gp.buttons[7] ? gp.buttons[7].value : 0;
      padPrev[gp.index] = gp.buttons.map((b) => b.value > 0.4 || b.pressed);
      if (any) device = 'pad';
    }
    // touch
    if (Math.hypot(touch.mx, touch.my) > 0.05) { I.move.x = touch.mx; I.move.y = touch.my; I.analog = true; }
    I.look.x += touch.lx * 0.004 * G.SET.sens; I.look.y += touch.ly * 0.004 * G.SET.sens; touch.lx = touch.ly = 0;
    for (const a in touch.held) if (touch.held[a]) I.held[a] = true;
    if (touch.swipe) { I.swipe = touch.swipe; touch.swipe = null; }
    for (const a in touch.edge) if (touch.edge[a]) I.pressed[a] = true;
    touch.edge = {};

    if (G.SET.invertY) I.look.y = -I.look.y;
    I.walk = walkToggle;
    I.device = device;
    return I;
  }
  return { init, sample, get locked() { return locked; }, get device() { return device; } };
})();
