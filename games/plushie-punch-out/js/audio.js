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
  washDone() { if (!this.clip(['washdone'], .7, 1, 0, 9, 1)) [1120, 1500, 1400, 1260, 1120, 940].forEach((f, i) => this.tone(f, f, .18, .12, 'triangle', i * .3)); }, // the end-of-wash tune: starts just before the door opens and rings on as they fall out
  jackWind() { if (!this.clip(['jackwind'], .8, 1, 0, 9, 1)) [523, 659, 659, 784, 659, 523, 587].forEach((f, i) => this.tone(f * 1.5, f * 1.5, .1, .16, 'triangle', i * .18)); },
  jackPop() { if (!this.clip(['jackpop'], .9, 1, 0, 9, 1)) this.pop(); },
  // the skunk: 1 short, 2 the long one. The crab: n snaps of the claws.
  toot(k = 1) { if (!this.clip(k > 1 ? ['bigtoot'] : ['skunk1', 'skunk2', 'skunk4', 'skunk5', 'skunk6'], k > 1 ? .95 : .75)) for (let i = 0; i < 5 * k; i++) this.tone(150 - i * 4, 90, .08, .26, 'sawtooth', i * .06); },
  snap(n = 1, v = .8) { for (let i = 0; i < n; i++) if (!this.clip(['crab2', 'crab3'], v, 1, i * .1)) this.tone(2600, 900, .025, .3, 'square', i * .1); },
  squish(v = .8) { if (!this.clip(['squish1', 'squish2', 'squish3', 'squish4'], v)) { this.wet(); this.tone(260, 90, .16, .2); } },
  splash() { this.clip(['flock'], .55, 1, 0, 1.1); this.hiss(700, .7, .5, .5, 'lowpass', 0, 160); this.hiss(2600, .4, .3, .8, 'bandpass', .03, 900); }, // geese coming down on water
  flock() { if (!this.clip(['flock'], .85)) for (let i = 0; i < 5; i++) this.tone(330 + i % 2 * 60, 260, .2, .2, 'sawtooth', i * .22); },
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
  cue(k) { // stage hazards: warnings first, then the thing itself
    const T = (...a) => this.tone(...a), H = (...a) => this.hiss(...a), n = (c, f) => { for (let i = 0; i < c; i++) f(i); };
    switch (k) {
      case 'icecrack': n(7, i => { T(2400 - i * 160, 1500, .05, .16, 'triangle', i * .07); H(4200, .03, .24, 3, 'bandpass', i * .07 + .01); }); break;
      case 'iceshatter': H(5200, .22, .5, .8); n(6, i => T(1800 + (i * 7 % 5) * 420, 900, .12, .1, 'triangle', i * .02)); break;
      case 'doorknock': n(6, i => T(150, 80, .09, .6, 'triangle', (i % 3) * .13 + (i > 2 ? .62 : 0))); T(420, 700, .5, .05, 'sawtooth', .2); break;
      case 'dooropen': this.whoosh('spin'); T(300, 520, .12, .1, 'sawtooth'); break;
      case 'doorslam': this.hit(1); T(100, 40, .3, .9); H(700, .12, .6, .7, 'lowpass'); break;
      case 'creak': T(240, 330, .22, .08, 'sawtooth'); T(247, 300, .2, .06, 'square', .05); break;
      case 'stairs': n(3, i => T(200 + i * 34, 280 + i * 30, .26, .1, 'sawtooth', i * .3)); H(300, .9, .2, 1, 'lowpass'); break;
      case 'collapse': n(11, i => { T(170 - i * 6, 60, .1, .55, 'triangle', i * .055); H(900, .06, .4, .8, 'lowpass', i * .055); }); this.boom(); break;
      case 'rumble': T(46, 74, 1.3, .7); T(70, 110, 1.1, .3, 'sawtooth', .1); H(180, 1.3, .5, 1, 'lowpass'); n(6, i => T(300 + i * 60, 600 + i * 70, .09, .14, 'sine', .3 + i * .13)); break;
      case 'slap': this.wet(); this.hit(1); H(1200, .25, .7, .6); T(130, 45, .3, .8); break;
      case 'crossing': n(5, i => { T(1180, 1160, .3, .2, 'triangle', i * .3); T(1780, 1760, .2, .08, 'triangle', i * .3); }); break;
      case 'bell': T(1180, 1160, .3, .24, 'triangle'); T(980, 970, .3, .2, 'triangle', .23); break;
      case 'horn': for (const m of [1, 1.19, 1.5]) T(330 * m, 318 * m, .75, .12, 'sawtooth'); H(1600, .6, .12, .7); break;
      case 'chug': H(420, .09, .5, .9, 'lowpass'); H(420, .07, .34, .9, 'lowpass', .1); T(80, 60, .06, .25, 'triangle'); break;
      case 'sandrumble': H(260, 1.1, .5, .8, 'lowpass', 0, 120); T(60, 46, 1, .4); break;
      case 'cavein': H(1400, .6, .6, .5, 'lowpass', 0, 160); T(110, 34, .5, .8); break;
      case 'beepbeep': T(1050, 1050, .13, .14, 'square'); T(1050, 1050, .13, .14, 'square', .22); break;
      case 'motor': n(5, i => T(72 + (i % 2) * 14, 66, .07, .22, 'sawtooth', i * .055)); break;
      case 'plunger': n(8, i => T(130 + i * 26, 150 + i * 26, .05, .14, 'square', i * .1)); [523, 659, 784].forEach((f, i) => T(f, f, .1, .12, 'square', .85 + i * .11)); break;
      case 'launch': H(900, .2, .5, 1, 'bandpass', 0, 3000); T(140, 420, .16, .4, 'sawtooth'); break;
      case 'bumper': T(1320, 1300, .1, .2, 'square'); T(1980, 1960, .16, .14, 'square', .06); T(170, 80, .1, .5); break;
      case 'roll': H(240, .16, .34, 1.4, 'lowpass'); break;
      case 'potion': n(6, i => T(700 + i * 130, 1000 + i * 150, .1, .11, 'triangle', i * .08)); n(5, i => T(2300 + i * 90, 2200, .05, .09, 'sine', .1 + i * .15)); break;
      case 'glass': H(4800, .16, .5, .9); n(5, i => T(2600 + (i * 5 % 4) * 500, 1700, .1, .09, 'triangle', i * .025)); T(100, 36, .35, .7); break;
      case 'boil': H(300, 1.2, .3, 1, 'lowpass', 0, 900); n(9, i => T(180 + (i * 5 % 7) * 40, 420 + (i * 3 % 5) * 60, .1, .2, 'sine', i * .1)); break;
      case 'bubble': T(200 + Math.random() * 160, 520, .09, .16, 'sine'); break;
      case 'handcome': T(300, 90, 1.1, .16, 'triangle'); H(260, 1, .3, .8, 'lowpass'); n(4, i => T(1900 + i * 210, 1900 + i * 200, .5, .05, 'sine', .4 + i * .14)); break;
      case 'globe': T(1500, 1450, .5, .16, 'sine'); T(2260, 2200, .4, .08, 'sine'); T(90, 34, .4, .9); H(2400, .5, .26, .6); break;
      case 'whistle': n(3, i => T(2300, 2200, .1, .12, 'square', i * .14)); T(2300, 2500, .4, .12, 'square', .44); break;
      case 'cannon': T(120, 34, .4, .9); H(500, .4, .6, .5, 'lowpass'); break;
      case 'shell': T(1500, 420, .42, .12, 'sine'); break;
      case 'explode': H(900, .5, .6, .5, 'lowpass', 0, 100); T(80, 26, .5, .7); break;
      case 'creakbox': n(3, i => { T(190 + i * 22, 250 + i * 34, .28, .11, 'sawtooth', i * .34); H(700, .12, .14, 2, 'bandpass', i * .34 + .1); }); break;
      case 'boxthud': this.fall(1); T(120, 48, .24, .8, 'triangle'); H(1100, .14, .5, .7, 'lowpass'); break;
      case 'vacstart': T(60, 380, 1.5, .16, 'sawtooth'); H(300, 1.6, .3, .7, 'bandpass', 0, 1500); T(900, 500, .05, .2, 'square'); break;
      case 'vac': T(384, 380, .26, .07, 'sawtooth'); T(192, 190, .26, .1, 'square'); H(1500, .28, .22, .5); break;
      case 'firewarn': this.fire(); n(9, i => H(2400 + (i * 7 % 5) * 500, .03, .4, 2, 'bandpass', .1 + i * .11)); break;
      case 'logfall': T(220, 90, .12, .5, 'triangle'); this.fire(); break; case 'logthud': T(130, 52, .22, .9, 'triangle'); H(800, .1, .5, .7, 'lowpass'); break; case 'rollog': T(92, 70, .1, .3, 'triangle'); H(2600, .04, .2, 2); break;
      default: T(700, 900, .2, .2, 'triangle');
    }
  },
  // Quiet background life for each arena. Every player hears their own.
  ambient(k) {
    if (!this.ctx || G.mode === 'demo') return; const T = (f, g, t, v, y, at) => this.tone(f, g, t, v * .5, y, at), H = (f, t, v, q, y, at, g) => this.hiss(f, t, v * .5, q, y, at, g), r = Math.random(), n = (c, f) => { for (let i = 0; i < c; i++) f(i); };
    switch (k) {
      case 'icebox': r < .6 ? T(58, 57, 2.2, .3, 'triangle') : T(1900, 1300, .06, .12, 'sine'); break;
      case 'dollhouse': T(1500, 1200, .03, .16, 'square'); T(1100, 900, .03, .16, 'square', .5); if (r < .2) [784, 988, 1175, 1568].forEach((f, i) => T(f, f, .5, .08, 'triangle', i * .22)); break;
      case 'aquarium': n(4, i => T(260 + r * 300 + i * 50, 700 + i * 60, .1, .12, 'sine', i * .09)); break;
      case 'railroad': r < .3 ? [1, 1.26].forEach(m => T(620 * m, 600 * m, .5, .06, 'triangle')) : n(4, i => H(500, .07, .16, 1, 'lowpass', i * .14)); break;
      case 'sandbox': n(3, i => T(2500 + r * 800, 3300 + i * 130, .08, .08, 'sine', i * .13)); break;
      case 'arcade': { const s = [523, 587, 659, 784, 880, 1047]; n(5, i => T(s[(r * 97 + i * 5 | 0) % 6], s[(r * 31 + i * 3 | 0) % 6], .07, .07, 'square', i * .08)); break; }
      case 'witch': r < .6 ? n(3, i => T(150 + i * 50 + r * 90, 340 + i * 50, .12, .2, 'sine', i * .13)) : n(5, i => T(1568 * 1.06 ** i, 1568 * 1.06 ** i, .3, .05, 'triangle', i * .09)); break;
      case 'globe': [1047, 1319, 1568, 1319, 2093].slice(0, 2 + r * 4 | 0).forEach((f, i) => T(f, f, .7, .07, 'sine', i * .19)); break;
      case 'battlefield': r < .5 ? n(3, i => H(1100, .04, .14, 1, 'bandpass', i * .09)) : T(70, 38, .5, .3); break;
      case 'lost': r < .4 ? [880, 1047, 988, 784].forEach((f, i) => T(f, f * .985, .6, .05, 'triangle', i * .34)) : T(170 + r * 60, 230, .5, .06, 'sawtooth'); break;
      case 'bed': n(4, i => T(1100 + r * 700, 1700 + i * 90, .04, .07, 'sine', i * .06)); break;
      case 'fireplace': n(3 + r * 5 | 0, i => H(1800 + Math.random() * 2600, .02, .3, 2, 'bandpass', Math.random() * .8)); break;
    }
  },
  ui(k) { k ? this.tone(520, 780, .09, .16, 'triangle') : this.tone(360, 420, .05, .1, 'triangle'); },
  voice(v, p = 1) { // animal calls
    if (!this.ctx) return; const [k, f0, set] = v, f = f0 * p, hurt = p > 1.2, now = this.ctx.currentTime; if (k === 'click') { if (now - (this.cried.click ?? -9) < .3) return; this.cried.click = now; return this.snap(hurt ? 2 : 4, hurt ? .5 : .8); }
    // set names the recordings (bear1, bear2 …). Cries of pain are cut short and never pile up.
    if (set && this.buf) { const names = this.sets[set] ||= Object.keys(CLIPS.at).filter(n => n.replace(/\d+$/, '') === set); if (hurt && now - (this.cried[set] ?? -9) < .7) return; this.cried[set] = now; if (this.clip(names, hurt ? .45 : .7, (v[3] || 1) * p ** .5, 0, hurt ? .5 : 9)) return; }
    if (k === 'toot') this.toot();
    else if (k === 'squeak') { this.squeak(f, .16); this.squeak(f * 1.2, .12); }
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
