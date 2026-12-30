// F173: what the help and the townspeople say about the rules since v0.7.518 is what the game does (handoff/F173.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { safeToSleep } from '../src/sleepers.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), { modules: game } = loadGameModules();
const { Build, buildGuide, PIECES } = game['app/game/build.js'], Z = game['app/game/zones.js'];

test('where you can build: the guide says what the game allows', () => {
  const guide = buildGuide((k) => k), at = (key) => Object.assign(Object.create(Build.prototype), { key }).ownLand(0);
  assert.deepEqual(['island', 'homestead', 'lootalulu', 'newisland', 'rookgaard'].filter(at), ['island', 'homestead']);
  assert.match(guide, /on your own island: the Home Island, and later Settler's Isle\. Only a sleeping bag and a crafting bench/);
  assert.doesNotMatch(guide + page.slice(page.indexOf('  update(dt, pos) {\n    const now = performance.now() / 1000;\n    this.updateFire')).slice(0, 1500), /anywhere on dry land|creatures hit buildings out here/);
  assert.ok(PIECES.some((p) => p.k === 'sleepbag'));
});

test('Old Hester warns you about raids on her island, and says from which level', () => {
  const { RAID_CONFIG } = game['app/game/raids.js'], { NPCS } = game['app/data/npcs.js'];
  const said = Object.values(NPCS).flatMap((n) => n.keywords || []).filter((k) => /^Press B to build\. A foundation/.test(k.text || '')).map((k) => k.text);
  assert.equal(said.length, 1); assert.equal(RAID_CONFIG.home, 'homestead');
  const warned = new RegExp(`from level ${RAID_CONFIG.minLevel} on, creatures come to raid it`);
  if (RAID_CONFIG.on) assert.match(said[0], warned); else assert.doesNotMatch(said[0], /raid/, 'switched off (P6): she promises none');
});

test('the note about logging out names the temples, and nobody finds you in one', async () => {
  const world = await createWorld({ game, keys: ['lootalulu', 'newisland'] }), ctx = { game, world };
  for (const area of ['lootalulu', 'newisland']) for (const [name, x, y, z] of Z.TEMPLES[area]) assert.ok(safeToSleep(ctx, area, { x, y, z }, 50), name);
  assert.ok(!safeToSleep(ctx, 'lootalulu', { x: 10, y: 35, z: 68 }, 50), "Brother Gorm's Temple under the mountain is a hall like any other");
  assert.match(page, /const SAFE_BEDS = [^\n]*in a temple, in a house in a town or on your own island/);
  assert.match(fs.readFileSync(new URL('../src/sleepers.mjs', import.meta.url), 'utf8'), /in a temple, in a house in a town or on your own island/);
});

test('a new bed says when you wake up in it, the page and the server alike', () => {
  const line = (src) => src.match(/const wakesHere = \(.*\) => \((.*)\);/)[1].replace(/areaKey|area/, 'A');
  assert.equal(line(page), line(fs.readFileSync(new URL('../src/build.mjs', import.meta.url), 'utf8')));
  const says = new Function('A', `return ${line(page)}`);
  assert.equal(says('island'), 'you wake up here if you die on this island'); assert.match(says('homestead'), /with a roof over it/);
  assert.equal(page.match(/is home(?: now)?: \$\{wakesHere\(\)\}/g).length, 3);
});
