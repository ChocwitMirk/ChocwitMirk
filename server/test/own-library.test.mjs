// M57: Three.js, PeerJS and the fonts come from the game's own folder, so the game needs no other website
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), dir = path.dirname(GAME_PAGE), has = (f) => fs.existsSync(path.join(dir, f));

test('the page loads no script, style or font from another website', () => {
  assert.doesNotMatch(page, /<(?:script|link|img|iframe)[^>]*(?:src|href)="(?:https?:)?\/\//);
  assert.doesNotMatch(page, /jsdelivr|unpkg|cdnjs|googleapis|gstatic/); assert.doesNotMatch(fs.readFileSync(path.join(dir, 'lib/fonts/fonts.css'), 'utf8'), /https?:/);
});

test('everything it names in lib/ is there, and what those files ask for as well', () => {
  const map = JSON.parse(/<script type="importmap">(.*?)<\/script>/.exec(page)[1]).imports, file = (from, name) => (name === 'three' ? map.three : name.startsWith('three/addons/') ? map['three/addons/'] + name.slice(13) : path.posix.join(path.posix.dirname(from), name));
  const seen = new Set(), look = (f) => { f = path.posix.normalize(f); if (seen.has(f)) return; seen.add(f); assert.ok(has(f), f); if (f.endsWith('.js') && f.includes('/three/')) for (const [, n] of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/^(?:import\b[^'"]*?|\} )from ['"]([^'"]+)['"]/gm)) look(file(f, n)); };
  for (const [, n] of page.matchAll(/^import [^\n]* from '(three[^']*)'/gm)) look(file('', n));
  for (const [, n] of page.matchAll(/href="(lib\/[^"]+)"/g)) look(n); look(/const PEERJS_URL = '([^']+)'/.exec(page)[1]);
  assert.ok(seen.size >= 9, [...seen].join()); assert.match(fs.readFileSync(path.join(dir, map.three), 'utf8').slice(0, 3e5) + fs.readFileSync(path.join(dir, map.three), 'utf8').slice(3e5), /"160"/);
  const css = fs.readFileSync(path.join(dir, 'lib/fonts/fonts.css'), 'utf8'), fonts = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]); assert.equal(fonts.length, 20); for (const f of fonts) assert.ok(has('lib/fonts/' + f), f);
  for (const f of ['three/LICENSE', 'peerjs/LICENSE', ...['lilita-one', 'nunito', 'jetbrains-mono', 'cinzel', 'cormorant-garamond'].map((n) => `fonts/LICENSE-${n}.txt`)]) assert.ok(has('lib/' + f), f);
});

test('M60: models that want a credit have it on the Info page', async () => {
  const fs = await import('node:fs'), { GAME_PAGE } = await import('../shared/game-modules.mjs'), page = fs.readFileSync(GAME_PAGE, 'utf8'), info = page.slice(page.indexOf('info: () => dialog(`<h2>Looting Legends</h2>'), page.indexOf('    exit: () => {'));
  const dir = new URL('../../games/looting-legends-playtest/assets/creatures/', import.meta.url); let n = 0;
  for (const f of fs.readdirSync(dir)) { const b = fs.readFileSync(new URL(f, dir)), x = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))).asset.extras; if (!/^CC-BY/.test(x?.license || '')) continue; n++; assert.ok(info.includes(x.source), f); assert.ok(info.includes(x.author.split(' ')[0]), f); }
  assert.ok(n >= 2);
});
