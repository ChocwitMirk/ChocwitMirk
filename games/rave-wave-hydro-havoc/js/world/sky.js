import * as THREE from 'three';
import { CONFIG } from '../config.js';

const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vDir = wp.xyz - cameraPosition;
  vec4 p = projectionMatrix * viewMatrix * wp;
  gl_Position = p.xyww;   // pinned to the far plane
}
`;

export const skyFragment = /* glsl */ `
uniform vec3 uSunDir;
uniform float uTime;
uniform float uBeat;
uniform vec3 uZenith, uUpper, uHorizon, uHorizonSun, uSunCore, uSunEdge, uCyan, uPink;
varying vec3 vDir;

float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
vec3 hsv2rgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}

void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  float sd = dot(d, uSunDir);
  vec2 hz = normalize(d.xz + 1e-5);
  float sunward = max(dot(hz, normalize(uSunDir.xz)), 0.0);

  // gradient
  vec3 hor = mix(uHorizon, uHorizonSun, pow(sunward, 4.0) * 0.85);
  vec3 col = mix(hor, uUpper, smoothstep(0.0, 0.28, y));
  col = mix(col, uZenith, smoothstep(0.25, 0.85, y));
  col = mix(col, uHorizon * 0.35, smoothstep(0.0, -0.25, y));

  // sun glow
  col += uHorizonSun * pow(max(sd, 0.0), 14.0) * 0.55;
  col += uSunEdge * 0.04 * pow(max(sd, 0.0), 80.0);

  // stars (fade near the horizon), slow twinkle
  float az = atan(d.x, d.z);
  vec2 sc = vec2(az * 140.0, asin(clamp(y, -1.0, 1.0)) * 140.0);
  vec2 cell = floor(sc);
  float r = h21(cell);
  vec2 f = fract(sc) - 0.5 - (vec2(h21(cell + 7.1), h21(cell + 3.3)) - 0.5) * 0.6;
  float star = step(0.985, r) * smoothstep(0.12, 0.0, length(f)) * (0.6 + 0.4 * sin(uTime * (1.0 + r * 3.0) + r * 40.0));
  col += vec3(0.8, 0.85, 1.0) * star * smoothstep(0.12, 0.45, y) * 1.4;

  // drifting aurora ribbons, slowly cycling hue (the world feels slightly wrong)
  float band = sin(az * 3.0 + uTime * 0.05 + sin(az * 7.0 - uTime * 0.11) * 0.6);
  float ay = 0.28 + band * 0.07;
  float aur = exp(-pow((y - ay) / 0.035, 2.0)) * (0.5 + 0.5 * sin(az * 23.0 + uTime * 0.4));
  col += hsv2rgb(vec3(fract(0.78 + az * 0.05 + uTime * 0.01), 0.7, 1.0)) * aur * (0.18 + uBeat * 0.35) * (1.0 - sunward * 0.7);

  // synthwave sun: striped disc sinking into the sea
  vec3 sr = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir));
  vec3 su = cross(uSunDir, sr);
  vec2 sp = vec2(dot(d, sr), dot(d, su)) / 0.12;
  float sl = length(sp);
  if (sd > 0.0 && sl < 1.0 && y > -0.002) {
    float v = sp.y * 0.5 + 0.5;          // 0 bottom .. 1 top
    vec3 sun = mix(uSunEdge, uSunCore, smoothstep(0.1, 0.95, v));
    float stripes = 1.0;
    if (v < 0.55) {
      float k = (0.55 - v) / 0.55;     // 0..1 downward
      float freq = 9.0;
      float s = fract(v * freq + uTime * 0.08);
      stripes = step(k * 0.62, s);
    }
    float edge = smoothstep(1.0, 0.96, sl);
    col = mix(col, sun, edge * stripes);
  }
  col += uSunEdge * 0.25 * exp(-max(sl - 1.0, 0.0) * 4.0) * step(0.0, sd) * smoothstep(-0.01, 0.02, y);

  // laser horizon line
  col += uCyan * exp(-abs(y) * 420.0) * (0.6 + uBeat * 1.4);
  col += uPink * exp(-abs(y) * 60.0) * 0.06;

  gl_FragColor = vec4(col, 1.0);
}
`;

export function createSky() {
  const P = CONFIG.palette;
  const uniforms = {
    uSunDir: { value: v3(CONFIG.sunDir) },
    uTime: { value: 0 },
    uBeat: { value: 0 },
    uZenith: { value: v3(P.zenith) },
    uUpper: { value: v3(P.upper) },
    uHorizon: { value: v3(P.horizon) },
    uHorizonSun: { value: v3(P.horizonSun) },
    uSunCore: { value: v3(P.sunCore) },
    uSunEdge: { value: v3(P.sunEdge) },
    uCyan: { value: v3(P.neonCyan) },
    uPink: { value: v3(P.neonPink) },
  };
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(4000, 48, 24),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.name = 'sky';
  return {
    mesh,
    uniforms,
    update(time, camera) {
      uniforms.uTime.value = time;
      mesh.position.copy(camera.position);
    },
  };
}
