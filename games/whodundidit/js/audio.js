// Tiny synthesised sounds, so there is nothing to download. Off until the first key or tap.
let ctx = null, on = true;
export const setSound = v => { on = v; };
export function wake() { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { ctx = null; } }
function tone(f, t = 0, len = 0.2, type = 'sine', vol = 0.08, to = f) {
  if (!ctx || !on || ctx.state !== 'running') return; const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + len + 0.02);
}
export const sfx = {
  step: () => tone(95 + Math.random() * 25, 0, 0.07, 'triangle', 0.045, 55), clue: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.35, 'triangle', 0.07)), page: () => tone(900, 0, 0.09, 'triangle', 0.03, 300),
  card: () => [392, 494, 740].forEach((f, i) => tone(f, i * 0.05, 0.16, 'square', 0.025)), bad: () => [220, 175].forEach((f, i) => tone(f, i * 0.14, 0.3, 'sawtooth', 0.035)), win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.6, 'triangle', 0.08)),
  snap: () => { tone(1800, 0, 0.03, 'square', 0.04); tone(900, 0.06, 0.05, 'square', 0.03); }, talk: () => tone(240 + Math.random() * 120, 0, 0.09, 'triangle', 0.04),
};
