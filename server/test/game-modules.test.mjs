// The server depends on these game modules running with no screen. If a change to the game breaks one, this fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules, listModules } from '../shared/game-modules.mjs';

// Modules the server needs today. Add to this list when a task makes another module load in Node (see TASKS.md).
const REQUIRED = [
  'app/data/items.js', 'app/data/monsters.js', 'app/data/vocations.js', 'app/data/spells.js', 'app/data/attacks.js',
  'app/sim/world.js', 'app/sim/levels.js', 'app/sim/rookgaard.js', 'app/sim/tibia-map.js', 'app/sim/caves.js',
  'app/game/inventory.js', 'app/game/bank.js', 'app/game/zones.js', 'app/game/lava-edge.js', 'app/game/combat-controller.js', 'app/game/npc.js',
  'app/game/clock.js', 'app/data/npcs.js', 'app/data/class-access.js', 'app/view/hair.js', 'app/view/clothes.js', 'app/ui/skin-palette.js', 'app/game/pvp.js', 'app/game/corpses.js', 'app/net/party.js',
  'app/data/creature-types.js', 'app/sim/creature-ai.js', 'app/sim/combat-rules.js',
  'app/sim/small-models.js',
];

const r = loadGameModules();

test('the game page still has its module list', () => {
  assert.ok(listModules().length > 100);
});

for (const name of REQUIRED) {
  test(`${name} loads with no screen`, () => {
    const f = r.failed.find((x) => x.name === name);
    assert.equal(f, undefined, f && `${name} failed at index.html line ${f.line}: ${f.error}`);
    assert.ok(r.loaded.includes(name), `${name} is missing from the game page`);
  });
}

test('game data is there', () => {
  assert.ok(r.modules['app/data/monsters.js'].MONSTERS.Rat, 'Rat is a monster');
  assert.equal(typeof r.modules['app/sim/world.js'].World, 'function');
});
