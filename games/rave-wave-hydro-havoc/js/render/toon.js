import * as THREE from 'three';
import { CONFIG } from '../config.js';

/** Shared cel-shading resources: 4-step light ramp, outline material factory, neon materials. */
export function createToonKit() {
  const steps = new Uint8Array([70, 140, 205, 255]);
  const gradient = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;

  const fog = CONFIG.palette.fog;
  const outlineCache = new Map();

  const kit = {
    gradient,

    mat(hex, opts = {}) {
      // a trace of self-light keeps bodies readable now that the lamps are low
      const color = new THREE.Color(hex);
      return new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: 0.035, gradientMap: gradient, ...opts });
    },

    /** HDR emissive colour (values above 1 bloom). */
    neon(rgb, opts = {}) {
      const c = new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]);
      return new THREE.MeshBasicMaterial({ color: c, toneMapped: true, ...opts });
    },

    outlineMaterial(thickness = 0.03, hex = 0x12041f) {
      const key = thickness + ':' + hex;
      if (outlineCache.has(key)) return outlineCache.get(key);
      const m = new THREE.ShaderMaterial({
        uniforms: {
          uThickness: { value: thickness },
          uColor: { value: new THREE.Color(hex) },
          uFogColor: { value: new THREE.Vector3(...fog) },
          uFogDensity: { value: CONFIG.fogDensity },
        },
        vertexShader: /* glsl */ `
          uniform float uThickness;
          varying float vDepth;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position + normal * uThickness, 1.0);
            vDepth = -mv.z;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform vec3 uFogColor;
          uniform float uFogDensity;
          varying float vDepth;
          void main() {
            float f = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
            gl_FragColor = vec4(mix(uColor, uFogColor, f), 1.0);
          }`,
        side: THREE.BackSide,
      });
      outlineCache.set(key, m);
      return m;
    },

    /** Inverted-hull outline added as a child of the mesh. */
    outline(mesh, thickness = 0.03, hex = 0x12041f) {
      const o = new THREE.Mesh(mesh.geometry, kit.outlineMaterial(thickness, hex));
      o.name = 'outline';
      o.raycast = () => {};
      mesh.add(o);
      return o;
    },
  };
  return kit;
}
