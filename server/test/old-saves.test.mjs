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
    const shared = { bag: [], pets: [], shardPets: [], deadShards: [], bank: 0 };
    for (const [key, L] of Object.entries(was.legends)) {
      inv.setLegend(key);
      for (const k of ['exp', 'mlvl', 'manaSpent', 'skills', 'tries', 'points', 'quests', 'mirn']) assert.deepEqual(inv.L[k], L[k], `${key}: ${k}`);
      const worn = (E) => Object.fromEntries(Object.entries(E).filter(([slot]) => !['pack', 'safe', 'safe2'].includes(slot))); assert.deepEqual(worn(inv.L.equip), worn(L.equip), `${key}: what they wear`);
      // the quest for Settler's Isle counts once: whoever you play knows the farthest any class got
      // blessings cover every class (P14): each still has at least the ones it had
      for (const b of L.bless) assert.ok(inv.hasBless(b), `${key}: blessing ${b}`);
      const far = Object.values(was.legends).map((q) => q.homeQuest).filter(Boolean).sort((p, q) => q.step - p.step)[0], Q = inv.L.homeQuest;
      for (const q of [far, L.homeQuest]) for (const k of ['boss', 'chart', 'lit', 'cave']) if (q?.[k]) assert.ok(Q[k], `${key}: homeQuest ${k}`);
      if (far) { assert.equal(Q.step, far.step, `${key}: homeQuest`); for (const [id, n] of Object.entries(far.camps || {})) assert.ok(Q.camps[id] >= n, `${key}: camp ${id}`); }
      for (const id of [...L.bag, ...Object.values(L.equip)]) known(id, `${key}'s things`);
      for (const p of [...L.pets, ...(L.shardPets ?? []), ...(L.deadShards ?? [])]) assert.ok(G['app/data/creature-types.js'].CREATURE_TYPES[p.kind], `a pet ${p.kind}`);
      for (const k of ['pets', 'shardPets', 'deadShards']) shared[k].push(...(L[k] ?? []));
      shared.bank += L.bank || 0;
    }
    // the backpack, gold and pets are the same for all of them (Freddy, 2026-12-28), and hold what they had together; what doesn't fit is in the chest
    const { isHundreds } = G['app/game/inventory.js'], WORN = ['pack', 'safe', 'safe2'];
    const count = (list, chest, chestStack = {}) => {
      const n = {}, add = (id, k) => { n[id] = (n[id] || 0) + k; }, pile = (bag, st = {}) => { for (const id of new Set(bag)) add(id, isHundreds(id) || itemById(id).stack ? st[id] || 1 : bag.filter((i) => i === id).length); };
      for (const L of list) { pile(L.bag, L.stack); for (const slot of WORN) if (L.equip[slot]) add(L.equip[slot], L.safeN?.[slot] || 1); }
      pile(chest, chestStack); return n;
    };
    // (these versions kept how many the safe pocket holds in the stack)
    const before = Object.values(was.legends).map((L) => ({ ...L, safeN: L.safeN ?? (L.equip.safe ? { safe: L.bag.includes(L.equip.safe) ? 1 : L.stack[L.equip.safe] || 1 } : undefined) }));
    for (const key of Object.keys(was.legends)) {
      inv.setLegend(key);
      assert.deepEqual(count(Object.values(inv.data.legends), inv.data.chest, inv.data.chestStack), count(before, was.chest, was.chestStack), `${key}: everything together`);
      assert.equal(inv.L.bank, shared.bank, `${key}: bank`); assert.ok(inv.L.bag.length <= inv.bagSize());
      const ids = (l) => l.map((p) => JSON.stringify(p)).sort(); for (const k of ['pets', 'shardPets', 'deadShards']) assert.deepEqual(ids(inv.L[k] ?? []), ids(shared[k]), `${key}: ${k}`);
    }
    // and none is lost: those that several classes had bought come back after a death, until all are used
    const bought = Object.values(was.legends).flatMap((L) => L.bless), used = [];
    assert.deepEqual(bought, [1, 3, 1, 3, 1, 3]);
    while (inv.L.bless.length) { used.push(...inv.L.bless); assert.equal(inv.useBless(), 2); inv.setLegend(used.length === 2 ? 'none' : 'knight'); }
    same(used, bought, 'blessings'); assert.equal(used.length, bought.length);
    for (const id of was.chest) assert.ok(inv.data.chest.includes(id), `chest: ${id}`); was.chest.forEach((id) => known(id, 'the chest'));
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
