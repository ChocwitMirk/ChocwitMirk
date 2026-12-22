// CPU mirror of the GPU Gerstner wave function. The water shader (shaders/waterShader.js)
// evaluates the exact same sum, so boats float on precisely what is rendered.
import { CONFIG } from '../config.js';
import { smoothstep } from '../core/math.js';

const G = 9.8;
const TAU = Math.PI * 2;

export class WaveField {
  /** @param {(x:number,z:number)=>number} floorHeight terrain height query used for shoaling */
  constructor(floorHeight) {
    this.floorHeight = floorHeight;
    this.level = CONFIG.waterLevel;
    this.scale = 1;
    this.waves = CONFIG.waves.map((w) => {
      const k = TAU / w.L;
      return { dx: w.dir[0], dz: w.dir[1], s: w.s, L: w.L, k, c: Math.sqrt(G / k) };
    });
    this._d = { x: 0, y: 0, z: 0 };
  }

  /** Waves shrink over shallow floors (same curve as the shader). */
  shoreAtten(x, z) {
    const depth = this.level - this.floorHeight(x, z);
    return 0.15 + 0.85 * smoothstep(0, 7, depth);
  }

  /** Lagrangian displacement of the surface point that started at (px,pz). */
  displacement(px, pz, t, atten, out = this._d) {
    let x = 0, y = 0, z = 0;
    const tt = t * CONFIG.waveTimeScale;
    for (const w of this.waves) {
      const s = w.s * this.scale * atten;
      const a = s / w.k;
      const f = w.k * (w.dx * px + w.dz * pz - w.c * tt);
      const cf = Math.cos(f);
      x += w.dx * a * cf;
      y += a * Math.sin(f);
      z += w.dz * a * cf;
    }
    out.x = x; out.y = y; out.z = z;
    return out;
  }

  /** Surface height at world (x,z). Inverts the horizontal displacement iteratively. */
  heightAt(x, z, t) {
    const atten = this.shoreAtten(x, z);
    let px = x, pz = z;
    const d = this._d;
    for (let i = 0; i < 3; i++) {
      this.displacement(px, pz, t, atten, d);
      px = x - d.x;
      pz = z - d.z;
    }
    this.displacement(px, pz, t, atten, d);
    return this.level + d.y;
  }
}
