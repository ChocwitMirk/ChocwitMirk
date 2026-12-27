// Adapted from It's Just a Dream (js/world.js): per-level height, four lamp colours, glossy surfaces, fur.
// World: grid floor plans, thin walls, baked per-vertex light, shared materials.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };
export const CS = 1.2;

// ---------- shared shader uniforms ----------
export const U = {
  uT: { value: 0 }, uWarp: { value: 0 }, uTrip: { value: 0 },
  uLampCols: { value: [0, 1, 2, 3].map(() => new THREE.Color(1, 1, 1)) }, uH: { value: 2.8 }, uLampOn: { value: new THREE.Vector4(1, 1, 1, 1) },
  uDayCol: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(0, 0, 0) },
  uGrid: { value: null }, uGridSize: { value: new THREE.Vector2(1, 1) }, uWet: { value: 0.5 },
  uMir: { value: null }, uMirPV: { value: new THREE.Matrix4() }, uMirOn: { value: 0 }, uPD: { value: null }, uPDn: { value: new THREE.Vector4(1, 1, .04, 140) }, uSoft: { value: 0 },
};
// Space itself bends: everything beyond arm's reach sways, tilts and twists with uWarp.
THREE.ShaderChunk.project_vertex += `
#ifdef DREAM
{ float d0=length(mvPosition.xz); float k=max(0.,d0-2.2);
  float tw=uWarp*k*.035*sin(uT*.21); float c=cos(tw), s=sin(tw);
  mvPosition.xy=mat2(c,s,-s,c)*mvPosition.xy;
  mvPosition.x+=uWarp*k*k*.010*sin(uT*.29);
  mvPosition.y+=uWarp*k*k*.006*sin(uT*.23+1.7);
  gl_Position=projectionMatrix*mvPosition; }
#endif`;

// one small tile of wear, shared by every surface: slope in red and green, light and dark in blue
let fineT = null;
function fineTex() {
  if (fineT) return fineT; const N = 512, h = new Float32Array(N * N); let sd = 9123; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, W = i => (i % N + N) % N;
  for (const [n, a] of [[16, .30], [48, .30], [128, .34], [256, .30]]) { const g = Float32Array.from({ length: n * n }, r); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * n, v = y / N * n, i = u | 0, j = v | 0, fx = u - i, fy = v - j, tx = fx * fx * (3 - 2 * fx), ty = fy * fy * (3 - 2 * fy), i1 = (i + 1) % n, j1 = (j + 1) % n; h[y * N + x] += a * ((g[j * n + i] * (1 - tx) + g[j * n + i1] * tx) * (1 - ty) + (g[j1 * n + i] * (1 - tx) + g[j1 * n + i1] * tx) * ty); } }
  for (let k = 0; k < 900; k++) { const x = r() * N, y = r() * N, R = .8 + r() * r() * 4.2, d = .10 + r() * .22; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const q = Math.hypot(i, j) / R; if (q < 1) h[W(y + j | 0) * N + W(x + i | 0)] -= d * (1 - q * q); } }
  for (let k = 0; k < 90; k++) { let x = r() * N, y = r() * N, a = r() * 6.3; const l = 20 + r() * 90, d = .05 + r() * .10; for (let i = 0; i < l; i++) { a += (r() - .5) * .12; x += Math.cos(a); y += Math.sin(a); h[W(y | 0) * N + W(x | 0)] -= d; } }
  let m = 0; for (const q of h) m += q; m /= h.length; const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), B = q => Math.max(0, Math.min(255, 127.5 + q * 127.5)); for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const p = (y * N + i) * 4; im.data[p] = B((h[y * N + W(i + 1)] - h[y * N + W(i - 1)]) * 1.6); im.data[p + 1] = B((h[W(y - 1) * N + i] - h[W(y + 1) * N + i]) * 1.6); im.data[p + 2] = B((h[y * N + i] - m) * 1.5); im.data[p + 3] = 255; } x.putImageData(im, 0, 0);
  fineT = new THREE.CanvasTexture(c); fineT.wrapS = fineT.wrapT = THREE.RepeatWrapping; fineT.anisotropy = 8; return fineT;
}
export function dreamMat(params, { floor = false, dyn = null, wall = false, glow = 0, byDay = false, hook = null, key = '' } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true, shadowSide: THREE.DoubleSide, ...params });
  m.defines = { ...m.defines, DREAM: 1 };
  if (floor) m.defines.D_FLOOR = 1;
  if (dyn) m.defines.D_DYN = 1;
  if (wall) m.defines.D_WALL = 1;
  if (glow) m.defines.D_GLOW = glow.toFixed(2); if (byDay) m.defines.D_BYDAY = 1; // lit through by the sky, so it goes out at night
  const fine = !dyn && !glow && params.bumpMap && params.map && !params.transparent; if (fine) { m.defines.D_FINE = 1; }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    if (fine) s.uniforms.uFine = { value: fineTex() };
    if (dyn) Object.assign(s.uniforms, dyn);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uT,uWarp; varying vec4 vL; varying vec2 vD; varying vec3 vW;
      #ifdef D_FINE
      varying vec3 vO; varying vec3 vOn;
      #endif
      #ifndef D_DYN
      attribute vec4 bl; attribute vec2 bd;
      #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vW=(modelMatrix*vec4(transformed,1.)).xyz;
      #ifdef D_FINE
      vO=position; vOn=normal;
      #endif
      #ifndef D_DYN
      vL=bl; vD=bd;
      #else
      vL=vec4(0.); vD=vec2(0.);
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uT,uTrip,uWet; uniform vec4 uLampOn; uniform vec3 uLampCols[4],uDayCol,uAmb; uniform float uH;
      vec3 lampRGB(vec4 l){ l*=uLampOn; return l.x*uLampCols[0]+l.y*uLampCols[1]+l.z*uLampCols[2]+l.w*uLampCols[3]; } uniform sampler2D uGrid,uMir; uniform vec2 uGridSize; uniform mat4 uMirPV; uniform float uMirOn;
      varying vec4 vL; varying vec2 vD; varying vec3 vW;
      #ifdef D_FINE
      varying vec3 vO; varying vec3 vOn; uniform sampler2D uFine; vec4 gF; vec3 gT,gB;
      #endif
      #ifdef D_DYN
      uniform vec4 uDL; uniform vec2 uDD; uniform vec3 uTint;
      #endif`)
      .replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec2 muv=vMapUv;
        #if defined(D_WALL)||defined(D_FLOOR)
          muv+=uTrip*.02*vec2(sin(vW.y*5.+uT*.6+vW.x*2.)+sin(vW.y*11.-uT*.4),cos((vW.x+vW.z)*4.+uT*.5));
        #endif
        vec4 sampledDiffuseColor=texture2D(map,muv);
        diffuseColor*=sampledDiffuseColor;
        #ifdef D_FINE
        { // pores, chips and scratches at two sizes, laid flat on whichever way the surface faces; they fade out with distance
          vec3 an=abs(vOn); vec2 fu; if(an.y>an.x&&an.y>an.z){ fu=vO.xz; gT=vec3(1.,0.,0.); gB=vec3(0.,0.,1.); } else if(an.x>an.z){ fu=vO.zy; gT=vec3(0.,0.,1.); gB=vec3(0.,1.,0.); } else { fu=vO.xy; gT=vec3(1.,0.,0.); gB=vec3(0.,1.,0.); }
          vec4 a=texture2D(uFine,fu*2.3), b=texture2D(uFine,fu*.71+.37); gF=vec4((a.rg-.5)+(b.rg-.5)*.7,a.b,b.b); float near=1.-smoothstep(5.,16.,length(vW-cameraPosition));
          diffuseColor.rgb*=1.+((a.b-.5)*.62+(b.b-.5)*.46)*mix(.45,1.,near); gF.xy*=near; }
        #endif
      #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef D_FINE
        normal=normalize(normal-(viewMatrix*vec4(gT*gF.x+gB*gF.y,0.)).xyz*.55*faceDirection*smoothstep(.18,.62,roughnessFactor)); /* water stays flat */
      #endif`)
      .replace('#include <opaque_fragment>', `
      { vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
        float bmp=clamp(1.+1.3*dot(normal-nonPerturbedNormal,up),.3,1.7);
        #ifdef D_DYN
          float w=.62+.38*dot(normal,up);
          vec3 bk=(lampRGB(uDL)+uDD.x*uDayCol)*w+uAmb*(.6+.4*w);
          diffuseColor.rgb*=uTint;
        #else
          vec3 bk=lampRGB(vL)+vD.x*uDayCol+uAmb*vD.y;
        #endif
        outgoingLight+=diffuseColor.rgb*bk*bmp;
        { float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.); outgoingLight+=bk*pow(1.-nv,4.)*pow(1.-roughnessFactor,2.)*.55; }
        #ifdef D_FLOOR
          vec3 V=normalize(vW-cameraPosition); vec3 R=vec3(V.x,max(-V.y,.04),V.z);
          float gr=pow(1.-roughnessFactor,2.);
          vec2 hp=vW.xz+R.xz*(uH/R.y); vec2 dir=normalize(R.xz+1e-4)*.16;
          vec4 g=vec4(0.); for(int i=-2;i<=2;i++) g+=texture2D(uGrid,(hp+dir*float(i))/uGridSize)*.2;
          float fr=.035+.5*pow(1.-max(-V.y,0.),4.);
          outgoingLight+=lampRGB(g)*fr*uWet*gr*6.*smoothstep(16.,4.,length(hp-vW.xz));
        #endif
        #ifdef D_FLOOR
          if(uMirOn>0.){ vec4 mq=uMirPV*vec4(vW,1.); vec2 mu=mq.xy/mq.w*.5+.5; vec3 bn=normal-nonPerturbedNormal; mu+=bn.xy*(.10+.25*gr);
            float sp=(1.-gr)*.020+.0012; vec3 rc=vec3(0.); for(int i=0;i<9;i++){ float a=float(i)*2.4, rr=sqrt(float(i)/9.); rc+=min(texture2D(uMir,clamp(mu+vec2(cos(a),sin(a)*2.2)*rr*sp,.003,.997)).rgb,vec3(5.)); }
            float nv=clamp(-V.y,0.,1.); outgoingLight+=rc/9.*(.06+.94*pow(1.-nv,3.2))*smoothstep(.03,.75,gr)*uMirOn; }
        #endif
        #ifdef D_GLOW
          #ifdef D_BYDAY
          outgoingLight+=diffuseColor.rgb*float(D_GLOW)*min(1.,uDayCol.r);
          #else
          outgoingLight+=diffuseColor.rgb*float(D_GLOW);
          #endif
        #endif
      }
      #include <opaque_fragment>`);
    hook?.(s);
  };
  m.customProgramCacheKey = () => JSON.stringify(m.defines) + key;
  return m;
}
export const dynUniforms = () => ({ uDL: { value: new THREE.Vector4(0, 0, 0, 0) }, uDD: { value: new THREE.Vector2(0, 1) }, uTint: { value: new THREE.Color(1, 1, 1) } });

// ---------- geometry batching ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export function mtx(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  _e.set(r[0], r[1], r[2], 'YXZ'); _q.setFromEuler(_e);
  if (typeof s === 'number') _s.set(s, s, s); else _s.set(...s);
  return new THREE.Matrix4().compose(_v.set(...p), _q, _s);
}
export class Batch {
  constructor(parent = new THREE.Matrix4()) { this.lists = {}; this.stack = [parent]; }
  get top() { return this.stack[this.stack.length - 1]; }
  push(p, r, s) { this.stack.push(this.top.clone().multiply(mtx(p, r, s))); return this; }
  pop() { this.stack.pop(); return this; }
  add(mat, geo, p, r, s, color = 0xffffff, lamp = -1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(_m.copy(this.top).multiply(mtx(p, r, s)));
    const n = g.attributes.position.count;
    if (!g.attributes.color) {
      _c.set(color); const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    g.computeBoundingBox(); g.boundingBox.getSize(_v); g.userData = { lamp, ax: _v.x > _v.y && _v.x > _v.z ? 0 : _v.y > _v.z ? 1 : 2 };
    (this.lists[mat] ||= []).push(g); return this;
  }
  merged(mat) {
    const L = this.lists[mat]; let n = 0; for (const g of L) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2), C = new Float32Array(n * 3), lamp = new Int8Array(n), ax = new Int8Array(n);
    let o = 0;
    for (const g of L) {
      const c = g.attributes.position.count;
      P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) T.set(g.attributes.uv.array, o * 2); C.set(g.attributes.color.array, o * 3);
      lamp.fill(g.userData.lamp, o, o + c); ax.fill(g.userData.ax, o, o + c); o += c;
    }
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    b.setAttribute('uv', new THREE.BufferAttribute(T, 2)); b.setAttribute('color', new THREE.BufferAttribute(C, 3));
    b.userData.lamp = lamp; b.userData.ax = ax; return b;
  }
}
// rounded box: subdivided cube whose vertices are pulled onto a rounded hull
const rbCache = new Map();
export function rbox(w, h, d, r = 0.03, seg = 2) {
  const key = [w, h, d, r, seg].join(); if (rbCache.has(key)) return rbCache.get(key);
  r = Math.min(r, w / 2, h / 2, d / 2);
  const n = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, N = g.attributes.normal;
  const half = [w / 2 - r, h / 2 - r, d / 2 - r], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)], q = [], c = [];
    a.forEach((t, k) => { // remap grid lines so all but the middle strip sits inside the rounded edge
      const idx = Math.round((t + .5) * n), side = idx <= seg ? -1 : 1, f = side < 0 ? 1 - idx / seg : (idx - seg - 1) / seg;
      c[k] = side * half[k]; q[k] = side * Math.tan(f * Math.PI / 4);
    });
    v.set(...q).normalize(); N.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, c[0] + v.x * r, c[1] + v.y * r, c[2] + v.z * r);
  }
  rbCache.set(key, g); return g;
}
export function limb(a, b, r1, r2, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const pts = []; for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(t) * r1 + .0001, -Math.cos(t) * r1)); }
  for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(t) * r2 + .0001, L + Math.sin(t) * r2)); }
  const g = new THREE.LatheGeometry(pts, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  g.translate(...a); return g;
}

// ---------- floor plan ----------
// edge states: 0 open, 1 wall, 2 window, 3 shut door (never opens), 4 archway, 5 real door or gate, 6 grating (seen through, not walked through)
// boxes: [x0, z0, x1, z1, underside]: with an underside you can crouch beneath it
export class Plan {
  constructor(W, D, H = 2.8) {
    this.H = H; this.W = W; this.D = D; this.id = new Array(W * D).fill(''); this.forced = new Map();
    this.lamps = []; this.boxes = []; this.doors = []; this.labels = new Map(); this.rails = new Set();
  }
  rect(id, x, z, w, d) { for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) this.id[i + j * this.W] = id; return this; }
  at(x, z) { return x < 0 || z < 0 || x >= this.W || z >= this.D ? '' : this.id[x + z * this.W]; }
  // edge 'v',x,z is between (x-1,z) and (x,z); 'h',x,z is between (x,z-1) and (x,z)
  set(o, x, z, state, label) { this.forced.set(o + x + ',' + z, state); if (label !== undefined) this.labels.set(o + x + ',' + z, label); return this; }
  edge(o, x, z) {
    const f = this.forced.get(o + x + ',' + z); if (f !== undefined) return f;
    const a = o === 'v' ? this.at(x - 1, z) : this.at(x, z - 1), b = this.at(x, z);
    return a === b ? 0 : 1;
  }
  sees(s) { return s === 0 || s === 4 || s === 5 || s === 6 || s === 7; } // 7: a railing, which stops you but not your eyes
  // light / sight visibility along the floor plan
  vis(x0, z0, x1, z1, walk = false) { // walk: can she go straight there, not just see it
    const open = e => this.sees(e) && !(walk && (e === 6 || e === 7));
    x0 /= CS; z0 /= CS; x1 /= CS; z1 /= CS;
    let cx = Math.floor(x0), cz = Math.floor(z0); const ex = Math.floor(x1), ez = Math.floor(z1);
    const dx = x1 - x0, dz = z1 - z0, sx = Math.sign(dx), sz = Math.sign(dz);
    let tx = dx ? ((sx > 0 ? cx + 1 : cx) - x0) / dx : 9, tz = dz ? ((sz > 0 ? cz + 1 : cz) - z0) / dz : 9;
    const ax = dx ? Math.abs(1 / dx) : 9, az = dz ? Math.abs(1 / dz) : 9;
    for (let n = 0; n < 60 && (cx !== ex || cz !== ez); n++) {
      if (tx < tz) { if (tx > 1) break; if (!open(this.edge('v', sx > 0 ? cx + 1 : cx, cz))) return false; cx += sx; tx += ax; }
      else { if (tz > 1) break; if (!open(this.edge('h', cx, sz > 0 ? cz + 1 : cz))) return false; cz += sz; tz += az; }
    }
    return true;
  }
  lamp(x, z, g = 0, i = 1, y = this.H - .12, panel = true) { this.lamps.push({ x: x * CS, z: z * CS, y, g, i, panel }); return this; }
  finish() {
    this.wins = [...(this.skylights || [])];
    for (let z = 0; z <= this.D; z++) for (let x = 0; x <= this.W; x++) for (const o of 'vh') if (this.edge(o, x, z) === 2) {
      const inner = this.at(x, z) !== '';
      const s = inner ? 1 : -1;
      this.wins.push({ o, x: (o === 'v' ? x : x + .5) * CS, z: (o === 'v' ? z + .5 : z) * CS, nx: o === 'v' ? s : 0, nz: o === 'v' ? 0 : s, y: 1.6 });
    }
    // light that has bounced around: one value per cell, spread through open edges
    const n = this.W * this.D; let g = new Float32Array(n * 5);
    for (let z = 0; z < this.D; z++) for (let x = 0; x < this.W; x++) if (this.at(x, z)) {
      const d = this.direct((x + .5) * CS, 1.2, (z + .5) * CS, 0, 0, 0); for (let k = 0; k < 5; k++) g[(x + z * this.W) * 5 + k] = d[k];
    }
    const src = g.slice();
    for (let it = 0; it < 14; it++) {
      const h = new Float32Array(n * 5);
      for (let z = 0; z < this.D; z++) for (let x = 0; x < this.W; x++) if (this.at(x, z)) {
        const i = (x + z * this.W) * 5, nb = [];
        if (this.at(x - 1, z) && this.sees(this.edge('v', x, z))) nb.push(i - 5); if (this.at(x + 1, z) && this.sees(this.edge('v', x + 1, z))) nb.push(i + 5);
        if (this.at(x, z - 1) && this.sees(this.edge('h', x, z))) nb.push(i - this.W * 5); if (this.at(x, z + 1) && this.sees(this.edge('h', x, z + 1))) nb.push(i + this.W * 5);
        for (let k = 0; k < 5; k++) { let s = g[i + k] * 2; for (const b of nb) s += g[b + k]; h[i + k] = .30 * src[i + k] + .72 * s / (nb.length + 2); }
      }
      g = h;
    }
    this.gi = g; return this;
  }
  direct(x, y, z, nx, ny, nz) {
    const o = [0, 0, 0, 0, 0], flat = !(nx || ny || nz);
    for (const l of this.lamps) {
      const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 60) continue;
      const d = Math.sqrt(d2), nl = flat ? .5 : Math.max(0, (nx * dx + ny * dy + nz * dz) / d * .85 + .15); if (nl <= 0) continue;
      if (!this.vis(x, z, l.x, l.z)) continue;
      o[l.g] += l.i * 2.3 * nl * Math.max(.2, l.panel ? dy / d : .8) / (d2 + .7);
    }
    for (const w of this.wins) {
      const dx = w.x + w.nx * .05 - x, dy = w.y - y, dz = w.z + w.nz * .05 - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 70) continue;
      const d = Math.sqrt(d2), nl = flat ? .5 : Math.max(0, (nx * dx + ny * dy + nz * dz) / d * .8 + .2), e = -(w.nx * dx + w.nz * dz) / d;
      if (e <= 0 || nl <= 0 || !this.vis(x, z, w.x + w.nx * .1, w.z + w.nz * .1)) continue;
      o[4] += 1.5 * nl * e / (d2 + .8);
    }
    return o;
  }
  bounce(x, z, out) {
    const fx = x / CS - .5, fz = z / CS - .5, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const hx = Math.floor(x / CS), hz = Math.floor(z / CS); let W = 0; out.fill(0);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const cx = ix + i, cz = iz + j; if (!this.at(cx, cz)) continue;
      if ((cx !== hx || cz !== hz) && !this.vis((hx + .5) * CS, (hz + .5) * CS, (cx + .5) * CS, (cz + .5) * CS)) continue;
      const w = (i ? tx : 1 - tx) * (j ? tz : 1 - tz) + 1e-4; W += w; for (let k = 0; k < 5; k++) out[k] += this.gi[(cx + cz * this.W) * 5 + k] * w;
    }
    if (W) for (let k = 0; k < 5; k++) out[k] /= W; return out;
  }
  ao(x, y, z, nx, ny, nz) {
    let a = 1; const f = (d, k) => { if (d < .55) a *= 1 - k * Math.pow(1 - Math.max(0, d) / .55, 2); };
    if (ny < .8) f(y, .5); if (ny > -.8) f(this.H - y, .4);
    const cx = Math.floor(x / CS), cz = Math.floor(z / CS), ux = x - cx * CS, uz = z - cz * CS;
    if (Math.abs(nx) < .8) { if (!this.sees(this.edge('v', cx, cz))) f(ux, .45); if (!this.sees(this.edge('v', cx + 1, cz))) f(CS - ux, .45); }
    if (Math.abs(nz) < .8) { if (!this.sees(this.edge('h', cx, cz))) f(uz, .45); if (!this.sees(this.edge('h', cx, cz + 1))) f(CS - uz, .45); }
    return a;
  }
  bake(geo) {
    const P = geo.attributes.position.array, N = geo.attributes.normal.array, n = P.length / 3, lamp = geo.userData.lamp;
    const bl = new Float32Array(n * 4), bd = new Float32Array(n * 2), b = new Float32Array(5), memo = new Map();
    for (let i = 0; i < n; i++) {
      if (lamp[i] >= 0) { bl[i * 4 + lamp[i]] = 3.4; continue; }
      const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], x = P[i * 3] + nx * .07, y = P[i * 3 + 1] + ny * .05, z = P[i * 3 + 2] + nz * .07;
      const key = Math.round(x * 30) + '|' + Math.round(y * 30) + '|' + Math.round(z * 30) + '|' + Math.round(nx * 3) + Math.round(ny * 3) + Math.round(nz * 3);
      let r = memo.get(key);
      if (!r) {
        const d = this.direct(x, y, z, nx, ny, nz); this.bounce(x, z, b); const a = this.ao(x, y, z, nx, ny, nz);
        r = [0, 0, 0, 0, 0, a]; for (let k = 0; k < 5; k++) r[k] = (d[k] + b[k] * .62) * a; memo.set(key, r);
      }
      bl.set(r.slice(0, 4), i * 4); bd[i * 2] = r[4]; bd[i * 2 + 1] = r[5];
    }
    geo.setAttribute('bl', new THREE.BufferAttribute(bl, 4)); geo.setAttribute('bd', new THREE.BufferAttribute(bd, 2)); return geo;
  }
  sample(x, y, z, u) { // light for things that move
    if (!this.at(Math.floor(x / CS), Math.floor(z / CS))) return;
    const d = this.direct(x, y, z, 0, 0, 0), b = this.bounce(x, z, new Float32Array(5));
    const k = .66; u.uDL.value.set((d[0] + b[0] * .6) * k, (d[1] + b[1] * .6) * k, (d[2] + b[2] * .6) * k, (d[3] + b[3] * .6) * k); u.uDD.value.set((d[4] + b[4] * .6) * k, .8);
  }
  gridTex() {
    const k = 8, w = this.W * k, h = this.D * k, a = new Uint8Array(w * h * 4), px = CS / k;
    for (const l of this.lamps) if (l.panel) {
      for (let z = l.z - .34; z < l.z + .34; z += px) for (let x = l.x - .62; x < l.x + .62; x += px) {
        const i = Math.floor(x / px) + Math.floor(z / px) * w; if (i >= 0 && i < w * h) a[i * 4 + l.g] = 255;
      }
    }
    const t = new THREE.DataTexture(a, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  solid(o, x, z) { const s = this.edge(o, x, z); if (s === 5) { const d = this.doors.find(d => d.o === o && d.x === x && d.z === z); return !d || d.open < .55; } return s === 1 || s === 2 || s === 3 || s === 6 || s === 7; }
  // push a circle out of walls and furniture
  collide(p, r, h = 1.7) {
    for (let it = 0; it < 3; it++) {
      const cx = Math.floor(p.x / CS), cz = Math.floor(p.z / CS);
      for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) for (const o of 'vh') {
        const x = cx + i, z = cz + j; if (!this.solid(o, x, z)) continue;
        const ax = x * CS, az = z * CS, qx = o === 'h' ? Math.min(Math.max(p.x, ax), ax + CS) : ax, qz = o === 'v' ? Math.min(Math.max(p.z, az), az + CS) : az;
        this.push(p, qx, qz, r + .07);
      }
      for (const b of this.boxes) if (!b.off && (b[4] || 0) < h) this.push(p, Math.min(Math.max(p.x, b[0]), b[2]), Math.min(Math.max(p.z, b[1]), b[3]), r);
    }
  }
  push(p, qx, qz, r) { const dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz); if (d < r && d > 1e-5) { p.x = qx + dx / d * r; p.z = qz + dz / d * r; } }
  // ---------- finding a way round the furniture ----------
  // a fine map of where somebody this wide can stand. 0 free, 1 furniture, 2 wall. Doors count as open: whoever is walking has one opened for them
  room(r) {
    const sig = this.boxes.reduce((s, b, i) => s + (b.off ? i + 1 : 0) * 7 + b[0] * 3 + b[1] * 5 + b[2] + b[3] * 2, this.boxes.length), key = Math.round(r * 100), M = this.rooms ||= new Map(), was = M.get(key); if (was && was.sig === sig) return was;
    const S = 8, st = CS / S, w = this.W * S, h = this.D * S, g = new Uint8Array(w * h), mark = (x0, z0, x1, z1, v, q) => { for (let j = Math.max(0, Math.floor((z0 - q) / st)); j <= Math.min(h - 1, Math.floor((z1 + q) / st)); j++) for (let i = Math.max(0, Math.floor((x0 - q) / st)); i <= Math.min(w - 1, Math.floor((x1 + q) / st)); i++) { const x = (i + .5) * st, z = (j + .5) * st; if (Math.hypot(x - Math.min(Math.max(x, x0), x1), z - Math.min(Math.max(z, z0), z1)) < q) g[i + j * w] = Math.max(g[i + j * w], v); } };
    for (const b of this.boxes) if (!b.off && (b[4] || 0) < 1.7) mark(b[0], b[1], b[2], b[3], 1, r);
    for (let z = 0; z <= this.D; z++) for (let x = 0; x <= this.W; x++) for (const o of 'vh') { const e = this.edge(o, x, z); if (e === 1 || e === 2 || e === 3 || e === 6 || e === 7) mark(x * CS, z * CS, o === 'h' ? (x + 1) * CS : x * CS, o === 'v' ? (z + 1) * CS : z * CS, 2, Math.min(r, .24) + .05); }
    const R = { sig, g, w, h, st }; M.set(key, R); return R;
  }
  taken(x, z, r) { const m = this.room(r), i = Math.floor(x / m.st), j = Math.floor(z / m.st); return i < 0 || j < 0 || i >= m.w || j >= m.h ? 0 : m.g[i + j * m.w]; }
  clear(ax, az, bx, bz, r) { const m = this.room(r), d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (m.st * .5)); for (let k = 0; k <= n; k++) { const t = k / (n || 1); if (this.taken(ax + (bx - ax) * t, az + (bz - az) * t, r)) return false; } return true; }
  // the way from a to b as a few straight lines. Squeezing past furniture is possible but dear, so it only happens where there is no other way (a chair somebody means to sit on)
  route(ax, az, bx, bz, r = .28) {
    if (this.clear(ax, az, bx, bz, r)) return [[bx, bz]]; const m = this.room(r), { g, w, h, st } = m, C = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v / st))), pad = 28, i0 = Math.max(0, Math.min(C(ax, w), C(bx, w)) - pad), i1 = Math.min(w - 1, Math.max(C(ax, w), C(bx, w)) + pad), j0 = Math.max(0, Math.min(C(az, h), C(bz, h)) - pad), j1 = Math.min(h - 1, Math.max(C(az, h), C(bz, h)) + pad), W = i1 - i0 + 1, H = j1 - j0 + 1, N = W * H, G = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [], s = C(ax, w) - i0 + (C(az, h) - j0) * W, e = C(bx, w) - i0 + (C(bz, h) - j0) * W, ex = e % W, ez = (e - ex) / W;
    const push = (f, n) => { let i = heap.length; heap.push([f, n]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    G[s] = 0; push(0, s); while (heap.length) { const n = pop()[1]; if (done[n]) continue; done[n] = 1; if (n === e) break; const x = n % W, z = (n - x) / W; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const q = X + Z * W; if (done[q]) continue; const t = g[X + i0 + (Z + j0) * w], c = G[n] + Math.hypot(dx, dz) * (t === 2 ? 400 : t === 1 ? 30 : 1); if (c < G[q]) { G[q] = c; from[q] = n; push(c + Math.hypot(X - ex, Z - ez), q); } } }
    const P = []; for (let n = e; n >= 0 && n !== s; n = from[n]) { const x = n % W; P.push([(x + i0 + .5) * st, ((n - x) / W + j0 + .5) * st]); } P.reverse(); if (!P.length) return [[bx, bz]]; P[P.length - 1] = [bx, bz]; const out = []; let cx = ax, cz = az, k = 0; while (k < P.length) { let far = k; for (let q = P.length - 1; q > k; q--) if (this.clear(cx, cz, P[q][0], P[q][1], r)) { far = q; break; } out.push(P[far]); [cx, cz] = P[far]; k = far + 1; } return out;
  }
  path(ax, az, bx, bz) { // next cells from a to b
    const W = this.W, s = Math.floor(bx / CS) + Math.floor(bz / CS) * W, e = Math.floor(ax / CS) + Math.floor(az / CS) * W, prev = new Map([[s, -1]]), q = [s];
    while (q.length) {
      const c = q.shift(); if (c === e) break; const x = c % W, z = (c - x) / W;
      const go = (o, ex, ez, n) => { const t = this.edge(o, ex, ez); if ((t === 0 || t === 4 || (t === 5 && !this.solid(o, ex, ez))) && !prev.has(n) && this.id[n]) { prev.set(n, c); q.push(n); } };
      go('v', x, z, c - 1); go('v', x + 1, z, c + 1); go('h', x, z, c - W); go('h', x, z + 1, c + W);
    }
    const out = []; let c = prev.get(e); if (c === undefined) return null;
    while (c !== -1 && c !== undefined) { out.push([(c % W + .5) * CS, (Math.floor(c / W) + .5) * CS]); c = prev.get(c); } return out;
  }
}
