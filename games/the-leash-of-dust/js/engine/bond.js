// The Companion Bond. Never shown as a number: it is heard, felt and seen.
import { THREE } from './world.js';
import * as A from './audio.js';
import * as Pad from './pad.js';
import { opt } from './save.js';
const lerp = (a, b, t) => a + (b - a) * t;
const FEEL = { // audio layers, lens
  calm: { bond: .05, sense: 0, pix: 0, hurt: 0 }, curious: { bond: .035, sense: 0, pix: 0, hurt: 0 }, fear: { bond: .012, heart: 1, pix: 0, hurt: 0 }, excited: { bond: .07, pix: 0, hurt: 0 }, pain: { bond: 0, pix: .45, hurt: .8, heart: .6 }, rupture: { bond: 0, pix: 1, hurt: 1 }, static: { bond: .008, pix: .34, hurt: .12, heart: .7 }, gone: { bond: 0, pix: 0, hurt: 0, ring: .010, gone: 1 }, back: { bond: .11, pix: 0, hurt: 0 }, none: { bond: 0, pix: 0, hurt: 0 },
};
export class Bond {
  constructor(g) { this.g = g; this.state = 'none'; this.pix = 0; this.hurt = 0; this.sense = 0; this.senseT = 0; this.beat = 0; this.trail = null; this.scent = null; }
  feel(k) { this.state = k; const f = FEEL[k]; A.mix({ bond: f.bond, ring: f.ring || 0 }, k === 'gone' ? .3 : 2); }
  get gone() { return !!FEEL[this.state].gone; }
  // Reach for whoever is on the other end
  connect() {
    if (this.senseT > 0) return; const g = this.g, c = g.companion; if (this.gone || !c || !c.dog.group.visible && !c.heard) { if (this.gone || c) { g.say.sub('', '[Nothing answers]', 2.6); A.play('breath', 1); this.senseT = -1.5; this.onReach?.(false); } return; }
    this.senseT = 4.2; this.drawTrail(); const m = c.dog.mouthPos; A.play('sniff', [m.x, m.y, m.z]); A.play('heart', .5); if (c.dog.group.visible) { c.reach(); setTimeout(() => A.play('whine', [m.x, m.y, m.z], .7), 500); } Pad.rumble(.15, .2, 200); this.onReach?.(true); g.sfxOnce?.();
  }
  drawTrail() {
    this.trail?.removeFromParent(); const g = this.g, P = g.P, L0 = g.level; let to = this.scent?.() || g.companion.dog.pos; if (L0.planAt && L0.planAt(P.y) !== L0.planAt(to.y || 0)) { const q = L0.stairs[P.y > 1.45 ? 'down' : 'up']; to = { x: q[0], z: q[1] }; } const path = g.level.plan ? g.level.plan.path(P.x, P.z, to.x, to.z) || [] : [], pts = [[P.x, P.z], ...path.slice(0, -1), [to.x, to.z]].map(q => new THREE.Vector3(q[0], .5, q[1])); if (pts.length < 2) return;
    const cu = new THREE.CatmullRomCurve3(pts), L = Math.min(16, cu.getLength()), n = Math.min(260, L * 26 | 0), p = new Float32Array(n * 3), s = new Float32Array(n), v = new THREE.Vector3(), full = cu.getLength(); for (let i = 0; i < n; i++) { cu.getPointAt(Math.min(1, (i / n) * L / full), v); s[i] = i / n; p.set([v.x + (Math.random() - .5) * .5, P.y + .15 + Math.random() * .75, v.z + (Math.random() - .5) * .5], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('s', new THREE.BufferAttribute(s, 1)); const m = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'attribute float s; uniform float t; varying float a; void main(){ vec3 p=position+vec3(sin(t*1.3+s*60.),sin(t*.9+s*90.)*.6,cos(t*1.1+s*70.))*.10; vec4 m=modelViewMatrix*vec4(p,1.); a=smoothstep(0.,.18,t*.45-s)*smoothstep(4.2,2.6,t)*(1.-s*.6); gl_Position=projectionMatrix*m; gl_PointSize=min(46.,34./-m.z); }', fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.72,.34)*pow(max(0.,1.-d),2.2)*a*.55,1.); }' })); m.frustumCulled = false; m.renderOrder = 7; g.scene.add(m); this.trail = m; this.tt = 0;
  }
  reset() { this.eyes = false; this.pix = this.hurt = this.sense = 0; this.senseT = 0; this.trail?.removeFromParent(); this.trail = null; this.scent = null; this.onReach = null; this.feel('none'); }
  tick(dt) {
    const f = FEEL[this.state], k = 1 - Math.exp(-dt * 6), u = this.g.lens.u, soft = opt.flash ? 1 : .35; this.pix = lerp(this.pix, f.pix || 0, k); this.hurt = lerp(this.hurt, f.hurt || 0, k); if (this.senseT > 0) { this.senseT = Math.max(0, this.senseT - dt); if (!this.senseT) this.senseT = -.6; } else if (this.senseT < 0) this.senseT = Math.min(0, this.senseT + dt); this.sense = lerp(this.sense, this.senseT > .4 ? 1 : 0, 1 - Math.exp(-dt * 4));
    if (this.eyes) this.sense = 1.1; /* looking out through her eyes */ u.pix.value = this.pix * soft * opt.distort; u.hurt.value = this.hurt * soft; u.sense.value = this.sense * .85; if (f.heart) { this.beat -= dt; if (this.beat < 0) { this.beat = .8; A.play('heart', f.heart * .5); Pad.rumble(.25, .05, 90); } } if (this.trail) { this.tt += dt; this.trail.material.uniforms.t.value = this.tt; if (this.tt > 4.3) { this.trail.removeFromParent(); this.trail.geometry.dispose(); this.trail = null; } }
  }
}
