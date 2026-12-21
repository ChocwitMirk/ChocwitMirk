import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { terrainHeight } from './terrainShape.js';
import { clamp, fbm, smoothstep } from '../core/math.js';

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
    const sandWet = new THREE.Color().setRGB(0.55, 0.36, 0.38, THREE.SRGBColorSpace);
    const sand = new THREE.Color().setRGB(0.98, 0.72, 0.62, THREE.SRGBColorSpace);
    const jungle = new THREE.Color().setRGB(0.04, 0.36, 0.33, THREE.SRGBColorSpace);
    const jungleDark = new THREE.Color().setRGB(0.07, 0.17, 0.3, THREE.SRGBColorSpace);
    const moss = new THREE.Color().setRGB(0.24, 0.5, 0.26, THREE.SRGBColorSpace);
    const rock = new THREE.Color().setRGB(0.38, 0.28, 0.48, THREE.SRGBColorSpace);

    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const k = j * N + i;
        const x = this.min + i * this.cell, z = this.min + j * this.cell;
        const h = this.heights[k];
        pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;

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
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon.gradient });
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
