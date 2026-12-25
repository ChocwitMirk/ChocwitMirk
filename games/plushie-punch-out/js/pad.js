'use strict';
/* Xbox controllers (and anything else the browser reports as a standard gamepad).
   In a fight the pad feeds the same buttons as the keyboard. On every other screen it moves the highlight, chooses and goes back. */
const Pad = {
  seats: [null, null], st: {}, edit: false, on: false, shown: '', toastT: 0, rumT: 0, wasMenu: true, guard: 0,
  names: { 1: 'X', 2: 'Y', 3: 'A', 4: 'B', S: 'RB', T: 'LB', X: 'LT', B: 'RT' },
  start() {
    const mk = (id, live) => { const e = document.createElement('div'); e.id = id; e.hidden = true; if (live) e.setAttribute('role', 'status'); document.body.append(e); return e; }; this.tip = mk('padtip'); this.toast = mk('padtoast', 1);
    for (const e of ['pointerdown', 'pointermove', 'keydown', 'touchstart']) addEventListener(e, q => { if (e === 'pointermove' && !q.movementX && !q.movementY) return; this.use(false); if (e === 'touchstart') document.body.classList.add('touch'); }, { passive: true });
    addEventListener('gamepadconnected', () => { if (this.seats.every(s => s === null)) this.say('Controller found. Press any button on it.'); });
    setInterval(() => this.tick(performance.now()), 8);
  },
  use(v) { if (this.on === v) return; this.on = v; document.body.classList.toggle('padon', v); if (v) document.body.classList.remove('touch'); else { this.edit = false; this.hint(''); } },
  say(t) { this.toast.textContent = t; this.toast.hidden = false; clearTimeout(this.toastT); this.toastT = setTimeout(() => this.toast.hidden = true, 3200); },
  hint(h) { if (h !== this.shown) { this.shown = h; this.tip.innerHTML = h; this.tip.hidden = !h; } },
  // what is held down right now, under the game's own names
  read(g) {
    const A = i => g.axes[i] || 0, b = i => { const q = g.buttons[i]; return !!q && (q.pressed || q.value > .3); }, x = A(0), y = A(1), o = { l: x < -.45, r: x > .45, u: y < -.6, d: y > .5 };
    if (g.mapping === 'standard' || g.axes.length < 8) { Object.assign(o, { 1: b(2), 2: b(3), 3: b(0), 4: b(1), T: b(4), S: b(5), X: b(6), B: b(7), view: b(8), menu: b(9), ry: A(3) }); o.l ||= b(14); o.r ||= b(15); o.u ||= b(12); o.d ||= b(13); }
    else { Object.assign(o, { 1: b(2), 2: b(3), 3: b(0), 4: b(1), T: b(4), S: b(5), X: A(2) > .3, B: A(5) > .3, view: b(6), menu: b(7), ry: A(4) }); o.l ||= A(6) < -.5; o.r ||= A(6) > .5; o.u ||= A(7) < -.5; o.d ||= A(7) > .5; } // Xbox pad in Firefox on Linux
    return o;
  },
  tick(t) {
    let list; try { list = navigator.getGamepads?.(); } catch (e) { return; } if (!list) return; const pads = [...list].filter(g => g && g.connected !== false && g.buttons.length > 5), inMenu = !ui.hidden;
    for (const p of [0, 1]) if (this.seats[p] !== null && !pads.some(g => g.index === this.seats[p])) { const s = this.st[this.seats[p]]; this.free(s); delete this.st[this.seats[p]]; this.seats[p] = null; this.say(`Controller ${p + 1} disconnected`); if (!inMenu && !Net.on && !G.paused && !$('#pause').hidden) ACT.paused(); }
    if (inMenu && !this.wasMenu) { this.guard = t + 450; for (const i in this.st) this.free(this.st[i]); } this.wasMenu = inMenu; // no accidental choice when a screen opens mid-mash
    for (const g of pads) {
      const n = this.read(g), s = this.st[g.index] ||= { was: {}, sent: {}, rep: 0 }, w = s.was, hit = k => n[k] && !w[k], any = Object.keys(n).some(k => k !== 'ry' && hit(k)); s.was = n;
      if (any) { let p = this.seats.indexOf(g.index); if (p < 0) { p = this.seats.indexOf(null); if (p < 0) continue; this.seats[p] = g.index; this.say(`Controller ${p + 1} ready`); } this.use(true); Snd.init(); if (Snd.ctx?.state === 'suspended' && !this.told && (Snd.sfx || Snd.mus)) { this.told = 1; setTimeout(() => { if (Snd.ctx.state === 'suspended') this.say('Click or tap the game once to turn the sound on'); }, 600); } }
      const p = this.seats.indexOf(g.index); if (p < 0) continue;
      if (inMenu) this.menu(t, n, s, hit); else this.fight(n, s, hit, p);
      if (!ui.hidden !== inMenu) break; // the screen changed under us: let every button be read afresh next time
    }
    if (this.on) this.hint(this.tips());
  },
  fight(n, s, hit, p) {
    if (hit('menu') && !$('#pause').hidden) { this.free(s); ACT.paused(); return; }
    for (const k of 'lrudB1234STX') { const v = 'lrudB'.includes(k) ? n[k] : n[k] && (hit(k) || !!s.sent[k]); if (v === !!s.sent[k]) continue; if (v) s.p = two() ? p : 0; feed(s.p, k, v); s.sent[k] = v; }
  },
  free(s) { for (const k in s.sent) if (s.sent[k]) { feed(s.p, k, false); s.sent[k] = false; } },
  // ---- screens ----
  live() { return [...ui.querySelectorAll('button:not(:disabled),#code')].filter(e => e.getClientRects().length); },
  menu(t, n, s, hit) {
    const e = document.activeElement, code = $('#code'), go = b => { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
    if (Math.abs(n.ry) > .25) this.scroll(n.ry * 9);
    const dir = ['u', 'd', 'l', 'r'].find(k => n[k]); let mv = null; if (!dir) s.dir = null; else if (dir !== s.dir) { s.dir = dir; s.rep = t + 380; mv = dir; } else if (t > s.rep) { s.rep = t + 110; mv = dir; }
    if (t < this.guard) return;
    if (this.edit && e !== code) this.edit = false;
    if (this.edit) { // spelling a game code: up and down turn the last letter
      const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ', v = code.value.toUpperCase().replace(/[^A-Z]/g, ''), put = q => { code.value = q; Snd.ui(); };
      if (mv === 'u' || mv === 'd') put(v ? v.slice(0, -1) + L[(L.indexOf(v[v.length - 1]) + (mv === 'u' ? 1 : -1) + 24) % 24] : 'A'); else if (hit('3') || mv === 'r') { if (v.length < 4) put(v + 'A'); else if (hit('3')) { this.edit = false; ACT.joinCode(); } } else if (hit('4') || mv === 'l') { if (v) put(v.slice(0, -1)); else this.edit = false; } else if (hit('menu')) { this.edit = false; ACT.joinCode(); } return;
    }
    const L = this.live(), cur = L.includes(e) ? e : null;
    if (mv) {
      if (!cur) { const b = ui.querySelector('[data-first]:not(:disabled)') || L[0]; if (b) go(b); return; }
      const to = this.near(cur, L, mv); if (!to) { if (mv === 'u' || mv === 'd') this.scroll(mv === 'u' ? -130 : 130); return; }
      go(to); Snd.ui(); const h = to.dataset.do; if (h?.startsWith('hero:')) { ACT.hero(h.slice(5)); } return; // the highlighted fighter steps on stage
    }
    if (hit('3')) { if (cur === code) { this.edit = true; if (!code.value) code.value = 'A'; return; } if (!cur) { const b = ui.querySelector('[data-first]:not(:disabled)') || L[0]; if (b) go(b); return; } const lock = ui.querySelector('[data-do=lock]'); if (lock && /^(hero|vari|fit):/.test(cur.dataset.do) && cur.getAttribute('aria-pressed') === 'true') { lock.click(); return; } cur.click(); return; }
    if (hit('4')) { if (back) { Snd.ui(); back(); } return; }
    if (hit('menu')) { if (ui.className === 'paused') { Snd.ui(1); ACT.resume(); } else ui.querySelector('.go:not(:disabled)')?.click(); return; }
    if (hit('2')) ui.querySelector('[data-do^=moves]')?.click();
  },
  near(a, L, d) {
    const A = a.getBoundingClientRect(), v = d === 'u' || d === 'd', q = d === 'u' || d === 'l' ? -1 : 1; let best = null, bs = 1e9;
    for (const b of L) { if (b === a) continue; const B = b.getBoundingClientRect(), far = v ? (q > 0 ? B.top - A.bottom : A.top - B.bottom) : (q > 0 ? B.left - A.right : A.left - B.right); if (far < -8) continue; const lo = v ? Math.max(A.left, B.left) - Math.min(A.right, B.right) : Math.max(A.top, B.top) - Math.min(A.bottom, B.bottom), mid = v ? Math.abs(A.left + A.right - B.left - B.right) : Math.abs(A.top + A.bottom - B.top - B.bottom); if (!v && lo > 0) continue; const k = far + Math.max(0, lo) * 2 + mid * .08; if (k < bs) { bs = k; best = b; } } return best;
  },
  scroll(y) { const e = [ui.querySelector('.panel'), ui.querySelector('ol'), ui].find(q => q && q.scrollHeight > q.clientHeight + 4); if (e) e.scrollTop += y; },
  tips() {
    if (ui.hidden) return ''; const g = (k, t) => `<span><kbd class="x${k}">${k}</kbd>${t}</span>`, c = ui.className; if (this.edit) return g('↑↓', 'Letter') + g('A', $('#code').value.length < 4 ? 'Next' : 'Join') + g('B', 'Delete');
    return g('A', 'Choose') + (back && c !== 'lobby' ? g('B', c === 'paused' ? 'Resume' : 'Back') : '') + (ui.querySelector('[data-do^=moves]') ? g('Y', 'Move list') : '') + (c === 'select' ? g('Menu', 'Ready') : '');
  },
  // ---- rumble ----
  rumble(v) {
    if (!this.on || !Save.rum || G.mode === 'demo' || !ui.hidden || v < .04) return; const t = performance.now(); if (t < this.rumT) return; this.rumT = t + 60; const m = Math.min(1, v * 5);
    try { for (const g of navigator.getGamepads()) if (g && this.seats.includes(g.index)) g.vibrationActuator?.playEffect?.('dual-rumble', { duration: 70 + m * 190, strongMagnitude: m, weakMagnitude: m * .6 })?.catch?.(() => { }); } catch (e) { }
  }
};
