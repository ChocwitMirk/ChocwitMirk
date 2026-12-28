// L81: updating the game in single player. What the browser saved in v0.7.339, v0.7.400 and v0.7.447 (test/fixtures, one made-up player with a Knight,
// a Sorcerer, two houses, pets, a farm and quests half done) must come through every later version whole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';
import { DECOR } from '../src/decor.mjs';

const sorted = (l) => [...l].sort((a, b) => a - b), same = (a, b, what) => assert.deepEqual(sorted(a), sorted(b), what);

for (const v of ['0.7.339', '0.7.400', '0.7.447']) {
  test(`a game saved in v${v} is all there`, () => {
    const save = JSON.parse(fs.readFileSync(new URL(`fixtures/save-${v}.json`, import.meta.url), 'utf8')), old = (k) => JSON.parse(save[k]);
    const { modules: G, failed } = loadGameModules({ save }), was = old('ll-inventory-v1');
    G['app/game/id-migrate.js'].migrateSavedIds(); G['app/game/home-migrate.js'].migrateHomeIsland();
    const { Inventory, itemById } = G['app/game/inventory.js'], inv = new Inventory(), known = (id, where) => assert.ok(itemById(+id), `item ${id} in ${where} is gone`);

    // the characters: levels, skills, money, gear, backpack, with every number
    assert.deepEqual(Object.keys(inv.data.legends), ['none', 'knight', 'sorcerer']);
    for (const [key, L] of Object.entries(was.legends)) {
      inv.setLegend(key);
      for (const k of ['exp', 'mlvl', 'manaSpent', 'skills', 'tries', 'bank', 'points', 'bless', 'equip', 'pets', 'shardPets', 'deadShards', 'quests', 'mirn']) assert.deepEqual(inv.L[k], L[k], `${key}: ${k}`);
      // the quest for Settler's Isle counts once: whoever you play knows the farthest any class got
      const far = Object.values(was.legends).map((q) => q.homeQuest).filter(Boolean).sort((p, q) => q.step - p.step)[0], Q = inv.L.homeQuest;
      for (const q of [far, L.homeQuest]) for (const k of ['boss', 'chart', 'lit', 'cave']) if (q?.[k]) assert.ok(Q[k], `${key}: homeQuest ${k}`);
      if (far) { assert.equal(Q.step, far.step, `${key}: homeQuest`); for (const [id, n] of Object.entries(far.camps || {})) assert.ok(Q.camps[id] >= n, `${key}: camp ${id}`); }
      same(inv.L.bag, L.bag, `${key}: backpack`); for (const id of [...L.bag, ...Object.values(L.equip)]) known(id, `${key}'s things`);
      for (const [id, n] of Object.entries(L.stack)) assert.equal(L.bag.includes(+id) ? inv.L.stack[id] : inv.pocketCount('safe'), n, `${key}: how many of ${itemById(+id).name}`);
      for (const p of [...L.pets, ...(L.shardPets ?? []), ...(L.deadShards ?? [])]) assert.ok(G['app/data/creature-types.js'].CREATURE_TYPES[p.kind], `a pet ${p.kind}`);
    }
    same(inv.data.chest, was.chest, 'chest'); assert.deepEqual(inv.data.chestStack, was.chestStack); was.chest.forEach((id) => known(id, 'the chest'));
    for (const k of ['constellation', 'treePoints', 'voyageQuest', 'stamina']) assert.deepEqual(inv.data[k], was[k], k);
    was.constellation.forEach((id) => assert.ok(G['app/data/constellation.js'].STAR_BY_ID[id] ?? G['app/data/constellation.js'].STAR_BY_ID.get?.(id), `star ${id}`));

    // hotkeys and Grizzly Adams
    const { SPELLS } = G['app/data/spells.js'], { RUNES } = G['app/data/runes.js'];
    for (const h of Object.values(old('ll-hotkeys-v1')).flat()) if (h) assert.ok(h.k === 'spell' ? SPELLS[h.id] : h.k === 'rune' ? RUNES.some((r) => r.id === h.id) : itemById(+h.id), `hotkey ${h.k} ${h.id}`);
    const { KillingInTheNameOf } = G['app/game/kitno.js'], K = new KillingInTheNameOf(); assert.deepEqual(K.s, old('ll-kitno-v1')); assert.equal(K.progress(), 'goblins 9/20, orcs 3/10');

    // both houses: every piece is still something you can build, and nothing falls
    const { Build, KIND_HP, TIER_HP } = G['app/game/build.js'], defs = new Map(DECOR.map((d) => [d.id, d]));
    for (const [area, list] of Object.entries(old('ll.build.v1'))) {
      assert.ok(list.length >= 36, `${area}: ${list.length} pieces`);
      for (const p of list) { assert.ok(KIND_HP[p.kind] && TIER_HP[p.tier], `${p.tier} ${p.kind}`); if (p.kind === 'decor') assert.ok(defs.has(p.d), `decoration ${p.d}`); if (p.it) known(p.it, 'a display stand'); }
      const b = Object.assign(Object.create(Build.prototype), { world: { terrainHeight: () => -50 }, pieces: list.map((p) => ({ ...p })), save() {}, removePiece(p) { this.pieces.splice(this.pieces.indexOf(p), 1); } });
      b.settle(); assert.deepEqual(b.pieces.map((p) => p.id), list.map((p) => p.id), `${area}: what still stands`);
    }

    // the farm, and what lies about
    const { CropWorld, CROPS } = G['app/game/crops-core.js'], crops = old('ll-crops-v2'), C = new CropWorld(old('ll-crops-v2'));
    for (const [area, { plots }] of Object.entries(crops.areas)) {
      const all = Object.values(plots), at = Math.max(...all.map((p) => p.at)); assert.equal(all.filter((p) => p.crop).length, 5);
      assert.deepEqual(C.list(area, at).map((p) => [p.id, p.crop, p.stage, p.wetUntil]), all.map((p) => [p.id, p.crop, p.stage, p.wetUntil])); all.forEach((p) => p.crop && assert.ok(CROPS[p.crop], `crop ${p.crop}`));
    }
    for (const F of Object.values(old('ll-farm-v1'))) { assert.equal(F.animals.length, 3); for (const a of F.animals) assert.ok(G['app/game/farm.js'].SPECIES[a.species], a.species); }
    for (const p of Object.values(old('ll-props-v1')).flat()) if (p.item) known(p.item, 'a drop'); else assert.ok(G['app/game/carry.js'].PROPS[p.kind], p.kind);
    assert.ok(!failed.some((f) => /inventory|build|crops-core|farm|carry|kitno/.test(f.name)), JSON.stringify(failed));
  });
}
