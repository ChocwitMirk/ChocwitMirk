import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { terrainHeight, riverNearest, landAt, cityMask, inland, DISTRICT } from './terrainShape.js';
import { clamp, fbm, lerp, smoothstep } from '../core/math.js';

/**
 * Heightfield terrain. One grid of heights drives three things so they always agree:
 * the rendered mesh, the height texture the water shader reads for depth/foam/shoaling,
 * and the CPU queries used by boat collision.
 */
export class Terrain {
  constructor(toon) {
    const { size, segments, heightRange } = CONFIG.world;
    this.size = size;
    this.N = segments + 1;
    this.min = -size / 2;
    this.cell = size / segments;
    this.range = heightRange;
    this.heights = new Float32Array(this.N * this.N);

    for (let j = 0; j < this.N; j++) {
      for (let i = 0; i < this.N; i++) {
        this.heights[j * this.N + i] = terrainHeight(this.min + i * this.cell, this.min + j * this.cell);
      }
    }

    this.mesh = this._buildMesh(toon);
    this.texture = this._buildTexture();
  }

  heightAt(x, z) {
    const fx = (x - this.min) / this.cell, fz = (z - this.min) / this.cell;
    if (fx < 0 || fz < 0 || fx >= this.N - 1 || fz >= this.N - 1) return terrainHeight(x, z);
    const i = Math.floor(fx), j = Math.floor(fz);
    const tx = fx - i, tz = fz - j;
    const N = this.N, H = this.heights;
    const a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }

  /** Horizontal gradient (dh/dx, dh/dz). */
  gradientAt(x, z, e = 1.5) {
    return {
      x: (this.heightAt(x + e, z) - this.heightAt(x - e, z)) / (2 * e),
      z: (this.heightAt(x, z + e) - this.heightAt(x, z - e)) / (2 * e),
    };
  }

  /** (minX, minZ, size, range) for shaders. */
  get shaderXform() {
    return new THREE.Vector4(this.min, this.min, this.size, this.range);
  }

  _buildMesh(toon) {
    const N = this.N;
    const pos = new Float32Array(N * N * 3);
    const col = new Float32Array(N * N * 3);
    const c = new THREE.Color();
    const wire = new Float32Array(N * N * 4);   // rgb = grid line colour, a unused
    const sandWet = new THREE.Color().setRGB(0.55, 0.36, 0.38, THREE.SRGBColorSpace);
    const sand = new THREE.Color().setRGB(0.98, 0.72, 0.62, THREE.SRGBColorSpace);
    const jungle = new THREE.Color().setRGB(0.04, 0.36, 0.33, THREE.SRGBColorSpace);
    const jungleDark = new THREE.Color().setRGB(0.07, 0.17, 0.3, THREE.SRGBColorSpace);
    const moss = new THREE.Color().setRGB(0.24, 0.5, 0.26, THREE.SRGBColorSpace);
    const paved = new THREE.Color().setRGB(0.07, 0.045, 0.14, THREE.SRGBColorSpace);
    const track = new THREE.Color().setRGB(0.93, 0.62, 0.5, THREE.SRGBColorSpace);
    const trackDark = new THREE.Color().setRGB(0.76, 0.45, 0.47, THREE.SRGBColorSpace);
    const rock = new THREE.Color().setRGB(0.38, 0.28, 0.48, THREE.SRGBColorSpace);

    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const k = j * N + i;
        const x = this.min + i * this.cell, z = this.min + j * this.cell;
        const h = this.heights[k];
        pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;

        let near0 = null;
        const g = this.gradientAt(x, z, this.cell);
        const slope = Math.hypot(g.x, g.z);
        const n = fbm(x * 0.03, z * 0.03, 2) * 0.5 + 0.5;
        if (h < 0.2) c.copy(sandWet).lerp(sand, smoothstep(-3, 0.2, h));
        else if (h < 1.6) c.copy(sand);
        else {
          c.copy(moss).lerp(jungle, smoothstep(1.6, 4, h));
          c.lerp(jungleDark, n * 0.7);
          if (h > 1.6 && h < 2.4) c.lerp(sand, 1 - smoothstep(1.6, 2.4, h));
        }
        c.lerp(rock, smoothstep(0.55, 1.1, slope) * (h > 0.5 ? 1 : 0.3));
        // packed dirt track across the land stretches
        if (h > 0 && h < 9) {
          const near = near0 ??= riverNearest(x, z), land = near.d < 20 ? landAt(near.s) : null;
          if (land && land.zone.style !== 'city') c.lerp(n > 0.5 ? track : trackDark, land.k * (1 - smoothstep(12, 19, near.d)));
        }
        if (h > -2 && DISTRICT) {
          c.lerp(paved, cityMask(x, z));
          const near = near0 ??= riverNearest(x, z), land = near.d < 27 ? landAt(near.s) : null;
          if (land && land.zone.style === 'city') c.lerp(paved, land.k);
        }
        c.multiplyScalar(0.15);                       // near-black ground; the wires carry the shape
        const paveK = DISTRICT ? cityMask(x, z) : 0, sandK = DISTRICT ? smoothstep(-12, 6, inland(x, z)) * (1 - paveK) : 1 - smoothstep(1.4, 3.2, h);
        const hi = smoothstep(4, 34, h), on = (1 - paveK) * smoothstep(-2.5, 0.3, h);
        // teal on the flats, violet up the hills, hot pink on the sand
        wire[k * 4] = on * lerp(lerp(0.02, 0.5, hi), 1.0, sandK);
        wire[k * 4 + 1] = on * lerp(lerp(0.75, 0.1, hi), 0.12, sandK);
        wire[k * 4 + 2] = on * lerp(lerp(0.62, 1.1, hi), 0.62, sandK);
        wire[k * 4 + 3] = 1;
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      }
    }
    const idx = new Uint32Array((N - 1) * (N - 1) * 6);
    let p = 0;
    for (let j = 0; j < N - 1; j++) {
      for (let i = 0; i < N - 1; i++) {
        const a = j * N + i, b = a + 1, cc = a + N, d = cc + 1;
        idx[p++] = a; idx[p++] = cc; idx[p++] = b;
        idx[p++] = b; idx[p++] = cc; idx[p++] = d;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aWire', new THREE.BufferAttribute(wire, 4));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon.gradient });
    // Tron-style wire grid drawn into the ground, 8 m squares
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aWire; varying vec3 vWire; varying vec3 vGround;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWire = aWire.rgb; vGround = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWire; varying vec3 vGround;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec2 g = vGround.xz / 8.0, fw = fwidth(g) + 1e-4, a = abs(fract(g - 0.5) - 0.5);
            vec2 l = 1.0 - smoothstep(vec2(0.0), fw * 1.2 + 0.008, a);
            float k = max(l.x, l.y) * (1.0 - smoothstep(0.25, 0.7, max(fw.x, fw.y)));
            totalEmissiveRadiance += vWire * (k * 0.85 + 0.012); }`);
    };
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'terrain';
    return mesh;
  }

  _buildTexture() {
    const N = this.N;
    const data = new Uint8Array(N * N * 4);
    for (let k = 0; k < N * N; k++) {
      const v = clamp((this.heights[k] + this.range) / (2 * this.range), 0, 1) * 255;
      data[k * 4] = v; data[k * 4 + 1] = v; data[k * 4 + 2] = v; data[k * 4 + 3] = 255;
    }
    const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }
}
