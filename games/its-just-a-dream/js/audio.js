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
const want = {}; let hushed = 0;
export const mix = (o, t = 1.5) => { Object.assign(want, o); if (C) for (const k in o) if (C.currentTime >= hushed) layers[k].gain.setTargetAtTime(o[k], C.currentTime, t / 3); };
// every hum and drone stops at once, then comes back
export const hush = s => { if (!C) return; hushed = C.currentTime + s; for (const k in want) layers[k].gain.setTargetAtTime(0, C.currentTime, .12); const id = hushed; const back = () => { if (hushed !== id) return; if (C.currentTime < id) { setTimeout(back, 300); return; } hushed = 0; for (const k in want) layers[k].gain.setTargetAtTime(want[k], C.currentTime, 1); }; setTimeout(back, s * 1000); };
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
// recorded sounds, supplied by the author. Until they have loaded, the synthesised ones stand in.
const buf = {}; let asked = false;
export async function loadSounds() { if (asked || !C) return; asked = true; try { const m = (await import('../assets/sounds.js')).default; for (const k in m) { const a = atob(m[k]), b = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) b[i] = a.charCodeAt(i); try { buf[k] = await C.decodeAudioData(b.buffer); } catch (e) { console.warn('sound', k, e); } } } catch (e) { console.warn('sounds', e); } }
export function clip(k, at, v = 1, o = {}) { if (!C || !buf[k] || C.state !== 'running') return false; const s = C.createBufferSource(), g = gain(v); s.buffer = buf[k]; s.playbackRate.value = o.rate || 1; s.loop = !!o.loop; s.connect(g); let e = g; if (at) { const p = pan(...at); g.connect(p); e = p; } e.connect(out); if (o.wet ?? .35) { const w = gain(o.wet ?? .35); e.connect(w).connect(wet); } const t = C.currentTime + (o.delay || 0); o.dur ? s.start(t, o.from || 0, o.dur) : s.start(t, o.from || 0); return { stop(f = .4) { g.gain.setTargetAtTime(0, C.currentTime, f / 3); s.stop(C.currentTime + f * 2); } }; }
const foot = (k, n, v, at) => clip(k, at, v, { from: (Math.random() * n | 0) * .4, dur: .34, rate: R(.93, 1.08), wet: .25 });
const fx = {
  step(soft, run, wing) { if (foot(wing ? 'hard' : soft ? 'soft' : 'tile', wing || !soft ? 6 : 5, (run ? .34 : .20) * (soft ? .8 : 1))) return; const v = run ? .17 : .1; burst(v, .004, .09, 'lowpass', soft ? 380 : 900, 1, null, soft ? .15 : .5); if (!soft) burst(v * .3, .01, .05, 'bandpass', R(2200, 2900), 5, null, .4, .03); },
  take() { [523, 659, 784].forEach((f, i) => tone('triangle', f, .09, .01, .7, null, .8, i * .09)); }, takeBad() { [523, 622, 740].forEach((f, i) => tone('triangle', f * (1 - i * .03), .09, .02, 1.4, null, 1, i * .13, f * .8)); },
  place() { burst(.2, .01, .16, 'lowpass', 300, 1, null, .4); tone('sine', 196, .12, .02, 1.4, null, .8, .1); },
  creak(at, v = .16) { if (clip(Math.random() < .4 ? 'hinge' : ['creakA', 'creakB', 'creakC'][Math.random() * 3 | 0], at, v * 4, { rate: R(.9, 1.1) })) return; let t = 0; for (let i = 0; i < 15; i++) { t += R(.03, .1); tone('sawtooth', R(120, 190) + i * 9, v * R(.3, 1), .005, R(.03, .09), at, .7, t, undefined, 1500); } burst(v * .8, .01, .1, 'lowpass', 700, 1, at, .6); },
  locked(at) { for (const t of [0, .13]) burst(.3, .003, .06, 'bandpass', 900, 2, at, .5, t); },
  slam(at) { if (clip('close', at, 1.3)) { burst(.6, .003, .5, 'lowpass', 420, 1, at, 1); return; } burst(.9, .003, .5, 'lowpass', 420, 1, at, 1); tone('sine', 72, .8, .003, .5, at, .9, 0, 34); },
  off() { tone('square', 100, .16, .002, .25, null, .8, 0, 24, 700); burst(.3, .002, .09, 'bandpass', 2400, 1, null, .8); tone('sine', 55, .4, .01, 1.2, null, .6, 0, 28); }, on() { burst(.12, .002, .05, 'bandpass', 3200, 4, null, .6); burst(.1, .002, .04, 'bandpass', 3000, 4, null, .6, .09); },
  tick(at) { burst(.05, .001, .03, 'bandpass', 3400, 6, at, .5); }, zap() { burst(.05, .001, .04, 'bandpass', R(2000, 5000), 3, null, .7); },
  chime(sour) { [659, 523, 587, 392].forEach((f, i) => { const k = sour ? f * (1 - i * .035) * .94 : f; tone('sine', k, .13, .01, 1.6, null, .9, i * .5, sour ? k * .96 : 0); tone('sine', k * 2.01, .03, .01, 1, null, .9, i * .5); }); },
  squeak(at) { tone('sine', R(900, 1300), .20, .01, .07, at, .8, 0, R(1500, 1900)); burst(.4, .003, .07, 'lowpass', 330, 1, at, .7); },
  rustle(at) { for (let i = 0; i < 5; i++) burst(R(.05, .14), .004, R(.03, .1), 'highpass', R(2500, 5000), 1, at, .5, i * R(.04, .09)); },
  sting(v = 1) { for (const f of [233, 247, 311, 466, 494, 659, 698, 932]) tone('sawtooth', f, .11 * v, .02, 1.7, null, 1, R(0, .03), f * R(.93, 1.08), 3600); burst(.5 * v, .003, .9, 'bandpass', 1400, .6, null, 1, 0, 300); tone('sine', 62, .9 * v, .004, 1.5, null, .5, 0, 28); },
  swell() { for (const f of [110, 116.5, 233, 246]) tone('sawtooth', f, .07, 2.4, .5, null, 1, 0, f * 1.06, 1500); burst(.2, 2.4, .3, 'bandpass', 500, 1, null, 1, 0, 2600); },
  heart() { tone('sine', 58, .5, .01, .16, null, .1, 0, 38); tone('sine', 52, .36, .01, .18, null, .1, .24, 34); },
  bone(at) { clip('bone', at, 1.1) || burst(.6, .002, .06, 'bandpass', 1600, 2, at, .5); }, walk(at, v = .5) { foot('hard', 6, v, at) || fx.squeak(at); }, slap(at) { foot('soft', 5, 1.1, at) || fx.wet(at, .3); }, monster(at) { clip('monster', at, .9, { from: R(0, 4), dur: 5 }) || fx.moan(at); }, screech(at) { clip('screech', at, .7) || fx.sting(.4); }, riser() { clip('riser', null, .6) || fx.swell(); }, ball(at) { clip('ball', at, 1.1); }, girl(at) { clip('girl', at, 1); }, ghost() { clip('ghost', null, .5); }, tension() { clip('tension', null, .55); }, intro() { clip('intro', null, .5); },
  boom() { tone('sine', 48, .8, .02, 3, null, 1, 0, 24); burst(.25, .02, 2.2, 'lowpass', 200, 1, null, 1); },
  bird() { const f = R(2600, 3900), at = [R(4, 24), 2, -4]; for (let i = 0; i < 2 + Math.random() * 4; i++) tone('sine', f * R(.9, 1.1), .05, .01, .07, at, .6, i * .13, f * R(1.05, 1.35)); },
  whisper(at) { for (let i = 0; i < 7; i++) { const t = i * R(.1, .17); burst(.35, .03, .1, 'bandpass', R(900, 1500), 5, at, .8, t); burst(.2, .03, .08, 'bandpass', R(2400, 3300), 6, at, .8, t); } },
  // ---------- the new wings ----------
  bang(at, n = 3) { if (n > 3 && clip('knock2', at, 1.5)) { clip('bang', at, 1.1, { delay: 1.7 }); return; } if (clip('bang', at, 1.2)) return; for (let i = 0; i < n; i++) { burst(R(.7, 1), .002, .22, 'lowpass', R(240, 420), 1.4, at, .9, i * R(.17, .3)); tone('sine', R(70, 95), .5, .002, .16, at, .6, i * .22, 40); } },
  knock(at) { if (clip('knock', at, .9)) return; for (const t of [0, .22, .44]) burst(.4, .002, .06, 'bandpass', 620, 3, at, .7, t); },
  scream(at, v = 1) { if (clip(['scream1', 'scream2', 'scream3'][Math.random() * 3 | 0], at, v * 1.1, { rate: R(.88, 1.12), wet: .6 })) return; const L = R(1.3, 2.4), f = R(520, 760); for (const [k, w] of [[1, .30], [1.012, .24], [2.02, .10], [1.5, .05]]) { const e = env(v * w, .05, L, at, 1), o = C.createOscillator(), l = filt('bandpass', R(1000, 1500), 1.1), j = C.createOscillator(), jg = gain(f * .07); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * k * .7, e.t); o.frequency.exponentialRampToValueAtTime(f * k * 1.35, e.t + .22); o.frequency.exponentialRampToValueAtTime(f * k * .55, e.end); j.frequency.value = R(23, 41); j.connect(jg).connect(o.frequency); o.connect(l).connect(e.g); o.start(e.t); j.start(e.t); o.stop(e.end); j.stop(e.end); } burst(.3 * v, .05, L, 'bandpass', 2300, 1.2, at, 1); },
  moan(at, v = .5) { const f = R(120, 210), L = R(1.4, 2.8); for (const k of [1, 1.01, 2]) tone('sawtooth', f * k, v * .35 / k, .5, L, at, .9, 0, f * k * R(.62, .86), 700); },
  saw(at) { for (let i = 0; i < 6; i++) { burst(.5, .05, .2, 'bandpass', i % 2 ? 1500 : 1000, 3, at, .5, i * .29, i % 2 ? 900 : 1700); burst(.3, .01, .22, 'lowpass', 300, 1, at, .5, i * .29); } },
  wet(at, v = .5) { if (v > .6 && clip('flesh', at, v, { rate: R(.9, 1.15) })) return; for (let i = 0; i < 4; i++) burst(v * R(.5, 1), .01, R(.05, .13), 'bandpass', R(260, 700), 4, at, .4, i * R(.05, .12), R(150, 300)); },
  chew(at) { for (let i = 0; i < 9; i++) burst(R(.2, .5), .004, .06, 'bandpass', R(700, 2300), 3, at, .4, i * R(.16, .24)); },
  phone(at) { for (const t of [0, .5]) for (let i = 0; i < 9; i++) tone('sine', i % 2 ? 1180 : 940, .12, .004, .06, at, .8, t * 2.4 + i * .055); },
  power() { tone('sawtooth', 40, .3, .8, 1.6, null, .7, 0, 100, 500); burst(.2, .002, .08, 'bandpass', 3000, 4, null, .8); }, breathOut() { burst(.22, .3, .9, 'bandpass', 800, 1.2, null, .3, 0, 400); },
  drag(at) { burst(.35, .1, .7, 'lowpass', 500, 1.6, at, .7, 0, 220); burst(.12, .1, .6, 'bandpass', 1700, 5, at, .6); }, bus(at) { tone('sawtooth', 46, .4, .8, 3, at, .6, 0, 38, 300); burst(.3, .02, .9, 'highpass', 2600, 1, at, .7, 2.6); }, thread() { tone('triangle', R(500, 900), .05, .005, .3, null, .8, 0, R(300, 500)); }, twinkle() { const s = [523, 587, 659, 784, 880, 1047]; tone('sine', s[Math.random() * 6 | 0], .05, .01, 1.8, null, 1); },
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
