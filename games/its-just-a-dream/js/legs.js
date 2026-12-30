// The day nurse came as one solid piece, like a statue. This finds the two legs under her skirt and walks her on them, and the skirt goes with them.
const HIP = .93, KNEE = .49, ANK = .095, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let found = null; // the same for every copy of her
function find(g) {
  if (found) return found; const P = g.attributes.position.array, n = P.length / 3, I = g.index.array, up = new Int32Array(n).fill(-1), root = i => { while (up[i] >= 0) i = up[i]; return i; }, same = new Map(); // corners that sit on each other are one corner
  const join = (a, b) => { a = root(a); b = root(b); if (a !== b) up[a] = b; }; for (let i = 0; i < n; i++) if (P[i * 3 + 1] < .30) { const k = [0, 1, 2].map(j => Math.round(P[i * 3 + j] * 4000)).join(); same.has(k) ? join(i, same.get(k)) : same.set(k, i); }
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]]; if (P[a * 3 + 1] < .30 && P[b * 3 + 1] < .30 && P[c * 3 + 1] < .30) { join(a, b); join(b, c); } }
  const S = new Map(); for (let i = 0; i < n; i++) if (P[i * 3 + 1] < .30) { const r = root(i), q = S.get(r) || [0, 0, 0]; q[0]++; q[1] += P[i * 3]; q[2] += P[i * 3 + 2]; S.set(r, q); } const big = [...S].sort((a, b) => b[1][0] - a[1][0]).slice(0, 2).sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0]).map(q => q[0]);
  // the middle of each leg, from the shin up
  const C = [0, 1].map(k => { let x = 0, z = 0, m = 0; for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; if (y > .22 && y < .28 && root(i) === big[k]) { x += P[i * 3]; z += P[i * 3 + 2]; m++; } } return [x / m, z / m]; }), leg = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (y > .475) continue; const near = Math.hypot(x - C[0][0], z - C[0][1]) < Math.hypot(x - C[1][0], z - C[1][1]) ? 0 : 1, r = root(i); if (y < .30) leg[i] = r === big[0] ? 0 : r === big[1] ? 1 : near; else if (Math.hypot(x - C[near][0], z - C[near][1]) < (y < .445 ? .2 : .085)) leg[i] = near; }
  const low = []; for (let i = 0; i < n; i++) if (leg[i] >= 0 || P[i * 3 + 1] < 1.02) low.push(i); return found = { C, leg, low, base: P.slice(), n: [big.length, S.size] };
}
export function legs(D) {
  const L = find(D.mesh.geometry), mid = (L.C[0][1] + L.C[1][1]) / 2; let own = null, ph = 0, w = 0, y0 = D.mesh.position.y; const K = [{}, {}];
  return (v, dt) => { // v: how fast she is going. Her feet keep up with the floor
    const go = v > .05 ? 1 : 0; w += (go - w) * Math.min(1, Math.abs(dt) * 6); if (!own && !go) return; if (w < .004 && !go) { if (w) { w = 0; own.array.set(L.base); own.needsUpdate = true; D.mesh.position.y = y0; D.mesh.rotation.set(0, 0, 0); } return; }
    if (!own) { D.mesh.geometry = D.mesh.geometry.clone(); own = D.mesh.geometry.attributes.position; } const A = Math.min(.40, .22 + v * .15), s = D.mesh.parent.scale.x; ph += dt * Math.PI * v / (2 * Math.sin(A) * .90 * s);
    for (let k = 0; k < 2; k++) { const f = ph + k * Math.PI, th = A * Math.sin(f) * w, bend = (.10 + .85 * Math.max(0, Math.cos(f)) ** 1.5) * w, q = K[k], shin = th - bend, foot = -shin * .72 + .22 * Math.max(0, Math.sin(f)) * w - .30 * Math.max(0, -Math.sin(f)) * Math.max(0, Math.cos(f) + .5) * w; const cz = L.C[k][1], z = cz + (mid - cz) * w; q.x = L.C[k][0]; q.cz = cz; q.ky = HIP - (HIP - KNEE) * Math.cos(th); q.kz = z + (HIP - KNEE) * Math.sin(th); q.c = Math.cos(shin); q.s = Math.sin(shin); q.fc = Math.cos(foot); q.fs = Math.sin(foot); q.d = q.kz - z; q.low = 9; }
    const a = own.array, b = L.base; for (const i of L.low) { const j = i * 3, x = b[j], y = b[j + 1], z = b[j + 2], k = L.leg[i];
      if (k >= 0) { const q = K[k]; let dy = y - KNEE, dz = z - q.cz; const e = 1 - ss(ANK - .035, ANK + .045, y); if (e > 0) { const ay = ANK - KNEE, ry = dy - ay, fy = ry * q.fc + dz * q.fs, fz = dz * q.fc - ry * q.fs; dy = ay + ry + (fy - ry) * e; dz += (fz - dz) * e; } const Y = q.ky + dy * q.c + dz * q.s, Z = q.kz + dz * q.c - dy * q.s; a[j] = x; a[j + 1] = Y; a[j + 2] = Z; if (Y < q.low) q.low = Y; }
      else { const h = 1 - ss(.46, 1.0, y), l = Math.min(1, Math.max(0, .5 - (x + .015) / .26)), side = d => d * (d * (z - mid) > 0 ? .92 : .40), d = side(K[0].d) * l + side(K[1].d) * (1 - l); a[j] = x; a[j + 1] = y + Math.abs(d) * h * .10; a[j + 2] = z + d * h; } }
    own.needsUpdate = true; D.mesh.position.y = y0 - Math.min(K[0].low, K[1].low); D.mesh.rotation.set(0, .035 * Math.sin(ph) * w, .014 * Math.cos(ph) * w); // whichever foot is lowest is on the floor
  };
}
