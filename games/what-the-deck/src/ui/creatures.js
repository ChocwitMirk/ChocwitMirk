/* What the Deck?! — the seven bots as sculpted 3D characters, built from code so there are no model files.
   Each returns a group with userData: head, eyes, lids, mouths, skins. Faces look toward +z. */
(function (root) {
  'use strict';
  const T = root.THREE, W = root.WTD = root.WTD || {};
  if (!T) return;
  const V = (x, y) => new T.Vector2(x, y), TAU = Math.PI * 2;
  let bump = null;
  function skinBump() {
    if (bump) return bump;
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
    const x = c.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 1500; i++) { const a = Math.random() * n, b = Math.random() * n, r = 1.5 + Math.random() * 5; x.fillStyle = Math.random() < 0.5 ? '#ffffff14' : '#00000016'; for (const dx of [0, n, -n]) for (const dy of [0, n, -n]) { x.beginPath(); x.arc(a + dx, b + dy, r, 0, TAU); x.fill(); } }
    bump = new T.CanvasTexture(c); bump.wrapS = bump.wrapT = T.RepeatWrapping; bump.repeat.set(3, 3);
    return bump;
  }
  const skin = (c, o) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.4, bumpMap: skinBump(), bumpScale: 1.2, sheen: 0.5, sheenColor: new T.Color(c).lerp(new T.Color('#fff'), 0.5), sheenRoughness: 0.5 }, o));
  const gloss = (c, o) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }, o));
  const metal = (c, r) => new T.MeshPhysicalMaterial({ color: c, roughness: r || 0.22, metalness: 0.95, clearcoat: 0.4 });
  const M = {
    white: gloss('#fdfbf4', { roughness: 0.08 }), black: gloss('#0b0710', { roughness: 0.05 }), mouth: gloss('#3d0714'), tongue: gloss('#f0607a'), tooth: gloss('#fff3d6'), gold: metal('#f2b23c'), glint: new T.MeshBasicMaterial({ color: '#ffffff' }),
  };
  const ball = new T.SphereGeometry(1, 40, 28);
  const add = (g, geo, mat, x, y, z, s, r) => {
    const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
    if (s) Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s);
    if (r) m.rotation.set(...r);
    m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  const lathe = (pts, n) => new T.LatheGeometry(new T.SplineCurve(pts.map(p => V(...p))).getPoints(28).map(p => V(Math.max(0, p.x), p.y)), n || 40);
  const tube = (pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 24, r, 10);

  /* Eyes, lids and mouths shared by everyone. surf(x,y) gives the z of the face surface. */
  function face(g, mat, o) {
    const u = g.userData, surf = o.z;
    u.eyes = []; u.lids = []; u.brows = [];
    for (const [x, y, r] of o.eyes) {
      const e = new T.Group(); e.position.set(x, y, surf(x, y) - r * 0.32); g.add(e);
      add(e, ball, M.white, 0, 0, 0, r);
      const look = new T.Group(); e.add(look);
      add(look, ball, o.iris, 0, 0, r * 0.62, [r * 0.62, r * 0.62, r * 0.42]);
      add(look, ball, M.black, 0, 0, r * 0.8, [r * 0.4, r * 0.4, r * 0.3]);
      add(look, ball, M.glint, r * 0.2, r * 0.24, r * 1.03, r * 0.13);
      const lid = new T.Mesh(new T.SphereGeometry(r * 1.09, 28, 16, 0, TAU, 0, Math.PI / 2), mat); lid.rotation.x = -0.9; e.add(lid);
      u.eyes.push(look); u.lids.push(lid);
      if (!o.noBrow) u.brows.push(add(g, new T.CapsuleGeometry(r * 0.16, r * 1.05, 6, 12), o.brow || mat, x, y + r * 1.35, surf(x, y + r) + r * 0.3, 1, [0, 0, Math.PI / 2]));
    }
    const y = o.mouth, z = surf(0, y), k = o.mw || 0.2, at = x => surf(x, y) + 0.015;
    u.mouths = {
      smile: add(g, tube([[-k, y + 0.05, at(-k)], [-k * 0.5, y - 0.035, at(k * 0.5)], [0, y - 0.06, z + 0.02], [k * 0.5, y - 0.035, at(k * 0.5)], [k, y + 0.05, at(k)]], 0.02), M.mouth),
      frown: add(g, tube([[-k * 0.8, y - 0.07, at(k)], [0, y + 0.02, z + 0.02], [k * 0.8, y - 0.07, at(k)]], 0.02), M.mouth),
      open: add(g, ball, M.mouth, 0, y - 0.03, z - 0.02, [k * 0.52, k * 0.66, 0.06]),
      laugh: new T.Group(),
    };
    add(u.mouths.laugh, new T.SphereGeometry(1, 32, 16, 0, TAU, Math.PI / 2, Math.PI / 2), M.mouth, 0, y + 0.04, z - 0.03, [k * 1.05, k * 1.05, 0.09]);
    add(u.mouths.laugh, ball, M.tongue, 0, y - k * 0.55, z + 0.01, [k * 0.5, k * 0.3, 0.05]);
    g.add(u.mouths.laugh);
  }
  const sphereZ = (rx, ry, rz, cy) => (x, y) => rz * Math.sqrt(Math.max(0.05, 1 - (x / rx) ** 2 - ((y - cy) / ry) ** 2));

  const MAKE = [
    function grubb(g, h) { // goblin
      const m = skin('#a3c22f'), dark = skin('#5d8a26');
      add(g, lathe([[0.02, 0], [0.5, 0.02], [0.52, 0.3], [0.34, 0.62], [0.05, 0.7]]), skin('#5b2f8f', { roughness: 0.6 }), 0, 0, 0);
      for (let i = 0; i < 6; i++) add(h, new T.ConeGeometry(0.075, 0.34 - Math.abs(i - 2) * 0.03, 10), gloss('#ff7a1f'), 0, 0.93 - (i - 1.5) ** 2 * 0.028, 0.24 - i * 0.12, 1, [0.45 - i * 0.3, 0, 0]);
      add(g, new T.TorusGeometry(0.42, 0.05, 12, 40), M.gold, 0, 0.42, 0, [1, 1, 1], [Math.PI / 2, 0, 0]);
      add(h, ball, m, 0, 0.42, 0, [0.62, 0.5, 0.52]);
      const ear = new T.ConeGeometry(0.2, 0.75, 24); ear.scale(1, 1, 0.32);
      for (const s of [-1, 1]) { add(h, ear, m, s * 0.8, 0.55, -0.05, 1, [0.1, s * 0.25, -s * 1.2]); add(h, ear, dark, s * 0.8, 0.545, 0.035, [0.6, 0.72, 0.6], [0.1, s * 0.25, -s * 1.2]); }
      add(h, ball, dark, 0, 0.38, 0.55, [0.13, 0.11, 0.13]);
      const tusk = new T.ConeGeometry(0.045, 0.19, 16); for (const s of [-1, 1]) add(h, tusk, M.tooth, s * 0.17, 0.25, 0.5, 1, [0.25, 0, -s * 0.12]);
      add(h, new T.TorusGeometry(0.07, 0.018, 10, 24), M.gold, 0.98, 0.42, 0);
      return { m, o: { eyes: [[-0.22, 0.55, 0.145], [0.22, 0.55, 0.145]], iris: gloss('#ffb81f'), brow: skin('#3d5c16'), mouth: 0.2, mw: 0.24, z: sphereZ(0.62, 0.5, 0.52, 0.42) } };
    },
    function mossy(g, h) { // mushroom
      const m = skin('#f3dfc0'), cap = gloss('#c2255c', { roughness: 0.3, bumpMap: skinBump(), bumpScale: 1 }), under = new T.MeshStandardMaterial({ color: '#ffd9e6', emissive: '#ff6fa5', emissiveIntensity: 0.35, roughness: 0.7 });
      add(g, lathe([[0.02, 0], [0.44, 0.02], [0.4, 0.3], [0.33, 0.7], [0.1, 0.78]]), m, 0, 0, 0);
      add(h, ball, m, 0, 0.28, 0, [0.44, 0.44, 0.42]);
      const top = new T.Group(); top.rotation.x = -0.38; top.position.set(0, 0.1, 0.02); h.add(top); // tipped back so the face shows from above
      add(top, lathe([[0.86, 0.45], [0.88, 0.55], [0.78, 0.8], [0.48, 1.06], [0.02, 1.16]], 56), cap);
      const gill = new T.CylinderGeometry(0.87, 0.3, 0.09, 56, 1, true); under.side = T.DoubleSide; add(top, gill, under, 0, 0.45, 0);
      for (const [a, y, r] of [[0.35, 0.72, 0.12], [-0.55, 0.86, 0.1], [1.35, 0.8, 0.1], [-1.35, 0.68, 0.12], [2.4, 0.85, 0.13], [0.1, 1.02, 0.11], [-2.5, 0.75, 0.1]]) { const q = 0.9 - Math.pow((y - 0.45) / 0.71, 2.2) * 0.72; add(top, ball, gloss('#fff0f5'), Math.sin(a) * q * 0.96, y, Math.cos(a) * q * 0.96, [r, r, r * 0.4], [0, a, 0]); }
      return { m, o: { eyes: [[-0.16, 0.3, 0.115], [0.16, 0.3, 0.115]], iris: gloss('#7a3cc2'), noBrow: 1, mouth: 0.09, mw: 0.13, z: sphereZ(0.44, 0.44, 0.42, 0.28) } };
    },
    function pickle(g, h) {
      const m = skin('#3f9d57', { clearcoat: 0.9, clearcoatRoughness: 0.15 });
      add(g, lathe([[0.02, 0], [0.36, 0.02], [0.41, 0.35], [0.41, 0.8]]), m);
      add(h, new T.CapsuleGeometry(0.41, 0.42, 16, 40), m, 0, 0.42, 0);
      const wart = gloss('#79c96f'); for (let i = 0; i < 30; i++) { const a = i * 2.4, y = -0.05 + (i * 0.618 % 1) * 0.85; if (Math.cos(a) > 0.55 && y > 0.05 && y < 0.72) continue; add(h, ball, wart, Math.sin(a) * 0.4, y, Math.cos(a) * 0.4, [0.035, 0.035, 0.03]); }
      const band = gloss('#ea4531'); add(h, new T.TorusGeometry(0.42, 0.06, 12, 40), band, 0, 0.72, 0, [1, 1, 1.3], [Math.PI / 2, 0, 0]);
      add(h, new T.BoxGeometry(0.08, 0.3, 0.03), band, 0.4, 0.62, -0.2, 1, [0.3, 0, 0.5]);
      return { m, o: { eyes: [[-0.155, 0.48, 0.13], [0.155, 0.48, 0.13]], iris: gloss('#1c6fd6'), noBrow: 1, mouth: 0.2, mw: 0.17, z: (x) => Math.sqrt(Math.max(0.02, 0.168 - x * x)) } };
    },
    function baron(g, h) {
      const m = skin('#a487e6'), silk = gloss('#221433', { roughness: 0.32 });
      add(g, lathe([[0.02, 0], [0.5, 0.02], [0.5, 0.3], [0.3, 0.66], [0.05, 0.72]]), silk);
      add(g, ball, M.white, 0, 0.42, 0.24, [0.2, 0.28, 0.2]);
      const bow = new T.ConeGeometry(0.11, 0.2, 20); for (const s of [-1, 1]) add(g, bow, gloss('#e5344a'), s * 0.1, 0.62, 0.42, [1, 1, 0.6], [0, 0, s * Math.PI / 2]); add(g, ball, M.gold, 0, 0.62, 0.45, 0.05);
      add(h, ball, m, 0, 0.4, 0, [0.52, 0.48, 0.48]);
      add(h, lathe([[0.02, 0.78], [0.62, 0.77], [0.7, 0.83], [0.62, 0.82], [0.4, 0.84], [0.38, 1.1], [0.43, 1.44], [0.02, 1.45]], 48), silk, 0, 0, 0, 1, [0, 0, 0.06]);
      add(h, new T.CylinderGeometry(0.405, 0.4, 0.12, 48, 1, true), gloss('#ff6a45'), 0, 0.93, 0, 1, [0, 0, 0.06]);
      add(h, new T.TorusGeometry(0.175, 0.022, 14, 48), M.gold, 0.19, 0.46, 0.5); add(h, tube([[0.36, 0.42, 0.46], [0.45, 0.2, 0.42], [0.4, -0.02, 0.38], [0.3, -0.1, 0.4]], 0.009), M.gold);
      const st = skin('#5e3fa8'); for (const s of [-1, 1]) add(h, tube([[0, 0.29, 0.49], [s * 0.12, 0.25, 0.5], [s * 0.27, 0.27, 0.44], [s * 0.34, 0.37, 0.4]], 0.032), st);
      return { m, o: { eyes: [[-0.19, 0.47, 0.13], [0.19, 0.47, 0.13]], iris: gloss('#18a08c'), brow: st, mouth: 0.14, mw: 0.13, z: sphereZ(0.52, 0.48, 0.48, 0.4) } };
    },
    function tooth(g, h) { // imp
      const m = skin('#e8502e'), horn = gloss('#ffe2a8', { roughness: 0.35 });
      add(g, lathe([[0.02, 0], [0.52, 0.02], [0.5, 0.34], [0.3, 0.66], [0.04, 0.72]]), m);
      add(h, ball, m, 0, 0.4, 0, [0.64, 0.46, 0.5]);
      const hg = (() => { const p = []; for (let i = 0; i <= 14; i++) p.push(i / 14); const c = new T.CatmullRomCurve3([[0, 0, 0], [0.16, 0.16, 0], [0.18, 0.38, 0], [0.04, 0.56, 0.05]].map(q => new T.Vector3(...q))), t = new T.TubeGeometry(c, 20, 1, 16), a = t.attributes.position, n = 17; for (let i = 0; i <= 20; i++) { const o = c.getPointAt(i / 20), r = 0.125 * (1 - i / 20.5); for (let j = 0; j < n; j++) { const k = i * n + j; a.setXYZ(k, o.x + (a.getX(k) - o.x) * r, o.y + (a.getY(k) - o.y) * r, o.z + (a.getZ(k) - o.z) * r); } } t.computeVertexNormals(); return t; })();
      add(h, hg, horn, 0.36, 0.66, 0.02); add(h, hg, horn, -0.36, 0.66, 0.02, 1, [0, Math.PI, 0]);
      const fang = new T.ConeGeometry(0.05, 0.16, 16); add(h, fang, M.tooth, 0.1, 0.17, 0.47, 1, [Math.PI, 0, 0]);
      for (const s of [-1, 1]) add(h, ball, skin('#ff9166'), s * 0.4, 0.27, 0.34, [0.1, 0.07, 0.05]);
      return { m, o: { eyes: [[-0.22, 0.46, 0.14], [0.22, 0.46, 0.14]], iris: gloss('#ffe14a'), brow: skin('#7c1c10'), mouth: 0.2, mw: 0.24, z: sphereZ(0.64, 0.46, 0.5, 0.4) } };
    },
    function wobbles(g, h) { // water drop
      const m = new T.MeshPhysicalMaterial({ color: '#4fc3f2', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.82, iridescence: 0.8, iridescenceIOR: 1.35, emissive: '#0b5f9c', emissiveIntensity: 0.45 });
      add(g, lathe([[0.02, 0], [0.62, 0.02], [0.6, 0.12], [0.3, 0.3], [0.02, 0.36]]), m);
      add(h, lathe([[0.02, -0.2], [0.4, -0.12], [0.56, 0.18], [0.46, 0.56], [0.2, 0.9], [0.01, 1.22]], 56), m);
      const bub = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.02, transparent: true, opacity: 0.5, clearcoat: 1 }); for (const [x, y, z, r] of [[-0.3, 0.05, 0.1, 0.06], [0.25, 0.65, 0.05, 0.05], [0.1, 0.8, 0.02, 0.035], [-0.12, -0.05, 0.2, 0.045]]) add(h, ball, bub, x, y, z, r);
      return { m, o: { eyes: [[-0.19, 0.32, 0.13], [0.19, 0.32, 0.13]], iris: gloss('#0b2f7a'), noBrow: 1, mouth: 0.08, mw: 0.16, z: (x, y) => Math.sqrt(Math.max(0.03, (0.56 - Math.max(0, y - 0.18) * 0.22) ** 2 - x * x)) } };
    },
    function dot(g, h) { // one-eyed enamel robot
      const m = gloss('#1fa79b', { roughness: 0.25, metalness: 0.35 }), steel = metal('#d9dfe8', 0.25);
      add(g, lathe([[0.02, 0], [0.46, 0.01], [0.48, 0.2], [0.36, 0.52], [0.18, 0.62]]), m);
      add(g, new T.TorusGeometry(0.44, 0.045, 12, 48), steel, 0, 0.3, 0, 1, [Math.PI / 2, 0, 0]); add(g, new T.CylinderGeometry(0.16, 0.16, 0.2, 24), steel, 0, 0.62, 0);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; add(g, ball, steel, Math.sin(a) * 0.44, 0.13, Math.cos(a) * 0.44, 0.035); }
      add(h, ball, m, 0, 0.42, 0, 0.5); for (const s of [-1, 1]) add(h, new T.ConeGeometry(0.1, 0.34, 4), steel, s * 0.3, 0.92, 0, 1, [0, 0, -s * 0.5]);
      add(h, new T.TorusGeometry(0.27, 0.05, 14, 48), steel, 0, 0.5, 0.41);
      for (const s of [-1, 1]) add(h, new T.CylinderGeometry(0.13, 0.13, 0.1, 28), steel, s * 0.5, 0.42, 0, 1, [0, 0, Math.PI / 2]);
      add(h, new T.CylinderGeometry(0.018, 0.018, 0.34, 10), steel, 0, 1.05, 0);
      const bulb = new T.MeshStandardMaterial({ color: '#ff5a3c', emissive: '#ff3a1c', emissiveIntensity: 2.6 }); g.userData.bulb = bulb; add(h, ball, bulb, 0, 1.26, 0, 0.085);
      return { m, o: { eyes: [[0, 0.5, 0.23]], iris: gloss('#ff8a2a', { emissive: '#ff6a00', emissiveIntensity: 0.6 }), noBrow: 1, mouth: 0.15, mw: 0.16, z: sphereZ(0.5, 0.5, 0.5, 0.42) } };
    },
  ];
  const HEAD_Y = [0.5, 0.62, 0.7, 0.52, 0.52, 0.24, 0.66];
  W.creature = function (i) {
    i = ((i % MAKE.length) + MAKE.length) % MAKE.length;
    const g = new T.Group(), h = new T.Group(); h.position.y = HEAD_Y[i]; g.add(h);
    const { m, o } = MAKE[i](g, h);
    face(h, m, o);
    const u = g.userData; Object.assign(u, { head: h, skin: m, headY: HEAD_Y[i], base: m.color.clone(), eyes: h.userData.eyes, lids: h.userData.lids, brows: h.userData.brows, mouths: h.userData.mouths, seed: i * 1.7 + 0.4, mood: 'idle', blink: 1 + i * 0.7, tall: new T.Box3().setFromObject(g).max.y });
    u.hands = [-1, 1].map(s => add(g, ball, m, s * 0.34, 0.5, 0.72, [0.12, 0.13, 0.12]));
    return g;
  };
  /* Pose for this frame. t seconds, look = world point to watch. */
  const q = new T.Vector3();
  W.poseCreature = function (g, t, dt, look, calm) {
    const u = g.userData, m = u.mood, h = u.head, s = u.seed, k = 1 - Math.exp(-dt * 9), motion = calm ? 0 : 1;
    const want = { idle: 'smile', happy: 'laugh', worry: 'frown', shock: 'open', sleep: 'open', angry: 'frown', soot: 'frown', cold: 'frown' }[m] || 'smile';
    for (const n in u.mouths) u.mouths[n].visible = n === want;
    u.mouths.open.scale.y = m === 'sleep' ? 0.05 + 0.02 * Math.sin(t * 2) : 0.13;
    u.blink -= dt; if (u.blink < -0.13) u.blink = 1.5 + Math.random() * 3.5;
    const shut = m === 'sleep' ? 1 : u.blink < 0 ? 1 : m === 'happy' ? 0.35 : m === 'angry' ? 0.3 : m === 'cold' ? 0.4 : 0;
    for (const l of u.lids) l.rotation.x += (-1.4 + shut * 2.3 - l.rotation.x) * (u.blink < 0 ? 0.6 : k);
    u.brows.forEach((b, i) => { const d = i ? 1 : -1, a = m === 'angry' ? 0.5 : m === 'worry' || m === 'shock' || m === 'soot' ? -0.4 : 0; b.rotation.z += (Math.PI / 2 + a * d - b.rotation.z) * k; });
    q.copy(look); g.worldToLocal(q); q.y -= u.headY + 0.4;
    const yaw = Math.max(-0.75, Math.min(0.75, Math.atan2(q.x, q.z))), pit = Math.max(-0.3, Math.min(0.55, -Math.atan2(q.y, Math.hypot(q.x, q.z))));
    const shake = m === 'worry' || m === 'cold' ? Math.sin(t * 38 + s) * 0.03 * motion : 0, hop = m === 'happy' ? Math.abs(Math.sin(t * 7 + s)) * 0.12 * motion : 0;
    const ty = m === 'sleep' ? 0.15 : yaw * 0.7, tx = m === 'sleep' ? 0.42 + Math.sin(t * 1.6) * 0.05 * motion : m === 'shock' ? -0.25 : pit * 0.6, tz = m === 'sleep' ? 0.32 : Math.sin(t * 0.9 + s) * 0.05 * motion;
    h.rotation.y += (ty - h.rotation.y) * k; h.rotation.x += (tx - h.rotation.x) * k; h.rotation.z += (tz - h.rotation.z) * k;
    h.position.x = shake; h.position.y = u.headY + Math.sin(t * 1.9 + s) * 0.018 * motion;
    for (const e of u.eyes) { e.rotation.y += (yaw * 0.35 - e.rotation.y) * k; e.rotation.x += (pit * 0.5 - e.rotation.x) * k; }
    const br = Math.sin(t * 1.9 + s) * 0.015 * motion; g.scale.set(u.size * (1 - br), u.size * (1 + br + (m === 'shock' ? 0.05 : 0)), u.size * (1 - br));
    g.position.y = u.floor + hop + (u.active ? 0.06 : 0);
    const c = m === 'soot' ? DARK : m === 'cold' ? ICE : u.base; u.skin.color.lerp(c, k);
    if (u.bulb) u.bulb.emissiveIntensity = 1.4 + (u.active ? 2.4 : 1.2) * (0.5 + 0.5 * Math.sin(t * (u.active ? 9 : 3)));
  };
  const DARK = new T.Color('#1c171c'), ICE = new T.Color('#a8e4ff');
})(globalThis);
