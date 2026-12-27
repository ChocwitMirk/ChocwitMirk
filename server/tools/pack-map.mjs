// Packs a World Editor map for the game, or unpacks it again. The game, the server and the World Editor read both kinds, but the
// website sends a map as it is: Lootalulu is 32 MB unpacked and 6 MB packed.
//
//   node tools/pack-map.mjs                      packs every .cmworld in assets/areas that isn't packed yet
//   node tools/pack-map.mjs Lootalulu.cmworld    packs that one (a name in assets/areas, or a path)
//   node tools/pack-map.mjs --unpack Lootalulu.cmworld    makes it plain text again, to change it with a script

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const AREAS = fileURLToPath(new URL('../../games/looting-legends-playtest/assets/areas/', import.meta.url));
const args = process.argv.slice(2), unpack = args.includes('--unpack'), named = args.filter((a) => !a.startsWith('--'));
if (unpack && !named.length) { console.error('Say which map to unpack.'); process.exit(1); }

const files = named.length ? named.map((n) => (fs.existsSync(n) ? n : path.join(AREAS, n))) : fs.readdirSync(AREAS).filter((n) => n.endsWith('.cmworld')).map((n) => path.join(AREAS, n));
const mb = (n) => (n / 1e6).toFixed(1) + ' MB';
for (const file of files) {
  const was = fs.readFileSync(file), packed = was[0] === 0x1f && was[1] === 0x8b;
  if (packed !== unpack) { console.log(`${path.basename(file)}: ${packed ? 'packed' : 'plain'} already, ${mb(was.length)}`); continue; }
  const plain = packed ? zlib.gunzipSync(was) : was;
  if (JSON.parse(plain).format !== 'cmworld') throw new Error(file + " isn't a World Editor map");
  const now = unpack ? plain : zlib.gzipSync(was, { level: 9 });
  fs.writeFileSync(file, now);
  console.log(`${path.basename(file)}: ${mb(was.length)} -> ${mb(now.length)}`);
}
