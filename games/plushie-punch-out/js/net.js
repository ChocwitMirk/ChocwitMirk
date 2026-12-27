'use strict';
/* Online play. Everyone who has the page open can join a named room by typing its code.
   The player who made the game (the host) runs the fight; the others send their buttons
   and draw what the host sends back about 30 times a second: poses, objects and effects.
   Everything received is treated as untrusted: numbers are clamped, text is stripped.   */
const Net = (() => {
  // ---- compact numbers: two printable characters hold 0 to 8280 ----
  const AB = (() => { let s = ''; for (let i = 35; i < 127; i++) if (i !== 92) s += String.fromCharCode(i); return s; })(), N = AB.length, IX = {}; [...AB].forEach((c, i) => IX[c] = i); const MX = N * N - 1;
  class Out { constructor() { this.s = ''; } c(n) { this.s += AB[clamp(n | 0, 0, N - 1)]; } q(v, lo, hi) { const k = Math.round(clamp(((Number.isFinite(v) ? v : 0) - lo) / (hi - lo), 0, 1) * MX); this.s += AB[k / N | 0] + AB[k % N]; } }
  class In { constructor(s) { this.s = String(s); this.i = 0; } c() { return IX[this.s[this.i++]] || 0; } q(lo, hi) { const a = this.c(), b = this.c(); return lo + (a * N + b) / MX * (hi - lo); } get end() { return this.i >= this.s.length; } }
  const STATES = ['idle', 'walk', 'crouch', 'block', 'dash', 'prejump', 'air', 'atk', 'hit', 'bstun', 'frozen', 'juggle', 'down', 'get', 'spec', 'held', 'caught', 'cine', 'dizzy', 'out'], PHASES = ['ready', 'fight', 'ko', 'finish', 'cine', 'done'], PARTS = ['', 'foreL', 'foreR', 'shinL', 'shinR'];
  const KINDS = ['carrot', 'egg', 'honey', 'laser', 'goo', 'ice', 'star', 'bubble', 'bell', 'peanut', 'button', 'needle', 'crack', 'icicle', 'splash', 'meteor', 'saucer', 'ufo', 'fire', 'yarnball', 'yarn', 'puddle', 'feather', 'block', 'ball', 'soap', 'crate', 'cake', 'spool', 'bigegg', 'fin', 'milk', 'calf', 'mallet', 'redmallet', 'stink', 'leak', 'shell', 'slime', 'banana', 'peel', 'web', 'webtrap', 'tophat', 'cymbal', 'cocoon', 'goose', ...Object.keys(PROPS2)], LIMBS = ['armL', 'armR', 'legL', 'legR', 'head'];
  const FLAT = ['y', 'free', 'sa', 'sb', 'sl', 'sr', 'sq'].map(k => PK[k][0]), LO = [], HI = []; for (let i = 0; i < PN; i++) { LO[i] = FLAT.includes(i) ? -4 : -420; HI[i] = -LO[i]; }
  // Fighter numbers that are blended between two snapshots: [range, read, write].
  const NUM = [[-30, 30, f => f.off.x, (f, v) => { f.off.x = f.x = v; }], [-12, 48, f => f.off.y, (f, v) => { f.off.y = v; f.y = v - f.base; }], [-6, 6, f => f.off.z || 0, (f, v) => { f.off.z = v; }], [-1500, 1500, f => f.off.spin, (f, v) => { f.off.spin = v; }], [0, 2, f => f.off.scale, (f, v) => { f.off.scale = v; }], [0, 4, f => f.off.sx ? f.off.sx[0] : 1, (f, v) => { f.sx3[0] = v; }], [0, 4, f => f.off.sx ? f.off.sx[1] : 1, (f, v) => { f.sx3[1] = v; }], [0, 4, f => f.off.sx ? f.off.sx[2] : 1, (f, v) => { f.sx3[2] = v; }], [.4, 1.6, f => f.off.squash, (f, v) => { f.off.squash = v; }], [0, 1, f => f.off.guard || 0, (f, v) => { f.off.guard = v; }], [0, 1, f => f.M.U.uIce.value, (f, v) => { f.M.U.uIce.value = v; }], [0, 1, f => f.M.U.uBurn.value, (f, v) => { f.M.U.uBurn.value = v; }], [-1, 5, f => Math.min(5, f.M.U.uCut.value), (f, v) => { f.M.U.uCut.value = v > 4.9 ? 99 : v; }], [0, 100, f => f.hp, (f, v) => { f.hp = v; }], [0, 3, f => f.meter, (f, v) => { f.meter = v > 2.996 ? 3 : v; }], [0, 999, f => f.pct || 0, (f, v) => { f.pct = v; }], [-1500, 1500, f => f.off.tl || 0, (f, v) => { f.off.tl = v; }], [-1500, 1500, f => f.off.tr || 0, (f, v) => { f.off.tr = v; }]];
  NUM.push([0, 3, f => f.streak || 0, (f, v) => { f.streak = v > 2.9 ? 3 : Math.floor(v); }]); // combos in a row, for the Rip arm button
  const TR = { k: 0, x: .6, y: 1, w: 0, b: 0 }, trunk = (n, lo, hi) => [lo, hi, f => (f.trunk || TR)[n], (f, v) => { (f.trunk ||= { ...TR })[n] = v; }];
  NUM.push(trunk('k', 0, 1), trunk('x', -2, 9), trunk('y', -3, 9), trunk('w', -1, 1), trunk('b', -1, 1));
  const NET = {
    room: null, ready: false, on: false, host: false, remote: false, code: '', R: null, me: '', go: null, buf: [], play: 0, seq: 0, ev: [], frame: 0, inp: {}, log: [], held: {}, lob: { mode: 'mk', map: 0, fill: 1, p: [] }, un: [],
    async init() { try { this.room = await window.claude?.use?.('room') || null; } catch (e) { this.room = null; } this.ready = true; if (ui.className === 'online') ACT.online(); },
    // ---- joining and leaving ----
    async open(code, host) {
      this.leave(); const R = await this.room.join('pp-' + code.toLowerCase()); this.R = R; this.code = code.toUpperCase(); this.on = true; this.host = host; this.gone = 0; this.lob = { mode: 'mk', map: 0, fill: 1, p: [] }; this.go = null; this.hostPeer = null; this.lastGo = 0; this.inp = {}; this.log = []; this.inN = 0; this.held = {}; this.end = null;
      this.un = [R.onPeers(c => this.peers(c), () => this.lost('The connection to the game was lost.')), R.onConnection(v => { this.link = v; })]; this.put(host ? { v: 1, h: 1, f: [Sel.a.i, Sel.a.v], lob: this.lob } : { v: 1, f: [Sel.a.i, Sel.a.v], j: Date.now() });
      if (!host) { for (let i = 0; i < 50 && this.R === R && !this.hostPeer; i++) await new Promise(r => setTimeout(r, 120)); if (this.R === R && !this.hostPeer) { this.leave(); throw Error('none'); } }
    },
    put(p) { this.R?.presence(p).catch(() => { }); },
    leave() { const R = this.R; this.un.forEach(u => u()); this.un = []; this.R = null; this.on = this.host = this.remote = this.live = false; this.go = null; this.buf = []; this.hostPeer = null; if (R) R.leave().catch(() => { }); hud.sub(); },
    lost(t) { if (!this.on) return; this.leave(); G.mode = ''; G.seq = null; G.cine = null; ACT.online(t); },
    peers({ peers }) {
      if (!this.R) return; const me = peers.find(p => p.sameTab); if (me) this.me = me.peer; this.all = peers.filter(p => p.kind !== 'agent' && p.presence?.v === 1);
      if (this.host) {
        const ids = this.all.map(p => p.peer), old = this.lob.p.join(); let L = this.lob.p.filter(q => ids.includes(q)); if (this.me && !L.includes(this.me)) L.unshift(this.me); for (const p of [...this.all].sort((a, b) => (+a.presence.j || 0) - (+b.presence.j || 0))) if (!L.includes(p.peer) && L.length < 4) L.push(p.peer); this.lob.p = L; if (L.join() !== old) this.put({ lob: { ...this.lob } });
        if (this.live) for (const p of this.all) if (p.peer !== this.me) this.take(p); if (ui.className === 'lobby') this.refresh();
      } else {
        const h = this.all.find(p => p.presence.h === 1 && (!this.hostPeer || p.peer === this.hostPeer)); if (!h) { if (this.hostPeer && !this.gone) this.gone = Date.now(); return; } this.gone = 0; this.hostPeer = h.peer; const q = h.presence, l = q.lob || {}; this.lob = { mode: ['mk', 'ffa', 'team'].includes(l.mode) ? l.mode : 'mk', map: clamp(l.map | 0, 0, ARENAS.length - 1), fill: l.fill ? 1 : 0, p: (Array.isArray(l.p) ? l.p : []).slice(0, 4).map(String) };
        if (q.go && q.go.id !== this.lastGo) { this.lastGo = q.go.id; this.begin(q.go); } if (!q.go && this.go) { this.go = null; this.live = this.remote = false; ACT.lobby(); }
        if (q.end && this.remote && q.end.id === this.go?.id && this.end !== q.end.id) { this.end = q.end.id; const t = clean(q.end.t); setTimeout(() => { if (this.remote) this.result(t); }, 700); }
        if (q.s && this.remote && q.s.g === this.go.id) this.recv(q.s); if (ui.className === 'lobby') this.refresh();
      }
    },
    refresh() { clearTimeout(this.rt); this.rt = setTimeout(() => { if (ui.className === 'lobby') { const k = JSON.stringify([this.lob, this.all?.map(p => [p.peer, p.presence.f])]); if (k !== this.key0) { this.key0 = k; keepScroll(() => ACT.lobby()); } } }, 60); },
    // ---- starting a match: the same recipe is built on every screen ----
    start() {
      const L = this.lob, seat = q => { const p = this.all.find(z => z.peer === q); return hero(p?.presence.f); }, list = L.p.slice(0, L.mode === 'mk' ? 2 : 4).map(q => [...seat(q), q]), used = list.map(q => q[0]); if (L.mode !== 'mk' && (L.fill || L.mode === 'team')) while (list.length < 4) { let i; i = crowd(...used); used.push(i); list.push([i, rnd(3) | 0, anyFit(i), '']); } if (list.length < 2) return;
      const go = { id: Date.now() % 1e9 | 0, m: L.mode, a: L.map, l: list }; this.ev = []; this.seq = 0; this.frame = 0; this.end = null; this.inp = {}; this.put({ go, end: null, s: null }); this.begin(go);
    },
    begin(go) {
      const l = (Array.isArray(go.l) ? go.l : []).slice(0, 4).map(q => { const [i, v, c] = hero(q); return { i, v, c, p: String(q[3] || '') }; }), mk = go.m === 'mk', a = ARENAS[go.a | 0] && !ARENAS[go.a | 0].brawl === mk ? go.a | 0 : mk ? 0 : 6, me = l.findIndex(q => q.p === this.me); this.go = { id: go.id, l }; if (l.length < 2 || me < 0) { this.live = this.remote = false; if (!this.host) ACT.lobby(); return; }
      this.remote = !this.host; this.live = true; this.end = null; this.buf = []; this.play = 0; this.got = 0; this.lastT = Date.now(); this.look = {}; let c = 0, n = 0; if (mk) begin({ a: l[0], b: l[1], arena: a, mode: 'online', ai: [0, 0], lv: 2, me });
      else begin({ mode: 'brawl', arena: a, teams: go.m === 'team' ? 1 : 0, stocks: 3, lv: 2, me, list: l.map((q, i) => ({ i: q.i, v: q.v, c: q.c, team: i % 2, ai: !q.p, tag: i === me ? 'You' : q.p ? 'P' + (i + 1) : 'CPU ' + ++c })) });
      if (this.remote) { G.seq = G.cine = null; G.brains = []; for (const q of G.items) q.m.removeFromParent(); G.items = []; hud.cineOn(false); hud.sub(); G.phase = 'ready'; G.freecam = false; for (const f of G.f) { f.sx3 = [1, 1, 1]; f.cine = false; f.tint = 0xffe0b0; } }
    },
    // ---- buttons ----
    key(k, on) {
      if (!this.live) return; if (this.host) { const f = G.f[G.me]; if (on) G.skip = true; if (!f || G.brains[G.me]) return; if ('lrudB'.includes(k)) f.inp.set(k, on); else if (on) f.inp.press(k); return; }
      const h = 'lrudB'.includes(k); if (h) { if (!!this.held[k] === !!on) return; this.held[k] = !!on; } else if (!on) return; this.log.push(h ? (on ? k : k === 'B' ? 'b' : k.toUpperCase()) : k); if (this.log.length > 12) this.log.shift(); this.inN++; this.send();
    },
    send() { this.put({ in: [this.go.id, this.inN, 'lrudB'.split('').map(k => this.held[k] ? 1 : 0).join(''), this.log.join('')] }); },
    release() { if (this.live && !this.host) for (const k of 'lrudB') if (this.held[k]) this.key(k, false); },
    take(p) { // the host applies what another player pressed
      const q = p.presence.in, i = this.go.l.findIndex(z => z.p === p.peer), f = G.f[i]; if (!Array.isArray(q) || q[0] !== this.go.id || !f || G.brains[i]) return; const n = q[1] | 0, was = this.inp[p.peer] || 0; if (n <= was) return; this.inp[p.peer] = n; const log = String(q[3]).slice(0, 12); for (const c of log.slice(-Math.min(n - was, 12))) { G.skip = true; if ('lrudB'.includes(c)) f.inp.set(c, true); else if (c === 'b') f.inp.set('B', false); else if ('LRUD'.includes(c)) f.inp.set(c.toLowerCase(), false); else if ('1234STX'.includes(c)) f.inp.press(c); }
      const h = String(q[2]); 'lrudB'.split('').forEach((k, j) => { if (f.inp[k] !== (h[j] === '1')) f.inp.set(k, h[j] === '1'); });
    },
    // ---- host: describe this moment ----
    tick() {
      if (!this.live || !this.host || !this.R) return; this.frame++; if (this.frame % 60 === 0) this.go.l.forEach((q, i) => { if (!q.p || q.p === this.me) return; const here = this.all.some(z => z.peer === q.p), b = G.brains[i]; q.miss = here ? 0 : (q.miss || 0) + 1; if (q.miss === 3 && !b) { G.f[i].inp.clear(); G.brains[i] = G.brawl ? new BrawlBrain(G.f[i], 1) : new Brain(G.f[i], 1); hud.note(G.me, 'Player ' + (i + 1) + ' left, computer in'); } if (here && b) { G.brains[i] = null; G.f[i].inp.clear(); } });
      if (this.frame % 2) return; const o = new Out(), W = this.frame / 2 % WOUNDS | 0;
      for (const f of G.f) {
        for (const [lo, hi, g] of NUM) o.q(g(f), lo, hi); o.q(f.base || 0, -60, 20); for (let i = 0; i < PN; i++) o.q(f.cur[i], LO[i], HI[i]); const U = f.M.U, w = U.uWounds.value[W], sw = f.mv && f.mv.s && f.t > f.mv.s - 5 && f.t < f.mv.s + f.mv.a + 1 ? f.mv.part : f.swing && f.swing.n > 0 ? f.swing.part : '';
        o.c((f.face > 0 ? 1 : 0) + (f.M.group.visible ? 2 : 0) + (f.xr ? 4 : 0) + (f.armor > 0 && f.buffT > 0 ? 8 : 0) + (f.parry > 0 ? 16 : 0) + (f.swing ? 32 : 0)); o.c(STATES.indexOf(f.state)); o.c(Math.max(0, f.stocks || 0)); o.c(f.wins); o.c(Math.max(0, PARTS.indexOf(sw))); o.c(f.flash); o.c(W); o.q(w.x, -3, 3); o.q(w.y, -3, 3); o.q(w.z, -3, 3); o.q(w.w, 0, 1);
        const B = LIMBS.map((n, i) => [i, f.M.bones[n]]).filter(q => q[1].loose); o.c(B.length); for (const [i, b] of B) { o.c(i); o.q(b.position.x, -30, 30); o.q(b.position.y, -12, 48); o.q(b.position.z, -6, 6); for (const k of ['x', 'y', 'z', 'w']) o.q(b.quaternion[k], -1, 1); o.q(b.visible ? b.scale.y : 0, 0, 4); }
      }
      const H = G.hz.net || []; for (const m of H) three(o, m, true); o.c(0); const P = G.scene.children.filter(m => m.visible && m.userData.k && KINDS.includes(m.userData.k)).slice(-26); o.c(P.length); for (const m of P) { o.c(KINDS.indexOf(m.userData.k)); o.q(m.userData.id, 0, MX); three(o, m); }
      const s = { g: this.go.id, n: this.frame, t: Math.round(G.time * 100) / 100, p: PHASES.indexOf(G.phase), k: G.clock === Infinity ? -1 : Math.max(0, G.clock), r: G.round, d: [r2(G.darkness), G.dark > 0 ? 1 : 0, G.zoom > 0 ? 1 : 0, G.hz.go ? 1 : 0, G.hz.cool > 0 ? 1 : 0, G.hz.go && G.hz.v ? G.hz.v.side : 0], b: o.s }; if (G.hz.sync) s.z = G.hz.sync(); if (G.freecam) s.c = [G.tp.x, G.tp.y, G.tp.z / G.near, G.tl.x, G.tl.y, G.ck].map(r2);
      const rp = G.ropes.filter(l => l.used > 0).map(l => l.v.map(r2)); if (rp.length) s.l = rp;
      // effects from the last few frames travel in several snapshots, so one lost message loses nothing
      this.ev = this.ev.filter(e => e.f > this.frame - 9); let room = 3300 - s.b.length, list = []; for (const lowp of [false, true]) for (let i = this.ev.length - 1; i >= 0; i--) { const e = this.ev[i]; if (e.low !== lowp || e.j.length + 1 > room) continue; room -= e.j.length + 1; list.push(e); } list.sort((a, b) => a.n - b.n); s.e = list.map(e => e.d); this.put({ s });
    },
    rec(k, args) { if (!this.live || !this.host || G.mode === 'demo') return; const d = [++this.seq, k, r2(FXB)]; for (const a of args) d.push(a && a.isColor ? a.getHex() : typeof a === 'number' ? (Number.isInteger(a) ? a : r2(a)) : typeof a === 'boolean' ? (a ? 1 : 0) : a === undefined ? null : a); this.ev.push({ n: this.seq, f: this.frame, d, j: JSON.stringify(d), low: LOW.has(k) }); },
    // ---- guest: rebuild it ----
    recv(s) {
      if (!(s.n > this.got) || typeof s.b !== 'string' || s.b.length > 4000) return; this.got = s.n; this.lastT = Date.now(); const i = new In(s.b), F = []; for (const f of G.f) { const q = { n: NUM.map(([lo, hi]) => i.q(lo, hi)), base: i.q(-60, 20), pose: new Float32Array(PN), limbs: [] }; for (let k = 0; k < PN; k++) q.pose[k] = i.q(LO[k], HI[k]); const fl = i.c(); q.face = fl & 1 ? 1 : -1; q.vis = !!(fl & 2); q.xr = !!(fl & 4); q.buff = !!(fl & 8); q.parry = !!(fl & 16); q.sp = !!(fl & 32); q.state = STATES[i.c()] || 'idle'; q.stocks = i.c(); q.wins = i.c(); q.part = PARTS[i.c()]; q.flash = i.c(); q.w = [i.c(), i.q(-3, 3), i.q(-3, 3), i.q(-3, 3), i.q(0, 1)]; for (let n = Math.min(5, i.c()); n > 0; n--) q.limbs.push([LIMBS[i.c()] || 'armL', i.q(-30, 30), i.q(-12, 48), i.q(-6, 6), i.q(-1, 1), i.q(-1, 1), i.q(-1, 1), i.q(-1, 1), i.q(0, 4)]); F.push(q); }
      const H = (G.hz.net || []).map(() => un3(i, true)); i.c(); const P = []; for (let n = Math.min(26, i.c()); n > 0; n--) { const k = i.c(), id = Math.round(i.q(0, MX)); P.push({ k: KINDS[k] || 'ball', id, t: un3(i) }); } this.buf.push({ s, F, H, P }); if (this.buf.length > 24) this.buf.shift();
    },
    step() {
      const B = this.buf, wait = Date.now() - this.lastT; if (wait > 2500 && !this.slow) { this.slow = 1; hud.sub('Waiting', 'for the other player’s connection'); } if (this.slow && wait < 500) { this.slow = 0; hud.sub(); } if (wait > 20000 || (this.gone && Date.now() - this.gone > 6000)) return this.lost('The player who made the game has left.'); if (++this.kf % 20 === 0) this.send(); if (!B.length) { G.camera(); return; }
      const last = B[B.length - 1].s.n, want = last - 4, e = want - this.play; this.play = Math.abs(e) > 24 ? want : this.play + 1 + clamp(e * .06, -.5, .8); while (B.length > 2 && B[1].s.n <= this.play) B.shift(); const a = B[0], b = B[1] || a, k = b === a ? 0 : clamp((this.play - a.s.n) / (b.s.n - a.s.n), 0, 1), s = a.s;
      G.time = lerp(+a.s.t || 0, +b.s.t || 0, k); G.phase = PHASES[s.p] || 'fight'; G.clock = s.k < 0 ? Infinity : +s.k || 0; G.round = s.r | 0; const d = Array.isArray(s.d) ? s.d : []; G.darkness = +d[0] || 0; G.dark = d[1] ? 2 : 0; G.zoom = d[2] ? 2 : 0; G.live.tick?.(G.time); G.mote(); const hz = G.hz, on = !!d[3]; if (hz.load && Array.isArray(s.z)) { hz.load(s.z, b.s.z, k); hz.tick(G.time); } else if (hz.net) { hz.v = G.f[d[5] ? 1 : 0]; hz.tick(G.time, on || !d[4]); hz.go = on ? true : null; a.H.forEach((h, i) => put3(hz.net[i], h, b.H[i], k)); }
      G.f.forEach((f, n) => {
        const p = a.F[n], q = b.F[n], jump = Math.abs(p.n[0] - q.n[0]) > 1.6 || p.face !== q.face; f.base = (k > .5 ? q : p).base; f.off.sx = f.sx3; NUM.forEach((z, j) => z[3](f, lerp(p.n[j], jump && (j < 4) ? p.n[j] : q.n[j], k))); for (let j = 0; j < PN; j++) f.cur[j] = lerp(p.pose[j], jump ? p.pose[j] : q.pose[j], k);
        f.face = p.face; f.state = p.state; f.stocks = p.stocks; if (f.wins !== p.wins) { f.wins = p.wins; hud.pips(); } f.flash = p.flash; f.buffT = f.armor = p.buff ? 9 : 0; f.parry = p.parry ? 1 : 0; f.mv = null; f.swing = p.part ? { part: p.part, n: 2 } : null; f.M.U.uWounds.value[p.w[0]]?.set(p.w[1], p.w[2], p.w[3], p.w[4]); f.M.group.visible = p.vis;
        if (p.xr !== !!f.xr) f.M.xray(p.xr); if (p.xr) { f.xt = (f.xt || 0) + 1; const b2 = f.xt % 20; f.M.guts.beat(1 + (b2 < 4 ? .34 * Math.sin(b2 / 4 * 3.14) : 0), G.cam); }
        for (const nm of LIMBS) { const z = p.limbs.find(l => l[0] === nm), bn = f.M.bones[nm]; if (!z && bn.loose) { f.build(); f.torn = false; break; } if (z) { if (!bn.loose) { this.quiet = 1; f.detach(nm); this.quiet = 0; } bn.loose.net = 1; const y = q.limbs.find(l => l[0] === nm) || z; bn.position.set(lerp(z[1], y[1], k), lerp(z[2], y[2], k), lerp(z[3], y[3], k)); bn.quaternion.set(z[4], z[5], z[6], z[7]).normalize(); bn.scale.setScalar(Math.max(.001, z[8])); } }
      });
      // thrown and conjured objects
      const seen = new Set(); for (const p of a.P) { const id = p.k + p.id; seen.add(id); let m = this.look[id]; if (!m) { const M = p.k === 'calf' && buildPlush(ROSTER[4], CALVES[p.id] || CALVES[0], false, Math.min(G.shells, 5)); m = this.look[id] = M ? M.group : makeProp(p.k); if (M) m.userData.M = M; G.scene.add(m); } const to = b.P.find(z => z.k === p.k && z.id === p.id)?.t || p.t; if (p.k === 'calf') { const M = m.userData.M; if (Math.abs(to[0] - p.t[0]) > .01) M.F = Math.sign(to[0] - p.t[0]); gallop(M, this.kf * .6 + p.id, M.F || 1, p.t[0], 0); } put3(m, p.t, to, k); if (p.k === 'goose' || p.k === 'gosling') flutter(m, this.kf * .75 + p.id, .6); } for (const id in this.look) if (!seen.has(id)) { this.look[id].removeFromParent(); delete this.look[id]; }
      G.ropes.forEach((l, i) => { const v = Array.isArray(s.l) && Array.isArray(s.l[i]) && s.l[i].map(z => clamp(+z || 0, -40, 2e7)); if (v && v.length === 7) l.set(clamp(v[0], -40, 40), clamp(v[1], -40, 40), clamp(v[2], -40, 40), clamp(v[3], -40, 40), v[5] & 0xffffff, clamp(v[4], .002, 2), v[6]); else l.visible = false; });
      for (const z of B) { if (z.s.n > this.play + 1 || !Array.isArray(z.s.e)) continue; for (const e of z.s.e) if (e[0] > (this.heard || 0)) { this.heard = e[0]; this.act(e); } z.s.e = null; }
      if (Array.isArray(s.c)) { const c = s.c.map(v => clamp(+v || 0, -40, 60)); G.freecam = true; G.tp.set(c[0], c[1], c[2] * G.near); G.tl.set(c[3], c[4], 0); G.ck = clamp(c[5], .02, 1); if (this.cut !== c[0] + c[3] && Math.hypot(G.cp.x - G.tp.x, G.cp.z - G.tp.z) > 3) { G.cp.copy(G.tp); G.cl.copy(G.tl); } this.cut = c[0] + c[3]; } else G.freecam = false;
      for (const f of G.f) f.draw(); if (G.brawl) G.brawl.tags.forEach((t, i) => { const f = G.f[i]; t.visible = f.state !== 'out'; t.position.set(f.x, f.Y + f.M.S.scale * (f.M.S.leg + f.M.S.torso + f.M.S.head * 2) + .55, .2); }); G.camera(); G.fx.step(G.cam); hud.tick();
    },
    kf: 0,
    act(e) { const w = WIRE[e[1]]; if (!w) return; const a = e.slice(3, 13).map(safe); if (w[2] && a[w[2]] !== undefined) a[w[2]] = clamp(a[w[2]] | 0, 0, 130); FXB = clamp(+e[2] || 0, -20, 20); try { w[0][w[1]](...a.map(v => v === null ? undefined : v)); } catch (_) { } FXB = 0; },
    // ---- after the match ----
    over(w, title, me) { const t = title || w.def.name + ' wins'; this.put({ end: { id: this.go.id, t } }); setTimeout(() => { if (this.on) this.result(t); }, 900); },
    result(t) { hud.cineOn(false); $('#pause').hidden = true; $('#bhud').hidden = true; screen('result', `<h2>${clean(t)}</h2>${this.host ? '<nav><button class="go" data-first data-do="netGo">Rematch</button><button data-do="netBack">Back to the lobby</button><button data-do="netLeave">Leave</button></nav>' : '<p>Waiting for the host to start the next one.</p><nav><button data-first data-do="netLeave">Leave</button></nav>'}`); }
  };
  const r2 = v => Math.round(v * 100) / 100, clean = s => String(s ?? '').replace(/[<>&"]/g, '').slice(0, 60), hero = f => { const n = k => (Array.isArray(f) ? f[k] : 0) | 0, [i, c] = wearer(clamp(n(0), 0, ROSTER.length - 1), n(2)); return [i, clamp(n(1), 0, 2), c]; };
  const safe = v => typeof v === 'number' ? clamp(v, -2e7, 2e7) : typeof v === 'string' ? clean(v) : Array.isArray(v) ? v.slice(0, 8).map(z => typeof z === 'string' ? clean(z) : +z || 0) : null;
  const wrap = v => ((v + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  const three = (o, m, vis) => { o.q(m.position.x, -30, 30); o.q(m.position.y, -12, 48); o.q(m.position.z, -10, 10); o.q(wrap(m.rotation.x), -3.15, 3.15); o.q(wrap(m.rotation.y), -3.15, 3.15); o.q(wrap(m.rotation.z), -3.15, 3.15); o.q(m.scale.x, 0, 8); if (vis) { o.q(m.scale.y, 0, 8); o.c(m.visible ? 1 : 0); } };
  const un3 = (i, vis) => { const t = [i.q(-30, 30), i.q(-12, 48), i.q(-10, 10), i.q(-3.15, 3.15), i.q(-3.15, 3.15), i.q(-3.15, 3.15), i.q(0, 8)]; if (vis) t.push(i.q(0, 8), i.c()); return t; };
  const put3 = (m, a, b, k) => { if (!m) return; b ||= a; const far = Math.abs(a[0] - b[0]) > 2, L = i => far ? a[i] : lerp(a[i], b[i], k); m.position.set(L(0), L(1), L(2)); m.rotation.set(a[3], a[4], a[5]); m.scale.setScalar(L(6)); if (a.length > 7) { m.scale.y = L(7); m.visible = !!a[8]; } };
  // Calls that are repeated on the other screens: effects, sounds and messages. The third entry is the argument that counts particles.
  const WIRE = {}, LOW = new Set(['light', 'charge', 'flame', 'mist', 'puff', 'dust', 'tone', 'beam', 'gas']);
  NET.hero = hero;
  NET.hook = () => {
    let deep = 0; const on = (o, n, k, cnt) => { WIRE[k] = [o, n, cnt]; const f = o[n]; if (!f) return; o[n] = function (...a) { if (!deep) NET.rec(k, a); deep++; try { return f.apply(this, a); } finally { deep--; } }; };
    for (const [n, c] of [['impact'], ['fluff', 3], ['bits', 4], ['spark', 4], ['puff', 4], ['dust', 2], ['ring'], ['light'], ['charge'], ['flame', 3], ['mist', 3], ['gas', 4], ['orb'], ['beam']]) on(G.fx, n, n, c);
    for (const n of ['whoosh', 'hit', 'block', 'squeak', 'rip', 'barrage', 'bell', 'fall', 'clash', 'oof', 'pop', 'crack', 'boom', 'gong', 'ice', 'zap', 'fire', 'wet', 'magic', 'tone', 'voice', 'gallop', 'ufo', 'wash', 'washDone', 'jackWind', 'jackPop', 'toot', 'snap', 'squish', 'splash', 'flock', 'blast', 'cue']) on(Snd, n, 's_' + n); on(G, 'shake', 'shake'); on(G, 'flashScreen', 'flashScreen'); for (const n of ['note', 'hits', 'banner', 'sub', 'cineOn']) on(hud, n, 'h_' + n); LOW.add('s_tone');
  };
  return NET;
})();
