import * as THREE from 'three';

const vert = /* glsl */ `
attribute vec3 aColor;
attribute float aSize;
attribute float aAlpha;
uniform float uScale;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(aSize * uScale / max(-mv.z, 0.1), 320.0);
  vColor = aColor;
  vAlpha = aAlpha;
}
`;

const frag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = dot(c, c);
  if (r > 1.0) discard;
  float soft = (1.0 - r);
  soft *= soft;
  // top-lit droplet: brighter on top, lilac in shadow, with a little cyan rim from the sky
  float light = 0.7 + 0.35 * (-c.y);
  vec3 col = vColor * light * vec3(0.92, 0.9, 1.0) + vec3(0.05, 0.18, 0.25) * smoothstep(0.3, 1.0, r);
  gl_FragColor = vec4(col, soft * vAlpha);
}
`;

/**
 * CPU-simulated pool of spray droplets and mist drawn as soft points.
 * Emitters (rooster tail, bow spray, drift fans, landing bursts) live in BoatFX.
 */
export class SprayParticles {
  constructor(max = 4000, waterHeight) {
    this.max = max;
    this.waterHeight = waterHeight;
    this.count = 0;
    this.p = new Float32Array(max * 3);
    this.v = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.size0 = new Float32Array(max);
    this.grow = new Float32Array(max);
    this.alpha0 = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.floor = new Float32Array(max);
    this.col = new Float32Array(max * 3);

    const geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.sizeAttr = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    this.alphaAttr = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.posAttr);
    geo.setAttribute('aColor', this.colAttr);
    geo.setAttribute('aSize', this.sizeAttr);
    geo.setAttribute('aAlpha', this.alphaAttr);
    geo.setDrawRange(0, 0);
    this.uniforms = { uScale: { value: 600 } };
    this.points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
      })
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  setMax(n) {
    this.limit = Math.min(n, this.max);
  }

  /** Emit one particle. color is linear RGB array. */
  emit(x, y, z, vx, vy, vz, size, life, alpha = 0.9, color = WHITE, grow = 1.5, drag = 0.6) {
    const lim = this.limit || this.max;
    let i;
    if (this.count < lim) i = this.count++;
    else i = (Math.random() * lim) | 0; // recycle a random live particle when full
    const i3 = i * 3;
    this.p[i3] = x; this.p[i3 + 1] = y; this.p[i3 + 2] = z;
    this.v[i3] = vx; this.v[i3 + 1] = vy; this.v[i3 + 2] = vz;
    this.life[i] = life; this.maxLife[i] = life;
    this.size0[i] = size; this.grow[i] = grow; this.alpha0[i] = alpha; this.drag[i] = drag;
    this.floor[i] = y - 0.6;
    this.col[i3] = color[0]; this.col[i3 + 1] = color[1]; this.col[i3 + 2] = color[2];
  }

  update(dt, camera, viewportHeight) {
    this.uniforms.uScale.value = viewportHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const P = this.p, V = this.v;
    let i = 0;
    while (i < this.count) {
      this.life[i] -= dt;
      const i3 = i * 3;
      if (this.life[i] <= 0 || (V[i3 + 1] < 0 && P[i3 + 1] < this.floor[i])) {
        this._kill(i);
        continue;
      }
      const d = Math.exp(-this.drag[i] * dt);
      V[i3] *= d; V[i3 + 2] *= d;
      V[i3 + 1] = V[i3 + 1] * d - 9.8 * dt * (this.drag[i] > 2 ? 0.15 : 1);
      P[i3] += V[i3] * dt; P[i3 + 1] += V[i3 + 1] * dt; P[i3 + 2] += V[i3 + 2] * dt;
      i++;
    }
    const pa = this.posAttr.array, ca = this.colAttr.array, sa = this.sizeAttr.array, aa = this.alphaAttr.array;
    for (let k = 0; k < this.count; k++) {
      const k3 = k * 3;
      const t = 1 - this.life[k] / this.maxLife[k];
      pa[k3] = P[k3]; pa[k3 + 1] = P[k3 + 1]; pa[k3 + 2] = P[k3 + 2];
      ca[k3] = this.col[k3]; ca[k3 + 1] = this.col[k3 + 1]; ca[k3 + 2] = this.col[k3 + 2];
      sa[k] = this.size0[k] * (1 + t * this.grow[k]);
      aa[k] = this.alpha0[k] * Math.min(1, (1 - t) * 1.6) * Math.min(1, t * 12 + 0.3);
    }
    this.points.geometry.setDrawRange(0, this.count);
    this.posAttr.needsUpdate = this.colAttr.needsUpdate = this.sizeAttr.needsUpdate = this.alphaAttr.needsUpdate = true;
  }

  _kill(i) {
    const last = --this.count;
    if (i === last) return;
    const i3 = i * 3, l3 = last * 3;
    for (let c = 0; c < 3; c++) {
      this.p[i3 + c] = this.p[l3 + c];
      this.v[i3 + c] = this.v[l3 + c];
      this.col[i3 + c] = this.col[l3 + c];
    }
    this.life[i] = this.life[last]; this.maxLife[i] = this.maxLife[last];
    this.size0[i] = this.size0[last]; this.grow[i] = this.grow[last];
    this.alpha0[i] = this.alpha0[last]; this.drag[i] = this.drag[last]; this.floor[i] = this.floor[last];
  }
}

export const WHITE = [0.95, 0.97, 1.0];
export const MIST = [0.85, 0.8, 1.0];
