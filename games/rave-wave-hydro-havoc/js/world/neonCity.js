// The Neon City from PulseCore (Levi's music visualizer), rebuilt in real 3D.
// Same block generator, sizes, colours, window odds, shopfronts, roof rails, antennas,
// scaffolds and streets as PulseCore's "3D wireframe city engine", but the buildings stand still.
// PulseCore lengths are metres here.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { DISTRICT, RIVER, cityMask, cityAt, riverNearest, riverHalfWidth, landAt } from './terrainShape.js';

// ---- straight from PulseCore
const BP = 60, HS = 7;
const TEAL = [70, 240, 210], RAIL = [205, 150, 255], WY = [255, 196, 60], WC = [59, 230, 255], STREET = [255, 140, 40], SCAF = [255, 176, 42];
const ANT = [[255, 210, 58], [90, 168, 255], [255, 74, 74], [232, 244, 255]];
function hash(a, b, c) { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function mkBld(i, j, n, w, d, big) {
  const id = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(n + 1, 83492791)) | 0, r = (k) => hash(id, k, n + 11);
  const q = r(1), h = big ? 42 + r(2) * 50 : q < 0.6 ? 9 + r(2) * 16 : q < 0.9 ? 24 + r(2) * 22 : 46 + r(2) * 36;
  const tiers = h > 40 ? (r(3) < 0.5 ? 3 : 2) : h > 20 && r(3) < 0.45 ? 2 : 1, rq = r(4);
  return { id, w, d, h, tiers, roof: rq < 0.36 ? 'ant' : rq < 0.6 ? 'scaf' : rq < 0.78 ? 'hvac' : 'none',
    ant: ANT[Math.floor(r(5) * 4)], antH: 7 + r(7) * 14, band: Math.floor(r(8) * 44), shop: r(9) < 0.55 ? 0 : 1 };
}
function genBlock(i, j) {
  const x0 = i * BP + HS, z0 = j * BP + HS, sz = BP - 2 * HS, out = [], r = (k) => hash(i * 7919 + k, j * 104729 + 3, k * 31 + 7);
  const put = (n, a, b, c, d, big) => { const o = mkBld(i, j, n, c - a, d - b, big); o.x = (a + c) / 2; o.z = (b + d) / 2; o.yaw = 0; out.push(o); };
  if (r(1) < 0.16) put(0, x0 + 3, z0 + 3, x0 + sz - 3, z0 + sz - 3, true);
  else { const half = sz / 2; for (let a = 0; a < 2; a++) for (let q = 0; q < 2; q++) { const s = 0.8 + r(10 + a * 2 + q) * 2.4; put(a * 2 + q + 1, x0 + a * half + s, z0 + q * half + s, x0 + (a + 1) * half - s, z0 + (q + 1) * half - s, false); } }
  return out;
}

// ---- shared shader pieces
const lin = (c, k = 1) => { const o = new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace); return [o.r * k, o.g * k, o.b * k]; };
const v3 = (c, k) => `vec3(${lin(c, k).map((n) => n.toFixed(4)).join(',')})`;
const fogU = { uFog: { value: new THREE.Vector3(...CONFIG.palette.fog) }, uFogD: { value: CONFIG.fogDensity * 0.8 } };
const FOG = 'uniform vec3 uFog; uniform float uFogD; vec3 fogged(vec3 c, float d){ float f = 1.0 - exp(-uFogD*uFogD*d*d); return mix(c, uFog, f); }';

export function createNeonCity({ terrain }) {
  const group = new THREE.Group();
  group.name = 'neon-city';
  const G = DISTRICT.ground;
  const uTime = { value: 0 }, uBass = { value: 0.3 }, uTreble = { value: 0.2 }, uBeat = { value: 0 };

  // ---------------------------------------------------------------- where the buildings go
  const blds = [];
  /** Clear of the water, the quay and the race line at every corner? */
  const clear = (o, gap) => {
    const c = Math.cos(o.yaw), s = Math.sin(o.yaw);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const lx = a * o.w / 2, lz = b * o.d / 2, x = o.x + lx * c + lz * s, z = o.z - lx * s + lz * c;
      if (cityMask(x, z) < 0.97) return false;
      const n = riverNearest(x, z);
      if (n.d < riverHalfWidth(n.s) + gap) return false;
    }
    return true;
  };
  // PulseCore's street grid over the whole city, taller toward downtown
  const X1 = DISTRICT.coast + 30;
  for (let i = Math.floor(DISTRICT.x0 / BP); i <= X1 / BP; i++) for (let j = Math.floor(DISTRICT.z0 / BP); j <= DISTRICT.z1 / BP; j++) {
    for (const o of genBlock(i, j)) {
      const n = riverNearest(o.x, o.z), far = n.d > riverHalfWidth(n.s) + 55;
      if (far ? cityMask(o.x + o.w / 2 + 2, o.z) < 0.97 : !clear(o, 11.5)) continue;
      o.h *= 1 + 0.75 * Math.exp(-(((o.x + 330) / 260) ** 2) - (((o.z + 60) / 330) ** 2));
      blds.push(o);
    }
  }
  // corners where the course cuts across the grid: fill in with towers facing the water
  const grid = new Map(), key = (x, z) => `${Math.floor(x / 40)},${Math.floor(z / 40)}`;
  const mark = (o) => { const k = key(o.x, o.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); };
  blds.forEach(mark);
  const near = (x, z) => { const out = [], a = Math.floor(x / 40), b = Math.floor(z / 40); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) out.push(...(grid.get(`${a + i},${b + j}`) || [])); return out; };
  const front = [];
  for (const side of [-1, 1]) for (let s = 0, k = 0; s < RIVER.length; s += 4, k++) {
    if (cityAt(s) < 0.95) continue;
    const i = RIVER.s.findIndex((v) => v >= s) % RIVER.pts.length, a = RIVER.pts[i], b = RIVER.pts[(i + 1) % RIVER.pts.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
    if (Math.max(Math.abs(ux), Math.abs(uz)) > 0.995) continue;       // straight avenue: the grid already lines it
    const o = mkBld(k + 500, side * 31, 1, 15 + hash(k, side, 1) * 4, 15 + hash(k, side, 2) * 4, hash(k, side, 3) < 0.22);
    if (o.h < 16) o.h += 9;
    const off = riverHalfWidth(s) + 12.5 + o.w / 2;
    o.x = a[0] - uz * off * side; o.z = a[1] + ux * off * side; o.yaw = Math.atan2(ux, uz);
    if (!clear(o, 11)) continue;
    if (near(o.x, o.z).some((q) => Math.hypot(q.x - o.x, q.z - o.z) < (Math.max(q.w, q.d) + Math.max(o.w, o.d)) / 2 + 3)) continue;
    blds.push(o); front.push(o); mark(o);
  }

  // ---------------------------------------------------------------- towers: one instanced draw call
  const pos = [], size = [], info = [];
  const lines = { p: [], roof: [], band: [], col: [] };       // roof furniture, as real wires
  const tips = { p: [], roof: [], band: [], col: [] };
  for (const o of blds) {
    const hs = o.tiers === 1 ? [o.h] : o.tiers === 2 ? [o.h * 0.62, o.h] : [o.h * 0.45, o.h * 0.76, o.h];
    let y0 = 0, ins = 0;
    hs.forEach((y1, t) => {
      ins = t === 0 ? 0 : Math.min(o.w, o.d) / 2 * (t === 1 ? 0.18 : 0.34);
      pos.push(o.x, G, o.z, o.yaw); size.push(o.w / 2 - ins, o.d / 2 - ins, y0, y1);
      info.push(o.band, t, Math.floor(hash(o.id, t, 5) * 900), o.shop);
      y0 = y1;
    });
    const hw = o.w / 2 - ins, hd = o.d / 2 - ins, c = Math.cos(o.yaw), s = Math.sin(o.yaw);
    const vert = (T, x, y, z, col) => { T.p.push(o.x + x * c + z * s, y, o.z - x * s + z * c); T.roof.push(o.h); T.band.push(o.band); T.col.push(...col); };
    const seg = (a, b, col) => { vert(lines, ...a, col); vert(lines, ...b, col); };
    const wire = (x0, x1, y1, z0, z1, col) => {
      const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      P.forEach((p, i) => { const q = P[(i + 1) % 4]; seg([p[0], y1, p[1]], [q[0], y1, q[1]], col); seg([p[0], 0, p[1]], [p[0], y1, p[1]], col); });
    };
    if (o.roof === 'ant') {
      const hh = o.antH, col = lin(o.ant, 1.8);
      seg([0, 0, 0], [0, hh, 0], col); seg([0.7, 0, 0], [0.25, hh * 0.8, 0], col);
      for (let q = 1; q < hh * 0.8; q += 2.2) seg([0, q, 0], [0.7 - 0.45 * q / hh, q + 0.8, 0], col);
      vert(tips, 0, hh, 0, lin(o.ant, 1.5));
    } else if (o.roof === 'scaf') {
      const col = lin(SCAF, 1.6), a = hw - 1.3, b = hd - 1.3;
      wire(-a, a, 1.9, -b, b, col);
      const P = [[-a, -b], [a, -b], [a, b], [-a, b]], Q = [[-a + 1.2, -b + 1.2], [a - 1.2, -b + 1.2], [a - 1.2, b - 1.2], [-a + 1.2, b - 1.2]];
      const mix = (u, v, t) => [u[0] + (v[0] - u[0]) * t, 1.9, u[1] + (v[1] - u[1]) * t];
      for (let k = 0; k < 4; k++) {
        seg(mix(Q[k], Q[(k + 1) % 4], 0), mix(Q[k], Q[(k + 1) % 4], 1), col);
        for (let m = 1; m < 4; m++) seg(mix(P[k], P[(k + 1) % 4], m / 4), mix(Q[k], Q[(k + 1) % 4], m / 4 + 0.08), col);
      }
    } else if (o.roof === 'hvac') {
      const col = lin(TEAL, 1.1);
      wire(-hw + hw * 0.3, -hw + hw * 0.9, 2.4, -hd + hd * 0.4, 0, col);
      wire(hw * 0.1, hw * 0.6, 1.6, hd * 0.1, hd * 0.6, col);
    }
  }
  const box = new THREE.BoxGeometry(2, 1, 2).translate(0, 0.5, 0);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = box.index; geo.setAttribute('position', box.attributes.position); geo.setAttribute('normal', box.attributes.normal);
  geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 4));
  geo.setAttribute('iSize', new THREE.InstancedBufferAttribute(new Float32Array(size), 4));
  geo.setAttribute('iInfo', new THREE.InstancedBufferAttribute(new Float32Array(info), 4));
  geo.instanceCount = pos.length / 4;
  const towers = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { uTime, uBass, uTreble, ...fogU }, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 iPos; attribute vec4 iSize; attribute vec4 iInfo; 
      varying vec2 vUv2; varying float vLen; varying vec3 vTier; varying vec4 vInfo; varying float vFace; varying float vDepth; varying float vTop;
      void main(){
        bool top = normal.y > 0.5;
        // the walls run 1.1 m past the roof to carry PulseCore's violet roof rail
        float yy = mix(iSize.z, iSize.w + (top ? 0.0 : 1.1), position.y);
        vec3 p = vec3(position.x * iSize.x, yy, position.z * iSize.y);
        vTop = top ? 1.0 : 0.0;
        bool sideX = abs(normal.x) > 0.5;
        vLen = 2.0 * (sideX ? iSize.y : iSize.x);
        vUv2 = top ? p.xz + iSize.xy : vec2((sideX ? p.z + iSize.y : p.x + iSize.x), yy);
        vFace = sideX ? (normal.x > 0.0 ? 3.0 : 2.0) : (normal.z > 0.0 ? 1.0 : 0.0);
        if (top) vFace = 2.0 * iSize.y;
        vTier = vec3(iSize.z, iSize.w, iInfo.y); vInfo = iInfo;
        float c = cos(iPos.w), s = sin(iPos.w);
        vec3 w = vec3(iPos.x + p.x * c + p.z * s, iPos.y + yy, iPos.z - p.x * s + p.z * c);
        vec4 mv = viewMatrix * vec4(w, 1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uBass, uTreble; ${FOG}
      varying vec2 vUv2; varying float vLen; varying vec3 vTier; varying vec4 vInfo; varying float vFace; varying float vDepth; varying float vTop;
      float h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      float line(float d, float w){ return 1.0 - smoothstep(0.5 * w, 0.5 * w + max(w, 0.02), abs(d)); }
      void main(){
        float face = floor(vFace + 0.5), seed = floor(vInfo.z + 0.5), tier = floor(vTier.z + 0.5);   // exact, so windows don't shimmer
        float px = max(fwidth(vUv2.x), fwidth(vUv2.y));
        float lw = max(0.13, px * 1.1), dim = 0.13 / lw;            // thin wires fade instead of thickening
        float ink = 0.45 + 0.55 * clamp(dim * 2.2, 0.0, 1.0);
        vec3 col = ${v3([2, 5, 7], 1)} + vec3(0.004, 0.003, 0.012);
        if (vTop > 0.5) {
          float e = min(min(vUv2.x, vLen - vUv2.x), min(vUv2.y, vFace - vUv2.y));
          col += ${v3(TEAL, 0.6)} * line(e, lw) * ink;
        } else {
          float u = vUv2.x, v = vUv2.y;
          if (v > vTier.y + lw) {                                    // open air under the roof rail
            if (v < vTier.y + 1.1 - lw * 1.4) discard;
            gl_FragColor = vec4(fogged(${v3(RAIL, 1.0)} * ink, vDepth), 1.0);
            #include <colorspace_fragment>
            return;
          }
          float e = min(min(u, vLen - u), min(vTier.y - v, v - vTier.x));
          col += ${v3(TEAL, 0.95)} * line(e, lw) * ink;
          // windows: 3.3 x 3.7 m grid, 24 % amber, 9 % cyan, 7 % that flicker with the treble
          float cols = floor((vLen - 1.2) / 3.3);
          float ys = vTier.x + (vTier.z < 0.5 ? 5.2 : 1.8);
          vec2 g = vec2((u - (vLen - (cols - 1.0) * 3.3) * 0.5) / 3.3, (v - ys) / 3.7), id = floor(g + 0.5);
          if (id.x >= 0.0 && id.x < cols && id.y >= 0.0 && ys + id.y * 3.7 < vTier.y - 1.0) {
            float hv = h3(vec3(id.x + face * 41.0, id.y + tier * 57.0, seed));
            vec2 q = abs((g - id) * vec2(3.3, 3.7));
            float aa = max(px, 0.02), in_ = (1.0 - smoothstep(0.45 - aa * 0.5, 0.45 + aa * 0.5, q.x)) * (1.0 - smoothstep(0.45 - aa * 0.5, 0.45 + aa * 0.5, q.y));
            in_ = mix(in_, 0.12, smoothstep(0.8, 2.6, px));          // far away: the average glow
            vec3 wc = hv < 0.24 ? ${v3(WY, 1.5)} : hv < 0.33 ? ${v3(WC, 1.4)} : vec3(0.0);
            if (hv >= 0.33 && hv < 0.40 && h3(vec3(id, seed + floor(uTime * 5.0))) < uTreble * 0.55) wc = ${v3([255, 244, 200], 2.2)};
            col += wc * in_;
          }
          // lit shopfronts along the street
          if (vTier.z < 0.5 && v > 0.3 && v < 3.8) {
            float m = floor(u / 2.2 + 0.5), hv = h3(vec3(m, face + 77.0, seed));
            float n = floor(vLen / 2.2);
            if (m >= 1.0 && m < n && hv > 0.15) {
              float sx = abs(u - m * 2.2), aa = max(px, 0.02);
              float on = mix(1.0 - smoothstep(0.5 - aa * 0.5, 0.5 + aa * 0.5, sx), 0.45, smoothstep(0.6, 1.8, px));
              bool amber = (hv < 0.62) == (vInfo.w < 0.5);
              col += (amber ? ${v3(WY, 1.2)} : ${v3(WC, 1.1)}) * on * (0.7 + uBass * 0.5);
            }
          }
        }
        gl_FragColor = vec4(fogged(col, vDepth), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  towers.frustumCulled = false;
  group.add(towers);

  // ---------------------------------------------------------------- roof wires and antenna lights
  const wireGeo = (T) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(T.p, 3));
    g.setAttribute('aRoof', new THREE.Float32BufferAttribute(T.roof, 1));
    g.setAttribute('aBand', new THREE.Float32BufferAttribute(T.band, 1));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(T.col, 3));
    return g;
  };
  const wires = new THREE.LineSegments(wireGeo(lines), new THREE.ShaderMaterial({
    uniforms: { uBass, ...fogU },
    vertexShader: `attribute float aRoof; attribute vec3 aCol; varying vec3 vCol; varying float vDepth; 
      void main(){ vCol = aCol; vec4 mv = viewMatrix * vec4(position.x, ${G.toFixed(2)} + aRoof + position.y, position.z, 1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uBass; varying vec3 vCol; varying float vDepth; ${FOG}
      void main(){ gl_FragColor = vec4(fogged(vCol * (0.75 + uBass * 0.4), vDepth), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  wires.frustumCulled = false;
  group.add(wires);
  const glowFrag = `varying vec3 vCol; varying float vA; void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float r = dot(c, c); if (r > 1.0) discard;
      float g = (1.0 - r); gl_FragColor = vec4(vCol * (g * g * 0.8 + smoothstep(0.08, 0.0, r) * 3.0) * vA, 1.0);
      #include <colorspace_fragment>
    }`;
  const uScale = { value: 700 };
  const lights = new THREE.Points(wireGeo(tips), new THREE.ShaderMaterial({
    uniforms: { uBeat, uScale }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aRoof; attribute vec3 aCol; uniform float uBeat, uScale; varying vec3 vCol; varying float vA; 
      void main(){ vCol = aCol; vA = 0.45 + uBeat * 0.8; vec4 mv = viewMatrix * vec4(position.x, ${G.toFixed(2)} + aRoof + position.y, position.z, 1.0);
        gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 5.5 / -mv.z, 3.0, 70.0); }`,
    fragmentShader: glowFrag,
  }));
  lights.frustumCulled = false;
  group.add(lights);

  // ---------------------------------------------------------------- orange streets + traffic
  const quads = [], runs = [];
  const strip = (x0, z0, x1, z1, w, y = G + 0.14, T = quads) => {
    const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * w / 2, nz = (x1 - x0) / l * w / 2;
    T.push(x0 + nx, y, z0 + nz, x1 + nx, y, z1 + nz, x0 - nx, y, z0 - nz, x0 - nx, y, z0 - nz, x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz);
  };
  const open = (x, z) => { if (cityMask(x, z) < 0.98) return false; const n = riverNearest(x, z); return n.d > riverHalfWidth(n.s) + 11 && Math.abs(x) < 800 && Math.abs(z) < 800 && !front.some((q) => Math.hypot(q.x - x, q.z - z) < Math.hypot(q.w, q.d) / 2 + 1); };
  const lay = (at) => {                                               // at(t) -> [x, z] along one street
    let run = null;
    for (let t = -800; t <= 800; t += 4) {
      const a = at(t, 0), b = at(t + 4, 0);
      if (open(...a) && open(...b)) {
        for (const o of [-HS + 0.5, HS - 0.5]) { const p = at(t, o), q = at(t + 4, o); strip(p[0], p[1], q[0], q[1], 0.32); }
        if (t % 8 === 0) strip(a[0], a[1], b[0], b[1], 0.22);
        if (!run) run = { a: t, b: t + 4, at }; else run.b = t + 4;
      } else if (run) { if (run.b - run.a > 24) runs.push(run); run = null; }
    }
    if (run && run.b - run.a > 24) runs.push(run);
  };
  for (let j = Math.floor(DISTRICT.z0 / BP); j <= DISTRICT.z1 / BP + 1; j++) lay((t, o) => [t, j * BP + o]);
  for (let i = Math.floor(DISTRICT.x0 / BP); i <= X1 / BP + 1; i++) lay((t, o) => [i * BP + o, t]);
  // the stretch you race down: the same orange street, following the course
  const quay = { wall: [], deck: [], rim: [] };
  const R = RIVER.pts, N = R.length;
  const nrm = (i) => { const a = R[(i - 1 + N) % N], b = R[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const at = (i, off) => { const n = nrm(i), p = R[i % N]; return [p[0] + n[0] * off, p[1] + n[1] * off]; };
  for (let i = 0; i < N; i++) {
    const s = RIVER.s[i], s2 = RIVER.s[i + 1];
    if (cityAt(s) < 0.6 || cityAt(s2) < 0.6) continue;
    const land = landAt(s), land2 = landAt(s2 % RIVER.length);
    if (land && land2 && land.k > 0.98 && land2.k > 0.98) {
      const y = Math.max(terrain.heightAt(...R[i]), terrain.heightAt(...R[(i + 1) % N])) + 0.3;
      for (const o of [-13, 13]) { const a = at(i, o), b = at(i + 1, o); strip(...a, ...b, 0.4, y); }
      if (i % 2) strip(...R[i], ...R[(i + 1) % N], 0.3, y);
    }
    for (const side of [-1, 1]) {
      const w = (riverHalfWidth(s) + 1.5) * side, w2 = (riverHalfWidth(s2) + 1.5) * side, q = 10 * side;
      const a = at(i, w), b = at(i + 1, w2), c = at(i, w + q), d = at(i + 1, w2 + q), Y = G + 0.3;
      quay.wall.push(a[0], -4, a[1], b[0], -4, b[1], a[0], Y, a[1], a[0], Y, a[1], b[0], -4, b[1], b[0], Y, b[1]);
      quay.deck.push(a[0], Y, a[1], b[0], Y, b[1], c[0], Y, c[1], c[0], Y, c[1], b[0], Y, b[1], d[0], Y, d[1]);
      strip(...a, ...b, 0.35, Y + 0.05, quay.rim);
      const m0 = at(i, w), m1 = at(i + 1, w2);
      quay.rim.push(m0[0], 1.0, m0[1], m1[0], 1.0, m1[1], m0[0], 1.18, m0[1], m0[0], 1.18, m0[1], m1[0], 1.0, m1[1], m1[0], 1.18, m1[1]);
    }
  }
  const flat = (arr, rgb, opts = {}) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...rgb), side: THREE.DoubleSide, ...opts }));
    group.add(m); return m;
  };
  const street = flat(quads, lin(STREET, 1.05), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  flat(quay.wall, [0.006, 0.008, 0.02]);
  flat(quay.deck, [0.008, 0.006, 0.02]);
  const rim = flat(quay.rim, lin(TEAL, 0.95), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  // cars: white headlights one way, red tail lights the other, keeping to their lane
  const cars = [];
  runs.forEach((r, k) => { const n = Math.min(4, Math.ceil((r.b - r.a) / 160)); for (let c = 0; c < n; c++) { const d = hash(k, c, 4) < 0.5 ? 1 : -1; cars.push({ r, d, t: hash(k, c, 5) * (r.b - r.a), sp: 12 + hash(k, c, 6) * 14 }); } });
  const cp = new Float32Array(cars.length * 6), cc = new Float32Array(cars.length * 6);
  cars.forEach((c, i) => { const col = lin(c.d > 0 ? [255, 245, 216] : [255, 48, 72], 1.5); cc.set([...col, ...col], i * 6); });
  const carGeo = new THREE.BufferGeometry();
  carGeo.setAttribute('position', new THREE.BufferAttribute(cp, 3).setUsage(THREE.DynamicDrawUsage));
  carGeo.setAttribute('aCol', new THREE.BufferAttribute(cc, 3));
  const carPts = new THREE.Points(carGeo, new THREE.ShaderMaterial({
    uniforms: { uScale }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aCol; uniform float uScale; varying vec3 vCol; varying float vA; void main(){ vCol = aCol; vA = 0.9; vec4 mv = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uScale * 2.4 / -mv.z, 2.0, 40.0); }',
    fragmentShader: glowFrag,
  }));
  carPts.frustumCulled = false;
  group.add(carPts);

  const streetCol = street.material.color.clone(), rimCol = rim.material.color.clone();
  return {
    group, buildings: blds.length,
    /** The buildings never move; only the lights breathe a little with the song. */
    update(dt, time, audio, pixelHeight) {
      uTime.value = time;
      uBeat.value = audio.beat * 0.5;
      uBass.value = 0.45;
      uTreble.value = 0.25;
      uScale.value = pixelHeight || 700;
      street.material.color.copy(streetCol).multiplyScalar(0.9 + audio.beat * 0.2);
      rim.material.color.copy(rimCol).multiplyScalar(0.9 + audio.beat * 0.25);
      cars.forEach((c, i) => {
        c.t = (c.t + c.sp * dt) % (c.r.b - c.r.a);
        const t = c.d > 0 ? c.r.a + c.t : c.r.b - c.t, o = c.d * 3;
        for (const k of [0, 1]) { const p = c.r.at(t, o + (k ? 0.7 : -0.7)); cp[i * 6 + k * 3] = p[0]; cp[i * 6 + k * 3 + 1] = G + 0.8; cp[i * 6 + k * 3 + 2] = p[1]; }
      });
      carGeo.attributes.position.needsUpdate = true;
    },
  };
}
