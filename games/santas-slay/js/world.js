// World: sky/atmosphere, streamed clipmap terrain, ocean, city, forests, clouds, props, collision, floating origin.
(function () {
  const N = G.noise;

  // ---- shared shader patch: curvature + world position varyings for every world material ----
  const PROJECT = `
vec4 wp4 = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  wp4 = instanceMatrix * wp4;
#endif
wp4 = modelMatrix * wp4;
vWP = wp4.xyz;
vec3 nI = objectNormal;
#ifdef USE_INSTANCING
  nI = mat3( instanceMatrix ) * nI;
#endif
vWN = normalize( mat3( modelMatrix ) * nI );
vec2 dcv = wp4.xz - cameraPosition.xz;
wp4.y -= dot( dcv, dcv ) / ( 2.0 * uR );
vec4 mvPosition = viewMatrix * wp4;
gl_Position = projectionMatrix * mvPosition;
`;
  const HEAD = 'uniform float uR; uniform vec2 uOrigin; uniform float uTime;\nvarying vec3 vWP; varying vec3 vWN;\n';
  G.patchWorld = function (mat, key, o = {}) {
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uR = G.U.uR; sh.uniforms.uOrigin = G.U.uOrigin; sh.uniforms.uTime = G.U.uTime;
      if (o.uniforms) Object.assign(sh.uniforms, o.uniforms);
      let vs = sh.vertexShader, fs = sh.fragmentShader;
      vs = vs.replace('#include <common>', '#include <common>\n' + HEAD + (o.vDecl || ''));
      if (o.vNormal) vs = vs.replace('#include <beginnormal_vertex>', o.vNormal);
      if (o.vBegin) vs = vs.replace('#include <begin_vertex>', o.vBegin);
      vs = vs.replace('#include <project_vertex>', PROJECT);
      fs = fs.replace('#include <common>', '#include <common>\n' + HEAD + (o.fDecl || ''));
      if (o.fColor) fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.fColor);
      if (o.fRough) fs = fs.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + o.fRough);
      if (o.fNormal) fs = fs.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + o.fNormal);
      if (o.fEmissive) fs = fs.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.fEmissive);
      sh.vertexShader = vs; sh.fragmentShader = fs;
    };
  };

  const TERRAIN_COLOR = `
vec3 terrainColor(vec2 p, float h, float slope, float dist){
  float n1 = vnoise(p*0.03), n2 = vnoise(p*0.4), n3 = vnoise(p*0.002);
  vec3 col = mix(vec3(0.82,0.86,0.92), vec3(0.64,0.72,0.84), n1*0.35 + n3*0.3);
  col = mix(col, vec3(0.90,0.89,0.87), n2*0.12);
  float fo = forestN(p);
  col = mix(col, vec3(0.16,0.24,0.22), smoothstep(0.06,0.2,fo) * 0.45 * (1.0 - smoothstep(1250.0,1550.0,h)) * smoothstep(1200.0, 1900.0, dist));
  float rk = smoothstep(0.42,0.68,slope + (n2-0.5)*0.12);
  col = mix(col, vec3(0.055,0.052,0.05)*(0.8+0.5*n2), rk);
  return col;
}`;
  // ---- sky ----
  const SKY_V = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
  const SKY_F = `uniform float uOutPow;

uniform vec3 uSun; uniform float uSpace; uniform float uDip; uniform float uCloud; varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y + uDip;
  float toward = max(dot(normalize(d.xz + vec2(1e-5)), normalize(uSun.xz)), 0.0);
  vec3 zen = mix(vec3(0.19,0.34,0.64), vec3(0.0,0.0,0.012), uSpace);
  vec3 hor = mix(mix(vec3(0.74,0.81,0.92), vec3(1.0,0.79,0.62), pow(toward, 3.0)*0.8), vec3(0.30,0.52,0.95), uSpace);
  float k = pow(clamp(1.0 - max(h, 0.0), 0.0, 1.0), mix(5.0, 60.0, uSpace));
  vec3 col = mix(zen, hor, k);
  col += vec3(0.22,0.10,0.16) * exp(-max(h,0.0)*12.0) * (1.0-uSpace) * 0.4 * (1.0 - toward);
  if (h < 0.0) col = mix(hor, mix(vec3(0.62,0.68,0.76), vec3(0.02,0.05,0.1), uSpace), clamp(-h*6.0, 0.0, 1.0));
  col += vec3(0.25,0.5,1.0) * exp(-abs(h) * mix(10.0, 160.0, uSpace)) * uSpace * 0.9;
  float sd = max(dot(d, uSun), 0.0);
  col += vec3(1.0,0.86,0.66) * (pow(sd, 1200.0) * 22.0 + pow(sd, 18.0) * 0.35 * (1.0 - 0.6*uSpace) + pow(sd, 4.0)*0.10*(1.0-uSpace));
  vec3 sp = d * 420.0; vec3 ci = floor(sp);
  float hs = fract(sin(dot(ci, vec3(12.9898,78.233,37.719))) * 43758.5453);
  float sr = length(fract(sp) - 0.5);
  float star = step(0.9965, hs) * (1.0 - smoothstep(0.08, 0.3, sr)) * (0.4 + 0.6*fract(hs*1000.0));
  col += vec3(0.9,0.95,1.0) * star * smoothstep(0.35, 0.9, uSpace) * step(0.0, h) * 1.6;
  col = mix(col, vec3(0.88,0.9,0.93), uCloud);
  gl_FragColor = vec4(col, 1.0);
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(uOutPow));
}`;
  // JS mirror of the sky horizon colour (fog colour must match)
  function horizonColor(space, out) {
    out.setRGB(G.lerp(0.80, 0.30, space), G.lerp(0.83, 0.52, space), G.lerp(0.91, 0.95, space));
    return out;
  }

  // ---- clouds ----
  const CL_V = `
attribute vec2 corner; attribute vec3 center; attribute float size; attribute float shade;
uniform vec2 uCamAbs; uniform float uTile; uniform float uR;
varying vec2 vUv; varying float vA; varying float vShade;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){
  vec2 rel = mod(center.xz - uCamAbs + 0.5*uTile, uTile) - 0.5*uTile;
  vec3 wp = vec3(cameraPosition.x + rel.x, center.y, cameraPosition.z + rel.y);
  wp.y -= dot(rel,rel) / (2.0*uR);
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  mv.xy += corner * size;
  gl_Position = projectionMatrix * mv;
  float dist = length(mv.xyz);
  vA = (1.0 - smoothstep(uTile*0.3, uTile*0.48, length(rel))) * smoothstep(size*0.25, size*1.1, dist);
  vUv = corner*0.5 + 0.5; vShade = shade;
  #include <logdepthbuf_vertex>
}`;
  const CL_F = `uniform float uOutPow;

uniform sampler2D uTex; uniform float uLight; varying vec2 vUv; varying float vA; varying float vShade;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
  #include <logdepthbuf_fragment>
  float a = texture2D(uTex, vUv).a * vA;
  if (a < 0.01) discard;
  vec3 col = mix(vec3(0.60,0.64,0.72), vec3(1.0,0.99,0.97), clamp(vUv.y*0.75 + vShade*0.45, 0.0, 1.0));
  gl_FragColor = vec4(col * uLight, a * 0.92);
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(uOutPow));
}`;
  const DECK_V = `
uniform float uR; uniform vec2 uOrigin; varying vec2 vAbs; varying float vEdge;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vAbs = wp.xz + uOrigin; vEdge = length(position.xz);
  vec2 dc = wp.xz - cameraPosition.xz; wp.y -= dot(dc,dc)/(2.0*uR);
  gl_Position = projectionMatrix * viewMatrix * wp;
  #include <logdepthbuf_vertex>
}`;
  const DECK_F = `uniform float uOutPow;

uniform float uOp; varying vec2 vAbs; varying float vEdge;
#include <common>
#include <logdepthbuf_pars_fragment>
${G.GLSL_NOISE}
void main(){
  #include <logdepthbuf_fragment>
  float c = fbmN(vAbs/26000.0 + vec2(4.0, 2.0), 5) + 0.5*fbmN(vAbs/4000.0, 3)*0.4;
  float cov = smoothstep(0.02, 0.32, c);
  float a = cov * uOp * (1.0 - smoothstep(30000.0, 40000.0, vEdge));
  if (a < 0.01) discard;
  gl_FragColor = vec4(vec3(0.95,0.96,0.98) * (0.85 + 0.15*c), a * 0.95);
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(uOutPow));
}`;

  // light snowfall: soft, slowly tumbling flakes in a box that follows the camera; each flake has a faint
  // grey-blue rim so it still reads against white snow, and near flakes get bigger and softer
  const SNOW_V = `
attribute vec3 seed; uniform float uTime; uniform vec3 uCam; uniform float uBox; uniform float uScale;
varying float vA; varying float vSoft;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){
  vec3 p = seed * uBox;
  float fall = 0.55 + seed.x * 0.55;
  p.y -= uTime * fall;
  p.x += sin(uTime*(0.45 + seed.y*0.5) + seed.z*30.0)*0.9 + uTime*0.35;
  p.z += cos(uTime*(0.35 + seed.x*0.4) + seed.x*20.0)*0.8 + uTime*0.15;
  vec3 rel = mod(p - uCam, uBox) - uBox*0.5;
  vec4 mv = viewMatrix * vec4(uCam + rel, 1.0);
  gl_Position = projectionMatrix * mv;
  float sz = (0.05 + seed.y*seed.y*0.09);
  float d = max(0.15, -mv.z);
  gl_PointSize = clamp(sz * uScale / d, 1.5, 34.0);
  vSoft = smoothstep(1.5, 5.0, d);
  vA = (1.0 - smoothstep(0.32, 0.5, length(rel)/uBox)) * smoothstep(0.6, 1.6, d);
  #include <logdepthbuf_vertex>
}`;
  const SNOW_F = `uniform float uOutPow;

uniform float uOp; varying float vA; varying float vSoft;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
  #include <logdepthbuf_fragment>
  vec2 c = gl_PointCoord*2.0-1.0; float r = length(c); if (r > 1.0) discard;
  float core = 1.0 - smoothstep(mix(0.15, 0.55, vSoft), 1.0, r);
  vec3 col = mix(vec3(0.72, 0.78, 0.88), vec3(1.0), smoothstep(0.75, 0.2, r)); // faint cool rim so flakes show against snow
  gl_FragColor = vec4(col, core * vA * uOp * 0.9);
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(uOutPow));
}`;
  function polarDisc(maxR, segs) {
    const pos = [0, 0, 0], idx = []; const radii = [];
    for (let i = 1; ; i++) { const r = 3 * (Math.pow(1.05, i) - 1); radii.push(Math.min(r, maxR)); if (r >= maxR) break; }
    for (const r of radii) for (let s = 0; s < segs; s++) { const a = (s / segs) * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
    for (let s = 0; s < segs; s++) idx.push(0, 1 + ((s + 1) % segs), 1 + s);
    for (let i = 0; i < radii.length - 1; i++) for (let s = 0; s < segs; s++) {
      const a = 1 + i * segs + s, b = 1 + i * segs + ((s + 1) % segs), c = a + segs, d = b + segs;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const nrm = new Float32Array(pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setIndex(idx); return g;
  }
  function mergeGeos(list) { // [{geo, color:[r,g,b]}] → one non-indexed geometry with vertex colours
    const P = [], Nn = [], C = [];
    for (const { geo, color } of list) {
      const g = geo.index ? geo.toNonIndexed() : geo; const p = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < p.length; i++) { P.push(p[i]); Nn.push(n[i]); }
      for (let i = 0; i < p.length / 3; i++) C.push(color[0], color[1], color[2]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
  }
  G.mergeGeos = mergeGeos;

  G.SHADERS = { PROJECT, SKY_V, SKY_F, CL_V, CL_F, DECK_V, DECK_F, SNOW_V, SNOW_F };
  G.World = class {
    constructor(scene, renderer) {
      this.scene = scene; this.renderer = renderer;
      this.sunDir = new THREE.Vector3(0.62, 0.3, 0.42).normalize(); // low polar sun: long shadows, warm light
      this.space = 0; this.inCloud = 0; this.fogDensity = 6e-5;
      this.buildLights(); this.buildSky(); this.buildTerrain(); this.buildWater(); this.buildCity();
      this.buildTrees(); this.buildClouds(); this.buildSnow(); this.buildProps();
      this._hc = new THREE.Color();
    }

    buildLights() {
      const s = this.sun = new THREE.DirectionalLight(0xffe0c0, 2.4);
      s.castShadow = G.SET.shadows;
      const sz = 90; Object.assign(s.shadow.camera, { left: -sz, right: sz, top: sz, bottom: -sz, near: 1, far: 900 });
      const ms = G.SET.quality === 'ultra' ? 4096 : G.SET.quality === 'low' ? 1024 : 2048;
      s.shadow.camera.updateProjectionMatrix(); s.shadow.mapSize.set(ms, ms); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.05;
      this.scene.add(s); this.scene.add(s.target);
      this.hemi = new THREE.HemisphereLight(0xb8cfff, 0xdde6f3, 0.8); this.scene.add(this.hemi);
      this.scene.fog = new THREE.FogExp2(0xb3ccE6, 6e-5);
    }

    buildSky() {
      this.skyU = { uOutPow: G.U.uOutPow, uSun: { value: this.sunDir }, uSpace: { value: 0 }, uDip: { value: 0 }, uCloud: { value: 0 } };
      const mat = new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false });
      this.sky = new THREE.Mesh(new THREE.SphereGeometry(9e6, 48, 24), mat);
      this.sky.renderOrder = -1000; this.sky.frustumCulled = false; this.scene.add(this.sky);
      // reflection environment from the ground-level sky
      try {
        const envScene = new THREE.Scene();
        const em = mat.clone(); em.uniforms.uOutPow = { value: 1 }; envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), em)); // NB: building it with uOutPow 2.2 turned every lit surface black on real GPUs (verified)
        const pm = new THREE.PMREMGenerator(this.renderer);
        this.scene.environment = pm.fromScene(envScene, 0.02, 0.1, 200).texture;
        pm.dispose();
      } catch (e) { console.warn('PMREM failed', e); }
    }

    buildTerrain() {
      const n = 96, base = 1, levels = 15; this.clip = { n, base, levels: [] };
      const vNormal = `
vec2 lxz = uCenter + position.xz * uSpacing;
vec2 axz = lxz + uOrigin;
float th = terrainH(axz);
float te = max(uSpacing, 1.0);
float thx = terrainH(axz + vec2(te, 0.0));
float thz = terrainH(axz + vec2(0.0, te));
vec3 objectNormal = normalize(vec3(th - thx, te, th - thz));
vH = th; vSlope = 1.0 - objectNormal.y; vAXZ = axz;`;
      const vBegin = `vec3 transformed = vec3(lxz.x, th - uBias, lxz.y);`;
      const decl = 'varying float vH; varying float vSlope; varying vec2 vAXZ;\n' + G.GLSL_NOISE;
      for (let L = 0; L < levels; L++) {
        const geo = this.levelGeo(n, L > 0);
        const mat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
        const u = { uTrail: G.Snow.U.uTrail, uTrailI: G.Snow.U.uTrailI, uCenter: { value: new THREE.Vector2() }, uSpacing: { value: base * Math.pow(2, L) }, uBias: { value: L > 0 ? base * Math.pow(2, L) * 0.015 : 0 } };
        G.patchWorld(mat, 'terrain', {
          uniforms: u,
          vDecl: 'uniform vec2 uCenter; uniform float uSpacing; uniform float uBias;\n' + decl,
          vNormal, vBegin,
          fDecl: decl + G.Snow.GLSL + TERRAIN_COLOR,
          fColor: `diffuseColor.rgb = terrainColor(vAXZ, vH, vSlope, length(vWP - cameraPosition));
{ float tH = trailH(vAXZ); float tr = max(-tH, 0.0), bm = max(tH, 0.0), cl = vnoise(vAXZ * 9.0) * 0.6 + vnoise(vAXZ * 23.0) * 0.4;
  float te = 0.14; float wall = length(vec2(trailH(vAXZ + vec2(te, 0.0)) - trailH(vAXZ - vec2(te, 0.0)), trailH(vAXZ + vec2(0.0, te)) - trailH(vAXZ - vec2(0.0, te))));
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.52, 0.63, 0.82), smoothstep(0.02, 0.9, tr));       // packed, blue-shadowed snow in the trench
  diffuseColor.rgb *= 1.0 - 0.35 * smoothstep(0.05, 0.6, wall) * smoothstep(-0.1, 0.4, tr);    // occlusion down the trench walls
  diffuseColor.rgb *= mix(1.0, 0.8 + 0.32 * cl, smoothstep(0.03, 0.45, tr + bm));              // churned clumps
  diffuseColor.rgb *= 1.0 + bm * 0.1; }`,
          fNormal: `{
float sdn = length(vWP - cameraPosition); float kk = (1.0 - smoothstep(20.0, 260.0, sdn)) * (1.0 - smoothstep(0.35, 0.6, vSlope));
if (kk > 0.0) { vec2 q = vAXZ * vec2(0.85, 2.4); float e = 0.12;
  float s0 = vnoise(q), sx = vnoise(q + vec2(e, 0.0)), sz = vnoise(q + vec2(0.0, e));
  vec2 q2 = vAXZ * 7.0; float t0 = vnoise(q2), tx = vnoise(q2 + vec2(e, 0.0)), tz = vnoise(q2 + vec2(0.0, e));
  vec2 g = (vec2(sx - s0, sz - s0) * 0.26 + vec2(tx - t0, tz - t0) * 0.07 * (1.0 - smoothstep(8.0, 40.0, sdn))) / e * kk;
  normal = normalize(normal + (viewMatrix * vec4(-g.x, 0.0, -g.y, 0.0)).xyz); }
if (sdn < 40.0) { float te = 0.11; float hx = trailH(vAXZ + vec2(te, 0.0)) - trailH(vAXZ - vec2(te, 0.0)), hz = trailH(vAXZ + vec2(0.0, te)) - trailH(vAXZ - vec2(0.0, te));
  float ch = abs(trailH(vAXZ)); vec2 cq = vAXZ * 13.0; float c0 = vnoise(cq);
  vec2 tg = vec2(hx, hz) * (0.6 / (2.0 * te)) + vec2(vnoise(cq + vec2(0.1, 0.0)) - c0, vnoise(cq + vec2(0.0, 0.1)) - c0) * 3.0 * smoothstep(0.03, 0.4, ch);
  normal = normalize(normal + (viewMatrix * vec4(-tg.x, 0.0, -tg.y, 0.0)).xyz); } }`,
          fRough: 'roughnessFactor = mix(roughnessFactor, 0.6, smoothstep(0.1, 0.8, -trailH(vAXZ)));',
          fEmissive: `{
float sdx = length(vWP - cameraPosition);
if (sdx < 70.0) { vec3 vd = normalize(cameraPosition - vWP);
  float hsh = hash12(floor(vAXZ * 9.0) + floor(vd.xz * 14.0) * 17.0);
  totalEmissiveRadiance += vec3(1.6, 1.6, 1.8) * step(0.9972, hsh) * (1.0 - smoothstep(0.06, 0.35, abs(trailH(vAXZ)))) * (1.0 - smoothstep(20.0, 70.0, sdx)) * (1.0 - smoothstep(0.35, 0.6, vSlope)); } }`,
        });
        const mesh = new THREE.Mesh(geo.g, mat); mesh.frustumCulled = false; mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.clip.levels.push({ mesh, u, spacing: u.uSpacing.value, hole: geo.hole, total: geo.total });
      }
    }
    levelGeo(n, withHole) {
      const pos = [], nrm = [], inner = [], outer = [];
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { pos.push(i - n / 2, 0, j - n / 2); nrm.push(0, 1, 0); }
      const q = n / 4 - 1;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const cx = i - n / 2, cz = j - n / 2;
        const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
        const list = withHole && cx >= -q && cx < q && cz >= -q && cz < q ? inner : outer;
        list.push(a, c, b, b, c, d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      g.setIndex(inner.concat(outer));
      return { g, hole: inner.length, total: inner.length + outer.length };
    }

    buildWater() { // frozen sea: blue-white pack ice, wind-packed snow drifts, dark pressure cracks
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.6, 0.7, 0.8), roughness: 0.3, metalness: 0, envMapIntensity: 1.0 });
      G.patchWorld(mat, 'seaice', {
        fDecl: G.GLSL_NOISE,
        fColor: `
vec2 iq = vWP.xz + uOrigin;
float snowc = smoothstep(-0.05, 0.3, fbmN(iq / 90.0, 3) + 0.08);
float cr = abs(fbmN(iq / 140.0 + vec2(3.0), 4));
float crack = (1.0 - smoothstep(0.0, 0.012, cr)) * (1.0 - smoothstep(200.0, 2500.0, length(vWP - cameraPosition)));
vec3 ice = mix(vec3(0.40,0.55,0.68), vec3(0.62,0.72,0.81), vnoise(iq * 0.05));
vec3 ic = mix(ice, vec3(0.82,0.86,0.92), snowc * 0.9);
diffuseColor.rgb = mix(ic, vec3(0.16,0.25,0.34), crack * (1.0 - snowc));
float bIce = 1.0 - snowc;`,
        fRough: 'roughnessFactor = mix(0.85, 0.14, bIce);',
      });
      this.water = new THREE.Mesh(polarDisc(40000, 96), mat);
      this.water.frustumCulled = false; this.water.receiveShadow = true; this.scene.add(this.water);
    }

    buildCity() { // North Pole: no buildings. Collision/grid structures stay (empty) so the systems keep working.
      this.city = new THREE.Group(); this.scene.add(this.city);
      this.staticBoxes = []; this.towers = []; this.rebuildGrid(); this.buildingCount = 0;
    }
    buildCityUnused() {
      const H = N.hash, boxes = [], inst = [], towers = (this.towers = []);
      const pal = [[0.42, 0.40, 0.37], [0.50, 0.43, 0.33], [0.16, 0.19, 0.23], [0.22, 0.29, 0.36], [0.36, 0.20, 0.15], [0.55, 0.55, 0.55], [0.28, 0.27, 0.26]];
      const add = (x0, z0, x1, z1, base, top, col) => { boxes.push({ x0, z0, x1, z1, base, top }); inst.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, y: base, h: top - base, col }); };
      for (let bx = -32; bx <= 32; bx++) for (let bz = -32; bz <= 32; bz++) {
        const cx = bx * 80, cz = bz * 80, d = Math.hypot(cx, cz);
        if (d > 2450 || (bx === 0 && bz === 0) || H(bx + 5, bz + 9) < 0.07) continue;
        const r = H(bx * 1.3 + 2, bz * 0.7 - 1); const lots = [];
        if (r < 0.35) lots.push([cx - 29, cz - 29, cx + 29, cz + 29]);
        else if (r < 0.7) { if (H(bx, bz + 3) < 0.5) lots.push([cx - 29, cz - 29, cx - 1, cz + 29], [cx + 1, cz - 29, cx + 29, cz + 29]); else lots.push([cx - 29, cz - 29, cx + 29, cz - 1], [cx - 29, cz + 1, cx + 29, cz + 29]); }
        else lots.push([cx - 29, cz - 29, cx - 1, cz - 1], [cx + 1, cz - 29, cx + 29, cz - 1], [cx - 29, cz + 1, cx - 1, cz + 29], [cx + 1, cz + 1, cx + 29, cz + 29]);
        lots.forEach((l, k) => {
          const rr = H(cx * 0.13 + k * 7.1, cz * 0.17 - k * 3.3), rr2 = H(cx * 0.07 - k, cz * 0.11 + k * 2);
          const f = Math.exp(-((d / 1150) ** 2));
          let h = 12 + 300 * f * (0.25 + 0.75 * rr) + 55 * rr * (1 - f);
          if (rr2 > 0.93 && f > 0.3) h *= 1.45;
          const m = 1 + rr2 * 4; const x0 = l[0] + m, z0 = l[1] + m, x1 = l[2] - m, z1 = l[3] - m, w = x1 - x0, dd = z1 - z0;
          const col = pal[Math.floor(rr2 * 997) % pal.length];
          if (h >= 40 && Math.min(w, dd) > 14) {
            towers.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w, d: dd, h: 4 + h, base: 4, col, r1: rr, r2: rr2, flip: rr > 0.5 });
          } else if (h > 110 && w > 18) {
            const h1 = 4 + h * 0.55; add(x0, z0, x1, z1, 4, h1, col);
            const sx = w * 0.16, sz = dd * 0.16; add(x0 + sx, z0 + sz, x1 - sx, z1 - sz, h1, 4 + h, col);
            const cx2 = (x0 + x1) / 2, cz2 = (z0 + z1) / 2; add(cx2 - w * 0.12, cz2 - dd * 0.12, cx2 + w * 0.12, cz2 + dd * 0.12, 4 + h, 4 + h + 9, [0.2, 0.2, 0.21]);
          } else {
            add(x0, z0, x1, z1, 4, 4 + h, col);
            if (w > 14) { const cx2 = x0 + w * 0.3, cz2 = z0 + dd * 0.6; add(cx2 - 3, cz2 - 2, cx2 + 3, cz2 + 2, 4 + h, 4 + h + 3, [0.3, 0.3, 0.3]); }
          }
        });
      }
      this.staticBoxes = boxes;
      this.rebuildGrid();
      // render: one InstancedMesh per 640 m tile so frustum culling works per tile
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.08 });
      G.patchWorld(mat, 'building', this.buildingPatch = {
        fDecl: G.GLSL_NOISE,
        fColor: `
vec3 an = abs(vWN);
vec3 wpa = vWP + vec3(uOrigin.x, 0.0, uOrigin.y);
vec2 tn = normalize(vWN.xz + vec2(1e-5, 0.0));
vec2 fuv = vec2(dot(wpa.xz, vec2(-tn.y, tn.x)), wpa.y);
vec2 wsz = vec2(3.4, 3.8);
vec2 cell = fract(fuv / wsz); vec2 cid = floor(fuv / wsz);
float side = 1.0 - step(0.5, an.y);
float bWin = step(0.14, cell.x) * step(cell.x, 0.86) * step(0.22, cell.y) * step(cell.y, 0.88) * side * step(8.0, vWP.y);
bWin *= 1.0 - smoothstep(1800.0, 5000.0, length(vWP - cameraPosition));
float lum = hash12(cid + floor(wpa.xz * 0.01));
diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.025,0.04,0.055), vec3(0.09,0.11,0.13), lum), bWin);
diffuseColor.rgb *= 1.0 - step(0.93, fract(fuv.y / 3.8)) * side * 0.25;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05,0.055,0.06), side * (1.0 - step(7.6, vWP.y)) * step(0.35, fract(fuv.x / 6.0)));`,
        fRough: 'roughnessFactor = mix(roughnessFactor, 0.05, bWin); metalnessFactor = mix(metalnessFactor, 0.55, bWin);',
      });
      this.city = new THREE.Group(); this.scene.add(this.city);
      const tiles = new Map();
      inst.forEach((o) => { const k = Math.floor(o.x / 640) + ',' + Math.floor(o.z / 640); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(o); });
      const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
      const m4 = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
      for (const list of tiles.values()) {
        const g = box.clone(); const im = new THREE.InstancedMesh(g, mat, list.length);
        let mnx = 1e9, mnz = 1e9, mxx = -1e9, mxz = -1e9, mxy = 0;
        list.forEach((o, i) => {
          m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(o.w, o.h, o.d)); im.setMatrixAt(i, m4);
          const v = 0.9 + 0.2 * N.hash(o.x, o.z); im.setColorAt(i, c.setRGB(o.col[0] * v, o.col[1] * v, o.col[2] * v));
          mnx = Math.min(mnx, o.x - o.w / 2); mxx = Math.max(mxx, o.x + o.w / 2); mnz = Math.min(mnz, o.z - o.d / 2); mxz = Math.max(mxz, o.z + o.d / 2); mxy = Math.max(mxy, o.y + o.h);
        });
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3((mnx + mxx) / 2, mxy / 2, (mnz + mxz) / 2), Math.hypot(mxx - mnx, mxz - mnz, mxy) / 2);
        g.boundingBox = new THREE.Box3(new THREE.Vector3(mnx, 0, mnz), new THREE.Vector3(mxx, mxy, mxz));
        im.castShadow = im.receiveShadow = true; this.city.add(im);
      }
      this.buildingCount = boxes.length + towers.length;
      this.buildingMat = mat;
      this.initTowers(box, mat);
    }

    // ---- model towers (from assets/buildings.bin): LOD0 near, LOD1 mid, plain box far ----
    towerBoxes(t) {
      const out = [];
      if (!t.model) { out.push({ x0: t.x - t.w / 2, z0: t.z - t.d / 2, x1: t.x + t.w / 2, z1: t.z + t.d / 2, base: t.base, top: t.base + t.h - 4 }); return out; }
      for (const [y0, y1, a0, b0, a1, b1] of t.model.tiers) {
        const f = t.flip ? -1 : 1, xs = [t.x + a0 * t.s * f, t.x + a1 * t.s * f], zs = [t.z + b0 * t.s * f, t.z + b1 * t.s * f];
        out.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), base: t.base + y0 * t.hh, top: t.base + y1 * t.hh });
      }
      return out;
    }
    rebuildGrid() {
      const all = this.staticBoxes.slice(); for (const t of this.towers) all.push(...this.towerBoxes(t));
      this.boxes = all; this.maxTop = all.length ? Math.max(...all.map((b) => b.top)) : -1e9;
      this.grid = new Map();
      for (const b of all) for (let ix = Math.floor(b.x0 / 80); ix <= Math.floor(b.x1 / 80); ix++) for (let iz = Math.floor(b.z0 / 80); iz <= Math.floor(b.z1 / 80); iz++) {
        const k = ix * 1000 + iz; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(b);
      }
    }
    initTowers(box, mat) {
      const n = this.towers.length;
      this.farTowers = new THREE.InstancedMesh(box, mat, n); this.farTowers.count = 0; this.farTowers.frustumCulled = false;
      this.farTowers.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      this.farTowers.castShadow = this.farTowers.receiveShadow = true; this.city.add(this.farTowers);
      for (const t of this.towers) t.hh = t.h - 4;
      this.towerLod = null; this.towerModels = null;
      // tower meshes ship as base64 in a script (the host serves .js, not .bin); loaded after first frame so boot stays fast
      const sc = document.createElement('script'); sc.src = 'assets/buildings.js'; sc.async = true;
      sc.onload = () => { try { const bin = atob(window.G_TOWERS_B64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); window.G_TOWERS_B64 = null; this.loadTowerModels(u8.buffer); } catch (e) { console.warn('tower models failed, using boxes', e); } };
      sc.onerror = () => console.warn('tower models unavailable, using boxes');
      document.head.appendChild(sc);
    }
    loadTowerModels(buf) {
      const hl = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), base = 4 + hl;
      const tmat = this.buildingMat.clone(); tmat.side = THREE.DoubleSide; G.patchWorld(tmat, 'building', this.buildingPatch);
      this.towerModels = H.map((m, mi) => {
        const lods = m.lods.map((l, li) => {
          const q = new Uint16Array(buf, base + l.v, l.nv * 3), pos = new Float32Array(l.nv * 3);
          for (let i = 0; i < l.nv; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = l.min[k] + (q[i * 3 + k] / 65535) * l.range[k];
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          g.computeVertexNormals(); // non-indexed extruded tiers → flat walls the window shader can read
          const cap = 1 + this.towers.length;
          const im = new THREE.InstancedMesh(g, tmat, cap); im.count = 0; im.frustumCulled = false;
          im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
          im.castShadow = li === 0; im.receiveShadow = true; this.city.add(im);
          return im;
        });
        return { lods, ext: m.ext, tiers: m.tiers, aspect: m.aspect };
      });
      // assign each tower the model whose height:footprint ratio fits its lot best
      for (const t of this.towers) {
        const foot = Math.min(t.w, t.d), want = t.hh / foot;
        const ranked = this.towerModels.map((m, i) => ({ i, e: Math.abs(Math.log(m.aspect / want)) })).sort((a, b) => a.e - b.e);
        const m = this.towerModels[ranked[t.r2 < 0.6 || ranked.length < 2 ? 0 : 1].i];
        t.model = m; t.s = foot / Math.max(m.ext[0], m.ext[2]);
        t.hh = G.clamp(t.hh, t.s * 0.55, t.s * m.aspect * 1.6); t.h = t.hh + 4;
      }
      this.rebuildGrid(); this.towerLod = null;
      G.UI && G.UI.toast(`City: ${this.towers.length} model towers streamed in`);
    }
    updateTowers(cam) {
      if (!this.farTowers) return;
      const cx = cam.position.x + G.origin.x, cz = cam.position.z + G.origin.z;
      if (this.towerLod && Math.hypot(cx - this.towerLod.x, cz - this.towerLod.z) < 40 && Math.abs(cam.position.y - this.towerLod.y) < 60) return;
      this.towerLod = { x: cx, z: cz, y: cam.position.y };
      const q = G.SET.quality, R = { low: [350, 1300], medium: [600, 2000], high: [900, 2600], ultra: [1400, 3600] }[q] || [900, 2600];
      const m4 = this._m4 || (this._m4 = new THREE.Matrix4()), qt = this._q || (this._q = new THREE.Quaternion()), sc = this._s || (this._s = new THREE.Vector3()), p = this._p || (this._p = new THREE.Vector3()), c = this._c || (this._c = new THREE.Color());
      const qf = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), q0 = new THREE.Quaternion();
      if (this.towerModels) for (const m of this.towerModels) for (const im of m.lods) im.count = 0;
      let nf = 0;
      for (const t of this.towers) {
        const d = Math.hypot(t.x - cx, t.z - cz, Math.max(0, cam.position.y - t.h) * 0.5), v = 0.9 + 0.2 * N.hash(t.x, t.z);
        c.setRGB(t.col[0] * v, t.col[1] * v, t.col[2] * v);
        let im = null;
        if (t.model && d < R[1]) im = t.model.lods[d < R[0] ? 0 : 1];
        if (im) { m4.compose(p.set(t.x, t.base, t.z), t.flip ? qf : q0, sc.set(t.s, t.hh, t.s)); im.setMatrixAt(im.count, m4); im.setColorAt(im.count, c); im.count++; }
        else {
          const fw = t.model ? t.model.ext[0] * t.s : t.w, fd = t.model ? t.model.ext[2] * t.s : t.d;
          m4.compose(p.set(t.x, t.base, t.z), q0, sc.set(fw * 0.92, t.hh * 0.97, fd * 0.92)); this.farTowers.setMatrixAt(nf, m4); this.farTowers.setColorAt(nf, c); nf++;
        }
      }
      this.farTowers.count = nf; this.farTowers.instanceMatrix.needsUpdate = true; this.farTowers.instanceColor.needsUpdate = true;
      if (this.towerModels) for (const m of this.towerModels) for (const im of m.lods) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
    }

    buildTrees() { // branch-card firs shaped by the Snowcrowned Pine's outline (assets/pine.js) + painted needle atlas (pinetex.js)
      const dec = (str, T) => { const u = Uint8Array.from(atob(str), (c) => c.charCodeAt(0)); return new T(u.buffer); };
      const mk = (L) => {
        const d = G_PINE[L], pi = dec(d.p, Int16Array), ni = dec(d.n, Int8Array), ui = dec(d.u, Uint16Array), ci = dec(d.c, Uint8Array);
        const pos = Float32Array.from(pi, (v) => v / 10000), nrm = Float32Array.from(ni, (v) => v / 127), uv = Float32Array.from(ui, (v) => v / 65535), col = new Float32Array(ci.length);
        for (let i = 0; i < ci.length; i++) col[i] = ci[i] / 255;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        return g;
      };
      const tex = new THREE.CanvasTexture(G.makePineTexture(G.SET.quality === 'low' ? 512 : 1024));
      tex.encoding = THREE.sRGBEncoding; tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy ? this.renderer.capabilities.getMaxAnisotropy() : 1);
      const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.86, side: THREE.DoubleSide, alphaTest: 0.42 });
      mat.alphaToCoverage = true;
      // trees react to the hero: shockwaves whip them back and forth, Santa brushing past bends them aside, and a light wind sways the tips
      this.treeU = { uDist: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -1e5, 0, 1)) }, uDistT: { value: [0, 1, 2, 3].map(() => new THREE.Vector2(0, 99)) }, uHero: { value: new THREE.Vector4(0, -1e5, 0, 0) } };
      this.distK = 0;
      G.patchWorld(mat, 'tree', { uniforms: this.treeU, vDecl: 'uniform vec4 uDist[4]; uniform vec2 uDistT[4]; uniform vec4 uHero;\n',
        vBegin: `#include <begin_vertex>
#ifdef USE_INSTANCING
{
  vec3 base = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float hgt = clamp(transformed.y, 0.0, 1.4);
  vec3 wd = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec4 D = uDist[i]; vec2 T = uDistT[i];
    vec2 dv = base.xz - D.xz; float dd = length(dv) + 1e-3;
    float fall = 1.0 - smoothstep(D.w * 0.25, D.w, dd);
    float osc = exp(-T.y * 2.4) * cos(T.y * 10.0 - dd * 0.08);
    wd.xz += (dv / dd) * T.x * fall * osc;
  }
  vec2 hv = base.xz - uHero.xz; float hd = length(hv) + 1e-3;
  wd.xz += (hv / hd) * uHero.w * (1.0 - smoothstep(1.2, 5.5, hd)) * (1.0 - smoothstep(4.0, 14.0, abs(uHero.y - base.y - 3.0)));
  wd.x += sin(uTime * 1.3 + base.x * 0.15 + base.z * 0.11) * 0.05; wd.z += cos(uTime * 1.1 + base.z * 0.13) * 0.04;
  wd *= hgt * hgt;
  mat3 R = mat3(instanceMatrix); float s2 = dot(R[0], R[0]);
  transformed += vec3(dot(R[0], wd), dot(R[1], wd), dot(R[2], wd)) / s2;
}
#endif`,
        fDecl: G.GLSL_NOISE, fColor: `
diffuseColor.rgb *= 0.85 + 0.3 * vnoise(vWP.xz * 1.7 + vec2(vWP.y * 1.3));
if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.025, 0.055, 0.045), smoothstep(0.35, 0.6, dot(diffuseColor.rgb, vec3(0.333))));` });
      const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42, side: THREE.DoubleSide });
      this.treeMax = { low: 3000, medium: 6000, high: 9000, ultra: 13000 }[G.SET.quality] || 9000;
      this.treeNearR = { low: 160, medium: 260, high: 380, ultra: 520 }[G.SET.quality] || 380;
      this.treeMeshes = ['L0', 'L1'].map((L, i) => {
        const im = new THREE.InstancedMesh(mk(L), mat, this.treeMax);
        im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.treeMax * 3).fill(1), 3); im.count = 0;
        im.frustumCulled = false; im.castShadow = i === 0; im.receiveShadow = true; im.customDepthMaterial = depth; this.scene.add(im); return im;
      });
      this.trees = this.treeMeshes[1]; this.treeGen = null;
    }
    regenTrees(cx, cz) {
      const ax = cx + G.origin.x, az = cz + G.origin.z, cell = 17, R = G.SET.quality === 'low' ? 1100 : 1700, H = N.hash;
      const gx = Math.floor(ax / cell), gz = Math.floor(az / cell), n = Math.ceil(R / cell), nr2 = this.treeNearR * this.treeNearR;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
      const [near, far] = this.treeMeshes; let nn = 0, nf = 0; const cand = []; this.treeNear = [];
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        if (i * i + j * j > n * n) continue;
        const ix = gx + i, iz = gz + j, h1 = H(ix * 1.7, iz * 2.3);
        const wx = (ix + 0.5) * cell + (h1 - 0.5) * cell * 0.9, wz = (iz + 0.5) * cell + (H(ix * 3.1, iz * 0.9) - 0.5) * cell * 0.9;
        const dc = Math.hypot(wx, wz); if (dc < 55) continue; // keep the middle of the starting clearing open for fights
        const ring = 0.16 * Math.exp(-((dc - 170) ** 2) / (120 * 120)); // groves framing the clearing
        const fo = N.forestN(wx, wz) + (N.vnoise(wx / 300, wz / 300) - 0.5) * 0.25 + ring;
        if (fo < 0.02 && h1 > 0.045) continue;
        cand.push([(wx - ax) ** 2 + (wz - az) ** 2, wx, wz, ix, iz, h1, fo]);
      }
      cand.sort((p, q) => p[0] - q[0]); // nearest first, so the cap trims the far edge evenly
      for (const [d2, wx, wz, ix, iz, h1, fo] of cand) {
        if (nn + nf >= this.treeMax) break;
        const h = N.terrainH(wx, wz); if (h < 1 || h > 1400) continue;
        if (Math.abs(N.terrainH(wx + 4, wz) - h) > 2.6) continue;
        const sc = 3 + h1 * 4.5 + Math.max(0, fo) * 6; // little pines, 3–9 m
        q.setFromAxisAngle(up, h1 * 40); m4.compose(p.set(wx - G.origin.x, h - 0.2, wz - G.origin.z), q, s.set(sc * (0.85 + H(ix, iz) * 0.3), sc, sc * (0.85 + H(iz, ix) * 0.3)));
        const v = 0.82 + 0.3 * H(ix, iz); c.setRGB(v, v, v * 1.02);
        const im = d2 < nr2 ? near : far, k = im === near ? nn++ : nf++;
        if (im === near) this.treeNear.push(wx - G.origin.x, h, wz - G.origin.z, sc);
        im.setMatrixAt(k, m4); im.setColorAt(k, c);
      }
      near.count = nn; far.count = nf;
      for (const im of this.treeMeshes) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
      this.treeGen = { x: cx, z: cz };
    }

    buildSnow() {
      const n = { low: 1200, medium: 2200, high: 3200, ultra: 4500 }[G.SET.quality] || 3200, seed = new Float32Array(n * 3); // light snow, not a blizzard
      for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
      this.snowU = { uOutPow: G.U.uOutPow, uTime: G.U.uTime, uCam: { value: new THREE.Vector3() }, uBox: { value: 52 }, uScale: G.U.uPointScale, uOp: { value: 1 } };
      this.snow = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: SNOW_V, fragmentShader: SNOW_F, uniforms: this.snowU, transparent: true, depthWrite: false }));
      this.snow.frustumCulled = false; this.snow.renderOrder = 9; this.scene.add(this.snow);
    }

    buildClouds() {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
      for (let i = 0; i < 26; i++) {
        const px = 64 + G.rand(-30, 30), py = 64 + G.rand(-22, 22), r = G.rand(18, 40);
        const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
      }
      const tex = new THREE.CanvasTexture(cv);
      const T = 30000, clusters = { low: 30, medium: 50, high: 70, ultra: 90 }[G.SET.quality] || 70;
      const corner = [], center = [], size = [], shade = [], idx = []; this.puffs = [];
      let k = 0;
      for (let c = 0; c < clusters; c++) {
        const cx = Math.random() * T, cz = Math.random() * T, cy = 2350 + Math.random() * 500, n = 8 + Math.floor(Math.random() * 6);
        for (let i = 0; i < n; i++) {
          const px = cx + G.rand(-1000, 1000), pz = cz + G.rand(-1000, 1000), py = cy + G.rand(-120, 260) * (1 - Math.abs(px - cx) / 1500), s = G.rand(380, 900), sh = G.clamp((py - cy + 150) / 400, 0, 1);
          this.puffs.push([px, py, pz, s]);
          for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { corner.push(u, v); center.push(px, py, pz); size.push(s); shade.push(sh); }
          idx.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4;
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(corner.length / 2 * 3), 3));
      g.setAttribute('corner', new THREE.Float32BufferAttribute(corner, 2));
      g.setAttribute('center', new THREE.Float32BufferAttribute(center, 3));
      g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1));
      g.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1));
      g.setIndex(idx);
      this.cloudU = { uOutPow: G.U.uOutPow, uTex: { value: tex }, uCamAbs: { value: new THREE.Vector2() }, uTile: { value: T }, uR: G.U.uR, uLight: { value: 1 } };
      this.clouds = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: CL_V, fragmentShader: CL_F, uniforms: this.cloudU, transparent: true, depthWrite: false }));
      this.clouds.frustumCulled = false; this.clouds.renderOrder = 2; this.scene.add(this.clouds);
      this.cloudTile = T;
      // high-altitude cloud deck (visible from the stratosphere and orbit)
      this.deckU = { uOutPow: G.U.uOutPow, uR: G.U.uR, uOrigin: G.U.uOrigin, uOp: { value: 0 } };
      this.deck = new THREE.Mesh(polarDisc(40000, 72), new THREE.ShaderMaterial({ vertexShader: DECK_V, fragmentShader: DECK_F, uniforms: this.deckU, transparent: true, depthWrite: false }));
      this.deck.frustumCulled = false; this.deck.renderOrder = 3; this.scene.add(this.deck);
    }

    buildProps() { // wrapped presents: physics props that scatter on takeoffs, landings and shockwaves
      this.props = [];
      const box = new THREE.BoxGeometry(1, 1, 1), M = (c, r = 0.45, m = 0.05) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      const paper = [M(0xb3121f), M(0x0f6b3a), M(0x1d4f9c), M(0xe8e4da), M(0x6a1b7a)], ribbon = [M(0xe3b341, 0.3, 0.6), M(0xe9edf2, 0.35, 0.2), M(0xc0161f, 0.4, 0.1)];
      for (let i = 0; i < 34; i++) {
        const w = G.rand(0.6, 1.3), hgt = G.rand(0.5, 1.1), d = G.rand(0.6, 1.3), pm = paper[i % paper.length], rm = ribbon[(i * 7) % ribbon.length];
        const m = new THREE.Mesh(box, pm); m.scale.set(w, hgt, d);
        const r1 = new THREE.Mesh(box, rm); r1.scale.set(1.02, 1.02, 0.16); const r2 = new THREE.Mesh(box, rm); r2.scale.set(0.16, 1.02, 1.02);
        m.add(r1, r2); [m, r1, r2].forEach((o) => { o.castShadow = o.receiveShadow = true; });
        const a = Math.random() * 6.283, r = G.rand(8, 34);
        const p = { mesh: m, pos: new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), vel: new THREE.Vector3(), av: new THREE.Vector3(), half: hgt / 2, sleep: false };
        p.pos.y = this.floorAt(p.pos.x, p.pos.z) + p.half; m.position.copy(p.pos); m.rotation.y = Math.random() * 6; this.scene.add(m); this.props.push(p);
      }
    }
    impulse(c, radius, strength, up = 0.6) {
      for (const p of this.props) {
        const dx = p.pos.x - c.x, dz = p.pos.z - c.z, dy = p.pos.y - c.y, d = Math.hypot(dx, dy, dz);
        if (d > radius) continue; const f = strength * (1 - d / radius), l = Math.hypot(dx, dz) || 1;
        p.vel.x += (dx / l) * f; p.vel.z += (dz / l) * f; p.vel.y += f * up + 1; p.av.set(G.rand(-1, 1), G.rand(-1, 1), G.rand(-1, 1)).multiplyScalar(f * 0.8); p.sleep = false;
      }
    }

    // ---- queries (local coordinates) ----
    terrainAt(x, z) { return N.terrainH(x + G.origin.x, z + G.origin.z); }
    groundAt(x, z) { const h = N.terrainH(x + G.origin.x, z + G.origin.z); return h < 0 ? 0 : h; }
    floorAt(x, z) {
      const ax = x + G.origin.x, az = z + G.origin.z;
      let h = N.terrainH(ax, az); this.lastWater = false;
      if (h < 0) h = 0; // sea ice is solid
      if (ax * ax + az * az < 2600 * 2600) {
        const list = this.grid.get(Math.floor(ax / 80) * 1000 + Math.floor(az / 80));
        if (list) for (const b of list) if (ax >= b.x0 && ax <= b.x1 && az >= b.z0 && az <= b.z1 && b.top > h) { h = b.top; this.lastWater = false; }
      }
      return h;
    }
    insideBox(ax, az, y, r) {
      const list = this.grid.get(Math.floor(ax / 80) * 1000 + Math.floor(az / 80)); if (!list) return false;
      for (const b of list) if (y < b.top && y > b.base - 1 && ax > b.x0 - r && ax < b.x1 + r && az > b.z0 - r && az < b.z1 + r) return true;
      return false;
    }
    collide(pos, vel, r, h) {
      let ax = pos.x + G.origin.x, az = pos.z + G.origin.z;
      if (ax * ax + az * az > 2650 * 2650 || pos.y > this.maxTop + 1) return null;
      let hit = null; const cx = Math.floor(ax / 80), cz = Math.floor(az / 80);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const list = this.grid.get((cx + i) * 1000 + cz + j); if (!list) continue;
        for (const b of list) {
          if (pos.y >= b.top - 0.01 || pos.y + h <= b.base) continue;
          const mnx = b.x0 - r, mxx = b.x1 + r, mnz = b.z0 - r, mxz = b.z1 + r;
          if (ax <= mnx || ax >= mxx || az <= mnz || az >= mxz) continue;
          const pl = ax - mnx, pr = mxx - ax, pb = az - mnz, pf = mxz - az, pu = b.top - pos.y;
          const m = Math.min(pl, pr, pb, pf); let nx = 0, ny = 0, nz = 0;
          if (pu < 0.8 && pu <= m) { pos.y = b.top; ny = 1; }
          else if (m === pl) { ax = mnx; nx = -1; } else if (m === pr) { ax = mxx; nx = 1; } else if (m === pb) { az = mnz; nz = -1; } else { az = mxz; nz = 1; }
          const into = vel.x * nx + vel.y * ny + vel.z * nz;
          if (into < 0) { vel.x -= into * nx; vel.y -= into * ny; vel.z -= into * nz; }
          hit = { nx, ny, nz, speed: Math.max(hit ? hit.speed : 0, -into) };
        }
      }
      pos.x = ax - G.origin.x; pos.z = az - G.origin.z;
      return hit;
    }
    segmentBlocked(a, b) {
      const d = a.distanceTo(b), n = Math.ceil(d / 2);
      for (let i = 1; i < n; i++) {
        const t = i / n, x = a.x + (b.x - a.x) * t + G.origin.x, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t + G.origin.z;
        if (x * x + z * z < 2600 * 2600 && this.insideBox(x, z, y, 0)) return true;
      }
      return false;
    }
    camRay(from, to, r) { // fraction of the segment that is clear
      const d = from.distanceTo(to), n = Math.max(2, Math.ceil(d / 0.4));
      for (let i = 1; i <= n; i++) {
        const t = i / n, x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t, z = from.z + (to.z - from.z) * t;
        const ax = x + G.origin.x, az = z + G.origin.z;
        if (y < N.terrainH(ax, az) + 0.4 || (ax * ax + az * az < 2600 * 2600 && this.insideBox(ax, az, y, r))) return Math.max(0, (i - 1) / n);
      }
      return 1;
    }

    // a shockwave (local coords): nearby trees whip about and shed their snow
    disturb(pos, r, strength) {
      if (!this.treeU) return; const k = this.distK++ % 4;
      this.treeU.uDist.value[k].set(pos.x, pos.y, pos.z, r); this.treeU.uDistT.value[k].set(Math.min(3, strength), 0);
      const T = this.treeNear || []; let n = 0;
      for (let i = 0; i < T.length && n < 40; i += 4) { const dx = T[i] - pos.x, dz = T[i + 2] - pos.z; if (dx * dx + dz * dz < r * r) { this.shedSnow(T[i], T[i + 1], T[i + 2], T[i + 3], Math.min(1, strength)); n++; } }
    }
    shedSnow(x, y, z, sc, k = 1) { // a puff of snow sliding off the branches
      for (let j = 0; j < 10 * k + 4; j++) { const a = Math.random() * 6.283, r = Math.random() * sc * 0.3, hy = y + sc * (0.35 + Math.random() * 0.6);
        G.fx.dust.emit(x + Math.cos(a) * r, hy, z + Math.sin(a) * r, G.rand(-0.6, 0.6), G.rand(-0.5, 0.4), G.rand(-0.6, 0.6), G.rand(1.2, 2.2), 0.4, G.rand(1, 2.2), 0.96, 0.97, 1, 0.75, 0.8, 4); }
    }
    rebase(dx, dz) {
      this.city.position.set(-G.origin.x, 0, -G.origin.z);
      if (this.treeNear) for (let i = 0; i < this.treeNear.length; i += 4) { this.treeNear[i] -= dx; this.treeNear[i + 2] -= dz; }
      if (this.treeU) for (const d of this.treeU.uDist.value) { d.x -= dx; d.z -= dz; }
      for (const p of this.props) { p.pos.x -= dx; p.pos.z -= dz; p.mesh.position.copy(p.pos); }
      this.treeGen = null; this.towerLod = null;
    }

    update(dt, cam, focus) {
      const alt = Math.max(1, cam.position.y);
      if (this.treeU) { // shockwave ages, and Santa pushing through the trees
        for (const t of this.treeU.uDistT.value) t.y += dt;
        const p = G.player; if (p) { const sp = Math.hypot(p.vel.x, p.vel.z), hk = G.clamp((sp - 3) / 25, 0, 1) * 1.4; this.treeU.uHero.value.set(p.pos.x, p.pos.y, p.pos.z, hk);
          this.brushT = (this.brushT || 0) - dt;
          if (hk > 0.15 && this.brushT <= 0 && this.treeNear) { this.brushT = 0.12; const T = this.treeNear;
            for (let i = 0; i < T.length; i += 4) { const dx = T[i] - p.pos.x, dz = T[i + 2] - p.pos.z; if (dx * dx + dz * dz < 9 && Math.abs(p.pos.y - T[i + 1] - T[i + 3] * 0.5) < T[i + 3]) { this.shedSnow(T[i], T[i + 1], T[i + 2], T[i + 3], 0.6); break; } } } }
      }
      const space = this.space = G.sstep(12000, 60000, alt);
      // clouds: how deep inside a puff is the camera?
      const camAX = cam.position.x + G.origin.x, camAZ = cam.position.z + G.origin.z, T = this.cloudTile;
      let inC = 0;
      if (alt > 1900 && alt < 3900) for (const p of this.puffs) {
        let rx = ((p[0] - camAX + T * 0.5) % T + T) % T - T * 0.5, rz = ((p[2] - camAZ + T * 0.5) % T + T) % T - T * 0.5;
        const dy = (p[1] - alt) * 2; const d = Math.sqrt(rx * rx + rz * rz + dy * dy) / (p[3] * 0.62);
        if (d < 1) inC = Math.max(inC, 1 - d);
      }
      this.inCloud = G.damp(this.inCloud, Math.min(1, inC * 1.6), 4, dt);
      this.cloudU.uCamAbs.value.set(camAX, camAZ);
      this.deckU.uOp.value = G.sstep(7000, 20000, alt);
      // sky + fog
      const dip = Math.sqrt(2 * alt / G.CFG.R);
      this.skyU.uSpace.value = space; this.skyU.uDip.value = Math.min(dip, 0.6); this.skyU.uCloud.value = this.inCloud * 0.85;
      this.sky.position.copy(cam.position);
      const fd = 6e-5 * (0.12 + 0.88 * Math.exp(-alt / 5000)) * (1 - space * 0.6) + this.inCloud * 0.006;
      this.fogDensity = fd; this.scene.fog.density = G.SET.quality === 'low' ? fd * 1.3 : fd;
      horizonColor(space, this.scene.fog.color); this.scene.fog.color.lerp(this._hc.setRGB(0.86, 0.88, 0.9), this.inCloud);
      this.hemi.intensity = G.lerp(0.8, 0.18, space);
      this.cloudU.uLight.value = G.lerp(1, 1.08, space);
      // terrain clipmap: choose visible levels
      const clip = this.clip, half = clip.n / 2;
      const maxR = Math.min(Math.sqrt(2 * G.CFG.R * alt) * 1.25 + 30000, 4.5 / Math.max(fd, 1e-7));
      let minL = 0; while (minL < clip.levels.length - 1 && half * clip.levels[minL].spacing < alt * 0.7) minL++;
      clip.levels.forEach((L, i) => {
        const innerR = (clip.n / 4 - 1) * L.spacing;
        const vis = i >= minL && (i === minL || innerR < maxR);
        L.mesh.visible = vis; if (!vis) return;
        if (i === minL || i === 0) L.mesh.geometry.setDrawRange(0, L.total); else L.mesh.geometry.setDrawRange(L.hole, L.total - L.hole);
        const st = L.spacing * 2;
        L.u.uCenter.value.set(Math.round(camAX / st) * st - G.origin.x, Math.round(camAZ / st) * st - G.origin.z);
      });
      // ocean + deck follow the camera horizontally (flat surfaces don't swim)
      const s = Math.max(1, alt / 500);
      this.water.position.set(cam.position.x, 0, cam.position.z); this.water.scale.set(s, 1, s);
      this.deck.position.set(cam.position.x, 3100, cam.position.z); this.deck.scale.set(s, 1, s);
      // forests stream around the camera
      const tv = alt < 3800; for (const im of this.treeMeshes) im.visible = tv;
      if (tv && (!this.treeGen || (Math.hypot(cam.position.x - this.treeGen.x, cam.position.z - this.treeGen.z) > 120 && G.realNow - (this.treeT || 0) > 0.5))) { this.treeT = G.realNow; this.regenTrees(cam.position.x, cam.position.z); }
      // city visible until high altitude (distance-based deactivation)
      this.snowU.uCam.value.copy(cam.position); this.snowU.uOp.value = 1 - G.sstep(1200, 2600, alt); this.snow.visible = this.snowU.uOp.value > 0.01 && !(G.Title && G.Title.on && G.Title.inCave);
      this.city.visible = alt < 30000;
      if (this.city.visible) this.updateTowers(cam);
      // sun + shadow follow the player
      this.sun.position.copy(focus).addScaledVector(this.sunDir, 400); this.sun.target.position.copy(focus);
      this.sun.castShadow = G.SET.shadows && G.SET.quality !== 'low' && focus.y < 1500;
      // props
      for (const p of this.props) {
        if (p.sleep) continue;
        p.vel.y -= 26 * dt; p.pos.addScaledVector(p.vel, dt);
        const f = this.floorAt(p.pos.x, p.pos.z);
        if (p.pos.y - p.half < f) { p.pos.y = f + p.half; p.vel.y = Math.abs(p.vel.y) > 2 ? -p.vel.y * 0.3 : 0; p.vel.x *= 0.82; p.vel.z *= 0.82; p.av.multiplyScalar(0.8); }
        this.collide(p.pos, p.vel, p.half, p.half * 2);
        const w = p.av.length(); if (w > 0.001) p.mesh.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(p.av.clone().divideScalar(w), w * dt * 6));
        p.mesh.position.copy(p.pos);
        if (p.vel.lengthSq() < 0.02 && w < 0.05 && p.pos.y - p.half <= f + 0.01) p.sleep = true;
      }
    }
  };
})();
