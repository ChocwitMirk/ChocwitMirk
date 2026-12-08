// Deterministic terrain noise, mirrored exactly in JS (collision) and GLSL (rendering).
(function () {
  const fr = (x) => x - Math.floor(x);
  function hash(px, py) { // Dave Hoskins hash12, sine-free so GPU and CPU agree
    let x = fr(px * 0.1031), y = fr(py * 0.1031), z = x;
    const d = x * (y + 33.33) + y * (z + 33.33) + z * (x + 33.33);
    x += d; y += d; z += d;
    return fr((x + y) * z);
  }
  function vnoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function fbm(x, y, oct) {
    let v = 0, a = 0.5;
    for (let i = 0; i < oct; i++) {
      v += a * (vnoise(x, y) * 2 - 1);
      const nx = 1.6 * x + 1.2 * y + 1.7, ny = -1.2 * x + 1.6 * y - 3.1;
      x = nx; y = ny; a *= 0.5;
    }
    return v;
  }
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const C0 = fbm(3.1, -1.7, 4); // continent value at the home city, subtracted so the city is always on land

  // North Pole: a broad snowfield around the start clearing, wind-drift dunes, rings of icy peaks, frozen sea beyond the coast
  function terrainH(x, z) {
    const d2 = x * x + z * z, d = Math.sqrt(d2);
    const c = fbm(x / 70000 + 3.1, z / 70000 - 1.7, 4) - C0 + 0.32 * Math.exp(-d2 / 9e8);
    const land = c - 0.06;
    let h = land * 260 + Math.min(land, 0) * 2200;
    let r = 1 - Math.abs(fbm(x / 7000 + 7.3, z / 7000 + 1.1, 4)); r = r * r * r;
    h += r * ss(0.02, 0.2, land) * ss(1800, 7000, d) * 2100;
    h += fbm(x / 1400, z / 1400, 3) * 45 * ss(0, 0.08, land);
    h += fbm(x / 160 + 5, z / 160 - 2, 2) * 2.2 * ss(0, 0.05, land);
    const bx = x - 2600, bz = z + 1800;
    h -= 120 * Math.exp(-(bx * bx + bz * bz) / 1.6e6); // frozen lake
    const k = 1 - ss(300, 1100, d);
    return h + (14 + fbm(x / 260, z / 260, 2) * 3 - h) * k;
  }
  const forestN = (x, z) => fbm(x / 2600 + 11, z / 2600 - 4, 3);

  G.noise = { hash, vnoise, fbm, terrainH, forestN, C0 };

  G.GLSL_NOISE = `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p); vec2 f = p - i; vec2 u = f*f*(3.0-2.0*f);
  float a = hash12(i), b = hash12(i+vec2(1.0,0.0)), c = hash12(i+vec2(0.0,1.0)), d = hash12(i+vec2(1.0,1.0));
  return a + (b-a)*u.x + (c-a)*u.y + (a-b-c+d)*u.x*u.y; }
float fbmN(vec2 p, int oct){ float v = 0.0; float a = 0.5;
  for (int i = 0; i < 6; i++){ if (i >= oct) break; v += a*(vnoise(p)*2.0-1.0);
    p = vec2(1.6*p.x + 1.2*p.y + 1.7, -1.2*p.x + 1.6*p.y - 3.1); a *= 0.5; }
  return v; }
float terrainH(vec2 p){
  float d2 = dot(p,p); float d = sqrt(d2);
  float c = fbmN(p/70000.0 + vec2(3.1,-1.7), 4) - (${C0.toFixed(7)}) + 0.32*exp(-d2/9.0e8);
  float land = c - 0.06;
  float h = land*260.0 + min(land,0.0)*2200.0;
  float r = 1.0 - abs(fbmN(p/7000.0 + vec2(7.3,1.1), 4)); r = r*r*r;
  h += r * smoothstep(0.02,0.2,land) * smoothstep(1800.0,7000.0,d) * 2100.0;
  h += fbmN(p/1400.0, 3) * 45.0 * smoothstep(0.0,0.08,land);
  h += fbmN(p/160.0 + vec2(5.0,-2.0), 2) * 2.2 * smoothstep(0.0,0.05,land);
  vec2 b = p - vec2(2600.0,-1800.0);
  h -= 120.0*exp(-dot(b,b)/1.6e6);
  float k = 1.0 - smoothstep(300.0,1100.0,d);
  return mix(h, 14.0 + fbmN(p/260.0, 2)*3.0, k);
}
float forestN(vec2 p){ return fbmN(p/2600.0 + vec2(11.0,-4.0), 3); }
`;
})();
