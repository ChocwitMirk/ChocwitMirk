/* What the Deck?! — sound: recordings from audio-data.js, and small synthesized effects for cards.
   A recording that hasn't loaded falls back to the synthesized sound of the same name, if there is one. */
(function (root) {
  'use strict';
  const W = root.WTD = root.WTD || {};
  W.CLIPS = [];
  let ctx = null;
  const S = W.sound = { on: true, volume: 0.5, music: true, musicVolume: 0.35, crowd: true, played: [] };
  const clips = {}, loops = {}; let bus = null, asked = false, crowdNow = null, crowdAt = -99, wantCrowd = false, early = [];
  S.unlock = () => {
    try {
      if (!ctx) {
        ctx = new (root.AudioContext || root.webkitAudioContext)();
        bus = { fx: ctx.createGain(), music: ctx.createGain(), duck: ctx.createGain(), crowd: ctx.createGain() };
        const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -6; limit.ratio.value = 12; limit.attack.value = 0.003;
        bus.music.connect(bus.duck).connect(limit); bus.fx.connect(limit); bus.crowd.connect(limit); limit.connect(ctx.destination);
        S.apply(); S.load();
      }
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    } catch (e) { /* no audio */ }
  };
  /* Decodes once both the recordings and the first click have arrived. */
  S.load = () => {
    if (!ctx || !W.AUDIO || asked) return;
    asked = true;
    for (const [name, text] of Object.entries(W.AUDIO)) {
      const raw = atob(text), b = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
      ctx.decodeAudioData(b.buffer, a => { clips[name] = a; if (W.LOOPS[name]) S.apply(); const due = early.filter(e => e.name === name && performance.now() - e.at < 2000); early = early.filter(e => e.name !== name); due.forEach(e => e.go()); }, () => { /* keeps the synthesized sound */ });
    }
    W.CLIPS = Object.keys(W.AUDIO); W.AUDIO = {};
  };
  const ease = (param, v, s) => { param.cancelScheduledValues(ctx.currentTime); param.setTargetAtTime(v, ctx.currentTime, s); };
  /* Call after changing a setting. */
  S.apply = () => {
    if (!ctx) return;
    ease(bus.fx.gain, S.on ? S.volume * 1.6 : 0, 0.05); ease(bus.crowd.gain, S.on && S.crowd ? S.volume * 1.4 : 0, 0.1); ease(bus.music.gain, S.music ? S.musicVolume : 0, 0.1);
    loop('music', S.music, bus.music, 1); loop('crowd', S.on && S.crowd && wantCrowd, bus.crowd, 0.3);
  };
  function loop(name, on, to, gain) {
    if (on && !loops[name] && clips[name]) {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = clips[name]; src.loop = true; [src.loopStart, src.loopEnd] = W.LOOPS[name];
      g.gain.value = 0; ease(g.gain, gain, 0.6); src.connect(g).connect(to); src.start(); loops[name] = { src, g };
    } else if (!on && loops[name]) { const l = loops[name]; delete loops[name]; ease(l.g.gain, 0, 0.2); l.src.stop(ctx.currentTime + 1.2); }
  }
  S.playing = () => Object.keys(loops);
  /* The background murmur runs only during a match. */
  S.scene = inMatch => { wantCrowd = inMatch; if (crowdNow) { hush(crowdNow); crowdNow = null; } S.apply(); };
  /* The first click both starts the audio and may start a match, so its opening sounds wait for loading. */
  const loading = name => S.on && ctx && asked && !clips[name] && W.CLIPS.includes(name);
  const hush = v => { ease(v.g.gain, 0, 0.12); v.src.stop(ctx.currentTime + 0.8); };
  function clip(name, to) {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = clips[name]; src.connect(g).connect(to); src.start();
    S.played.push(name); if (S.played.length > 200) S.played.shift();
    return { src, g };
  }
  /* One crowd reaction at a time. Small ones are skipped if the crowd has just reacted; big moments cut in. */
  S.react = (name, big) => {
    if (big && loading(name)) { early.push({ name, at: performance.now(), go: () => S.react(name, big) }); return; }
    if (!S.on || !S.crowd || !ctx || ctx.state !== 'running' || !clips[name] || !big && ctx.currentTime - crowdAt < 6) return;
    if (crowdNow) hush(crowdNow);
    crowdAt = ctx.currentTime; crowdNow = clip(name, bus.crowd);
  };
  const LOUD = { intro: 1.6, win: 3.2, party: 5.6, lose: 1.4, legend: 2.6 };
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  /* [start, seconds, from Hz, to Hz, wave, gain]; Hz 0 means noise. */
  const FX = {
    play: [[0, 0.07, 0, 0, '', 0.5], [0, 0.08, 220, 130, 'triangle', 0.5]],
    draw: [[0, 0.06, 0, 0, '', 0.25]],
    turn: [[0, 0.1, 520, 520, 'triangle', 0.35], [0.09, 0.14, 780, 780, 'triangle', 0.35]],
    power: [[0, 0.22, 260, 900, 'sawtooth', 0.16]],
    defend: [[0, 0.25, 900, 420, 'square', 0.12]],
    hit: [[0, 0.22, 300, 90, 'square', 0.18]],
    boom: [[0, 0.7, 0, 0, '', 1], [0, 0.6, 130, 32, 'sine', 1]],
    tick: [[0, 0.03, 1300, 1100, 'square', 0.1]],
    box: [[0, 0.09, 600, 600, 'triangle', 0.3], [0.08, 0.09, 800, 800, 'triangle', 0.3], [0.16, 0.16, 1000, 1000, 'triangle', 0.3]],
    last: [[0, 0.1, 880, 880, 'square', 0.14], [0.12, 0.2, 1175, 1175, 'square', 0.14]],
    warp: [[0, 0.7, 1200, 80, 'sawtooth', 0.14], [0, 0.7, 80, 1000, 'sine', 0.3]],
    win: [[0, 0.14, 523, 523, 'triangle', 0.4], [0.13, 0.14, 659, 659, 'triangle', 0.4], [0.26, 0.14, 784, 784, 'triangle', 0.4], [0.39, 0.5, 1047, 1047, 'triangle', 0.45]],
    lose: [[0, 0.25, 392, 370, 'triangle', 0.35], [0.24, 0.5, 294, 220, 'triangle', 0.35]],
  };
  S.play = name => {
    if (LOUD[name] && loading(name)) { early.push({ name, at: performance.now(), go: () => S.play(name) }); return; }
    if (!S.on || !ctx || ctx.state !== 'running') return;
    if (LOUD[name]) { ease(bus.duck.gain, 0.25, 0.08); bus.duck.gain.setTargetAtTime(1, ctx.currentTime + LOUD[name], 0.5); }
    if (clips[name]) { clip(name, bus.fx); return; }
    for (const [at, dur, a, b, wave, gain] of FX[name] || []) {
      const t = ctx.currentTime + at, g = ctx.createGain();
      let src;
      if (a) { src = ctx.createOscillator(); src.type = wave; src.frequency.setValueAtTime(a, t); src.frequency.exponentialRampToValueAtTime(b, t + dur); }
      else {
        const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        src = ctx.createBufferSource(); src.buffer = buf;
      }
      g.gain.setValueAtTime(gain * 0.62, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      src.connect(g).connect(bus.fx); src.start(t); src.stop(t + dur);
    }
  };
})(globalThis);
