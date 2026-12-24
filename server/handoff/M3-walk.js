async (ctx, H) => { const AREA = H.walkArea || 'newisland', A = ctx.world.get(AREA), w = A.world, M = A.meta, W = ctx.world;
  const all = [...(M.editorObjects || []), ...(M.libraryObjects || []), ...(M.itemProps || [])];
  const grid = new Map(), key = (x, z) => Math.floor(x / 10) + ',' + Math.floor(z / 10);
  for (const o of all) { const k = key(o.position[0], o.position[2]); (grid.get(k) || grid.set(k, []).get(k)).push(o); }
  const nearest = (x, z) => { let best = null, bd = 1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get((Math.floor(x / 10) + i) + ',' + (Math.floor(z / 10) + j)) || []) { const d = Math.hypot(o.position[0] - x, o.position[2] - z); if (d < bd) { bd = d; best = o; } } return best ? [best.assetId || best.lib || best.id, best.name, +bd.toFixed(1)] : null; };
  const half = M.half || 600, wl = w.waterLevel ?? 0, blocks = [], drops = [], stuck = new Map();
  const lines = [];
  for (let z = -half + 20; z < half; z += H.gap || 20) lines.push([[-half, z], [half, z]]);
  for (let x = -half + 20; x < half; x += H.gap || 20) lines.push([[x, -half], [x, half]]);
  for (const [[x0, z0], [x1, z1]] of lines) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 0.5); let P = null;
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; const t = w.terrainHeight(x, z);
      if (!(t > wl + 0.2)) { P = null; continue; }   // sea: start again on the next land
      if (!P) { const y = W.heightAt(AREA, x, z, t + 0.5); P = { x, z, y: y ?? t }; continue; }
      const y = W.heightAt(AREA, x, z, Math.max(P.y, t) + 0.3); if (y == null) { drops.push([+x.toFixed(1), +z.toFixed(1), 'no ground', +P.y.toFixed(1), +t.toFixed(1)]); P = null; continue; }
      const to = { x, z, y };
      const r = W.step(AREA, P, to);
      if (r === 'wall') { const b = W.blocked(AREA, x, P.y, z, { soft: false }); const tag = b && b.tag ? b.tag : String(b); const nb = nearest(x, z); const k = Math.round(x / 3) + ',' + Math.round(z / 3);
        if (!stuck.has(k)) { stuck.set(k, 1); blocks.push([+x.toFixed(1), +z.toFixed(1), +P.y.toFixed(1), tag, nb]); }
        // hop over it: start again a little further on
        P = null; continue; }
      if (y < t - 1 && !(w.isUnder && w.isUnder(x, z, y + 0.5))) drops.push([+x.toFixed(1), +z.toFixed(1), 'below the land', +P.y.toFixed(1), +y.toFixed(1), +t.toFixed(1)]);
      P = to; }
  }
  const byTag = {}; for (const b of blocks) byTag[b[3]] = (byTag[b[3]] || 0) + 1;
  const far = blocks.filter(b => !b[4] || b[4][2] > 4);
  return { lines: lines.length, blocks: blocks.length, byTag, farFromAnything: far.length, far: far.slice(0, 40), drops: drops.slice(0, 30), nDrops: drops.length }; }
