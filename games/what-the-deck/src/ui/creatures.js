/* What the Deck?! — the seven bots as sculpted 3D characters, built from code so there are no model files.
   W.creature(i) returns a group; W.poseCreature moves it. Faces look toward +z. The shared parts (skin, eyes,
   mouths, arms and the motion rig) are in W.sculpt, which jesters.js uses too. */
(function (root) {
  'use strict';
  const T = root.THREE, W = root.WTD = root.WTD || {};
  if (!T) return;
  const V = (x, y) => new T.Vector2(x, y), V3 = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;

  /* ---------- materials ---------- */
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const picture = (w, h, f) => { const t = new T.CanvasTexture(canvas(w, h, f)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  let bump = null;
  function skinBump() {
    if (bump) return bump;
    const n = 256;
    bump = new T.CanvasTexture(canvas(n, n, x => {
      x.fillStyle = '#888'; x.fillRect(0, 0, n, n);
      for (let i = 0; i < 1500; i++) { const a = Math.random() * n, b = Math.random() * n, r = 1.5 + Math.random() * 5; x.fillStyle = Math.random() < 0.5 ? '#ffffff14' : '#00000016'; for (const dx of [0, n, -n]) for (const dy of [0, n, -n]) { x.beginPath(); x.arc(a + dx, b + dy, r, 0, TAU); x.fill(); } }
    }));
    bump.wrapS = bump.wrapT = T.RepeatWrapping; bump.repeat.set(3, 3);
    return bump;
  }
  const skin = (c, o) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.42, bumpMap: skinBump(), bumpScale: 0.55, sheen: 0.6, sheenColor: new T.Color(c).lerp(new T.Color('#fff'), 0.5), sheenRoughness: 0.5 }, o));
  const gloss = (c, o) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }, o));
  const cloth = (c, o) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.82, sheen: 1, sheenRoughness: 0.45, sheenColor: new T.Color(c).lerp(new T.Color('#fff'), 0.35) }, o));
  const metal = (c, r) => new T.MeshPhysicalMaterial({ color: c, roughness: r || 0.22, metalness: 0.95, clearcoat: 0.4 });
  const M = {
    mouth: gloss('#3a0612', { roughness: 0.45, clearcoat: 0.3 }), line: gloss('#4a1420', { roughness: 0.4 }), tongue: gloss('#f0607a'), tooth: gloss('#fff6de'), gold: metal('#f2b23c'), glint: new T.MeshBasicMaterial({ color: '#ffffff' }),
  };

  /* ---------- geometry ---------- */
  const ball = new T.SphereGeometry(1, 40, 28);
  const add = (g, geo, mat, x, y, z, s, r) => {
    const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
    if (s) Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s);
    if (r) m.rotation.set(...r);
    m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  const lathe = (pts, n) => new T.LatheGeometry(new T.SplineCurve(pts.map(p => V(...p))).getPoints(28).map(p => V(Math.max(0, p.x), p.y)), n || 44);
  const curve = pts => new T.CatmullRomCurve3(pts.map(p => V3(...p)));
  const tube = (pts, r, n) => new T.TubeGeometry(curve(pts), n || 24, r, 10);
  /* A tube whose thickness runs from r0 to r1: horns, tails and hat points. */
  function horn(c, r0, r1, segs, radial) {
    segs = segs || 22; radial = radial || 16;
    const g = new T.TubeGeometry(c, segs, 1, radial), a = g.attributes.position, p = V3(), v = V3();
    for (let i = 0; i <= segs; i++) { c.getPointAt(i / segs, p); const r = r0 + (r1 - r0) * (i / segs); for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; v.fromBufferAttribute(a, k).sub(p).multiplyScalar(r).add(p); a.setXYZ(k, v.x, v.y, v.z); } }
    g.computeVertexNormals(); return g;
  }
  /* A rounded head pushed in and out by soft dabs [x, y, z, reach, amount]. Dabs with x > 0 can be mirrored. */
  function blob(rx, ry, rz, cy, dabs, mirror) {
    const g = new T.SphereGeometry(1, 72, 52), p = g.attributes.position, all = [], W1 = 73;
    for (const d of dabs || []) { all.push(d); if (mirror && d[0]) all.push([-d[0], ...d.slice(1)]); }
    for (let i = 0; i < p.count; i++) {
      const nx = p.getX(i), ny = p.getY(i), nz = p.getZ(i), x = nx * rx, y = ny * ry, z = nz * rz; let k = 0;
      for (const [a, b, c, r, h] of all) k += h * Math.exp(-((x - a) ** 2 + (y + cy - b) ** 2 + (z - c) ** 2) / (r * r));
      p.setXYZ(i, x + nx * k, y + ny * k + cy, z + nz * k);
    }
    g.computeVertexNormals();
    const n = g.attributes.normal; // close the seam where the sphere's first and last columns meet
    for (let j = 0; j <= 52; j++) { const a = j * W1, b = a + 72, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    return g;
  }
  /* Front surface of a head as a height map, so eyes, mouths and paint sit exactly on the sculpt. */
  function front(geo) {
    const n = 90, p = geo.attributes.position, ix = geo.index.array; geo.computeBoundingBox();
    const b = geo.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y, z = new Float32Array(n * n).fill(-9);
    for (let t = 0; t < ix.length; t += 3) {
      const q = [0, 1, 2].map(k => [(p.getX(ix[t + k]) - b.min.x) / w * (n - 1), (p.getY(ix[t + k]) - b.min.y) / h * (n - 1), p.getZ(ix[t + k])]);
      if (q[0][2] < 0 && q[1][2] < 0) continue;
      const den = (q[1][1] - q[2][1]) * (q[0][0] - q[2][0]) + (q[2][0] - q[1][0]) * (q[0][1] - q[2][1]); if (Math.abs(den) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0]))), x1 = Math.min(n - 1, Math.ceil(Math.max(q[0][0], q[1][0], q[2][0]))), y0 = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1]))), y1 = Math.min(n - 1, Math.ceil(Math.max(q[0][1], q[1][1], q[2][1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const A = ((q[1][1] - q[2][1]) * (x - q[2][0]) + (q[2][0] - q[1][0]) * (y - q[2][1])) / den, B = ((q[2][1] - q[0][1]) * (x - q[2][0]) + (q[0][0] - q[2][0]) * (y - q[2][1])) / den, C = 1 - A - B; if (A < -0.01 || B < -0.01 || C < -0.01) continue; const v = A * q[0][2] + B * q[1][2] + C * q[2][2]; if (v > z[y * n + x]) z[y * n + x] = v; }
    }
    const at = (i, j) => Math.max(0, z[Math.max(0, Math.min(n - 1, j)) * n + Math.max(0, Math.min(n - 1, i))]);
    return (x, y) => { const u = (x - b.min.x) / w * (n - 1), v = (y - b.min.y) / h * (n - 1), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - c) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * c; };
  }
  /* A flat outline laid over the face, centred on its own middle so it can be scaled. */
  function patch(g, pts, mat, surf, lift, rings) {
    rings = rings || 6; const n = pts.length, cx = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n, z0 = surf(cx, cy), pos = [0, 0, lift], uv = [0.5, 0.5], ix = [];
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0; uv[0] = (cx - x0) / w; uv[1] = (cy - y0) / h;
    for (let r = 1; r <= rings; r++) for (const [a, b] of pts) { const k = r / rings, x = cx + (a - cx) * k, y = cy + (b - cy) * k; pos.push(x - cx, y - cy, surf(x, y) - z0 + lift); uv.push((x - x0) / w, (y - y0) / h); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(0, 1 + i, 1 + j); for (let r = 1; r < rings; r++) { const a = 1 + (r - 1) * n, b = 1 + r * n; ix.push(a + i, b + i, b + j, a + i, b + j, a + j); } }
    const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
    const m = add(g, geo, mat, cx, cy, z0); m.castShadow = false; return m;
  }
  const oval = (x, y, a, b, n) => Array.from({ length: n || 32 }, (_, i) => [x + Math.cos(i / (n || 32) * TAU) * a, y + Math.sin(i / (n || 32) * TAU) * b]);

  /* ---------- faces ---------- */
  /* Eyeball picture, mapped straight on from the front: white, veined iris, dark ring, pupil. */
  const irises = {};
  const eyeMat = (c, glow) => irises[c + !!glow] || (irises[c + !!glow] = gloss('#fff', Object.assign({ roughness: 0.06, map: picture(256, 256, x => {
    const g = x.createRadialGradient(128, 128, 60, 128, 128, 128), k = new T.Color(c); g.addColorStop(0, '#fffdf8'); g.addColorStop(0.75, '#f6efe6'); g.addColorStop(1, '#d8c2c0'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const hex = f => '#' + k.clone().multiplyScalar(f).getHexString(), i = x.createRadialGradient(128, 140, 8, 128, 128, 72); i.addColorStop(0, '#' + k.clone().lerp(new T.Color('#fff'), 0.45).getHexString()); i.addColorStop(0.6, hex(1)); i.addColorStop(1, hex(0.35)); x.fillStyle = i; x.beginPath(); x.arc(128, 128, 72, 0, TAU); x.fill();
    x.lineWidth = 2; for (let a = 0; a < 60; a++) { const t = a / 60 * TAU; x.strokeStyle = a % 2 ? '#ffffff38' : '#00000030'; x.beginPath(); x.moveTo(128 + Math.cos(t) * 34, 128 + Math.sin(t) * 34); x.lineTo(128 + Math.cos(t) * (58 + a % 3 * 5), 128 + Math.sin(t) * (58 + a % 3 * 5)); x.stroke(); }
    x.strokeStyle = '#1a0a1a'; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 71, 0, TAU); x.stroke(); x.fillStyle = '#0a0510'; x.beginPath(); x.arc(128, 128, 36, 0, TAU); x.fill();
  }) }, glow ? { emissive: c, emissiveIntensity: 0.12 } : {})));
  const eyeball = (() => { const g = new T.SphereGeometry(1, 36, 26), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 2 + 0.5, p.getY(i) / 2 + 0.5); return g; })();
  const lidUp = new T.SphereGeometry(1.1, 30, 16, 0, TAU, 0, Math.PI / 2), lidLow = new T.SphereGeometry(1.08, 30, 12, 0, TAU, Math.PI / 2, Math.PI / 2);

  /* o: eyes [[x, y, r]], iris, mouth y, mw half width, brow and lid materials, lip material, fang (teeth style) */
  function face(h, u, geo, mat, o) {
    const surf = u.surf = front(geo); u.eyes = []; u.lids = []; u.lows = []; u.brows = []; u.browY = [];
    for (const [x, y, r] of o.eyes) {
      const e = new T.Group(); e.position.set(x, y, surf(x, y) - r * 0.4); h.add(e);
      const look = new T.Group(); e.add(look); add(look, eyeball, eyeMat(o.iris, o.glow), 0, 0, 0, r);
      add(e, ball, M.glint, r * 0.26, r * 0.36, r * 0.93, r * 0.12).castShadow = false; add(e, ball, M.glint, -r * 0.24, -r * 0.24, r * 0.96, r * 0.055).castShadow = false;
      const lm = o.lid || mat, up = add(e, lidUp, lm, 0, 0, 0, r, [-1.4, 0, 0]), lo = add(e, lidLow, lm, 0, 0, 0, r, [1.15, 0, 0]);
      u.eyes.push(look); u.lids.push(up); u.lows.push(lo);
      if (o.brow) { const s = x < 0 ? -1 : 1, w = r * (o.browW || 1.15) * 0.8, by = y + r * 1.42, g = new T.Group(); g.position.set(x, by, Math.max(surf(x, by), surf(x, y) - r * 0.1) + r * 0.22); add(g, horn(curve([[-s * w, r * 0.06, 0.01], [0, r * 0.2, 0.02], [s * w, -r * 0.12, -r * 0.24]]), r * 0.24, r * 0.09, 14, 10), o.brow); add(g, ball, o.brow, -s * w, r * 0.06, 0.01, r * 0.235); h.add(g); u.brows.push(g); u.browY.push(by); }
    }
    const y = o.mouth, k = o.mw || 0.2, at = (x, yy) => surf(x, yy) + 0.012, lip = o.lip || M.line, arc = f => tube(Array.from({ length: 9 }, (_, i) => { const x = (i / 4 - 1) * k * f.w, yy = y + f.y(i / 4 - 1) * k; return [x, yy, at(x, yy)]; }), f.r || 0.02);
    const rim = (g, pts, r) => add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], at(p[0], p[1]))), true), 48, r || 0.018, 8, true), lip);
    const dish = (w, d, top) => { const p = []; for (let i = 0; i <= 14; i++) { const x = 1 - i / 7; p.push([x * w, y + top - 0.12 * d * (1 - x * x)]); } for (let i = 1; i < 18; i++) { const a = Math.PI + i / 18 * Math.PI; p.push([Math.cos(a) * w, y + top + Math.sin(a) * d]); } return p; };
    const teeth = (g, w, d, top) => { const row = []; for (let i = 0; i <= 12; i++) { const x = 1 - i / 6; row.push([x * w * 0.9, y + top - 0.015 - 0.12 * d * (1 - x * x)]); } for (let i = 0; i <= 12; i++) { const x = -1 + i / 6; row.push([x * w * 0.84, y + top - 0.015 - d * (0.16 + 0.2 * Math.sqrt(1 - x * x * 0.98))]); } patch(g, row, M.tooth, surf, 0.016, 4); };
    const group = f => { const g = new T.Group(); f(g); h.add(g); return g; };
    u.mouths = {
      smile: group(g => { add(g, arc({ w: 1, y: t => 0.42 * t * t - 0.24 }), lip); for (const s of [-1, 1]) add(g, ball, lip, s * k, y + 0.18 * k, at(s * k, y + 0.18 * k), 0.026); }),
      smirk: group(g => { add(g, arc({ w: 0.9, y: t => 0.3 * t + 0.22 * t * t - 0.1 }), lip); add(g, ball, lip, k * 0.9, y + 0.4 * k, at(k * 0.9, y + 0.4 * k), 0.028); }),
      frown: group(g => { add(g, arc({ w: 0.8, y: t => -0.42 * t * t + 0.08 }), lip); }),
      open: group(g => { const p = oval(0, y - 0.02, k * 0.5, k * 0.62); patch(g, p, M.mouth, surf, 0.008); patch(g, oval(0, y - 0.02 - k * 0.32, k * 0.32, k * 0.2), M.tongue, surf, 0.014, 4); rim(g, p); }),
      laugh: group(g => { const p = dish(k * 1.08, k * 1.02, k * 0.28); patch(g, p, M.mouth, surf, 0.008); patch(g, oval(0, y - k * 0.42, k * 0.55, k * 0.22), M.tongue, surf, 0.013, 4); if (!o.gums) teeth(g, k * 1.08, k * 1.02, k * 0.28); rim(g, p); }),
      grit: group(g => { const p = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * TAU, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.5 * k * 0.86, y - 0.02 + Math.sign(s) * Math.abs(s) ** 0.6 * k * 0.34 - 0.18 * k * c * c]; }); patch(g, p, M.tooth, surf, 0.01, 5); rim(g, p); add(g, arc({ w: 0.8, y: t => -0.18 * t * t - 0.1, r: 0.007 }), M.line); for (let i = -2; i <= 2; i++) { const x = i * k * 0.3, t = i * 0.35; add(g, tube([[x, y + k * (0.18 - 0.18 * t * t), at(x, y + 0.02)], [x, y - 0.02 - k * 0.12, at(x, y - 0.02)], [x, y - k * (0.4 + 0.18 * t * t), at(x, y - 0.06)]], 0.006, 6), M.line); } }),
    };
    for (const n in u.mouths) { const g = u.mouths[n], c = V3(0, y, surf(0, y)); g.children.forEach(m => m.position.sub(c)); g.position.copy(c); }
  }

  /* ---------- arms: two jointed segments and a hand that can reach any point ---------- */
  const seg = (a, b) => new T.CylinderGeometry(a, b, 1, 18), Y = V3(0, 1, 0), v1 = V3(), v2 = V3(), v3 = V3(), v4 = V3(), v5 = V3(), qa = new T.Quaternion();
  const finger = new T.CapsuleGeometry(0.027, 0.075, 6, 10);
  function hand(mat, s, k) {
    const g = new T.Group(); add(g, ball, mat, 0, 0.055, 0, [0.085, 0.088, 0.062]);
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.05; add(g, finger, mat, x, 0.145 - Math.abs(i - 1) * 0.012, 0.024, 1, [0.55, 0, -x * 2.4]); }
    add(g, finger, mat, -s * 0.088, 0.06, 0.03, [1.05, 0.85, 1.05], [0.35, 0, s * 0.85]); g.scale.setScalar(k || 1); return g;
  }
  /* o: at [x, y, z] of the right-hand-side shoulder, len, sleeve, cuff, hand materials, r radius, big hand scale */
  function arms(b, u, o) {
    const r = o.r || 0.075, len = o.len || 0.46; u.arms = [-1, 1].map(s => {
      const g = new T.Group(); b.add(g);
      const a = { s, g, len, sh: V3(s * o.at[0], o.at[1], o.at[2] || 0), up: add(g, seg(r * 1.2, r * 0.95), o.sleeve), lo: add(g, seg(r * 0.95, r * 0.82), o.fore || o.sleeve), el: add(g, ball, o.sleeve, 0, 0, 0, r * 0.98), cap: add(g, ball, o.sleeve, 0, 0, 0, r * (o.puff || 1.3)), hand: hand(o.hand, s, o.big), p: V3(s * 0.4, 0.3, 0.5), v: V3() };
      a.cap.position.copy(a.sh); g.add(a.hand);
      if (o.cuff) { a.cuff = new T.Group(); add(a.cuff, new T.TorusGeometry(r * 0.98, r * 0.34, 10, 26).rotateX(Math.PI / 2), o.cuff); g.add(a.cuff); }
      return a;
    });
    u.hands = u.arms.map(a => a.hand);
  }
  const stretch = (m, a, b) => { m.position.addVectors(a, b).multiplyScalar(0.5); v5.subVectors(b, a); const l = v5.length() || 1e-3; m.scale.y = l; m.quaternion.setFromUnitVectors(Y, v5.divideScalar(l)); };
  function reach(a) {
    v1.subVectors(a.p, a.sh); let L = v1.length() || 1e-3; const l = Math.max(a.len, L * 0.505), up = Math.sqrt(Math.max(0, l * l - L * L / 4)); v1.divideScalar(L);
    v2.set(a.s * 0.9, -0.75, -0.25).addScaledVector(v1, -v2.dot(v1)).normalize(); v3.addVectors(a.sh, a.p).multiplyScalar(0.5).addScaledVector(v2, up);
    a.el.position.copy(v3); stretch(a.up, a.sh, v3); stretch(a.lo, v3, a.p); a.up.scale.y *= -1; a.lo.scale.y *= -1; // wide end toward the shoulder
    v4.subVectors(a.p, v3).normalize(); a.hand.position.copy(a.p); a.hand.quaternion.setFromUnitVectors(Y, v4); if (a.curl) a.hand.quaternion.multiply(qa.setFromAxisAngle(v5.set(1, 0, 0), a.curl)); if (a.turn) a.hand.quaternion.multiply(qa.setFromAxisAngle(v5.set(0, 1, 0), a.turn));
    if (a.cuff) { a.cuff.position.copy(a.p).addScaledVector(v4, -0.035); a.cuff.quaternion.setFromUnitVectors(Y, v4); }
  }
  W.sculpt = { V, V3, TAU, canvas, picture, skin, gloss, cloth, metal, M, ball, add, lathe, curve, tube, horn, blob, front, patch, oval, face, arms, eyeMat };

  /* ---------- the seven ---------- */
  const MAKE = [
    function grubb(b, h, u) { // goblin in a purple waistcoat
      const m = skin('#9dbf2c'), dark = skin('#5f8a26'), vest = cloth('#5b2f9a'), trim = M.gold;
      add(b, lathe([[0.02, 0], [0.46, 0.02], [0.5, 0.26], [0.4, 0.55], [0.2, 0.74], [0.05, 0.76]]), m);
      add(b, new T.SphereGeometry(1, 40, 24, 1.95, TAU - 0.76, 0.42, 2.2), vest, 0, 0.32, 0, [0.53, 0.47, 0.51]); vest.side = T.DoubleSide;
      for (const s of [-1, 1]) add(b, tube([[s * 0.13, 0.7, 0.23], [s * 0.2, 0.5, 0.44], [s * 0.21, 0.3, 0.5], [s * 0.19, 0.08, 0.47]], 0.022), trim);
      add(b, new T.TorusGeometry(0.5, 0.05, 12, 44), cloth('#4a2a18'), 0, 0.13, 0, [1, 0.97, 1], [Math.PI / 2, 0, 0]); add(b, new T.BoxGeometry(0.16, 0.13, 0.05), trim, 0, 0.13, 0.52);
      const geo = blob(0.6, 0.47, 0.5, 0.42, [[0.34, 0.3, 0.34, 0.2, 0.07], [0.22, 0.7, 0.36, 0.17, 0.05], [0, 0.16, 0.42, 0.22, 0.07], [0.24, 0.53, 0.46, 0.13, -0.05]], true); add(h, geo, m);
      const hair = gloss('#ff7a1f', { roughness: 0.4 }); for (let i = 0; i < 7; i++) { const z = 0.3 - i * 0.12, l = 0.36 - Math.abs(i - 2) * 0.035, y = 0.42 + 0.47 * Math.sqrt(Math.max(0, 1 - (z / 0.5) ** 2)) - 0.04; for (const s of [-1, 0, 1]) add(h, horn(curve([[0, 0, 0], [s * 0.035, l * 0.5, -0.02], [s * 0.075, l * (s ? 0.82 : 1), -0.13]]), 0.055, 0.006, 10, 8), hair, s * 0.045, y, z); }
      for (const s of [-1, 1]) {
        const e = new T.Shape(); e.moveTo(0, -0.17); e.bezierCurveTo(0.3, -0.24, 0.62, -0.02, 0.84, 0.2); e.bezierCurveTo(0.6, 0.18, 0.5, 0.22, 0.42, 0.16); e.bezierCurveTo(0.28, 0.24, 0.12, 0.24, 0, 0.17); e.closePath();
        const ear = new T.ExtrudeGeometry(e, { depth: 0.05, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 5, curveSegments: 18 }), g = new T.Group(); g.position.set(s * 0.5, 0.48, -0.04); g.scale.x = s; g.rotation.set(0, -s * 0.35, s * 0.06); h.add(g); (u.ears = u.ears || []).push(g);
        const em = add(g, ear, m); em.material = m.clone(); em.material.side = T.DoubleSide; const inner = add(g, new T.ShapeGeometry(e, 18), dark, 0.06, 0.004, 0.092, [0.72, 0.62, 1]); inner.material = dark.clone(); inner.material.side = T.DoubleSide;
        if (s > 0) add(g, new T.TorusGeometry(0.065, 0.017, 10, 24), M.gold, 0.45, -0.16, 0.03);
      }
      add(h, blob(0.12, 0.12, 0.16, 0, [[0.09, -0.05, 0.05, 0.07, 0.045]], true), dark, 0, 0.37, 0.56); for (const s of [-1, 1]) add(h, ball, M.mouth, s * 0.055, 0.29, 0.62, [0.022, 0.016, 0.02]);
      const wart = skin('#b9d64a'); for (const [x, y, r] of [[0.36, 0.6, 0.026], [-0.42, 0.36, 0.03], [-0.36, 0.42, 0.018]]) add(h, ball, wart, x, y, front(geo)(x, y), r);
      face(h, u, geo, m, { eyes: [[-0.215, 0.56, 0.15], [0.215, 0.56, 0.15]], iris: '#ffb21a', brow: skin('#40600f'), mouth: 0.17, mw: 0.27 });
      const tusk = new T.ConeGeometry(0.04, 0.17, 16); for (const s of [-1, 1]) add(h, tusk, M.tooth, s * 0.19, 0.21, u.surf(s * 0.19, 0.2) + 0.015, 1, [0.12, 0, -s * 0.14]);
      arms(b, u, { at: [0.4, 0.56, 0.02], sleeve: m, hand: m, cuff: M.gold, puff: 1.5 }); return m;
    },
    function mossy(b, h, u) { // mushroom with a leaf scarf
      const m = skin('#f6e3c6'), cap = gloss('#cf2450', { roughness: 0.28, bumpMap: skinBump(), bumpScale: 0.8 }), under = new T.MeshStandardMaterial({ color: '#ffd9e6', emissive: '#ff6fa5', emissiveIntensity: 0.3, roughness: 0.7, side: T.DoubleSide }), leaf = cloth('#4f9d3a', { side: T.DoubleSide });
      add(b, lathe([[0.02, 0], [0.42, 0.02], [0.42, 0.24], [0.33, 0.55], [0.26, 0.76], [0.05, 0.8]]), m);
      const lf = new T.Shape(); lf.moveTo(0, 0); lf.quadraticCurveTo(0.12, -0.12, 0, -0.32); lf.quadraticCurveTo(-0.12, -0.12, 0, 0); const lg = new T.ShapeGeometry(lf, 10);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) { const a = (i + r * 0.5) / 13 * TAU, q = 0.31 + r * 0.02; add(b, lg, leaf, Math.sin(a) * q, 0.74 - r * 0.05, Math.cos(a) * q, 1, [-0.5 - r * 0.15, a, 0]).rotation.order = 'YXZ'; } add(b, ball, gloss('#ffb23c'), 0, 0.68, 0.36, 0.06);
      const geo = blob(0.46, 0.44, 0.43, 0.28, [[0.26, 0.16, 0.32, 0.17, 0.055], [0, 0.08, 0.38, 0.14, 0.03]], true); add(h, geo, m);
      const top = u.wobble = new T.Group(); top.rotation.x = -0.34; top.position.set(0, 0.12, 0); h.add(top); // tipped back so the face shows from above
      const cg = lathe([[0.84, 0.42], [0.92, 0.5], [0.86, 0.74], [0.56, 1.04], [0.24, 1.16], [0.02, 1.18]], 64); add(top, cg, cap);
      const gill = new T.CylinderGeometry(0.87, 0.28, 0.11, 96, 1, true), gp = gill.attributes.position; for (let i = 0; i < gp.count; i++) if (i % 2) gp.setY(i, gp.getY(i) + 0.035); gill.computeVertexNormals(); add(top, gill, under, 0, 0.44, 0);
      const prof = new T.SplineCurve([[0.84, 0.42], [0.92, 0.5], [0.86, 0.74], [0.56, 1.04], [0.24, 1.16], [0.02, 1.18]].map(p => V(...p))), dot = gloss('#fff3ec', { roughness: 0.4 });
      for (const [a, t, r] of [[0.3, 0.42, 0.13], [-0.55, 0.52, 0.1], [1.1, 0.5, 0.11], [-1.3, 0.38, 0.13], [2.3, 0.5, 0.14], [-0.1, 0.72, 0.11], [-2.4, 0.45, 0.12], [0.75, 0.3, 0.07], [-0.85, 0.28, 0.075], [1.75, 0.34, 0.09], [3.1, 0.62, 0.12]]) { const p = prof.getPoint(t), n = prof.getTangent(t), d = add(top, ball, dot, Math.sin(a) * p.x, p.y, Math.cos(a) * p.x, [r, r, r * 0.17]); d.lookAt(d.position.clone().add(V3(Math.sin(a) * n.y, -n.x, Math.cos(a) * n.y))); }
      face(h, u, geo, m, { eyes: [[-0.17, 0.32, 0.128], [0.17, 0.32, 0.128]], iris: '#7a3cc2', brow: skin('#b98a5e'), browW: 0.7, mouth: 0.1, mw: 0.14, gums: 1 });
      const blush = new T.MeshStandardMaterial({ color: '#ff8fa0', roughness: 0.7, transparent: true, opacity: 0.55 }); for (const s of [-1, 1]) patch(h, oval(s * 0.29, 0.17, 0.07, 0.045), blush, u.surf, 0.006, 3); add(h, ball, m, 0, 0.21, u.surf(0, 0.21), [0.045, 0.036, 0.04]);
      arms(b, u, { at: [0.3, 0.56, 0.02], sleeve: m, hand: m, r: 0.066 }); return m;
    },
    function pickle(b, h, u) { // pickle with a fighter's headband and wrapped wrists
      const m = skin('#3f9d4f', { clearcoat: 0.9, clearcoatRoughness: 0.15 }), pale = skin('#8fd070', { clearcoat: 0.9 }), band = cloth('#e8392c'), wrap = cloth('#f3e7cf');
      add(b, lathe([[0.02, 0], [0.36, 0.02], [0.43, 0.3], [0.41, 0.75], [0.3, 0.85]]), m);
      add(b, new T.TorusGeometry(0.43, 0.055, 12, 44), band, 0, 0.16, 0, [1, 1, 1.5], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) add(b, new T.CapsuleGeometry(0.04, 0.2, 4, 10), band, s * 0.07, 0.05, 0.46, [1, 1, 0.5], [0.1, 0, s * 0.4]); add(b, ball, band, 0, 0.17, 0.47, [0.075, 0.065, 0.05]);
      const geo = blob(0.43, 0.66, 0.42, 0.38, [[0.24, 0.24, 0.34, 0.15, 0.045], [0, 0.08, 0.38, 0.16, 0.035], [0.1, 1, -0.05, 0.2, 0.02]], false); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.05 * Math.sin((p.getY(i) + 0.2) * 1.6)); geo.computeVertexNormals(); } add(h, geo, m);
      const f = front(geo); for (let i = 0; i < 64; i++) { const a = i * 2.4, y = -0.1 + (i * 0.618 % 1) * 1.05, q = 0.42 * Math.sqrt(Math.max(0.03, 1 - ((y - 0.38) / 0.66) ** 2)), x = Math.sin(a) * q; if (Math.cos(a) > 0.35 && y > 0.02 && y < 0.72) continue; if (Math.abs(y - 0.73) < 0.09) continue; const r = 0.02 + (i % 4) * 0.007; add(h, ball, i % 3 ? m : pale, x + 0.05 * Math.sin((y + 0.2) * 1.6), y, Math.cos(a) * q * 0.98, [r, r, r]); }
      add(h, tube([[0.06, 1.0, 0], [0.09, 1.1, -0.01], [0.16, 1.15, -0.03]], 0.03), skin('#6a8f35'));
      add(h, new T.TorusGeometry(0.385, 0.062, 14, 44), band, 0.05, 0.73, 0, [1, 1, 1.35], [Math.PI / 2, 0, 0]); add(h, ball, band, 0.38, 0.74, -0.2, [0.07, 0.065, 0.06]);
      u.tails = [0, 1].map(i => { const g = new T.Group(); g.position.set(0.41, 0.73, -0.23); h.add(g); add(g, horn(curve([[0, 0, 0], [0.12, -0.03 - i * 0.07, -0.05], [0.26, 0.02 - i * 0.16, -0.08], [0.4, -0.06 - i * 0.2, -0.05]]), 0.045, 0.06, 14, 8), band, 0, 0, 0, [1, 1, 0.45]); return g; });
      face(h, u, geo, m, { eyes: [[-0.135, 0.47, 0.135], [0.18, 0.47, 0.135]], iris: '#1c6fd6', brow: skin('#1f5a2c'), mouth: 0.19, mw: 0.18 });
      add(h, ball, skin('#58b85c'), 0.03, 0.34, f(0.03, 0.34) + 0.02, [0.06, 0.05, 0.06]);
      arms(b, u, { at: [0.38, 0.62, 0.02], sleeve: m, fore: wrap, hand: m, cuff: band }); return m;
    },
    function baron(b, h, u) { // a gentleman with a top hat, moustache and monocle
      const m = skin('#a68aec'), silk = cloth('#2c1a45', { roughness: 0.5 }), red = cloth('#b51f3c', { side: T.DoubleSide }), felt = cloth('#1e1230', { roughness: 0.55 }), hair = gloss('#4b2f8f', { roughness: 0.35 });
      add(b, lathe([[0.02, 0], [0.5, 0.02], [0.52, 0.28], [0.36, 0.6], [0.16, 0.74], [0.05, 0.76]]), silk);
      const shirt = gloss('#fbf6ea', { roughness: 0.6, clearcoat: 0.1 }); add(b, ball, shirt, 0, 0.36, 0.27, [0.19, 0.34, 0.235]);
      for (const s of [-1, 1]) { const l = new T.Shape(); l.moveTo(0, 0); l.lineTo(0.17, -0.06); l.lineTo(0.12, -0.18); l.lineTo(0.17, -0.2); l.lineTo(0.03, -0.42); l.closePath(); const g = add(b, new T.ExtrudeGeometry(l, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 }), felt, s * 0.07, 0.68, 0.33, [s, 1, 1], [-0.36, s * 0.35, 0]); g.material = felt.clone(); g.material.side = T.DoubleSide; }
      for (const y of [0.44, 0.3, 0.16]) add(b, ball, M.gold, 0, y, 0.5, 0.026);
      const collar = new T.CylinderGeometry(0.5, 0.26, 0.36, 40, 1, true, 0.75, TAU - 1.5); add(b, collar, red, 0, 0.78, -0.04, 1, [-0.1, 0, 0]); const c2 = add(b, collar, felt.clone(), 0, 0.775, -0.05, [1.04, 1, 1.04], [-0.1, 0, 0]); c2.material.side = T.BackSide; c2.material.side = T.DoubleSide;
      const bow = blob(0.12, 0.085, 0.05, 0, [[0.1, 0, 0, 0.07, 0.025]], false), bm = gloss('#e5344a', { roughness: 0.45 }); for (const s of [-1, 1]) add(b, bow, bm, s * 0.11, 0.63, 0.41, [s, 1.05, 1]); add(b, ball, M.gold, 0, 0.63, 0.45, 0.042);
      const geo = blob(0.5, 0.48, 0.47, 0.4, [[0.3, 0.27, 0.32, 0.17, 0.05], [0, 0.04, 0.36, 0.17, 0.07], [0.2, 0.62, 0.4, 0.12, 0.02]], true); add(h, geo, m);
      const hat = u.wobble = new T.Group(); hat.position.set(0.02, 0.72, -0.02); hat.rotation.set(-0.12, 0, 0.09); h.add(hat);
      add(hat, lathe([[0.02, 0.07], [0.36, 0.07], [0.37, 0.4], [0.44, 0.72], [0.4, 0.76], [0.02, 0.74]], 56), felt); add(hat, lathe([[0.34, 0.08], [0.5, 0.05], [0.63, 0.06], [0.7, 0.14], [0.68, 0.16], [0.6, 0.1], [0.45, 0.09], [0.36, 0.13]], 56), felt); add(hat, new T.CylinderGeometry(0.386, 0.376, 0.13, 56, 1, true), cloth('#ff6a45'), 0, 0.18, 0); add(hat, ball, M.gold, 0.2, 0.18, 0.33, [0.06, 0.06, 0.03], [0, 0.55, 0]);
      const plume = u.tails = [new T.Group()]; plume[0].position.set(-0.34, 0.2, 0.1); hat.add(plume[0]); add(plume[0], horn(curve([[0, 0, 0], [-0.1, 0.24, -0.04], [-0.2, 0.42, -0.14], [-0.36, 0.44, -0.24]]), 0.05, 0.012, 20, 10), gloss('#ff9a6e', { roughness: 0.6 }), 0, 0, 0, [1, 1, 0.5]);
      for (const s of [-1, 1]) { add(h, ball, m, s * 0.5, 0.42, -0.02, [0.06, 0.11, 0.08]); add(h, ball, hair, s * 0.45, 0.52, 0.08, [0.07, 0.17, 0.12]); }
      face(h, u, geo, m, { eyes: [[-0.18, 0.49, 0.132], [0.18, 0.49, 0.132]], iris: '#18a08c', brow: hair, mouth: 0.12, mw: 0.14 });
      add(h, blob(0.075, 0.08, 0.1, 0, [[0.05, -0.03, 0.03, 0.04, 0.02]], true), skin('#bb9ff5'), 0, 0.36, u.surf(0, 0.36) + 0.05);
      for (const s of [-1, 1]) add(h, horn(curve([[0.01 * s, 0.25, u.surf(0, 0.25) + 0.04], [s * 0.14, 0.205, u.surf(0.14, 0.2) + 0.05], [s * 0.3, 0.24, u.surf(0.3, 0.24) + 0.04], [s * 0.39, 0.35, u.surf(0.36, 0.33) + 0.06], [s * 0.33, 0.4, u.surf(0.33, 0.4) + 0.07]]), 0.058, 0.012, 26, 12), hair);
      add(h, new T.TorusGeometry(0.168, 0.02, 14, 48), M.gold, 0.18, 0.49, u.surf(0.18, 0.49) + 0.05, 1, [0, 0.25, 0]); add(h, tube([[0.33, 0.44, 0.43], [0.44, 0.2, 0.42], [0.38, -0.02, 0.4], [0.24, -0.12, 0.42]], 0.008), M.gold);
      arms(b, u, { at: [0.36, 0.57, 0.02], sleeve: silk, hand: gloss('#fbf6ea', { roughness: 0.6, clearcoat: 0.1 }), cuff: M.gold, puff: 1.45 }); return m;
    },
    function tooth(b, h, u) { // imp with one proud fang and a studded vest
      const m = skin('#e8502e'), pale = skin('#ffa06c'), hornM = gloss('#ffe2a8', { roughness: 0.35 }), dk = skin('#7c1c10'), lea = cloth('#3a2030', { roughness: 0.5, side: T.DoubleSide }), stud = metal('#e4e8ee');
      add(b, lathe([[0.02, 0], [0.5, 0.02], [0.52, 0.28], [0.36, 0.6], [0.16, 0.74], [0.04, 0.76]]), m); add(b, ball, pale, 0, 0.3, 0.3, [0.26, 0.3, 0.235]);
      add(b, new T.SphereGeometry(1, 40, 24, 2.2, TAU - 1.26, 0.46, 1.9), lea, 0, 0.32, 0, [0.555, 0.46, 0.53]);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = s * (0.75 + i * 0.32); add(b, new T.ConeGeometry(0.035, 0.1, 10), stud, Math.sin(a) * 0.42, 0.66 - i * 0.025, Math.cos(a) * 0.36, 1, [Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7]); }
      const geo = blob(0.61, 0.45, 0.48, 0.4, [[0.38, 0.26, 0.28, 0.2, 0.08], [0, 0.08, 0.4, 0.24, 0.08], [0.23, 0.66, 0.36, 0.15, 0.045], [0.22, 0.48, 0.46, 0.12, -0.035]], true); add(h, geo, m);
      const hc = curve([[0, 0, 0], [0.17, 0.12, 0], [0.24, 0.34, 0.02], [0.1, 0.56, 0.08]]); for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * 0.34, 0.68, 0.02); g.scale.x = s; h.add(g); const hm = hornM.clone(); hm.side = T.DoubleSide; add(g, horn(hc, 0.13, 0.012, 26, 18), hm); for (let i = 1; i < 6; i++) { const t = i * 0.12, r = new T.Mesh(new T.TorusGeometry(0.13 * (1 - t) + 0.006, 0.012, 8, 24), skin('#d9a860')); r.position.copy(hc.getPointAt(t)); r.lookAt(r.position.clone().add(hc.getTangentAt(t))); g.add(r); } add(g, new T.TorusGeometry(0.125, 0.045, 10, 26), dk, 0, 0, 0, 1, [Math.PI / 2, 0.5, 0]); }
      for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * 0.56, 0.42, -0.04); g.rotation.z = -s * 1.1; h.add(g); (u.ears = u.ears || []).push(g); add(g, new T.ConeGeometry(0.13, 0.42, 20), m, 0, 0.16, 0, [1, 1, 0.45]); add(g, new T.ConeGeometry(0.08, 0.3, 20), dk, 0, 0.13, 0.035, [1, 1, 0.4]); }
      face(h, u, geo, m, { eyes: [[-0.21, 0.49, 0.142], [0.21, 0.49, 0.142]], iris: '#ffd21a', glow: 1, brow: dk, browW: 1.3, mouth: 0.17, mw: 0.27 });
      add(h, blob(0.07, 0.05, 0.06, 0, [[0.05, -0.01, 0.02, 0.04, 0.025]], true), dk, 0, 0.33, u.surf(0, 0.33) + 0.02);
      add(h, horn(curve([[0, 0.09, 0], [0, 0, 0.025], [0.005, -0.11, 0.0]]), 0.048, 0.006, 12, 12), M.tooth, 0.12, 0.16, u.surf(0.12, 0.16) + 0.02);
      const fr = skin('#c23a1e'); for (const s of [-1, 1]) for (const [x, y] of [[0.37, 0.3], [0.44, 0.34], [0.42, 0.26]]) add(h, ball, fr, s * x, y, u.surf(s * x, y), 0.016);
      const tail = u.tails = [new T.Group()]; tail[0].position.set(0.3, 0.12, -0.38); b.add(tail[0]); add(tail[0], horn(curve([[0, 0, 0], [0.32, 0.05, -0.1], [0.5, 0.42, -0.1], [0.42, 0.8, -0.05]]), 0.06, 0.025, 24, 10), m); add(tail[0], new T.ConeGeometry(0.1, 0.2, 4), dk, 0.4, 0.88, -0.05, [1, 1, 0.45], [0, 0, 0.2]);
      arms(b, u, { at: [0.4, 0.56, 0.02], sleeve: m, hand: m, cuff: lea, puff: 1.4 }); return m;
    },
    function wobbles(b, h, u) { // a water drop with a goldfish living inside
      const m = new T.MeshPhysicalMaterial({ color: '#4fc3f2', roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.62, iridescence: 0.8, iridescenceIOR: 1.35, emissive: '#0b5f9c', emissiveIntensity: 0.4, depthWrite: false }), solid = gloss('#58cbf6', { roughness: 0.05, transparent: true, opacity: 0.9, emissive: '#0b5f9c', emissiveIntensity: 0.35 });
      add(b, lathe([[0.02, 0], [0.62, 0.02], [0.64, 0.1], [0.5, 0.26], [0.42, 0.44], [0.3, 0.54], [0.02, 0.56]]), solid);
      const geo = lathe([[0.001, -0.24], [0.38, -0.16], [0.57, 0.16], [0.48, 0.52], [0.24, 0.84], [0.1, 1.06], [0.001, 1.24]], 64); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.max(0, y - 0.7); p.setX(i, p.getX(i) + k * k * 0.45); } geo.computeVertexNormals(); } add(h, geo, m).renderOrder = 3;
      const fish = u.fish = new T.Group(), fm = gloss('#ff8a1f', { roughness: 0.3 }); add(fish, ball, fm, 0, 0, 0, [0.1, 0.065, 0.045]); const fin = new T.ConeGeometry(0.06, 0.1, 12); add(fish, fin, fm, -0.12, 0, 0, [1, 1, 0.3], [0, 0, -Math.PI / 2]); add(fish, fin, fm, 0, 0.065, 0, [0.7, 0.6, 0.3]); for (const s of [-1, 1]) add(fish, ball, M.glint, 0.065, 0.015, s * 0.034, 0.014); fish.position.set(0, 0.66, 0.02); h.add(fish);
      const bub = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.02, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false }); u.bubbles = [[-0.3, 0.05, 0.1, 0.05], [0.25, 0.55, 0.05, 0.042], [0.1, 0.8, 0.02, 0.032], [-0.12, -0.05, 0.2, 0.04], [0.32, 0.1, 0.05, 0.03], [-0.22, 0.4, 0, 0.036]].map(([x, y, z, r]) => add(h, ball, bub, x, y, z, r));
      face(h, u, geo, solid, { eyes: [[-0.19, 0.31, 0.142], [0.19, 0.31, 0.142]], iris: '#1546b8', brow: gloss('#1f86c4'), browW: 0.8, mouth: 0.05, mw: 0.19 });
      for (const s of [-1, 1]) patch(h, oval(s * 0.34, 0.12, 0.07, 0.045), new T.MeshStandardMaterial({ color: '#ff9ac0', transparent: true, opacity: 0.6 }), u.surf, 0.008, 3).renderOrder = 4; patch(h, [[-0.36, 0.5], [-0.3, 0.62], [-0.22, 0.74], [-0.2, 0.72], [-0.27, 0.58], [-0.31, 0.48]], new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.75 }), u.surf, 0.008, 3).renderOrder = 4;
      u.jelly = 1; arms(b, u, { at: [0.36, 0.42, 0.04], sleeve: solid, hand: solid, r: 0.066 }); return m;
    },
    function dot(b, h, u) { // one-eyed enamel robot
      const m = gloss('#1fa79b', { roughness: 0.25, metalness: 0.35 }), steel = metal('#d9dfe8', 0.25), dk = metal('#39424e', 0.4), or = gloss('#ff8a2a', { roughness: 0.3 });
      add(b, lathe([[0.02, 0], [0.44, 0.01], [0.5, 0.1], [0.48, 0.4], [0.34, 0.6], [0.18, 0.66]]), m); add(b, new T.TorusGeometry(0.49, 0.035, 12, 52), steel, 0, 0.12, 0, 1, [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 4; i++) add(b, new T.TorusGeometry(0.15 - (i % 2) * 0.015, 0.03, 10, 32), dk, 0, 0.62 + i * 0.045, 0, 1, [Math.PI / 2, 0, 0]);
      add(b, new T.CylinderGeometry(0.17, 0.17, 0.05, 36), steel, 0, 0.33, 0.45, 1, [Math.PI / 2 - 0.12, 0, 0]); const heart = u.heart = new T.MeshStandardMaterial({ color: '#ffd15a', emissive: '#ffa41c', emissiveIntensity: 1.6 }); add(b, new T.CylinderGeometry(0.12, 0.12, 0.05, 36), heart, 0, 0.331, 0.462, 1, [Math.PI / 2 - 0.12, 0, 0]); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; add(b, ball, dk, Math.sin(a) * 0.49, 0.22, Math.cos(a) * 0.49, 0.022); }
      const geo = blob(0.54, 0.47, 0.49, 0.42, [], false); add(h, geo, m); add(h, new T.TorusGeometry(0.515, 0.016, 8, 60), dk, 0, 0.3, 0, [1, 0.91, 1], [Math.PI / 2, 0, 0]);
      for (const s of [-1, 1]) { add(h, new T.CylinderGeometry(0.15, 0.17, 0.1, 32), steel, s * 0.53, 0.44, 0, 1, [0, 0, Math.PI / 2]); add(h, new T.CylinderGeometry(0.09, 0.09, 0.14, 28), or, s * 0.55, 0.44, 0, 1, [0, 0, Math.PI / 2]); }
      add(h, new T.TorusGeometry(0.275, 0.05, 16, 52), steel, 0, 0.52, 0.41, 1, [-0.12, 0, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; add(h, ball, dk, Math.cos(a) * 0.275, 0.52 + Math.sin(a) * 0.272, 0.455 - Math.sin(a) * 0.03, 0.017); }
      const ant = u.wobble = new T.Group(); ant.position.set(0, 0.86, 0); h.add(ant); add(ant, new T.CylinderGeometry(0.09, 0.13, 0.08, 24), steel); add(ant, tube([[0, 0, 0], [0.02, 0.12, 0], [-0.02, 0.24, 0], [0, 0.36, 0]], 0.017), steel);
      const bulb = u.bulb = new T.MeshStandardMaterial({ color: '#ff5a3c', emissive: '#ff3a1c', emissiveIntensity: 2.6 }); add(ant, ball, bulb, 0, 0.4, 0, 0.08); u.wobbleK = 1.6;
      face(h, u, geo, m, { eyes: [[0, 0.52, 0.235]], iris: '#ff8a2a', glow: 1, mouth: 0.12, mw: 0.2, lid: steel });
      arms(b, u, { at: [0.45, 0.48, 0], sleeve: steel, fore: dk, hand: or, cuff: steel, r: 0.056, big: 1.1 }); return m;
    },
  ];
  const HEAD_Y = [0.66, 0.74, 0.76, 0.72, 0.68, 0.62, 0.74];
  /* Wraps a builder in the group, body and head that poseCreature expects. */
  W.sculpt.rig = function (make, headY, seed) {
    const g = new T.Group(), b = new T.Group(), h = new T.Group(), u = g.userData; g.add(b); b.add(h); h.position.y = headY;
    const m = make(b, h, u);
    Object.assign(u, { body: b, head: h, skin: m, headY, base: m.color.clone(), seed, mood: 'idle', blink: 1 + seed % 3, size: 1, floor: 0, grow: 1, hold: V3(0, 0.42, 0.78), s: {}, tall: new T.Box3().setFromObject(g).max.y });
    return g;
  };
  W.creature = i => { i = ((i % MAKE.length) + MAKE.length) % MAKE.length; return W.sculpt.rig(MAKE[i], HEAD_Y[i], i * 1.7 + 0.4); };

  /* ---------- motion ---------- */
  /* A spring per named value, so everything settles with a little overshoot instead of stopping dead. */
  function spring(u, k, to, dt, stiff, damp) {
    const s = u.s[k] || (u.s[k] = [to, 0]);
    s[1] += ((to - s[0]) * stiff - s[1] * damp) * dt; s[0] += s[1] * dt; return s[0];
  }
  /* One-off gestures: 'throw' a card, 'flinch' at a hit, 'jump', 'grab' cards from the deck, 'point' at someone. */
  const LONG = { throw: 0.55, flinch: 0.6, jump: 0.7, grab: 0.6, point: 0.95 };
  W.react = (g, kind) => { g.userData.act = { kind, t: 0, n: LONG[kind] }; };
  const q = V3(), L = V3(), Rr = V3(), bell = t => Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
  const DARK = new T.Color('#1c171c'), ICE = new T.Color('#a8e4ff');
  const MOUTH = { idle: 'smile', happy: 'laugh', worry: 'frown', shock: 'open', sleep: 'open', angry: 'grit', soot: 'frown', cold: 'grit', think: 'smirk' };
  /* Pose for this frame. t seconds, look = world point to watch. */
  W.poseCreature = function (g, t, dt, look, calm) {
    const u = g.userData, m = u.mood === 'idle' && u.active ? 'think' : u.mood, h = u.head, b = u.body, s = u.seed, mo = calm ? 0 : 1, steps = Math.max(1, Math.ceil(dt / 0.012)), sd = dt / steps, k = 1 - Math.exp(-dt * 9);
    if (u.act) { u.act.t += dt / u.act.n; if (u.act.t >= 1) u.act = null; }
    const act = u.act, a = act ? act.t : 0, A = n => (act && act.kind === n && !calm ? bell(a) : 0), wind = act && act.kind === 'throw' && !calm ? (a < 0.3 ? -bell(a / 0.3) * 0.5 : bell((a - 0.3) / 0.7)) : 0;
    /* face */
    const talk = u.talk > t && !calm;
    if (u.mouths) { const want = talk ? (Math.sin(t * 19 + s) > -0.1 ? 'open' : 'smile') : A('flinch') > 0.1 ? 'open' : MOUTH[m] || 'smile'; for (const n in u.mouths) u.mouths[n].visible = n === want; u.mouths.open.scale.setScalar(m === 'sleep' ? 0.55 + 0.12 * Math.sin(t * 1.6) : talk ? 0.75 + 0.25 * Math.sin(t * 27) : 1); }
    u.blink -= dt; if (u.blink < -0.13) u.blink = Math.random() < 0.2 ? 0.12 : 1.5 + Math.random() * 3.5;
    const shut = m === 'sleep' ? 1 : u.blink < 0 ? 1 : m === 'happy' ? 0.2 : m === 'angry' ? 0.33 : m === 'cold' ? 0.4 : m === 'think' ? 0.24 : m === 'shock' ? -0.05 : 0.12;
    if (u.lids) for (const l of u.lids) l.rotation.x += (-1.4 + shut * 2.05 - l.rotation.x) * (u.blink < 0 ? 0.6 : k);
    if (u.lows) for (const l of u.lows) l.rotation.x += ((m === 'happy' ? 0.62 : m === 'angry' || m === 'think' ? 0.95 : 1.15) - l.rotation.x) * k;
    if (u.brows) u.brows.forEach((e, i) => { const d = i ? 1 : -1, r = m === 'angry' ? 0.5 : m === 'worry' || m === 'shock' || m === 'soot' || m === 'cold' ? -0.38 : m === 'think' ? (i ? -0.2 : 0.3) : 0, up = m === 'shock' ? 0.07 : m === 'happy' ? 0.04 : m === 'angry' ? -0.035 : m === 'think' && i ? 0.05 : 0; e.rotation.z += (r * d - e.rotation.z) * k; e.position.y += (u.browY[i] + up - e.position.y) * k; });
    /* where to look */
    q.copy(look); g.worldToLocal(q); q.y -= u.headY + 0.4;
    const yaw = Math.max(-0.95, Math.min(0.95, Math.atan2(q.x, q.z))), pit = Math.max(-0.3, Math.min(0.55, -Math.atan2(q.y, Math.hypot(q.x, q.z)))), wander = Math.sin(t * 0.37 + s * 3) * Math.sin(t * 0.21 + s) * 0.3 * mo;
    const shiver = m === 'worry' || m === 'cold' ? Math.sin(t * 38 + s) * 0.018 * mo : 0, laugh = m === 'happy' ? Math.abs(Math.sin(t * 6.5 + s)) * mo : 0, party = u.party ? Math.abs(Math.sin(t * 7 + s)) * mo : 0;
    const breath = Math.sin(t * (m === 'sleep' ? 1.3 : 1.9) + s) * mo;
    const to = {
      ry: m === 'sleep' ? 0.15 : (yaw + wander) * 0.62, rx: (m === 'sleep' ? 0.5 + breath * 0.05 : m === 'shock' ? -0.24 : m === 'angry' ? 0.12 : m === 'think' ? 0.1 : pit * 0.55 - laugh * 0.12) - A('flinch') * 0.5 + A('grab') * 0.15 - party * 0.15,
      rz: m === 'sleep' ? 0.34 : m === 'think' ? 0.14 * Math.sin(t * 0.8 + s) : Math.sin(t * 0.9 + s) * 0.05 * mo + (m === 'happy' ? Math.sin(t * 3.2 + s) * 0.07 * mo : 0),
      lean: (m === 'think' ? 0.1 : m === 'shock' ? -0.16 : m === 'angry' ? 0.13 : m === 'sleep' ? 0.13 : m === 'soot' ? 0.06 : 0) + wind * 0.3 - A('flinch') * 0.3 + A('grab') * 0.24 + A('point') * 0.16,
      by: m === 'sleep' ? 0 : yaw * 0.22 + A('grab') * 0.2, bz: Math.sin(t * 0.7 + s * 2) * 0.025 * mo,
    };
    let R; for (let i = 0; i < steps; i++) R = { ry: spring(u, 'ry', to.ry, sd, 70, 11), rx: spring(u, 'rx', to.rx, sd, 90, 12), rz: spring(u, 'rz', to.rz, sd, 60, 9), lean: spring(u, 'lean', to.lean, sd, 120, 13), by: spring(u, 'by', to.by, sd, 50, 11), bz: spring(u, 'bz', to.bz, sd, 40, 9) };
    h.rotation.set(R.rx, R.ry, R.rz); h.position.set(shiver, u.headY + breath * 0.014, 0); b.rotation.set(R.lean, R.by, R.bz);
    if (u.eyes) for (const e of u.eyes) { e.rotation.y += (Math.max(-0.5, Math.min(0.5, yaw * 0.55 + wander)) - e.rotation.y) * k * 1.4; e.rotation.x += (pit * 0.6 - e.rotation.x) * k; }
    /* squash and stretch */
    const hop = A('jump') * 0.42 + laugh * 0.045 + party * 0.24, br = breath * 0.012 - A('jump') * 0.05 - (party ? (party - 0.4) * 0.07 : 0) + (act && act.kind === 'flinch' ? Math.sin(a * 18) * 0.05 * (1 - a) * mo : 0);
    const size = u.size * u.grow, je = u.jelly ? Math.sin(t * 5.2 + s) * 0.022 * mo : 0; g.scale.set(size * (1 - br + je), size * (1 + br * 1.4 - je), size * (1 - br + je)); g.position.y = u.floor + hop * u.size * 0.8;
    /* loose parts follow the head late */
    const sway = u.s.rz ? u.s.rz[1] : 0, nod = u.s.rx[1], turn = u.s.ry[1];
    if (u.wobble) { if (!u.wob0) u.wob0 = u.wobble.rotation.clone(); let x, z; for (let i = 0; i < steps; i++) { x = spring(u, 'wx', -nod * 0.05 - hop * 0.12, sd, 130, 6); z = spring(u, 'wz', -sway * 0.05 + turn * 0.03, sd, 130, 6); } const wk = u.wobbleK || 0.7; u.wobble.rotation.set(u.wob0.x + x * wk, 0, u.wob0.z + z * wk); }
    if (u.ears) u.ears.forEach((e, i) => { const d = i ? 1 : -1; if (e.userData.z === undefined) e.userData.z = e.rotation.z; e.rotation.z = e.userData.z + d * ((m === 'worry' || m === 'soot' || m === 'cold' ? -0.4 : m === 'happy' ? 0.16 : 0) * (d * e.userData.z >= -0.5 ? 1 : -1) * 0.8 + Math.sin(t * 2.3 + s + i) * 0.035 * mo) + sway * 0.05; });
    if (u.tails) u.tails.forEach((e, i) => { e.rotation.set(Math.sin(t * 2.1 + i) * 0.08 * mo, Math.sin(t * 1.7 + i + s) * 0.12 * mo - turn * 0.12, Math.sin(t * 2.6 + i * 0.8 + s) * 0.12 * mo - sway * 0.1); });
    if (u.fish) { const f = t * 1.3; u.fish.position.set(Math.cos(f) * 0.15, 0.62 + Math.sin(f * 1.7) * 0.05, Math.sin(f) * 0.12 - 0.02); u.fish.rotation.y = -f - Math.PI / 2 + Math.sin(t * 11) * 0.14; }
    if (u.bubbles && mo) u.bubbles.forEach((e, i) => { const p = (t * 0.12 + i * 0.17) % 1; e.position.y = -0.1 + p * 0.95; e.position.x += Math.sin(t * 2 + i) * 0.0004; e.scale.setScalar(0.042 * Math.sin(p * Math.PI) + 0.004); });
    /* hands: left holds the cards, right does the acting */
    if (u.arms) {
      const c = u.cards !== 0, Hx = u.hold, top = u.headY;
      if (c) L.copy(Hx).add(v1.set(-0.07, -0.03, -0.03)); else L.set(-0.42, 0.42, 0.62); Rr.set(0.44, 0.36 + Math.max(0, Math.sin(t * 5 + s) - 0.7) * 0.12 * mo, 0.66);
      if (m === 'think') Rr.set(0.15, top + 0.0 + Math.sin(t * 2.2) * 0.015 * mo, 0.58); else if (m === 'happy') Rr.set(0.62 + Math.sin(t * 11 + s) * 0.07 * mo, top + 0.42, 0.28);
      else if (m === 'shock') Rr.set(0.42, top + 0.22, 0.46); else if (m === 'worry') Rr.set(0.16 + shiver * 2, top - 0.02, 0.56); else if (m === 'cold') Rr.set(-0.12 + shiver * 2, 0.5, 0.52); else if (m === 'angry') Rr.set(0.42, 0.34 + Math.abs(Math.sin(t * 5 + s)) * 0.24 * mo, 0.72); else if (m === 'sleep') Rr.set(0.3, 0.36, 0.6); else if (m === 'soot') Rr.set(0.5, 0.14, 0.4);
      if (u.party) { L.set(-0.56 + Math.sin(t * 13) * 0.06, top + 0.62, 0.2); Rr.set(0.56 + Math.sin(t * 13) * 0.06, top + 0.62, 0.2); }
      if (act && !calm) { const e = bell(a); if (act.kind === 'throw') { if (a < 0.3) Rr.set(0.3, top + 0.12, 0.42); else Rr.set(0.12, 0.62, 1.05); } else if (act.kind === 'flinch') Rr.lerp(v1.set(0.4, top + 0.3, 0.5), e); else if (act.kind === 'grab') Rr.lerp(v1.set(0.28, 0.4, 1.12), e); else if (act.kind === 'point') Rr.lerp(v1.set(0.14 + yaw * 0.4, 0.72, 1.05), Math.min(1, e * 1.6)); }
      u.arms.forEach((r, i) => {
        const p = i ? Rr : L; for (let j = 0; j < steps; j++) { v2.subVectors(p, r.p).multiplyScalar(act && i ? 330 : 150).addScaledVector(r.v, act && i ? -25 : -18); r.v.addScaledVector(v2, sd); r.p.addScaledVector(r.v, sd); }
        if (calm) r.p.copy(p); r.curl = i ? (m === 'think' ? 0.7 : m === 'happy' || u.party ? -0.1 : m === 'angry' ? 0.9 : 0.35) : u.party ? -0.1 : -0.5; r.turn = 0; reach(r);
      });
    }
    u.skin.color.lerp(m === 'soot' ? DARK : m === 'cold' ? ICE : u.base, k);
    if (u.bulb) u.bulb.emissiveIntensity = 1.4 + (u.active ? 2.4 : 1.2) * (0.5 + 0.5 * Math.sin(t * (u.active ? 9 : 3)));
    if (u.tick) u.tick(t, dt, m, { nod, sway, turn, hop, calm });
  };
})(globalThis);
