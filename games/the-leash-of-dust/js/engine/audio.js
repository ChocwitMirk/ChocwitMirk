// Gunshot, barks and footsteps are recordings (audio/). Everything else is synthesised. Built on It's Just a Dream's audio (layers, envelopes, reverb).
let C, out, wet, nb, listener; const layers = {};
export const S = { on: false };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function init(vol = .8) {
  if (C) { C.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; C = new AC(); S.ctx = C; S.on = true;
  out = C.createGain(); out.gain.value = vol; const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; out.connect(comp).connect(C.destination);
  nb = C.createBuffer(1, C.sampleRate * 3, C.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = C.createBuffer(2, C.sampleRate * 2.6, C.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; lp += (Math.random() * 2 - 1 - lp) * (.5 - .42 * t); q[i] = lp * Math.pow(1 - t, 3.2); } }
  const cv = C.createConvolver(); cv.buffer = ir; wet = C.createGain(); wet.gain.value = .5; wet.connect(cv).connect(out); listener = C.listener;
  S.ready = loadRec();
  // beds
  layer('fire', g => { const p = pan(0, 0, 0); layers.firePan = p; noise(p, 'lowpass', 320, .6, .5); noise(p, 'bandpass', 1800, .5, .05); p.connect(g); });
  layer('crowd', g => { for (const [f, l] of [[420, .9], [640, 1.7], [900, 2.6], [1250, .5]]) { const b = filt('bandpass', f, 5), a = gain(.4), o = C.createOscillator(), og = gain(.35), o2 = C.createOscillator(), og2 = gain(.25); o.frequency.value = l; o2.frequency.value = l * 2.7 + .3; o.connect(og).connect(a.gain); o2.connect(og2).connect(a.gain); o.start(); o2.start(); src(b); b.connect(a).connect(g); } g.connect(wet); });
  layer('steam', g => { const p = pan(0, 0, 0); layers.steamPan = p; noise(p, 'highpass', 2600, .5, .5); p.connect(g); });
  layer('rotor', g => { const p = pan(0, 0, 0); layers.rotorPan = p; const f = filt('bandpass', 620, 1.1); for (const h of [148, 149.6, 223, 299]) osc('sawtooth', h, f); f.connect(p); noise(p, 'bandpass', 1500, .9, .12); p.connect(g); });
  layer('wind', g => { const f = filt('bandpass', 420, .7), a = gain(.6), l = C.createOscillator(), lg = gain(180); l.frequency.value = .07; l.connect(lg).connect(f.frequency); l.start(); src(f); f.connect(a).connect(g); g.connect(wet); });
  layer('water', g => { const p = pan(0, 0, 0); layers.waterPan = p; noise(p, 'bandpass', 2300, .5, .5); noise(p, 'lowpass', 500, .5, .2); p.connect(g); });
  layer('ring', g => { for (const f of [3920, 3936, 7840]) osc('sine', f, g); });
  layer('bond', g => { for (const [f, v] of [[110, .5], [164.8, .35], [220, .25], [329.6, .12], [440.6, .08]]) { const a = gain(v), l = C.createOscillator(), lg = gain(v * .5); l.frequency.value = .05 + f % 7 * .013; l.connect(lg).connect(a.gain); l.start(); osc('sine', f, a); osc('triangle', f * 1.003, a); a.connect(g); } g.connect(wet); });
  layer('hum', g => { for (const [f, v] of [[55, .5], [82.4, .4], [110.3, .3], [165, .16], [247.2, .08]]) { const a = gain(v), l = C.createOscillator(), lg = gain(v * .6); l.frequency.value = .031 + f % 5 * .017; l.connect(lg).connect(a.gain); l.start(); osc('sine', f, a); a.connect(g); } g.connect(wet); });
  layer('radio', g => { const p = pan(0, 0, 0); layers.radioPan = p; const f = filt('bandpass', 1700, .8); layers.radioF = f; src(f); const q = gain(.6); f.connect(q).connect(p); p.connect(g); });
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
export const placeLayer = (k, x, y, z) => { if (C && layers[k + 'Pan']) setPos(layers[k + 'Pan'], x, y, z); };
export const tune = v => { if (C) layers.radioF.frequency.setTargetAtTime(500 + v * 3200, C.currentTime, .05); };
export const staticAt = (x, y, z) => { if (C) setPos(layers.staticPan, x, y, z); };
// envelope helper: node -> gain env -> (pan) -> out + reverb
function env(v, a, d, at, send = .5, dl = 0) { const t = C.currentTime + dl, g = gain(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); let e = g; if (at) { const p = pan(...at); g.connect(p); e = p; } e.connect(out); if (send) { const s = gain(send); e.connect(s).connect(wet); } return { g, t, end: t + a + d + .05 }; }
function burst(v, a, d, type, f, q, at, send, dl = 0, f1) { const e = env(v, a, d, at, send, dl), fl = filt(type, f, q); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, e.end); const s = C.createBufferSource(); s.buffer = nb; s.connect(fl).connect(e.g); s.start(e.t, Math.random() * 2, a + d + .1); }
function tone(type, f, v, a, d, at, send, dl = 0, f1, lp) { const e = env(v, a, d, at, send, dl), o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, e.t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, e.end); if (lp) { const l = filt('lowpass', lp, 1); o.connect(l).connect(e.g); } else o.connect(e.g); o.start(e.t); o.stop(e.end); }
const R = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
// ---------- recorded sounds ----------
// Each file in audio/ holds several takes of one sound; cuts are [start, length] in seconds, beats when each bark in a take sounds. Until a file has loaded, or if it cannot load, the synthesised version plays instead.
const REC = {
  grit: { file: 'steps-gravel', cuts: [[0.0, 0.42], [0.45, 0.42], [0.9, 0.42], [1.35, 0.42], [1.8, 0.42], [2.25, 0.42], [2.7, 0.42], [3.15, 0.42], [3.6, 0.42], [4.05, 0.42]] },
  hall: { file: 'steps-hallway', cuts: [[0.0, 0.44], [0.47, 0.44], [0.94, 0.44], [1.41, 0.44], [1.88, 0.44], [2.35, 0.44], [2.82, 0.44], [3.29, 0.44], [3.76, 0.44], [4.23, 0.44]] },
  bark: { file: 'barks', cuts: [[0.0, 0.59], [0.62, 0.33], [0.98, 0.33], [1.34, 0.35], [1.72, 0.29], [2.04, 0.67], [2.74, 0.67], [3.44, 0.55]], beats: [[0.06, 0.385], [0.065], [0.065], [0.07], [0.055], [0.055, 0.36], [0.05, 0.415], [0.06, 0.345]] },
  kyra: { file: 'bark-kyra', cuts: [[0.0, 1.45], [1.48, 1.45], [2.96, 1.45], [4.44, 1.45], [5.92, 1.45]], beats: [[0.04], [0.04, 0.28], [0.035, 0.37], [0.04, 0.295], [0.025]] },
  far: { file: 'barks-distant', cuts: [[0.0, 1.69]] },
  big: { file: 'barks-big-dog', cuts: [[0.0, 2.29], [2.32, 1.74]] },
  shot: { file: 'gunshot', cuts: [[0.0, 1.5], [1.53, 1.02]] },
};
for (const k in REC) REC[k].raw = fetch(new URL(`../../audio/${REC[k].file}.wav`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
const loadRec = () => Promise.all(Object.values(REC).map(async r => { try { const b = await r.raw; if (b) r.buf = await C.decodeAudioData(b); } catch (e) { console.warn('sound', r.file, e); } }));
// plays one take, never the same one twice running; which: only these takes. Gives back the beats, or false if the recording is not there.
function rec(k, v, at, { send = .4, rate = 1, dl = 0, lp = 0, which } = {}) {
  const r = REC[k]; if (!r.buf) return false; const n = which || r.cuts.map((_, i) => i); let i = pick(n); if (n.length > 1) while (i === r.last) i = pick(n); r.last = i;
  const [a, d] = r.cuts[i], s = C.createBufferSource(), g = gain(v); s.buffer = r.buf; s.playbackRate.value = rate; if (lp) s.connect(filt('lowpass', lp, .5)).connect(g); else s.connect(g); let e = g; if (at) { e = pan(...at); g.connect(e); } e.connect(out); if (send) e.connect(gain(send)).connect(wet); s.start(C.currentTime + dl, a, d); return r.beats?.[i].map(b => b / rate) || [0];
}
const G = { grit: 1, stone: 1, wood: 1, wet: .5, bark: .9, kyra: .9, far: 1, big: .75, shot: .62 }; // loudness of each recording in the mix
const away = at => at ? Math.hypot(at[0] - S.ear[0], at[2] - S.ear[2]) : 0;
const fx = {
  step(kind, run, at) { const v = (run ? .2 : .12), rate = R(.94, 1.06) * (run ? 1.06 : 1); if (kind === 'grit' && rec('grit', v * G.grit, at, { rate, send: .35 })) return; if (kind === 'stone' && rec('hall', v * G.stone, at, { rate, send: .12 })) return; if (kind === 'wood' && rec('hall', v * G.wood, at, { rate: rate * .92, send: .06, lp: 2600 })) { if (Math.random() < .06) tone('sawtooth', R(210, 280), .02, .03, .16, at, .3, .05, R(170, 330), 1200); return; } if (kind === 'wet') rec('grit', v * G.wet, at, { rate, send: .35 }); if (kind === 'wet') { burst(v, .004, .1, 'lowpass', 700, 1, at, .5); burst(v * .5, .01, .13, 'bandpass', R(1300, 2300), 2.5, at, .5, .03, 700); } else if (kind === 'wood') { burst(v, .003, .08, 'lowpass', 420, 2, at, .12); tone('sine', R(88, 104), v * .8, .003, .08, at, .1, 0, 60); if (Math.random() < .06) tone('sawtooth', R(210, 280), .02, .03, .16, at, .3, .05, R(170, 330), 1200); } else if (kind === 'water') { burst(v, .03, .28, 'bandpass', R(500, 900), 1.4, at, .8, 0, 1700); } else burst(v * .8, .004, .09, 'lowpass', 330, 1, at, .1); },
  paw(kind, at) { burst(.10, .002, .03, 'bandpass', kind === 'wood' ? R(2300, 3000) : R(1700, 2400), 4, at, .25); burst(.09, .003, .05, 'lowpass', 420, 1, at, .2); },
  bark(at, v = 1, k = 1, who) { const d = away(at), big = k < .9, got = who === 'Kyra' ? rec('kyra', v * G.kyra, at, { send: .15, rate: R(.98, 1.02) }) : big && d > 5 ? rec('big', v * G.big, at, { send: .5 }) : d > 9 ? rec('far', v * G.far, at, { send: .7, rate: k }) : rec('bark', v * G.bark, at, { send: .45, rate: k * R(.97, 1.03) }); if (got) return got; for (const [t, m] of pick([[[0, 1]], [[0, 1], [.24, .92]]])) { tone('sawtooth', 390 * k * m, .5 * v, .008, .13, at, .9, t, 190 * k, 1500); tone('square', 205 * k * m, .3 * v, .008, .15, at, .9, t, 118 * k, 900); burst(.6 * v, .005, .10, 'bandpass', 950 * k, 1.4, at, .9, t, 480); } },
  whine(at, v = 1) { const f = R(620, 760); tone('sine', f, .11 * v, .08, .36, at, .6, 0, f * 1.35); tone('triangle', f * 1.35, .07 * v, .05, .3, at, .6, .3, f * .9); },
  yelp(at) { tone('sawtooth', 980, .4, .006, .2, at, 1, 0, 430, 2600); tone('sine', 1300, .25, .006, .2, at, 1, .02, 520); },
  pant(at) { burst(.10, .05, .11, 'bandpass', 1500, 1.1, at, .1); burst(.07, .05, .12, 'bandpass', 1000, 1.1, at, .1, .2); }, sniff(at) { for (let i = 0; i < 3; i++) burst(.16, .02, .06, 'bandpass', 2300 + i * 150, 1.3, at, .15, i * .13); },
  sigh(at) { burst(.16, .12, .6, 'bandpass', 700, .9, at, .2, 0, 380); }, lap(at) { burst(.13, .01, .05, 'bandpass', R(700, 1200), 3, at, .1); },
  pet() { burst(.05, .1, .22, 'bandpass', 3200, .6, null, .05); }, cloth() { burst(.09, .05, .2, 'bandpass', 1500, .5, null, .1); },
  take() { burst(.12, .01, .08, 'bandpass', 2600, 2, null, .4); burst(.08, .01, .1, 'lowpass', 500, 1, null, .2, .05); }, chain() { for (let i = 0; i < 6; i++) tone('sine', R(3200, 5600), .035, .001, R(.05, .2), null, .7, i * R(.03, .06)); }, paper() { for (let i = 0; i < 4; i++) burst(R(.04, .1), .01, R(.04, .12), 'highpass', R(2800, 5200), 1, null, .15, i * R(.05, .09)); },
  glow(v = 1) { [440, 659.3, 880, 1318.5].forEach((f, i) => tone('sine', f, .06 * v, .3 + i * .1, 2.4, null, 1, i * .16)); },
  creak(at, v = .12, k = 1) { tone('sawtooth', R(120, 260) * k, v * R(.3, 1), .01, R(.05, .12), at, .7, 0, R(120, 300) * k, 1500); }, clack(at, v = .4) { burst(v, .002, .05, 'bandpass', 1500, 2, at, .5); burst(v, .002, .08, 'lowpass', 380, 1, at, .5, .01); },
  metal(at, v = .35) { for (const f of [183, 297, 441, 702, 1130]) tone('sine', f * R(.96, 1.04), v * .35, .003, R(.5, 1.7), at, 1); burst(v, .002, .1, 'bandpass', 1900, 1, at, 1); }, ratchet(at) { burst(.22, .001, .03, 'bandpass', R(1700, 2200), 4, at, .6); tone('square', R(150, 175), .06, .002, .05, at, .6, 0, 120, 1000); },
  drawer(at, v = .1) { burst(v, .03, .12, 'bandpass', R(500, 800), 1, at, .2); }, thud(at, v = .5) { burst(v, .003, .22, 'lowpass', 260, 1, at, .5); tone('sine', 66, v, .003, .25, at, .5, 0, 36); }, click(at) { burst(.24, .001, .02, 'bandpass', 3300, 3, at, .2); burst(.14, .001, .03, 'bandpass', 1700, 3, at, .2, .03); },
  cough(at) { for (let i = 0; i < 3; i++) burst(.30, .004, .10, 'lowpass', R(180, 320), 2, at, .4, i * R(.07, .12)); }, engine(at) { for (let i = 0; i < 26; i++) { const t = i * (.13 - Math.min(.05, i * .004)); burst(.24, .004, .07, 'lowpass', R(170, 260), 2, at, .3, t); tone('sawtooth', R(52, 60), .10, .005, .09, at, .3, t, 40, 400); } },
  tower() { for (const [f, v] of [[73.4, .32], [110, .20], [146.8, .14], [220.6, .07]]) tone('sawtooth', f, v, 1.2, 5.5, null, 1, 0, f * .97, 700); tone('sine', 36.7, .5, 1.0, 6, null, 1); },
  drip() { const f = R(900, 1700); tone('sine', f, .05, .002, .07, [R(-6, 6) + S.ear[0], 1, R(-9, 9) + S.ear[2]], 1, 0, f * 1.7); }, crackle(at) { burst(R(.06, .24), .001, R(.01, .04), 'highpass', R(1200, 3800), 1, at, .3); },
  bang(at, v = .5) { burst(v, .004, .5, 'lowpass', 300, 1, at, 1); tone('sine', 82, v, .004, .5, at, 1, 0, 40); if (Math.random() < .5) fx.metal(at, v * .7); }, shout(at) { const f = R(170, 300); for (const [m, q] of [[1, 900], [1.01, 1500]]) tone('sawtooth', f * m, .26, .05, R(.2, .6), at, 1, 0, f * R(.7, 1.2), q); },
  shot() { if (rec('shot', G.shot, null, { send: .9, which: [0] })) { rec('shot', G.shot * .5, null, { send: .9, which: [1] }); tone('sine', 120, .7, .001, .5, null, 1, 0, 28); return; } burst(1.6, .001, .10, 'highpass', 700, .5, null, 1); burst(1.4, .002, .6, 'lowpass', 900, .7, null, 1, 0, 90); tone('sine', 120, 1.2, .001, .5, null, 1, 0, 28); burst(.4, .02, 2.8, 'lowpass', 500, 1, null, 1, .12, 120); },
  rupture() { for (let i = 0; i < 26; i++) burst(R(.1, .4), .001, R(.01, .06), 'bandpass', R(400, 6000), 5, null, .3, i * R(.03, .07)); tone('sawtooth', 330, .22, .01, 1.5, null, 1, 0, 28, 2400); tone('square', 659, .10, .01, 1.1, null, 1, .05, 41, 1800); }, zap() { burst(.07, .001, .04, 'bandpass', R(2000, 5000), 3, null, .5); },
  heart(v = 1) { tone('sine', 58, .5 * v, .01, .16, null, .1, 0, 38); tone('sine', 52, .36 * v, .01, .18, null, .1, .24, 34); }, breath(v = 1) { burst(.12 * v, .5, .7, 'bandpass', 800, .8, null, .1); burst(.09 * v, .5, .9, 'bandpass', 500, .8, null, .1, 1.2); },
  bird() { const f = R(2600, 3900), at = [R(-4, 14), 2, -5]; for (let i = 0; i < 2 + Math.random() * 3; i++) tone('sine', f * R(.9, 1.1), .03, .01, .07, at, .6, i * .13, f * R(1.05, 1.35)); }, dome() { tone('sine', R(48, 62), .12, 2, 3, [6, 3, -9], 1, 0, 44); },
  key(m, v = .12, dl = 0) { const f = 440 * 2 ** ((m - 69) / 12); tone('sine', f, v, .008, 3.4, null, .9, dl); tone('triangle', f * 2.002, v * .22, .005, 1.5, null, .8, dl); tone('sine', f * 3.01, v * .08, .004, .7, null, .6, dl); burst(v * .12, .001, .02, 'bandpass', 2200, 1, null, .2, dl); },
  caw(at, v = .5) { for (const t of [0, .42]) { tone('sawtooth', 760, v * .5, .02, .26, at, 1, t, 520, 1900); tone('square', 395, v * .22, .02, .24, at, 1, t, 270, 1500); burst(v * .6, .015, .22, 'bandpass', 1350, 1.6, at, 1, t, 850); } }, wings(at, v = .3) { for (let i = 0; i < 14; i++) burst(v * R(.5, 1), .015, .07, 'bandpass', R(500, 1100), 1, at, .8, i * R(.06, .1)); },
  tear(v = 1) { for (let i = 0; i < 9; i++) burst(.30 * v * R(.4, 1), .002, R(.03, .16), i % 2 ? 'highpass' : 'bandpass', R(700, 4200), 1.2, null, .3, i * R(.03, .09)); tone('sawtooth', R(70, 110), .16 * v, .01, .5, null, .6, 0, 34, 900); },
  chime() { [76, 83, 88].forEach((m, i) => fx.key(m, .06, i * .22)); }, ripple(v = 1) { const f = R(500, 900); tone('sine', f, .05 * v, .01, .3, null, 1, 0, f * 1.8); burst(.05 * v, .04, .3, 'bandpass', 900, 1, null, .8); },
};
S.ear = [0, 0, 0];
export const play = (k, ...a) => { if (C && C.state === 'running') try { return fx[k](...a); } catch (e) { console.warn(k, e); } };
// ---------- original piano, played one phrase at a time ----------
const SONGS = { home: { beat: .62, v: .10, notes: [[57, 0], [64, 0, 1], [69, 1], [71, 1.5], [72, 2], [64, 3], [0, 3], [53, 0], [60, 0, 1], [69, 1], [67, 2], [65, 3], [0, 2], [48, 0], [55, 0, 1], [67, 1], [64, 1], [62, 2], [0, 3], [55, 0], [62, 1], [71, 1.5], [67, 3], [0, 6]] }, lotus: { beat: .8, v: .11, notes: [[45, 0], [57, 0], [64, 1], [71, 1], [76, 2], [0, 2], [41, 0], [57, 0], [65, 1], [72, 1], [76, 1], [79, 3], [0, 2], [48, 0], [55, 0], [67, 1], [74, 1], [79, 2], [0, 3], [43, 0], [59, 1], [66, 1], [74, 2], [71, 4], [0, 5]] } };
let song = null; export const music = k => { song = k && SONGS[k] ? { ...SONGS[k], i: 0, next: 0 } : null; };
export function update(p, f) { if (!C || C.state !== 'running') return; ear(p, f); S.ear = [p.x, p.y, p.z]; if (!song) return; const t = C.currentTime; if (song.next < t) song.next = t + .1; while (song && song.next < t + .2) { const [m, d] = song.notes[song.i++ % song.notes.length]; if (m) fx.key(m, song.v * R(.8, 1.1), song.next - t); song.next += d * song.beat * R(.97, 1.05); } }
