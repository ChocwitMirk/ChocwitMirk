// P2 (CM, 2026-12-29): the highest level of all your classes counts for home raids, for the furnace (decor.test.mjs) and for what a death costs,
// whichever class you play. So nobody switches to a low class to avoid raids, or to carry everybody's gold without risk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { openInventory } from '../src/characters.mjs';
import { deathLosses } from '../src/combat.mjs';

const game = loadGameModules().modules, ctx = { game }, { expForLevel, levelFor } = game['app/game/inventory.js'];
const PAGE = fs.readFileSync(GAME_PAGE, 'utf8');
/** somebody who has been all of these: { class: level }, and plays `on` with 500 gold, a sword in the backpack and a worn helmet */
function who(levels, on) {
  const data = {};
  for (const [key, lv] of Object.entries(levels)) openInventory(ctx, data, key).L.exp = expForLevel(lv);
  const inv = openInventory(ctx, data, on);
  Object.assign(inv.L, { bag: [2376], stack: {}, gold: 0, bless: [] }); inv.L.equip = { pack: 1988, head: 2461 }; inv.addGold(500);
  return inv;
}
const worst = { random: () => 0 }, best = { random: () => 0.999 };   // every roll loses, every roll keeps

test('the highest level is the same whichever class you play', () => {
  for (const on of ['none', 'knight', 'druid']) assert.equal(who({ none: 9, knight: 31, druid: 8 }, on).topLevel, 31, on);
  assert.equal(who({ none: 6 }, 'none').topLevel, 6);
  assert.equal(who({ knight: 12, monk: 50 }, 'knight').topLevel, 12, 'a class only the developer window has does not count');
});

test('a low class of somebody with a high one loses things when it dies, and none falls below the level it starts at', () => {
  const alone = who({ none: 8, druid: 8 }, 'druid');
  assert.deepEqual(deathLosses(ctx, alone, worst), { exp: 0, items: [], blessings: 0, protectedLevel: true });
  assert.equal(alone.gold, 500);

  const low = who({ none: 8, knight: 31, druid: 8 }, 'druid'), lost = deathLosses(ctx, low, worst);
  assert.equal(lost.protectedLevel, false); assert.ok(lost.backpack);
  assert.equal(low.gold, 0, 'the gold is at risk'); assert.ok(!low.L.bag.length && !low.L.equip.pack && !low.L.equip.head);
  assert.equal(lost.exp, 0); assert.equal(low.level, 8, 'a class starts at level 8 and stays there');
  assert.equal(levelFor(low.data.legends.knight.exp), 31, 'the knight pays nothing for it');

  // a little above it: only down to level 8, never past it
  const nine = who({ knight: 31, druid: 8 }, 'druid'); nine.L.exp += 50; nine.L.bless = ['a', 'b', 'c', 'd', 'e'];
  assert.equal(deathLosses(ctx, nine, best).exp, 50); assert.equal(nine.L.exp, expForLevel(8)); assert.equal(nine.gold, 500);
  // the human starts at level 1, and loses the usual tenth
  const human = who({ none: 7, knight: 31 }, 'none'), had = human.L.exp;
  assert.equal(deathLosses(ctx, human, best).exp, Math.floor(had / 10));
  // blessings of the class you play soften it and are used up, as ever
  const blessed = who({ knight: 31, druid: 9 }, 'druid'); blessed.L.bless = ['a', 'b', 'c', 'd', 'e'];
  assert.equal(deathLosses(ctx, blessed, { random: () => 0.02 }).backpack, undefined); assert.deepEqual(blessed.L.bless, []); assert.equal(blessed.gold, 500);
});

test('a high class loses what it always did', () => {
  const { deathPenalty, deathCost } = game['app/game/pvp.js'];
  for (const lv of [10, 11, 20, 45, 80]) for (const wanted of [false, true]) {
    const inv = who({ none: 8, knight: lv }, 'knight');
    assert.deepEqual(deathCost(inv, wanted), deathPenalty({ level: lv, exp: inv.L.exp, wanted }), `level ${lv}`);
  }
});

test('single player: the page asks the same rule for a death, for raids and for the furnace', () => {
  assert.equal(PAGE.split('deathCost(inv').length, 4, 'the rule, a death, and a death while asleep');
  assert.ok(!/deathPenalty\(\{ level: inv\.level/.test(PAGE));
  assert.match(PAGE, /new Raids\(\{[^]{0,400}level: \(\) => inv\.topLevel/);
  assert.match(PAGE, /ok: \(\) => FT\.furnaceKnown\(inv\)/);
});
