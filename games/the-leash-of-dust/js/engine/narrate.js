// Words that hang in the world, and subtitles that never depend on them.
import { THREE } from './world.js';
import { opt } from './save.js';
import * as Voice from './voice.js';
const $ = i => document.getElementById(i);
export class Narrator {
  constructor(g) { this.g = g; this.live = []; this.zones = []; this.cur = null; this.q = []; this.log = []; this.minds = []; this.vEnd = 0; this.said = {}; }
  // a thought is heard once nobody is talking; if its moment has passed it is only read
  think(text) { const id = Voice.find(text); if (!id) return 0; this.minds.push({ id, due: this.g.T + 6 }); return Voice.length(id); }
  get echo() { return this.g.level?.voiceEcho ?? .10; }
  // o: rise (metres a second, upward), ry, rx, col, size, d (seconds), k (brightness)
  words(text, x, y, z, o = {}) {
    const heard = o.mute ? 0 : this.think(text); if (!opt.words) return; const c = document.createElement('canvas'), g = c.getContext('2d'), px = 92, L = text.split('|'); g.font = px + 'px Reenie, cursive'; c.width = Math.max(...L.map(l => g.measureText(l).width)) + 80; c.height = L.length * 84 + 60; g.font = px + 'px Reenie, cursive'; g.textBaseline = 'middle'; g.fillStyle = o.col || '#fff6e2'; L.forEach((l, i) => { for (let k = 0; k < 2; k++) { g.shadowColor = 'rgba(20,9,0,.9)'; g.shadowBlur = k ? 5 : 18; g.fillText(l, 38, 66 + i * 82); } });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = (o.size || .19) / 84, P = this.g.P, m = new THREE.Mesh(new THREE.PlaneGeometry(c.width * s, c.height * s), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: t }, a: { value: 0 }, f: { value: 0 }, k: { value: o.k || 1.1 } }, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float a,f,k; float h(vec2 p){return fract(sin(dot(floor(p),vec2(12.9,78.2)))*43758.5);}
      void main(){ vec2 g=vec2(90.,24.); float r=h(v*g); vec2 o=f*vec2(.10*r,.16*(r-.2)); vec4 c=texture2D(t,v-o); c.a*=smoothstep(a*1.25,a*1.25-.2,v.x)*(1.-smoothstep(0.,1.,f*1.7-r*.7)); c.rgb/=max(c.a>0.?texture2D(t,v-o).a:1.,.001); gl_FragColor=vec4(c.rgb*k,c.a);}` }));
    const ry = o.ry ?? Math.atan2(P.x - x, P.z - z); { // words never run into a wall: if an end would, they shift along, and only then shrink
      const G = this.g.level, pl = G?.planAt ? G.planAt(P.y) : G?.plan; if (pl && !o.free) { const hw = c.width * s / 2, ux = Math.cos(ry), uz = -Math.sin(ry), ok = (cx, cz, h) => [-1, 1].every(q => pl.vis(P.x, P.z, cx + ux * q * h, cz + uz * q * h)); let best = null; if (pl.vis(P.x, P.z, x, z)) for (const k of [1, .9, .8, .7, .6, .5, .42]) { for (const q of [0, .1, -.1, .2, -.2, .32, -.32, .46, -.46, .62, -.62]) if (ok(x + ux * q, z + uz * q, hw * k + .12)) { best = [q, k]; break; } if (best) break; } if (best) { x += ux * best[0]; z += uz * best[0]; m.scale.setScalar(best[1]); } } }
    m.position.set(x, y, z); m.renderOrder = 8; m.rotation.set(o.rx || 0, ry, 0, 'YXZ'); this.g.scene.add(m); const w = { m, rise: o.rise, t: 0, d: Math.max(o.d || 6.5, heard ? heard + 1.4 : 0), s: Math.max(.9, text.length * .034) }; this.live.push(w); return w;
  }
  zone(text, p, at, r, o = {}) { this.zones.push({ text, p, at, r, o, y: o.floor }); }
  // Lines take turns. What a person says stays up long enough to read and is never wiped by a sound or by the next line;
  // captions for sounds give way to speech, and are dropped if their moment has passed. loose: a repeated call that may be cut short.
  sub(who, text, d = 3.2, { loose = false } = {}) {
    if (!who && !opt.subs) return; const talk = !!who, vo = talk && who !== 'MILO' ? Voice.find(text) : null, need = Math.max(Math.min(10.5, Math.max(1.7, .9 + text.length * .055)), vo ? Voice.length(vo) + .35 : 0), l = { who, text, talk, loose, vo, need, d: Math.max(d, talk ? need : 0), t: 0 }; if (talk) { this.log.push([who, text]); if (this.log.length > 24) this.log.shift(); }
    const c = this.cur; if (!c || (c.text === text && c.who === who) || (talk && (!c.talk || c.loose)) || (!talk && !c.talk)) return this.show(l); if (loose) return; l.due = talk ? Infinity : this.g.T + 3.5; this.q.push(l);
  }
  show(l) { this.cur = l; if (l.vo && !(this.said[l.vo] > this.g.T - 14)) { this.said[l.vo] = this.g.T; const w = l.vAt = Math.min(2.6, Math.max(0, this.vEnd - this.g.T)); /* let a thought finish first */ l.need += w; l.d += w; this.vEnd = this.g.T + w + Voice.length(l.vo); if (!w) { l.vAt = -1; Voice.play(l.vo, { echo: this.echo }); } } else l.vAt = -1; const e = $('say'); e.replaceChildren(); if (l.who) { const b = document.createElement('b'); b.textContent = l.who; e.append(b, ' '); } e.append(l.text); e.style.opacity = 1; }
  get speaking() { return !!(this.cur?.talk && !this.cur.loose) || this.q.some(l => l.talk); }
  // the story waits here until everything said so far has been on screen
  spoken(max = 20) { return this.g.until(() => !this.speaking, max); }
  clear() { for (const w of this.live) this.kill(w); this.live = []; this.zones = []; this.cur = null; this.q = []; this.minds = []; this.vEnd = 0; this.said = {}; Voice.stop(); $('say').style.opacity = 0; }
  kill(w) { w.m.removeFromParent(); w.m.material.uniforms.t.value.dispose(); w.m.geometry.dispose(); w.m.material.dispose(); }
  tick(dt) {
    const c = this.cur; if (c) { c.t += dt; if (c.vAt > 0 && c.t >= c.vAt) { c.vAt = -1; Voice.play(c.vo, { echo: this.echo }); } const next = this.q.some(l => l.talk); if (c.t >= (next ? c.need + .25 : c.d)) { this.cur = null; let l; while ((l = this.q.shift()) && l.due < this.g.T); if (l) this.show(l); else $('say').style.opacity = 0; } } const P = this.g.P; for (const z of this.zones) if (!z.used && Math.abs((z.y ?? 0) - P.y) < 1.4 && Math.hypot(P.x - z.at[0], P.z - z.at[1]) < z.r) { z.used = true; this.words(z.text, ...z.p, z.o); }
    if (this.minds.length && this.g.T > this.vEnd + .15 && !this.speaking) { let m; while ((m = this.minds.shift()) && m.due < this.g.T); if (m) { this.vEnd = this.g.T + Voice.length(m.id); Voice.play(m.id, { thought: true, echo: this.echo }); } }
    this.live = this.live.filter(w => { w.t += dt; const u = w.m.material.uniforms; u.a.value = Math.min(1, w.t / w.s); u.f.value = Math.max(0, Math.min(1, (w.t - w.d) / 1.9)); w.m.position.y += dt * .006; if (w.rise && w.t > 1.5) { const q = Math.min(1, (w.t - 1.5) / 2.2); w.m.position.y += dt * w.rise * q; w.m.rotation.x += (.85 - w.m.rotation.x) * dt * .30 * q; } /* rise: lifts off toward the ceiling, tipping so it can still be read from below */ if (w.t > w.d + 1.9) { this.kill(w); return false; } return true; });
  }
}
