// Maggots you could pick up. They swell out of the ceiling, drop, land and crawl off, with threads of slime between them.
// All the movement happens on the graphics card, so a thousand cost little. The ones covering the walls are in world.js (ROT).
import { THREE, U } from './world.js';
const WARP = '#include <project_vertex>\n vF=-mvPosition.z;';
const HEAD = 'uniform float uT,uWarp,uRot; uniform vec4 uBend; attribute vec4 s; attribute vec4 at; varying vec3 vN; varying float vX,vF;';
const FHEAD = 'uniform vec3 uDayCol,uAmb,fogC; uniform float fogD; varying vec3 vN; varying float vX,vF; vec3 haze(vec3 c){ return mix(c,fogC,1.-exp(-fogD*fogD*vF*vF)); }';
const bodyV = `${HEAD}
void main(){
  float P=7.+s.x*7., t=mod(uT+s.y*P*3.,P), on=step(s.z,uRot*uRot*1.05)*step(.02,uRot), hang=1.4+s.w, f=max(0.,t-hang), T0=sqrt(max(0.,(at.y-at.w)/4.9)), g=min(f,T0), land=step(T0,f), L=max(0.,f-T0);
  float k=uT*(3.+s.w*4.)+s.x*50.; vec3 q=position; q.x*=1.+.14*sin(k*1.3); q.y+=(q.x*q.x*900.-.35)*.012*sin(k); q.z+=q.x*.35*sin(k*.7);
  float tilt=mix(1.57,mix(f*7.*(s.w-.5),0.,land),step(.001,f)), a=s.x*44.+L*.3*sin(s.y*30.), ct=cos(tilt), st=sin(tilt), ca=cos(a), sa=sin(a);
  mat3 R=mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca)*mat3(ct,st,0.,-st,ct,0.,0.,0.,1.);
  float grow=smoothstep(0.,hang,t)*smoothstep(P,P-.8,t)*(.8+s.w*.7)*on;
  vec3 c=vec3(at.x,mix(at.y-.02*smoothstep(0.,hang,t),at.w+.012,land),at.z); c.y-=(1.-land)*4.9*g*g; c.xz+=vec2(ca,-sa)*L*.03;
  vec3 transformed=c+R*q*grow; vN=R*normal; vX=position.x/.026;
  ${WARP} }`;
const bodyF = `${FHEAD}
void main(){ vec3 n=normalize(vN); vec3 c=mix(vec3(1.,.90,.66),vec3(.62,.40,.20),smoothstep(.2,1.,-n.y))*(.84+.16*sin(vX*24.)); c=mix(c,vec3(.07,.03,.015),smoothstep(.82,.92,vX));
  float sp=pow(max(0.,dot(n,normalize(vec3(.2,.9,.35)))),40.); gl_FragColor=vec4(haze(c*(uDayCol*.42+uAmb)*(.55+.45*n.y)+sp*.3*uDayCol),1.); }`;
// a thread that lets itself down, thins, and falls
export const slimeV = `${HEAD}
void main(){
  float P=3.+s.x*5., t=mod(uT+s.y*P*3.,P), h=P*.72, len=(.10+s.w*.9)*pow(min(t/h,1.),2.2)+.02, f=max(0.,t-h), y=position.y, e=(y+.97)*len*42.;
  float w=.0022+.004*exp(y*len*30.)*(1.-step(.001,f))+exp(-e*e)*.0085; vec3 transformed=vec3(at.x+position.x*w+.012*sin(uT*1.3+s.x*30.)*y*y,max(at.w,at.y-4.9*f*f+y*len),at.z+position.z*w);
  if(s.z>uRot*1.1||uRot<.02) transformed.y=-9.; vN=vec3(position.x,.3,position.z); vX=0.;
  ${WARP} }`;
const slimeF = `${FHEAD}
void main(){ float sp=pow(max(0.,dot(normalize(vN),normalize(vec3(.4,.5,.7)))),18.); gl_FragColor=vec4(haze(vec3(.34,.22,.08)*(uDayCol*.4+uAmb)+sp*.5*uDayCol),1.); }`;

// spot() gives [x, height it hangs from, z, height it lands at]
export function rain(spot, fog, n = 1500, threads = 420) {
  const u = { uT: U.uT, uWarp: U.uWarp, uRot: U.uRot, uBend: U.uBend, uDayCol: U.uDayCol, uAmb: U.uAmb, fogC: { value: new THREE.Color(fog[0]) }, fogD: { value: fog[1] } };
  const body = new THREE.SphereGeometry(1, 9, 14); body.rotateZ(-Math.PI / 2); const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), w = .0072 * Math.sqrt(Math.max(0, 1 - x ** 6)) * (1 - .45 * Math.max(0, x)), l = Math.hypot(p.getY(i), p.getZ(i)) || 1; p.setXYZ(i, x * .026, p.getY(i) / l * w, p.getZ(i) / l * w); } body.computeVertexNormals();
  const thread = new THREE.CylinderGeometry(1, 1, 1, 7, 18, true); thread.translate(0, -.5, 0); const out = new THREE.Group();
  for (const [base, v, f, c] of [[body, bodyV, bodyF, n], [thread, slimeV, slimeF, threads]]) {
    const g = new THREE.InstancedBufferGeometry(), s = new Float32Array(c * 4), at = new Float32Array(c * 4); g.index = base.index; for (const k of ['position', 'normal']) g.setAttribute(k, base.attributes[k]);
    for (let i = 0; i < c; i++) { for (let k = 0; k < 4; k++) s[i * 4 + k] = Math.random(); at.set(spot(), i * 4); }
    g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = c;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { DREAM: 1 }, uniforms: u, vertexShader: v, fragmentShader: f })); m.frustumCulled = false; out.add(m);
  }
  return out;
}
// what the ceiling lets down, and what gathers underneath it: both grow from flat as the room turns
export function melt(S, H, spot) {
  const drop = S.thing(b => { for (let i = 0; i < 110; i++) { const [x, , z] = spot(), big = Math.random() ** 2, L = .16 + big * 1.15, w = .05 + big * .10, pts = []; for (let k = 0; k <= 14; k++) { const t = k / 14; pts.push(new THREE.Vector2(k === 14 ? .0001 : w * (.16 + 1.9 * Math.exp(-t * 7) + .42 * Math.exp(-(((t - .9) / .07) ** 2)) + .06 * Math.sin(t * 17 + i)), -t * L)); } b.add('cloth', new THREE.LatheGeometry(pts.reverse(), 12), [x, 0, z], undefined, 1, 0x8a6a42); } }, [0, H + .01, 0]);
  const heap = S.thing(b => { for (let i = 0; i < 26; i++) { const [x, , z, y] = spot(); if (y) continue; b.add('cloth', new THREE.SphereGeometry(1, 22, 10, 0, 6.3, 0, 1.57), [x, 0, z], undefined, [.12 + Math.random() * .28, .03 + Math.random() * .13, .12 + Math.random() * .26], 0x8a6a42); } }, [0, .001, 0]);
  return k => { const d = Math.max(0, k - .08) / .8, h = Math.max(0, k - .5) / .5; drop.visible = d > 0; heap.visible = h > 0; drop.scale.y = Math.max(.001, Math.min(1.12, d)); heap.scale.y = Math.max(.001, h); };
}
