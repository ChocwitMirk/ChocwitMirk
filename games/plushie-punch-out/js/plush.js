'use strict';
// Builds the stuffed animals: one skinned mesh per fighter, layered fur shells, felt outfits,
// button eyes, and the shader that shows rips, x-ray, ice, scorch and unravelling.
const D2R = Math.PI / 180;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const furNoise = (() => {
  const n = 256, d = new Uint8Array(n * n * 4), r = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) r[i] = Math.random();
  const low = (x, y, s) => { // tiling value noise
    const g = n / s, fx = x / s, fy = y / s, x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0;
    const h = (a, b) => { const q = Math.sin(((a % g) * 127.1 + (b % g) * 311.7 + s)) * 43758.5; return q - Math.floor(q); };
    const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    return lerp(lerp(h(x0, y0), h(x0 + 1, y0), su), lerp(h(x0, y0 + 1), h(x0 + 1, y0 + 1), su), sv);
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, k = i * 4;
    d[k] = 255 * r[i];
    d[k + 1] = 255 * (low(x, y, 16) * .6 + low(x, y, 8) * .4);
    d[k + 2] = 255 * low(x, y, 4);
    d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();

const WOUNDS = 8;
function plushUniforms() {
  return {
    uNoise: { value: furNoise }, uWounds: { value: Array.from({ length: WOUNDS }, () => new THREE.Vector4(0, -9, 0, 0)) },
    uXray: { value: 0 }, uIce: { value: 0 }, uBurn: { value: 0 }, uCut: { value: 99 }, uCutCol: { value: new THREE.Color(1, .5, .2) },
    uFlash: { value: new THREE.Color(0, 0, 0) }, uRim: { value: new THREE.Color(.5, .5, .6) }, uGust: { value: V3() }, uSq: { value: V3(1, 1, 1) } // uSq: how flat the whole toy is squashed
  };
}
// Machine parts. metal(): brushed steel that mirrors a made-up studio (bright sky, dark horizon, warm floor, two lamps). board(): glowing tracks and solder points.
const METAL = `uniform sampler2D uNoise;
  float hsh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  vec3 board(vec2 q,vec3 c){vec2 p=q*29.,id=floor(p),f=fract(p)-.5;float h=hsh(id),d,n=9.;
    if(h<.27)d=min(abs(f.x+f.y+.5),abs(f.x+f.y-.5))*.71;else if(h<.54)d=min(abs(f.x-f.y+.5),abs(f.x-f.y-.5))*.71;else if(h<.77){d=abs(f.y);n=length(f);}else{d=abs(f.x);n=length(f);}
    float w=fwidth(p.x)+fwidth(p.y),t=1.-smoothstep(.07,.07+w*.7,d),o=1.-smoothstep(.2,.2+w*.7,n),i=1.-smoothstep(.09,.09+w*.7,n);
    return c*(.2+1.35*max(t,o))+(vec3(.1)+c*.5)*max(t*.4,o)-i*c*.9;}
  vec3 metal(vec3 lit,vec3 c,vec3 n,vec3 v,vec2 q,float wear,float light,float glass){
    float br=texture2D(uNoise,vec2(q.x*.35,q.y*5.)).g,sc=texture2D(uNoise,vec2(q.x*2.6+q.y*.5,q.y*.16)).b;
    vec3 r=reflect(-v,normalize(n+vec3(0.,(br-.5)*.2*(1.-glass),0.)));float y=r.y+(wear-.5)*.06;
    vec3 e=y>0.?mix(vec3(.13,.15,.2),vec3(.95,1.02,1.15),smoothstep(0.,.8,y)):mix(vec3(.5,.42,.36),vec3(.07,.06,.07),smoothstep(0.,-.75,y));
    e+=vec3(1.5)*smoothstep(.13,.2,y)*smoothstep(.62,.5,y)*(smoothstep(.3,.38,r.x)*smoothstep(.72,.64,r.x)+.6*smoothstep(-.44,-.5,r.x)*smoothstep(-.8,-.7,r.x));
    float fr=pow(1.-abs(dot(n,v)),4.);light=.4+.6*clamp(light,0.,1.4);
    if(glass>.5)return lit*.35+c*.75+e*light*(.05+.5*fr);
    vec3 m=e*light*mix(c,vec3(1.),fr*.6)*(.84+.32*br);m*=1.-.4*smoothstep(.52,.3,wear);m+=c*.16*light*smoothstep(.74,.86,sc)*smoothstep(.5,.62,wear);
    return lit*.3+m*.95;}`;
function plushMaterial(kind, U) { // kind: skin | shell | felt | shine | wisp (loose strands of fluff)
  const m = kind === 'shine' ? new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x999999 })
    : new THREE.MeshLambertMaterial({ vertexColors: true, side: kind === 'felt' ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    const shell = kind === 'shell';
    s.vertexShader = `attribute float aFur;varying vec3 vB;varying vec3 vBN;${kind === 'shine' ? 'varying float vFin;' : ''}uniform vec3 uGust,uSq;uniform vec4 uWounds[${WOUNDS}];
      ${shell ? 'attribute float aShell;varying float vShell;' : ''}\n` + s.vertexShader // squashed flat, a toy keeps its round shading and its fur still stands up
      .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
      float off=0.; // a limb that came off is not squashed with the rest
      #ifdef USE_SKINNING
      float dt=determinant(mat3(skinMatrix));off=step(abs(dt*uSq.x*uSq.y*uSq.z-1.)+.01,abs(dt-1.));
      #endif
      ${shell ? 'vec3 nSq=normalize(objectNormal/uSq);' : ''}objectNormal*=off>.5?uSq*uSq:pow(uSq,vec3(.7));`)
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
      ${shell ? 'transformed+=nSq*L*max(vec3(0.),1./uSq-1.)*.6*(1.-off);' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vB=position;vBN=normal;${kind === 'shine' ? 'vFin=aFur;' : ''}
      ${shell ? `vShell=aShell;float L=aFur*aShell;for(int i=0;i<${WOUNDS};i++)L+=.075*aShell*(1.-smoothstep(uWounds[i].w*.35,uWounds[i].w+.0001,distance(position,uWounds[i].xyz)));transformed+=normal*L+(vec3(0.,-.45,0.)+uGust)*L*aShell;` : kind === 'wisp' ? 'transformed+=uGust*aFur*.22;' : ''}`);
    s.fragmentShader = `varying vec3 vB;varying vec3 vBN;${kind === 'shine' ? 'varying float vFin;' + METAL : 'uniform sampler2D uNoise;'}uniform vec4 uWounds[${WOUNDS}];
      uniform float uXray,uIce,uBurn,uCut;uniform vec3 uFlash,uRim,uCutCol,uSq;
      ${shell ? 'varying float vShell;' : ''}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 an=abs(vBN);vec2 q=an.z>an.x&&an.z>an.y?vB.xy:(an.x>an.y?vB.zy:vB.xz);
      vec4 nz=texture2D(uNoise,q*.36);
      float cutE=uCut-(nz.g-.5)*.25; if(vB.y>cutE)discard;
      ${kind === 'felt' || kind === 'shine' ? `for(int i=${WOUNDS - 2};i<${WOUNDS};i++)if(distance(vB,uWounds[i].xyz)<uWounds[i].w*(.8+.6*nz.g))discard; // clothes and studs tear open where an arm came off` : ''}
      ${shell ? `vec4 hs=texture2D(uNoise,q*.58+vec2(.31,.17));float ww=0.;for(int i=0;i<${WOUNDS};i++)ww=max(ww,1.-smoothstep(uWounds[i].w*.5,uWounds[i].w+.0001,distance(vB,uWounds[i].xyz)));
        float st=mix(hs.r*(.72+.4*nz.b),texture2D(uNoise,q*1.15+.6).g*.62+texture2D(uNoise,q*.8).b*.46,ww);st=mix(st,1.05,uIce*.62);if(st<vShell*.9+.03)discard;
        diffuseColor.rgb*=mix(.4,1.16,pow(vShell,.8))*(.86+.18*nz.b+.12*hs.r)*(.72+.28*smoothstep(-.9,.45,vBN.y));` :
        kind === 'skin' ? 'diffuseColor.rgb*=.5+.2*nz.b;' : kind === 'felt' ? 'diffuseColor.rgb*=.86+.22*nz.r;' : ''}
      ${kind === 'shine' ? 'if(vFin>1.5)diffuseColor.rgb=board(q,diffuseColor.rgb);' : `float w=0.;
      for(int i=0;i<${WOUNDS};i++){float e=uWounds[i].w*(.65+.7*nz.g);float d=distance(vB,uWounds[i].xyz);
        w=max(w,1.-smoothstep(e*.72,e+.0001,d));}
      vec3 cot=vec3(.97,.94,.88)*${shell ? 'mix(.38,1.12,vShell)' : '(.5+.4*nz.b)'};
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.03,.04),smoothstep(.0,.35,w));
      diffuseColor.rgb=mix(diffuseColor.rgb,cot,smoothstep(.45,.75,w));`}
      if(uIce>0.){float v=texture2D(uNoise,q*.16).g*.62+texture2D(uNoise,q*.5+.4).b*.38;
        vec3 ic=mix(vec3(.12,.4,.74),vec3(.5,.82,.97),smoothstep(.3,.7,nz.g))*(.72+.6*dot(diffuseColor.rgb,vec3(.33)));
        ic=mix(ic,vec3(.9,.97,1.),max(.75*smoothstep(.45,.95,nz.b*.45+vBN.y*.6+.1),.85*(1.-smoothstep(.004,.02,abs(v-.5)))));diffuseColor.rgb=mix(diffuseColor.rgb,ic,uIce*.94);} // deep blue, white cracks, frost on top
      diffuseColor.rgb*=1.-uBurn*(.75+.2*nz.g);`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      vec3 vN=normalize(vNormal);float ndv=abs(dot(vN,normalize(vViewPosition)));float fr=1.-ndv;
      ${kind === 'shine' ? 'if(vFin>.5)gl_FragColor.rgb=metal(gl_FragColor.rgb,diffuseColor.rgb,vN,normalize(vViewPosition),q,nz.g,dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(1.))/max(dot(diffuseColor.rgb,vec3(1.)),.02),step(1.5,vFin));' : ''}
      gl_FragColor.rgb+=uRim*pow(fr,3.)*${kind === 'shine' ? '.2' : '.48'}*(.4+.6*max(vN.y+.4,0.))*min(1.,min(uSq.x,min(uSq.y,uSq.z))+.12);
      gl_FragColor.rgb+=uIce*(vec3(.6,.85,1.)*pow(fr,2.)*.8+vec3(1.1)*pow(max(dot(vN,normalize(vec3(.35,.75,.55))),0.),26.)*(.5+nz.r));
      gl_FragColor.rgb+=uBurn*vec3(1.,.28,.04)*smoothstep(.62,.8,nz.g)*1.2;
      gl_FragColor.rgb+=uFlash;
      gl_FragColor.rgb+=uCutCol*3.*smoothstep(.09,0.,cutE-vB.y);
      if(uXray>0.)gl_FragColor=vec4(mix(vec3(.02,.12,.35),vec3(.45,.9,1.2),pow(fr,1.6)),.16+.75*pow(fr,1.4));`);
  };
  m.customProgramCacheKey = () => 'plush-' + kind;
  return m;
}

// ---- geometry helpers ----
const G3 = {
  sph: (w = 20, h = 14) => new THREE.SphereGeometry(1, w, h),
  cone: (n = 12, h = 4) => new THREE.ConeGeometry(1, 1, n, h),
  box: () => new THREE.BoxGeometry(1, 1, 1),
  cyl: (a = 1, b = 1, n = 16, open = false) => new THREE.CylinderGeometry(a, b, 1, n, 2, open),
  tor: (t = .2, arc = 360, n = 28) => new THREE.TorusGeometry(1, t, 8, n, arc * D2R),
  cap: () => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * .5),
  leaf: () => { // flat rounded felt shape, 1 tall from the origin upward
    const g = new THREE.SphereGeometry(1, 14, 14); g.scale(.5, .5, .12); g.translate(0, .5, 0); return g;
  },
  limb(L, r0, r1, bulge = 0) {
    const pts = [], c = 6, m = 9;
    for (let i = 0; i <= c; i++) { const a = -Math.PI / 2 + i / c * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(.001, Math.cos(a) * r1), -L + Math.sin(a) * r1)); }
    for (let i = 1; i < m; i++) { const t = i / m; pts.push(new THREE.Vector2(lerp(r1, r0, t) + Math.sin(t * Math.PI) * bulge, -L + L * t)); }
    for (let i = 0; i <= c; i++) { const a = i / c * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(.001, Math.cos(a) * r0), Math.sin(a) * r0)); }
    return new THREE.LatheGeometry(pts, 18);
  }
};
const _c = new THREE.Color();

class PlushBuilder {
  constructor() { this.bones = {}; this.order = []; this.springs = []; this.L = { fur: [], felt: [], shine: [], wisp: [] }; }
  bone(name, parent, p, spring) {
    const b = new THREE.Bone(); b.name = name; const w = V3(...p); b.position.copy(w);
    if (parent) { this.bones[parent].add(b); w.add(this.bones[parent].bind); }
    b.bind = w; b.idx = this.order.length; b.rest = b.position.clone(); this.bones[name] = b; this.order.push(b);
    if (spring) this.springs.push(Object.assign({ bone: b, dir: V3(0, 1, 0), len: .3, k: .16, d: .8, g: .002 }, spring));
    return b;
  }
  // o: p position, r rotation (deg), s scale, c colour or (v)=>colour, f fur length, w (v)=>[boneB, weight]
  // On the shine layer f is the finish instead: 0 plastic, 1 brushed metal, 2 a lit circuit board.
  add(layer, geo, bone, o = {}) {
    const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s, r = o.r || [0, 0, 0];
    const m = new THREE.Matrix4().compose(V3(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D2R, r[1] * D2R, r[2] * D2R, 'YXZ')), V3(...s));
    if (o.warp) { const a = geo.attributes.position, v = V3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); o.warp(v); a.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); }
    geo.applyMatrix4(m);
    this.L[layer].push({ geo, bone: this.bones[bone], o }); return this;
  }
  merge(layer) {
    const parts = this.L[layer]; let nv = 0, ni = 0;
    for (const p of parts) { nv += p.geo.attributes.position.count; ni += p.geo.index.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), F = new Float32Array(nv), SI = new Uint16Array(nv * 4), SW = new Float32Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v0 = 0, i0 = 0; const v = V3();
    for (const { geo, bone, o } of parts) {
      const a = geo.attributes.position, n = geo.attributes.normal, B = bone.bind;
      for (let i = 0; i < a.count; i++) {
        const k = v0 + i; v.fromBufferAttribute(a, i);
        const col = typeof o.c === 'function' ? o.c(v) : o.c ?? 0xffffff; _c.set(o.f && this.tone && layer !== 'shine' ? this.tone(col) : col);
        P[k * 3] = v.x + B.x; P[k * 3 + 1] = v.y + B.y; P[k * 3 + 2] = v.z + B.z;
        N[k * 3] = n.getX(i); N[k * 3 + 1] = n.getY(i); N[k * 3 + 2] = n.getZ(i);
        C[k * 3] = _c.r; C[k * 3 + 1] = _c.g; C[k * 3 + 2] = _c.b;
        F[k] = typeof o.f === 'function' ? o.f(v) : o.f || 0;
        SI[k * 4] = bone.idx; SW[k * 4] = 1;
        if (o.w) { const [b2, w] = o.w(v); SI[k * 4 + 1] = this.bones[b2].idx; SW[k * 4] = 1 - w; SW[k * 4 + 1] = w; }
      }
      const ix = geo.index; for (let i = 0; i < ix.count; i++) I[i0 + i] = ix.getX(i) + v0;
      v0 += a.count; i0 += ix.count; geo.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aFur', new THREE.BufferAttribute(F, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
    g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
  }
}
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const shade = (hex, k) => { const c = new THREE.Color(hex); k < 1 ? c.multiplyScalar(k) : c.lerp(new THREE.Color(0xffffff), k - 1); return c.getHex(); };

// ---- the stuffed animals ----
const BASE_BODY = { leg: .56, torso: .66, tw: .33, td: .29, head: .4, arm: .56, ar: .115, lr: .14, hand: .15, foot: .17, sh: .3, hip: .17, fur: .05, scale: 1 };

function buildPlush(def, accent, alt, shells, c = 0) { // c: 0 for the usual clothes, or the number of an outfit in outfits.js
  const fit = c ? OUTFITS[def.id][c - 1] : null, b = new PlushBuilder(), S = { ...BASE_BODY, ...def.body, ...fit?.body, snout: def.snout || 0 }; b.tone = fit?.tone && (h => fit.tone(h, alt));
  const tint = h => { if (!alt) return h; const c = new THREE.Color(h), k = {}; c.getHSL(k); c.setHSL((k.h + .42) % 1, k.s, k.l * .82 + (k.s < .15 ? .06 : 0)); return c.getHex(); };
  const col = {}, raw = { ...def.col, ...fit?.col }; for (const k in raw) col[k] = tint(raw[k]);
  const A = alt ? tint(accent) : accent, AD = shade(A, .45);
  // skeleton
  b.bone('root', null, [0, 0, 0]);
  b.bone('hips', 'root', [0, S.leg + .06, 0]);
  b.bone('chest', 'hips', [0, S.torso * .36, 0]);
  b.bone('head', 'chest', [0, S.torso * .56 + (S.lift || 0), 0]);
  for (const [n, x] of [['L', 1], ['R', -1]]) {
    b.bone('arm' + n, 'chest', [x * S.sh, S.torso * .4, 0]); b.bone('fore' + n, 'arm' + n, [0, -S.arm / 2, 0]);
    b.bone('leg' + n, 'hips', [x * S.hip, 0, 0]); b.bone('shin' + n, 'leg' + n, [0, -S.leg / 2, 0]);
  }
  b.wing = def.wing; b.bareLegs = !!def.bareLegs; const main = col.main, belly = col.belly ?? main, limbC = col.limb ?? main, pawC = col.paw ?? limbC, F = S.fur;
  if (def.arms4) for (const [n, x] of [['L', 1], ['R', -1]]) { b.bone('arm2' + n, 'chest', [x * S.sh * .9, S.torso * .06, .05]); b.bone('fore2' + n, 'arm2' + n, [0, -S.arm * .45, 0]); }
  if (def.weapon) b.bone('weapon', 'foreR', [0, -S.arm * .5 - S.hand * .3, .01]);
  // torso: a pear with a stitched belly
  const tc = S.torso * .43, th = S.torso * .6;
  const paint = fit?.paint || def.paint, bodyCol = paint ? v => paint(v, 'body', col) : v => (v.z > 0 && (v.x / (S.tw * .66)) ** 2 + ((v.y - tc * .85) / (th * .7)) ** 2 < 1) ? belly : main;
  b.add('fur', G3.sph(44, 34), 'hips', {
    warp: v => { const k = 1 - .22 * sstep(-.3, 1, v.y) + .06 * Math.sin((v.y + 1) * 1.4); v.x *= S.tw * k; v.z *= S.td * k; v.y = v.y * th + tc; },
    c: bodyCol, f: F, w: v => ['chest', sstep(S.torso * .12, S.torso * .5, v.y)]
  });
  // point on the body surface, used by belts and straps so they lie flat on the fur
  const skinAt = (a, y, d = 0) => { const t = clamp((y - tc) / th, -.97, .97), k = Math.sqrt(1 - t * t) * (1 - .22 * sstep(-.3, 1, t) + .06 * Math.sin((t + 1) * 1.4)); return [Math.sin(a) * (S.tw * k + d), y, Math.cos(a) * (S.td * k + d)]; };
  // belly seam
  for (let i = 0; i < 7; i++) { const y = tc - th * .45 + i * th * .15, t = (y - tc) / th, k = Math.sqrt(1 - t * t) * (1 - .22 * sstep(-.3, 1, t) + .06 * Math.sin((t + 1) * 1.4)); b.add('felt', G3.sph(6, 5), i > 3 ? 'chest' : 'hips', { p: [0, y - (i > 3 ? S.torso * .36 : 0), S.td * k + F * .75], s: [.034, .008, .01], r: [0, 0, i % 2 ? 18 : -18], c: shade(main, .3) }); }
  // limbs
  for (const [n, x] of [['L', 1], ['R', -1]]) {
    if (def.tent) { // boneless arms: tapered, curled at the tip, with felt suckers
      tentacle(b, 'arm' + n, 'fore' + n, S.arm, S.ar * 1.25, S.ar * .62, x, limbC, belly, F);
    } else if (def.wing) {
      b.add('fur', G3.limb(S.arm, S.ar * 1.1, S.ar * .8, .06), 'arm' + n, { s: [.72, 1, 1.35], c: limbC, f: F, w: v => ['fore' + n, sstep(-S.arm * .36, -S.arm * .64, v.y)] });
      if (def.wing === 'feather') for (let i = 0; i < 4; i++) b.add('fur', G3.leaf(), 'fore' + n, { p: [0, -S.arm * .28 - i * .02, -.06 + i * .055], r: [180 - 24 + i * 15, 0, 0], s: [.16, .27, .5], c: i % 2 ? pawC : shade(pawC, .8), f: F * .5 });
    } else {
      b.add('fur', G3.limb(S.arm, S.ar, S.ar * .95), 'arm' + n, { c: paint ? v => paint(v, 'arm' + n, col) : limbC, f: F, w: v => ['fore' + n, sstep(-S.arm * .36, -S.arm * .64, v.y)] });
      if (!def.noHands) { b.add('fur', G3.sph(20, 14), 'fore' + n, { p: [0, -S.arm * .5 - S.hand * .3, .01], s: [S.hand, S.hand * 1.05, S.hand * 1.08], c: pawC, f: F * .8 });
      b.add('fur', G3.sph(10, 8), 'fore' + n, { p: [-x * S.hand * .3, -S.arm * .5 - S.hand * .15, S.hand * .95], s: S.hand * .42, c: pawC, f: F * .6 }); }
      if (col.claw) for (let i = -1; i < 2; i++) b.add('shine', G3.cone(8, 2), 'fore' + n, { p: [i * S.hand * .5, -S.arm * .5 - S.hand * 1.35, S.hand * .3], r: [180, 0, 0], s: [.028, .1, .028], c: col.claw });
    }
    if (def.arms4 && def.tent) tentacle(b, 'arm2' + n, 'fore2' + n, S.arm * .9, S.ar * 1.15, S.ar * .56, x, limbC, belly, F);
    else if (def.arms4) { // the second pair
      const L = S.arm * .9, h = S.hand * .92, r = S.ar * .9;
      b.add('fur', G3.limb(L, r, r * .95), 'arm2' + n, { c: paint ? v => paint(v, 'arm2' + n, col) : limbC, f: F, w: v => ['fore2' + n, sstep(-L * .36, -L * .64, v.y)] });
      b.add('fur', G3.sph(20, 14), 'fore2' + n, { p: [0, -L * .5 - h * .3, .01], s: [h, h * 1.05, h * 1.08], c: pawC, f: F * .8 }); b.add('fur', G3.sph(10, 8), 'fore2' + n, { p: [-x * h * .3, -L * .5 - h * .15, h * .95], s: h * .42, c: pawC, f: F * .6 });
    }
    if (def.tent) { tentacle(b, 'leg' + n, 'shin' + n, S.leg, S.lr * 1.2, S.lr * .6, x, limbC, belly, F, S.foot); continue; }
    const lc = def.bareLegs ?? null, lf = lc ? 'felt' : 'fur';
    b.add(lf, G3.limb(S.leg, S.lr, S.lr * .92), 'leg' + n, { c: lc ?? (paint ? v => paint(v, 'leg' + n, col) : limbC), f: lc ? 0 : F, w: v => ['shin' + n, sstep(-S.leg * .36, -S.leg * .64, v.y)] });
    b.add(lf, G3.sph(20, 14), 'shin' + n, { p: [0, -S.leg * .5 + S.foot * .05, S.foot * .55], s: [S.foot * .92, S.foot * .66, S.foot * 1.45], c: lc ?? pawC, f: lc ? 0 : F * .7 });
    if (!lc) for (let i = -1; i < 2; i++) b.add('felt', G3.sph(6, 5), 'shin' + n, { p: [i * S.foot * .36, -S.leg * .5 + S.foot * .2, S.foot * 1.98 - Math.abs(i) * .02], s: [.008, .045, .012], c: shade(pawC, .3) });
    b.add('felt', G3.sph(12, 8), 'shin' + n, { p: [0, -S.leg * .5 - S.foot * .55, S.foot * .55], s: [S.foot * .6, .02, S.foot * .95], c: col.pad ?? shade(pawC, .6) });
  }
  // head: each species draws its own
  const hr = S.head, hc = hr * .86, he = def.headShape || [1, .95, .95];
  const H = {
    b, S, col, A, AD, F, hr, hc, he, skinAt, plain: !!fit?.dress, outfit: c, armor: fit?.armor, // plain: the outfit brings its own clothes, so the usual ones stay off
    skull: (c = main, o = {}) => b.add('fur', G3.sph(44, 32), 'head', { p: [0, hc, 0], s: [hr * he[0], hr * he[1], hr * he[2]], c, f: F, ...o }),
    at: (yaw, pitch, k = 1) => { const y = yaw * D2R, p = pitch * D2R; return [Math.sin(y) * Math.cos(p) * hr * he[0] * k, hc + Math.sin(p) * hr * he[1] * k, Math.cos(y) * Math.cos(p) * hr * he[2] * k]; },
    eyes(o = {}) {
      const { yaw = 25, pitch = 10, r = .2, iris = 0xc77a18, k = .97, lid = main, tilt = 20, white = 0xfff8ea, pos } = o;
      for (const x of [1, -1]) {
        const R = r * hr, p = pos ? [x * pos[0] * hr, hc + pos[1] * hr, pos[2] * hr] : H.at(x * yaw, pitch, k), q = V3(p[0], p[1] - hc, p[2] * 1.6).normalize(), off = d => [p[0] + q.x * d, p[1] + q.y * d, p[2] + q.z * d], ro = [-pitch * .4, x * yaw * .75, 0];
        b.add('shine', G3.sph(18, 12), 'head', { p: off(F * .3), r: ro, s: [R, R * 1.05, R * .62], c: white });
        b.add('shine', G3.sph(16, 10), 'head', { p: off(F * .3 + R * .3), r: ro, s: [R * .66, R * .7, R * .42], c: iris });
        b.add('shine', G3.sph(12, 8), 'head', { p: off(F * .3 + R * .47), r: ro, s: [R * .36, R * .4, R * .3], c: 0x080508 });
        b.add('shine', G3.sph(8, 6), 'head', { p: (z => [z[0] + R * .2, z[1] + R * .24, z[2]])(off(F * .3 + R * .74)), s: R * .13, c: 0xffffff });
        b.add('felt', G3.cap(), 'head', { p: off(F * .3 - R * .02), r: [ro[0] - 14, ro[1], x * tilt], s: [R * 1.1, R * 1.07, R * .86], c: shade(lid, .72) });
      }
    },
    muzzle(o = {}) {
      const { y = -.2, z = .72, s = [.46, .34, .42], c = belly, nose = 0x1c1012, ns = [.14, .1, .1] } = o;
      b.add('fur', G3.sph(26, 18), 'head', { p: [0, hc + y * hr, z * hr], s: s.map(q => q * hr), c, f: F * .7 });
      if (nose !== null) b.add('shine', G3.sph(14, 10), 'head', { p: [0, hc + (y + s[1] * .55) * hr, (z + s[2] * .93) * hr + F * .4], s: ns.map(q => q * hr), c: nose });
      H.mouth(y - s[1] * .25, z + s[2] * .96, .2, [0, y, z, ...s]);
    },
    mouth(y, z, w = .2, E = [0, 0, 0, ...he]) { // stitched scowl, laid on the surface of the muzzle or head
      const on = (px, py) => (E[2] + E[5] * Math.sqrt(Math.max(.05, 1 - (px / E[3]) ** 2 - ((py - E[1]) / E[4]) ** 2))) * hr + F * .5;
      for (let i = -3; i <= 3; i++) b.add('felt', G3.sph(6, 5), 'head', { p: [i * w * .3 * hr, hc + (y - (i * i) * .012) * hr, on(i * w * .3, y - i * i * .012)], s: [.017, .009, .012], r: [0, 0, i * -14], c: 0x180a0c });
      b.add('felt', G3.sph(6, 5), 'head', { p: [0, hc + (y + .09) * hr, on(0, y + .09)], s: [.007, .03, .012], c: 0x180a0c });
    },
    teeth(n, y, z, w, l, dir = -1, bone = 'head') { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) * 2 - 1 : 0; b.add('felt', G3.cone(6, 2), bone, { p: [t * w, y, z - Math.abs(t) ** 2.4 * w * .75], r: [dir < 0 ? 180 : 0, 0, 0], s: [l * .42, l, l * .42], c: 0xfffaf0 }); } },
    ears(o) { // paired spring-bone ears
      const { yaw = 38, pitch = 60, len = .3, w = .3, c = main, inn = belly, rot = 18, k = .95, f = F, th = .5, fwd = 0, pt = 0, sp = {} } = o, wp = pt ? v => { v.x *= 1.35 * (1 - v.y * .85) + .1; } : undefined;
      for (const [n, x] of [['L', 1], ['R', -1]]) {
        const p = H.at(x * yaw, pitch, k); b.bone('ear' + n, 'head', p, { dir: V3(Math.sin(x * rot * D2R), Math.cos(rot * D2R), 0).normalize(), len, k: .2, d: .78, ...sp });
        b.add('fur', G3.leaf(), 'ear' + n, { r: [fwd, 0, -x * rot], s: [w, len, w * 2.2 * th], c, f: f * .8, warp: wp });
        b.add('felt', G3.leaf(), 'ear' + n, { p: [0, len * .06, w * th * .2 + f * .5], r: [fwd, 0, -x * rot], s: [w * .62, len * .8, w * th], c: inn, warp: wp });
      }
    }
  };
  def.parts(H); H.plain = false; fit?.dress?.(H);
  // finish
  const geo = {}; for (const k in b.L) if (b.L[k].length) geo[k] = b.merge(k);
  return assemblePlush(b, geo, S, shells);
}

// One tentacle over a two-bone limb. foot: it ends in a coil that rests on the floor instead of a curled tip.
function tentacle(b, up, lo, L, r0, r1, x, c, under, F, foot) {
  b.add('fur', G3.limb(L, r0, r1), up, { c: v => v.z > r0 * .35 ? under : c, f: F, w: v => [lo, sstep(-L * .3, -L * .7, v.y)] });
  let y = -L * .5, z = 0, a = foot ? 62 * D2R : 8 * D2R; const n = 9, st = (foot ? foot * 2.1 : L * .62) / n; for (let i = 0; i < n; i++) { const r = r1 * (1 - i / n * .62); y -= Math.cos(a) * st; z += Math.sin(a) * st; a += (foot ? (i > 3 ? 27 : 6) : 17) * D2R; b.add('fur', G3.sph(14, 10), lo, { p: [0, y, z], s: r, c, f: F * .8 }); }
  for (let i = 0; i < 7; i++) { const t = .14 + i * .13, r = lerp(r0, r1, t), low = t > .5; b.add('felt', G3.tor(.38, 360, 14), low ? lo : up, { p: [(i % 2 ? .3 : -.3) * r, -L * t + (low ? L * .5 : 0), r * .93 + F * .75], s: [r * .3, r * .3, r * .22], c: shade(under, 1.25) }); }
}

function assemblePlush(b, geo, S, shells) {
  const group = new THREE.Group(), U = plushUniforms(); group.add(b.bones.root);
  group.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(b.order), meshes = {};
  const mk = (g, mat, cast) => { const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = cast; group.add(m); m.bind(sk, new THREE.Matrix4()); return m; };
  meshes.skin = mk(geo.fur, plushMaterial('skin', U), true);
  if (geo.felt) meshes.felt = mk(geo.felt, plushMaterial('felt', U), true);
  if (geo.shine) meshes.shine = mk(geo.shine, plushMaterial('shine', U), false);
  if (geo.wisp) meshes.wisp = mk(geo.wisp, plushMaterial('wisp', U), true);
  if (shells > 0) {
    const g = new THREE.InstancedBufferGeometry(); for (const k in geo.fur.attributes) g.setAttribute(k, geo.fur.attributes[k]); g.setIndex(geo.fur.index);
    g.setAttribute('aShell', new THREE.InstancedBufferAttribute(Float32Array.from({ length: shells }, (_, i) => (i + 1) / shells), 1)); g.instanceCount = shells;
    meshes.shell = mk(g, plushMaterial('shell', U), false); meshes.shell.receiveShadow = true;
  }
  return {
    group, U, S, bones: b.bones, springs: b.springs.map(s => ({ ...s, pos: null, vel: V3() })), meshes, skeleton: sk, extra: b.extra || [],
    xray(on) { U.uXray.value = on ? 1 : 0; for (const k of ['skin', 'felt', 'shine', 'wisp']) if (meshes[k]) { meshes[k].material.transparent = !!on; meshes[k].material.depthWrite = !on; } if (on && !this.guts) this.guts = stuffInside(b.bones, S); if (this.guts) this.guts.show(on); if (meshes.shell) meshes.shell.visible = !on; },
    dispose() { for (const k in meshes) { meshes[k].geometry.dispose(); meshes[k].material.dispose(); } sk.dispose(); group.removeFromParent(); }
  };
}

// What the x-ray shows: cotton stuffing and one small felt heart.
let heartGeo;
function stuffInside(B, S) {
  const parts = [], all = [], add = (bone, n, x, y, z, rx, ry, rz, s) => { for (let i = 0; i < n; i++) { const a = i * 2.4, k = Math.sqrt((i + .5) / n), p = cottonPuff(s * rnd(.85, 1.15)); p.position.set(x + Math.cos(a) * rx * k, y + (i / Math.max(1, n - 1) * 2 - 1) * ry, z + Math.sin(a) * rz * k); p.renderOrder = 4; B[bone].add(p); parts.push(p); all.push(p); } };
  add('hips', 9, 0, S.torso * .16, 0, S.tw * .62, S.torso * .16, S.td * .5, .4); add('chest', 13, 0, S.torso * .2, 0, S.tw * .55, S.torso * .24, S.td * .45, .4); add('head', 14, 0, S.head * .86 + (S.neck || 0) * .8, 0, S.head * .6, S.head * .55, S.head * .5, .44);
  for (const n of ['L', 'R']) { for (const q of ['arm', 'fore']) add(q + n, 3, 0, -S.arm * .26, 0, .02, S.arm * .24, .02, S.ar * 2.3); for (const q of ['leg', 'shin']) add(q + n, 3, 0, -S.leg * .25, 0, .02, S.leg * .22, .02, S.lr * 2.2); }
  if (!heartGeo) { const h = new THREE.Shape(); h.moveTo(0, -1); h.bezierCurveTo(-.5, -.55, -1.1, -.1, -1.05, .38); h.bezierCurveTo(-1, .95, -.25, 1.05, 0, .5); h.bezierCurveTo(.25, 1.05, 1, .95, 1.05, .38); h.bezierCurveTo(1.1, -.1, .5, -.55, 0, -1); heartGeo = new THREE.ExtrudeGeometry(h, { depth: .25, bevelSize: .16, bevelThickness: .22, bevelSegments: 5, curveSegments: 14 }); heartGeo.translate(0, 0, -.12); }
  const heart = new THREE.Group(), lay = (m, o) => { m.renderOrder = o; heart.add(m); return m; };
  lay(new THREE.Mesh(heartGeo, new THREE.MeshPhongMaterial({ color: 0xe0142e, emissive: 0x6a0512, shininess: 40, transparent: true })), 8);
  const th = new THREE.MeshBasicMaterial({ color: 0xfff1dc, transparent: true }); for (let i = 0; i < 16; i++) { const t = (i + .5) / 16 * 6.283, x = .82 * Math.sin(t) ** 3, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 * .82 + .02, d = lay(new THREE.Mesh(new THREE.BoxGeometry(.17, .045, .03), th), 9); d.position.set(x, y, .37); const t2 = t + .05; d.rotation.z = Math.atan2((13 * Math.cos(t2) - 5 * Math.cos(2 * t2) - 2 * Math.cos(3 * t2) - Math.cos(4 * t2)) / 17 * .82 + .02 - y, .82 * Math.sin(t2) ** 3 - x); }
  heart.position.set(0, S.torso * .24, S.td * .35); B.chest.add(heart); all.push(heart);
  const q = new THREE.Quaternion(); return { heart, parts, show(on) { for (const p of all) p.visible = !!on; }, beat(k, cam) { heart.scale.setScalar(.125 * k); B.chest.getWorldQuaternion(q).invert(); heart.quaternion.copy(q.multiply(cam.quaternion)); } };
}
