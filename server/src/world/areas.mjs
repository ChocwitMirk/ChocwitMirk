// Loads the game's areas with no screen: land, water, walls, floors above and below the ground. The map files are read
// from the game's own assets/ folder and built by the game's own code (app/sim/), so the server's world is the game's world.
//
// To add an area (S36): add an entry to AREAS with a load() that returns { world, spawn: { x, y, z, facing }, meta }.

import fs from 'node:fs/promises';
import path from 'node:path';

const text = (buf) => new TextDecoder().decode(buf);

/** a map file from the game folder, unpacked if it's gzipped */
async function mapFile(game, dir, file) {
  const b = await fs.readFile(path.join(dir, 'assets/areas', file));
  return game['app/sim/gz.js'].gunzipMaybe(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

export const AREAS = {
  rookgaard: {
    name: 'Rookgaard',
    // The places you may swim. The game keeps these in SWIM_DEFAULTS in its main script, which can't run without a screen,
    // so they're repeated here; test/world.test.mjs fails if the game's list changes.
    swim: [[[34, 20], [50, 20], [57, 18], [63, 18], [66.2, 20.5], [66.2, 48], [58, 50.2], [44, 49], [34, 49]]],
    async load(game, dir) {
      const R = game['app/sim/rookgaard.js'];
      const [land, levels] = await Promise.all([mapFile(game, dir, 'rookgaard.bin'), mapFile(game, dir, 'rookgaard_levels.json')]);
      const data = R.parseArea(land);
      data.levels = JSON.parse(text(levels));
      data.detail = null;                 // scenery models: only for drawing
      return { world: R.buildRookgaard(data), spawn: R.rookSpawn(data), meta: data.meta };
    },
  },
};

/** the swim zones in the shape World.inSwimZone reads: { pts, min, max }, plus the ones placed in the map */
export function swimZones(area, meta) {
  const loops = (area.swim || []).map((pts) => {
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    return { pts, min: [Math.min(...xs), Math.min(...zs)], max: [Math.max(...xs), Math.max(...zs)] };
  });
  return [...loops, ...((meta && meta.swimAreas) || []).map((m) => ({ x: m.x, z: m.z, r: m.r }))];
}
