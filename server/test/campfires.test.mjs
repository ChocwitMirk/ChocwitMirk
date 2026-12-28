// F199: campfires can be found by night, cost no light of their own, and the creatures' new places and the fires on Lootalulu can be walked to
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { walk } from './reachable.mjs';

const game = loadGameModules().modules, page = fs.readFileSync(GAME_PAGE, 'utf8');
const { fireLight, lampGlows } = game['app/view/street-lamps.js'], { COOK_FIRES } = game['app/game/inventory.js'];
const W = await createWorld({ game, keys: ['lootalulu'], startArea: 'lootalulu' });

test('a campfire glows like the street lamps, round its flames and on the ground', () => {
  const { world } = W.get('lootalulu'), fires = COOK_FIRES.lootalulu.map(([x, z]) => fireLight(x, world.terrainHeight(x, z), z));
  for (const f of fires) { assert.ok(f.lamp, 'only by night'); assert.ok(f.y - f.ground > 0.3 && f.y - f.ground < 1); }
  const glow = lampGlows(fires, (x, z, y) => world.surfaceAt(x, z, y + 1).h);
  assert.equal(glow.flat, fires.length, 'both stand on flat ground');
  glow.update(1, 60); assert.equal(glow.group.visible, true); glow.update(0, 60); assert.equal(glow.group.visible, false);
});

test('a campfire brings no light of its own: every one makes the whole island dearer to draw', () => {
  const mesh = page.slice(page.indexOf('function campfireMesh()'), page.indexOf('class Farm {'));
  assert.ok(mesh.length > 100 && !/PointLight/.test(mesh));
});

test('the fires on Lootalulu and the places the strong creatures moved to can be walked to', () => {
  const { near, w } = walk(W, game, 'lootalulu');
  for (const [x, z] of [...COOK_FIRES.lootalulu, [100, -200], [-320, 170], [-290, 200], [400, 0]]) assert.ok(near(x, z, w.surfaceAt(x, z, 1e4).h, 2), `${x}, ${z}`);
});
