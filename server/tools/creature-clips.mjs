// Writes shared/creature-clips.json: the animations each creature model has, read from the .glb files the game draws.
//   node tools/creature-clips.mjs      run it when a creature's model changes (test/creature-moves.test.mjs says when)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const OUT = fileURLToPath(new URL('../shared/creature-clips.json', import.meta.url));
/** the names of the animations in a .glb file: only its first part, the description, is read */
export function clipsOf(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(20); fs.readSync(fd, head, 0, 20, 0);
    const json = Buffer.alloc(head.readUInt32LE(12)); fs.readSync(fd, json, 0, json.length, 20);
    return (JSON.parse(json.toString('utf8')).animations || []).map((a) => a.name);
  } finally { fs.closeSync(fd); }
}
/** { model file: [animation, ...] } for every creature kind that has one */
export function allClips() {
  const { CREATURE_TYPES } = loadGameModules().modules['app/data/creature-types.js'], dir = process.argv[2] || path.join(path.dirname(GAME_PAGE), 'assets', 'creatures'), out = {};
  for (const f of [...new Set(Object.values(CREATURE_TYPES).map((T) => T.file).filter(Boolean))].sort()) {
    const file = path.join(dir, f + '.glb');
    if (fs.existsSync(file)) out[f] = clipsOf(file).sort();
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(OUT, '{\n' + Object.entries(allClips()).map(([f, c]) => `  ${JSON.stringify(f)}: ${JSON.stringify(c)}`).join(',\n') + '\n}\n');
  console.log(`Written: ${OUT}`);
}
