// Loads the game's own code modules out of the bundled game page, so the server runs the exact same rules
// (items, monsters, maps, collision, inventory, ...) as the browser game, without a copy that drifts.
//
// The page (games/looting-legends-playtest/index.html) holds every module as
//   // ===== app/some/module.js
//   __M["app/some/module.js"] = (() => { ...module code... })();
// We cut each one out and run it in order, with no screen: localStorage is a small stand-in, and window and document are
// not there. Modules that need a page at load time fail and are reported; making the ones the server needs load cleanly is
// part of the task board (server/TASKS.md). THREE is the 3D library in the version the page uses: the server never draws,
// but the World Editor's models (houses, cliffs, trees) get their walls and floors from their 3D shapes (src/world/areas.mjs).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** the game's model loader without pictures: Node can't decode them, and only the shapes count here */
class ShapeLoader extends GLTFLoader {
  constructor(manager) {
    super(manager);
    this.register(() => ({ name: 'no-pictures', loadTexture: async () => new THREE.Texture() }));
  }
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const GAME_PAGE = path.resolve(HERE, '../../games/looting-legends-playtest/index.html');

const START = /^__M\["([^"]+)"\] = \(\(\) => \{$/;
const MARK = /^\/\/ ===== /;
const END = /^\}\)\(\);\s*$/;

/** Every module in the page, in load order: { name, code, line } (line is 1-based, where the module starts). */
export function listModules(page = GAME_PAGE) {
  const lines = fs.readFileSync(page, 'utf8').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = START.exec(lines[i]);
    if (!m) continue;
    // the module runs until the last "})();" before the next "// ===== " marker (or the end of the script)
    let next = i + 1;
    while (next < lines.length && !MARK.test(lines[next]) && !/^<\/script>/.test(lines[next])) next++;
    let end = next - 1;
    while (end > i && !END.test(lines[end])) end--;
    if (end <= i) { out.push({ name: m[1], code: null, line: i + 1 }); continue; }
    out.push({ name: m[1], code: lines.slice(i + 1, end).join('\n'), line: i + 1 });
  }
  return out;
}

/** A localStorage stand-in that keeps everything in memory. */
export function memoryStorage(seed = {}) {
  const d = new Map(Object.entries(seed));
  return {
    getItem: (k) => (d.has(k) ? d.get(k) : null),
    setItem: (k, v) => { d.set(k, String(v)); },
    removeItem: (k) => { d.delete(k); },
    clear: () => d.clear(),
    key: (i) => [...d.keys()][i] ?? null,
    get length() { return d.size; },
  };
}

/**
 * Run the game's modules with no screen.
 * opts.only: a list of module names to keep (their dependencies must be in the list too); default: all.
 * opts.save: what the browser's localStorage holds, { key: text }, for modules that read a saved game (default: nothing).
 * opts.quiet: hide the modules' console warnings while loading (default true).
 * Returns { modules: { name: exports }, loaded: [names], failed: [{ name, line, error }] }.
 */
export function loadGameModules(opts = {}) {
  const { only = null, quiet = true, page = GAME_PAGE, save = {} } = opts;
  const keep = only ? new Set(only) : null;
  const __M = {};
  const loaded = [], failed = [];
  const g = {
    localStorage: memoryStorage(save), sessionStorage: memoryStorage(),
    window: undefined, document: undefined, navigator: { userAgent: 'node' }, THREE, GLTFLoader: ShapeLoader,
  };
  const warn = console.warn, log = console.log;
  if (quiet) { console.warn = () => {}; console.log = () => {}; }
  try {
    for (const m of listModules(page)) {
      if (keep && !keep.has(m.name)) continue;
      if (!m.code) { failed.push({ name: m.name, line: m.line, error: 'could not find the end of the module' }); __M[m.name] = {}; continue; }
      try {
        const run = new Function('__M', ...Object.keys(g), m.code);
        __M[m.name] = run(__M, ...Object.values(g)) || {};
        loaded.push(m.name);
      } catch (e) {
        failed.push({ name: m.name, line: m.line, error: String((e && e.message) || e).slice(0, 160) });
        __M[m.name] = {};
      }
    }
  } finally { console.warn = warn; console.log = log; }
  return { modules: __M, loaded, failed };
}
