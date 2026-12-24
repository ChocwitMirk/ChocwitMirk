// Finds names the game page uses and never declares, such as a function that lives in another part of the page. Such a mistake only
// shows when that line runs, so no other test sees it: in v0.7.475 it kept most shops from opening.
//
//   npm i --prefix /tmp/lint eslint globals      (once; the server itself doesn't need them)
//   node tools/unknown-names.mjs /tmp/lint
//
// Prints the line in index.html and the name. Nothing printed: all is well. Takes about 5 seconds.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const need = createRequire(path.resolve(process.argv[2] ?? '.', 'x.js')), { Linter } = need('eslint'), globals = need('globals');
const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const from = page.indexOf('<script type="module">') + 22, code = page.slice(from, page.indexOf('</script>', from)), above = page.slice(0, from).split('\n').length - 1;
const GUARDED = new Set(['Buffer', 'PROC_BUILD']);   // asked for with typeof, or only outside a browser
const found = new Linter().verify(code, [{ languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser, __M: 'writable' } }, linterOptions: { noInlineConfig: true }, rules: { 'no-undef': 'error', 'no-const-assign': 'error' } }])
  .filter((m) => m.ruleId && !GUARDED.has(/^'(.+?)'/.exec(m.message)?.[1]));
for (const m of found) console.log(`index.html:${m.line + above}: ${m.message}`);
process.exitCode = found.length ? 1 : 0;
