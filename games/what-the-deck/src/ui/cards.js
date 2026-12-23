/* What the Deck?! — painted card faces. Each card is drawn once on a canvas and used both as a 3D texture
   and as a picture in prompts and rules. */
(function (root) {
  'use strict';
  const W = root.WTD = root.WTD || {}, A = W.art;
  const w = 384, h = 538, cache = {}, urls = {};
  const TAU = Math.PI * 2, INK = '#1a0d1c', CREAM = '#fff6e2';
  /* light, main, deep */
  const PAL = { red: ['#ff9a6e', '#e2262c', '#5c0618'], blue: ['#7fd6ff', '#1766de', '#07195e'], green: ['#a5f08a', '#129a50', '#02392d'], yellow: ['#fff09a', '#f5a90f', '#7d3604'] };
  const shape = c => W.COLORS.find(x => x.id === c).shape;
  const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join()})`; };

  /* Outline points of a shape, radius 1. */
  function outline(s) {
    const p = [], corners = (a) => a.forEach((q, i) => { const n = a[(i + 1) % a.length]; p.push(q, [(q[0] + n[0]) / 2 * 1.03, (q[1] + n[1]) / 2 * 1.03]); });
    if (s === 'diamond') corners([[0, -1.12], [0.86, 0], [0, 1.12], [-0.86, 0]]);
    else if (s === 'triangle') corners([[0, -1.05], [1.04, 0.78], [-1.04, 0.78]]);
    else if (s === 'circle') for (let i = 0; i < 16; i++) p.push([Math.sin(i / 16 * TAU), -Math.cos(i / 16 * TAU)]);
    else for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.56 : 1.14; p.push([Math.sin(i / 10 * TAU) * r, -Math.cos(i / 10 * TAU) * r + 0.06]); }
    return p;
  }
  const poly = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };
  /* A cut gem: facets around a flat table, each shaded by which way it faces the light. */
  function gem(x, s, cx, cy, r, pal, bezel) {
    const o = outline(s).map(([a, b]) => [cx + a * r, cy + b * r]), my = s === 'triangle' ? cy + r * 0.16 : cy, t = o.map(([a, b]) => [cx + (a - cx) * 0.62, my + (b - my) * 0.62]), n = o.length;
    x.save(); x.lineJoin = 'round';
    x.shadowColor = '#0009'; x.shadowBlur = r * 0.25; x.shadowOffsetY = r * 0.09;
    poly(x, o);
    if (bezel) { const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); [[0, '#fff3b8'], [0.3, '#d9952b'], [0.5, '#ffe9a0'], [0.75, '#a86213'], [1, '#ffd970']].forEach(q => g.addColorStop(...q)); x.strokeStyle = g; x.lineWidth = bezel * 2; x.stroke(); }
    x.fillStyle = pal[1]; x.fill(); x.shadowColor = 'transparent';
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, m = [(o[i][0] + o[j][0]) / 2 - cx, (o[i][1] + o[j][1]) / 2 - my], l = Math.hypot(...m) || 1, d = (-m[0] * 0.55 - m[1] * 0.83) / l, k = d + (i % 2 ? 0.18 : -0.18);
      for (const [q, e] of [[[o[i], o[j], t[i]], 0.1], [[o[j], t[j], t[i]], -0.12]]) { poly(x, q); x.fillStyle = k + e > 0 ? mix(pal[1], pal[0], Math.min(1, (k + e) * 1.1)) : mix(pal[1], pal[2], Math.min(0.85, -(k + e) * 0.9)); x.fill(); x.strokeStyle = x.fillStyle; x.lineWidth = 0.8; x.stroke(); }
    }
    poly(x, t); const g = x.createLinearGradient(cx - r * 0.5, my - r * 0.6, cx + r * 0.4, my + r * 0.6); g.addColorStop(0, mix(pal[1], pal[0], 0.75)); g.addColorStop(0.5, pal[1]); g.addColorStop(1, mix(pal[1], pal[2], 0.45)); x.fillStyle = g; x.fill();
    x.clip(); x.fillStyle = '#ffffff30'; x.beginPath(); x.ellipse(cx - r * 0.2, my - r * 0.42, r * 0.8, r * 0.3, -0.5, 0, TAU); x.fill();
    x.restore();
  }
  function word(x, s, cx, cy, size, fill) {
    x.save(); x.font = `${size}px "Lilita One", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    const y = cy + size * 0.35;
    x.strokeStyle = INK; x.lineWidth = size * 0.17; x.shadowColor = '#000a'; x.shadowBlur = size * 0.1; x.shadowOffsetY = size * 0.07; x.strokeText(s, cx, y); x.shadowColor = 'transparent';
    const g = x.createLinearGradient(0, y - size * 0.75, 0, y); g.addColorStop(0, '#ffffff'); g.addColorStop(1, fill || '#ffdf9e'); x.fillStyle = g; x.fillText(s, cx, y); x.restore();
  }
  const GLYPH = {
    skip: [['M-21 8C-15-20 11-22 18 4M19-9 18 5 5 1'], ['a']],
    reverse: [['M-19-8H15M5-18 16-8 5 2M19 12H-15M-5 2-16 12-5 22'], []],
    double: [['M-20-20H5V14H-20ZM-4-10H21V24H-4Z'], []],
  };
  function glyph(x, k, cx, cy, s) {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.lineCap = x.lineJoin = 'round';
    const pass = (c, lw, fill) => {
      x.strokeStyle = c; x.lineWidth = lw;
      if (k === 'double') for (const [a, b] of [[-20, -21], [-3, -8]]) { x.beginPath(); x.roundRect(a, b, 24, 32, 4); x.stroke(); if (fill) { x.fillStyle = a < -10 ? '#ffd27a' : '#fff'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); x.strokeStyle = c; x.lineWidth = lw; } }
      else x.stroke(new Path2D(GLYPH[k][0][0]));
      if (k === 'skip') { x.beginPath(); x.arc(0, 13, fill ? 6 : 8.5, 0, TAU); x.fillStyle = fill ? '#ffdf9e' : c; x.fill(); }
      if (k === 'double' && fill) { x.strokeStyle = '#c2281e'; x.lineWidth = 5; x.stroke(new Path2D('M9 1V15M2 8H16')); }
    };
    x.shadowColor = '#000a'; x.shadowBlur = 8; x.shadowOffsetY = 5; pass(INK, k === 'double' ? 6 : 13); x.shadowColor = 'transparent'; pass('#fff6e2', k === 'double' ? 1 : 6.5, true); x.restore();
  }
  const canvas = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  function base(x, inner) {
    const g = x.createLinearGradient(0, 0, w, h); [[0, '#fff0b0'], [0.22, '#c98423'], [0.42, '#ffe7a0'], [0.6, '#b06d18'], [0.8, '#ffdb7c'], [1, '#9a5a12']].forEach(q => g.addColorStop(...q));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = INK; x.beginPath(); x.roundRect(15, 15, w - 30, h - 30, 30); x.fill();
    x.beginPath(); x.roundRect(20, 20, w - 40, h - 40, 26); x.save(); x.clip(); inner(); 
    const v = x.createRadialGradient(w / 2, h * 0.45, h * 0.2, w / 2, h / 2, h * 0.62); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0008'); x.fillStyle = v; x.fillRect(0, 0, w, h); x.restore();
  }
  function rays(x, col, n) { x.save(); x.translate(w / 2, h / 2); x.fillStyle = col; for (let i = 0; i < n; i++) { x.rotate(TAU / n); x.beginPath(); x.moveTo(0, 0); x.lineTo(-22, -h); x.lineTo(22, -h); x.fill(); } x.restore(); }

  function paint(c, mult) {
    const [cv, x] = canvas(), d = W.CARDS[c.kind], plus = d.draw ? '+' + d.draw * mult : '';
    if (d.wild) {
      base(x, () => {
        const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, h * 0.6); g.addColorStop(0, '#6b3a8a'); g.addColorStop(0.5, '#2c1245'); g.addColorStop(1, '#0d0518'); x.fillStyle = g; x.fillRect(0, 0, w, h);
        [['red', -1, -1], ['blue', 1, -1], ['yellow', -1, 1], ['green', 1, 1]].forEach(([k, a, b]) => { const q = x.createRadialGradient(w / 2 + a * 100, h / 2 + b * 150, 0, w / 2 + a * 100, h / 2 + b * 150, 150); q.addColorStop(0, PAL[k][1] + 'cc'); q.addColorStop(1, PAL[k][1] + '00'); x.fillStyle = q; x.fillRect(0, 0, w, h); });
        rays(x, '#ffffff10', 16);
        for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + (i * 37 % 60) / 100})`; x.beginPath(); x.arc((i * 137.5) % w, (i * 211.3) % h, 0.8 + (i % 4) * 0.5, 0, TAU); x.fill(); }
      });
      [['red', 112, 138], ['blue', 272, 138], ['yellow', 112, 400], ['green', 272, 400]].forEach(([k, a, b]) => gem(x, shape(k), a, b, 60, PAL[k], 6));
      word(x, plus || 'WILD', w / 2, h / 2, plus ? 150 : 108);
    } else {
      const p = PAL[c.color], s = shape(c.color);
      base(x, () => {
        const g = x.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h / 2, h * 0.62); g.addColorStop(0, mix(p[1], p[0], 0.35)); g.addColorStop(0.45, p[1]); g.addColorStop(1, p[2]); x.fillStyle = g; x.fillRect(0, 0, w, h);
        rays(x, '#ffffff12', 14);
        x.globalAlpha = 0.13; x.strokeStyle = '#fff'; x.lineWidth = 2;
        for (let j = 0; j < 9; j++) for (let i = 0; i < 7; i++) { poly(x, outline(s).map(([a, b]) => [i * 64 + (j % 2) * 32 + a * 15, j * 64 + 12 + b * 15])); x.stroke(); }
        x.globalAlpha = 1;
      });
      const cy = h / 2 + (s === 'triangle' ? 4 : 0);
      gem(x, s, w / 2, cy, s === 'star' ? 142 : s === 'triangle' ? 138 : 126, p, 11);
      const ty = cy + (s === 'triangle' ? 26 : 4);
      if (c.kind === 'number') { word(x, c.value, w / 2, ty, 180); if (c.value === 6 || c.value === 9) { x.fillStyle = INK; x.beginPath(); x.roundRect(w / 2 - 42, ty + 74, 84, 18, 9); x.fill(); x.fillStyle = '#ffdf9e'; x.beginPath(); x.roundRect(w / 2 - 36, ty + 79, 72, 8, 4); x.fill(); } }
      else if (plus) word(x, plus, w / 2, ty, 142);
      else glyph(x, c.kind, w / 2, ty, 3.3);
      for (let i = 0; i < 2; i++) {
        x.save(); if (i) { x.translate(w, h); x.rotate(Math.PI); }
        if (c.kind === 'number') word(x, c.value, 62, 64, 74); else if (plus) word(x, plus, 68, 62, 58); else glyph(x, c.kind, 66, 62, 1.15);
        gem(x, s, 62, 122, 17, p, 3); x.restore();
      }
    }
    return cv;
  }
  function paintBack() {
    const [cv, x] = canvas();
    base(x, () => {
      const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, h * 0.6); g.addColorStop(0, '#c23a63'); g.addColorStop(0.5, '#7a1c4d'); g.addColorStop(1, '#2a0a2c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#f3b95a55'; x.lineWidth = 3;
      for (let r = 40; r < 420; r += 26) { x.beginPath(); for (let a = 0; a <= 72; a++) { const t = a / 72 * TAU, q = r * (1 + 0.07 * Math.sin(t * 8 + r * 0.05)); x[a ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(t) * q * 0.86, h / 2 + Math.sin(t) * q * 1.12); } x.stroke(); }
    });
    [[w / 2, 74, 'red'], [w / 2, h - 74, 'green'], [66, h / 2, 'blue'], [w - 66, h / 2, 'yellow']].forEach(([a, b, k]) => gem(x, shape(k), a, b, 25, PAL[k], 4));
    x.beginPath(); x.arc(w / 2, h / 2, 104, 0, TAU); x.fillStyle = '#e0a13a'; x.shadowColor = '#000a'; x.shadowBlur = 24; x.fill(); x.shadowColor = 'transparent';
    x.beginPath(); x.arc(w / 2, h / 2, 93, 0, TAU); x.fillStyle = '#2a0a2c'; x.fill(); word(x, '?!', w / 2, h / 2, 138);
    return cv;
  }
  /* One card per game mode, for the menu: color, gem and what sits on it. */
  const MODE = { classic: ['red', '7'], quick: ['yellow', 'bolt'], chaos: [null, '?!'], nomercy: ['red', '+8', ['#ff8f8f', '#6e0f22', '#14020a']], potato: ['yellow', 'bomb', ['#ffd08a', '#e2571a', '#4a0f04']], pure: ['blue', 'double'], custom: ['green', 'gear'] };
  function paintMode(id, name) {
    const [cv, x] = canvas(), [col, mark, own] = MODE[id] || MODE.custom, p = own || PAL[col] || ['#d59aff', '#5a2a86', '#0d0518'], s = col ? shape(col) : 'circle', cy = h * 0.42;
    base(x, () => { const g = x.createRadialGradient(w / 2, cy, 20, w / 2, h / 2, h * 0.62); g.addColorStop(0, mix(p[1], p[0], 0.35)); g.addColorStop(0.45, p[1]); g.addColorStop(1, p[2]); x.fillStyle = g; x.fillRect(0, 0, w, h); rays(x, '#ffffff14', 14); });
    if (col) gem(x, s, w / 2, cy, s === 'star' ? 140 : s === 'triangle' ? 134 : 122, p, 11); else [['red', -1, -1], ['blue', 1, -1], ['yellow', -1, 1], ['green', 1, 1]].forEach(([k, a, b]) => gem(x, shape(k), w / 2 + a * 78, cy + b * 82, 58, PAL[k], 6));
    const ty = cy + (s === 'triangle' && col ? 28 : 4);
    if (mark === 'double') glyph(x, mark, w / 2, ty, 3.3);
    else if (mark === 'bolt' || mark === 'gear') { const d = new Path2D(mark === 'bolt' ? 'M5-22-17 6H-3L-8 23 17-6H2L10-22Z' : Array.from({ length: 16 }, (_, i) => [0, 1].map(k => { const a = (i + k * 0.5 - 0.25) / 16 * TAU, q = i % 2 ? 16 : 23; return `${i || k ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }).join('')).join('') + 'ZM8 0A8 8 0 1 0-8 0 8 8 0 1 0 8 0Z'); x.save(); x.translate(w / 2, ty); x.scale(3.1, 3.1); x.lineJoin = 'round'; x.shadowColor = '#000a'; x.shadowBlur = 8; x.shadowOffsetY = 5; x.strokeStyle = INK; x.lineWidth = 8; x.stroke(d); x.shadowColor = 'transparent'; const g = x.createLinearGradient(0, -22, 0, 22); g.addColorStop(0, '#fff'); g.addColorStop(1, '#ffdf9e'); x.fillStyle = g; x.fill(d, 'evenodd'); x.restore(); }
    else if (mark === 'bomb') { x.save(); x.translate(w / 2 - 6, ty + 12); x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = 24; x.beginPath(); x.moveTo(38, -52); x.quadraticCurveTo(58, -96, 86, -76); x.stroke(); x.strokeStyle = '#ffdf9e'; x.lineWidth = 11; x.stroke(); const g = x.createRadialGradient(-24, -28, 6, 0, 0, 72); g.addColorStop(0, '#8d7497'); g.addColorStop(0.4, '#33213a'); g.addColorStop(1, '#0d0512'); x.fillStyle = g; x.strokeStyle = '#ffe9c0'; x.lineWidth = 7; x.shadowColor = '#000a'; x.shadowBlur = 16; x.beginPath(); x.arc(0, 0, 66, 0, TAU); x.fill(); x.stroke(); x.shadowColor = 'transparent'; x.fillStyle = '#ffd23f'; x.strokeStyle = INK; x.lineWidth = 5; poly(x, outline('star').map(([a, b]) => [92 + a * 25, -80 + b * 25])); x.stroke(); x.fill(); x.restore(); word(x, '3', w / 2 - 6, ty + 14, 84, '#ff9a5a'); }
    else word(x, mark, w / 2, ty, mark.length > 1 ? 142 : 180);
    let size = 66; x.font = `${size}px "Lilita One", Impact, sans-serif`; size = Math.min(size, size * (w - 104) / x.measureText(name).width); word(x, name, w / 2, h - 84, size);
    return cv;
  }
  const keyOf = (c, m) => (c ? [c.kind, c.color, c.value, m || 1].join() : 'back');
  W.cards = {
    w, h, PAL, gem, shape, key: keyOf,
    canvas(c, mult) { const k = keyOf(c, mult); return cache[k] || (cache[k] = c ? paint(c, mult || 1) : paintBack()); },
    /* Shared foil mask: the gold frame is metal, the rest is not. Green is roughness, blue is metalness. */
    foil() { const [cv, x] = canvas(); x.fillStyle = 'rgb(0,60,235)'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgb(0,105,0)'; x.beginPath(); x.roundRect(15, 15, w - 30, h - 30, 30); x.fill(); return cv; },
    /* Fonts must be ready before any card is painted. */
    ready: document.fonts ? document.fonts.load('80px "Lilita One"').catch(() => {}) : Promise.resolve(),
  };
  const img = (c, m) => { const k = keyOf(c, m); return `<img class="card" alt="" src="${urls[k] || (urls[k] = W.cards.canvas(c, m).toDataURL('image/webp', 0.92))}">`; };
  A.card = (c, mult) => img(c, mult);
  A.back = () => img(null);
  A.mode = (id, name) => { const k = 'mode' + id; return `<img class="card" alt="" draggable="false" src="${urls[k] || (urls[k] = paintMode(id, name).toDataURL('image/webp', 0.92))}">`; };
  const gems = {};
  A.shape = color => { if (!gems[color]) { const c = document.createElement('canvas'); c.width = c.height = 128; gem(c.getContext('2d'), shape(color), 64, 66, 46, PAL[color], 6); gems[color] = c.toDataURL(); } return `<img class="shape" alt="" src="${gems[color]}">`; };
})(globalThis);
