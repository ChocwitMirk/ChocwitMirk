// GLSL shared between the water shader and anything else that needs the wave field.
import { CONFIG } from '../config.js';

export const NUM_WAVES = CONFIG.waves.length;

export const waveCommon = /* glsl */ `
#define NUM_WAVES ${NUM_WAVES}
uniform vec4 uWaves[NUM_WAVES];   // dir.x, dir.z, steepness, wavelength
uniform float uTime;              // already multiplied by waveTimeScale
uniform float uWaveScale;
uniform float uLevel;
uniform sampler2D uHeightTex;
uniform vec4 uTerrainXform;       // minX, minZ, size, heightRange
uniform float uTerrainN;
uniform sampler2D uWakeTex;
uniform vec3 uWake;               // centreX, centreZ, size (m)

float terrainH(vec2 p) {
  vec2 uv = (p - uTerrainXform.xy) / uTerrainXform.z;
  uv = uv * (uTerrainN - 1.0) / uTerrainN + 0.5 / uTerrainN;
  return (texture2D(uHeightTex, uv).r * 2.0 - 1.0) * uTerrainXform.w;
}

float shoreAtten(vec2 p) {
  float d = uLevel - terrainH(p);
  return 0.15 + 0.85 * smoothstep(0.0, 7.0, d);
}

vec2 wakeUV(vec2 p) {
  return vec2((p.x - uWake.x) / uWake.z + 0.5, (uWake.y - p.y) / uWake.z + 0.5);
}

float wakeEdge(vec2 uv) {
  vec2 e = smoothstep(vec2(0.0), vec2(0.1), uv) * (1.0 - smoothstep(vec2(0.9), vec2(1.0), uv));
  return e.x * e.y;
}

// Sum of Gerstner waves. lod = local sample footprint in metres; short waves fade out
// where they would alias. Accumulates tangent/binormal for analytic normals.
vec3 gerstner(vec2 p, float atten, float lod, inout vec3 T, inout vec3 B) {
  vec3 disp = vec3(0.0);
  for (int i = 0; i < NUM_WAVES; i++) {
    vec4 w = uWaves[i];
    float L = w.w;
    float k = 6.2831853 / L;
    float c = sqrt(9.8 / k);
    vec2 d = w.xy;
    float s = w.z * uWaveScale * atten * (1.0 - smoothstep(L * 0.15, L * 0.6, lod));
    float a = s / k;
    float f = k * (dot(d, p) - c * uTime);
    float sf = sin(f), cf = cos(f);
    disp += vec3(d.x * a * cf, a * sf, d.y * a * cf);
    T += vec3(-d.x * d.x * s * sf, d.x * s * cf, -d.x * d.y * s * sf);
    B += vec3(-d.x * d.y * s * sf, d.y * s * cf, -d.y * d.y * s * sf);
  }
  return disp;
}
`;
