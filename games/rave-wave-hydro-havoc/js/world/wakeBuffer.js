import * as THREE from 'three';

const additive = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendEquationAlpha: THREE.AddEquation,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneFactor,
};

export const wakeRibbonVertex = /* glsl */ `
attribute vec4 aData;   // across(-1..1), amplitude, age(s), kind (0 arm, 1 centre)
varying vec4 vData;
varying vec2 vW;
void main() {
  vData = aData;
  vW = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const wakeRibbonFragment = /* glsl */ `
varying vec4 vData;
varying vec2 vW;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}
void main() {
  float a = clamp(vData.x, -1.0, 1.0);
  float amp = vData.y;
  float age = vData.z;
  float prof = 0.5 + 0.5 * cos(3.14159265 * a);
  float n = vnoise(vW * 0.7) * 0.6 + vnoise(vW * 2.1 + age) * 0.4;
  if (vData.w < 0.5) {
    // Kelvin arm: a travelling crest with a trough on its inner side
    float h = amp * (prof * 0.6 - 0.2 * (1.0 - prof) * step(a, 0.0));
    // bright breaking line on the crest that lingers, so the V reads from the chase camera
    float crestLine = smoothstep(0.3, 0.9, prof);
    float foam = amp * crestLine * exp(-age * 0.17) * (0.55 + 0.9 * n) * 1.8;
    gl_FragColor = vec4(foam, h, amp * prof * 0.25 * exp(-age * 0.4), 0.0);
  } else {
    // churned whitewater straight behind the hull
    // dense right behind the prop, then tearing apart into streaks and patches
    float breakup = smoothstep(0.2 + min(age * 0.12, 0.45), 0.85, n);
    float foam = amp * prof * (exp(-age * 1.3) * 1.0 + exp(-age * 0.45) * breakup * 0.55);
    float h = amp * (prof * (0.18 * n - 0.1));
    float turb = amp * prof * exp(-age * 0.22) * 1.2;
    gl_FragColor = vec4(foam, h, turb, 0.0);
  }
}
`;

const rippleVertex = /* glsl */ `
attribute vec4 aRipple;   // cx, cz, age, strength
attribute vec2 aRipple2;  // speed, life
varying vec2 vLocal;
varying vec4 vR;
varying vec2 vR2;
void main() {
  vR = aRipple; vR2 = aRipple2;
  float radius = max(1.5, aRipple.z * aRipple2.x + 3.0);
  vLocal = position.xy * radius;
  vec3 p = vec3(aRipple.x + position.x * radius, 0.0, aRipple.y + position.y * radius);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const rippleFragment = /* glsl */ `
varying vec2 vLocal;
varying vec4 vR;
varying vec2 vR2;
void main() {
  float age = vR.z, strength = vR.w, speed = vR2.x, life = vR2.y;
  if (age < 0.0 || age > life) discard;
  float fade = (1.0 - age / life);
  fade *= fade;
  float r = length(vLocal);
  float rr = age * speed;
  float d = r - rr;
  float w = 1.4 + age * 0.9;
  float env = exp(-(d * d) / (w * w));
  float h = strength * fade * env * sin(d * 2.2 + 1.2) * 0.6;
  float splash = strength * exp(-age * 2.5) * (1.0 - smoothstep(0.0, 2.0 + rr * 0.7, r));
  float foamRing = strength * fade * env * 0.45;
  gl_FragColor = vec4(splash * 1.6 + foamRing, h, splash + env * fade * strength * 0.5, 0.0);
}
`;

/**
 * Top-down accumulation buffer for everything that disturbs the water surface:
 * boat wakes (ribbons) and ripple rings. Cleared and redrawn every frame.
 * R = foam, G = height offset (m), B = turbulence.
 */
export class WakeBuffer {
  constructor(res = 512, size = 260) {
    this.res = res;
    this.size = size;
    this.center = new THREE.Vector2();
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 1, 400);
    this.camera.up.set(0, 0, -1);
    this.target = new THREE.WebGLRenderTarget(res, res, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    this.target.texture.generateMipmaps = false;

    this.ribbonMaterial = new THREE.ShaderMaterial({
      vertexShader: wakeRibbonVertex,
      fragmentShader: wakeRibbonFragment,
      side: THREE.DoubleSide,
      ...additive,
    });

    // ripple rings (instanced quads)
    this.maxRipples = 64;
    const base = new THREE.PlaneGeometry(2, 2);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.setAttribute('position', base.getAttribute('position'));
    this.rippleA = new THREE.InstancedBufferAttribute(new Float32Array(this.maxRipples * 4), 4);
    this.rippleB = new THREE.InstancedBufferAttribute(new Float32Array(this.maxRipples * 2), 2);
    this.rippleA.setUsage(THREE.DynamicDrawUsage);
    this.rippleB.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aRipple', this.rippleA);
    geo.setAttribute('aRipple2', this.rippleB);
    geo.instanceCount = 0;
    this.rippleMesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({ vertexShader: rippleVertex, fragmentShader: rippleFragment, side: THREE.DoubleSide, ...additive })
    );
    this.rippleMesh.frustumCulled = false;
    this.scene.add(this.rippleMesh);
    this.ripples = [];
  }

  get texture() {
    return this.target.texture;
  }

  addTrail(mesh) {
    mesh.material = this.ribbonMaterial;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  /** speed in m/s of the ring front, life in seconds. */
  addRipple(x, z, strength = 0.5, speed = 5, life = 3) {
    if (this.ripples.length >= this.maxRipples) this.ripples.shift();
    this.ripples.push({ x, z, age: 0, strength, speed, life });
  }

  update(dt, focusX, focusZ) {
    const texel = this.size / this.res;
    this.center.set(Math.round(focusX / texel) * texel, Math.round(focusZ / texel) * texel);
    this.camera.position.set(this.center.x, 200, this.center.y);
    this.camera.lookAt(this.center.x, 0, this.center.y);
    this.camera.updateMatrixWorld();

    this.ripples = this.ripples.filter((r) => (r.age += dt) < r.life);
    const A = this.rippleA.array, B = this.rippleB.array;
    this.ripples.forEach((r, i) => {
      A[i * 4] = r.x; A[i * 4 + 1] = r.z; A[i * 4 + 2] = r.age; A[i * 4 + 3] = r.strength;
      B[i * 2] = r.speed; B[i * 2 + 1] = r.life;
    });
    this.rippleMesh.geometry.instanceCount = this.ripples.length;
    this.rippleA.needsUpdate = true;
    this.rippleB.needsUpdate = true;
  }

  render(renderer) {
    const prev = renderer.getRenderTarget();
    const prevClear = renderer.getClearColor(new THREE.Color());
    const prevAlpha = renderer.getClearAlpha();
    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, false, false);
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(prev);
    renderer.setClearColor(prevClear, prevAlpha);
  }
}
