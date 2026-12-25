'use strict';
// Recorded punches, kicks, swings, rips and falls (js/clips.js) over synthesised thumps, squeaks, animal voices and drum loops.
const Snd = {
  ctx: null, sfx: .8, mus: .5, on: false,
  init() {
    this.themeTick(true); if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.connect(C.destination);
      this.S = C.createGain(); this.M = C.createGain(); this.S.connect(comp); this.M.connect(comp); this.vol();
      const n = this.noise = C.createBuffer(1, C.sampleRate, C.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setInterval(() => this.tick(), 60); this.load();
    } catch (e) { this.ctx = null; }
  },
  // --- recorded clips ---
  sets: {}, cried: {}, buf: null, lead: 0, last: {}, busy: 0,
  load() {
    const b = atob(CLIPS.mp3), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i);
    this.ctx.decodeAudioData(a.buffer, B => { // some browsers keep the mp3's silent start, so measure where the first clip begins
      const d = B.getChannelData(0); let i = 0; while (i < B.sampleRate * .15 && Math.abs(d[i]) < .02) i++; this.lead = i < B.sampleRate * .15 ? Math.max(0, i / B.sampleRate - .002) : 0; this.buf = B;
    }, () => { });
  },
  // Plays one of the named clips, never the same one twice in a row. False means there is nothing to play yet.
  clip(names, v = 1, rate = 1, at = 0, cut = 9, exact) {
    const C = this.ctx, B = this.buf; if (!C || !B) return false; const k = names[0], now = C.currentTime + at; let n = names[Math.random() * names.length | 0]; if (names.length > 1 && n === this.last[k]?.[0]) n = names[(names.indexOf(n) + 1) % names.length];
    if (now - (this.last[k]?.[1] ?? -1) < .035) return true; this.last[k] = [n, now];
    const s = C.createBufferSource(), g = C.createGain(), [t, len] = CLIPS.at[n]; s.buffer = B; s.playbackRate.value = rate * (exact ? 1 : .95 + Math.random() * .1); g.gain.value = v; s.connect(g); g.connect(this.S); s.start(now, t + this.lead, len + .02); if (cut < len) { g.gain.setValueAtTime(v, now + cut); g.gain.linearRampToValueAtTime(0, now + cut + .12); } return true;
  },
  vol() { if (this.ctx) { this.S.gain.value = this.sfx; this.M.gain.value = this.mus * .5; } },
  tone(f0, f1, t, v = .3, type = 'sine', at = 0, out) { const C = this.ctx; if (!C) return; const o = C.createOscillator(), g = C.createGain(), T = C.currentTime + at; o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + t); g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v, T + .006); g.gain.exponentialRampToValueAtTime(.0001, T + t); o.connect(g); g.connect(out || this.S); o.start(T); o.stop(T + t + .03); },
  hiss(f, t, v = .3, q = 1, type = 'bandpass', at = 0, f1, out) { const C = this.ctx; if (!C) return; const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), T = C.currentTime + at; s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (f1) b.frequency.exponentialRampToValueAtTime(f1, T + t); g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(.0001, T + t); s.connect(b); b.connect(g); g.connect(out || this.S); s.start(T, Math.random() * .8); s.stop(T + t + .03); },
  whoosh(k) { // a swing: arm by default, or 'leg', 'spin', 'dash'
    if (!this.clip(k === 'leg' ? ['leg'] : k === 'spin' ? ['spin'] : k === 'dash' ? ['dash'] : ['swing1', 'swing2', 'swing3'], k === 'dash' ? .4 : .5, k === 'spin' ? 1.25 : k === 'dash' ? 1.35 : 1)) this.hiss(500, .16, .16, 1.2, 'bandpass', 0, 1700);
  },
  // The recorded blow carries it. The quick crackle on top is what a phone's small speaker can play, since the blows are mostly bass.
  hit(p = 1, kick) {
    const quiet = this.ctx && this.ctx.currentTime < this.busy; if (quiet || this.clip(kick ? (p > .5 ? ['kick1', 'kick2', 'heavy3'] : ['kick2', 'mid2']) : p > .75 ? ['heavy1', 'heavy2', 'heavy3', 'heavy4', 'heavy5'] : p > .42 ? ['mid1', 'mid2', 'heavy4', 'light1'] : ['light1', 'light2', 'light3', 'light4'], quiet ? 0 : .6 + Math.min(1, p) * .4, 1.12 - Math.min(1, p) * .14)) {
      this.hiss(1100, .05 + p * .04, .24, .7, 'lowpass'); this.hiss(3000, .045, .16 * p, 1); if (p > .8) this.tone(120, 42, .22, .35); return;
    }
    this.tone(170 * (1.2 - p * .3), 42, .16 + p * .1, .5 + p * .25); this.hiss(900, .07 + p * .05, .4, .7, 'lowpass'); this.hiss(3200, .05, .12 * p, 1); if (p > .8) this.hiss(240, .3, .4, .6, 'lowpass', .02); },
  barrage(t = 1.3) { if (this.clip(['barrage'], .8, 1, 0, t)) this.busy = this.ctx.currentTime + t; else this.hit(.8); }, // a run of blows lasting t seconds, in place of single ones
  gallop() { if (!this.clip(['gallop'], .8)) this.barrage(.55); },
  ufo() { if (!this.clip(['ufo'], .6)) this.tone(300, 900, 1.6, .12); }, // the saucer arrives
  // trap sounds: exact speed, because the traps are timed to them
  wash() { if (!this.clip(['washrun'], .75, 1, 0, 9, 1)) for (let i = 0; i < 12; i++) this.tone(70 + i * 6, 60, .16, .2, 'sine', i * .2); }, // the drum turning
  washDone() { if (!this.clip(['washdone'], .7, 1, 0, 9, 1)) [1120, 1500, 1400, 1260, 1120, 940].forEach((f, i) => this.tone(f, f, .18, .12, 'triangle', i * .22)); }, // the end-of-wash tune, over just as the door opens
  jackWind() { if (!this.clip(['jackwind'], .8, 1, 0, 9, 1)) [523, 659, 659, 784, 659, 523, 587].forEach((f, i) => this.tone(f * 1.5, f * 1.5, .1, .16, 'triangle', i * .18)); },
  jackPop() { if (!this.clip(['jackpop'], .9, 1, 0, 9, 1)) this.pop(); },
  bell() { if (!this.clip(['bell'], .85)) this.gong(); },
  fall(p = 1) { if (!this.clip(['fall'], .5 + p * .45, 1.08 - p * .12)) this.hit(.5 * p); },
  clash() { if (!this.clip(['clash'], .6)) this.magic(); },
  oof(r = 1) { return this.clip(['oof1', 'oof2', 'oof3', 'oof4', 'oof5', 'oof6', 'oof7'], .42, r); },
  block() { this.clip(['light2', 'light3'], .5, .85); this.tone(240, 120, .08, .25, 'triangle'); this.hiss(1400, .06, .2, 2); },
  squeak(f = 700, v = .16) { if (this.clip(['squeak1', 'squeak2', 'squeak3'], Math.min(.55, v * 2.6), clamp((f / 650) ** .5, .72, 1.3), 0, v < .1 ? .16 : 9)) return; this.tone(f * 1.0, f * 1.7, .07, v, 'square'); this.tone(f * 1.7, f * .8, .13, v, 'square', .07); },
  rip(big) { if (big ? this.clip(['tear'], .95) : this.clip(['rip1', 'rip2', 'rip3', 'rip4', 'rip5'], .55)) return; for (let i = 0; i < 7; i++) this.hiss(1800 + i * 260, .035, .28, 3, 'bandpass', i * .024); },
  pop() { this.tone(300, 900, .06, .35); this.hiss(700, .16, .3, .8, 'lowpass'); },
  crack() { this.hiss(2600, .09, .6, 1); this.tone(90, 40, .4, .8); for (let i = 0; i < 4; i++) this.tone(1200 + i * 330, 300, .05, .12, 'square', .03 * i); },
  boom() { this.tone(110, 28, .7, .9); this.hiss(400, .6, .7, .5, 'lowpass', 0, 60); },
  gong() { for (const [f, v] of [[98, .4], [147, .25], [207, .2], [311, .12], [466, .07]]) this.tone(f, f * .985, 2.6, v); this.hiss(2000, .4, .1, .5); },
  ice() { for (let i = 0; i < 6; i++) this.tone(1500 + Math.random() * 2400, 900, .14, .1, 'triangle', i * .025); }, zap() { this.tone(1400, 180, .18, .2, 'sawtooth'); }, fire() { this.hiss(300, .5, .5, .5, 'lowpass', 0, 1200); }, wet() { this.hiss(900, .3, .3, .7, 'bandpass', 0, 2400); }, magic() { [0, 4, 7, 12, 16].forEach((n, i) => this.tone(660 * 2 ** (n / 12), 660 * 2 ** (n / 12), .22, .1, 'triangle', i * .045)); },
  blast(k) { // the big shouts: honk, croak, wing gust, sneeze
    if (k === 'honk') { for (const m of [1, 1.26, 1.5, 2.02]) this.tone(210 * m, 180 * m, .55, .16, 'sawtooth'); this.hiss(900, .4, .3, .8); } else if (k === 'croak') { for (let i = 0; i < 12; i++) this.tone(110, 75, .04, .4, 'sawtooth', i * .036); } else if (k === 'gust') this.hiss(300, .7, .6, .7, 'bandpass', 0, 1600); else if (k === 'sneeze') { this.tone(500, 1200, .18, .2, 'triangle'); this.hiss(1500, .5, .6, .6, 'bandpass', .14, 500); } else this.hiss(400, .5, .3, .6); },
  ui(k) { k ? this.tone(520, 780, .09, .16, 'triangle') : this.tone(360, 420, .05, .1, 'triangle'); },
  voice(v, p = 1) { // animal calls
    if (!this.ctx) return; const [k, f0, set] = v, f = f0 * p, hurt = p > 1.2, now = this.ctx.currentTime;
    // set names the recordings (bear1, bear2 …). Cries of pain are cut short and never pile up.
    if (set && this.buf) { const names = this.sets[set] ||= Object.keys(CLIPS.at).filter(n => n.replace(/\d+$/, '') === set); if (hurt && now - (this.cried[set] ?? -9) < .7) return; this.cried[set] = now; if (this.clip(names, hurt ? .45 : .7, (v[3] || 1) * p ** .5, 0, hurt ? .5 : 9)) return; }
    if (k === 'squeak') { this.squeak(f, .16); this.squeak(f * 1.2, .12); }
    else if (k === 'cluck') { for (let i = 0; i < 3; i++) this.tone(f * (i === 2 ? 1.6 : 1), f * .6, i === 2 ? .28 : .07, .2, 'sawtooth', i * .1); }
    else if (k === 'moo') { this.tone(f * .8, f * 1.15, .3, .3, 'sawtooth'); this.tone(f * 1.15, f * .75, .6, .3, 'sawtooth', .25); }
    else if (k === 'alien') { for (let i = 0; i < 6; i++) this.tone(f * (1 + (i * 7 % 5) * .3), f * (1 + (i * 3 % 4) * .4), .07, .14, 'square', i * .06); }
    else if (k === 'yip') { this.tone(f, f * 2.2, .08, .22, 'sawtooth'); this.tone(f * 1.8, f * .9, .12, .2, 'sawtooth', .1); }
    else if (k === 'honk') { this.tone(f, f * .9, .16, .25, 'sawtooth'); this.tone(f * 1.02, f * .8, .26, .25, 'square', .2); }
    else if (k === 'neigh') { for (let i = 0; i < 9; i++) this.tone(f * (2 - i * .1), f * (1.8 - i * .1), .06, .17, 'sawtooth', i * .055); }
    else if (k === 'trumpet') { this.tone(f, f * 2.4, .18, .28, 'sawtooth'); this.tone(f * 2.4, f * 1.9, .5, .28, 'sawtooth', .17); }
    else if (k === 'ook') { for (let i = 0; i < 4; i++) this.tone(f * (1 + i * .16), f * (1.5 + i * .2), .09, .22, 'sawtooth', i * .11); this.tone(f * 2.4, f * 1.7, .2, .16, 'square', .46); }
    else if (k === 'gurgle') { for (let i = 0; i < 7; i++) this.tone(f * (1 + (i % 3) * .3), f * (1.5 + (i % 2) * .5), .09, .24, 'sine', i * .07); this.tone(f * 1.2, f * .7, .5, .2, 'sawtooth', .1); this.hiss(500, .5, .12, 3); }
    else if (k === 'goose') { for (const [d, t] of [[0, .13], [.18, .3]]) { this.tone(f, f * .82, t, .24, 'sawtooth', d); this.tone(f * 1.98, f * 1.6, t, .12, 'square', d); this.hiss(f * 5, t, .1, 4, 'bandpass', d); } }
    else if (k === 'ribbit') { for (const d of [0, .22]) for (let i = 0; i < 5; i++) this.tone(f * (d ? 1.35 : 1), f * (d ? 1.6 : .9), .035, .3, 'sawtooth', d + i * .032); }
    else if (k === 'sigh') { this.tone(f * 1.5, f * .8, .8, .3, 'triangle'); this.tone(f * 2.2, f * 1.1, .6, .1, 'sawtooth', .05); this.hiss(700, .7, .1, 1.4); }
    else if (k === 'chitter') { for (let i = 0; i < 10; i++) this.tone(f * (1 + (i * 3 % 4) * .22), f * .8, .028, .13, 'square', i * .042); }
    else if (k === 'clack') { for (let i = 0; i < 5; i++) { this.tone(f * (i % 2 ? 1.3 : 1), f * .5, .03, .24, 'square', i * .085); this.hiss(3000, .02, .3, 2, 'bandpass', i * .085); } this.tone(210, 150, .3, .14, 'sawtooth', .1); }
    else if (k === 'snicker') { for (let i = 0; i < 6; i++) { this.tone(f * (1.4 - i * .09), f * (1 - i * .05), .06, .15, 'sawtooth', i * .08); this.hiss(1800, .05, .08, 2, 'bandpass', i * .08); } }
    else if (k === 'hoot') { this.tone(f, f * .94, .2, .34, 'sine'); this.tone(f * .98, f * .86, .5, .36, 'sine', .28); this.tone(f * 2, f * 1.8, .4, .05, 'triangle', .28); this.hiss(600, .5, .05, 2, 'bandpass', .28); }
    else if (k === 'poof') { this.tone(f, f * 1.9, .1, .18, 'sine'); this.tone(f * 1.5, f * 2.3, .12, .16, 'triangle', .12); this.hiss(2600, .16, .1, .8, 'bandpass', .05, 900); }
    else { this.tone(f * 1.6, f * .7, .7, .4, 'sawtooth'); this.tone(f * 2.45, f, .6, .22, 'square'); this.hiss(500, .6, .3, .8); }
  },
  // --- theme song: streams on the title screen and menus, fades out when a fight starts, picks up where it left off ---
  song0: null, themeBad: false, wait0: 0, wantTheme: () => false,
  // True while the theme is in charge of the music. Browsers only let it start from a tap or key press.
  themeTick(tap) {
    const want = this.wantTheme() && this.mus > 0 && !document.hidden && !this.themeBad; let a = this.song0;
    if (!a) { if (!want || !tap) return want && !this.themeBad; a = this.song0 = new Audio('music/theme.mp3'); a.loop = true; a.volume = 0; a.addEventListener('error', () => { this.themeBad = true; }); }
    if (want) {
      if (a.paused && (tap || performance.now() > this.wait0)) { this.wait0 = performance.now() + 1500; a.play().catch(() => { }); }
      a.volume = clamp(a.volume + clamp(this.mus * 1.1 - a.volume, -.05, .03), 0, 1); return true;
    }
    if (!a.paused) { const v = a.volume - .05; if (document.hidden || v <= 0) { a.volume = 0; a.pause(); } else a.volume = v; } return false;
  },
  // --- music: bar-based drum and bass pattern, one key per arena ---
  song: null, step: 0, next: 0,
  play(root, bpm, scale, bright) { this.song = { root, spb: 60 / bpm / 4, scale, bright }; this.step = 0; this.next = this.ctx ? this.ctx.currentTime + .1 : 0; }, stop() { this.song = null; },
  tick() {
    const theme = this.themeTick(), C = this.ctx, s = this.song; if (C) this.S.gain.value = this.sfx * (theme ? .35 : 1); // the fight behind the menu stays under the song
    if (!C || !s || document.hidden || theme) { if (C) this.next = C.currentTime + .05; return; } if (this.next < C.currentTime - .3) this.next = C.currentTime + .05;
    while (this.next < C.currentTime + .18) {
      const at = this.next - C.currentTime, i = this.step % 16, bar = this.step >> 4, f = n => s.root * 2 ** (n / 12), sc = s.scale, M = this.M;
      if ('x..x..x.x..x..x.'[i] === 'x') this.tone(i % 8 ? 88 : 120, 40, .24, i % 8 ? .4 : .7, 'sine', at, M);
      if (i % 8 === 4) { this.hiss(1500, .14, .3, .7, 'bandpass', at, 0, M); this.tone(190, 110, .1, .2, 'triangle', at, M); }
      if (i % 2 === 0) this.hiss(7600, .03, i % 4 ? .05 : .09, 2, 'highpass', at, 0, M);
      if ('x.xx..x.x.x..xx.'[i] === 'x') { const n = sc[[0, 0, 2, 0, 3, 0, 1, 4][(i + bar * 3) % 8] % sc.length] + (bar % 4 === 3 ? -2 : 0); this.tone(f(n), f(n), s.spb * 1.5, .22, 'sawtooth', at, M); this.tone(f(n - 12), f(n - 12), s.spb * 1.7, .3, 'triangle', at, M); }
      if (bar % 8 >= 2 && (i * 5 + bar) % 7 < 3 && i % 2 === 0) { const n = sc[(i + bar * 5) % sc.length] + 24 + (bar % 8 > 5 ? 12 : 0); this.tone(f(n), f(n), .3, s.bright ? .1 : .07, 'triangle', at, M); }
      if (i === 0 && bar % 4 === 0) for (const n of [0, 7, sc[2] + 12]) this.tone(f(n + 12), f(n + 12), s.spb * 30, .035, 'sawtooth', at, M);
      this.step++; this.next += s.spb;
    }
  }
};
