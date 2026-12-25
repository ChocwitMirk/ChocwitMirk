// Builds the manor from layout.js. Everything static is instanced by geometry + material.
import * as THREE from '../three.module.js';
import { DOOR_HALF, FURNITURE, LAMPS, PASSAGES, ROOMS, WALLS, wallSegments } from './layout.js';
import { merge } from './characters.js';

const wood = 0x6a432e, gold = 0xc09a55, cream = 0xdccfa9, trim = 0x3b2a24;
export function buildWorld(scene) {
  const manor = new THREE.Group(); scene.add(manor);
  const mats = new Map();
  const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o })); return mats.get(k); };
  const metal = c => mat(c, { roughness: 0.38, metalness: 0.45 }), glow = (c, k = 1.6) => mat(c, { emissive: c, emissiveIntensity: k });
  const boxGeo = new THREE.BoxGeometry(1, 1, 1), ballGeo = new THREE.SphereGeometry(1, 16, 12), cylGeo = new THREE.CylinderGeometry(1, 1, 1, 20);
  const coneGeos = new Map();
  const put = (parent, geo, c, x, y, z, w, h, d, shadow = true) => { const m = new THREE.Mesh(geo, typeof c === 'object' ? c : mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
  const box = (p, x, y, z, w, h, d, c, s) => put(p, boxGeo, c, x, y, z, w, h, d, s);
  const ball = (p, x, y, z, a, b, c, col) => put(p, ballGeo, col, x, y, z, a, b, c);
  const cyl = (p, x, y, z, r, h, c, top = 1) => { if (top !== 1 && !coneGeos.has(top)) coneGeos.set(top, new THREE.CylinderGeometry(top, 1, 1, 20)); return put(p, top === 1 ? cylGeo : coneGeos.get(top), c, x, y, z, r, h, r); };
  // Cushions: a box with properly rounded edges for its real size.
  const softGeos = new Map();
  const soft = (p, x, y, z, w, h, d, c, r = 0.1) => {
    const k = [w, h, d, r].map(n => n.toFixed(2)).join();
    if (!softGeos.has(k)) {
      const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6), P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3(), R = Math.min(r, w / 2, h / 2, d / 2);
      const snap = (a, s) => { const t = a / s * 2, i = Math.round((t + 1) * 3); return [-1, -1 + R / s, -1 + 2 * R / s, 0, 1 - 2 * R / s, 1 - R / s, 1][i] * s / 2; };
      for (let i = 0; i < P.count; i++) { v.set(snap(P.getX(i), w), snap(P.getY(i), h), snap(P.getZ(i), d)); q.set(Math.max(-w / 2 + R, Math.min(w / 2 - R, v.x)), Math.max(-h / 2 + R, Math.min(h / 2 - R, v.y)), Math.max(-d / 2 + R, Math.min(d / 2 - R, v.z))); v.sub(q); if (v.lengthSq() > 1e-9) { v.normalize(); N.setXYZ(i, v.x, v.y, v.z); P.setXYZ(i, q.x + v.x * R, q.y + v.y * R, q.z + v.z * R); } }
      softGeos.set(k, g);
    }
    return put(p, softGeos.get(k), c, x, y, z, 1, 1, 1);
  };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  let sr = 7; const rnd = () => (sr = (sr * 16807) % 2147483647) / 2147483647;

  // Ground
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(75, 48).rotateX(-Math.PI / 2), mat(0x24402f, { roughness: 1 })); lawn.position.y = -1.18; lawn.receiveShadow = true; manor.add(lawn);
  box(manor, 0, -0.54, 0, 35.2, 0.86, 27.2, 0x4f4a3e); box(manor, 0, -1.0, 0, 36.4, 0.3, 28.4, 0x3a3a35);
  box(manor, 0, -1.14, 22, 4.2, 0.08, 14, 0x6b6656, false);
  for (let i = 0; i < 26; i++) box(manor, -1.7 + rnd() * 3.4, -1.09, 15.4 + rnd() * 13, 0.5 + rnd() * 0.5, 0.05, 0.35 + rnd() * 0.3, [0x7a7564, 0x878170, 0x5f5b4e][i % 3], false);
  for (let i = 0; i < 4; i++) box(manor, 0, -0.18 - i * 0.24, 13.55 + i * 0.5, 5.4 - i * 0.1, 0.3, 0.6, 0x85806f);
  for (const s of [-1, 1]) { box(manor, s * 3, -0.35, 14.2, 0.7, 1.3, 2, 0x6f6b5c); ball(manor, s * 3, 0.55, 14.6, 0.36, 0.36, 0.36, 0x8f8976); }
  const tree = (x, z, s) => { cyl(manor, x, -0.3, z, 0.2 * s, 1.9, 0x3d2c22); for (let i = 0; i < 3; i++) cyl(manor, x, 0.8 * s + i * 0.95 * s, z, (1.35 - i * 0.33) * s, 1.5 * s, [0x274b38, 0x2f5a41, 0x386a4a][i], 0.08); };
  for (const [x, z, s] of [[-20.5, -13, 1.2], [-20, -6, 0.95], [-21, 1, 1.15], [-20, 8, 1], [-21, 15, 1.2], [20.5, -12, 1.1], [20, -4, 1], [21, 3, 1.2], [20, 10, 0.95], [21, 16, 1.15], [-12, -17, 1.2], [-5, -18, 1], [3, -17.5, 1.15], [10, -18, 1.2], [16, -17, 1], [-25, -9, 1.4], [25, -8, 1.4], [-26, 6, 1.3], [26, 7, 1.3], [-9, 21, 1], [9, 21, 1], [-15, 22, 1.2], [15, 22, 1.2]]) tree(x, z, s);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) soft(manor, s * (5 + i * 2.1), -0.72, 15.2, 2.0, 0.95, 0.9, i % 2 ? 0x2f5a3f : 0x34634a, 0.3); cyl(manor, s * 3.2, 0.1, 18.5, 0.07, 2.4, 0x23262a); ball(manor, s * 3.2, 1.45, 18.5, 0.2, 0.26, 0.2, glow(0xffcf87)); }

  // Floors
  const floorTex = {};
  const floorOf = ([type, a, b]) => floorTex[type + a] ||= canvas(512, 512, (c, S) => {
    c.fillStyle = a; c.fillRect(0, 0, S, S);
    if (type === 'wood') for (let i = 0; i < 12; i++) for (let j = -1; j < 4; j++) {
      const h = S / 12, w = S / 3, x = j * w + (i * 0.37 % 1) * w, y = i * h; c.globalAlpha = 0.35 + rnd() * 0.5; c.fillStyle = rnd() < 0.5 ? b : a; c.fillRect(x, y, w, h); c.globalAlpha = 0.1;
      c.strokeStyle = '#2a1710'; for (let k = 0; k < 5; k++) { c.beginPath(); const u = y + 4 + k * h / 5; c.moveTo(x, u); c.bezierCurveTo(x + w * 0.3, u + rnd() * 6 - 3, x + w * 0.6, u + rnd() * 6 - 3, x + w, u); c.stroke(); }
      c.globalAlpha = 0.5; c.strokeStyle = '#2b1a12'; c.lineWidth = 1.5; c.strokeRect(x, y, w, h);
    } else for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const q = S / 6; c.globalAlpha = 1; c.fillStyle = (i + j) % 2 ? b : a; c.fillRect(i * q, j * q, q, q); c.globalAlpha = 0.09; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(i * q + rnd() * q, j * q); c.quadraticCurveTo(i * q + rnd() * q, j * q + q / 2, i * q + rnd() * q, j * q + q); c.lineWidth = 3; c.stroke(); c.globalAlpha = 0.45; c.strokeStyle = '#38332a'; c.lineWidth = 2; c.strokeRect(i * q, j * q, q, q);
    }
  });
  for (const r of ROOMS) {
    const w = r.x2 - r.x1, d = r.z2 - r.z1, t = floorOf(r.floor).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 4.6, d / 4.6); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: r.name === 'Ballroom' ? 0.35 : r.floor[0] === 'tile' ? 0.5 : 0.75 })); m.position.set((r.x1 + r.x2) / 2, 0.02, (r.z1 + r.z2) / 2); m.receiveShadow = true; manor.add(m);
  }

  // Walls: wainscot below, wallpaper above, cream cap. The tall north wall carries the windows.
  for (const w of WALLS) {
    const [, , , , col, doors, H = 1.5] = w, { vertical: V, line, segs } = wallSegments(w);
    const at = (p, y, len, h, thick, c, sh) => box(manor, V ? line : p, y, V ? p : line, V ? thick : len, h, V ? len : thick, c, sh);
    for (const [a, b] of segs) {
      const L = b - a, m = (a + b) / 2, dark = new THREE.Color(col).multiplyScalar(0.62).getHex();
      at(m, H / 2, L, H, 0.24, col); at(m, 0.32, L, 0.62, 0.3, dark); at(m, 0.09, L, 0.16, 0.36, trim); at(m, 0.65, L, 0.06, 0.35, gold); at(m, H, L, 0.12, 0.36, cream);
      const n = Math.max(1, Math.round(L / 1.15)); for (let i = 0; i < n; i++) { const p = a + (i + 0.5) * L / n; at(p, 0.37, L / n - 0.24, 0.36, 0.33, new THREE.Color(col).multiplyScalar(0.74).getHex(), false); }
    }
    for (const d of doors) {
      for (const s of [-1, 1]) { at(d + s * DOOR_HALF, 0.95, 0.24, 1.9, 0.44, trim); at(d + s * DOOR_HALF, 1.93, 0.32, 0.12, 0.52, gold); at(d + s * DOOR_HALF, 0.12, 0.32, 0.2, 0.52, wood); }
      at(d, 0.035, 2, 0.03, 0.46, gold, false);
    }
  }
  const moonGlass = glow(0x7fa6d8, 0.55), shaft = new THREE.MeshBasicMaterial({ color: 0x86b0ea, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const x of [-14.8, -10.6, -7.6, 0, 4.7, 8, 12, 15.6]) {
    const wide = x === 0 ? 4.6 : 1.5, curtain = x < -3 ? 0x5d2f35 : x > 3 ? 0xd8cfae : 0x3e6a4a, bars = x === 0 ? 7 : 3;
    box(manor, x, 1.78, -12.84, wide + 0.2, 1.42, 0.08, trim); box(manor, x, 1.78, -12.79, wide, 1.24, 0.05, moonGlass, false);
    for (let i = 0; i < bars; i++) box(manor, x - wide / 2 + wide * i / (bars - 1), 1.78, -12.75, 0.055, 1.24, 0.04, cream, false); box(manor, x, 1.9, -12.75, wide, 0.05, 0.04, cream, false);
    if (x) for (const s of [-1, 1]) { soft(manor, x + s * 0.84, 1.72, -12.66, 0.34, 1.5, 0.16, curtain, 0.07); } cyl(manor, x, 2.52, -12.62, 0.035, wide + 0.9, metal(gold)).rotation.z = Math.PI / 2;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(wide, 3).rotateX(-Math.PI / 2), shaft); s.position.set(x + 0.6, 0.15, -10.9); manor.add(s);
  }
  const canvases = [0x6b7f5a, 0x8a5a48, 0x4b6480, 0x7c6a3c];
  [[-12.7, 'l'], [2.6, 'x'], [6.4, 'k'], [10, 'k'], [13.8, 'k']].forEach(([x], i) => { if (i === 1) return; box(manor, x, 1.85, -12.8, 1.0, 0.8, 0.08, metal(gold)); box(manor, x, 1.85, -12.75, 0.82, 0.62, 0.05, canvases[i % 4]); ball(manor, x, 1.8, -12.72, 0.13, 0.17, 0.03, 0xd9b48c); box(manor, x, 1.62, -12.72, 0.34, 0.16, 0.03, 0x2c2f35); });

  // Furniture builders. Local +Z is the front.
  const rugs = new Map();
  const legs = (g, w, d, h, c = trim) => { for (const a of [-1, 1]) for (const b of [-1, 1]) { cyl(g, a * (w / 2 - 0.13), h / 2, b * (d / 2 - 0.13), 0.07, h, c, 1.35); ball(g, a * (w / 2 - 0.13), 0.05, b * (d / 2 - 0.13), 0.075, 0.06, 0.075, metal(gold)); } };
  const paper = (g, x, y, z, r) => { box(g, x, y, z, 0.3, 0.012, 0.4, 0xeee3c8, false).rotation.y = r; };
  const candle = (g, x, y, z) => { cyl(g, x, y + 0.03, z, 0.09, 0.05, metal(gold)); cyl(g, x, y + 0.16, z, 0.03, 0.24, 0xf3ead2); ball(g, x, y + 0.33, z, 0.026, 0.055, 0.026, glow(0xffc46b, 3)); };
  const bookC = [0x98503d, 0x3f6873, 0x844b42, 0xb0924f, 0x5d7452, 0x3d4260, 0x6d4a6a];
  const decor = {
    books(g, y) { for (let j = 0; j < 4; j++) box(g, -0.75, y + 0.05 + j * 0.09, -0.1, 0.42 - j * 0.03, 0.08, 0.3, bookC[j]).rotation.y = j * 0.3; paper(g, 0, y + 0.01, 0.1, 0.2); paper(g, 0.05, y + 0.02, 0.08, -0.1); candle(g, 0.85, y, -0.3); },
    papers(g, y) { paper(g, -0.3, y + 0.01, 0.1, 0.1); paper(g, -0.2, y + 0.02, 0.05, 0.5); box(g, -0.95, y + 0.1, -0.2, 0.34, 0.2, 0.3, 0x23262b); cyl(g, -0.95, y + 0.24, -0.2, 0.07, 0.1, 0x23262b); cyl(g, -0.95, y + 0.31, -0.2, 0.035, 0.5, 0x23262b).rotation.z = Math.PI / 2; cyl(g, 1.0, y + 0.25, -0.3, 0.03, 0.45, metal(gold)); cyl(g, 1.0, y + 0.48, -0.3, 0.2, 0.18, glow(0x3f8f66, 0.7), 0.5); cyl(g, 0.15, y + 0.06, -0.35, 0.06, 0.12, 0x27303b); },
    bottles(g, y) { for (let i = 0; i < 6; i++) { const c = [0x3b6b4a, 0x8a5a2c, 0x5a2f35][i % 3]; cyl(g, -1.1 + i * 0.2, y + 0.15, -0.08 + (i % 2) * 0.13, 0.055, 0.3, mat(c, { roughness: 0.2 })); cyl(g, -1.1 + i * 0.2, y + 0.35, -0.08 + (i % 2) * 0.13, 0.022, 0.14, mat(c, { roughness: 0.2 })); } for (let i = 0; i < 3; i++) cyl(g, 0.7 + i * 0.18, y + 0.06, 0.05, 0.055, 0.12, mat(0xc6d8da, { roughness: 0.1 })); },
    tea(g, y) { cyl(g, 0.35, y + 0.015, 0, 0.32, 0.03, metal(0xc7c7c2)); ball(g, 0.35, y + 0.14, 0, 0.13, 0.11, 0.13, 0xe9e2d2); cyl(g, 0.5, y + 0.17, 0, 0.025, 0.18, 0xe9e2d2).rotation.z = -0.9; for (const s of [-1, 1]) { cyl(g, 0.35 + s * 0.2, y + 0.06, 0.16, 0.055, 0.07, 0xe9e2d2, 1.3); } candle(g, -0.65, y, -0.22); },
    pots(g, y) { for (let i = 0; i < 3; i++) { cyl(g, -0.5 + i * 0.3, y + 0.08, 0.1, 0.09, 0.16, 0xa8623f, 1.25); ball(g, -0.5 + i * 0.3, y + 0.26, 0.1, 0.12, 0.13, 0.12, [0xd67a8c, 0xe8c25a, 0x9a7fd0][i]); } },
    candles(g, y) { candle(g, -0.6, y, 0); candle(g, 0.62, y, 0); cyl(g, 0, y + 0.13, 0, 0.12, 0.26, 0x4d6e84, 0.6); ball(g, 0, y + 0.42, 0, 0.17, 0.2, 0.17, 0xb8574a); ball(g, 0.1, y + 0.48, 0.05, 0.1, 0.1, 0.1, 0xe3cf8a); },
    silver(g, y) { for (let i = 0; i < 4; i++) { cyl(g, -1.5 + i * 0.75, y + 0.2, -0.1, 0.17, 0.02, metal(0xcfd2d2)).rotation.x = 1.2; } ball(g, 1.2, y + 0.12, 0.05, 0.22, 0.14, 0.16, metal(0xcfd2d2)); candle(g, 0, y, 0.05); },
    kitchen(g, y) { cyl(g, -0.5, y + 0.12, 0, 0.13, 0.24, 0xd8cfae); cyl(g, -0.18, y + 0.09, 0, 0.1, 0.18, 0xb8574a); box(g, 0.5, y + 0.03, 0.05, 0.6, 0.05, 0.4, 0xa9794a).rotation.y = 0.2; cyl(g, 0.5, y + 0.12, 0.05, 0.06, 0.34, 0xd6a765).rotation.z = Math.PI / 2; },
    sink(g, y) { box(g, 0, y + 0.02, 0.05, 1, 0.06, 0.55, 0x9fb0b0); box(g, 0, y + 0.045, 0.05, 0.84, 0.03, 0.42, 0x51605f); cyl(g, 0, y + 0.2, -0.24, 0.03, 0.4, metal(gold)); cyl(g, 0, y + 0.38, -0.14, 0.025, 0.22, metal(gold)).rotation.x = Math.PI / 2; },
    food(g, y) { for (let j = 0; j < 3; j++) { cyl(g, -1.7 + j * 0.75, y + 0.02, -0.35, 0.28, 0.04, 0xe9e2d2); ball(g, -1.7 + j * 0.75, y + 0.1, -0.35, 0.19, 0.12, 0.17, [0xc58a4a, 0xb8574a, 0xd6a765][j]); } box(g, 1.3, y + 0.03, 0, 0.9, 0.06, 0.6, 0x9b6d42); for (let i = 0; i < 4; i++) ball(g, 1 + i * 0.18, y + 0.12, (i % 2) * 0.2 - 0.1, 0.08, 0.08, 0.08, [0xd9603f, 0xd9603f, 0x7fa04a, 0xe3b64a][i]); box(g, 1.55, y + 0.075, 0.05, 0.34, 0.015, 0.06, metal(0xcfd2d2)); },
    dinner(g, y) { box(g, 0, y + 0.012, 0, 5.0, 0.02, 0.72, 0xe6dabb, false); for (const x of [-2, 0, 2]) for (const s of [-1, 1]) { cyl(g, x, y + 0.02, s * 0.74, 0.25, 0.03, 0xefe7d5); cyl(g, x, y + 0.035, s * 0.74, 0.16, 0.02, 0x8fa6b8); cyl(g, x + 0.38, y + 0.1, s * 0.6, 0.05, 0.2, mat(0xc6d8da, { roughness: 0.1 }), 1.3); } for (const x of [-1.2, 1.2]) for (let i = -1; i <= 1; i++) candle(g, x + i * 0.16, y + (i ? 0 : 0.08), 0); ball(g, 0, y + 0.14, 0, 0.36, 0.13, 0.24, metal(0xcfd2d2)); ball(g, 0, y + 0.29, 0, 0.27, 0.15, 0.17, 0xb0703c); },
  };
  const build = {
    rug(g, o) {
      const k = o.c + '|' + o.w + '|' + o.d;
      if (!rugs.has(k)) rugs.set(k, new THREE.MeshStandardMaterial({ roughness: 1, map: canvas(Math.round(o.w * 64), Math.round(o.d * 64), (c, W, H) => {
        const base = '#' + new THREE.Color(o.c).getHexString(), lite = '#' + new THREE.Color(o.c).lerp(new THREE.Color(0xe9cf96), 0.35).getHexString(), dark = '#' + new THREE.Color(o.c).multiplyScalar(0.55).getHexString();
        c.fillStyle = dark; c.fillRect(0, 0, W, H); c.fillStyle = base; c.fillRect(16, 16, W - 32, H - 32); c.strokeStyle = '#c9a55e'; c.lineWidth = 3; c.strokeRect(9, 9, W - 18, H - 18); c.strokeRect(30, 30, W - 60, H - 60);
        c.fillStyle = lite; for (let x = 24; x < W - 12; x += 16) for (const y of [23, H - 23]) { c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); } for (let y = 24; y < H - 12; y += 16) for (const x of [23, W - 23]) { c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); }
        c.globalAlpha = 0.28; for (let y = 56; y < H - 40; y += 34) for (let x = 52 + (Math.round(y / 34) % 2) * 17; x < W - 40; x += 34) { c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 6, y); c.lineTo(x, y + 8); c.lineTo(x - 6, y); c.fill(); } c.globalAlpha = 1;
        c.translate(W / 2, H / 2); const s = Math.min(W, H) * 0.2; for (const [q, col] of [[1, dark], [0.86, '#c9a55e'], [0.78, dark], [0.5, lite]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = s * q * (1 + 0.14 * Math.cos(a * 8)); c.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r); } c.fill(); }
      }) }));
      const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.d).rotateX(-Math.PI / 2), rugs.get(k)); m.position.y = 0.075; m.receiveShadow = true; g.add(m); box(g, 0, 0.045, 0, o.w, 0.05, o.d, new THREE.Color(o.c).multiplyScalar(0.4).getHex(), false);
    },
    table(g, o) { const h = 0.86; box(g, 0, h, 0, o.w, 0.1, o.d, o.c ?? wood); box(g, 0, h - 0.11, 0, o.w - 0.2, 0.14, o.d - 0.2, new THREE.Color(o.c ?? wood).multiplyScalar(0.7).getHex()); legs(g, o.w, o.d, h - 0.1); if (decor[o.decor]) decor[o.decor](g, 0.915); },
    desk(g, o) { box(g, 0, 0.86, 0, o.w, 0.1, o.d, wood); box(g, 0, 0.917, 0, o.w - 0.3, 0.012, o.d - 0.3, 0x39513f, false); for (const s of [-1, 1]) { box(g, s * (o.w / 2 - 0.32), 0.44, 0, 0.55, 0.78, o.d - 0.12, 0x57361f); for (let i = 0; i < 3; i++) { box(g, s * (o.w / 2 - 0.32), 0.22 + i * 0.24, o.d / 2 - 0.05, 0.46, 0.2, 0.03, wood); ball(g, s * (o.w / 2 - 0.32), 0.22 + i * 0.24, o.d / 2 - 0.02, 0.03, 0.03, 0.03, metal(gold)); } } decor[o.decor]?.(g, 0.925); },
    chair(g, o) { box(g, 0, 0.46, 0, 0.6, 0.09, 0.58, wood); soft(g, 0, 0.54, 0.01, 0.54, 0.14, 0.52, o.c, 0.06); for (const s of [-1, 1]) { cyl(g, s * 0.26, 0.86, -0.26, 0.04, 0.8, trim); ball(g, s * 0.26, 1.28, -0.26, 0.055, 0.06, 0.055, metal(gold)); } soft(g, 0, 0.96, -0.26, 0.48, 0.46, 0.1, o.c, 0.05); box(g, 0, 1.2, -0.26, 0.52, 0.07, 0.07, wood); legs(g, 0.68, 0.66, 0.44); },
    couch(g, o) { box(g, 0, 0.2, 0, 2.7, 0.16, 1.02, trim); for (const s of [-1, 1]) { soft(g, s * 0.62, 0.45, 0.1, 1.22, 0.36, 0.86, o.c, 0.12); soft(g, s * 0.62, 0.84, -0.36, 1.24, 0.66, 0.34, o.c, 0.14); soft(g, s * 1.27, 0.55, 0.02, 0.28, 0.62, 1.08, new THREE.Color(o.c).multiplyScalar(0.85).getHex(), 0.13); soft(g, s * 0.92, 0.77, -0.06, 0.42, 0.38, 0.17, 0xc9a45c, 0.08).rotation.set(-0.3, s * -0.25, 0); } legs(g, 2.7, 1.05, 0.16); },
    armchair(g, o) { box(g, 0, 0.18, 0, 0.86, 0.12, 0.84, trim); soft(g, 0, 0.42, 0.08, 0.66, 0.34, 0.74, o.c, 0.12); soft(g, 0, 0.88, -0.33, 0.84, 0.86, 0.28, o.c, 0.13); for (const s of [-1, 1]) soft(g, s * 0.4, 0.54, 0.02, 0.2, 0.5, 0.84, new THREE.Color(o.c).multiplyScalar(0.85).getHex(), 0.1); legs(g, 0.9, 0.88, 0.14); },
    cabinet(g, o) { const c = o.c ?? wood, n = Math.max(1, Math.round(o.w / 0.72)); box(g, 0, 0.6, 0, o.w, 1.08, o.d, c); box(g, 0, 0.06, 0, o.w + 0.03, 0.12, o.d + 0.03, trim); box(g, 0, 1.18, 0, o.w + 0.08, 0.09, o.d + 0.1, o.c ? 0xcfc3a4 : 0x4a2d1e); for (let i = 0; i < n; i++) { const x = -o.w / 2 + (i + 0.5) * o.w / n; box(g, x, 0.62, o.d / 2 + 0.012, o.w / n - 0.12, 0.86, 0.03, new THREE.Color(c).lerp(new THREE.Color(0xffe0b0), 0.13).getHex()); ball(g, x + o.w / n * 0.3, 0.7, o.d / 2 + 0.05, 0.032, 0.032, 0.032, metal(gold)); } decor[o.decor]?.(g, 1.23); },
    bookcase(g, o) { box(g, 0, 0.95, -0.2, o.w, 1.9, 0.14, trim); for (const s of [-1, 1]) box(g, s * (o.w / 2 - 0.05), 0.95, 0, 0.1, 1.9, 0.56, wood); const bays = Math.round(o.w / 1.6); for (let b = 1; b < bays; b++) box(g, -o.w / 2 + b * o.w / bays, 0.95, 0, 0.07, 1.86, 0.5, wood); for (let i = 0; i < 4; i++) { if (i < 3) for (let x = -o.w / 2 + 0.18; x < o.w / 2 - 0.16;) { const w = 0.07 + rnd() * 0.08, h = 0.32 + rnd() * 0.16; if (rnd() > 0.08) { const m = box(g, x + w / 2, 0.14 + i * 0.6 + h / 2, 0.06, w - 0.012, h, 0.3, bookC[Math.floor(rnd() * 7)], false); if (rnd() < 0.07) m.rotation.z = 0.2; } x += w; } box(g, 0, 0.1 + i * 0.6, 0, o.w - 0.1, 0.07, 0.54, wood); } box(g, 0, 1.94, 0, o.w + 0.12, 0.1, 0.68, 0x4a2d1e); box(g, 0, 2.0, 0, o.w + 0.04, 0.04, 0.6, metal(gold)); },
    secret(g, o) { build.bookcase(g, { ...o, w: o.w - 0.1 }); g.children.forEach(m => { m.position.z -= 0.0; }); const s = box(g, o.w / 2 - 0.02, 0.95, 0.27, 0.05, 1.8, 0.05, glow(0xffc46b, 1.1), false); s.castShadow = false; g.rotation.y += -0.07; },
    lamp(g) { cyl(g, 0, 0.06, 0, 0.2, 0.1, metal(0x7a5c30)); cyl(g, 0, 0.75, 0, 0.032, 1.35, metal(gold)); cyl(g, 0, 1.5, 0, 0.31, 0.36, glow(0xffd394, 0.95), 0.55); ball(g, 0, 1.7, 0, 0.045, 0.05, 0.045, metal(gold)); },
    plant(g, o) { const s = o.s ?? 1; cyl(g, 0, 0.22 * s, 0, 0.21 * s, 0.42 * s, 0x9a5a3c, 1.35); cyl(g, 0, 0.42 * s, 0, 0.3 * s, 0.06 * s, 0xb46d49); for (let j = 0; j < 9; j++) { const a = j * 2.4, r = 0.13 + (j % 3) * 0.08; const m = ball(g, Math.cos(a) * r * s, (0.72 + (j % 4) * 0.13) * s, Math.sin(a) * r * s, 0.09 * s, 0.36 * s, 0.14 * s, [0x4f8a52, 0x3a6d48, 0x67a05c][j % 3]); m.rotation.set(Math.sin(a) * 0.7, -a, -Math.cos(a) * 0.7); } },
    globe(g) { cyl(g, 0, 0.08, 0, 0.25, 0.08, wood); cyl(g, 0, 0.35, 0, 0.05, 0.55, trim); ball(g, 0, 0.86, 0, 0.34, 0.34, 0.34, 0x4d7f94); ball(g, 0.1, 0.94, 0.14, 0.22, 0.17, 0.2, 0xb79a5c); ball(g, -0.16, 0.76, 0.12, 0.16, 0.13, 0.17, 0x7f9a5c); const m = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.022, 8, 28), metal(gold)); m.position.y = 0.86; m.rotation.z = 0.4; g.add(m); },
    billiard(g, o) { box(g, 0, 0.78, 0, o.w, 0.26, o.d, 0x6a3f28); box(g, 0, 0.915, 0, o.w - 0.36, 0.03, o.d - 0.36, 0x2b7d5b); for (const s of [-1, 1]) { box(g, 0, 0.945, s * (o.d / 2 - 0.1), o.w, 0.08, 0.2, 0x7d4a2e); box(g, s * (o.w / 2 - 0.1), 0.945, 0, 0.2, 0.08, o.d, 0x7d4a2e); for (const k of [-1, 0, 1]) { cyl(g, k * (o.w / 2 - 0.17), 0.97, s * (o.d / 2 - 0.17), 0.1, 0.06, 0x14110f); } } for (const a of [-1, 1]) for (const b of [-1, 1]) { cyl(g, a * (o.w / 2 - 0.3), 0.34, b * (o.d / 2 - 0.3), 0.13, 0.66, trim, 1.3); } const C = [0xf1e8d0, 0xba4337, 0xd6a647, 0x314c8a, 0x7b3f74, 0x282428, 0xd9793a, 0x3a7a4a]; let n = 1; ball(g, 1.0, 1.0, 0.1, 0.07, 0.07, 0.07, C[0]); for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) ball(g, -0.5 - r * 0.13, 1.0, (k - r / 2) * 0.15, 0.07, 0.07, 0.07, C[n++ % 8]); cyl(g, 1.2, 1.0, 0.45, 0.018, 1.7, 0xe0c591).rotation.set(0, 0.35, Math.PI / 2); },
    cuerack(g) { box(g, 0, 0.75, 0, 1.3, 1.3, 0.1, 0x57361f); for (let i = 0; i < 5; i++) cyl(g, -0.45 + i * 0.22, 0.85, 0.1, 0.02, 1.4, 0xd9b67c); box(g, 0, 0.3, 0.1, 1.2, 0.08, 0.14, wood); box(g, 0, 1.2, 0.08, 1.2, 0.06, 0.08, wood); },
    fireplace(g, o) { box(g, 0, 0.7, 0, o.w, 1.4, 0.7, 0x8d8270); box(g, 0, 0.5, 0.33, 1.25, 0.86, 0.08, 0x17120f); box(g, 0, 1.42, 0.03, o.w + 0.2, 0.13, 0.9, cream); for (const s of [-1, 1]) box(g, s * 0.85, 0.65, 0.36, 0.26, 1.2, 0.1, 0xa59a84); for (let i = 0; i < 3; i++) cyl(g, 0, 0.2 + i * 0.07, 0.4, 0.06, 0.8, 0x4a2f20).rotation.set(0, i * 0.3 - 0.3, Math.PI / 2); for (let i = 0; i < 5; i++) ball(g, -0.3 + i * 0.15, 0.42 + (i % 2) * 0.09, 0.4, 0.09, 0.2, 0.07, glow(i % 2 ? 0xffb347 : 0xff7a2c, 2)); candle(g, -0.9, 1.49, 0); candle(g, 0.9, 1.49, 0); },
    safe(g) { box(g, 0, 0.5, 0, 0.74, 0.92, 0.7, metal(0x39434b)); box(g, 0, 0.5, 0.36, 0.6, 0.76, 0.03, metal(0x4c5962)); cyl(g, 0.05, 0.55, 0.4, 0.12, 0.05, metal(gold)).rotation.x = Math.PI / 2; },
    stairs(g, o) { const n = 9; for (let i = 0; i < n; i++) { const h = 0.16 * (i + 1), z = o.d / 2 - (i + 0.5) * o.d / n; box(g, 0, h / 2, z, o.w, h, o.d / n, 0x8a6246); box(g, 0, h + 0.012, z, o.w * 0.62, 0.025, o.d / n + 0.02, 0x7e3b36); cyl(g, o.w / 2 - 0.07, h + 0.3, z, 0.028, 0.6, cream); } const r = box(g, o.w / 2 - 0.07, 1.38, 0, 0.1, 0.09, o.d * 1.08, trim); r.rotation.x = Math.atan2(0.16 * n, o.d); cyl(g, o.w / 2 - 0.07, 0.5, o.d / 2 - 0.05, 0.08, 1, trim); ball(g, o.w / 2 - 0.07, 1.05, o.d / 2 - 0.05, 0.12, 0.12, 0.12, metal(gold)); const rope = cyl(g, 0, 0.72, o.d / 2 + 0.02, 0.03, o.w - 0.2, 0xe0b23c); rope.rotation.z = Math.PI / 2; },
    outline(g) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.85, map: canvas(368, 240, c => { c.strokeStyle = '#fbf6e6'; c.lineWidth = 8; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.arc(70, 120, 46, 0.45, 5.83); c.bezierCurveTo(130, 60, 100, 18, 140, 22); c.bezierCurveTo(165, 26, 160, 70, 190, 78); c.lineTo(330, 58); c.bezierCurveTo(352, 58, 350, 92, 330, 94); c.lineTo(240, 118); c.lineTo(332, 160); c.bezierCurveTo(350, 176, 334, 200, 314, 192); c.lineTo(196, 160); c.bezierCurveTo(170, 180, 160, 222, 132, 214); c.bezierCurveTo(116, 206, 132, 166, 111, 140); c.stroke(); }) })); m.position.y = 0.1; g.add(m); g.rotation.y = 0.5; },
    clock(g) { box(g, 0, 0.95, 0, 0.5, 1.9, 0.36, 0x57361f); box(g, 0, 0.1, 0, 0.62, 0.2, 0.45, trim); box(g, 0, 1.95, 0, 0.62, 0.16, 0.44, trim); box(g, 0, 0.8, 0.18, 0.28, 0.8, 0.03, mat(0x9fc0c4, { roughness: 0.1 })); ball(g, 0, 0.62, 0.21, 0.09, 0.09, 0.02, metal(gold)); cyl(g, 0, 1.55, 0.19, 0.19, 0.03, 0xf4ecd8).rotation.x = Math.PI / 2; box(g, -0.03, 1.6, 0.215, 0.02, 0.12, 0.01, 0x1a1512).rotation.z = 0.25; box(g, 0.045, 1.56, 0.215, 0.02, 0.09, 0.01, 0x1a1512).rotation.z = -1.4; },
    armour(g) { const m = metal(0x9aa5ad), d = metal(0x6d7880); box(g, 0, 0.08, 0, 0.56, 0.16, 0.56, trim); for (const s of [-1, 1]) { cyl(g, s * 0.12, 0.45, 0, 0.085, 0.6, d); ball(g, s * 0.12, 0.19, 0.05, 0.1, 0.06, 0.15, m); ball(g, s * 0.29, 1.12, 0, 0.13, 0.12, 0.13, m); cyl(g, s * 0.31, 0.88, 0.05, 0.065, 0.42, d); } ball(g, 0, 0.98, 0, 0.27, 0.3, 0.2, m); ball(g, 0, 1.48, 0, 0.22, 0.25, 0.22, m); box(g, 0, 1.48, 0.19, 0.28, 0.035, 0.06, 0x111418); ball(g, 0, 1.8, -0.05, 0.05, 0.17, 0.13, 0xa33b3b); cyl(g, 0.36, 0.95, 0.2, 0.022, 1.7, trim); cyl(g, 0.36, 1.86, 0.2, 0.06, 0.26, m, 0.02); },
    frontdoor(g) { for (const s of [-1, 1]) { box(g, s * 0.48, 0.78, 0, 0.9, 1.5, 0.12, 0x6b2f2a); for (const y of [0.42, 1.08]) box(g, s * 0.48, y, -0.065, 0.62, 0.44, 0.03, 0x84403a); ball(g, s * 0.1, 0.8, -0.1, 0.05, 0.05, 0.05, metal(gold)); } },
    stove(g, o) { box(g, 0, 0.55, 0, o.w, 1.0, o.d, metal(0x2f3437)); box(g, 0, 1.08, 0, o.w + 0.06, 0.07, o.d + 0.06, metal(0x1f2325)); for (let i = 0; i < 4; i++) { const x = -0.85 + i * 0.57; cyl(g, x, 1.13, 0, 0.2, 0.03, i === 1 ? glow(0xff7a2c, 1.2) : 0x15181a); } cyl(g, -0.85, 1.28, 0, 0.21, 0.28, metal(0xb5683f)); cyl(g, -0.85, 1.43, 0, 0.22, 0.03, metal(0x8c4f30)); ball(g, 0.3, 1.27, 0, 0.18, 0.15, 0.18, metal(0x4d6e84)); cyl(g, 1.05, 1.5, 0.3, 0.12, 0.9, metal(0x2f3437)); },
    barrel(g) { cyl(g, 0, 0.42, 0, 0.32, 0.8, 0x8a5a35); ball(g, 0, 0.42, 0, 0.37, 0.4, 0.37, 0x8a5a35); for (const y of [0.18, 0.66]) cyl(g, 0, y, 0, 0.365, 0.06, metal(0x4b4f52)); cyl(g, 0, 0.83, 0, 0.29, 0.03, 0xa9744a); },
    crate(g) { box(g, 0, 0.35, 0, 0.72, 0.66, 0.72, 0xa57a4a); for (const s of [-1, 1]) { box(g, s * 0.33, 0.35, 0, 0.1, 0.7, 0.76, 0x835c35); } for (let i = 0; i < 6; i++) ball(g, -0.2 + (i % 3) * 0.2, 0.72, -0.12 + Math.floor(i / 3) * 0.25, 0.11, 0.1, 0.11, i % 2 ? 0xd9793a : 0xc44a3a); },
    piano(g) { const k = mat(0x17181b, { roughness: 0.22 }); soft(g, 0, 0.86, -0.12, 2.25, 0.36, 2.1, k, 0.16); box(g, 0, 0.8, 1.08, 2.25, 0.16, 0.4, k); box(g, 0, 0.89, 1.1, 2.0, 0.03, 0.3, 0xf1ead8); for (let i = 0; i < 20; i++) if (i % 7 !== 2 && i % 7 !== 6) box(g, -0.92 + i * 0.097, 0.92, 1.03, 0.05, 0.04, 0.17, 0x111214, false); const lid = box(g, -0.45, 1.5, -0.2, 0.06, 1.35, 1.8, k); lid.rotation.z = 0.85; cyl(g, 0.45, 1.3, -0.3, 0.018, 0.6, metal(gold)); box(g, 0, 1.17, 0.72, 0.8, 0.3, 0.03, 0x2a2d31).rotation.x = -0.3; for (const [x, z] of [[-0.9, 0.9], [0.9, 0.9], [0, -0.9]]) cyl(g, x, 0.36, z, 0.08, 0.7, k, 1.3); },
    gramophone(g) { box(g, 0, 0.4, 0, 0.6, 0.78, 0.5, wood); cyl(g, 0, 0.81, 0, 0.2, 0.03, 0x15161a); cyl(g, -0.2, 0.95, -0.1, 0.03, 0.3, metal(gold)); const h = cyl(g, -0.05, 1.2, 0.02, 0.09, 0.5, metal(0xd0a552), 3.4); h.rotation.set(0.9, 0.3, -0.5); },
  };
  for (const o of FURNITURE) { const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.rot; manor.add(g); build[o.t](g, o); }

  // Room names, shown only in the whole-manor view
  const labels = new THREE.Group(); scene.add(labels);
  for (const r of ROOMS) {
    const t = canvas(512, 80, c => { c.font = 'bold 38px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f7e6bf'; c.shadowColor = '#000'; c.shadowBlur = 12; c.letterSpacing = '2px'; c.lineWidth = 7; c.strokeStyle = '#10191699'; c.strokeText(r.name.toUpperCase(), 256, 42); c.fillText(r.name.toUpperCase(), 256, 42); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.88).rotateX(-0.95), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); m.position.set((r.x1 + r.x2) / 2, 1.5, r.z2 - 1.5); m.renderOrder = 6; labels.add(m);
  }
  // Batch: thousands of small meshes become a few hundred instanced draws.
  manor.updateMatrixWorld(true);
  const groups = new Map();
  manor.traverse(m => { if (!m.isMesh || m.material.transparent || m.material.map) return; const k = m.geometry.uuid + m.material.uuid + m.castShadow; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); });
  let draws = 0;
  for (const list of groups.values()) { draws++; if (list.length < 2) continue; const a = list[0], b = new THREE.InstancedMesh(a.geometry, a.material, list.length); b.castShadow = a.castShadow; b.receiveShadow = true; list.forEach((m, i) => { b.setMatrixAt(i, m.matrixWorld); m.removeFromParent(); }); b.computeBoundingSphere(); manor.add(b); }

  // Light. Two shadowless fills, one moon with a baked shadow map, and a few warm lights that
  // move to the lamps nearest the camera, so the cost stays flat however many lamps there are.
  scene.background = new THREE.Color(0x0d1620); scene.fog = new THREE.Fog(0x0d1620, 60, 120);
  scene.add(new THREE.HemisphereLight(0xaec4ee, 0x6a5340, 1.35));
  const moon = new THREE.DirectionalLight(0xffe3bd, 1.9); moon.position.set(-17, 36, 15); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -30, right: 30, top: 27, bottom: -27, near: 1, far: 90 }); moon.shadow.normalBias = 0.05; moon.shadow.bias = -0.0003; scene.add(moon);
  const rim = new THREE.DirectionalLight(0x7fa6e6, 0.9); rim.position.set(12, 14, -25); scene.add(rim);
  const glowTex = canvas(128, 128, c => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,205,130,.75)'); r.addColorStop(0.4, 'rgba(255,175,90,.25)'); r.addColorStop(1, 'rgba(255,160,70,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); });
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }), LAMPS.length);
  const mm = new THREE.Matrix4(); LAMPS.forEach((l, i) => pool.setMatrixAt(i, mm.makeTranslation(l[0], 0.16 + i * 0.0006, l[2]))); pool.frustumCulled = false; scene.add(pool);
  const warm = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffb765, 0, 9, 1.6); l.userData = { at: null, k: 0 }; scene.add(l); return l; });
  function updateLights(x, z, dt, t) {
    const want = LAMPS.map((l, i) => [i, Math.hypot(l[0] - x, l[2] - z)]).sort((a, b) => a[1] - b[1]).slice(0, warm.length).map(a => a[0]);
    for (const l of warm) {
      const u = l.userData; if (u.at === null || (!want.includes(u.at) && u.k <= 0.02)) { const free = want.find(i => !warm.some(o => o.userData.at === i)); if (free !== undefined) { u.at = free; u.k = 0; l.position.set(...LAMPS[free]); l.position.y += 0.35; } }
      u.k += ((want.includes(u.at) ? 1 : 0) - u.k) * Math.min(1, dt * 5); l.intensity = u.k * (8 + Math.sin(t * 9 + u.at * 3) * 0.5 + Math.sin(t * 23 + u.at) * 0.3);
    }
  }
  return { manor, updateLights, labels, draws };
}

// Small physical props for evidence, merged into one mesh each.
const B = new THREE.BoxGeometry(1, 1, 1), S = new THREE.SphereGeometry(1, 14, 10), C = new THREE.CylinderGeometry(1, 1, 1, 18), T = new THREE.TorusGeometry(1, 0.16, 8, 20);
const PROPS = {
  paper: [[B, 0xf3e8cc, 0, 0.012, 0, 0.3, 0.015, 0.4, 0, 0.3], [B, 0xe6d6b0, 0.03, 0.026, 0.02, 0.28, 0.012, 0.38, 0, 0.05], ...[0, 1, 2, 3].map(i => [B, 0x6b5a48, 0.03, 0.036, -0.1 + i * 0.07, 0.2, 0.004, 0.012, 0, 0.05])],
  glass: [[C, 0xd2e3e4, 0, 0.02, 0, 0.09, 0.02, 0.09], [C, 0xd2e3e4, 0, 0.09, 0, 0.015, 0.14, 0.015], [S, 0xb9702e, 0, 0.22, 0, 0.1, 0.09, 0.1], [T, 0xe7f1f1, 0, 0.27, 0, 0.085, 0.085, 0.06, Math.PI / 2]],
  clock: [[B, 0x5b3826, 0, 0.05, 0, 0.42, 0.1, 0.2], [S, 0x6d4530, 0, 0.24, 0, 0.19, 0.2, 0.09], [C, 0xf4ecd8, 0, 0.25, 0.085, 0.13, 0.02, 0.13, Math.PI / 2], [B, 0x1a1512, 0, 0.29, 0.1, 0.016, 0.09, 0.01], [B, 0x1a1512, -0.03, 0.28, 0.1, 0.014, 0.08, 0.01, 0, 0, 0.6]],
  bookend: [[B, 0xc79a45, 0, 0.03, 0, 0.26, 0.05, 0.2], [B, 0xd9ad55, -0.1, 0.16, 0, 0.05, 0.26, 0.2], [S, 0xe3bd6a, 0.0, 0.13, 0, 0.09, 0.09, 0.07]],
  candlestick: [[C, 0xd3d8da, 0, 0.05, 0, 0.05, 0.42, 0.05, Math.PI / 2, 0, 0.6], [C, 0xc0c6c9, -0.12, 0.07, 0.18, 0.12, 0.03, 0.12, Math.PI / 2, 0, 0.6], [S, 0xe4e8ea, 0.02, 0.05, -0.04, 0.07, 0.06, 0.07]],
  knife: [[B, 0xdde2e4, 0.1, 0.03, 0, 0.3, 0.015, 0.06, 0, 0.4], [B, 0x4a2f22, -0.12, 0.035, 0.09, 0.18, 0.04, 0.05, 0, 0.4]],
  cord: [[T, 0xc9a04e, 0, 0.03, 0, 0.16, 0.16, 0.16, Math.PI / 2], [T, 0xb58c3e, 0.05, 0.05, 0.03, 0.13, 0.13, 0.16, Math.PI / 2], [S, 0xd9b45e, 0.21, 0.04, 0.03, 0.045, 0.04, 0.07]],
  magnifier: [[T, 0xd9b45e, 0, 0.04, 0, 0.15, 0.15, 0.12, Math.PI / 2], [C, 0xbfd9dd, 0, 0.035, 0, 0.14, 0.012, 0.14], [C, 0x4a2f22, 0.2, 0.04, 0.2, 0.025, 0.26, 0.025, Math.PI / 2, 0, -0.78]],
  shards: [0, 1, 2, 3, 4, 5].map(i => [B, i % 2 ? 0xe9eef0 : 0x6f93b5, Math.cos(i * 1.9) * 0.17, 0.02, Math.sin(i * 1.9) * 0.15, 0.07 + (i % 3) * 0.03, 0.025, 0.06, 0.1, i * 1.3, 0.15]),
  thread: [0, 1, 2, 3].map(i => [T, 0xd8d0c0, i * 0.05 - 0.07, 0.02, (i % 2) * 0.06, 0.09, 0.06, 0.05, Math.PI / 2, 0, i]),
  footprint: [[S, 0x2a1d17, 0, 0.004, -0.08, 0.08, 0.008, 0.13], [S, 0x2a1d17, 0, 0.004, 0.13, 0.06, 0.008, 0.07], [S, 0x2a1d17, 0.27, 0.004, -0.28, 0.08, 0.008, 0.13], [S, 0x2a1d17, 0.27, 0.004, -0.07, 0.06, 0.008, 0.07]],
};
const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), propGeo = {};
export function makeProp(kind) { const k = PROPS[kind] ? kind : 'paper'; propGeo[k] ||= merge(PROPS[k]); const m = new THREE.Mesh(propGeo[k], propMat); m.scale.setScalar(1.35); return m; }
export { PASSAGES };
