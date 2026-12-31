/** Synthesised jet engine, air rush and one-shot effects (WebAudio, no assets). */
export class EngineAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = true;
    this.beat = 0;       // smoothed bass level 0..1 (drives the audio-reactive visuals)
    this._bassAvg = 0;
    // for the Neon City: 64 frequency bands 0..1, bass / treble levels, snare pulse
    this.bands = new Float32Array(64);
    this._lo = new Float32Array(64).fill(0.5); this._hi = new Float32Array(64).fill(0.5);
    this.bass = 0; this.treble = 0; this.snare = 0; this._hiAvg = 0; this.live = false;
  }

  /** Looping soundtrack through an analyser so the world can pulse with the bass. */
  _startMusic() {
    if (this.music || !this.ctx) return;
    const el = new Audio(window.RAVEWAVE_MUSIC || 'audio/soundtrack.mp3');
    el.loop = true;
    el.preload = 'auto';
    this.music = el;
    try {
      const src = this.ctx.createMediaElementSource(el);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicOn ? 0.5 : 0;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.6;
      this._fft = new Uint8Array(this.analyser.frequencyBinCount);
      src.connect(this.musicGain);
      this.musicGain.connect(this.analyser);
      this.musicGain.connect(this.master);
    } catch { /* plays without the analyser */ }
    el.play().catch(() => { /* blocked until the next click; retried in update */ });
  }

  /** N key: soundtrack on/off (engine and effects keep playing). */
  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.musicGain) this.musicGain.gain.setTargetAtTime(this.musicOn ? 0.5 : 0, this.ctx.currentTime, 0.1);
    return this.musicOn;
  }

  _updateBeat() {
    if (!this.analyser || !this.musicOn || this.muted || !this.music || this.music.paused) { this.beat *= 0.9; this.snare *= 0.9; this.live = false; return; }
    this.analyser.getByteFrequencyData(this._fft);
    this._updateBands();
    // bins 1–6 ≈ 90–560 Hz at 48 kHz / 512: kick + bass
    let b = 0;
    for (let i = 1; i <= 6; i++) b += this._fft[i];
    b /= 6 * 255;
    this._bassAvg += (b - this._bassAvg) * 0.02;
    const punch = Math.max(0, b - this._bassAvg * 0.95) * 2.2;
    const target = Math.min(1, punch);
    this.beat = target > this.beat ? target : this.beat * 0.88;
  }

  _updateBands() {
    const F = this._fft, avg = (a, z) => { let s = 0; for (let i = a; i < z; i++) s += F[i]; return s / (z - a) / 255; };
    this.live = true;
    let lo = 1;
    for (let b = 0; b < 64; b++) {
      const hi = Math.max(lo + 1, Math.round(Math.pow(190, (b + 1) / 64)));
      const v = avg(Math.min(lo, 189), Math.min(hi, 190));
      // each band is measured against its own recent quiet and loud, so all of them really move
      this._lo[b] += (v - this._lo[b]) * (v < this._lo[b] ? 0.3 : 0.003);
      this._hi[b] += (v - this._hi[b]) * (v > this._hi[b] ? 0.4 : 0.004);
      this.bands[b] = Math.pow(Math.min(1, Math.max(0, (v - this._lo[b]) / Math.max(0.12, this._hi[b] - this._lo[b]))), 2.2);
      if (hi <= 190) lo = Math.max(1, Math.round(Math.pow(190, (b + 1) / 64)));
    }
    const lvl = (a, z) => { let s = 0; for (let i = a; i < z; i++) s += this.bands[i]; return s / (z - a); };
    this.bass = lvl(0, 16); this.treble = lvl(44, 64);
    const hiB = avg(18, 60);
    this._hiAvg += (hiB - this._hiAvg) * 0.03;
    const hit = Math.min(1, Math.max(0, hiB - this._hiAvg * 1.05) * 4);
    this.snare = hit > this.snare ? hit : this.snare * 0.86;
  }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(ctx.destination);
    this._startMusic();

    // engine: two detuned saws through a resonant lowpass
    this.engGain = ctx.createGain();
    this.engGain.gain.value = 0.0;
    this.engFilter = ctx.createBiquadFilter();
    this.engFilter.type = 'lowpass';
    this.engFilter.Q.value = 6;
    this.osc1 = ctx.createOscillator(); this.osc1.type = 'sawtooth';
    this.osc2 = ctx.createOscillator(); this.osc2.type = 'square';
    this.osc1.connect(this.engFilter); this.osc2.connect(this.engFilter);
    this.engFilter.connect(this.engGain);
    this.engGain.connect(this.master);
    this.osc1.start(); this.osc2.start();

    // water hiss: looping noise through a bandpass
    this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf; n.loop = true;
    this.hissFilter = ctx.createBiquadFilter();
    this.hissFilter.type = 'bandpass';
    this.hissFilter.Q.value = 0.7;
    this.hissGain = ctx.createGain();
    this.hissGain.gain.value = 0;
    n.connect(this.hissFilter); this.hissFilter.connect(this.hissGain); this.hissGain.connect(this.master);
    n.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  update(ph) {
    if (!this.ctx) return;
    this._updateBeat();
    if (this.music && this.music.paused && this.musicOn && !this._retry) {
      this._retry = true;
      this.music.play().catch(() => {}).finally(() => { this._retry = false; });
    }
    const t = this.ctx.currentTime;
    const spd = Math.abs(ph.speedF);
    const thr = Math.max(0, ph.throttle);
    const boost = ph.boosting || ph.turbo > 0;
    const air = ph.airborne ? 1.25 : 1;
    // jet turbine: a high whine over a low hum, spooling with speed
    const f = (150 + spd * 6.5 + thr * 60 + (boost ? 110 : 0)) * air;
    this.osc1.frequency.setTargetAtTime(f, t, 0.08);
    this.osc2.frequency.setTargetAtTime(f * 0.25 * 1.01, t, 0.12);
    this.engFilter.frequency.setTargetAtTime(260 + thr * 1300 + spd * 25 + (boost ? 900 : 0), t, 0.1);
    this.engGain.gain.setTargetAtTime(ph.dead ? 0 : 0.06 + thr * 0.05, t, 0.1);
    const wet = ph.dead ? 0 : 0.3 + Math.min(1, spd / 30) * 0.9 + (boost ? 0.4 : 0);   // rushing air
    this.hissFilter.frequency.setTargetAtTime(420 + spd * 38 + (boost ? 500 : 0), t, 0.1);
    this.hissGain.gain.setTargetAtTime(wet * 0.22 + (ph.drifting ? 0.15 : 0), t, 0.08);
  }

  _noiseBurst(dur, freq, gain, q = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  splash(k = 0.5) { this._noiseBurst(0.35 + k * 0.5, 900 + k * 1500, 0.25 + k * 0.3); }
  crash(k = 0.5) { this._noiseBurst(0.4, 500, 0.5 * k + 0.2, 4); }
  explode() { this._noiseBurst(1.8, 300, 0.9, 2); }

  _tone(type, f0, f1, dur, gain, delay = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  /** One machine-gun round: a noise crack plus a low thump; gets brighter as it heats. */
  gunshot(heat = 0) {
    if (!this.ctx) return;
    this._noiseBurst(0.07, 2600 + heat * 2500, 0.16, 1.5);
    this._tone('square', 140 + heat * 60, 55, 0.06, 0.06);
  }

  overheat() {
    this._noiseBurst(0.6, 5000, 0.12, 0.5);
    this._tone('sawtooth', 900, 200, 0.4, 0.05);
  }

  /** Rounds bouncing off a bomb's shell. */
  ping() { this._tone('triangle', 2400 + Math.random() * 600, 1800, 0.05, 0.035); }

  /** Arpeggio when a bomb appears. */
  bombSpawn() {
    [0, 0.07, 0.14].forEach((d, i) => this._tone('square', 330 * [1, 1.26, 1.5][i], 330 * [1, 1.26, 1.5][i], 0.07, 0.035, d));
  }

  /** Proximity beep, higher and louder as a bomb closes in. */
  bombBeep(urgency = 0) { this._tone('square', 700 + urgency * 900, 700 + urgency * 900, 0.05, 0.025 + urgency * 0.05); }

  /** Shot down (bright pop) or hit the boat (heavy blast). */
  bombPop(onBoat) {
    if (onBoat) { this.explode(); this._tone('sawtooth', 160, 30, 0.7, 0.18); }
    else {
      this._noiseBurst(0.5, 1800, 0.45, 1.2);
      this._tone('square', 880, 1760, 0.12, 0.06);
      this._tone('square', 1320, 2640, 0.12, 0.05, 0.06);
    }
  }

  /** Gate passed. */
  checkpoint(lap = false) {
    this._tone('triangle', 660, 660, 0.09, 0.07);
    this._tone('triangle', 990, 990, lap ? 0.3 : 0.12, 0.07, 0.08);
    if (lap) this._tone('triangle', 1320, 1320, 0.35, 0.06, 0.18);
  }

  /** Dolphin chatter: a few quick rising/falling sine whistles. */
  chirp(k = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + i * 0.13 + Math.random() * 0.05;
      const o = ctx.createOscillator();
      o.type = 'sine';
      const f0 = 2400 + Math.random() * 1600;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f0 * (Math.random() < 0.5 ? 1.7 : 0.6), t + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05 * k, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 0.13);
    }
  }

  turbo() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(880, t + 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + 0.5);
  }
}
