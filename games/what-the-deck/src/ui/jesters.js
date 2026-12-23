/* What the Deck?! — the jesters, brought over from the studio's own Jacko'd Up: its contestants, their five hats with
   springy bells, the Loser Hat, and the front-of-head face photo. Rebuilt on this game's materials and motion rig. */
(function (root) {
  'use strict';
  const T = root.THREE, W = root.WTD = root.WTD || {};
  W.SKIN = '#dcc3a1';
  W.HATS = [
    { id: 'classic', name: 'Classic Jacko', horns: ['#7b2cff', '#ff4fb8', '#7b2cff'], dome: '#7b2cff', band: '#ff4fb8', bell: '#ffd23b' },
    { id: 'punk', name: 'Punk', horns: ['#151515', '#151515', '#151515'], dome: '#151515', band: '#2a2a2a', bell: '#cfd6de', pattern: 'checker', studs: true, suit: ['#26222c', '#e9e4da'] },
    { id: 'royal', name: 'Royal', horns: ['#a0102a', '#5b1fa8', '#a0102a'], dome: '#a0102a', band: '#ffcf3f', bell: '#ffcf3f', royal: true },
    { id: 'dumpster', name: 'Dumpster', horns: ['#6b5a2e', '#4f6b2e', '#7a4a2a'], dome: '#5d5442', band: '#777065', bell: '#9a6b3c', pattern: 'patch', droop: true },
    { id: 'hotrod', name: 'Hot Rod', horns: ['#1a1a1a', '#1a1a1a', '#1a1a1a'], dome: '#1a1a1a', band: '#e5281e', bell: '#e8eef4', pattern: 'flame', suit: ['#c2121e', '#1c1a20'] },
  ];
  const LOSER = { id: 'loser', name: 'Loser Hat', loser: true, dome: '#ffd23b', band: '#111111', bell: '#ff3b6b', horns: ['#ffd23b', '#ffd23b', '#ffd23b'] };
  W.HAT = Object.fromEntries([...W.HATS, LOSER].map(h => [h.id, h]));
  /* Seat 0 is you. The others are the jesters who can take the bots' seats. */
  W.JESTERS = [['You', '#ff3b6b', 'classic'], ['Dizzy', '#2ec4ff', 'punk'], ['Moose', '#ffd23b', 'royal'], ['Pickles', '#7cff4f', 'hotrod'], ['Taco', '#ff8a2e', 'dumpster'], ['Noodle', '#b26bff', 'classic'], ['Biscuit', '#ff3b6b', 'royal'], ['Waffles', '#2ee6ff', 'punk']].map(([name, color, hat]) => ({ name, color, hat }));
  if (!T || !W.sculpt) return;
  const { V3, TAU, picture, skin, gloss, cloth, metal, M, ball, add, lathe, curve, tube, horn, blob, patch, oval, face, arms } = W.sculpt;

  function pattern(kind, base, alt, rep) {
    const t = picture(256, 128, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      if (kind === 'checker') { g.fillStyle = alt; for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) if (((x + y) / 32) % 2 === 0) g.fillRect(x, y, 32, 32); }
      if (kind === 'flame') for (let i = -1; i < 7; i++) { const x = i * 44, d = g.createLinearGradient(x, 128, x + 36, 0); d.addColorStop(0, '#ffd23b'); d.addColorStop(0.6, '#ff5a1e'); d.addColorStop(1, '#c2121e'); g.fillStyle = d; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + 8, 60, x + 40, 8); g.quadraticCurveTo(x + 24, 60, x + 44, 128); g.fill(); }
      if (kind === 'patch') { const c = ['#8a7a4a', '#5a7a3a', '#9a5a3a', '#6a6a6a']; for (let i = 0; i < 9; i++) { const x = (i * 74) % 230, y = (i * 46) % 100; g.fillStyle = c[i % 4]; g.fillRect(x, y, 52, 36); g.strokeStyle = '#1c1610'; g.lineWidth = 3; g.setLineDash([7, 6]); g.strokeRect(x + 4, y + 4, 44, 28); } }
      if (kind === 'diamonds') for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const a = x * 64 + 32, b = y * 64 + 32; g.fillStyle = alt; g.beginPath(); g.moveTo(a, b - 32); g.lineTo(a + 32, b); g.lineTo(a, b + 32); g.lineTo(a - 32, b); g.fill(); g.strokeStyle = '#ffd87a'; g.lineWidth = 2.5; g.stroke(); }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(...rep); return t;
  }
  const felt = (c, o) => cloth(c, Object.assign({ roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.4 }, o));

  /* Hat measurements are Jacko'd Up's: they fit a head of radius 0.42 centred on 0. */
  function makeHat(id) {
    const d = W.HAT[id] || W.HAT.classic, g = new T.Group(), horns = [], bellM = metal(d.bell, 0.25);
    const bellAt = (pv, x, y, z, r) => { const b = new T.Group(); b.position.set(x, y, z); pv.add(b); add(b, ball, bellM, 0, 0, 0, r); add(b, new T.TorusGeometry(r * 1.0, r * 0.13, 8, 24), bellM, 0, 0, 0, 1, [Math.PI / 2, 0, 0]); add(b, ball, M.line, 0, -r * 0.72, r * 0.45, [r * 0.42, r * 0.2, r * 0.42]); return b; };
    if (d.loser) {
      const t = picture(1024, 340, (c, w, h) => { for (let k = 0; k < 16; k++) { c.fillStyle = k % 2 ? '#ffe57a' : '#ffd23b'; c.fillRect(k * w / 16, 0, w / 16 + 1, h); } c.fillStyle = '#1a0d1c'; c.font = '116px "Lilita One", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LOSER', w / 2, h * 0.72); });
      const pv = new T.Group(); pv.position.y = 0.2; pv.rotation.z = -0.1; g.add(pv); add(pv, new T.ConeGeometry(0.45, 0.95, 40, 1, true), new T.MeshPhysicalMaterial({ map: t, side: T.DoubleSide, roughness: 0.6, sheen: 0.6 }), 0, 0.46, 0, 1, [0, Math.PI, 0]);
      add(g, new T.TorusGeometry(0.44, 0.045, 12, 44), felt(d.band), 0, 0.2, 0, 1, [Math.PI / 2, 0, 0]); bellAt(pv, 0, 0.95, 0, 0.075);
      horns.push({ pv, a: 0, v: 0, b: -0.1, bv: 0, rest: -0.1 });
    } else {
      const map = (rep, i) => (d.pattern === 'checker' ? pattern('checker', i === 1 ? '#eeeae0' : '#17151a', i === 1 ? '#17151a' : '#eeeae0', rep) : d.pattern === 'flame' ? pattern('flame', '#1a1a1a', null, rep) : d.pattern === 'patch' ? pattern('patch', d.horns[i], null, rep) : null);
      const dm = d.pattern === 'checker' ? map([4, 1.5], 0) : null, dome = felt(dm ? '#ffffff' : d.dome, { map: dm });
      add(g, new T.SphereGeometry(0.452, 48, 24, 0, TAU, 0, 1.06), dome);
      add(g, new T.TorusGeometry(0.392, 0.055, 14, 56), d.royal ? metal(d.band) : felt(d.band), 0, 0.228, 0, [1, 1, 1.15], [Math.PI / 2, 0, 0]);
      if (!d.studs && !d.royal) for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; add(g, ball, bellM, Math.sin(a) * 0.447, 0.228, Math.cos(a) * 0.447, 0.013); }
      if (d.studs) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; add(g, new T.ConeGeometry(0.03, 0.09, 10), metal('#cfd6de'), Math.cos(a) * 0.46, 0.228, Math.sin(a) * 0.46, 1, [0, -a, -Math.PI / 2]).rotation.order = 'YXZ'; }
      if (d.royal) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; add(g, new T.OctahedronGeometry(i ? 0.04 : 0.075), gloss(i % 2 ? '#2b7de1' : '#e0123a', { roughness: 0.05 }), Math.sin(a) * 0.45, 0.232, Math.cos(a) * 0.45, 1, [0, a, 0]); }
      const spec = [
        { at: [-0.26, 0.3, 0], p: [[0, 0, 0], [-0.22, 0.22, 0], [-0.5, 0.22, -0.03], [-0.64, -0.04, -0.06]] },
        { at: [0, 0.38, -0.05], p: [[0, 0, 0], [0, 0.3, -0.02], [0.08, 0.54, -0.12], [0.3, 0.52, -0.2]] },
        { at: [0.26, 0.3, 0], p: [[0, 0, 0], [0.22, 0.22, 0], [0.5, 0.22, -0.03], [0.64, -0.04, -0.06]] },
      ];
      if (d.droop) spec[2].p = [[0, 0, 0], [0.2, 0.15, 0], [0.38, -0.05, 0.05], [0.42, -0.4, 0.08]];
      spec.forEach((s, i) => {
        const pv = new T.Group(), c = curve(s.p), mp = map([3, 1], i); pv.position.set(...s.at); g.add(pv);
        const hm = felt(mp ? '#ffffff' : d.horns[i], { map: mp, side: T.DoubleSide }); add(pv, horn(c, 0.175, 0.034, 30, 18), hm); add(pv, ball, hm, 0, 0, 0, 0.174);
        if (d.royal || d.id === 'classic') for (const t of d.royal ? [0.16, 0.5] : [0.93]) { const r = add(pv, new T.TorusGeometry(0.175 * (1 - t) + 0.034 * t + 0.008, 0.016, 10, 30), bellM); r.position.copy(c.getPointAt(t)); const n = c.getTangentAt(t); r.quaternion.setFromUnitVectors(V3(0, 0, 1), n); }
        const b = bellAt(pv, ...s.p[3], 0.078); horns.push({ pv, b2: b, a: 0, v: 0, b: 0, bv: 0, rest: 0 });
      });
    }
    /* Each point is a spring: it lags behind the head and jingles. */
    g.userData.step = (dt, push, side) => { for (const h of horns) { h.v += (-90 * h.a - 7 * h.v + push) * dt; h.a += h.v * dt; h.bv += (-90 * (h.b - h.rest) - 7 * h.bv + side) * dt; h.b += h.bv * dt; h.a = Math.max(-0.7, Math.min(0.7, h.a)); h.b = Math.max(-0.7, Math.min(0.7, h.b)); h.pv.rotation.set(h.a, 0, h.b); if (h.b2) h.b2.rotation.set(-h.a * 1.6, 0, -h.b * 1.6); } };
    g.userData.kick = m => horns.forEach(h => { h.v += (Math.random() - 0.5) * m * 2; h.bv += (Math.random() - 0.5) * m * 2; });
    return g;
  }

  /* The photo's own skin tone, read just inside its edge, so ears, neck and hands match it. */
  function tone(cv) {
    try { const s = 24, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'); x.drawImage(cv, 0, 0, s, s); const d = x.getImageData(0, 0, s, s).data, a = []; for (const [i, j] of [[5, 12], [18, 12], [6, 15], [17, 15], [8, 14], [15, 14], [12, 8]]) { const o = (j * s + i) * 4; if (d[o + 3] > 200) a.push([d[o], d[o + 1], d[o + 2]]); } if (a.length < 3) return null; a.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2]); const m = a[a.length >> 1]; return new T.Color(`rgb(${m.join()})`); } catch (e) { return null; }
  }

  /* o: { color, hat, face }. face is a square picture that is clear outside its circle. */
  W.jester = function (o, seed) {
    let u0; const g = W.sculpt.rig((b, h, u) => {
      u0 = u; const d = W.HAT[o.hat] || W.HAT.classic, [c1, c2] = d.suit || [d.horns[0], d.horns[1] === d.horns[0] ? d.band : d.horns[1]], m = skin(W.SKIN, { clearcoat: 0.12, roughness: 0.62 });
      const suit = d.pattern === 'patch' ? pattern('patch', '#6b5a2e', null, [3, 1.5]) : pattern('diamonds', c1, c2, [4, 1.4]), sm = felt('#ffffff', { map: suit }), a1 = felt(c1), a2 = felt(c2), band = gloss(o.color, { roughness: 0.35 });
      add(b, lathe([[0.02, 0], [0.42, 0.02], [0.46, 0.22], [0.38, 0.52], [0.2, 0.7], [0.05, 0.72]], 56), sm); add(b, new T.CylinderGeometry(0.15, 0.17, 0.16, 28), m, 0, 0.72, 0);
      add(b, new T.TorusGeometry(0.45, 0.045, 12, 48), band, 0, 0.13, 0, 1, [Math.PI / 2, 0, 0]);
      const n = 9; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, s = new T.Shape(); s.moveTo(-0.13, 0); s.quadraticCurveTo(-0.1, -0.17, 0, -0.27); s.quadraticCurveTo(0.1, -0.17, 0.13, 0); s.closePath(); const p = new T.Group(); p.rotation.y = a; b.add(p); const k = add(p, new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.012, bevelSegments: 3 }), i % 2 ? a1 : a2, 0, 0.71, 0.16, 1, [-0.98, 0, 0]); k.material = (i % 2 ? a1 : a2); add(p, ball, metal(d.bell, 0.25), 0, 0.565, 0.4, 0.036); }
      add(b, new T.TorusGeometry(0.17, 0.05, 12, 36), a2, 0, 0.72, 0, 1, [Math.PI / 2, 0, 0]);
      const geo = blob(0.5, 0.475, 0.475, 0.42, [[0.3, 0.27, 0.3, 0.18, 0.02]], true); add(h, geo, m); for (const s of [-1, 1]) { add(h, ball, m, s * 0.5, 0.38, -0.02, [0.055, 0.095, 0.075]); }
      const own = u.own = new T.Group(); h.add(own);
      face(own, u, geo, m, { eyes: [], mouth: 0.21, mw: 0.2 });
      const black = gloss('#120c14', { roughness: 0.12 }), rose = new T.MeshStandardMaterial({ color: '#ff5f74', roughness: 0.7, transparent: true, opacity: 0.7 }), paint = new T.MeshStandardMaterial({ color: o.color, roughness: 0.55 });
      u.dots = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * 0.165, 0.45, u.surf(s * 0.165, 0.45)); own.add(e); add(e, ball, black, 0, 0, 0, [0.052, 0.09, 0.03]); add(e, ball, M.glint, 0.017, 0.034, 0.027, [0.015, 0.02, 0.008]); add(e, ball, M.glint, -0.016, -0.03, 0.027, 0.008); return e; });
      for (const s of [-1, 1]) { patch(own, [[s * 0.165, 0.665], [s * 0.2, 0.575], [s * 0.165, 0.555], [s * 0.13, 0.575]], paint, u.surf, 0.008, 3); patch(own, [[s * 0.165, 0.345], [s * 0.198, 0.32], [s * 0.165, 0.235], [s * 0.132, 0.32]], paint, u.surf, 0.008, 3); patch(own, oval(s * 0.31, 0.29, 0.062, 0.05), rose, u.surf, 0.006, 3); }
      add(own, ball, gloss('#ff3347', { roughness: 0.15 }), 0, 0.35, u.surf(0, 0.35) + 0.035, 0.062);
      const fm = u.photoM = new T.MeshPhysicalMaterial({ transparent: true, roughness: 0.62, sheen: 0.3, emissive: '#ffffff', emissiveIntensity: 0.1, polygonOffset: true, polygonOffsetFactor: -2 }); u.photo = patch(h, oval(0, 0.365, 0.4, 0.385, 48), fm, u.surf, 0.006, 14); u.photo.visible = false; u.photo.renderOrder = 2;
      u.hatAt = new T.Group(); u.hatAt.position.y = 0.42; u.hatAt.scale.setScalar(1.17); h.add(u.hatAt);
      arms(b, u, { at: [0.33, 0.55, 0.02], sleeve: a1, fore: a2, hand: m, cuff: band, puff: 1.75, r: 0.074, big: 1.08 }); return m;
    }, 0.7, seed === undefined ? 0.9 : seed * 1.9 + 0.3);
    const u = u0;
    u.setHat = id => { if (u.hat) u.hatAt.remove(u.hat); u.hat = makeHat(id); u.hatAt.add(u.hat); u.hat.userData.kick(3); };
    u.setFace = pic => {
      if (u.photoM.map) { u.photoM.map.dispose(); u.photoM.map = u.photoM.emissiveMap = null; }
      u.photo.visible = !!pic; u.own.visible = !pic; const c = pic && tone(pic); u.base.copy(c || new T.Color(W.SKIN)); u.skin.color.copy(u.base); u.skin.sheenColor.copy(u.base).lerp(new T.Color('#fff'), 0.5);
      if (pic) { const t = new T.CanvasTexture(pic); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; u.photoM.map = u.photoM.emissiveMap = t; } u.photoM.needsUpdate = true;
    };
    const DIM = { soot: new T.Color('#4a4048'), cold: new T.Color('#9fdcff'), none: new T.Color('#ffffff') };
    u.tick = (t, dt, m, v) => {
      const n = Math.max(1, Math.ceil(dt / 0.012)); for (let i = 0; i < n; i++) u.hat.userData.step(dt / n, v.calm ? 0 : -v.nod * 26 + v.hop * 22 + Math.sin(t * 2.4 + u.seed) * 1.2, v.calm ? 0 : -v.sway * 26 + v.turn * 10);
      const shut = u.blink < 0 || m === 'sleep' ? 0.12 : m === 'happy' ? 0.62 : m === 'shock' ? 1.25 : m === 'angry' || m === 'think' ? 0.7 : 1; for (const e of u.dots) e.scale.y += (shut - e.scale.y) * 0.5;
      u.photoM.color.lerp(DIM[m] || DIM.none, 0.12); u.photoM.emissiveIntensity = m === 'soot' ? 0.02 : 0.1;
    };
    u.setHat(o.hat); u.setFace(o.face || null); u.tall = 1.95; return g;
  };
})(globalThis);
