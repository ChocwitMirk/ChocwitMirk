// A true mirror for flat water, wet stone and polished boards: the scene is drawn once more from below the surface.
import { THREE, U } from './world.js';
const up = new THREE.Vector3(), tgt = new THREE.Vector3(); let RT = null; const mc = new THREE.PerspectiveCamera();
export function reflect(g, hide = [], scale = .5) {
  const c = g.cam, rn = g.lens.rn, w = Math.max(256, innerWidth * scale | 0), h = Math.max(144, innerHeight * scale | 0); RT ||= new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); if (RT.width !== w || RT.height !== h) RT.setSize(w, h);
  mc.fov = c.fov; mc.aspect = c.aspect; mc.near = c.near; mc.far = c.far; mc.updateProjectionMatrix(); c.updateMatrixWorld(); mc.position.copy(c.position); mc.position.y *= -1; c.getWorldDirection(tgt); tgt.y *= -1; tgt.add(mc.position); up.set(0, 1, 0).applyQuaternion(c.quaternion); up.x *= -1; up.z *= -1; mc.up.copy(up); mc.lookAt(tgt); mc.updateMatrixWorld(); U.uMirPV.value.multiplyMatrices(mc.projectionMatrix, mc.matrixWorldInverse);
  const was = hide.map(o => o.visible), hands = g.hands.root.visible, on = U.uMirOn.value, sh = rn.shadowMap.autoUpdate; hide.forEach(o => { o.visible = false; }); g.hands.root.visible = false; U.uMirOn.value = 0; U.uMir.value = null; rn.shadowMap.autoUpdate = false; rn.setRenderTarget(RT); rn.clear(); rn.render(g.scene, mc); rn.shadowMap.autoUpdate = sh; hide.forEach((o, i) => { o.visible = was[i]; }); g.hands.root.visible = hands; U.uMirOn.value = on; U.uMir.value = RT.texture; return RT.texture;
}
