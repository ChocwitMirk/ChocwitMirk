// Freddy, 2026-12-28: one backpack, one purse and the same pets for all your classes; worn gear stays with each class. An old save is joined, and nothing may be lost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules, { Inventory, findItem, itemById, expForLevel, isHundreds } = game['app/game/inventory.js'];
const id = (n) => findItem(n).id, blank = (o) => ({ exp: expForLevel(20), attackSkill: 0, points: 0, equip: {}, bag: [], gold: 0, bless: [], ...o });
const make = (legends, on, more = {}) => { const inv = new Inventory(); inv.save = () => {}; inv.data = { legends, chest: [], constellation: [], ...more }; inv.setLegend(on); return inv; };
const copy = (o) => JSON.parse(JSON.stringify(o));
/** everything anybody of them has, by item: { id: how many } */
function all(data) {
  const n = {}, add = (i, k) => { n[i] = (n[i] || 0) + k; };
  const pile = (list, st = {}) => { for (const i of new Set(list)) { const it = itemById(i), k = list.filter((x) => x === i).length; add(i, isHundreds(i) ? st[i] || 0 : it?.stack ? Math.max(st[i] || 1, 1) : k); } };
  for (const L of Object.values(data.legends)) {
    pile(L.bag, L.stack);
    for (const [slot, i] of Object.entries(L.equip)) if (!(isHundreds(i))) add(i, L.safeN?.[slot] || 1);
  }
  pile(data.chest, data.chestStack); return n;
}
const petsIn = (data) => Object.values(data.legends).flatMap((L) => [...(L.pets || []), ...(L.shardPets || []), ...(L.petsRest || [])]).map((p) => p.id).sort();

test('an old save: the classes put everything together, and what does not fit goes to the chest', () => {
  const [ham, potion, rope, sword, plate, bag, pack] = ['ham', 'health potion', 'rope', 'sword', 'plate armor', 'bag', 'backpack'].map(id), gold = 2148, plat = 2152;
  const legends = {
    none: blank({ exp: 0, equip: { pack: bag, body: plate }, bag: [ham, gold, rope], stack: { [ham]: 5, [gold]: 70 }, bank: 40 }),
    knight: blank({ equip: { pack, weapon: sword, safe: potion }, safeN: { safe: 3 }, bag: [ham, gold, gold, ...Array(12).fill(sword)], stack: { [ham]: 7, [gold]: 150 }, bank: 1000, upg: { [sword]: 2 }, falconAt: 5 }),
    druid: blank({ equip: { pack, safe: ham }, safeN: { safe: 2 }, bag: [plat, potion, ...Array(9).fill(rope)], stack: { [plat]: 3, [potion]: 4 }, gold: 25, upg: { [sword]: 1, [plate]: 1 } }),
  };
  const before = all(copy({ legends, chest: [] })), inv = make(legends, 'knight'), L = inv.L;
  assert.deepEqual(all(inv.data), before); assert.ok(L.bag.length <= inv.bagSize()); assert.ok(inv.data.chest.length && inv.toldAway === inv.data.chest.length);
  assert.equal(L.bank, 1065); assert.equal(L.equip.pack, pack); assert.equal(L.equip.weapon, sword); assert.equal(inv.data.legends.none.equip.body, plate, 'worn gear stays');
  assert.equal(L.stack[ham], 14); assert.equal(inv.gold, 520); assert.deepEqual([L.upg[sword], L.upg[plate]], [2, 1]);
  for (const k of ['none', 'druid']) { const O = legends[k]; assert.deepEqual([O.bag, O.bank || 0, O.equip.pack, O.equip.safe], [[], 0, undefined, undefined]); }
  // and round: nothing more moves, whoever you play, a human of level 1 too
  const bagNow = [...L.bag], stackNow = { ...L.stack }, chest = copy(inv.data.chest); inv.toldAway = 0;
  for (const k of ['none', 'druid', 'none', 'knight']) {
    inv.setLegend(k); assert.deepEqual([inv.L.bag, inv.L.stack, inv.L.bank, inv.data.chest], [bagNow, stackNow, 1065, chest], k); assert.equal(inv.pocketCount('safe'), 3); assert.deepEqual(all(inv.data), before);
  }
  assert.equal(inv.toldAway, 0); assert.equal(inv.L.equip.weapon, sword); assert.equal(inv.L.equip.body, undefined);
});

test('Destroy Magic Wall runes in a safe pocket: item 0 is an item too (L176)', () => {
  const [dmw, ham] = ['destroy magic wall rune', 'ham'].map(id); assert.equal(dmw, 0);
  const pocket = (item, n) => ({ equip: { safe: item }, safeN: { safe: n } });
  for (const on of ['knight', 'druid']) {   // joined, whoever had them there
    const inv = make({ knight: blank(pocket(dmw, 30)), druid: blank(pocket(ham, 4)) }, on);
    assert.deepEqual([all(inv.data)[dmw], all(inv.data)[ham]], [30, 4], on);
  }
  const inv = make({ knight: blank({ ...pocket(dmw, 30), bag: [ham], stack: { [ham]: 4 } }) }, 'knight');
  inv.toSafe(0); assert.deepEqual([inv.L.equip.safe, inv.L.bag, inv.L.stack[dmw]], [ham, [dmw], 30], 'another thing in the pocket: the runes come back');
  inv.toSafe(0); inv.perks = { ...inv.perks, safe2: 1 }; inv.toSafe(0);
  assert.deepEqual([inv.L.equip.safe, inv.L.equip.safe2, inv.L.bag], [dmw, ham, []], 'the second pocket is the free one');
  assert.equal(inv.unequip('safe'), null); assert.deepEqual([inv.L.equip.safe, inv.L.bag, inv.L.stack[dmw]], [undefined, [dmw], 30], 'and they can be taken out');
});

test('pets come along; more than can follow you wait in soul shards, big ones until there is room', () => {
  const { MAX_FOLLOWERS, filledShardOf } = game['app/data/capture.js'], pet = (kind, n) => ({ id: kind + n, kind, exp: n, skill: 10, tries: 0 });
  const small = 'Rat', big = 'Bear'; assert.ok(filledShardOf(small) && !filledShardOf(big));
  const legends = { none: blank({ pets: [pet(small, 1), pet(big, 2)] }), knight: blank({ pets: [pet(big, 3), pet(big, 4)], shardPets: [pet(small, 5)], bag: [filledShardOf(small)] }), druid: blank({ pets: [pet(big, 6), pet(small, 7)] }) };
  const ids = petsIn({ legends }), inv = make(legends, 'knight'), shards = () => { const c = (l, st) => (l.includes(filledShardOf(small)) ? itemById(filledShardOf(small)).stack ? (st || {})[filledShardOf(small)] || 1 : l.filter((i) => i === filledShardOf(small)).length : 0); return c(inv.L.bag, inv.L.stack) + c(inv.data.chest, inv.data.chestStack); };
  assert.deepEqual(petsIn(inv.data), ids); assert.equal(inv.L.pets.length, MAX_FOLLOWERS); assert.equal(shards(), inv.L.shardPets.length, 'a shard for each');
  const rest = (inv.L.petsRest || []).length; assert.ok(rest > 0);
  inv.setLegend('none'); assert.equal(inv.L.pets.length, MAX_FOLLOWERS); assert.deepEqual(petsIn(inv.data), ids); assert.equal(inv.data.legends.knight.pets.length, 0);
  inv.L.pets.pop(); inv.setLegend('druid'); assert.equal(inv.L.pets.length, MAX_FOLLOWERS); assert.equal(inv.L.petsRest.length, rest - 1, 'there was room for one');
  // a save where one class had more already keeps them
  const many = make({ none: blank({}), druid: blank({ pets: Array.from({ length: 6 }, (_, i) => pet(small, 10 + i)) }) }, 'none'); assert.equal(many.L.pets.length, 6); many.setLegend('druid'); assert.equal(many.L.pets.length, 6);
});

test('where you fell last goes along, so the beacon finds your backpack', () => {
  const at = (time) => ({ area: 'lootalulu', x: time, y: 0, z: 0, time }), inv = make({ none: blank({ body: at(3) }), knight: blank({ body: at(9) }), druid: blank({ body: at(5) }) }, 'none');
  assert.equal(inv.L.body.time, 9);
  inv.setLegend('druid'); assert.equal(inv.L.body.time, 9); assert.equal(inv.data.legends.none.body, undefined);
});

test('any old save: nothing lost, nothing doubled, whichever class you play', () => {
  let seed = 7; const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const things = ['ham', 'health potion', 'mana potion', 'rope', 'sword', 'spear', 'arrow', 'small stone', 'plate armor', 'bow'].map(id), packs = [undefined, id('bag'), id('backpack')], keys = ['none', 'knight', 'paladin', 'sorcerer', 'druid'];
  for (let k = 0; k < 400; k++) {
    const legends = {};
    for (const key of keys) if (rnd(4)) {
      const inv = make({ [key]: blank({ exp: expForLevel(1 + rnd(30)) }) }, key), L = inv.L, p = packs[rnd(3)]; if (p) L.equip.pack = p;
      for (let i = rnd(14); i > 0; i--) { const t = things[rnd(things.length)]; inv.give(t, itemById(t).stack || isHundreds(t) ? 1 + rnd(250) : 1); }
      if (rnd(2)) inv.addGold(rnd(30000)); if (rnd(3) === 0 && L.bag.length) inv.toSafe(rnd(L.bag.length)); if (rnd(3) === 0 && L.bag.length) inv.equipFromBag(rnd(L.bag.length));
      if (rnd(2)) L.bank = rnd(5000); legends[key] = L;
    }
    const first = Object.keys(legends)[0]; if (!first) continue;
    const before = all(copy({ legends, chest: [] })), bank = Object.values(legends).reduce((a, L) => a + (L.bank || 0), 0), inv = make(legends, first);
    for (let i = 0; i < 4; i++) {
      assert.deepEqual(all(inv.data), before, `save ${k}`); assert.equal(inv.L.bank || 0, bank); assert.ok(inv.L.bag.length <= inv.bagSize());
      inv.data = copy(inv.data); inv.setLegend(Object.keys(legends)[rnd(Object.keys(legends).length)]);
    }
  }
});

test('an old player hears where everything went, pets by name, and only once (F206)', () => {
  const { joinRows, petLabel } = game['app/game/inventory.js'], pet = (kind, name) => ({ id: kind + name, kind, name, exp: 0, skill: 10, tries: 0 }), sword = id('sword');
  const legends = { none: blank({ pets: [pet('Rat', 'Squeak')] }), knight: blank({ equip: { pack: id('backpack') }, bag: Array(20).fill(sword), pets: [pet('Wolf', 'Fang'), pet('Bear', 'Bruno')] }), druid: blank({ bag: [sword, sword], pets: [pet('Bear'), pet('Wolf', 'Grey')] }) };
  const inv = make(legends, 'knight'), told = inv.joinTold(), text = joinRows(told).map((r) => r.join(': ')).join('\n');
  assert.equal(told.away, inv.data.chest.length); assert.deepEqual([...told.rest].sort(), inv.L.petsRest.map(petLabel).sort()); assert.equal(told.shards.length + told.rest.length, 2);
  assert.match(text, /share|same backpack/); assert.match(text, /things didn't fit and went to your chest\. Any depot/); for (const n of [...told.rest, ...told.shards]) assert.ok(text.includes(n), n);
  assert.equal(inv.joinTold(), null); inv.setLegend('druid'); assert.equal(inv.joinTold(), null, 'a switch is no news');
  // two classes whose things all fit are told too, somebody who only ever had one is not
  assert.deepEqual(make({ none: blank({ bag: [sword] }), druid: blank({ bag: [sword] }) }, 'druid').joinTold(), { first: true, away: 0, shards: [], rest: [] });
  assert.equal(make({ none: blank({ bag: [sword] }), druid: blank({}) }, 'druid').joinTold(), null);
});

test('a backpack that was too full tells of the chest, without the news about sharing (F206)', () => {
  const { joinRows } = game['app/game/inventory.js'], inv = make({ none: blank(), knight: blank({ bag: Array(30).fill(id('sword')) }) }, 'knight'), told = inv.joinTold();
  assert.equal(told.first, false); assert.equal(told.away, inv.data.chest.length); assert.ok(told.away > 0); assert.equal(joinRows(told).length, 1);
});

test('a pet that waited comes as soon as there is room (F206)', () => {
  const pet = (n) => ({ id: 'b' + n, kind: 'Bear', name: 'B' + n, exp: 0, skill: 10, tries: 0 });
  const inv = make({ none: blank({ pets: [pet(1), pet(2)] }), knight: blank({ pets: [pet(3), pet(4)] }) }, 'knight'), ids = petsIn(inv.data);
  assert.deepEqual(inv.petsBack(), []); assert.equal(inv.L.petsRest.length, 1);
  const [gone] = inv.L.pets.splice(0, 1), back = inv.petsBack(); assert.equal(back.length, 1); assert.match(back[0], /^B\d \(Bear\)$/); assert.equal(inv.L.pets.length, 3); assert.equal(inv.L.petsRest.length, 0);
  assert.deepEqual(petsIn(inv.data), ids.filter((i) => i !== gone.id));
});

test('spears from before they stacked, a slot each: every one is counted, whichever class you play (L176)', () => {
  const spear = id('spear');
  for (const on of ['knight', 'paladin', 'none']) {
    const legends = { none: blank(), knight: blank({ bag: [spear, spear, spear] }), paladin: blank({ bag: [spear, spear] }) };
    const inv = make(legends, on);
    assert.deepEqual([inv.L.bag, inv.L.stack[spear]], [[spear], 5], on);
    inv.setLegend('none'); assert.equal(inv.L.stack[spear], 5);
  }
});

test('one blessing covers all your classes (P14, CM 2026-12-30)', () => {
  const { deathCost } = game['app/game/pvp.js'], inv = make({ none: blank(), knight: blank({ bless: [2] }) }, 'knight');
  inv.addBless(5);
  for (const k of ['druid', 'none', 'knight', 'druid']) {   // the druid is new
    inv.setLegend(k); assert.deepEqual([inv.L.bless, inv.hasBless(2), inv.hasBless(5), inv.hasBless(1)], [[2, 5], true, true, false], k);
    assert.equal(deathCost(inv).containerPct, 45, `${k}: two blessings`);
    assert.deepEqual(Object.values(inv.data.legends).flatMap((L) => L.bless), [2, 5], 'never doubled');
  }
  // one death uses them up for everybody
  assert.equal(inv.useBless(), 2); for (const k of ['knight', 'none', 'druid']) { inv.setLegend(k); assert.deepEqual([inv.L.bless, inv.L.blessMore, inv.useBless()], [[], undefined, 0], k); }
});

test('an old save where several classes had blessings: none is lost, whichever class you play (P14)', () => {
  let seed = 11; const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n, keys = ['none', 'knight', 'paladin', 'sorcerer', 'druid'], some = () => [1, 2, 3, 4, 5].filter(() => rnd(2));
  const every = (inv) => Object.values(inv.data.legends).flatMap((L) => [...(L.bless || []), ...(L.blessMore || [])]).sort();
  for (let k = 0; k < 300; k++) {
    const legends = Object.fromEntries(keys.filter(() => rnd(4)).map((key) => [key, blank({ bless: some() })])), names = Object.keys(legends); if (!names.length) continue;
    if (rnd(5) === 0) delete legends[names[0]].bless;   // a record without the list
    const was = copy(legends), bought = names.flatMap((n) => legends[n].bless || []).sort(), inv = make(legends, names[rnd(names.length)]), used = [];
    for (let i = 0; i < 5; i++) {
      assert.deepEqual(every(inv), bought, `save ${k}`); assert.equal(new Set(inv.L.bless || []).size, (inv.L.bless || []).length, 'each counts once');
      for (const n of names) for (const b of was[n].bless || []) assert.ok(inv.hasBless(b));
      inv.data = copy(inv.data); inv.setLegend(names[rnd(names.length)]);
    }
    for (let n; (n = (inv.L.bless || []).length);) { used.push(...inv.L.bless); assert.equal(inv.useBless(), n); inv.data = copy(inv.data); inv.setLegend(names[rnd(names.length)]); }
    assert.deepEqual(used.sort(), bought, `save ${k}: all were good for a death`); assert.deepEqual(every(inv), []);
  }
});

test('online the page shows the blessings the server gave the class you play, and the other records have none (P14)', () => {
  const inv = make({ knight: blank({ bless: [1], blessMore: [1] }), druid: blank() }, 'knight');
  inv.handedOver(inv.data.legends.knight); assert.deepEqual([inv.data.legends.knight.bless, inv.data.legends.knight.blessMore], [[], undefined]);
});

test('back from a while on v0.7.513: blessings that waited count at once when the others were used up there (L259)', () => {
  // v0.7.513 knows nothing of blessMore: a death there empties `bless`, and what waits stays waiting
  const inv = make({ knight: blank({ bless: [], blessMore: [1, 3, 1] }), druid: blank({ bless: [2] }) }, 'knight');   // and the druid bought one there
  assert.deepEqual([inv.L.bless.slice().sort(), inv.L.blessMore], [[1, 2, 3], [1]]);
  inv.setLegend('knight'); assert.deepEqual([inv.L.bless.slice().sort(), inv.L.blessMore], [[1, 2, 3], [1]], 'only once');
  assert.equal(inv.useBless(), 3); assert.deepEqual([inv.L.bless, inv.L.blessMore], [[1], undefined]);
});
