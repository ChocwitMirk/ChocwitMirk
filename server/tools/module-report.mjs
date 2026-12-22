// Prints which game modules run with no screen (node server/tools/module-report.mjs).
import { loadGameModules } from '../shared/game-modules.mjs';
const r = loadGameModules();
console.log(`${r.loaded.length} of ${r.loaded.length + r.failed.length} game modules load in Node.\n`);
console.log('Fail (needs the 3D library or the browser at load time):');
for (const f of r.failed) console.log(`  ${f.name}  (index.html line ${f.line}): ${f.error}`);
