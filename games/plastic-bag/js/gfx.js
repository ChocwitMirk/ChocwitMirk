// Look and feel: procedural surface textures, materials, foliage, water, and post-processing.
// All scenery shares a few materials. Each vertex carries aT = (u, v, surface index, height above
// the floor); the surface index picks a texture layer, roughness, metalness and bump strength.

// ---------- tileable noise ----------
const GFX = { high: true };
const hash2 = (x, y, k) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function pnoise(x, y, px, py, k) { const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = (n, m) => ((n % m) + m) % m, x0 = w(xi, px), x1 = w(xi + 1, px), y0 = w(yi, py), y1 = w(yi + 1, py); return lerp(lerp(hash2(x0, y0, k), hash2(x1, y0, k), u), lerp(hash2(x0, y1, k), hash2(x1, y1, k), u), v); }
const fbm = (u, v, f, k, oct = 4, fy = f) => { let s = 0, a = .5, t = 0; for (let i = 0; i < oct; i++) { s += a * pnoise(u * f, v * fy, f, fy, k + i); t += a; a *= .5; f *= 2; fy *= 2; } return s / t; };
const bump = (d, w) => smooth(d / w);

// each returns [brightness (1 = unchanged), height, roughness factor]
const LAYERS = [
  ['paint', (u, v) => { const n = fbm(u, v, 6, 1), f = fbm(u, v, 40, 9, 2); return [.93 + n * .1 + f * .04, n * .25 + f * .1, .85 + n * .3]; }],
  ['brick', (u, v) => { const R = 10, C = 4, r = Math.floor(v * R), x = u * C + (r % 2) * .5, c = Math.floor(x) % C, fx = x - Math.floor(x), fy = v * R - r, e = Math.min(bump(Math.min(fx, 1 - fx), .055), bump(Math.min(fy, 1 - fy), .13)), t = hash2(c, r, 7), n = fbm(u, v, 24, 3, 3); return [lerp(1.28, .74 + t * .42 + (n - .5) * .35, e), e * .8 + n * .3, lerp(1.1, .9 + t * .15, e)]; }],
  ['asphalt', (u, v) => { const n = fbm(u, v, 5, 4), g = hash2(u * 256 | 0, v * 256 | 0, 2), m = fbm(u, v, 64, 5, 2), c = Math.abs(fbm(u, v, 4, 31, 4) - .5) < .006 ? .6 : 1; return [(.84 + n * .2 + (g - .5) * .05 + (m - .5) * .12) * c, m * .35, .55 + n * .85]; }],
  ['paving', (u, v) => { const N = 2, x = u * N, y = v * N, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, e = bump(Math.min(a, 1 - a, b, 1 - b), .018), n = fbm(u, v, 7, 6, 4), g = hash2(u * 256 | 0, v * 256 | 0, 5); return [lerp(.55, .82 + hash2(i, j, 3) * .16 + (n - .5) * .2, e), e + n * .15, .8 + n * .3]; }],
  ['wood', (u, v) => { const w = fbm(u, v, 3, 8, 3), g = fbm(u, v, 3, 12, 3, 44), k = Math.abs(Math.sin((v * 9 + w * 2.4) * Math.PI)); return [.72 + g * .42 + k * .1, g * .9 + k * .15, .85 + g * .25]; }],
  ['bark', (u, v) => { const n = fbm(u, v, 14, 14, 4, 4), r = Math.abs(n - .5) * 2, f = fbm(u, v, 30, 15, 2); return [.55 + Math.pow(r, .6) * .62 + f * .12, Math.pow(r, .55) * 2 + f * .3, 1.05]; }],
  ['litter', null], // painted leaves, below
  ['sand', (u, v) => { const n = fbm(u, v, 5, 20, 3), g = hash2(u * 256 | 0, v * 256 | 0, 8), r = Math.sin((v * 7 + n * 1.7 + Math.sin(u * TAU) * .22) * TAU) * .5 + .5; return [.9 + r * .06 + (g - .5) * .03 + n * .07, r * .5 + n * .4, 1]; }],
  ['tile', (u, v) => { const R = 8, C = 4, r = Math.floor(v * R), x = u * C + (r % 2) * .5, c = Math.floor(x) % C, a = x - Math.floor(x), b = v * R - r, e = Math.min(bump(Math.min(a, 1 - a), .035), bump(Math.min(b, 1 - b), .07)); return [lerp(.62, .93 + hash2(c, r, 9) * .11, e), e * .8 + hash2(c, r, 4) * .12 * a, lerp(4, .75 + hash2(c, r, 2) * .6, e)]; }],
  ['metal', (u, v) => { const n = fbm(u, v, 4, 22, 3), s = fbm(u, v, 2, 23, 2, 90); return [.88 + n * .16 + s * .08, s * .12 + n * .12, .7 + n * .6 + s * .2]; }],
  ['snow', (u, v) => { const n = fbm(u, v, 4, 24, 4), g = hash2(u * 256 | 0, v * 256 | 0, 11); return [.93 + n * .1 + (g > .985 ? .3 : 0), n * 2 + g * .05, 1 - (g > .97 ? .8 : 0)]; }],
  ['rock', (u, v) => { const n = fbm(u, v, 4, 26, 5), r = 1 - Math.abs(fbm(u, v, 6, 27, 4) - .5) * 2.4; return [.55 + n * .6 + r * .12, n * 2.4 + r * .8, 1]; }],
  ['cloth', (u, v) => { const w = Math.sin(u * 64 * TAU) * Math.sin(v * 64 * TAU), n = fbm(u, v, 4, 28, 3); return [.92 + n * .14 + w * .03, n * 1.6 + w * .05, 1]; }],
  ['plaster', (u, v) => { const n = fbm(u, v, 5, 29, 5), st = fbm(u, v, 12, 33, 3, 2), g = fbm(u, v, 50, 30, 2); return [.84 + n * .16 + st * .08, n * .35 + g * .08, 1]; }],
  ['wave', (u, v) => { const n = fbm(u, v, 5, 34, 4), r = 1 - Math.abs(fbm(u, v, 7, 35, 3) - .5) * 2; return [1, n * 2.4 + r * r * 1.2, 1]; }],
];
// name: [texture layer, metres per tile, roughness, metalness, bump]
const SURF = {
  paint: ['paint', 2, .62, 0, .5], brick: ['brick', 1.9, .9, 0, 1.5], asphalt: ['asphalt', 3.2, .8, 0, .9], paving: ['paving', 2.6, .82, 0, 1.2], wood: ['wood', 1.6, .72, 0, 1], bark: ['bark', 1.5, .95, 0, 1.5],
  litter: ['litter', 3.4, .95, 0, 1.4], sand: ['sand', 3, .95, 0, 1], tile: ['tile', 1.5, .2, 0, .8], metal: ['metal', 1.6, .38, .75, .5], snow: ['snow', 4, .75, 0, 1], rock: ['rock', 2.6, .92, 0, 1.6],
  cloth: ['cloth', 1.4, .9, 0, .9], plaster: ['plaster', 4, .92, 0, .8], gloss: ['paint', 3, .18, .12, .1], glass: ['paint', 3, .06, .55, .12], floor: ['paving', 2.2, .24, 0, .7], dirt: ['sand', 4, 1, 0, .8],
};
const SURF_ID = {}; Object.keys(SURF).forEach((k, i) => SURF_ID[k] = i);
// palette colours that always mean one material; anything else is painted
const COLOR_SURF = {}; for (const [k, list] of Object.entries({
  brick: '#b5523b #c9785a #8f4a3c #a8624a #a8523c #a4505a #7a4560 #5b4a78 #84505a #4f4f82 #6f4a70 #584580 #463c78 #3b3570 #8d5b48',
  plaster: '#d9b98c #cfc4b0 #6f7f8c #e0cfae #c99b7c #a99aa0 #d7b08c #9aa3b4 #b9bdb4 #aeb2a9 #c9c8bd #5d5a52 #6f6a5f #fffaf0',
  asphalt: '#6a6764 #4b4e55 #474a50 #4c4843 #45413d #3b3a38 #43413e #34322f #4a4b48', paving: '#b9b2a6 #b1aa9d #a49c8f #d8d2c4 #c2bdac #8d897c', floor: '#8f918a #999b93 #a9a597 #b4b0a2',
  wood: '#b5733c #8a5f3c #7d5536 #6b4830 #a5713f #c99a64 #bd8d58 #d3a670 #c49560 #7d5b3e #8a5a48 #b0834c #d8b27c #6b4a34 #5b4a3a', bark: '#5a4030 #6b5140 #7a5a42 #77543b #5a3d2a #a57a4e #96704a',
  litter: '#b8823a #b5863b #b3863a #a08f42 #8d8a45', dirt: '#c49a63 #c19760', sand: '#d8c08a #e8cf97 #f3dca6 #f0d79e #efd59b #dcb774 #cda45f #e3c07e #a9b76a', tile: '#e9e4d2 #f1ecdc #1f6b58 #2b5a8f #8f3a32 #6a4a86',
  metal: '#c8d0d4 #c8d0d2 #aab1c9 #d6dcdd #9aa5a8 #8a9496 #2c3a3c #8b9097 #aab3b4 #7b7f86 #2b2d31 #23292b #33383c #4f6f73 #c2cacd #39423f #8a9094 #c9cfe8 #c9cdd0', snow: '#dfe5fb',
  rock: '#8f8b84 #a39e94 #7d7a76 #9d978c #827d78 #96918a #8a857d #b9b3a6', glass: '#3d5a70 #4b6d86 #2f475a #2a4250 #23303c #1f2b36 #23264f #1a2327' })) for (const c of list.split(' ')) COLOR_SURF[c] = k;

function litterLayer(N) { // overlapping fallen leaves, wrapped at the edges
  const A = new Float32Array(N * N).fill(.75), H = new Float32Array(N * N), R = rng(77);
  for (let i = 0; i < N * N; i++) A[i] = .68 + fbm((i % N) / N, (i / N | 0) / N, 16, 41, 3) * .25;
  for (let k = 0; k < 620; k++) { const cx = R() * N, cy = R() * N, a = R() * TAU, L = 7 + R() * 8, W = L * (.4 + R() * .25), t = .82 + R() * .42, ca = Math.cos(a), sa = Math.sin(a), h = .4 + k / 620; for (let y = -L; y <= L; y++) for (let x = -L; x <= L; x++) { const p = (x * ca + y * sa) / L, q = (-x * sa + y * ca) / W, d = Math.abs(q) - (1 - p * p) * (.85 + .15 * Math.cos(p * 14)); if (d > 0 || Math.abs(p) > 1) continue; const i = (((cy + y | 0) + N) % N) * N + (((cx + x | 0) + N) % N); A[i] = t * (Math.abs(q) < .1 ? .78 : 1 - Math.abs(q) * .12); H[i] = h * .5 + (1 - Math.abs(q)) * .3; } }
  return (x, y) => [A[y * N + x], H[y * N + x] * 1.1, 1];
}
function surfaceArray(N = 256) { // r brightness / 1.6, gb normal, a roughness / 2
  const D = new Uint8Array(N * N * 4 * LAYERS.length), h = new Float32Array(N * N), b = v => clamp(Math.round(v * 255), 0, 255);
  LAYERS.forEach(([, fn], l) => {
    const o = l * N * N * 4, lit = fn ? null : litterLayer(N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, [a, z, r] = lit ? lit(x, y) : fn(x / N, y / N); h[i] = z; D[o + i * 4] = b(a / 1.6); D[o + i * 4 + 3] = b(r / 2); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], k = 1 / Math.hypot(dx * 2.2, dy * 2.2, 1); D[o + i * 4 + 1] = b(-dx * 2.2 * k * .5 + .5); D[o + i * 4 + 2] = b(-dy * 2.2 * k * .5 + .5); }
  });
  const t = new THREE.DataArrayTexture(D, N, N, LAYERS.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// ---------- painted atlases ----------
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const LEAF = { broad: [0, .5], pine: [.5, .5], grass: [0, 0], palm: [.5, 0] }; // lower-left corners, half the sheet each
const leafTex = () => canvasTex(1024, 1024, c => {
  const R = rng(3), leaf = (x, y, L, W, a, l) => { c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, 0, 0, -L); g.addColorStop(0, `hsl(0 0% ${l * .72}%)`); g.addColorStop(1, `hsl(0 0% ${l}%)`); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(W, -L * .3, W * .8, -L * .75, 0, -L); c.bezierCurveTo(-W * .8, -L * .75, -W, -L * .3, 0, 0); c.fill(); c.strokeStyle = `hsl(0 0% ${l * .62}%)`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L * .9); c.stroke(); c.restore(); };
  for (let i = 0; i < 74; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 178; leaf(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 62 + R() * 30, 19 + R() * 9, a + Math.PI / 2 + (R() - .5) * 1.7, 58 + R() * 40); }
  c.save(); c.translate(768, 500); c.lineCap = 'round'; c.strokeStyle = '#6b6258'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -470); c.stroke(); for (let k = 0; k < 13; k++) { const y = -20 - k * 34, L = 226 * (1 - k / 15); for (const s of [-1, 1]) { const ex = s * L, ey = y - L * .42; for (let j = 0; j < 26; j++) { const t = j / 26, x = ex * t, z = y + (ey - y) * t + Math.sin(t * 3) * 7; for (const q of [-1, 1]) { c.strokeStyle = `hsl(0 0% ${46 + R() * 48}%)`; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x, z); c.lineTo(x + s * 13 + q * 7, z + (q > 0 ? 17 : -21)); c.stroke(); } } } } c.restore();
  for (let i = 0; i < 46; i++) { const x = 256 + (R() - .5) * 220, L = 230 + R() * 250, b = (x - 256) * 1.0 + (R() - .5) * 170, l = 48 + R() * 48; const g = c.createLinearGradient(0, 1020, 0, 1020 - L); g.addColorStop(0, `hsl(0 0% ${l * .45}%)`); g.addColorStop(1, `hsl(0 0% ${l}%)`); c.fillStyle = g; const ex = clamp(x + b, 8, 504); c.beginPath(); c.moveTo(x - 8, 1024); c.quadraticCurveTo(x - 4, 1024 - L * .6, ex, 1024 - L); c.quadraticCurveTo(x + 9, 1024 - L * .55, x + 8, 1024); c.fill(); }
  c.save(); c.translate(768, 1016); for (let k = 0; k < 46; k++) { const y = -24 - k * 10, L = 214 * Math.sin((k + 7) / 56 * Math.PI) + 24; for (const s of [-1, 1]) { c.fillStyle = `hsl(0 0% ${55 + R() * 40}%)`; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(s * L * .55, y - 34, s * L, y + 22); c.quadraticCurveTo(s * L * .5, y - 12, 0, y + 12); c.fill(); } } c.strokeStyle = '#d8cfae'; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -486); c.stroke(); c.restore();
});
const PIC = {}; // name: [u0, v0, u1, v1] on the sign sheet
const signTex = () => canvasTex(1024, 1024, c => {
  const put = (n, x, y, w, h) => { PIC[n] = [(x + 1) / 1024, 1 - (y + h - 1) / 1024, (x + w - 1) / 1024, 1 - (y + 1) / 1024]; }, F = 'Caprasimo,"Cooper Black",Georgia,serif', S = 'Karla,"Trebuchet MS",sans-serif';
  [['bakery', 'Bakery', '#7b3329', '#ffe9c4'], ['laundry', 'Laundry', '#1f7a6d', '#fff'], ['pizza', 'Slice Ride Pizza', '#b7202a', '#fff3d6'], ['books', 'Books', '#23466e', '#f6e7bd'], ['flowers', 'Flowers', '#f1e3c8', '#2e6b46'], ['barber', 'Barber', '#20262b', '#f4f1e8'], ['cafe', 'Café', '#e2a429', '#3a2316'], ['records', 'Records', '#5a2f7a', '#ffd9f0'], ['uptown', 'Uptown trains', '#16191b', '#fff', S], ['exit', 'Exit  ↑', '#16191b', '#fff', S], ['icecream', 'Ice cream', '#f6a6c1', '#7b2443'], ['donuts', 'Donuts', '#fff1d8', '#c2416b'], ['hotel', 'HOTEL', '#14122e', '#ff6bb5', S, 1], ['noodles', 'NOODLES', '#14122e', '#7df3ff', S, 1], ['diner', 'DINER', '#14122e', '#ffd15a', S, 1], ['pier', 'The Pier', '#ef5b5b', '#fffaf0']].forEach(([n, s, bg, fg, f, neon], i) => {
    const x = (i % 2) * 512, y = (i >> 1) * 72; c.fillStyle = bg; c.fillRect(x, y, 512, 72); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${f ? 800 : 400} ${neon ? 56 : 48}px ${f || F}`; if (neon) { c.strokeStyle = fg; c.lineWidth = 3; c.strokeRect(x + 12, y + 7, 488, 58); c.shadowColor = fg; c.shadowBlur = 14; c.lineWidth = 3.5; c.strokeText(s, x + 256, y + 39); c.shadowBlur = 0; } else { c.fillStyle = fg; c.fillText(s, x + 256, y + 39); if (!f) { c.globalAlpha = .5; c.fillRect(x + 10, y + 6, 492, 2); c.fillRect(x + 10, y + 64, 492, 2); c.globalAlpha = 1; } } put(n, x, y, 512, 72);
  });
  const R = rng(12); for (let k = 0; k < 4; k++) { // lit shop interiors
    const x = k * 256, y = 578, w = 254, h = 220, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#ffe7ad'); g.addColorStop(.6, '#e6a95a'); g.addColorStop(1, '#7d4a2a'); c.fillStyle = g; c.fillRect(x, y, w, h);
    for (let l = 0; l < 3; l++) { c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(x + 50 + l * 78, y + 30, 11, 0, TAU); c.fill(); c.fillStyle = '#5a3a22'; c.fillRect(x + 49 + l * 78, y, 2, 20); }
    for (let r = 0; r < 3; r++) { c.fillStyle = '#6b4226'; c.fillRect(x + 8, y + 88 + r * 38, w - 16, 5); for (let q = 0; q < 17; q++) { const bw = 7 + R() * 7, bh = 12 + R() * 19; c.fillStyle = `hsl(${[[20, 45], [180, 340], [80, 150], [0, 360]][k][0] + R() * ([[20, 45], [180, 340], [80, 150], [0, 360]][k][1] - [[20, 45], [180, 340], [80, 150], [0, 360]][k][0])} 62% ${38 + R() * 34}%)`; if (k === 0 || k === 2) { c.beginPath(); c.ellipse(x + 18 + q * 13.6, y + 88 + r * 38 - bh / 2, bw / 1.5, bh / 2, 0, 0, TAU); c.fill(); } else c.fillRect(x + 12 + q * 13.6, y + 88 + r * 38 - bh, bw, bh); } }
    c.fillStyle = '#4a2c1a'; c.fillRect(x, y + 192, w, 28); c.fillStyle = 'rgba(60,34,20,.85)'; const px = x + 60 + R() * 130; c.beginPath(); c.arc(px, y + 112, 13, 0, TAU); c.fill(); c.fillRect(px - 17, y + 126, 34, 68); c.strokeStyle = '#2b1c14'; c.lineWidth = 7; c.strokeRect(x + 3, y + 3, w - 6, h - 6); c.lineWidth = 4; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke(); put('shop' + k, x, y, w, h);
  }
  const PO = [['#f0b13a', '#c4372e', 'Circus', a => { c.beginPath(); c.moveTo(-60, 40); c.lineTo(0, -60); c.lineTo(60, 40); c.fill(); }], ['#1f5fa0', '#ffe9b0', 'Harbor', a => { c.beginPath(); c.arc(0, -8, 44, 0, TAU); c.fill(); c.fillStyle = '#123a66'; c.fillRect(-90, 12, 180, 60); }], ['#e8e0cc', '#2f6b4a', 'Botanic', a => { for (let i = 0; i < 7; i++) { c.save(); c.rotate(i / 7 * TAU); c.beginPath(); c.ellipse(0, -36, 13, 32, 0, 0, TAU); c.fill(); c.restore(); } }], ['#d9472b', '#fff3d6', 'Jazz', a => { c.beginPath(); c.arc(0, -4, 50, 0, TAU); c.fill(); c.fillStyle = '#d9472b'; c.beginPath(); c.arc(0, -4, 17, 0, TAU); c.fill(); }], ['#20303a', '#7fd0cf', 'Night bus', a => { c.fillRect(-58, -40, 116, 68); c.fillStyle = '#ffd98a'; for (let i = 0; i < 4; i++) c.fillRect(-50 + i * 26, -30, 20, 22); }]];
  PO.forEach(([bg, fg, t, f], k) => { const x = k * 204, y = 804, w = 200, h = 218; c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = fg; c.save(); c.translate(x + 100, y + 92); f(); c.restore(); c.fillStyle = fg; c.font = `400 34px ${F}`; c.textAlign = 'center'; c.fillText(t, x + 100, y + 188); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 6; c.strokeRect(x + 3, y + 3, w - 6, h - 6); put('poster' + k, x, y, w, h); });
});

// ---------- materials ----------
const SHARE = { uArr: { value: null }, uP: { value: Object.values(SURF).map(s => new THREE.Vector4(LAYERS.findIndex(l => l[0] === s[0]), s[2], s[3], s[4])) }, uTime: { value: 0 }, uSunV: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uGlow: { value: 1 }, uSnow: { value: 0 } };
const FOG = `#ifdef USE_FOG
  float fogF=smoothstep(fogNear,fogFar,vFogDepth);vec3 fogV=normalize(vW-cameraPosition);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uSunC*pow(max(dot(fogV,uSunV),0.),8.)*.35*uGlow,fogF);
  #endif`;
const FRAG = 'varying vec3 vW;uniform vec3 uSunV,uSunC;uniform float uGlow,uTime,uSnow;';
function patch(m, key, v, f) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, SHARE); v && (sh.vertexShader = v(sh.vertexShader)); sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;'); sh.fragmentShader = FRAG + '\n' + (f ? f(sh.fragmentShader) : sh.fragmentShader).replace('#include <fog_fragment>', FOG); };
  m.customProgramCacheKey = () => key; return m;
}
const rep = (s, ...r) => { for (const [a, b] of r) s = s.replace(a, b); return s; };
const SWAY = 'attribute vec2 aS;uniform float uTime;\n', sway = ['#include <begin_vertex>', '#include <begin_vertex>\nfloat sw=uTime*1.7+aS.y;transformed+=vec3(sin(sw)+sin(sw*2.3)*.4,sin(sw*1.4)*.35,cos(sw*.9))*aS.x;'];
const surfMat = () => patch(new THREE.MeshStandardMaterial({ vertexColors: true }), 'surf', v => 'attribute vec4 aT;varying vec4 vT;\n' + v.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;'), f => 'varying vec4 vT;precision highp sampler2DArray;uniform sampler2DArray uArr;uniform vec4 uP[' + Object.keys(SURF).length + '];\n' + rep(f,
  ['#include <color_fragment>', `#include <color_fragment>
    vec4 sP=uP[int(vT.z+.5)];vec4 sT=texture(uArr,vec3(vT.xy,sP.x));diffuseColor.rgb*=sT.r*1.6;float sH=smoothstep(-.1,1.3,vT.w);
    vec3 wN=inverseTransformDirection(normalize(vNormal),viewMatrix);float snowy=uSnow*smoothstep(.45,.8,wN.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.96),snowy);`],
  ['#include <roughnessmap_fragment>', 'float roughnessFactor=mix(clamp(sP.y*sT.a*2.,.04,1.),.8,snowy);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=sP.z*(1.-snowy);'],
  ['#include <normal_fragment_maps>', `{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vT.xy),s1=dFdy(vT.xy);vec3 a=cross(q1,normal),b=cross(normal,q0);vec3 T=a*s0.x+b*s1.x,Bt=a*s0.y+b*s1.y;float dt=max(dot(T,T),dot(Bt,Bt));float sc=dt==0.?0.:inversesqrt(dt);vec2 n2=(sT.gb*2.-1.)*sP.w*(1.-snowy*.8);normal=normalize(T*(n2.x*sc)+Bt*(n2.y*sc)+normal);}`],
  ['#include <aomap_fragment>', 'float occ=mix(.45+.55*sH,1.,smoothstep(.5,.9,abs(wN.y)));reflectedLight.indirectDiffuse*=occ;reflectedLight.indirectSpecular*=occ;reflectedLight.directDiffuse*=mix(1.,occ,.35);']));
const leafMat = map => patch(new THREE.MeshStandardMaterial({ vertexColors: true, map, alphaTest: .35, side: THREE.DoubleSide, roughness: .75, envMapIntensity: .7 }), 'leaf', v => SWAY + v.replace(...sway), f => rep(f,
  ['#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'],
  ['#include <emissivemap_fragment>', '{vec3 vd=normalize(vW-cameraPosition);totalEmissiveRadiance+=diffuseColor.rgb*uSunC*(.05+.4*pow(max(dot(vd,uSunV),0.),3.));}']));
const waterMat = () => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .07, metalness: .1, envMapIntensity: 1.15 }), 'water', null, f => 'precision highp sampler2DArray;uniform sampler2DArray uArr;\n' + rep(f,
  ['#include <normal_fragment_maps>', `vec2 wp=vW.xz;vec2 w1=texture(uArr,vec3(wp*.085+uTime*vec2(.022,.013),14.)).gb,w2=texture(uArr,vec3(wp.yx*.21+uTime*vec2(-.031,.024),14.)).gb,w3=texture(uArr,vec3(wp*.021-uTime*.006,14.)).gb;vec2 wn=(w1+w2+w3*1.4-1.7)*mix(1.1,.25,smoothstep(20.,170.,vFogDepth));normal=normalize((viewMatrix*vec4(normalize(vec3(wn.x*.8,1.,wn.y*.8)),0.)).xyz);`],
  ['#include <opaque_fragment>', `{vec3 vd=normalize(vW-cameraPosition);float fr=1.-max(-vd.y,0.);vec3 hv=normalize(uSunV-vd);vec3 nw=inverseTransformDirection(normal,viewMatrix);outgoingLight+=uSunC*pow(max(dot(nw,hv),0.),420.)*6.;outgoingLight+=diffuseColor.rgb*.35*(1.-fr)*vec3(.6,1.2,1.1);}
  #include <opaque_fragment>`]));

const MATS = {};
function makeMaterials() {
  SHARE.uArr.value = surfaceArray(); const signs = signTex(), leaves = leafTex();
  MATS.main = surfMat(); MATS.scn = surfMat(); MATS.fine = MATS.scn; MATS.leaf = leafMat(leaves); MATS.farleaf = MATS.leaf; MATS.water = waterMat();
  MATS.glow = patch(new THREE.MeshBasicMaterial({ vertexColors: true }), 'glow');
  MATS.sign = patch(new THREE.MeshStandardMaterial({ map: signs, roughness: .5 }), 'sign'); MATS.signglow = patch(new THREE.MeshBasicMaterial({ map: signs, color: new THREE.Color(1.5, 1.5, 1.5) }), 'signglow');
  const halo = canvasTex(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#777'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  MATS.halo = new THREE.MeshBasicMaterial({ map: halo, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
}

// ---------- fireworks ----------
class Fireworks { // each shell climbs with a spark trail, then bursts for about a second
  constructor() {
    this.rise = .45; this.start = -1; this.trail = 16; this.sparks = 90; this.max = 100; this.show = 4; const n = this.max * (this.trail + this.sparks), g = new THREE.BufferGeometry();
    for (const [k, s] of [['position', 3], ['to', 3], ['dir', 3], ['drift', 3], ['color', 3], ['k', 3], ['loop', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 1 }, rise: { value: this.rise }, stop: { value: 1e9 } },
      // loop: seconds between repeats (0 fires once) and burst size; no shell leaves the ground after stop
      vertexShader: `attribute vec3 to,dir,drift,color,k;attribute vec2 loop;uniform float t,px,rise,stop;varying vec3 c;varying float o;void main(){float a=t-k.x,n=0.;vec3 p,to2=to,col=color;float s;
        if(loop.x>0.&&a>0.){n=floor(a/loop.x);a-=n*loop.x;to2+=vec3(sin(n*2.4+k.x*9.),sin(n*1.7+k.x*5.)*1.3,cos(n*3.1+k.x*7.))*.8*step(.5,n);float q=mod(n,3.);col=q<.5?color:q<1.5?color.gbr:color.brg;}bool idle=a<0.||t-a>stop;
        if(k.y<.5){float f=(a-k.z*.16)/rise;p=mix(position,to2,1.-pow(1.-clamp(f,0.,1.),2.));p+=dir*.08*k.z;o=step(0.,f)*step(a,rise+.12)*(1.-k.z*.8);s=.2;c=vec3(1.,.8,.45)*2.;}
        else{float b=a-rise,f=clamp(b/(.8+k.z*.3),0.,1.);p=to2+dir*loop.y*(1.-pow(1.-f,3.))+drift*b;p.y-=1.3*b*b;o=step(0.,b)*(1.-smoothstep(.55,1.,f));s=.24*(.5+loop.y*.5)*(1.-f*.5)*(1.+step(.7,k.z)*sin(t*45.+k.z*90.)*.5);c=mix(vec3(2.6),col*2.1,smoothstep(0.,.18,f));}
        if(idle)o=0.;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=o<=0.?0.:clamp(px*s/-m.z,2.,80.);}`,
      fragmentShader: `varying vec3 c;varying float o;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.25,1.,r))*o;if(a<.02)discard;gl_FragColor=vec4(mix(c,vec3(2.2),1.-smoothstep(0.,.35,r)),a);
        #include <colorspace_fragment>
        }` });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.visible = false; this.points.renderOrder = 5;
  }
  launch(shells, now, show = 4) {
    this.show = show; this.points.material.uniforms.stop.value = 1e9; this.points.geometry.setDrawRange(0, shells.length * (this.trail + this.sparks));
    const A = this.points.geometry.attributes, R = Math.random; let i = 0;
    for (const h of shells) for (let j = 0; j < this.trail + this.sparks; j++, i++) {
      const burst = j >= this.trail, v = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - v * v), r = burst ? 1.25 + R() * .55 : R(), c = lin(h.color);
      A.position.setXYZ(i, h.from.x, h.from.y, h.from.z); A.to.setXYZ(i, h.to.x, h.to.y, h.to.z); A.drift.setXYZ(i, h.drift.x, h.drift.y, h.drift.z); A.dir.setXYZ(i, Math.cos(a) * q * r, v * r, Math.sin(a) * q * r); A.color.setXYZ(i, c.r, c.g, c.b); A.loop.setXY(i, h.every || 0, h.size || 1); A.k.setXYZ(i, h.wait, burst ? 1 : 0, burst ? R() : j / this.trail);
    }
    for (const n in A) A[n].needsUpdate = true; this.start = now;
  }
  end(now) { const t = now - this.start, u = this.points.material.uniforms.stop; if (t < u.value) { u.value = t; this.show = Math.min(this.show, t + 2.2); } }
  update(now, px) { const t = now - this.start, u = this.points.material.uniforms; this.points.visible = this.start >= 0 && t >= 0 && t < this.show; u.t.value = t; u.px.value = px; }
}

// ---------- post-processing: bloom, sun rays, tone mapping, grading ----------
class Post {
  constructor(r) {
    this.r = r; this.ok = r.capabilities.isWebGL2 && (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q);
    const V = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', mk = (f, un, add) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f, uniforms: un, depthTest: false, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NoBlending, transparent: !!add });
    this.down = mk('uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,u).rgb*.5;c+=(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb)*.125;if(th>0.){c=min(c,vec3(9.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.7,l);}gl_FragColor=vec4(c,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.up = mk('uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb)*2.;c+=texture2D(t,u+vec2(px.x*2.,0.)).rgb+texture2D(t,u-vec2(px.x*2.,0.)).rgb+texture2D(t,u+vec2(0.,px.y*2.)).rgb+texture2D(t,u-vec2(0.,px.y*2.)).rgb;gl_FragColor=vec4(c/12.*k,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: .8 } }, true);
    this.ray = mk('uniform sampler2D t;uniform vec2 sun;uniform float k;void main(){vec2 d=(sun-u)/40.;vec2 p=u;vec3 c=vec3(0.);float w=1.;for(int i=0;i<40;i++){c+=min(texture2D(t,p).rgb,vec3(4.))*w;w*=.965;p+=d;}gl_FragColor=vec4(c*k/40.,1.);}', { t: { value: null }, sun: { value: new THREE.Vector2() }, k: { value: 0 } });
    this.fin = mk(`uniform sampler2D t,b,r;uniform vec3 tint;uniform float expo,sat,bl;uniform vec2 px;
      vec3 neutral(vec3 c){float s=.76,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float D=1.-s,n=1.-D*D/(p+D-s);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
      void main(){vec3 c=min(texture2D(t,u).rgb,vec3(4.)),n=min(texture2D(t,u+vec2(px.x,0.)).rgb,vec3(4.))+min(texture2D(t,u-vec2(px.x,0.)).rgb,vec3(4.))+min(texture2D(t,u+vec2(0.,px.y)).rgb,vec3(4.))+min(texture2D(t,u-vec2(0.,px.y)).rgb,vec3(4.));vec3 d=c-n*.25;c=max(c+clamp(d*.35,-.06,.06),0.);c+=texture2D(b,u).rgb*bl+texture2D(r,u).rgb;vec2 q=u-.5;c*=expo*tint*(1.-dot(q,q)*.3);c=neutral(c);c=pow(max(c,0.),vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.16);gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, r: { value: null }, tint: { value: new THREE.Vector3(1, 1, 1) }, expo: { value: 1 }, sat: { value: 1.12 }, bl: { value: .5 }, px: { value: new THREE.Vector2() } });
    this.p = new THREE.Vector3();
  }
  size(w, h) {
    this.free(); if (!this.ok) return; const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); this.lv = [];
    for (let i = 0, a = w, b = h; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.lv.push(new THREE.WebGLRenderTarget(a, b, o)); } this.rays = new THREE.WebGLRenderTarget(this.lv[1].width, this.lv[1].height, o);
  }
  free() { if (this.main) { this.main.dispose(); this.rays.dispose(); this.lv.forEach(t => t.dispose()); this.main = null; } }
  pass(m, target) { this.q.material = m; this.r.setRenderTarget(target); this.r.render(this.sc, this.cam); }
  render(scene, cam, sunDir, look) {
    const r = this.r, sm = r.shadowMap.autoUpdate; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); r.shadowMap.autoUpdate = false; r.autoClear = false;
    let src = this.main; this.lv.forEach((t, i) => { this.down.uniforms.t.value = src.texture; this.down.uniforms.px.value.set(1 / src.width, 1 / src.height); this.down.uniforms.th.value = i ? 0 : 1.15; this.pass(this.down, t); src = t; });
    const p = this.p.copy(sunDir).transformDirection(cam.matrixWorldInverse), front = -p.z; let k = 0; if (front > .05 && look.rays) { p.copy(sunDir).multiplyScalar(100).add(cam.position).project(cam); k = look.rays * .4 * smooth(front * 1.6) * smooth(2.2 - Math.max(Math.abs(p.x), Math.abs(p.y))); this.ray.uniforms.sun.value.set(p.x * .5 + .5, p.y * .5 + .5); }
    this.ray.uniforms.k.value = k; this.ray.uniforms.t.value = this.lv[1].texture; this.pass(this.ray, this.rays);
    for (let i = 4; i > 0; i--) { this.up.uniforms.t.value = this.lv[i].texture; this.up.uniforms.px.value.set(.5 / this.lv[i].width, .5 / this.lv[i].height); this.pass(this.up, this.lv[i - 1]); }
    const u = this.fin.uniforms; u.t.value = this.main.texture; u.b.value = this.lv[0].texture; u.r.value = this.rays.texture; u.tint.value.set(...(look.tint || [1, 1, 1])); u.expo.value = look.expo || 1; u.sat.value = look.sat || 1.12; u.bl.value = (look.bloom === undefined ? .4 : look.bloom) * .42; u.px.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.fin, null);
    r.shadowMap.autoUpdate = sm; r.autoClear = true;
  }
}
