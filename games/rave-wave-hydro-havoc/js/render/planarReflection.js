import * as THREE from 'three';

/**
 * Mirror camera + oblique near-plane clipping (same maths as three's Reflector),
 * rendering the scene reflected about the mean water plane into an HDR target.
 * The water shader distorts the lookup by the per-pixel normal.
 */
export class PlanarReflection {
  constructor(level = 0) {
    this.level = level;
    this.scale = 0.5;
    this.enabled = true;
    this.clipBias = 0.02;
    this.camera = new THREE.PerspectiveCamera();
    this.camera.layers.enableAll();
    this.camera.layers.disable(2); // layer 2 = never reflected (e.g. water, HUD helpers)
    this.textureMatrix = new THREE.Matrix4();
    this.target = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
    this.target.texture.generateMipmaps = false;

    this._plane = new THREE.Plane();
    this._normal = new THREE.Vector3(0, 1, 0);
    this._reflPos = new THREE.Vector3();
    this._camPos = new THREE.Vector3();
    this._rot = new THREE.Matrix4();
    this._look = new THREE.Vector3();
    this._view = new THREE.Vector3();
    this._target = new THREE.Vector3();
    this._clip = new THREE.Vector4();
    this._q = new THREE.Vector4();
  }

  setSize(w, h) {
    this.target.setSize(Math.max(16, Math.floor(w * this.scale)), Math.max(16, Math.floor(h * this.scale)));
  }

  render(renderer, scene, camera, hide = []) {
    if (!this.enabled) return;
    const n = this._normal;
    this._reflPos.set(camera.position.x, this.level, camera.position.z);
    this._camPos.setFromMatrixPosition(camera.matrixWorld);
    const view = this._view.subVectors(this._reflPos, this._camPos);
    if (view.dot(n) > 0) return; // camera under water

    view.reflect(n).negate().add(this._reflPos);
    this._rot.extractRotation(camera.matrixWorld);
    this._look.set(0, 0, -1).applyMatrix4(this._rot).add(this._camPos);
    const tgt = this._target.subVectors(this._reflPos, this._look);
    tgt.reflect(n).negate().add(this._reflPos);

    const vc = this.camera;
    vc.position.copy(view);
    vc.up.set(0, 1, 0).applyMatrix4(this._rot).reflect(n);
    vc.lookAt(tgt);
    vc.near = camera.near;
    vc.far = camera.far;
    vc.updateMatrixWorld();
    vc.projectionMatrix.copy(camera.projectionMatrix);

    this.textureMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.textureMatrix.multiply(vc.projectionMatrix);
    this.textureMatrix.multiply(vc.matrixWorldInverse);

    // oblique clip plane so nothing below the water ends up in the reflection
    this._plane.setFromNormalAndCoplanarPoint(n, this._reflPos);
    this._plane.applyMatrix4(vc.matrixWorldInverse);
    const clip = this._clip.set(this._plane.normal.x, this._plane.normal.y, this._plane.normal.z, this._plane.constant);
    const pm = vc.projectionMatrix.elements;
    const q = this._q;
    q.x = (Math.sign(clip.x) + pm[8]) / pm[0];
    q.y = (Math.sign(clip.y) + pm[9]) / pm[5];
    q.z = -1.0;
    q.w = (1.0 + pm[10]) / pm[14];
    clip.multiplyScalar(2.0 / clip.dot(q));
    pm[2] = clip.x;
    pm[6] = clip.y;
    pm[10] = clip.z + 1.0 - this.clipBias;
    pm[14] = clip.w;

    const vis = hide.map((o) => o.visible);
    hide.forEach((o) => (o.visible = false));
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, vc);
    renderer.setRenderTarget(prev);
    hide.forEach((o, i) => (o.visible = vis[i]));
  }
}
