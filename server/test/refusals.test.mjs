// What the server says when it refuses (L40): every line says what's wrong and what to do, and the page shows it over its windows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { SELLERS, soldBy } from '../src/tools.mjs';
import { tooFast } from '../src/chat.mjs';

const G = loadGameModules().modules, page = fs.readFileSync(GAME_PAGE, 'utf8');

test('what a player is told to buy is really sold by the one named', () => {
  const { NPCS } = G['app/data/npcs.js'], { itemById } = G['app/game/inventory.js'];
  const names = { pickaxe: 'pick' };   // the shops call it a pick
  for (const [what, who] of Object.entries(SELLERS)) {
    const sold = new Set();
    const walk = (o) => {
      if (!o || typeof o !== 'object') return;
      const id = o.item ?? o.id;
      if (typeof id === 'number' && (o.price !== undefined || o.buy !== undefined)) sold.add(itemById(id)?.name);
      Object.values(o).forEach(walk);
    };
    walk(NPCS[who]);
    assert.ok(sold.has(names[what] ?? what), `${who} sells no ${what}`);
  }
  assert.equal(soldBy('hoe'), ' Farmer John sells them.');
  assert.equal(soldBy('moon'), '');
});

test('who is out of arrows or bolts hears of the shops that sell them (H4)', () => {
  const { NPCS } = G['app/data/npcs.js'], combat = fs.readFileSync(new URL('../src/combat.mjs', import.meta.url), 'utf8');
  for (const who of ['Durgan Ironbeard', 'Scarlet Anne']) for (const id of [2544, 2543]) assert.ok(NPCS[who].shopList.some((r) => r.item === id), `${who} sells no ${id}`);
  for (const text of [page, combat]) assert.match(text, /You have no [^'`]*Durgan Ironbeard on Lootalulu and Scarlet Anne on Kyra sell them\./);
});

test('before you sail, a Ranger without arrows is not sent to shops that no ship goes to yet (H13)', () => {
  const inv = new G['app/game/inventory.js'].Inventory();
  assert.match(inv.noAmmo('arrow'), /^You have no arrows\. Look where you shot them: most can be picked up again\. .* on the Mainland, from level 10\.$/);
  for (const kind of ['arrow', 'bolt']) { assert.match(inv.ammoGiftText(kind), /here are 100 to start\. Most can be picked up again/); assert.doesNotMatch(inv.noAmmo(kind) + inv.ammoGiftText(kind), /Durgan|Scarlet/); }
  inv.data.leftTutorial = true;
  assert.equal(inv.noAmmo('arrow'), ''); assert.match(inv.ammoGiftText('bolt'), /^Crossbows now use up bolts.*Durgan Ironbeard on Lootalulu and Scarlet Anne on Kyra sell more\.$/);
  const combat = fs.readFileSync(new URL('../src/combat.mjs', import.meta.url), 'utf8');
  for (const text of [page, combat]) assert.match(text, /inv\.noAmmo\(k/);
  assert.equal(page.match(/const LEAVE_LEVEL = (\d+)/)[1], '10');
});

test('clicks the server drops for coming too fast are answered, once in three seconds', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1e6 });
  const said = [], session = { send: (m) => said.push(m) };
  for (let i = 0; i < 20; i++) tooFast(session);
  assert.equal(said.length, 1);
  assert.equal(said[0].kind, 'warn');
  assert.match(said[0].text, /too fast.*Wait a second/);
  t.mock.timers.tick(3000); tooFast(session);
  assert.equal(said.length, 2);
});

test('the page shows warnings over its windows and beside the open inventory', () => {
  const z = (re) => Number(re.exec(page)?.[1]);
  const toast = z(/#toast \{ z-index: (\d+)/);
  for (const [what, re] of [['settings', /#menu \{ position: fixed; inset: 0; z-index: (\d+)/], ['inventory', /#inv \{ position: fixed; z-index: (\d+)/], ['talk', /#npc-chat \{[^}]*z-index: (\d+)/], ['outfits', /#outfit-win \{ position: fixed; z-index: (\d+)/], ['spell wheel', /#swheel \{ position: fixed; inset: 0; z-index: (\d+)/]]) {
    assert.ok(toast > z(re), `the toast is over the ${what}`);
  }
  assert.match(page, /body:has\(#inv:not\(\[hidden\]\)\) #toast \{ left:/);
});
