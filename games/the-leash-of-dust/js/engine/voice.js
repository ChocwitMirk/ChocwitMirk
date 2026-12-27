// Willow's voice. Spoken lines are close and dry; thoughts are doubled a hair apart, so they sit inside the head and not in the room.
// Nothing in the story waits on the sound itself: if a recording is missing or late, the words on the screen carry on as before.
import { CLIPS, LINES } from './voice-lines.js';
import { S } from './audio.js';
import { opt } from './save.js';
export const heard = []; const files = {}, norm = s => s.replace(/[|\s]+/g, ' ').trim().toLowerCase(); let node = null, bus = null;
export const find = text => LINES[norm(text)] || null, length = id => CLIPS[id]?.[2] || 0;
export const load = name => files[name] ||= fetch(new URL(`../../audio/voice/willow-${name}.mp3`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(async raw => { while (!S.ctx) await new Promise(r => setTimeout(r, 200)); return files[name].buf = await S.ctx.decodeAudioData(raw); }).catch(e => { console.warn('voice', name, e); return null; });
const wire = () => { const C = S.ctx; if (bus) return bus; bus = C.createGain(); bus.connect(S.vox); return bus; };
export function stop(t = .12) { if (!node) return; const { s, g } = node, C = S.ctx; node = null; g.gain.cancelScheduledValues(C.currentTime); g.gain.setTargetAtTime(0, C.currentTime, t / 3); try { s.stop(C.currentTime + t + .1); } catch {} S.duck?.(0); }
// thought: true for what she thinks. echo: how much of the place answers, 0 to 1
export function play(id, { thought = false, echo = .1 } = {}) {
  heard.push([id, thought]); if (heard.length > 80) heard.shift();
  const c = CLIPS[id], C = S.ctx; if (!c || !opt.voice || !C || C.state !== 'running') return false; load(c[0]); const buf = files[c[0]].buf; if (!buf) return false; stop();
  const s = C.createBufferSource(), g = C.createGain(), v = (thought ? .80 : 1) * opt.voice; s.buffer = buf; g.gain.value = v; const f = C.createBiquadFilter(); f.type = 'highshelf'; f.frequency.value = 5200; f.gain.value = thought ? -5 : 0; s.connect(f).connect(g); g.connect(wire());
  if (thought) for (const [d, p] of [[.013, -.8], [.021, .8]]) { const dl = C.createDelay(.1), pn = C.createStereoPanner(), a = C.createGain(); dl.delayTime.value = d; pn.pan.value = p; a.gain.value = .34; g.connect(dl).connect(pn).connect(a).connect(bus); }
  const e = C.createGain(); e.gain.value = echo + (thought ? .16 : 0); g.connect(e).connect(S.wet); s.start(0, c[1], c[2]); const me = node = { s, g }; S.duck?.(1); s.onended = () => { if (node === me) { node = null; S.duck?.(0); } }; return true;
}
