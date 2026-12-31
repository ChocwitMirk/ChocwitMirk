import { waveCommon } from './common.js';

export const waterVertex = /* glsl */ `
${waveCommon}
attribute float aSpacing;
varying vec3 vWorldPos;
varying vec2 vGrid;
varying float vCrest;

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec2 p = wp.xz;
  vec3 T = vec3(1.0, 0.0, 0.0);
  vec3 B = vec3(0.0, 0.0, 1.0);
  float atten = shoreAtten(p);
  vec3 d = gerstner(p, atten, aSpacing, T, B);

  vec2 wuv = wakeUV(p);
  float wh = texture2D(uWakeTex, clamp(wuv, 0.0, 1.0)).g * wakeEdge(wuv);

  wp.xyz += d;
  wp.y += wh;
  vGrid = p;
  vWorldPos = wp.xyz;
  vCrest = d.y / max(0.0001, 1.15 * uWaveScale * atten);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const waterFragment = /* glsl */ `
${waveCommon}
uniform sampler2D uReflTex;
uniform mat4 uTexMatrix;
uniform float uReflEnabled;
uniform sampler2D uNoiseTex;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uShallow;
uniform vec3 uSand;
uniform vec3 uFoamColor;
uniform vec3 uFogColor;
uniform vec3 uFogSunColor;
uniform float uFogDensity;
uniform vec3 uHorizon;
uniform vec3 uUpper;
uniform float uWakeTexel;
uniform float uRealTime;

varying vec3 vWorldPos;
varying vec2 vGrid;
varying float vCrest;

vec3 skyFallback(vec3 r) {
  float h = clamp(r.y, 0.0, 1.0);
  vec3 c = mix(uHorizon, uUpper, smoothstep(0.0, 0.35, h));
  float sd = max(dot(r, uSunDir), 0.0);
  return c + uFogSunColor * pow(sd, 6.0) * 0.6;
}

vec3 hsv2rgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}

void main() {
  vec2 p = vGrid;
  vec3 wp = vWorldPos;
  vec3 toCam = cameraPosition - wp;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  float t = uRealTime;

  // ---------- macro surface: analytic Gerstner normal per pixel ----------
  float floorH = terrainH(wp.xz);
  float atten = 0.15 + 0.85 * smoothstep(0.0, 7.0, uLevel - floorH);
  float fw = length(fwidth(p));
  vec3 T = vec3(1.0, 0.0, 0.0);
  vec3 B = vec3(0.0, 0.0, 1.0);
  gerstner(p, atten, fw * 1.5, T, B);
  vec3 N = normalize(cross(B, T));
  float jac = T.x * B.z - T.z * B.x;   // < 1 where crests pinch together

  // ---------- micro ripples: three scrolling layers of a tiling gradient map ----------
  float nearF = 1.0 - smoothstep(25.0, 140.0, dist);
  float midF = 1.0 - smoothstep(80.0, 700.0, dist);
  vec4 n1 = texture2D(uNoiseTex, wp.xz * 0.021 + vec2(t * 0.011, t * 0.007));
  vec4 n2 = texture2D(uNoiseTex, wp.xz * 0.067 + vec2(-t * 0.019, t * 0.023));
  vec4 n3 = texture2D(uNoiseTex, wp.xz * 0.23 + vec2(t * 0.05, -t * 0.041));
  vec2 dn = (n1.xy * 2.0 - 1.0) * 0.55 * (0.4 + 0.6 * midF)
          + (n2.xy * 2.0 - 1.0) * 0.38 * midF
          + (n3.xy * 2.0 - 1.0) * 0.26 * nearF;

  // ---------- boat wakes & ripples from the wake buffer ----------
  vec2 wuv = wakeUV(wp.xz);
  float we = wakeEdge(wuv);
  vec2 cuv = clamp(wuv, 0.0, 1.0);
  vec4 wk = texture2D(uWakeTex, cuv) * we;
  float e = uWakeTexel;
  float hx = texture2D(uWakeTex, cuv + vec2(e, 0.0)).g - texture2D(uWakeTex, cuv - vec2(e, 0.0)).g;
  float hz = texture2D(uWakeTex, cuv + vec2(0.0, e)).g - texture2D(uWakeTex, cuv - vec2(0.0, e)).g;
  vec2 wgrad = vec2(hx, -hz) / (2.0 * e * uWake.z) * we;
  float turb = clamp(wk.b, 0.0, 2.0);

  N = normalize(vec3(N.x - wgrad.x * 1.2 - dn.x * (0.32 + turb * 0.9),
                     N.y,
                     N.z - wgrad.y * 1.2 - dn.y * (0.32 + turb * 0.9)));

  float NdV = max(dot(N, V), 0.0);
  float fresnel = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);
  fresnel = clamp(fresnel * 1.15 + 0.03, 0.0, 1.0);

  // ---------- reflection ----------
  vec3 R = reflect(-V, N);
  vec3 refl;
  if (uReflEnabled > 0.5) {
    vec4 rc = uTexMatrix * vec4(wp.x, uLevel, wp.z, 1.0);
    vec2 ruv = rc.xy / rc.w;
    ruv += N.xz * 0.055 * (0.35 + 0.65 * smoothstep(0.0, 60.0, dist) ) * vec2(1.0, 0.6);
    refl = texture2D(uReflTex, clamp(ruv, 0.002, 0.998)).rgb;
    refl = mix(refl, skyFallback(R), smoothstep(0.0, -0.08, R.y) * 0.5);
  } else {
    refl = skyFallback(R);
  }

  // ---------- body colour: depth absorption, fake refraction of the sandy floor ----------
  float depth = max(wp.y - floorH, 0.0);
  float dd = 1.0 - exp(-depth * 0.16);
  vec3 body = mix(uShallow, uMid, smoothstep(0.0, 0.5, dd));
  body = mix(body, uDeep, smoothstep(0.45, 1.0, dd));

  vec2 fp = wp.xz + N.xz * min(depth, 6.0) * 0.6;   // refraction offset
  float c1 = texture2D(uNoiseTex, fp * 0.045 + vec2(t * 0.021, t * 0.013)).b;
  float c2 = texture2D(uNoiseTex, fp * 0.058 - vec2(t * 0.017, -t * 0.024)).b;
  float caustic = pow(1.0 - abs(c1 - c2), 9.0);
  vec3 floorCol = uSand * (0.45 + 1.1 * caustic);
  // ancient circuitry glowing on the lagoon floor in patches
  float mask = smoothstep(0.55, 0.75, texture2D(uNoiseTex, wp.xz * 0.0021).b);
  vec2 g = abs(fract(fp / 9.0) - 0.5);
  float grid = smoothstep(0.47, 0.5, max(g.x, g.y));
  vec3 neon = hsv2rgb(vec3(fract(0.52 + 0.08 * sin(t * 0.3 + wp.x * 0.01)), 0.8, 1.0));
  floorCol += neon * grid * mask * (0.5 + 0.5 * sin(t * 1.3 + wp.z * 0.05)) * 0.9;
  float floorVis = exp(-depth * 0.5);
  body = mix(body, floorCol, floorVis * 0.88);

  float sunDiff = max(dot(N, uSunDir), 0.0);
  body *= 0.75 + 0.35 * smoothstep(0.05, 0.35, sunDiff);

  // light scattering through the backs of tall crests
  float crest = clamp(vCrest * 0.5 + 0.5, 0.0, 1.0);
  float sss = pow(clamp(dot(-V, uSunDir) * 0.5 + 0.5 + 0.0, 0.0, 1.0), 2.5);
  body += uShallow * 1.4 * sss * smoothstep(0.55, 1.0, crest) * 0.65;
  body += uShallow * 0.35 * smoothstep(0.6, 1.0, crest);

  // ---------- specular: long glittering path toward the low sun ----------
  vec3 H = normalize(V + uSunDir);
  float NdH = max(dot(N, H), 0.0);
  // glints are kept bright enough to sparkle through bloom, not to white out the screen
  float spec = pow(NdH, 1400.0) * 14.0 + pow(NdH, 180.0) * 0.9 + pow(NdH, 24.0) * 0.05;
  spec *= 0.35 + 0.65 * smoothstep(0.0, 0.25, sunDiff);

  // ---------- foam ----------
  float pat1 = texture2D(uNoiseTex, wp.xz * 0.085 + N.xz * 0.25 + vec2(t * 0.012, 0.0)).a;
  float pat2 = texture2D(uNoiseTex, wp.xz * 0.21 - vec2(t * 0.02, t * 0.01)).a;
  float pattern = pat1 * 0.6 + pat2 * 0.4;
  float crestFoam = smoothstep(0.62, 0.28, jac) * 0.9;
  float shore = 1.0 - smoothstep(0.0, 1.4, depth);
  float shoreBands = (1.0 - smoothstep(0.0, 3.6, depth)) * (0.5 + 0.5 * sin(depth * 4.5 - t * 2.1 + pattern * 3.0));
  float foamAmt = crestFoam + shore * 1.2 + shoreBands * 0.55 + wk.r * 0.65;
  float foam = smoothstep(0.42, 0.6, foamAmt * (0.3 + pattern));
  foam = max(foam, smoothstep(1.3, 2.2, foamAmt) * (0.6 + 0.4 * pattern));
  foam *= 1.0 - smoothstep(350.0, 900.0, dist) * 0.6;
  vec3 foamLit = uFoamColor * (0.62 + 0.45 * smoothstep(0.0, 0.4, sunDiff)) + uFogSunColor * 0.08;

  // ---------- combine ----------
  vec3 col = mix(body, refl, fresnel);
  col += uSunColor * spec * (1.0 - foam);
  // thin-film shimmer at grazing angles: subtle psychedelic sheen
  vec3 irid = hsv2rgb(vec3(fract(NdV * 1.6 + t * 0.03 + pattern * 0.15), 0.6, 1.0));
  col += irid * pow(1.0 - NdV, 3.0) * 0.07 * (1.0 - foam);
  col = mix(col, foamLit, foam);

  // ---------- energy grid riding the swell (Geometry Wars style); wakes light it up
  vec2 gg = vGrid / 10.0, gw = fwidth(gg) + 1e-4, ga = abs(fract(gg - 0.5) - 0.5);
  vec2 gl = 1.0 - smoothstep(vec2(0.0), gw * 1.1 + 0.005, ga);
  float gk = max(gl.x, gl.y) * (1.0 - smoothstep(0.2, 0.6, max(gw.x, gw.y))) * smoothstep(0.3, 2.0, depth);
  col += vec3(0.03, 0.42, 0.75) * gk * (0.42 + crest * 0.35 + min(wk.r + abs(wk.g) * 2.0, 1.5) * 1.2);

  // ---------- fog matched to the sky horizon ----------
  float fogF = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
  vec2 vd = normalize(-toCam.xz + 1e-5);
  float sunward = pow(max(dot(vd, normalize(uSunDir.xz)), 0.0), 5.0);
  vec3 fogC = mix(uFogColor, uFogSunColor, sunward * 0.3);
  col = mix(col, fogC, fogF);

  gl_FragColor = vec4(min(col, vec3(6.0)), 1.0);
}
`;
