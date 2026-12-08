// Procedural fir-branch atlas (no image files): side view with snow along the top, top-down view with snow clumps,
// plus solid swatches for the inner core and bark. Layout must match tools/pine2.py UVs.
G.makePineTexture = function (size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); const S = size / 512;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const greens = ['#0f2722', '#143229', '#1a3d33', '#21493c', '#2a5646', '#356552'];
  const needle = (px, py, ang, len, w) => { x.strokeStyle = greens[(rnd() * greens.length) | 0]; x.lineWidth = w * S; x.beginPath(); x.moveTo(px * S, py * S); x.lineTo((px + Math.cos(ang) * len) * S, (py + Math.sin(ang) * len) * S); x.stroke(); };
  const twig = (x0, y0, x1, y1, sag, nlen, density, w) => {
    const pts = [];
    for (let t = 0; t <= 1.0001; t += 1 / 60) { const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag; pts.push([px, py, t]); }
    x.strokeStyle = '#2b1d16'; x.lineCap = 'round';
    for (let i = 1; i < pts.length; i++) { x.lineWidth = Math.max(0.8, w * (1 - pts[i][2] * 0.7)) * S; x.beginPath(); x.moveTo(pts[i - 1][0] * S, pts[i - 1][1] * S); x.lineTo(pts[i][0] * S, pts[i][1] * S); x.stroke(); }
    const dir = Math.atan2(y1 - y0, x1 - x0);
    for (const [px, py, t] of pts) for (let k = 0; k < density; k++) for (const sd of [-1, 1]) {
      const L = nlen * (1 - t * 0.55) * (0.7 + rnd() * 0.5);
      needle(px + rnd() * 3, py + rnd() * 3, dir + sd * (0.75 + rnd() * 0.45), L, 1.6 + rnd() * 1.2);
    }
    return pts;
  };
  const snow = (cx, cy, r) => { // irregular wind-packed clump: several flat lobes, lit from above, blue in the underside
    const n = 3 + ((rnd() * 4) | 0);
    for (let k = 0; k < n; k++) {
      const ox = (rnd() - 0.5) * r * 1.6, oy = (rnd() - 0.5) * r * 0.5, rr = r * (0.45 + rnd() * 0.5);
      const g = x.createLinearGradient(0, (cy + oy - rr * 0.5) * S, 0, (cy + oy + rr * 0.5) * S);
      g.addColorStop(0, '#f7fafd'); g.addColorStop(0.6, '#e4ecf5'); g.addColorStop(1, '#a9bdd3');
      x.fillStyle = g; x.beginPath(); x.ellipse((cx + ox) * S, (cy + oy) * S, rr * S, rr * 0.42 * S, (rnd() - 0.5) * 0.3, 0, Math.PI * 2); x.fill();
    }
  };
  x.clearRect(0, 0, size, size);
  // --- side view (canvas y 0..200): needles, side shoots, snow riding along the top
  let main = twig(8, 120, 505, 140, 14, 34, 2, 6);
  for (let i = 0; i < 6; i++) { const p = main[8 + i * 8]; if (!p) break; twig(p[0], p[1], p[0] + 70 + rnd() * 40, p[1] + (i % 2 ? -40 : 30), 6, 18, 1, 2.5); }
  for (let t = 0.02; t < 0.93; t += 0.035) { const p = main[Math.floor(t * 60)]; if (rnd() < 0.85) snow(p[0] + rnd() * 10, p[1] - 10 - rnd() * 6, 12 + rnd() * 12 * (1 - t * 0.5)); }
  // --- top-down view (canvas y 210..410): flat fan of needles, snow clumps over it
  main = twig(8, 310, 505, 310, 0, 44, 3, 6);
  for (let i = 0; i < 9; i++) { const p = main[6 + i * 6]; if (!p) break; for (const sd of [-1, 1]) twig(p[0], p[1], p[0] + 60 + rnd() * 50, p[1] + sd * (45 + rnd() * 25), 4 * sd, 20, 1, 2.5); }
  for (let k = 0; k < 46; k++) { const t = rnd() * 0.9, p = main[Math.floor(t * 60)]; snow(p[0] + (rnd() - 0.5) * 30, p[1] + (rnd() - 0.5) * 120 * (1 - t * 0.6), 7 + rnd() * 14 * (1 - t * 0.5)); }
  // --- swatches (canvas y 430..512): inner-core green, bark
  x.fillStyle = '#10261f'; x.fillRect(0, 430 * S, 160 * S, 82 * S);
  x.fillStyle = '#3a2a20'; x.fillRect(180 * S, 430 * S, 150 * S, 82 * S);
  return c;
};
