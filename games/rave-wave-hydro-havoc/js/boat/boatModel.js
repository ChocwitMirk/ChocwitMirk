import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { lerp, smoothstep } from '../core/math.js';

const P = CONFIG.palette;

/** Hull cross-section at t∈[0,1] (stern→bow). Points run keel → deck centre (one side). */
function section(t) {
  const z = lerp(-3.3, 4.25, t);
  const taper = t < 0.46 ? 1 : 1 - Math.pow((t - 0.46) / 0.54, 1.65);
  const b = Math.max(0.025, 1.08 * taper);
  const keelY = -0.42 + smoothstep(0.55, 1.0, t) * 0.64;
  const chineY = -0.15 + smoothstep(0.62, 1.0, t) * 0.38;
  const sheerY = 0.3 - t * 0.05 + smoothstep(0.82, 1.0, t) * 0.06;
  return {
    z,
    b,
    pts: [
      [0, keelY],
      [b * 0.86, chineY - 0.03],
      [b, chineY + 0.04],
      [b * 0.97, sheerY],
      [b * 0.6, sheerY + 0.08],
      [0, sheerY + 0.14],
    ],
  };
}

function bandGeometry(stations, i0, sign) {
  const n = stations.length;
  const pos = new Float32Array(n * 2 * 3);
  stations.forEach((s, j) => {
    const a = s.pts[i0], b = s.pts[i0 + 1];
    pos.set([a[0] * sign, a[1], s.z, b[0] * sign, b[1], s.z], j * 6);
  });
  const idx = [];
  for (let j = 0; j < n - 1; j++) {
    const v00 = j * 2, v01 = j * 2 + 1, v10 = j * 2 + 2, v11 = j * 2 + 3;
    if (sign > 0) idx.push(v00, v01, v10, v10, v01, v11);
    else idx.push(v00, v10, v01, v10, v11, v01);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function decalTexture() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 240;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  // purple racing slashes
  g.fillStyle = '#7b2cff';
  for (let i = 0; i < 3; i++) {
    const x = 1120 + i * 120;
    g.beginPath(); g.moveTo(x, 240); g.lineTo(x + 70, 240); g.lineTo(x + 170, 0); g.lineTo(x + 100, 0); g.fill();
  }
  g.fillRect(0, 150, 1100, 40);
  g.fillStyle = '#ff3df2';
  g.fillRect(0, 196, 1500, 14);
  // number roundel
  g.fillStyle = '#f4f0ff';
  g.beginPath(); g.arc(1700, 120, 105, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#16052a';
  g.font = 'italic 900 150px "Racing Sans One", Impact, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('07', 1700, 128);
  // wordmark
  g.font = 'italic 900 92px "Racing Sans One", Impact, sans-serif';
  g.textAlign = 'left';
  g.lineWidth = 10; g.strokeStyle = '#16052a';
  g.strokeText('RAVE WAVE', 120, 92);
  g.fillStyle = '#f4f0ff';
  g.fillText('RAVE WAVE', 120, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Procedural "Viper-07": neon-green and purple offshore racer with an exposed rear turret.
 * Bow points down local +Z. Returns handles for animation (turret yaw/pitch, prop, exhaust glow).
 */
export function createBoatModel(toon) {
  const root = new THREE.Group();
  root.name = 'boat';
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

  const stations = [];
  const NS = 30;
  for (let i = 0; i <= NS; i++) stations.push(section(i / NS));

  const bandMats = [violetDark, pinkNeon, green, greenDeep, purple];
  for (const sign of [1, -1]) {
    for (let b = 0; b < 5; b++) {
      const m = new THREE.Mesh(bandGeometry(stations, b, sign), bandMats[b]);
      if (b !== 1) toon.outline(m, 0.025);
      body.add(m);
    }
  }

  // transom
  {
    const s = stations[0];
    const shape = new THREE.Shape();
    shape.moveTo(0, s.pts[0][1]);
    for (let i = 1; i < s.pts.length; i++) shape.lineTo(s.pts[i][0], s.pts[i][1]);
    for (let i = s.pts.length - 2; i >= 1; i--) shape.lineTo(-s.pts[i][0], s.pts[i][1]);
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateY(Math.PI);
    geo.translate(0, 0, s.z);
    body.add(new THREE.Mesh(geo, violetDark));
  }

  // chine neon underglow tubes
  for (const sign of [1, -1]) {
    const pts = stations.filter((_, i) => i < NS - 1).map((s) => new THREE.Vector3(s.pts[2][0] * sign * 1.01, s.pts[2][1] - 0.01, s.z));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.035, 6), cyanNeon);
    body.add(tube);
  }

  // side decals
  const decal = decalTexture();
  const decalMat = new THREE.MeshToonMaterial({
    map: decal, gradientMap: toon.gradient, transparent: true, alphaTest: 0.4,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  for (const sign of [1, -1]) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.4), decalMat);
    d.position.set(sign * 1.085, 0.1, -1.45);
    d.rotation.y = sign * Math.PI / 2;
    d.rotation.x = 0;
    d.rotation.order = 'YXZ';
    d.rotateX(-0.06);
    body.add(d);
  }

  // cockpit tub, seat, windshield, driver
  {
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.32, 1.45), black);
    tub.position.set(0, 0.3, 0.25);
    body.add(tub);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.16), purple);
    seatBack.position.set(0, 0.62, -0.38);
    seatBack.rotation.x = -0.25;
    toon.outline(seatBack, 0.02);
    body.add(seatBack);

    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.8, 0.42, 20, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.25, 0.9, 1.0), transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })
    );
    shield.position.set(0, 0.62, 0.55);
    shield.rotation.x = -0.35;
    body.add(shield);
    const arc = [];
    for (let i = 0; i <= 16; i++) {
      const th = -Math.PI * 0.42 + (i / 16) * Math.PI * 0.84;
      arc.push(new THREE.Vector3(0.72 * Math.sin(th), 0.21, 0.72 * Math.cos(th)));
    }
    const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 24, 0.025, 5), cyanNeon);
    shield.add(rim);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.35, 4, 10), purple);
    torso.position.set(0, 0.68, -0.12);
    toon.outline(torso, 0.02);
    body.add(torso);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), green);
    helmet.position.set(0, 1.07, -0.08);
    toon.outline(helmet, 0.02);
    body.add(helmet);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.12), toon.neon([2.2, 0.3, 2.8]));
    visor.position.set(0, 1.08, 0.1);
    body.add(visor);
  }

  // outboard engine with spoiler
  const engine = new THREE.Group();
  engine.position.set(0, 0.28, -3.55);
  body.add(engine);
  const cowl = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.55, 6, 14), violetDark);
  cowl.scale.set(1, 1, 1.35);
  cowl.position.y = 0.55;
  toon.outline(cowl, 0.03);
  engine.add(cowl);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.04, 6, 24), toon.neon([0.4, 3.0, 0.9]));
  stripe.scale.set(1, 1.35, 1);
  stripe.rotation.x = Math.PI / 2;
  stripe.position.y = 0.6;
  engine.add(stripe);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.38), black);
  leg.position.set(0, -0.35, -0.08);
  engine.add(leg);
  const prop = new THREE.Group();
  prop.position.set(0, -0.82, -0.35);
  engine.add(prop);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.25, 8), chrome);
  hub.rotation.x = Math.PI / 2;
  prop.add(hub);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.02), chrome);
    blade.position.y = 0.16;
    const holder = new THREE.Group();
    holder.rotation.z = (i / 3) * Math.PI * 2;
    blade.rotation.y = 0.5;
    holder.add(blade);
    prop.add(holder);
  }
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.42), green);
  wing.position.set(0, 1.42, -0.15);
  toon.outline(wing, 0.02);
  engine.add(wing);
  for (const s of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.2), black);
    strut.position.set(s * 0.55, 1.2, -0.12);
    engine.add(strut);
  }

  // exhaust stacks
  const exhaustMats = [];
  for (const s of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.75, 10), chrome);
    pipe.position.set(s * 0.72, 0.6, -2.75);
    pipe.rotation.x = -0.9;
    toon.outline(pipe, 0.015);
    body.add(pipe);
    const tipMat = toon.neon([3, 0.9, 0.15]);
    exhaustMats.push(tipMat);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), tipMat);
    tip.position.y = 0.38;
    pipe.add(tip);
  }

  // turret: pedestal + independently rotating mount
  const turretBase = new THREE.Group();
  turretBase.position.set(0, 0.42, -1.75);
  body.add(turretBase);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.42, 14), black);
  ped.position.y = 0.21;
  turretBase.add(ped);
  const turretYaw = new THREE.Group();
  turretYaw.position.y = 0.45;
  turretBase.add(turretYaw);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 6, 28), cyanNeon);
  ring.rotation.x = Math.PI / 2;
  turretYaw.add(ring);
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.36), purple);
  yoke.position.y = 0.16;
  toon.outline(yoke, 0.02);
  turretYaw.add(yoke);
  const gunPitch = new THREE.Group();
  gunPitch.position.y = 0.38;
  turretYaw.add(gunPitch);
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.75), violetDark);
  toon.outline(receiver, 0.02);
  gunPitch.add(receiver);
  // barrels ride on a slide that kicks back when firing
  const gunSlide = new THREE.Group();
  gunPitch.add(gunSlide);
  for (const s of [-1, 1]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.15, 10), chrome);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(s * 0.1, 0.02, 0.85);
    gunSlide.add(barrel);
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 6, 12), cyanNeon);
    muzzle.position.set(s * 0.1, 0.02, 1.42);
    gunSlide.add(muzzle);
  }
  // muzzle flash: two crossed glowing petals, shown for a frame per shot
  const flashMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(4, 2.6, 0.8), transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const muzzleFlash = new THREE.Group();
  for (const r of [0, Math.PI / 2]) {
    const petal = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.1), flashMat);
    petal.rotation.set(Math.PI / 2, 0, r);
    petal.position.z = 0.45;
    muzzleFlash.add(petal);
  }
  muzzleFlash.position.set(0, 0.02, 1.5);
  muzzleFlash.visible = false;
  gunSlide.add(muzzleFlash);
  const shieldPlate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.3, 0.06), green);
  shieldPlate.position.set(0, -0.02, 0.42);
  shieldPlate.rotation.x = -0.25;
  toon.outline(shieldPlate, 0.02);
  gunPitch.add(shieldPlate);
  const ammo = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.32), pinkNeon);
  ammo.position.set(-0.32, -0.02, -0.05);
  gunPitch.add(ammo);

  return {
    root,
    body,
    turretYaw,
    gunPitch,
    gunSlide,
    muzzleFlash,
    prop,
    exhaustMats,
    /** hull geometry for FX emitters */
    dims: { length: 7.55, beam: 2.16, sternZ: -3.3, bowZ: 4.25, propLocal: new THREE.Vector3(0, -0.55, -3.9) },
  };
}
