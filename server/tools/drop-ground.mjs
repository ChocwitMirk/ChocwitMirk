// Where supply drops may land: spots in a grid over each map that somebody can walk to from where they arrive, over land,
// through caves and doors and over the drawbridge, but not by boat or turtle. The game page keeps them in
// app/game/drop-ground.js, one bit for each spot. After a change to a map:
//
//   node --max-old-space-size=6000 --disable-warning=ExperimentalWarning tools/drop-ground.mjs     walks every map, and writes them into the page
//
// test/reach.test.mjs says when that is needed.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { CROSSING_Z } from '../src/world/ways.mjs';
import { walk } from '../test/reachable.mjs';

/** metres between the spots of each map (Rookgaard's woods have little open ground, so it's looked at more closely) */
export const STEPS = { rookgaard: 3, island: 8, lootalulu: 8, newisland: 8, homestead: 4 };

/** walk(), but only on foot, and on the islands from where the captain sets you down on the Hunting Island. steps: walk()'s */
export function onFoot(W, game, key, steps) {
  const area = W.get(key), boats = area.meta.ferries || [], H = game['app/sim/island.js'].HUNT_PORT.arrive;
  const jumps = area.jumps.filter((j) => !j.boat && !boats.some((f) => f.x === j.a.x && f.z === j.a.z));
  const start = key === 'island' ? { x: H.x, y: area.world.surfaceAt(H.x, H.z, 3).h, z: H.z } : W.spawnPoint(key);
  return walk({ ...W, get: () => ({ ...area, jumps }), spawnPoint: () => start }, game, key, steps);
}

/** may a crate come down here, apart from whether anybody can walk to it? The height, or null */
export function landing(W, game, key, x, z) {
  const w = W.get(key).world;
  if ((key === 'island' && z < CROSSING_Z + 8) || w.terrainHeight(x, z) < w.waterLevel + 0.6 || W.inSafeZone(key, x, z)) return null;
  const s = game['app/game/zones.js'].findStandSpot(w, x, z, { area: key, maxR: 0.1, notSafe: true });
  return s.moved || s.fallback ? null : s.y;
}

export function survey(W, game, key) {
  const T = W.get(key).world.terrain, step = STEPS[key], x0 = T.x0 + 8, z0 = T.z0 + 8, n = Math.floor(((T.n - 1) * T.cs - 16) / step) + 1;
  const foot = onFoot(W, game, key), bits = Buffer.alloc(Math.ceil(n * n / 8));
  let good = 0, bad = 0;
  for (let k = 0; k < n * n; k++) {
    const x = x0 + (k % n) * step, z = z0 + Math.floor(k / n) * step, y = landing(W, game, key, x, z);
    if (y === null) continue;
    if (foot.near(x, z, y, 1)) { bits[k >> 3] |= 1 << (k & 7); good++; } else bad++;
  }
  return { good, bad, row: { x0, z0, step, n, bits: bits.toString('base64') } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const game = loadGameModules().modules, W = await createWorld({ game, keys: Object.keys(STEPS) }), rows = [];
  for (const key of Object.keys(STEPS)) {
    const { good, bad, row } = survey(W, game, key);
    console.log(`${key}: ${good} spots, ${bad} left out because nobody can walk there`);
    rows.push(`  ${key}: { x0: ${row.x0}, z0: ${row.z0}, step: ${row.step}, n: ${row.n}, bits: '${row.bits}' },`);
  }
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), at = /(const DROP_GROUND = \{\n)[\s\S]*?(\n?\};)/;
  if (!at.test(page)) throw new Error('DROP_GROUND is not in the page');
  fs.writeFileSync(GAME_PAGE, page.replace(at, (_, a) => `${a}${rows.join('\n')}\n};`));
}
