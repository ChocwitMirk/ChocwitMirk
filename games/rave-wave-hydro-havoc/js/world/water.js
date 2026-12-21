import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { waterVertex, waterFragment } from '../shaders/waterShader.js';
import { createWaterNoiseTexture } from './noiseTexture.js';

const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

/**
 * Camera-following water surface. The grid is dense in the middle and stretches toward
 * the horizon; vertices are displaced by Gerstner waves + boat wakes, and every pixel
 * re-evaluates the wave normals analytically so lighting never looks faceted.
 */
export class Water {
  constructor({ terrain, wakeBuffer, reflection }) {
    this.level = CONFIG.waterLevel;
    this.reflection = reflection;
    this.wakeBuffer = wakeBuffer;
    this.noise = createWaterNoiseTexture(256);
    this.snap = 0;

    const P = CONFIG.palette;
    this.uniforms = {
      uWaves: { value: CONFIG.waves.map((w) => new THREE.Vector4(w.dir[0], w.dir[1], w.s, w.L)) },
      uTime: { value: 0 },
      uRealTime: { value: 0 },
      uWaveScale: { value: 1 },
      uLevel: { value: this.level },
      uHeightTex: { value: terrain.texture },
      uTerrainXform: { value: terrain.shaderXform },
      uTerrainN: { value: terrain.N },
      uWakeTex: { value: wakeBuffer.texture },
      uWake: { value: new THREE.Vector3(0, 0, wakeBuffer.size) },
      uWakeTexel: { value: 1 / wakeBuffer.res },
      uReflTex: { value: reflection.target.texture },
      uTexMatrix: { value: reflection.textureMatrix },
      uReflEnabled: { value: 1 },
      uNoiseTex: { value: this.noise },
      uSunDir: { value: v3(CONFIG.sunDir) },
      uSunColor: { value: new THREE.Vector3(1.0, 0.62, 0.42) },
      uDeep: { value: v3(P.waterDeep) },
      uMid: { value: v3(P.waterMid) },
      uShallow: { value: v3(P.waterShallow) },
      uSand: { value: v3(P.sand) },
      uFoamColor: { value: v3(P.foam) },
      uFogColor: { value: v3(P.fog) },
      uFogSunColor: { value: v3(P.horizonSun) },
      uFogDensity: { value: CONFIG.fogDensity },
      uHorizon: { value: v3(P.horizon) },
      uUpper: { value: v3(P.upper) },
    };

    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
    });

    const { geometry, snap } = Water.buildGrid(256, 1700, 100);
    this.snap = snap;
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'water';
    this.mesh.renderOrder = -1;
  }

  /**
   * Square grid whose spacing grows cubically from the centre.
   * x(u) = sign(u)·(L|u| + (R−L)|u|³), u∈[−1,1]. Each vertex stores its local spacing,
   * which the vertex shader uses to fade out waves too short for the mesh to carry.
   */
  static buildGrid(seg, R, L) {
    const n = seg + 1;
    const map = (u) => Math.sign(u) * (L * Math.abs(u) + (R - L) * Math.abs(u) ** 3);
    const dmap = (u) => (L + 3 * (R - L) * u * u) * (2 / seg);
    const pos = new Float32Array(n * n * 3);
    const spc = new Float32Array(n * n);
    for (let j = 0; j < n; j++) {
      const v = (j / seg) * 2 - 1;
      for (let i = 0; i < n; i++) {
        const u = (i / seg) * 2 - 1;
        const k = j * n + i;
        pos[k * 3] = map(u);
        pos[k * 3 + 1] = 0;
        pos[k * 3 + 2] = map(v);
        spc[k] = Math.max(dmap(u), dmap(v));
      }
    }
    const idx = new Uint32Array(seg * seg * 6);
    let p = 0;
    for (let j = 0; j < seg; j++) {
      for (let i = 0; i < seg; i++) {
        const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
        idx[p++] = a; idx[p++] = c; idx[p++] = b;
        idx[p++] = b; idx[p++] = c; idx[p++] = d;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSpacing', new THREE.BufferAttribute(spc, 1));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    return { geometry: geo, snap: dmap(0) };
  }

  update(time, camera) {
    this.uniforms.uTime.value = time * CONFIG.waveTimeScale;
    this.uniforms.uRealTime.value = time;
    const s = this.snap;
    this.mesh.position.set(Math.round(camera.position.x / s) * s, this.level, Math.round(camera.position.z / s) * s);
    const wb = this.wakeBuffer;
    this.uniforms.uWake.value.set(wb.center.x, wb.center.y, wb.size);
    this.uniforms.uReflEnabled.value = this.reflection.enabled ? 1 : 0;
  }
}
