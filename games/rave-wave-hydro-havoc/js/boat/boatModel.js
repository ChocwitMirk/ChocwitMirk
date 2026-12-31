import * as THREE from 'three';
import { CONFIG } from '../config.js';

const P = CONFIG.palette;

/** Smooth body lofted through rounded cross-sections: [z, half width, half height, centre y]. */
function loft(sections, seg = 18) {
  const zs = sections.map((s) => s[0]);
  const curve = (k) => {
    const pts = sections.map((s) => new THREE.Vector2(s[0], s[k]));
    return (z) => {
      let i = 0;
      while (i < zs.length - 2 && z > zs[i + 1]) i++;
      const t = Math.min(1, Math.max(0, (z - zs[i]) / (zs[i + 1] - zs[i])));
      const e = t * t * (3 - 2 * t);
      return pts[i].y + (pts[i + 1].y - pts[i].y) * e;
    };
  };
  const w = curve(1), h = curve(2), y = curve(3);
  const rings = 40, pos = [], idx = [];
  for (let j = 0; j <= rings; j++) {
    const z = zs[0] + (zs[zs.length - 1] - zs[0]) * (j / rings);
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      // squared-off ellipse reads as moulded bodywork
      const q = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.75);
      pos.push(q(c) * w(z), y(z) + q(s) * h(z), z);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg;
    idx.push(a, b, c, b, d, c);
  }
  // end caps
  for (const [ring, flip] of [[0, true], [rings, false]]) {
    const z = ring ? zs[zs.length - 1] : zs[0], mid = pos.length / 3;
    pos.push(0, y(z), z);
    for (let i = 0; i < seg; i++) {
      const a = ring * seg + i, b = ring * seg + (i + 1) % seg;
      if (flip) idx.push(mid, b, a); else idx.push(mid, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Flat side panel from a [z, y] outline, `t` metres thick. */
function panel(pts, t) {
  const s = new THREE.Shape();
  pts.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 });
  g.translate(0, 0, -t / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

function decalTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ff3df2';
  g.beginPath(); g.moveTo(0, 226); g.lineTo(800, 226); g.lineTo(780, 246); g.lineTo(0, 246); g.fill();
  g.textBaseline = 'middle';
  g.fillStyle = '#f4f0ff'; g.strokeStyle = '#16052a';
  g.font = 'italic 900 120px "Racing Sans One", Impact, sans-serif';
  g.lineWidth = 16;
  g.strokeText('RAVE WAVE', 30, 130, 640); g.fillText('RAVE WAVE', 30, 130, 640);
  g.beginPath(); g.arc(880, 125, 112, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#16052a'; g.textAlign = 'center';
  g.font = 'italic 900 160px "Racing Sans One", Impact, sans-serif';
  g.fillText('07', 874, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * "Viper-07" hover bike: slim like a motorcycle. Narrow fairing, a front fork and rear swingarm
 * that each carry an in-line hover pod where a wheel would be, twin jets tucked under the tail, a rider tucked over the bars and the gun turret on the tail.
 * Nose points down local +Z. Returns handles for animation.
 */
export function createBoatModel(toon) {
  const root = new THREE.Group();
  root.name = 'bike';
  root.rotation.order = 'YXZ';
  const body = new THREE.Group();
  root.add(body);

  const green = toon.mat(0x39ff7a);
  const greenDeep = toon.mat(0x16c25a);
  const purple = toon.mat(0x6a22e8);
  const violetDark = toon.mat(0x2a0b4f);
  const black = toon.mat(0x120720);
  const chrome = toon.mat(0xd8d4ee);
  const cyanNeon = toon.neon(P.neonCyan);
  const pinkNeon = toon.neon(P.neonPink);

  const add = (parent, geo, mat, x = 0, y = 0, z = 0, line = 0.02) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (line) toon.outline(m, line);
    parent.add(m);
    return m;
  };
  /** Round bar between two points. */
  const bar = (parent, a, b, r, mat, line = 0.012) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const m = add(parent, new THREE.CapsuleGeometry(r, d.length(), 4, 10), mat, 0, 0, 0, line);
    m.position.copy(A).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };

  // ---- bodywork: dark belly, bright top fairing with a tank hump and a pointed nose
  add(body, loft([[-1.35, 0.1, 0.1, 0.24], [-0.8, 0.17, 0.2, 0.14], [0.5, 0.18, 0.24, 0.08], [1.05, 0.12, 0.16, 0.16], [1.35, 0.05, 0.06, 0.26]]), violetDark);
  add(body, loft([[-0.1, 0.12, 0.12, 0.44], [0.35, 0.2, 0.24, 0.52], [0.9, 0.2, 0.24, 0.52], [1.45, 0.16, 0.17, 0.44], [2.05, 0.03, 0.03, 0.3]]), green);
  // seat and kicked-up tail
  add(body, loft([[-1.95, 0.05, 0.05, 0.74], [-1.4, 0.13, 0.1, 0.56], [-0.6, 0.15, 0.11, 0.42], [0.05, 0.12, 0.11, 0.44]]), purple);

  // side panels with the wordmark and number
  const outline = [[-0.95, 0.4], [-0.2, 0.32], [0.6, 0.5], [1.35, 0.4], [0.95, -0.02], [-0.75, -0.1]];
  const decalMat = new THREE.MeshToonMaterial({ map: decalTexture(), gradientMap: toon.gradient, transparent: true, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const s of [-1, 1]) {
    add(body, panel(outline, 0.05), greenDeep, s * 0.2, 0, 0);
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.31), decalMat);
    d.position.set(s * 0.256, 0.12, 0.12);
    d.rotation.y = s * Math.PI / 2;
    body.add(d);
    const strip = [[-0.85, -0.14], [-0.2, -0.13], [0.95, -0.06], [1.35, 0.3], [1.95, 0.3]].map(([z, y]) => new THREE.Vector3(s * (0.235 - Math.max(0, z - 0.9) * 0.18), y, z));
    body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strip), 40, 0.028, 6), cyanNeon));
  }

  // ---- in-line hover pods where a motorcycle's wheels would be
  const jetDisc = new THREE.CircleGeometry(0.2, 24).rotateX(Math.PI / 2);
  const jetRing = new THREE.TorusGeometry(0.2, 0.035, 8, 28).rotateX(Math.PI / 2);
  const pod = (parent, z, len) => {
    const g = new THREE.Group(); g.position.set(0, -0.2, z); parent.add(g);
    add(g, loft([[-len, 0.03, 0.05, 0.08], [-len * 0.6, 0.12, 0.13, 0], [len * 0.5, 0.12, 0.13, 0], [len, 0.03, 0.04, 0.1]], 14), purple);
    const r = new THREE.Mesh(jetRing, cyanNeon); r.position.y = -0.13; r.scale.set(0.62, 1, len * 2.4); g.add(r);
    const d = new THREE.Mesh(jetDisc, toon.neon([0.25, 1.5, 2.0])); d.position.y = -0.135; d.scale.set(0.58, 1, len * 2.3); g.add(d);
    return g;
  };
  // front end steers with the bars: raked fork, pod, mudguard blade
  const fork = new THREE.Group();
  fork.position.set(0, 0.4, 1.3);
  body.add(fork);
  for (const s of [-1, 1]) {
    bar(fork, [s * 0.15, 0.12, -0.1], [s * 0.15, -0.52, 0.42], 0.035, chrome);
    bar(fork, [s * 0.15, 0.12, -0.1], [s * 0.15, -0.2, 0.16], 0.052, black, 0.01);
  }
  pod(fork, 0.45, 0.6).position.y = -0.6;
  add(fork, panel([[-0.05, 0], [0.75, -0.02], [1.05, -0.12], [0.5, 0.12]], 0.14), green, 0, -0.42, 0.05, 0.015);
  // rear swingarm and pod
  for (const s of [-1, 1]) bar(body, [s * 0.15, 0.02, -0.5], [s * 0.15, -0.18, -1.35], 0.045, chrome);
  pod(body, -1.35, 0.62);

  // ---- twin jets tucked in under the tail
  const exhaustMats = [], flames = [];
  const fans = [];
  const flameGeo = new THREE.ConeGeometry(0.1, 1.4, 16, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.7);
  for (const s of [-1, 1]) {
    const eng = new THREE.Group();
    eng.position.set(s * 0.17, 0.2, -1.1);
    body.add(eng);
    add(eng, loft([[-0.75, 0.095, 0.095, 0], [-0.3, 0.14, 0.14, 0], [0.4, 0.14, 0.14, 0], [0.6, 0.12, 0.12, 0]], 18), violetDark, 0, 0, 0, 0.015);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 24), pinkNeon); lip.position.z = 0.61; eng.add(lip);
    const fan = new THREE.Group(); fan.position.z = 0.62; eng.add(fan); fans.push(fan);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.21, 0.012), chrome);
      b.rotation.z = (i / 4) * Math.PI; fan.add(b);
    }
    add(eng, new THREE.CylinderGeometry(0.115, 0.1, 0.2, 18, 1, true).rotateX(-Math.PI / 2), chrome, 0, 0, -0.82, 0.012);
    const tipMat = toon.neon([3, 0.9, 0.15]);
    exhaustMats.push(tipMat);
    const tip = new THREE.Mesh(new THREE.CircleGeometry(0.1, 18).rotateY(Math.PI), tipMat); tip.position.z = -0.88; eng.add(tip);
    const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.5, 1.5, 3.2), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const flame = new THREE.Mesh(flameGeo, flameMat); flame.position.z = -0.89; eng.add(flame); flames.push(flame);
  }
  // tail light
  add(body, new THREE.BoxGeometry(0.16, 0.05, 0.05), pinkNeon, 0, 0.72, -1.96, 0);

  // ---- screen, handlebars
  const screen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.2, 0.34, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.25, 0.9, 1.0), transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  screen.position.set(0, 0.86, 1.0); screen.rotation.x = -0.75;
  body.add(screen);
  const bars = new THREE.Group();
  bars.position.set(0, 0.76, 0.68);
  body.add(bars);
  bar(bars, [-0.34, 0.04, -0.12], [0.34, 0.04, -0.12], 0.028, black, 0.01);
  for (const s of [-1, 1]) bar(bars, [s * 0.26, 0.04, -0.12], [s * 0.38, 0.04, -0.12], 0.045, pinkNeon, 0);

  // ---- rider, tucked forward, knees gripping the tank
  const rider = new THREE.Group();
  rider.position.set(0, 0.52, -0.35);     // hinges at the hips so he can hang off into turns
  body.add(rider);
  bar(rider, [0, 0.12, 0], [0, 0.6, 0.5], 0.17, purple, 0.02);
  add(rider, new THREE.BoxGeometry(0.24, 0.38, 0.12), greenDeep, 0, 0.55, 0.16).rotation.x = 0.8;
  for (const s of [-1, 1]) {
    bar(rider, [s * 0.2, 0.6, 0.46], [s * 0.34, 0.38, 0.66], 0.065, purple);
    bar(rider, [s * 0.34, 0.38, 0.66], [s * 0.3, 0.3, 0.92], 0.052, black);
    bar(body, [s * 0.12, 0.58, -0.4], [s * 0.3, 0.52, 0.18], 0.09, violetDark);
    bar(body, [s * 0.3, 0.5, 0.18], [s * 0.31, 0.1, -0.3], 0.07, black);
    add(body, new THREE.BoxGeometry(0.1, 0.1, 0.28), black, s * 0.32, 0.03, -0.24, 0.012);
  }
  add(rider, new THREE.SphereGeometry(0.18, 20, 14), green, 0, 0.88, 0.68).scale.set(1, 1.02, 1.15);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.167, 18, 8, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.36, Math.PI * 0.24), toon.neon([2.2, 0.3, 2.8]));
  visor.position.set(0, 0.88, 0.74); rider.add(visor);

  // ---- turret on the tail
  const turretBase = new THREE.Group();
  turretBase.position.set(0, 0.62, -1.3);
  body.add(turretBase);
  add(turretBase, new THREE.CylinderGeometry(0.07, 0.13, 0.5, 12), black, 0, 0.22, 0, 0.015);
  const turretYaw = new THREE.Group();
  turretYaw.position.y = 0.5;
  turretBase.add(turretYaw);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 24), cyanNeon);
  ring.rotation.x = Math.PI / 2;
  turretYaw.add(ring);
  add(turretYaw, new THREE.BoxGeometry(0.26, 0.2, 0.22), purple, 0, 0.13, 0);
  const gunPitch = new THREE.Group();
  gunPitch.position.y = 0.34;
  turretYaw.add(gunPitch);
  add(gunPitch, new THREE.BoxGeometry(0.2, 0.18, 0.55), violetDark);
  // barrels ride on a slide that kicks back when firing
  const gunSlide = new THREE.Group();
  gunPitch.add(gunSlide);
  for (const s of [-1, 1]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.9, 10), chrome);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(s * 0.08, 0.02, 0.7);
    gunSlide.add(barrel);
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 12), cyanNeon);
    muzzle.position.set(s * 0.08, 0.02, 1.15);
    gunSlide.add(muzzle);
  }
  // muzzle flash: two crossed glowing petals, shown for a frame per shot
  const flashMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(4, 2.6, 0.8), transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const muzzleFlash = new THREE.Group();
  for (const r of [0, Math.PI / 2]) {
    const petal = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 1.0), flashMat);
    petal.rotation.set(Math.PI / 2, 0, r);
    petal.position.z = 0.42;
    muzzleFlash.add(petal);
  }
  muzzleFlash.position.set(0, 0.02, 1.2);
  muzzleFlash.visible = false;
  gunSlide.add(muzzleFlash);
  const ammo = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.24), pinkNeon);
  ammo.position.set(-0.15, -0.02, -0.05);
  gunPitch.add(ammo);

  // pool of light the hover jets throw on the water or ground (placed in the world by boat.js)
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 3.8).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: glowTexture(), color: new THREE.Color().setRGB(0.15, 1.1, 1.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glow.renderOrder = 3;

  return { root, body, turretYaw, gunPitch, gunSlide, muzzleFlash, fans, exhaustMats, flames, rider, bars, fork, glow };
}
