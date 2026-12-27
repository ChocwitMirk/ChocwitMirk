// The Crow Man, seen once and only as a shape: small, crouched on a roof against the dust with his birds around him, and then not there.
import { THREE, V } from '../../kit/build.js';
import { Walker } from '../../actors/walker.js';
import { Flock, readyCrows } from '../../actors/crows.js';
import * as A from '../../engine/audio.js';
let nevar = null, coming = null, birds = null, host = null; const PI = Math.PI, ease = k => k * k * (3 - 2 * k), INK = [.020, .013, .009];
const flat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(...INK), fog: false });
export const readyCrow = () => coming ||= Promise.all([Walker.load('nevar').then(w => { w.mesh.material = flat(); w.mesh.castShadow = false; nevar = w; }), readyCrows()]).catch(e => console.warn('nevar', e));
const X = 13.95, H = 11.62, Z0 = 24.6; // the roof before the garage, with only sky behind it
// where he sits: a stack with a pot on it, and a pale patch of dust-light behind so his outline is clean
function roost(L, g) {
  if (L.roost) return L.roost; const G = L.roost = new THREE.Group(), m = flat(), add = (geo, x, y, z, r = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = r; G.add(o); return o; }; G.position.set(X, H, Z0);
  add(new THREE.BoxGeometry(.80, 1.5, 1.05), 0, -.75, 0); add(new THREE.BoxGeometry(1.00, .10, 1.24), 0, -.05, 0); add(new THREE.BoxGeometry(.40, .9, 6.4), .1, -.85, 1.6); add(new THREE.CylinderGeometry(.015, .02, 2.6, 8), .1, .5, 2.7); for (const [y, w] of [[1.7, .9], [1.45, .6]]) add(new THREE.CylinderGeometry(.010, .010, w, 6), .1, y, 2.7).rotation.x = PI / 2;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(20, 15), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { a: { value: 0 }, c: { value: new THREE.Color(.86, .56, .30) } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float a; uniform vec3 c; void main(){ float d=1.-smoothstep(0.,1.,length(v)); gl_FragColor=vec4(c,d*d*a); }' })); halo.renderOrder = -1; G.add(halo); G.halo = halo; return G;
}
export function hideCrow() { if (nevar) { nevar.group.removeFromParent(); nevar.group.visible = false; } birds?.out(); }
export async function crowMan(g, L, { onSee } = {}) {
  if (!nevar) return false; const P = g.P, G = roost(L, g); L.group.add(G, nevar.group); G.visible = nevar.group.visible = true; birds ||= new Flock(16, { lo: false, shape: INK, size: 1.2 }); birds.out(); birds.into(L); const you = V(P.x, P.y + P.eye, P.z); birds.look = you;
  const face = Math.atan2(P.x - X, P.z - Z0); nevar.place(X, Z0, face, H); Object.assign(nevar, { kneel: 1, kk: 1, low: .30, lean: .34, look: you, rk: 0, goal: null, arrived: true, fall: 0, vel: 0 }); let on = true, y = H;
  birds.perch([[X + .1, H - .40, Z0 + 1.05, face + .5], [X + .1, H - .40, Z0 + 1.75, face - .9], [X + .1, H - .40, Z0 + 3.3, face + .2], [X + .1, H + 1.76, Z0 + 2.45, face + .9], [X + .1, H + 1.76, Z0 + 3.05, face - .4], [X - .05, H + .0, Z0 - .56, face + .7], [X + .1, H - .40, Z0 + 4.2, face]]);
  const halo = G.halo, dir = V(X - P.x, 0, Z0 - P.z).normalize(); halo.position.set(dir.x * 8, 2.2, dir.z * 8); halo.rotation.y = Math.atan2(-dir.x, -dir.z); g.tween(1.2, k => { halo.material.uniforms.a.value = .55 * k; });
  const tick = dt => { if (on) { nevar.pos.y = y; nevar.update(dt); } }; if (!L.crowTick) L.update.push(dt => L.crowTick?.(dt)); L.crowTick = tick;
  A.play('caw', [X, H, Z0], 1.6); await g.wait(.5); onSee?.(); g.turnTo = V(X, H + .52, Z0 + .3); g.turnRate = 2.2; g.tween(1.5, k => { g.fx.fov = -52 * ease(k); }); await g.wait(2.6); g.turnTo = null; await g.wait(.5);
  // he has seen you see him. He gets up without hurry, and the birds go with him
  nevar.kneel = 0; nevar.lean = .10; A.play('caw', [X, H, Z0], 1.0); await g.wait(.95); A.play('wings', [X, H, Z0], .8); const c = () => V(X, H + 1.0, nevar.pos.z);
  birds.away({ gap: .05, circle: { c, r: 1.5, h: .7 } }); for (let i = 0; i < 9; i++) birds.add(V(X + 1.2 + Math.random() * 1.5, H - 1.6 - Math.random() * 1.2, Z0 - 1 + Math.random() * 4), { circle: { c, r: 1.3, h: .6 }, speed: 6.5 + Math.random() * 2 });
  nevar.look = null; nevar.lean = .16; const go = { speed: .8, stop: .05 }; nevar.goTo(X + 3.4, Z0 + 2.0, go); g.tween(.9, k => { if (nevar.goal) nevar.goal.speed = .8 + 1.7 * k; }); await g.wait(1.25);
  // back over the ridge, away from the street, inside the birds; when they open there is nobody
  nevar.lean = .30; g.tween(.75, k => { y = H - 1.5 * k * k; }); await g.wait(.5); for (const b of birds.birds) if (b.on && b.goal) Object.assign(b.goal, { circle: null, to: V(X + 26 + Math.random() * 16, H + 9 + Math.random() * 9, Z0 + 10 + Math.random() * 26), life: b.goal.t + 7, speed: 7 + Math.random() * 3 }); await g.wait(.35); on = false; nevar.group.visible = false; nevar.group.removeFromParent(); g.tween(1.7, k => { g.fx.fov = -52 * (1 - ease(k)); }); g.tween(4, k => { halo.material.uniforms.a.value = .55 * (1 - k); }); await g.wait(1.5); g.wait(7).then(() => { if (L.crowTick === tick) L.crowTick = null; }); return true;
}
// a whole murder of them, up off the rooftops at once. They turn over the street and go
export function murder(g, L, n = 70) {
  const P = g.P; host ||= new Flock(n, { lo: true, sky: [.10, .09, .10] }); host.out(); host.into(L); const cx = P.x - Math.sin(P.yaw) * 12, cz = P.z - Math.cos(P.yaw) * 12, c = V(cx, 10.5, cz);
  host.perch(Array.from({ length: n }, (_, i) => { const s = i % 2 ? 1 : -1; return [s > 0 ? 14.5 + Math.random() * 1.2 : 4.5 - Math.random() * 1.2, 9.9 + Math.random() * .3, cz - 9 + Math.random() * 18, s > 0 ? -PI / 2 : PI / 2]; }));
  host.birds.forEach(b => host.lift(b, { wait: Math.random() * 1.7, circle: { c, r: 4.2, h: 1.5 }, spin: 1, rise: .35, h: Math.random() * 2.4, life: 13 })); const now = {}; L.hostTick = now; g.wait(5.6).then(() => { if (L.hostTick === now) host.birds.forEach(b => { if (b.on && b.goal) Object.assign(b.goal, { circle: null, to: V(cx + (Math.random() - .5) * 40, 34, cz + 60), speed: 9 }); }); }); g.wait(15).then(() => { if (L.hostTick === now) hideMurder(L); });
  for (const [t, s] of [[0, -1], [.4, 1], [1.0, -1], [1.5, 1], [2.3, -1]]) g.wait(t).then(() => { const x = s > 0 ? 14.4 : 4.8; A.play('wings', [x, 10, cz + Math.random() * 6 - 3], .8); A.play('caw', [x, 10, cz + Math.random() * 8 - 4], .9); });
}
export const hideMurder = L => { L.hostTick = null; host?.out(); };
