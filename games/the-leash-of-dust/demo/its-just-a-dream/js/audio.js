// All sound is synthesised: no samples.
let C, out, wet, nb, listener; const layers = {};
export const S = { on: false };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function init(vol = .8) {
  if (C) { C.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; C = new AC(); S.ctx = C; S.on = true;
  out = C.createGain(); out.gain.value = vol; const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; out.connect(comp).connect(C.destination);
  nb = C.createBuffer(1, C.sampleRate * 3, C.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = C.createBuffer(2, C.sampleRate * 2.6, C.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; lp += (Math.random() * 2 - 1 - lp) * (.5 - .42 * t); q[i] = lp * Math.pow(1 - t, 3.2); } }
  const cv = C.createConvolver(); cv.buffer = ir; wet = C.createGain(); wet.gain.value = .5; wet.connect(cv).connect(out); listener = C.listener;
  // beds
  layer('room', g => { noise(g, 'lowpass', 260, .7, .5); noise(g, 'bandpass', 900, .4, .05); });
  layer('buzz', g => { const f = filt('bandpass', 1900, 1.2), f2 = filt('lowpass', 420, 1); const a = osc('sawtooth', 100, f), b = osc('square', 100.7, f2); const q = gain(.13), p = gain(.10); f.connect(q).connect(g); f2.connect(p).connect(g); });
  layer('drone', g => { const f = filt('lowpass', 190, 4), l = C.createOscillator(), lg = gain(90); l.frequency.value = .06; l.connect(lg).connect(f.frequency); l.start(); for (const h of [41.2, 43.7, 61.9, 82.9]) osc('sawtooth', h, f); const q = gain(.3); f.connect(q).connect(g); noise(g, 'bandpass', 140, 3, .5); });
  layer('high', g => { const q = gain(.05); for (const h of [1244, 1319, 1396, 1865]) { const o = C.createOscillator(), a = gain(.3), l = C.createOscillator(), lg = gain(.3); o.frequency.value = h; l.frequency.value = .05 + h % 7 * .021; l.connect(lg).connect(a.gain); o.connect(a).connect(q); o.start(); l.start(); } q.connect(g); q.connect(wet); });
  layer('breath', g => { const f = filt('bandpass', 700, 1.3), s = src(f), a = gain(0), l = C.createOscillator(), lg = gain(.5); l.frequency.value = .33; l.connect(lg).connect(a.gain); l.start(); f.connect(a).connect(g); });
  layer('static', g => { const p = pan(0, 0, 0); layers.staticPan = p; noise(p, 'highpass', 1500, .5, .25); p.connect(g); });
}
const gain = v => { const g = C.createGain(); g.gain.value = v; return g; };
const filt = (t, f, q = 1) => { const n = C.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n; };
const osc = (t, f, to) => { const o = C.createOscillator(); o.type = t; o.frequency.value = f; o.connect(to); o.start(); return o; };
const src = to => { const s = C.createBufferSource(); s.buffer = nb; s.loop = true; s.loopStart = Math.random(); s.connect(to); s.start(0, Math.random() * 2); return s; };
const noise = (to, t, f, q, v) => { const a = filt(t, f, q), g = gain(v); src(a); a.connect(g).connect(to); return a; };
const layer = (k, fn) => { const g = gain(0); fn(g); g.connect(out); layers[k] = g; };
export const mix = (o, t = 1.5) => { if (C) for (const k in o) layers[k].gain.setTargetAtTime(o[k], C.currentTime, t / 3); };
export const volume = v => { if (C) out.gain.setTargetAtTime(v, C.currentTime, .05); };
export const suspend = b => { if (C) b ? C.suspend() : C.resume(); };
function pan(x, y, z) { const p = C.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.6; p.rolloffFactor = 1.3; setPos(p, x, y, z); return p; }
const setPos = (p, x, y, z) => { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); };
export function ear(p, f) { if (!C) return; if (listener.positionX) { listener.positionX.value = p.x; listener.positionY.value = p.y; listener.positionZ.value = p.z; listener.forwardX.value = f.x; listener.forwardY.value = f.y; listener.forwardZ.value = f.z; } else { listener.setPosition(p.x, p.y, p.z); listener.setOrientation(f.x, f.y, f.z, 0, 1, 0); } }
export const staticAt = (x, y, z) => { if (C) setPos(layers.staticPan, x, y, z); };
// envelope helper: node -> gain env -> (pan) -> out + reverb
function env(v, a, d, at, send = .5, dl = 0) { const t = C.currentTime + dl, g = gain(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); let e = g; if (at) { const p = pan(...at); g.connect(p); e = p; } e.connect(out); if (send) { const s = gain(send); e.connect(s).connect(wet); } return { g, t, end: t + a + d + .05 }; }
function burst(v, a, d, type, f, q, at, send, dl = 0, f1) { const e = env(v, a, d, at, send, dl), fl = filt(type, f, q); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, e.end); const s = C.createBufferSource(); s.buffer = nb; s.connect(fl).connect(e.g); s.start(e.t, Math.random() * 2, a + d + .1); }
function tone(type, f, v, a, d, at, send, dl = 0, f1, lp) { const e = env(v, a, d, at, send, dl), o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, e.t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, e.end); if (lp) { const l = filt('lowpass', lp, 1); o.connect(l).connect(e.g); } else o.connect(e.g); o.start(e.t); o.stop(e.end); }
const R = (a, b) => a + Math.random() * (b - a);
const fx = {
  step(soft, run) { const v = run ? .17 : .1; burst(v, .004, .09, 'lowpass', soft ? 380 : 900, 1, null, soft ? .15 : .5); if (!soft) burst(v * .3, .01, .05, 'bandpass', R(2200, 2900), 5, null, .4, .03); },
  take() { [523, 659, 784].forEach((f, i) => tone('triangle', f, .09, .01, .7, null, .8, i * .09)); }, takeBad() { [523, 622, 740].forEach((f, i) => tone('triangle', f * (1 - i * .03), .09, .02, 1.4, null, 1, i * .13, f * .8)); },
  place() { burst(.2, .01, .16, 'lowpass', 300, 1, null, .4); tone('sine', 196, .12, .02, 1.4, null, .8, .1); },
  creak(at, v = .16) { let t = 0; for (let i = 0; i < 15; i++) { t += R(.03, .1); tone('sawtooth', R(120, 190) + i * 9, v * R(.3, 1), .005, R(.03, .09), at, .7, t, undefined, 1500); } burst(v * .8, .01, .1, 'lowpass', 700, 1, at, .6); },
  locked(at) { for (const t of [0, .13]) burst(.3, .003, .06, 'bandpass', 900, 2, at, .5, t); },
  slam(at) { burst(.9, .003, .5, 'lowpass', 420, 1, at, 1); tone('sine', 72, .8, .003, .5, at, .9, 0, 34); },
  off() { tone('square', 100, .16, .002, .25, null, .8, 0, 24, 700); burst(.3, .002, .09, 'bandpass', 2400, 1, null, .8); tone('sine', 55, .4, .01, 1.2, null, .6, 0, 28); }, on() { burst(.12, .002, .05, 'bandpass', 3200, 4, null, .6); burst(.1, .002, .04, 'bandpass', 3000, 4, null, .6, .09); },
  tick(at) { burst(.05, .001, .03, 'bandpass', 3400, 6, at, .5); }, zap() { burst(.05, .001, .04, 'bandpass', R(2000, 5000), 3, null, .7); },
  chime(sour) { [659, 523, 587, 392].forEach((f, i) => { const k = sour ? f * (1 - i * .035) * .94 : f; tone('sine', k, .13, .01, 1.6, null, .9, i * .5, sour ? k * .96 : 0); tone('sine', k * 2.01, .03, .01, 1, null, .9, i * .5); }); },
  squeak(at) { tone('sine', R(900, 1300), .20, .01, .07, at, .8, 0, R(1500, 1900)); burst(.4, .003, .07, 'lowpass', 330, 1, at, .7); },
  rustle(at) { for (let i = 0; i < 5; i++) burst(R(.05, .14), .004, R(.03, .1), 'highpass', R(2500, 5000), 1, at, .5, i * R(.04, .09)); },
  sting(v = 1) { for (const f of [233, 247, 311, 466, 494, 659, 698, 932]) tone('sawtooth', f, .11 * v, .02, 1.7, null, 1, R(0, .03), f * R(.93, 1.08), 3600); burst(.5 * v, .003, .9, 'bandpass', 1400, .6, null, 1, 0, 300); tone('sine', 62, .9 * v, .004, 1.5, null, .5, 0, 28); },
  swell() { for (const f of [110, 116.5, 233, 246]) tone('sawtooth', f, .07, 2.4, .5, null, 1, 0, f * 1.06, 1500); burst(.2, 2.4, .3, 'bandpass', 500, 1, null, 1, 0, 2600); },
  heart() { tone('sine', 58, .5, .01, .16, null, .1, 0, 38); tone('sine', 52, .36, .01, .18, null, .1, .24, 34); },
  boom() { tone('sine', 48, .8, .02, 3, null, 1, 0, 24); burst(.25, .02, 2.2, 'lowpass', 200, 1, null, 1); },
  bird() { const f = R(2600, 3900), at = [R(4, 24), 2, -4]; for (let i = 0; i < 2 + Math.random() * 4; i++) tone('sine', f * R(.9, 1.1), .05, .01, .07, at, .6, i * .13, f * R(1.05, 1.35)); },
  whisper(at) { for (let i = 0; i < 7; i++) { const t = i * R(.1, .17); burst(.35, .03, .1, 'bandpass', R(900, 1500), 5, at, .8, t); burst(.2, .03, .08, 'bandpass', R(2400, 3300), 6, at, .8, t); } },
  far() { [() => fx.slam([R(-9, 30), 1, R(-9, 25)].map((v, i) => i === 1 ? 1 : v * 1.5)), () => { const at = [R(0, 25), 1, R(0, 20)]; for (let i = 0; i < 6; i++) tone('sine', 1500 + i % 2 * 260, .12, .03, .2, at, 1, i * .28, 1700); }, () => tone('sine', R(70, 110), .3, .6, 2.6, [R(0, 25), 1, R(0, 20)], 1, 0, 60)][Math.random() * 3 | 0](); },
};
export const play = (k, ...a) => { if (C && C.state === 'running') try { fx[k](...a); } catch (e) { console.warn(k, e); } };
// ---------- Nana's humming: an old waltz of our own, sung through closed lips ----------
const TUNE = [[69, 2], [72, 1], [71, 2], [69, 1], [67, 2], [64, 1], [69, 3], [69, 2], [72, 1], [74, 2], [72, 1], [71, 3], [0, 1.5], [76, 2], [74, 1], [72, 2], [71, 1], [69, 2], [67, 1], [64, 3], [65, 2], [69, 1], [68, 2], [71, 1], [69, 4], [0, 3]];
let hum = null;
export function humAt(x, y, z, o = {}) {
  if (!C) return; if (!hum) { const p = pan(x, y, z); p.refDistance = 3; p.rolloffFactor = 1.0; const g = gain(0); g.connect(p); p.connect(out); const s = gain(.7); p.connect(s).connect(wet); hum = { p, g, i: 0, next: 0 }; }
  setPos(hum.p, x, y, z); hum.g.gain.setTargetAtTime(o.v ?? .5, C.currentTime, .4); hum.det = o.det || 0; hum.rate = o.rate || .46; hum.on = (o.v ?? .5) > 0;
}
export const humStop = (t = .3) => { if (hum) { hum.g.gain.setTargetAtTime(0, C.currentTime, t); hum.on = false; } };
export function update() {
  if (!C || !hum || !hum.on || C.state !== 'running') return; const t = C.currentTime; if (hum.next < t) hum.next = t + .05; if (hum.next > t + .25) return;
  const [m, d] = TUNE[hum.i++ % TUNE.length], L = d * hum.rate; if (m) { const f = 440 * Math.pow(2, (m - 69 - 5 + hum.det * R(-1, .6)) / 12), g = gain(0), s = hum.next; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.55, s + .09); g.gain.setValueAtTime(.5, s + L * .75); g.gain.linearRampToValueAtTime(0, s + L * 1.05);
    const a = filt('lowpass', 520, 2), b = filt('peaking', 270, 1.5); b.gain.value = 8; const v = C.createOscillator(), vg = gain(f * .014); v.frequency.value = 5.1; v.connect(vg); for (const [ty, k, w] of [['sawtooth', 1, .4], ['triangle', 1.004, .6]]) { const o = C.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f * .97, s); o.frequency.linearRampToValueAtTime(f * k, s + .12); if (hum.det) o.frequency.linearRampToValueAtTime(f * k * (1 - hum.det * .03), s + L); vg.connect(o.frequency); const q = gain(w); o.connect(q).connect(a); o.start(s); o.stop(s + L * 1.1); } v.start(s); v.stop(s + L * 1.1); a.connect(b).connect(g).connect(hum.g); }
  hum.next += L;
}
