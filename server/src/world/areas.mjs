// Loads the game's areas with no screen: land, water, walls, floors above and below the ground. The map files are read
// from the game's own assets/ folder and built by the game's own code (app/sim/), so the server's world is the game's world.
//
// To add an area: add an entry to AREAS with a load() that returns { world, spawn: { x, y, z, facing }, meta }. For a map
// from the World Editor that is one line: editorMap('Its_File.cmworld').

import fs from 'node:fs/promises';
import path from 'node:path';

const text = (buf) => new TextDecoder().decode(buf);

/** a map file from the game folder, unpacked if it's gzipped */
async function mapFile(game, dir, file) {
  const b = await fs.readFile(path.join(dir, 'assets/areas', file));
  return game['app/sim/gz.js'].gunzipMaybe(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

/** run part of the game's map code without the 3D library's remarks about shapes that are fine */
async function hush(fn) {
  const warn = console.warn;
  console.warn = (...a) => { if (!String(a[0]).startsWith('THREE.')) warn(...a); };
  try { return await fn(); } finally { console.warn = warn; }
}

/** a World Editor map, read as the game's prepareArea() does. convert(map) is the game's own converter. */
async function readEditorMap(game, dir, file) {
  const map = JSON.parse(text(await mapFile(game, dir, file)));
  const hasAsset = game['app/view/editor-objects.js'].hasEditorAsset;
  return { map, convert: (m) => game['app/sim/cmworld.js'].convertCmworld(m, { hasAsset }) };
}

/** the blueberry bushes placed on the map, as the game's attachMapItems (view/map-items.js) adds them. (build.mjs makes them pickable) */
function addBerryBushes(game, world, meta) {
  const { BERRY_BUSH_IDS, BUSH_PICKED } = game['app/data/shared-item-ids.js'], { makeBerryBush, berryBushShape } = game['app/view/resource-props.js'];
  world.berryBushes = [];
  for (const { id, position: [x, y, z], scale } of meta.itemProps || []) {
    if (!BERRY_BUSH_IDS.has(id)) continue;
    const s = Math.abs(scale[1]) || 1, box = world.addBox(x - 0.45 * s, y, z - 0.45 * s, x + 0.45 * s, y + 0.9 * s, z + 0.45 * s, { color: 'none', tag: 'berry' });
    box.shape = berryBushShape(x, y, z, s);
    world.berryBushes.push({ x, y, z, s, mesh: makeBerryBush(() => 0.5, id === BUSH_PICKED), box });
  }
  world._grid = null;
}

/** the walls and floors of the World Editor's models: houses, cliffs, bridges, trees */
async function addModels(game, world) {
  const group = { isScene: true, userData: {}, add() {}, remove() {} };       // where the game would put them to be drawn
  const a = game['app/view/editor-objects.js'].attachEditorObjects(world, group);
  const from = world.boxes.length;
  const b = await game['app/view/library-objects.js'].attachLibraryObjects(world, group);
  // The game adds these a moment after the area is drawn, so its snow piles were already placed without them (plants.mjs)
  for (let i = from; i < world.boxes.length; i++) world.boxes[i].late = true;
  const missing = [...Object.keys(a.missing), ...Object.keys(b.missing)];
  // A drawbridge's deck is always here (SOFT: it never stops anyone passing below); while it's raised, bridges.mjs keeps
  // anyone from stepping onto it until someone pays the toll.
  const meta = (world.rook || world.home).meta;
  for (const d of meta.drawbridges || []) {
    const fx = Math.sin(d.facing), fz = Math.cos(d.facing), r = d.width / 2 * Math.max(Math.abs(fz), Math.abs(fx)) + 0.5 * Math.min(Math.abs(fz), Math.abs(fx));
    for (let k = 0; k < d.len; k++) {
      const x = d.x + fx * (k + 0.5), z = d.z + fz * (k + 0.5);
      world.addBox(x - r, d.y, z - r, x + r, d.y + 0.3, z + r, { color: 'none', tag: 'drawbridge' });
    }
  }
  world._grid = null;
  return missing;
}

const editorMap = (file) => (game, dir) => hush(async () => {
  const { map, convert } = await readEditorMap(game, dir, file), R = game['app/sim/rookgaard.js'];
  const data = convert(map), world = R.buildRookgaard(data);
  addBerryBushes(game, world, data.meta);
  return { world, spawn: R.rookSpawn(data), meta: data.meta, missing: await addModels(game, world) };
});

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
  island: {
    name: 'Home Island',                  // with the Hunting Island: one map
    swim: [{ x: -14.2, z: -330.6, r: 4.6 }],
    load: (game, dir) => hush(async () => {
      const I = game['app/sim/island.js'];
      const { map, convert } = await readEditorMap(game, dir, path.basename(I.HOME_MAP_FILE));
      const data = I.homeFromCmworld(map, convert), world = I.buildHomeIsland(data);
      addBerryBushes(game, world, data.meta);
      return { world, spawn: I.homeSpawn(data), meta: data.meta, missing: await addModels(game, world) };
    }),
  },
  lootalulu: { name: 'Lootalulu', load: editorMap('Lootalulu.cmworld') },
  newisland: { name: 'Kyra', load: editorMap('New_Island.cmworld') },
  homestead: { name: "Settler's Isle", load: editorMap('Settlers_Isle.cmworld') },
  underwater: {
    name: 'Under the sea',
    floaty: true,                         // a jump goes higher and lasts longer
    async load(game) {
      const U = game['app/sim/underwater.js'];
      return { world: U.buildUnderwater(), spawn: U.UNDERWATER_SPAWN, meta: {} };
    },
  },
};

/** the swim zones in the shape World.inSwimZone reads: { pts, min, max } or { x, z, r }, plus the ones placed in the map */
export function swimZones(area, meta) {
  const own = (area.swim || []).map((s) => {
    if (!Array.isArray(s)) return s;
    const xs = s.map((p) => p[0]), zs = s.map((p) => p[1]);
    return { pts: s, min: [Math.min(...xs), Math.min(...zs)], max: [Math.max(...xs), Math.max(...zs)] };
  });
  return [...own, ...((meta && meta.swimAreas) || []).map((m) => ({ x: m.x, z: m.z, r: m.r }))];
}
