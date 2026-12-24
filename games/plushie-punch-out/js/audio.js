'use strict';
// All sound is synthesised: thumps, squeaks, animal voices and the drum loops.
const Snd = {
  ctx: null, sfx: .8, mus: .5, on: false,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.connect(C.destination);
      this.S = C.createGain(); this.M = C.createGain(); this.S.connect(comp); this.M.connect(comp); this.vol();
      const n = this.noise = C.createBuffer(1, C.sampleRate, C.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setInterval(() => this.tick(), 60);
    } catch (e) { this.ctx = null; }
  },
  vol() { if (this.ctx) { this.S.gain.value = this.sfx; this.M.gain.value = this.mus * .5; } },
  tone(f0, f1, t, v = .3, type = 'sine', at = 0, out) { const C = this.ctx; if (!C) return; const o = C.createOscillator(), g = C.createGain(), T = C.currentTime + at; o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + t); g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v, T + .006); g.gain.exponentialRampToValueAtTime(.0001, T + t); o.connect(g); g.connect(out || this.S); o.start(T); o.stop(T + t + .03); },
  hiss(f, t, v = .3, q = 1, type = 'bandpass', at = 0, f1, out) { const C = this.ctx; if (!C) return; const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), T = C.currentTime + at; s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (f1) b.frequency.exponentialRampToValueAtTime(f1, T + t); g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(.0001, T + t); s.connect(b); b.connect(g); g.connect(out || this.S); s.start(T, Math.random() * .8); s.stop(T + t + .03); },
  whoosh() { this.hiss(500, .16, .16, 1.2, 'bandpass', 0, 1700); },
  hit(p = 1) { this.tone(170 * (1.2 - p * .3), 42, .16 + p * .1, .5 + p * .25); this.hiss(900, .07 + p * .05, .4, .7, 'lowpass'); this.hiss(3200, .05, .12 * p, 1); if (p > .8) this.hiss(240, .3, .4, .6, 'lowpass', .02); },
  block() { this.tone(240, 120, .08, .25, 'triangle'); this.hiss(1400, .06, .2, 2); },
  squeak(f = 700, v = .16) { this.tone(f * 1.0, f * 1.7, .07, v, 'square'); this.tone(f * 1.7, f * .8, .13, v, 'square', .07); },
  rip() { for (let i = 0; i < 7; i++) this.hiss(1800 + i * 260, .035, .28, 3, 'bandpass', i * .024); },
  pop() { this.tone(300, 900, .06, .35); this.hiss(700, .16, .3, .8, 'lowpass'); },
  crack() { this.hiss(2600, .09, .6, 1); this.tone(90, 40, .4, .8); for (let i = 0; i < 4; i++) this.tone(1200 + i * 330, 300, .05, .12, 'square', .03 * i); },
  boom() { this.tone(110, 28, .7, .9); this.hiss(400, .6, .7, .5, 'lowpass', 0, 60); },
  gong() { for (const [f, v] of [[98, .4], [147, .25], [207, .2], [311, .12], [466, .07]]) this.tone(f, f * .985, 2.6, v); this.hiss(2000, .4, .1, .5); },
  ice() { for (let i = 0; i < 6; i++) this.tone(1500 + Math.random() * 2400, 900, .14, .1, 'triangle', i * .025); }, zap() { this.tone(1400, 180, .18, .2, 'sawtooth'); }, fire() { this.hiss(300, .5, .5, .5, 'lowpass', 0, 1200); }, wet() { this.hiss(900, .3, .3, .7, 'bandpass', 0, 2400); }, magic() { [0, 4, 7, 12, 16].forEach((n, i) => this.tone(660 * 2 ** (n / 12), 660 * 2 ** (n / 12), .22, .1, 'triangle', i * .045)); },
  ui(k) { k ? this.tone(520, 780, .09, .16, 'triangle') : this.tone(360, 420, .05, .1, 'triangle'); },
  voice(v, p = 1) { // animal calls
    if (!this.ctx) return; const [k, f0] = v, f = f0 * p;
    if (k === 'squeak') { this.squeak(f, .16); this.squeak(f * 1.2, .12); }
    else if (k === 'cluck') { for (let i = 0; i < 3; i++) this.tone(f * (i === 2 ? 1.6 : 1), f * .6, i === 2 ? .28 : .07, .2, 'sawtooth', i * .1); }
    else if (k === 'moo') { this.tone(f * .8, f * 1.15, .3, .3, 'sawtooth'); this.tone(f * 1.15, f * .75, .6, .3, 'sawtooth', .25); }
    else if (k === 'alien') { for (let i = 0; i < 6; i++) this.tone(f * (1 + (i * 7 % 5) * .3), f * (1 + (i * 3 % 4) * .4), .07, .14, 'square', i * .06); }
    else if (k === 'yip') { this.tone(f, f * 2.2, .08, .22, 'sawtooth'); this.tone(f * 1.8, f * .9, .12, .2, 'sawtooth', .1); }
    else if (k === 'honk') { this.tone(f, f * .9, .16, .25, 'sawtooth'); this.tone(f * 1.02, f * .8, .26, .25, 'square', .2); }
    else if (k === 'neigh') { for (let i = 0; i < 9; i++) this.tone(f * (2 - i * .1), f * (1.8 - i * .1), .06, .17, 'sawtooth', i * .055); }
    else if (k === 'trumpet') { this.tone(f, f * 2.4, .18, .28, 'sawtooth'); this.tone(f * 2.4, f * 1.9, .5, .28, 'sawtooth', .17); }
    else { this.tone(f * 1.6, f * .7, .7, .4, 'sawtooth'); this.tone(f * 2.45, f, .6, .22, 'square'); this.hiss(500, .6, .3, .8); }
  },
  // --- music: bar-based drum and bass pattern, one key per arena ---
  song: null, step: 0, next: 0,
  play(root, bpm, scale, bright) { this.song = { root, spb: 60 / bpm / 4, scale, bright }; this.step = 0; this.next = this.ctx ? this.ctx.currentTime + .1 : 0; }, stop() { this.song = null; },
  tick() {
    const C = this.ctx, s = this.song; if (!C || !s || document.hidden) { if (C) this.next = C.currentTime + .05; return; } if (this.next < C.currentTime - .3) this.next = C.currentTime + .05;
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
