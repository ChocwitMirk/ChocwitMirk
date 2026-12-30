// Every surface is painted here, in code. `decay` 0..1 rots it.
import { THREE } from './world.js';
let seed = 7; export const srand = s => { seed = s; };
export const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// tileable fractal noise
const N = 512; const fields = {};
export function fbm(id, base = 4, oct = 6) {
  if (fields[id]) return fields[id]; const f = new Float32Array(N * N); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const n = base << o; if (n > N) break; const g = new Float32Array(n * n).map(rnd);
    for (let y = 0; y < N; y++) { const v = y / N * n, y0 = v | 0; let ty = v - y0; ty = ty * ty * (3 - 2 * ty); const r0 = y0 * n, r1 = (y0 + 1) % n * n;
      for (let x = 0; x < N; x++) { const u = x / N * n, x0 = u | 0; let tx = u - x0; tx = tx * tx * (3 - 2 * tx); const x1 = (x0 + 1) % n;
        f[y * N + x] += amp * ((g[r0 + x0] * (1 - tx) + g[r0 + x1] * tx) * (1 - ty) + (g[r1 + x0] * (1 - tx) + g[r1 + x1] * tx) * ty); } }
    tot += amp; amp *= .55;
  }
  for (let i = 0; i < f.length; i++) f[i] /= tot; return fields[id] = f;
}
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function tex(c, srgb = true, wrap = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// run fn(r,g,b,x,y,i)->[r,g,b,height] over a square canvas; returns colour + bump textures
function weather(c, fn) {
  const S = c.width, x = c.getContext('2d'), im = x.getImageData(0, 0, S, S), d = im.data, b = canvas(S), bx = b.getContext('2d'), bi = bx.createImageData(S, S), k = N / S;
  for (let y = 0; y < S; y++) for (let u = 0; u < S; u++) {
    const p = (y * S + u) * 4, r = fn(d[p], d[p + 1], d[p + 2], u / S, y / S, (y * k | 0) * N + (u * k | 0));
    d[p] = r[0]; d[p + 1] = r[1]; d[p + 2] = r[2]; bi.data[p] = bi.data[p + 1] = bi.data[p + 2] = r[3]; bi.data[p + 3] = 255;
  }
  x.putImageData(im, 0, 0); bx.putImageData(bi, 0, 0); return { map: tex(c), bump: tex(b, false) };
}
const mix = (a, b, t) => a + (b - a) * t;
function rot(decay, paper) {
  const A = fbm('a', 3), B = fbm('b', 8), F = fbm('f', 32, 4), D = fbm('d', 4);
  return (r, g, b, u, v, i) => {
    const vi = ((i / N | 0) >> 3) * N + i % N; // vertically smeared noise = drips
    let h = 150 + (F[i] - .5) * 60;
    const age = .93 + .14 * (A[i] - .5) + (F[i] - .5) * .1; r *= age; g *= age * .995; b *= age * .98;
    const grime = decay * ss(.42, .75, A[i] * .6 + B[i] * .35 + v * .16), drip = decay * ss(.5, .78, D[vi] * .75 + (1 - v) * .22);
    r = mix(r, 58, grime * .75); g = mix(g, 46, grime * .82); b = mix(b, 32, grime * .85);
    r = mix(r, 70, drip * .7); g = mix(g, 38, drip * .75); b = mix(b, 22, drip * .8);
    if (paper) {
      const e = B[i] * .5 + A[(i + 9000) % A.length] * .5, th = 1 - decay * .47, peel = ss(th, th + .012, e), rim = ss(th - .02, th, e) * (1 - peel);
      r = mix(mix(r, 225, rim * .35), 74 + F[i] * 40, peel); g = mix(mix(g, 210, rim * .35), 62 + F[i] * 34, peel); b = mix(mix(b, 180, rim * .35), 52 + F[i] * 28, peel);
      h = mix(h + rim * 90, 40 + F[i] * 60, peel);
    }
    return [r, g, b, h - grime * 30];
  };
}
export function marigold(x, px, py, s, col = ['#d98a3d', '#c5702c', '#7f9468']) {
  x.save(); x.translate(px, py); x.rotate((rnd() - .5) * .5); x.scale(s, s); x.lineCap = 'round';
  x.strokeStyle = col[2]; x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(5, 24, -3, 46); x.stroke();
  x.fillStyle = col[2]; for (const [a, b, r] of [[8, 24, .8], [-9, 32, -.9]]) { x.save(); x.translate(a, b); x.rotate(r); x.beginPath(); x.ellipse(0, 0, 4, 10, 0, 0, 7); x.fill(); x.restore(); }
  for (let ring = 2; ring >= 0; ring--) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + ring * .35, R = 4 + ring * 4.4; x.fillStyle = ring % 2 ? col[1] : col[0]; x.beginPath(); x.ellipse(Math.cos(a) * R, Math.sin(a) * R, 5.4, 4, a, 0, 7); x.fill(); }
  x.restore();
}
// wing by wing: the same house, papered by someone who had never seen it
const PAPER = {
  care: { g: '#ece6d6', vine: 1 },
  club: { g: '#d3c08c', s: '#c4ad76', f: ['#a8552d', '#8a3f22', '#6f7a4c'] } };
function tiles(S, col, line, n, decay) { const c = canvas(S), x = c.getContext('2d'); x.fillStyle = line; x.fillRect(0, 0, S, S); const q = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = .93 + rnd() * .09; x.fillStyle = `rgb(${col.map(v => v * k | 0)})`; x.fillRect(i * q + 2, j * q + 2, q - 4, q - 4); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(i * q + 3, j * q + 3, q - 6, 3); if (rnd() < decay * .10) { x.strokeStyle = 'rgba(30,20,15,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(i * q + rnd() * q, j * q); x.lineTo(i * q + rnd() * q, j * q + q * .5); x.lineTo(i * q + rnd() * q, j * q + q); x.stroke(); } } return c; }
function scratched(S, col) { const c = canvas(S), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, S, S); for (let g = 0; g < 26; g++) { const a = rnd() * S, b = rnd() * S, r = rnd() * 1.2 - .6, l = 50 + rnd() * 150; x.strokeStyle = `rgba(20,14,10,${.35 + rnd() * .4})`; x.lineWidth = 2.5; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(a + k * 13, b); x.quadraticCurveTo(a + k * 13 + r * l * .4, b + l * .5, a + k * 13 + r * l, b + l + rnd() * 24); x.stroke(); } }
  for (let g = 0; g < 9; g++) { const a = rnd() * S, b = 340 + rnd() * 560; x.lineWidth = 3; x.strokeStyle = 'rgba(28,18,12,.5)'; for (let k = 0; k < 5 + rnd() * 6; k++) { x.beginPath(); x.moveTo(a + k * 11, b); x.lineTo(a + k * 11 + 2, b + 30); x.stroke(); } } return c; }
export function gore() { // 2 x 2: a pool, a drag mark, a hand, a spatter
  const c = canvas(1024), x = c.getContext('2d'), blob = (a, b, r, n = 26, k = .3) => { x.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n * 6.283, q = r * (1 - k / 2 + k * Math.sin(t * 3 + a) * .5 + rnd() * k * .5); i ? x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q) : x.moveTo(a + Math.cos(t) * q, b + Math.sin(t) * q); } x.fill(); };
  const at = (i, fn) => { x.save(); x.translate(i % 2 * 512, (i >> 1) * 512); x.beginPath(); x.rect(4, 4, 504, 504); x.clip(); fn(); x.restore(); };
  at(0, () => { x.fillStyle = 'rgba(66,6,5,.95)'; blob(256, 256, 170, 40, .35); x.fillStyle = 'rgba(110,12,9,.75)'; blob(240, 240, 120, 30, .3); for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = 170 + rnd() * 70; x.fillStyle = 'rgba(80,7,6,.9)'; blob(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 3 + rnd() * 13, 12); } });
  at(1, () => { for (let k = 0; k < 90; k++) { const y = 90 + rnd() * 330; x.strokeStyle = `rgba(${70 + rnd() * 40 | 0},8,6,${.12 + rnd() * .5})`; x.lineWidth = 2 + rnd() * 20; x.lineCap = 'round'; const a = rnd() * 120, b = 280 + rnd() * 230; x.beginPath(); x.moveTo(a, y); x.bezierCurveTo(a + 100, y + rnd() * 30 - 15, b - 100, y + rnd() * 40 - 20, b, y + rnd() * 30 - 15); x.stroke(); } });
  at(2, () => { x.fillStyle = 'rgba(92,9,7,.9)'; blob(256, 300, 74, 24, .16); for (let f = 0; f < 5; f++) { const a = f === 4 ? -.05 : -2.15 + f * .36, l = f === 4 ? 104 : 150 + (f === 1 || f === 2 ? 26 : 0), sx = 256 + Math.cos(a) * 66, sy = 300 + Math.sin(a) * 66; x.strokeStyle = 'rgba(92,9,7,.88)'; x.lineCap = 'round'; x.lineWidth = 30 - f % 4 * 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(256 + Math.cos(a) * l, 300 + Math.sin(a) * l); x.stroke(); } for (let i = 0; i < 5; i++) { x.lineWidth = 4 + rnd() * 6; const a = 200 + rnd() * 110; x.beginPath(); x.moveTo(a, 340); x.lineTo(a + rnd() * 6, 400 + rnd() * 100); x.stroke(); } });
  at(3, () => { for (let i = 0; i < 230; i++) { const a = rnd() * 6.28, r = Math.pow(rnd(), .6) * 236, s = (1 - r / 260) * 15 * rnd() + 1.5; x.fillStyle = `rgba(${80 + rnd() * 40 | 0},9,7,.92)`; x.save(); x.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); x.rotate(a); x.beginPath(); x.ellipse(0, 0, s * 2.1, s, 0, 0, 7); x.fill(); x.restore(); } });
  return tex(c, true, false);
}
export function sign(lines, o = {}) { const c = canvas(512, o.h || 320), x = c.getContext('2d'); x.fillStyle = o.bg || '#1f2a24'; x.fillRect(0, 0, 512, c.height); x.textAlign = 'center'; x.fillStyle = o.fg || '#ece6d2'; lines.forEach((l, i) => { x.font = (o.px || 40) + 'px ' + (o.font || 'Reenie, cursive'); x.fillStyle = Array.isArray(l) ? l[1] : o.fg || '#ece6d2'; x.fillText(Array.isArray(l) ? l[0] : l, 256, (o.top || 56) + i * (o.gap || 52)); }); return tex(c, true, false); }
let drawn = null; export const setDrawn = d => { drawn = d && d.length ? d : null; };
export function wallpaper(style, decay) {
  if (style === 'bath') { const c = tiles(1024, [250, 248, 240], '#d8d2c2', 16, 0), x = c.getContext('2d'); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? 'rgba(150,190,176,.75)' : 'rgba(231,183,164,.70)'; x.fillRect(i * 64 + 3, 8 * 64 + 3, 58, 58); } return weather(c, rot(0, false)); }
  if (style === 'med') return weather(tiles(1024, [208, 218, 206], '#7d8a80', 12, decay), rot(decay * .8, false)); if (style === 'dark') return weather(scratched(1024, '#6d6a5c'), rot(decay, true));
  const S = 1024, c = canvas(S), x = c.getContext('2d');
  const P = PAPER[style] || (style === 'maze' ? { g: '#cdb45c', s: '#c0a54b', f: ['#a98932', '#97772a', '#8d7f35'] } : { g: '#ecdfc2', s: '#e4d3b0', f: ['#d98a3d', '#c5702c', '#7f9468'] });
  x.fillStyle = P.g; x.fillRect(0, 0, S, S); x.fillStyle = P.s; for (let i = 0; i < 16; i++) x.fillRect(i * 64, 0, 22, S);
  if (P.vine) { x.fillStyle = P.g; x.fillRect(0, 0, S, S); x.strokeStyle = 'rgba(176,158,128,.35)'; x.lineWidth = 3; for (let i = -8; i < 16; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128 + S, S); x.moveTo(i * 128 + S, 0); x.lineTo(i * 128, S); x.stroke(); } // after the author's hallway: white flowers and green leaves on a trellis
    const lf = (a, b, r, s, c) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (a + ox < -40 || a + ox > S + 40 || b + oy < -40 || b + oy > S + 40) continue; x.save(); x.translate(a + ox, b + oy); x.rotate(r); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * .5, -s * .42, s, 0); x.quadraticCurveTo(s * .5, s * .42, 0, 0); x.fill(); x.restore(); } };
    for (let v = 0; v < 8; v++) for (let y = 0; y < S; y += 21) { const a = v * 128 + 34 * Math.sin(y / S * 12.566 + v), d = y % 42 ? 1 : -1; lf(a, y, (d > 0 ? .3 : 2.8) + rnd() * .8 - .4, 20 + rnd() * 17, ['#6f8f4e', '#87a062', '#557a45', '#9aae78'][rnd() * 4 | 0]); lf(a, y, 1.57 + rnd() * .5 - .25, 24, 'rgba(110,130,80,.35)'); }
    for (let v = 0; v < 8; v++) for (let k = 0; k < 3; k++) { const a = v * 128 + 60, b = (k * 341 + v * 133) % S; for (let i = 0; i < 6; i++) lf(a, b, i * 1.047, 34, i % 2 ? '#fbf8ee' : '#e6dcc6'); lf(a - 4, b, 0, 9, '#d8b765'); } }
  else for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) marigold(x, i * 128 + (j % 2 ? 96 : 32), j * 128 + 40, .95, P.f);
  return weather(c, rot(decay, true));
}
export function panelling(decay, col = '#8fa896') {
  const S = 512, c = canvas(S), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(i * 32, 0, 2, S); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(i * 32 + 2, 0, 2, S); }
  x.strokeStyle = 'rgba(40,30,20,.16)'; for (let i = 0; i < 40; i++) { x.beginPath(); const y = 180 + rnd() * 330, a = rnd() * S; x.moveTo(a, y); x.lineTo(a + 30 + rnd() * 90, y + rnd() * 6 - 3); x.stroke(); }
  return weather(c, rot(decay, false));
}
export function lino(style, decay) {
  if (style === 'bath') { const c = tiles(1024, [252, 249, 240], '#cfc8b6', 8, 0), x = c.getContext('2d'); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if ((i + j) % 2) { x.fillStyle = 'rgba(158,192,178,.85)'; x.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); } return weather(c, rot(0, false)); }
  if (style === 'med') return weather(tiles(1024, [186, 190, 176], '#6b7068', 8, decay), rot(decay * .8, false));
  const S = 1024, c = canvas(S), x = c.getContext('2d');
  if (style === 'maze') {
    x.fillStyle = '#7d6a35'; x.fillRect(0, 0, S, S);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { x.fillStyle = (i + j) % 2 ? '#6d5a2b' : '#86713a'; x.beginPath(); x.ellipse(i * 64 + 32, j * 64 + 32, 26, 26, 0, 0, 7); x.fill(); x.fillStyle = '#5e3f22'; x.beginPath(); x.arc(i * 64 + 32, j * 64 + 32, 9, 0, 7); x.fill(); }
    for (let i = 0; i < 60000; i++) { x.fillStyle = rnd() > .5 ? 'rgba(20,12,0,.16)' : 'rgba(255,230,160,.10)'; x.fillRect(rnd() * S, rnd() * S, 2, 3); }
  } else {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = (i + j) % 2 ? '#d9b692' : '#efe2c8'; x.fillRect(i * 256, j * 256, 256, 256); x.strokeStyle = 'rgba(70,45,25,.35)'; x.lineWidth = 2; x.strokeRect(i * 256, j * 256, 256, 256); }
    for (let i = 0; i < 9000; i++) { x.fillStyle = ['rgba(255,255,255,.35)', 'rgba(120,70,40,.25)', 'rgba(90,110,90,.22)'][rnd() * 3 | 0]; const s = 1 + rnd() * 5; x.fillRect(rnd() * S, rnd() * S, s, s * .6); }
    x.strokeStyle = 'rgba(50,30,20,.10)'; x.lineWidth = 5; for (let i = 0; i < 26; i++) { x.beginPath(); const a = rnd() * S, b = rnd() * S; x.moveTo(a, b); x.quadraticCurveTo(a + 80, b + 20, a + rnd() * 200, b + rnd() * 80); x.stroke(); }
  }
  return weather(c, rot(decay * .95, false));
}
export function ceiling(decay) {
  const S = 512, c = canvas(S), x = c.getContext('2d'); x.fillStyle = '#e9e4d6'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(70,60,50,${.1 + rnd() * .3})`; x.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 2); }
  x.strokeStyle = '#a9a291'; x.lineWidth = 6; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) x.strokeRect(i * 256, j * 256, 256, 256);
  return weather(c, rot(decay, false));
}
export function wood() {
  const S = 512, c = canvas(S), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); const A = fbm('a', 3), F = fbm('f', 32, 4);
  return weather(c, (r, g, b, u, v, i) => { const w = .5 + .5 * Math.sin((u * 26 + A[(i / N | 0) * N / 1 % (N * N) + ((i % N) >> 3)] * 9) * 2), k = .72 + .2 * w + F[i] * .1; return [255 * k, 250 * k, 240 * k, 120 + w * 40]; });
}
export function cloth() {
  const S = 256, c = canvas(S), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); const B = fbm('b', 8);
  return weather(c, (r, g, b, u, v, i) => { const k = .5 + .07 * Math.sin(u * 201.062) + .07 * Math.sin(v * 201.062) + (B[i] - .5) * .5, q = .8 + .15 * k + (B[i] - .5) * .25; return [255 * q, 255 * q, 255 * q, 255 * k]; });
}
export function paint(decay) {
  const S = 512, c = canvas(S), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); return weather(c, rot(decay * .8, false));
}

// ---------- picture atlas, 8 x 8 ----------
export const AT = { num: 0, clock: 10, exit: 11, notice: 12, menu: 13, photo: 16, plate: 24, sky: 32 };
const wob = (x, pts, w, col) => { // wax crayon
  for (let k = 0; k < 5; k++) { x.strokeStyle = col; x.globalAlpha = .4; x.lineWidth = w * (.4 + rnd() * .5); x.lineCap = 'round'; x.beginPath(); pts.forEach(([a, b], i) => { a += (rnd() - .5) * w * .7; b += (rnd() - .5) * w * .7; i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); } x.globalAlpha = 1;
};
const arc = (cx, cy, rx, ry, a0, a1, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const scrib = (x, cx, cy, r, col, w = 7) => wob(x, Array.from({ length: 46 }, (_, i) => { const a = i * .9, q = r * (i / 46); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }), w, col);
function plateFace(x, i, decay) {
  const g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, '#f8f4e8'); g.addColorStop(.72, '#f3ecda'); g.addColorStop(.78, '#cfc5ae'); g.addColorStop(.84, '#f5efdf'); g.addColorStop(1, '#ddd3bd');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const cols = ['#c8322a', '#2b5fa8', '#d9861c', '#38834a', '#7a3f91', '#2c2622'], C = cols[i % 6];
  if (i === 0 && drawn) for (const s of drawn) wob(x, s.p, s.w, s.c); // the one the player drew
  else if (i === 0) { // the one you made for Nana
    scrib(x, 88, 104, 15, '#2b4f93'); scrib(x, 168, 100, 15, '#2b4f93'); wob(x, arc(128, 126, 66, 56, .25, 2.9), 9, '#c8322a');
    scrib(x, 62, 150, 14, '#e79a94', 5); scrib(x, 196, 148, 14, '#e79a94', 5); wob(x, [[124, 118], [120, 138], [132, 140]], 5, '#7a5a40');
  } else if (i === 1) { scrib(x, 84, 98, 10, '#2c2622'); scrib(x, 172, 98, 10, '#2c2622'); wob(x, arc(128, 120, 72, 60, .1, 3.04), 9, C); wob(x, arc(128, 124, 70, 40, .1, 3.04), 6, C); for (let k = 0; k < 9; k++) wob(x, [[70 + k * 14, 140 + 22 * Math.sin(k / 8 * 3.14)], [70 + k * 14, 150 + 30 * Math.sin(k / 8 * 3.14)]], 4, '#2c2622'); }
  else if (i === 2) { wob(x, arc(86, 100, 20, 13, 3.3, 6.1), 7, '#2c2622'); wob(x, arc(170, 100, 20, 13, 3.3, 6.1), 7, '#2c2622'); wob(x, arc(128, 132, 46, 36, .2, 2.94), 9, C); }
  else if (i === 3) { scrib(x, 84, 92, 22, '#2c2622', 9); scrib(x, 176, 96, 9, '#2c2622'); wob(x, [[60, 158], [90, 176], [128, 180], [170, 172], [204, 142]], 10, C); }
  else if (i === 4) { wob(x, arc(86, 100, 17, 17, 0, 6.3), 7, C); wob(x, arc(170, 100, 17, 17, 0, 6.3), 7, C); wob(x, arc(128, 160, 30, 24, 0, 6.3), 9, '#c8322a'); }
  else { // the nurse
    scrib(x, 82, 96, 26, '#14100e', 11); scrib(x, 174, 96, 26, '#14100e', 11);
    const m = [...arc(128, 118, 92, 66, .02, 3.12), ...arc(128, 118, 90, 28, 3.12, .02)]; x.fillStyle = '#2a0b09'; x.beginPath(); m.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); x.fill();
    wob(x, m, 9, '#8d1712'); for (let k = 0; k < 11; k++) { const a = 48 + k * 16, s = Math.sin((k + .6) / 11.2 * 3.14); x.fillStyle = '#e9dfc2'; x.fillRect(a - 6, 119 + 28 * s, 12, 16 * s + 5); x.fillRect(a - 6, 112 + 64 * s - 13 * s, 12, 13 * s + 3); }
    for (let k = 0; k < 9; k++) { const a = 64 + rnd() * 130; wob(x, [[a, 112], [a + rnd() * 6 - 3, 140 + rnd() * 90]], 3, '#3a120e'); }
  }
  if (decay > .3) for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(70,40,20,${rnd() * .2 * decay})`; x.beginPath(); x.arc(rnd() * 256, rnd() * 256, 10 + rnd() * 50, 0, 7); x.fill(); }
}
function photo(x, i, decay) {
  const bg = ['#a9b79f', '#c9a983', '#9fb0b8', '#b99a94', '#bfae86', '#8fa3a0'][i % 6]; const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, bg); g.addColorStop(1, '#6d5b48'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const who = i % 3 === 0 ? [[128, 1.25, 0]] : i % 3 === 1 ? [[90, 1.05, 0], [172, .95, 1]] : [[78, .9, 0], [140, 1.05, 1], [200, .6, 0]];
  for (const [px, s, m] of who) {
    x.save(); x.translate(px, 250); x.scale(s, s); x.fillStyle = m ? '#3e4a58' : ['#9a5a4e', '#5f7a64', '#c08f4a'][i % 3]; x.beginPath(); x.moveTo(-58, 12); x.quadraticCurveTo(-54, -58, -14, -64); x.lineTo(14, -64); x.quadraticCurveTo(54, -58, 58, 12); x.fill();
    x.fillStyle = '#e0b795'; x.fillRect(-10, -82, 20, 24); x.beginPath(); x.ellipse(0, -106, 26, 33, 0, 0, 7); x.fill();
    x.fillStyle = m ? '#4a3626' : '#8d7f73'; x.beginPath(); x.ellipse(0, -128, 30, 17, 0, 3, 6.5); x.fill(); if (!m) { x.beginPath(); x.ellipse(-24, -108, 9, 24, .1, 0, 7); x.ellipse(24, -108, 9, 24, -.1, 0, 7); x.fill(); }
    if (decay < .3) { x.fillStyle = '#4a3327'; x.beginPath(); x.arc(-10, -108, 2.7, 0, 7); x.arc(10, -108, 2.7, 0, 7); x.fill(); x.strokeStyle = '#a4574a'; x.lineWidth = 3; x.beginPath(); x.arc(0, -99, 9, .4, 2.74); x.stroke(); }
    else if (decay < .6) { x.fillStyle = '#dcb391'; x.beginPath(); x.ellipse(0, -104, 22, 26, 0, 0, 7); x.fill(); } // smoothed away
    else { x.translate(0, -106); scrib(x, 0, 0, 34, '#14100e', 9); }
    x.restore();
  }
  x.strokeStyle = 'rgba(40,20,10,.4)'; x.lineWidth = 14; x.strokeRect(0, 0, 256, 256);
}
export function atlas(decay, hour) {
  const c = canvas(2048), X = c.getContext('2d'); X.fillStyle = '#777'; X.fillRect(0, 0, 2048, 2048);
  const cell = (i, fn) => { X.save(); X.translate(i % 8 * 256, (i >> 3) * 256); X.beginPath(); X.rect(0, 0, 256, 256); X.clip(); fn(X); X.restore(); };
  for (let i = 0; i < 10; i++) cell(i, x => { x.fillStyle = '#e6d9ae'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#a58a4a'; x.lineWidth = 14; x.strokeRect(12, 12, 232, 232); x.fillStyle = '#3b2b1c'; x.font = 'bold 190px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i, 128, 138); });
  cell(10, x => { x.fillStyle = '#4a3a2a'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#f4eeda'; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.fill(); x.fillStyle = '#2b2018'; x.font = 'bold 30px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * 6.283; x.fillText(decay > .3 ? 13 - i : i, 128 + Math.sin(a) * 88, 128 - Math.cos(a) * 88); }
    for (const [a, l, w] of [[hour / 12 * 6.283, 52, 9], [hour % 1 * 6.283, 80, 6]]) { x.strokeStyle = '#2b2018'; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); x.stroke(); } });
  cell(11, x => { x.fillStyle = '#1e7a48'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#eafff0'; x.font = 'bold 96px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(decay > .5 ? 'BED' : 'EXIT', 128, 134); });
  cell(12, x => { x.fillStyle = '#b98a58'; x.fillRect(0, 0, 256, 256); [['#f6f0dd', 18, 20, 92, 110, .04], ['#f0c4bb', 130, 26, 100, 76, -.05], ['#cfe0ea', 28, 146, 86, 84, -.03], ['#f5e6a8', 136, 122, 92, 112, .05]].forEach(([k, a, b, w, h, r], n) => { x.save(); x.translate(a, b); x.rotate(r); x.fillStyle = k; x.fillRect(0, 0, w, h); x.fillStyle = '#3a2c22'; x.font = 'bold 15px Georgia,serif'; const t = decay < .3 ? ['Today is', 'Visitors', 'Lost', 'Singalong'] : decay < .6 ? ['Today is', 'No visitors', 'Lost', 'Listen'] : ['It is night', 'Stay in bed', 'Lost: 1 child', 'She is coming']; x.fillText(t[n], 8, 24, w - 14); for (let q = 0; q < 4; q++) { x.globalAlpha = .4; x.fillRect(8, 38 + q * 11, w * (.4 + rnd() * .45), 3); } x.restore(); }); });
  cell(13, x => { x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 256, 256); marigold(x, 128, 80, 3); x.fillStyle = '#4c3524'; x.font = 'italic 34px Georgia,serif'; x.textAlign = 'center'; x.fillText('Marigold', 128, 40); });
  for (let i = 0; i < 8; i++) cell(16 + i, x => photo(x, i, decay));
  for (let i = 0; i < 6; i++) cell(24 + i, x => plateFace(x, i, decay));
  return tex(c, true, false);
}
// what is outside. The same tree is at every window.
export function outside(kind) {
  const c = canvas(512), x = c.getContext('2d'), P = { snow: ['#cbd8e2', '#f3ece2', '#f4f6f8', '#8d8580'], day: ['#bfe0ee', '#fff3d2', '#9fbf6d', '#5f8a47'], dusk: ['#d9683c', '#ffc46e', '#6d5a34', '#3a2c20'], night: ['#0b1118', '#1a2630', '#0a0f0d', '#050706'] }[kind];
  const g = x.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, P[0]); g.addColorStop(1, P[1]); x.fillStyle = g; x.fillRect(0, 0, 512, 512); x.fillStyle = P[2]; x.beginPath(); x.moveTo(0, 330); x.quadraticCurveTo(250, 290, 512, 335); x.lineTo(512, 512); x.lineTo(0, 512); x.fill();
  x.strokeStyle = kind === 'day' ? '#6d5136' : P[3]; x.lineCap = 'round'; const br = (a, b, l, r, w) => { if (w < 1) return; const e = a + Math.cos(r) * l, f = b + Math.sin(r) * l; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.stroke(); if (w < 4 && kind === 'day') { x.fillStyle = rnd() > .5 ? '#86ad58' : P[3]; x.beginPath(); x.arc(e, f, 9 + rnd() * 9, 0, 7); x.fill(); } br(e, f, l * .76, r - .3 - rnd() * .35, w * .66); br(e, f, l * .74, r + .3 + rnd() * .35, w * .62); };
  br(256, 380, 72, -1.57, 19); return tex(c, true, false);
}
