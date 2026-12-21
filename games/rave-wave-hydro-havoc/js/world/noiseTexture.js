import * as THREE from 'three';
import { rng } from '../core/math.js';

/**
 * Seamlessly tiling multi-purpose texture, generated once at startup.
 *  RG: gradient of a ripple heightfield (micro normals)
 *  B : smooth height (caustics, masks)
 *  A : cellular "bubble" pattern (foam break-up)
 */
export function createWaterNoiseTexture(size = 256) {
  const rand = rng(1337);
  const waves = [];
  for (let i = 0; i < 44; i++) {
    let kx, ky;
    do {
      kx = Math.round((rand() * 2 - 1) * 18);
      ky = Math.round((rand() * 2 - 1) * 18);
    } while (kx === 0 && ky === 0);
    const kl = Math.hypot(kx, ky);
    waves.push({ kx, ky, amp: 1 / Math.pow(kl, 1.35), ph: rand() * Math.PI * 2 });
  }

  // cellular points on a wrapped 8x8 grid
  const C = 8;
  const pts = [];
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) pts.push([(i + rand()) / C, (j + rand()) / C]);

  const hgt = new Float32Array(size * size);
  const gx = new Float32Array(size * size);
  const gy = new Float32Array(size * size);
  const cell = new Float32Array(size * size);
  let hMin = Infinity, hMax = -Infinity, gMax = 0;
  const TAU = Math.PI * 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      let h = 0, dx = 0, dy = 0;
      for (const w of waves) {
        const f = TAU * (w.kx * u + w.ky * v) + w.ph;
        h += w.amp * Math.sin(f);
        dx += w.amp * w.kx * Math.cos(f);
        dy += w.amp * w.ky * Math.cos(f);
      }
      const k = y * size + x;
      hgt[k] = h; gx[k] = dx; gy[k] = dy;
      hMin = Math.min(hMin, h); hMax = Math.max(hMax, h);
      gMax = Math.max(gMax, Math.abs(dx), Math.abs(dy));

      // F2 - F1 cellular distance, wrapped
      let f1 = 9, f2 = 9;
      const ci = Math.floor(u * C), cj = Math.floor(v * C);
      for (let oj = -1; oj <= 1; oj++) {
        for (let oi = -1; oi <= 1; oi++) {
          const ii = (ci + oi + C) % C, jj = (cj + oj + C) % C;
          const p = pts[jj * C + ii];
          // unwrap the neighbour point next to (u,v)
          const px = p[0] + (ci + oi - ii) / C;
          const py = p[1] + (cj + oj - jj) / C;
          const d = Math.hypot(px - u, py - v);
          if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
        }
      }
      cell[k] = (f2 - f1) * C;
    }
  }

  const data = new Uint8Array(size * size * 4);
  for (let k = 0; k < size * size; k++) {
    data[k * 4] = (gx[k] / gMax) * 127.5 + 127.5;
    data[k * 4 + 1] = (gy[k] / gMax) * 127.5 + 127.5;
    data[k * 4 + 2] = ((hgt[k] - hMin) / (hMax - hMin)) * 255;
    // bubbles: bright cell interiors, dark membranes
    data[k * 4 + 3] = Math.min(1, Math.pow(Math.min(cell[k], 1), 0.6)) * 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
