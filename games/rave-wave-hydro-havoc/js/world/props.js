import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { rng, smoothstep } from '../core/math.js';
import { ISLANDS, LAND, RIVER, riverNearest, riverHalfWidth, cityAt, inland, DISTRICT } from './terrainShape.js';
import { courseBuoys } from '../race/course.js';

const P = CONFIG.palette;

/**
 * Neon Temple test-lagoon set dressing: temple island, drowned columns, a staring stone
 * head on the reef, a jump ramp on the racing line, the start dock,
 * bobbing lane buoys, jungle, fireflies and giant pyramids on the skyline.
 * Returns colliders and ramps for the boat physics.
 */
export function createProps({ toon, terrain, waves }) {
  const group = new THREE.Group();
  group.name = 'props';
  const colliders = [];
  const ramps = [];
  const animated = [];
  const R = rng(77);

  const stone = toon.mat(0x6f6488);
  const stoneDark = toon.mat(0x463b5e);
  const mossStone = toon.mat(0x4f7a6a);
  const wood = toon.mat(0x6b3f3a);
  const cyan = toon.neon(P.neonCyan);
  const pink = toon.neon(P.neonPink);
  const amber = toon.neon([3.2, 1.2, 0.2]);

  const offCourse = (x, z) => { const n = riverNearest(x, z); return n.d - riverHalfWidth(n.s); };

  const box = (w, h, d, mat, x, y, z, outline = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (outline) toon.outline(m, 0.08);
    group.add(m);
    return m;
  };

  // ---------------------------------------------------------------- temple island
  const temple = ISLANDS.find((i) => i.name === 'temple');
  if (temple) {
    const cx = temple.x, cz = temple.z;
    const baseY = terrain.heightAt(cx, cz) - 0.5;
    const tiers = 6;
    let y = baseY;
    for (let i = 0; i < tiers; i++) {
      const w = 40 - i * 6;
      const h = 4.2;
      const m = box(w, h, w, i % 2 ? stone : mossStone, cx, y + h / 2, cz);
      m.rotation.y = 0.25;
      // neon trim along each tier's top edges
      const trim = new THREE.Group();
      trim.position.set(cx, y + h + 0.05, cz);
      trim.rotation.y = 0.25;
      const mat = i % 2 ? pink : cyan;
      for (const [sx, sz, rot] of [[0, w / 2, 0], [0, -w / 2, 0], [w / 2, 0, 1], [-w / 2, 0, 1]]) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.25, 0.25), mat);
        t.position.set(sx, 0, sz);
        t.rotation.y = rot * Math.PI / 2;
        trim.add(t);
      }
      group.add(trim);
      y += h;
    }
    // stairs facing the lagoon start (south-east)
    const stairs = box(7, tiers * 4.2, 18, stoneDark, 0, 0, 0);
    stairs.position.set(cx + Math.sin(0.25) * 22, baseY + (tiers * 4.2) / 2 - 2, cz + Math.cos(0.25) * 22);
    stairs.rotation.set(-0.72, 0.25, 0);
    // shrine and glowing portal on top
    box(9, 6, 9, stoneDark, cx, y + 3, cz).rotation.y = 0.25;
    const portal = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.35, 8, 40), pink);
    portal.position.set(cx, y + 9.5, cz);
    portal.rotation.y = 0.25;
    group.add(portal);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 16), toon.neon([3.5, 3.0, 2.6]));
    eye.position.copy(portal.position);
    group.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshBasicMaterial({ color: 0x050008 }));
    eye.add(pupil);
    animated.push((t, cam) => {
      // the shrine's eye follows the camera
      const dir = new THREE.Vector3().subVectors(cam.position, eye.position).normalize();
      pupil.position.copy(dir).multiplyScalar(0.9);
      portal.rotation.z = t * 0.4;
    });

    // drowned columns ring
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + 0.3;
      const rr = 66 + R() * 6; // ring the island's shallows, clear of the racing line
      const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      const broken = R() < 0.45;
      const h = broken ? 4 + R() * 5 : 14 + R() * 6;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, h, 10), R() < 0.5 ? stone : mossStone);
      col.position.set(x, h / 2 - 3, z);
      col.rotation.z = (R() - 0.5) * (broken ? 0.3 : 0.1);
      toon.outline(col, 0.07);
      group.add(col);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.35, 10), i % 2 ? cyan : pink);
      cap.position.set(0, h / 2 - 1.2, 0);
      col.add(cap);
      colliders.push({ x, z, r: 1.5, top: h - 3 });
    }
  }

  // ---------------------------------------------------------------- stone head on the reef
  if (!DISTRICT) {
    const hx = 104, hz = -224;
    const head = new THREE.Group();
    head.position.set(hx, -2.5, hz);
    head.rotation.y = 0.6;
    group.add(head);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(11, 14, 10), stone);
    skull.position.y = 6;
    toon.outline(skull, 0.1);
    head.add(skull);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.6, 2.2), stoneDark);
    brow.position.set(0, 9.6, 4.8);
    head.add(brow);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.0, 2.4), stone);
    nose.position.set(0, 6.6, 5.6);
    head.add(nose);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.8, 0.6), new THREE.MeshBasicMaterial({ color: 0x07000c }));
    mouth.position.set(0, 3.4, 5.05);
    head.add(mouth);
    const eyes = [];
    for (const s of [-1, 1]) {
      const sock = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 0.5), new THREE.MeshBasicMaterial({ color: 0x07000c }));
      sock.position.set(s * 2.7, 8.3, 5.05);
      head.add(sock);
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), pink.clone());
      e.position.set(s * 2.7, 8.3, 5.25);
      head.add(e);
      eyes.push(e);
    }
    animated.push((t) => {
      // slow unsettling blink
      const blink = Math.sin(t * 0.7) > 0.985 ? 0.05 : 1;
      eyes.forEach((e) => e.scale.set(1, blink, 1));
    });
    colliders.push({ x: hx, z: hz, r: 8.5, top: 20 });
  }

  // ---------------------------------------------------------------- jump ramp
  for (const ramp of CONFIG.track.ramps) {     // lined up with the racing line
    ramps.push(ramp);
    const fwd = [Math.sin(ramp.yaw), Math.cos(ramp.yaw)];
    const right = [-fwd[1], fwd[0]];
    const corner = (along, side, y) => [
      ramp.x + fwd[0] * along + right[0] * side,
      y,
      ramp.z + fwd[1] * along + right[1] * side,
    ];
    const hw = ramp.width / 2, bottom = -6;
    const v = [
      corner(0, -hw, ramp.h0), corner(0, hw, ramp.h0), corner(ramp.len, -hw, ramp.h1), corner(ramp.len, hw, ramp.h1),
      corner(0, -hw, bottom), corner(0, hw, bottom), corner(ramp.len, -hw, bottom), corner(ramp.len, hw, bottom),
    ];
    const faces = [
      [0, 2, 1], [1, 2, 3], // top
      [2, 6, 3], [3, 6, 7], // front cliff
      [0, 4, 2], [2, 4, 6], // side
      [1, 3, 5], [3, 7, 5], // side
      [0, 1, 4], [1, 5, 4], // back
    ];
    const pos = [];
    for (const f of faces) for (const i of f) pos.push(...v[i]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    // make sure faces point outward: flip if the top normal points down
    const n = geo.getAttribute('normal');
    if (n.getY(0) < 0) {
      for (let i = 0; i < pos.length; i += 9) {
        for (let c = 0; c < 3; c++) { const tmp = pos[i + 3 + c]; pos[i + 3 + c] = pos[i + 6 + c]; pos[i + 6 + c] = tmp; }
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(geo, stone);
    group.add(mesh);
    // neon chevrons on the ramp deck
    const slope = Math.atan2(ramp.h1 - ramp.h0, ramp.len);
    for (let i = 0; i < 4; i++) {
      const along = 3 + i * 4.5;
      const y = ramp.h0 + (ramp.h1 - ramp.h0) * (along / ramp.len) + 0.06;
      for (const s of [-1, 1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 3.2), i % 2 ? pink : cyan);
        const [x, , z] = corner(along, s * 1.4, 0);
        bar.position.set(x, y, z);
        bar.rotation.order = 'YXZ';
        bar.rotation.y = ramp.yaw + s * 0.6;
        bar.rotation.x = -slope;
        group.add(bar);
      }
    }
    // edge strips
    for (const s of [-1, 1]) {
      const a = corner(0, s * hw, ramp.h0), b = corner(ramp.len, s * hw, ramp.h1);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, len), amber);
      strip.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.1, (a[2] + b[2]) / 2);
      strip.lookAt(b[0], b[1] + 0.1, b[2]);
      group.add(strip);
    }
  }

  // ---------------------------------------------------------------- start dock
  {
    const [gx, gz] = CONFIG.course.gates[0];
    const x0 = gx + 14 * (CONFIG.track.dockSide || -1), z0 = gz - 14, z1 = gz + 94;
    const deck = box(6, 0.4, z1 - z0, wood, x0, 1.3, (z0 + z1) / 2);
    deck.name = 'dock';
    for (let z = z0; z <= z1; z += 9) {
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 9, 8), wood);
        post.position.set(x0 + s * 2.9, -2.6, z);
        group.add(post);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.4, 8), s > 0 ? cyan : pink);
        cap.position.set(x0 + s * 2.9, 2.1, z);
        group.add(cap);
      }
      colliders.push({ x: x0, z, r: 3.4, top: 2 });
    }
    // start gantry arch
    // wide enough to frame the finish gate, posts stand outside its pylons
    const gw = 17;
    box(1.4, 14, 1.4, stoneDark, gx - gw, 6, gz);
    box(1.4, 14, 1.4, stoneDark, gx + gw, 6, gz);
    box(gw * 2 + 1.5, 1.6, 1.6, stoneDark, gx, 13.2, gz);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(gw * 2 - 4, 0.5, 0.2), cyan);
    sign.position.set(gx, 13.2, gz - 0.85);
    group.add(sign);
    colliders.push({ x: gx - gw, z: gz, r: 1.3, top: 13 }, { x: gx + gw, z: gz, r: 1.3, top: 13 });
  }

  // ---------------------------------------------------------------- lane buoys (bob on the real waves)
  const buoys = [];
  {
    const spots = courseBuoys();
    const geo = new THREE.CylinderGeometry(0.45, 0.65, 1.6, 10);
    const capGeo = new THREE.SphereGeometry(0.42, 12, 8);
    const body = toon.mat(0xe8e0ff);
    spots.forEach(([bx, bz, s], i) => {
      {
        const b = new THREE.Group();
        b.position.set(bx, 0, bz);
        const m = new THREE.Mesh(geo, body);
        toon.outline(m, 0.04);
        b.add(m);
        const cap = new THREE.Mesh(capGeo, s > 0 ? cyan : pink);
        cap.position.y = 1.0;
        b.add(cap);
        group.add(b);
        buoys.push({ obj: b, x: bx, z: bz, phase: i + s, ground: terrain.heightAt(bx, bz) });
        colliders.push({ x: bx, z: bz, r: 0.8, top: Math.max(0, terrain.heightAt(bx, bz)) + 1.2, soft: true });
      }
    });
  }

  // ---------------------------------------------------------------- neon studs edging the land track
  {
    const spots = [];
    const P0 = RIVER.pts, n = P0.length;
    for (const zone of LAND) {
      if (zone.style === 'city') continue;   // the city street has its own lights
      let last = -99;
      for (let i = 0; i < n; i++) {
        const s = RIVER.s[i];
        if (s < zone.s0 - 6 || s > zone.s1 || s - last < 7) continue;
        last = s;
        const a = P0[i], b = P0[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
        for (const side of [-1, 1]) {
          const x = a[0] - uz * 14.5 * side, z = a[1] + ux * 14.5 * side;
          spots.push([x, terrain.heightAt(x, z), z, side]);
        }
      }
    }
    const studGeo = new THREE.ConeGeometry(0.32, 1.5, 6);
    const m4 = new THREE.Matrix4();
    for (const side of [-1, 1]) {
      const mine = spots.filter((q) => q[3] === side);
      const studs = new THREE.InstancedMesh(studGeo, side > 0 ? cyan : pink, mine.length);
      mine.forEach(([x, y, z], i) => studs.setMatrixAt(i, m4.makeTranslation(x, y + 0.7, z)));
      group.add(studs);
    }
  }

  // ---------------------------------------------------------------- the Mayan city: stepped temples along the river
  const ruins = [];
  const nearRuin = (x, z, pad) => ruins.some((r) => Math.hypot(x - r.x, z - r.z) < r.w * 0.72 + pad);
  if (!DISTRICT) {
    for (let k = 0; k < 26; k++) {
      const s = (k + 0.5) / 26 * RIVER.length, side = k % 2 ? 1 : -1, i = RIVER.s.findIndex((v) => v >= s);
      const a = RIVER.pts[i % RIVER.pts.length], b = RIVER.pts[(i + 1) % RIVER.pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const w = 15 + R() * 17, off = riverHalfWidth(s) + 13 + w * 0.75;
      const x = a[0] - (b[1] - a[1]) / l * off * side, z = a[1] + (b[0] - a[0]) / l * off * side;
      if (offCourse(x, z) < 11 + w * 0.72 || Math.hypot(x - temple.x, z - temple.z) < 62 || Math.hypot(x - 104, z + 224) < 34) continue;
      if (nearRuin(x, z, w * 0.72)) continue;
      ruins.push({ x, z, w, tiers: 4 + Math.floor(R() * 3), yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), hot: k % 3 === 0 });
    }
    const unit = new THREE.BoxGeometry(1, 1, 1), blocks = [[], []], trims = [[], []];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const put = (list, r, lx, y, lz, w, h, d) => {
      q.setFromAxisAngle(up, r.yaw);
      v.set(lx, 0, lz).applyQuaternion(q); v.x += r.x; v.y = y; v.z += r.z;
      list.push(m4.compose(v, q, sc.set(w, h, d)).clone());
    };
    for (const r of ruins) {
      const base = terrain.heightAt(r.x, r.z), th = r.w * 0.17;
      let y = base - 5;                                    // sunk in, so sloping ground never shows a gap
      for (let i = 0; i < r.tiers; i++) {
        const w = r.w * (1 - i / (r.tiers + 0.6)), h = i ? th : th + 5;
        put(blocks[i % 2], r, 0, y + h / 2, 0, w, h, w);
        y += h;
        const T = trims[(i + (r.hot ? 1 : 0)) % 2];
        for (const e of [-1, 1]) { put(T, r, 0, y, e * w / 2, w + 0.2, 0.16, 0.16); put(T, r, e * w / 2, y, 0, 0.16, 0.16, w + 0.2); }
        for (const ex of [-1, 1]) for (const ez of [-1, 1]) put(T, r, ex * w / 2, y - h / 2, ez * w / 2, 0.12, h, 0.12);
      }
      const top = r.w * 0.24;                              // shrine with a lit doorway on every side
      put(blocks[1], r, 0, y + top * 0.4, 0, top, top * 0.8, top);
      put(trims[r.hot ? 0 : 1], r, 0, y + top * 0.3, 0, top + 0.1, top * 0.5, top * 0.3);
      put(trims[r.hot ? 0 : 1], r, 0, y + top * 0.3, 0, top * 0.3, top * 0.5, top + 0.1);
    }
    [[blocks[0], stoneDark], [blocks[1], mossStone], [trims[0], cyan], [trims[1], pink]].forEach(([list, mat]) => {
      const im = new THREE.InstancedMesh(unit, mat, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.frustumCulled = false;
      group.add(im);
    });
  }

  // ---------------------------------------------------------------- jungle: palms + canopy
  {
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.42, 9, 6, 6);
    const tp = trunkGeo.getAttribute('position');
    for (let i = 0; i < tp.count; i++) {
      const y = tp.getY(i) + 4.5;
      tp.setX(i, tp.getX(i) + Math.pow(y / 9, 2) * 1.4);
      tp.setY(i, y);
    }
    trunkGeo.computeVertexNormals();
    const frondGeo = buildFronds();

    const spots = [];
    if (DISTRICT) {
      // beach palms along the sand, and rows of them down both sides of the avenues and canals
      for (let z = -760; z < 760; z += 11) {
        const e = 34 + R() * 24, x = DISTRICT.coast + 25 - e, q = inland(x, z);
        if (q > 26 && q < 60 && offCourse(x, z) > 8) spots.push([x, terrain.heightAt(x, z), z]);
      }
      let last = -99;
      for (let i = 0; i < RIVER.pts.length; i++) {
        const s = RIVER.s[i];
        if (s - last < 19 || cityAt(s) < 0.95) continue;
        last = s;
        const a = RIVER.pts[i], b = RIVER.pts[(i + 1) % RIVER.pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (const side of [-1, 1]) {
          const o = (riverHalfWidth(s) + 7) * side, x = a[0] - (b[1] - a[1]) / l * o, z = a[1] + (b[0] - a[0]) / l * o;
          if (offCourse(x, z) > 5) spots.push([x, DISTRICT.ground + 0.3, z]);
        }
      }
    }
    const tries = DISTRICT ? 0 : 9000;
    for (let i = 0; i < tries && spots.length < 1500; i++) {
      const x = (R() - 0.5) * 1500, z = (R() - 0.5) * 1500;
      const h = terrain.heightAt(x, z);
      if (h < 1.3 || h > 30) continue;
      if (offCourse(x, z) < 11 || nearRuin(x, z, 4)) continue;     // keep the land stretches and banks rideable
      const g = terrain.gradientAt(x, z);
      if (Math.hypot(g.x, g.z) > 0.55) continue;
      // keep near the shoreline denser
      if (h > 8 && R() < 0.55) continue;
      spots.push([x, h, z]);
    }
    const trunks = new THREE.InstancedMesh(trunkGeo, toon.mat(0x5a3550, { emissiveIntensity: 0.12 }), spots.length);
    const fronds = new THREE.InstancedMesh(frondGeo, toon.mat(0x0f7a62, { side: THREE.DoubleSide, emissiveIntensity: 0.3 }), spots.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    const top = new THREE.Vector3();
    spots.forEach(([x, h, z], i) => {
      const sc = 0.8 + R() * 0.7;
      e.set((R() - 0.5) * 0.12, R() * Math.PI * 2, (R() - 0.5) * 0.12);
      q.setFromEuler(e);
      s.set(sc, sc, sc);
      p.set(x, h - 0.3, z);
      m4.compose(p, q, s);
      trunks.setMatrixAt(i, m4);
      top.set(1.4, 9, 0).applyQuaternion(q).multiplyScalar(sc).add(p);
      m4.compose(top, q, s);
      fronds.setMatrixAt(i, m4);
    });
    group.add(trunks, fronds);

    // canopy mass on the hills
    const blob = new THREE.IcosahedronGeometry(1, 1);
    const cs = [];
    for (let i = 0; i < tries && cs.length < 1100; i++) {
      const x = (R() - 0.5) * 1580, z = (R() - 0.5) * 1580;
      const h = terrain.heightAt(x, z);
      if (h < 6 || offCourse(x, z) < 22 || nearRuin(x, z, 16)) continue;
      cs.push([x, h, z]);
    }
    const canopy = new THREE.InstancedMesh(blob, toon.mat(0x0b4a52, { emissiveIntensity: 0.05 }), cs.length);
    cs.forEach(([x, h, z], i) => {
      const sc = 5 + R() * 10;
      m4.compose(p.set(x, h + sc * 0.3, z), q.identity(), s.set(sc, sc * (0.7 + R() * 0.4), sc));
      canopy.setMatrixAt(i, m4);
    });
    group.add(canopy);
  }

  // ---------------------------------------------------------------- skyline pyramids
  {
    const spots = DISTRICT ? [] : [[540, -300, 78], [-580, -230, 96], [-470, 430, 62], [500, 400, 70], [60, 650, 84], [-250, -560, 54], [330, -560, 50]];
    for (const [x, z, height] of spots) {
      const baseY = terrain.heightAt(x, z) - 2;
      const tiers = 7;
      const th = height / tiers;
      for (let i = 0; i < tiers; i++) {
        const w = height * 1.5 * (1 - i / tiers);
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, th, w), stoneDark);
        m.position.set(x, baseY + th * (i + 0.5), z);
        m.rotation.y = Math.atan2(x, z);
        group.add(m);
        if (i % 2 === 1 || i === tiers - 1) {
          // glowing rim on the tier edge
          const c = i === tiers - 1 ? P.neonPink : P.neonCyan;
          const t = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.4, th, w + 0.4)),
            new THREE.LineBasicMaterial({ color: new THREE.Color().setRGB(c[0], c[1], c[2]) })
          );
          t.position.copy(m.position);
          t.rotation.y = m.rotation.y;
          group.add(t);
        }
      }
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 400, 6, 1, true), toon.neon([1.2, 0.1, 0.9], { transparent: true, opacity: 0.35, depthWrite: false }));
      beacon.position.set(x, baseY + height + 200, z);
      group.add(beacon);
    }
  }

  // ---------------------------------------------------------------- fireflies over the shoreline
  if (!DISTRICT) {
    const n = 420;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const base = [];
    for (let i = 0; i < n; i++) {
      let x, z, h;
      do {
        x = (R() - 0.5) * 1000; z = (R() - 0.5) * 1000;
        h = terrain.heightAt(x, z);
      } while (h < 0.5 || h > 12);
      base.push([x, h + 2 + R() * 8, z, R() * 10]);
      const c = R() < 0.5 ? [0.3, 3, 2.4] : [3, 0.5, 2.6];
      col.set(c, i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, vertexColors: true, transparent: true, depthWrite: false }));
    pts.frustumCulled = false;
    group.add(pts);
    animated.push((t) => {
      for (let i = 0; i < n; i++) {
        const b = base[i];
        pos[i * 3] = b[0] + Math.sin(t * 0.3 + b[3]) * 3;
        pos[i * 3 + 1] = b[1] + Math.sin(t * 0.9 + b[3] * 2) * 1.2;
        pos[i * 3 + 2] = b[2] + Math.cos(t * 0.25 + b[3]) * 3;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  return {
    group,
    colliders,
    ramps,
    update(t, camera) {
      for (const f of animated) f(t, camera);
      for (const b of buoys) {
        if (b.ground > 0.2) { b.obj.position.y = b.ground + 0.6; continue; }   // a trackside post on land
        const h = waves.heightAt(b.x, b.z, t);
        const h2 = waves.heightAt(b.x + 0.8, b.z, t);
        const h3 = waves.heightAt(b.x, b.z + 0.8, t);
        b.obj.position.y = h - 0.35;
        b.obj.rotation.set((h3 - h) * 0.9, 0, -(h2 - h) * 0.9);
      }
    },
  };
}

/** Seven drooping palm leaves merged into one geometry. */
function buildFronds() {
  const pos = [];
  const leaves = 7, seg = 6, len = 5.2;
  for (let l = 0; l < leaves; l++) {
    const a = (l / leaves) * Math.PI * 2;
    const dx = Math.cos(a), dz = Math.sin(a);
    const px = -dz, pz = dx;
    let prev = null;
    for (let s = 0; s <= seg; s++) {
      const t = s / seg;
      const r = t * len;
      const y = Math.sin(t * Math.PI * 0.55) * 1.2 - t * t * 2.6;
      const w = Math.sin(t * Math.PI) * 0.75 + 0.05;
      const cx = dx * r, cz = dz * r;
      const L = [cx + px * w, y, cz + pz * w];
      const Rr = [cx - px * w, y, cz - pz * w];
      const C = [cx, y + 0.12, cz];
      if (prev) {
        pos.push(...prev.L, ...L, ...prev.C, ...prev.C, ...L, ...C);
        pos.push(...prev.C, ...C, ...prev.R, ...prev.R, ...C, ...Rr);
      }
      prev = { L, R: Rr, C };
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

void smoothstep;
