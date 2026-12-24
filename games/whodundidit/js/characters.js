// Chibi people in the Chocwit Mirk style: oversized heads, black oval eyes, rounded bodies.
//
// Rig contract, so studio models can replace these later without touching the game:
//   makeCharacter(look) -> { g, rig, head, eyes, arms:[L,R], legs:[L,R], animate(dt, speed, opts) }
//   g      world position, y = floor      rig   turns to face +Z, bobs
//   arms / legs pivot at shoulder / hip and swing on X
// Each part is one merged mesh with vertex colours, so a person costs about 7 draw calls.
import * as THREE from '../three.module.js';

const personMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.25 });
const blobMat = new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0.38, depthWrite: false });
const blobGeo = new THREE.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2);

// parts: [geometry, colour, x, y, z, sx, sy, sz, rx, ry, rz]
export function merge(parts) {
  const pos = [], nor = [], col = [], idx = [], c = new THREE.Color(), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(); let base = 0;
  for (const [geo, colour, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0] of parts) {
    const g = geo.clone().applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    c.set(colour); const n = g.attributes.position.count;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b);
    if (g.index) for (const i of g.index.array) idx.push(i + base); else for (let i = 0; i < n; i++) idx.push(i + base);
    base += n; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.setIndex(idx);
  return out;
}
const ball = new THREE.SphereGeometry(1, 22, 16), cap = new THREE.CapsuleGeometry(1, 1, 5, 14), cyl = new THREE.CylinderGeometry(1, 1, 1, 24), ring = new THREE.TorusGeometry(1, 0.12, 8, 24);
const smile = new THREE.TorusGeometry(0.075, 0.013, 6, 12, Math.PI * 0.8).rotateZ(Math.PI * 1.1);
const dome = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const bodyGeo = new THREE.LatheGeometry([[0, 0], [0.3, 0], [0.335, 0.06], [0.33, 0.2], [0.27, 0.42], [0.18, 0.52], [0, 0.56]].map(p => new THREE.Vector2(...p)), 22);
const skirtGeo = new THREE.LatheGeometry([[0, 0], [0.4, 0], [0.415, 0.05], [0.3, 0.3], [0.24, 0.45], [0.17, 0.53], [0, 0.57]].map(p => new THREE.Vector2(...p)), 22);
bodyGeo.computeVertexNormals(); skirtGeo.computeVertexNormals();
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

function headParts(l) {
  const H = l.hairColor ?? 0x3a2a22, skin = l.skin ?? 0xe6c19a, p = [[ball, skin, 0, 0.4, 0, 0.45, 0.42, 0.42], [ball, shade(skin, 0.93), 0, 0.33, 0.415, 0.055, 0.045, 0.05], [ball, skin, -0.44, 0.37, 0, 0.07, 0.1, 0.07], [ball, skin, 0.44, 0.37, 0, 0.07, 0.1, 0.07]];
  p.push([ball, 0xd98f7a, -0.27, 0.26, 0.31, 0.065, 0.035, 0.03], [ball, 0xd98f7a, 0.27, 0.26, 0.31, 0.065, 0.035, 0.03]);
  p.push([cap, H, -0.17, 0.57, 0.36, 0.018, 0.075, 0.02, 0, 0, -1.4], [cap, H, 0.17, 0.57, 0.36, 0.018, 0.075, 0.02, 0, 0, 1.4]);
  if (l.extra !== 'moustache' && l.extra !== 'beard') p.push([smile, new THREE.Color(skin).multiplyScalar(0.42).getHex(), 0, 0.255, 0.392, 1, 1, 1, 0.3]);
  const back = (y = 0.44, k = 1) => p.push([ball, H, 0, y, -0.075, 0.475 * k, 0.43, 0.42]);
  switch (l.hair) {
    case 'side': back(); p.push([ball, H, 0.1, 0.72, 0.13, 0.32, 0.13, 0.25, 0, 0, -0.2]); break;
    case 'slick': back(0.46); p.push([ball, H, 0, 0.74, 0.06, 0.37, 0.12, 0.33, -0.12]); break;
    case 'bob': back(0.4, 1.06); p.push([ball, H, -0.41, 0.25, 0.04, 0.12, 0.24, 0.2], [ball, H, 0.41, 0.25, 0.04, 0.12, 0.24, 0.2], [ball, H, -0.14, 0.7, 0.2, 0.3, 0.14, 0.21, 0, 0, 0.3]); break;
    case 'bun': back(); p.push([ball, H, 0, 0.93, -0.12, 0.17, 0.16, 0.17], [ball, H, 0, 0.72, 0.13, 0.36, 0.12, 0.25]); break;
    case 'puff': p.push([ball, H, 0, 0.62, -0.14, 0.58, 0.46, 0.46], [ball, H, -0.37, 0.52, -0.05, 0.22, 0.28, 0.25], [ball, H, 0.37, 0.52, -0.05, 0.22, 0.28, 0.25], [ball, 0xd9b45e, 0.33, 0.74, 0.2, 0.07, 0.07, 0.05]); break;
    default: break;
  }
  const hat = l.hatColor ?? shade(l.coat, 0.75), band = l.band ?? 0xc9a261;
  switch (l.hat) {
    case 'fedora': p.push([cyl, hat, 0, 0.7, -0.03, 0.5, 0.035, 0.48, -0.16], [ball, hat, 0, 0.83, -0.05, 0.39, 0.25, 0.37], [cyl, band, 0, 0.745, -0.03, 0.395, 0.07, 0.375, -0.12], [ball, shade(hat, 0.8), 0, 1.04, -0.05, 0.1, 0.05, 0.24]); break;
    case 'bowler': p.push([cyl, 0x22252b, 0, 0.7, -0.02, 0.5, 0.035, 0.49, -0.1], [ball, 0x22252b, 0, 0.8, -0.05, 0.39, 0.32, 0.38], [cyl, 0x4a4f59, 0, 0.75, -0.03, 0.398, 0.06, 0.388, -0.1]); break;
    case 'cloche': p.push([dome, hat, 0, 0.5, -0.05, 0.51, 0.46, 0.48, -0.18], [ring, band, 0, 0.56, -0.05, 0.49, 0.46, 0.5, Math.PI / 2 - 0.18], [ball, band, 0.42, 0.62, 0.12, 0.1, 0.1, 0.06]); break;
    case 'chef': p.push([cyl, 0xf4efe4, 0, 0.8, -0.05, 0.36, 0.2, 0.35], [ball, 0xf4efe4, 0, 1.0, -0.05, 0.42, 0.19, 0.4], [ball, 0xf4efe4, -0.2, 1.02, 0.1, 0.22, 0.17, 0.2], [ball, 0xf4efe4, 0.2, 1.04, 0.06, 0.22, 0.17, 0.2]); break;
    case 'straw': p.push([cyl, 0xd9b86f, 0, 0.71, -0.04, 0.66, 0.03, 0.62, -0.14], [ball, 0xd9b86f, 0, 0.8, -0.07, 0.39, 0.24, 0.37], [cyl, 0x6d8f5a, 0, 0.77, -0.06, 0.4, 0.06, 0.38, -0.14]); break;
    case 'captain': p.push([cyl, 0xf0ece0, 0, 0.83, -0.05, 0.46, 0.12, 0.44, -0.1], [cyl, 0x1f2b44, 0, 0.74, -0.03, 0.42, 0.1, 0.4, -0.1], [ball, 0x15181f, 0, 0.7, 0.32, 0.3, 0.03, 0.18, 0.25], [ball, 0xd9b45e, 0, 0.77, 0.37, 0.06, 0.06, 0.03]); break;
    default: break;
  }
  if (l.extra === 'glasses') p.push([ring, 0x2b2622, -0.165, 0.4, 0.405, 0.115, 0.12, 0.1], [ring, 0x2b2622, 0.165, 0.4, 0.405, 0.115, 0.12, 0.1], [cap, 0x2b2622, 0, 0.41, 0.43, 0.012, 0.025, 0.012, 0, 0, Math.PI / 2]);
  if (l.extra === 'moustache') p.push([ball, H, -0.09, 0.245, 0.4, 0.11, 0.04, 0.05, 0, 0, 0.35], [ball, H, 0.09, 0.245, 0.4, 0.11, 0.04, 0.05, 0, 0, -0.35]);
  if (l.extra === 'beard') p.push([ball, H, 0, 0.15, 0.2, 0.33, 0.2, 0.24], [ball, H, -0.09, 0.25, 0.4, 0.1, 0.04, 0.05, 0, 0, 0.3], [ball, H, 0.09, 0.25, 0.4, 0.1, 0.04, 0.05, 0, 0, -0.3]);
  return p;
}
export function makeCharacter(look) {
  const l = { coat: 0xb48e59, ...look }, dark = shade(l.coat, 0.72), skin = l.skin ?? 0xe6c19a;
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const blob = new THREE.Mesh(blobGeo, blobMat); blob.position.y = 0.145; blob.renderOrder = 1; g.add(blob);
  const mesh = (parts, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(merge(parts), personMat); o.userData.own = true; o.position.set(x, y, z); parent.add(o); return o; };
  const body = [[l.skirt ? skirtGeo : bodyGeo, l.coat, 0, 0.26, 0, 1, 1, 0.86]];
  if (l.extra === 'apron') body.push([ball, 0xf4efe4, 0, 0.44, 0.13, 0.24, 0.23, 0.18], [ball, 0xf4efe4, 0, 0.6, 0.12, 0.13, 0.12, 0.13]);
  else if (!l.skirt) body.push([ball, 0xf1e6cf, 0, 0.67, 0.115, 0.1, 0.11, 0.1], [ball, 0x8a3434, 0, 0.62, 0.195, 0.035, 0.09, 0.03], [ball, dark, -0.11, 0.62, 0.13, 0.06, 0.15, 0.09, 0, 0, 0.35], [ball, dark, 0.11, 0.62, 0.13, 0.06, 0.15, 0.09, 0, 0, -0.35], [ball, 0xd9b45e, 0, 0.45, 0.283, 0.022, 0.022, 0.015], [ball, 0xd9b45e, 0, 0.35, 0.288, 0.022, 0.022, 0.015]);
  else body.push([ring, 0xf0e2c4, 0, 0.3, 0, 0.4, 0.35, 0.3, Math.PI / 2]);
  if (l.belt) body.push([cyl, 0x5a3b28, 0, 0.47, 0, 0.325, 0.06, 0.28], [ball, 0xd9b45e, 0, 0.47, 0.28, 0.045, 0.04, 0.02]);
  if (l.extra === 'pearls') for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36; body.push([ball, 0xf6efe0, Math.sin(a) * 0.17, 0.72 - Math.cos(a) * 0.06, Math.cos(a) * 0.17, 0.028, 0.028, 0.028]); }
  mesh(body, rig);
  const head = new THREE.Group(); head.position.y = 0.74; rig.add(head); mesh(headParts(l), head);
  const eyes = new THREE.Group(); eyes.position.set(0, 0.4, 0); head.add(eyes);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(ball, eyeMat); e.position.set(s * 0.165, 0, 0.375); e.scale.set(0.052, 0.082, 0.035); e.rotation.y = s * 0.35; eyes.add(e); }
  const arms = [-1, 1].map(s => mesh([[cap, l.coat, s * 0.035, -0.12, 0, 0.082, 0.14, 0.085, 0, 0, s * 0.22], [cyl, dark, s * 0.072, -0.235, 0, 0.09, 0.05, 0.09, 0, 0, s * 0.22], [ball, skin, s * 0.09, -0.31, 0.01, 0.085, 0.085, 0.085]], rig, s * 0.235, 0.7, 0));
  const legs = [-1, 1].map(s => mesh([[cap, l.trousers ?? 0x2f3338, 0, -0.08, 0, 0.09, 0.08, 0.095], [ball, 0x231d1b, 0, -0.215, 0.05, 0.11, 0.075, 0.165]], rig, s * 0.13, 0.3, 0));
  const me = { g, rig, head, eyes, arms, legs, t: Math.random() * 9, walk: 0, amt: 0, blink: 1 + Math.random() * 4, look };
  me.animate = (dt, speed, { talking = false } = {}) => {
    me.t += dt; const want = Math.min(1, speed / 3.2); me.amt += (want - me.amt) * Math.min(1, dt * 11); me.walk += dt * (5 + speed * 1.75);
    const s = Math.sin(me.walk), k = me.amt, breathe = Math.sin(me.t * 1.9), run = Math.max(0, speed - 4) / 2;
    legs[0].rotation.x = s * 0.85 * k; legs[1].rotation.x = -s * 0.85 * k;
    arms[0].rotation.x = -s * (0.7 + run * 0.4) * k + breathe * 0.03; arms[1].rotation.x = s * (0.7 + run * 0.4) * k + breathe * 0.03 - (talking ? 0.55 + Math.sin(me.t * 6) * 0.3 : 0);
    rig.position.y = 0.02 + Math.abs(Math.cos(me.walk)) * 0.06 * k; rig.rotation.x = (0.05 + run * 0.1) * k; rig.rotation.z = s * 0.045 * k;
    rig.scale.set(1 - breathe * 0.006, 1 + breathe * 0.011, 1 - breathe * 0.006);
    head.rotation.z = -s * 0.05 * k + Math.sin(me.t * 0.7) * 0.025; head.rotation.x = talking ? Math.sin(me.t * 8) * 0.05 : 0;
    me.blink -= dt; eyes.scale.y = me.blink < 0.12 ? 0.12 : 1; if (me.blink < 0) me.blink = 2 + Math.random() * 4;
  };
  me.animate(0, 0); return me;
}
// Detective outfits, by tint number.
export const DETECTIVES = [
  { coat: 0xc09a5f, hat: 'fedora', hatColor: 0x7a5b3a, band: 0x2c2620, hair: 'side', hairColor: 0x4a3326, skin: 0xeac7a0, belt: true },
  { coat: 0x5d5a86, hat: 'bowler', hair: 'side', hairColor: 0x1f1a1a, skin: 0x9a6844, extra: 'moustache', belt: true },
  { coat: 0xb8574a, hat: 'cloche', hatColor: 0x7c332f, hair: 'bob', hairColor: 0xb06a34, skin: 0xf3d3b6, belt: true },
  { coat: 0x3f7f80, hat: 'fedora', hatColor: 0x23494d, band: 0xe0c079, hair: 'slick', hairColor: 0xcfc8b8, skin: 0xe2b48c, extra: 'beard', belt: true },
  { coat: 0x6f8a4a, hat: 'straw', hair: 'puff', hairColor: 0x2a1c18, skin: 0x96603f, belt: true },
  { coat: 0xd3c7b0, hat: 'fedora', hatColor: 0x8c4a5c, band: 0xf0e2c4, hair: 'bun', hairColor: 0x3a2622, skin: 0xd9a57c, belt: true },
];
