// L154 (Q55): every wand and rod reaches at least 10 metres, on the page and on the server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { shotRange } from '../src/combat.mjs';
import { wandDistance } from '../src/arrows.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), G = loadGameModules().modules;
const { WANDS } = G['app/data/wands.js'], { reachOf, ammoKindOf, BOW_REACH } = G['app/data/ammo.js'], { MOVES, SHOTS } = G['app/data/attacks.js'], { itemById, describe } = G['app/game/inventory.js'];

test('every wand and rod reaches 10 metres or a little more, the same on the page, on the server and in its description', () => {
  const at = page.indexOf('\nfunction shotRange('), cut = page.slice(at, page.indexOf('\n}\n', at) + 3);
  let held = null;
  const { shotRange: onPage } = vm.runInNewContext(`${cut}\n({ shotRange })`, { inv: { equipped: () => held }, SHOTS, reachOf, ammoKindOf, BOW_REACH });
  assert.equal(WANDS.size, 23);
  for (const id of WANDS.keys()) {
    held = itemById(id);
    const far = held.range === 4 ? 12.5 : 10;
    for (const m of [MOVES.wandBolt, MOVES.wandPulse, MOVES.rodBolt, MOVES.rodPulse]) assert.deepEqual([shotRange(G, m, held), onPage(m)], [far, far], held.name);
    assert.ok(describe(held).includes(`Reaches ${far} m`), held.name);
  }
  held = itemById(2456); assert.deepEqual([shotRange(G, MOVES.bowShot, held), onPage(MOVES.bowShot)], [21, 21], 'a bow as before');
  held = itemById(2455); assert.deepEqual([shotRange(G, MOVES.bowShot, held), onPage(MOVES.bowShot)], [reachOf(held), reachOf(held)], 'a crossbow as before');
});

test('its reach counts as the bolt leaves, not after either of you has run on', () => {
  const now = () => Date.now() / 1000, ago = (list) => list.map(([secs, x]) => ({ t: now() - secs, x, y: 0, z: 0 }));
  const far = (it, ran, me = 0, was = []) => wandDistance({}, { rtt: 0, jitter: 0, pos: { x: me, y: 0, z: 0 }, trail: ago(was) }, { x: it, y: 0, z: 0, radius: 0.4, trail: ago(ran) });
  assert.equal(far(15, []), 15);
  assert.ok(far(15, [[0.7, 11], [0.5, 12.2], [0.3, 13.4], [0.1, 14.6]]) <= 11.01, 'it ran away while the bolt flew');
  assert.ok(far(11, [], -4, [[0.7, 0], [0.4, -2], [0.1, -3.5]]) <= 11.01, 'you ran away');
  assert.equal(far(15, [[3, 11], [2.8, 15]]), 15, 'that was long ago');
});
