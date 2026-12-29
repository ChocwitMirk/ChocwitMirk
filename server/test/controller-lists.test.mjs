// F171: the windows with only a controller, then only touch (handoff/F171.md). Played in the real page as well.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();
const { ServerItems } = modules['app/net/server-items.js'], { Npcs } = modules['app/game/npc.js'], { InventoryUI } = modules['app/ui/inventory-ui.js'];

/** a talk online: what the server says goes through npcsay(), what is lit comes back */
function talk() {
  const lit = [], n = { name: 'Azurine', def: {}, focused: false, node: null };
  const npcs = Object.assign(Object.create(Npcs.prototype), {
    inv: { gold: 0 }, talking: n, log: [], sel: 0, playerName: () => 'Astrid', hasShop: () => false,
    choices() { return this.words; }, end() {},
  });
  const items = Object.assign(Object.create(ServerItems.prototype), { npcs, _news: (f) => f() });
  // the window itself needs a browser: only where the highlight is, by the game's own rule at the top of render()
  const src = Npcs.prototype.render.toString(), from = src.indexOf('const ch = this.choices();'), rule = new Function(src.slice(from, src.indexOf('this.el.innerHTML', from)).replace(/\bn\./g, 'this.talking.'));
  npcs.npcSay = function () { this.asked = true; rule.call(this); lit.push(this.words[this.sel]); };
  return { npcs, say: (choices, more = {}) => { items.npcsay({ npc: 'Azurine', text: 'x', choices, ...more }); return lit.at(-1); } };
}

test('online the highlight goes to Yes when someone asks you something, as in a game of your own', () => {
  const { npcs, say } = talk(), words = ['yes', 'no', 'trade', 'potions', 'guild', 'bye'];
  assert.equal(say(words), 'trade', 'the first word, when nothing was asked');
  npcs.sel = 4;
  assert.equal(say(words, { asks: true }), 'yes');
  npcs.sel = 4;
  assert.equal(say(words, { asks: true }), 'yes', 'asked again');
  assert.equal(say(words), 'trade', 'answered');
  npcs.sel = 4;
  assert.equal(say(words), 'guild', 'the same words and no question: it stays where you are');
  assert.equal(say(['yes', 'no', 'mana potion', ...words.slice(2)]), 'mana potion', 'new words start at the first one');
});

/** the inventory window with buttons that know where they are */
function bag(list, ask) {
  const ui = Object.assign(Object.create(InventoryUI.prototype), { open: true, padMode: true, ask: null, pi: 0, said: [], toast: (t) => ui.said.push(t), render() {}, highlight() {} });
  const button = (a, y, x = 0) => ({ dataset: { a }, getBoundingClientRect: () => ({ left: x, right: x + 40, top: y, bottom: y + 40 }), closest() { return this; } });
  ui._btns = () => (ui.ask ? ask : list).map((b) => button(...b));
  ui.inv = { L: { bag: [1, 2, 3] } };
  ui.press = (k) => ui.pad({ [k]: true });
  ui.at = () => ui._btns()[ui.pi].dataset.a;
  return ui;
}

test('a box over the backpack gives the highlight back to the item it was about', () => {
  const list = [['close', 0], ['tab:equipment', 50], ['bag:0', 100], ['bag:1', 100, 50], ['bag:2', 100, 100], ['card', 200]];
  const ui = bag(list, [['ask:a', 0], ['ask:b', 50], ['ask:c', 400], ['ask:no', 90]]);
  const open = () => { ui.ask = { item: 1, id: 2, title: 'Which rune?', options: [], done: () => 'Made.' }; ui.pi = 0; };
  open(); ui.press('down'); assert.equal(ui.at(), 'ask:b');
  ui.press('down'); assert.equal(ui.at(), 'ask:c', 'the next row, also while Cancel is nearer on the screen');
  ui.press('down'); assert.equal(ui.at(), 'ask:no'); ui.press('down'); assert.equal(ui.at(), 'ask:no');
  ui.press('up'); ui.press('accept');
  assert.equal(ui.ask, null); assert.deepEqual(ui.said, ['Made.']); assert.equal(ui.at(), 'bag:1');
  open(); ui.press('back'); assert.equal(ui.at(), 'bag:1', 'B: not made');
  open(); list.splice(3, 2); ui.press('accept'); assert.equal(ui.at(), 'bag:0', 'the last one is used up: the item before it');
});

test('by touch a tap beside the box is Cancel, and Cancel does not scroll away with the list', () => {
  const ui = bag([['bag:0', 0]], []); ui.padMode = false;
  ui.ask = { item: 0, id: 1 };
  ui._click({ target: { closest: () => null, classList: { contains: (c) => c === 'x' } } }); assert.ok(ui.ask, 'a tap in the box, between two rows');
  ui._click({ target: { closest: () => null, classList: { contains: (c) => c === 'inv-ask' } } }); assert.equal(ui.ask, null);
  assert.match(InventoryUI.prototype.render.toString(), /filter\(\(\[k\]\) => k !== 'no'\)[^\n]*<\/div><button class="inv-no" data-a="ask:no">Cancel/);
});

test('F209: storing and taking one thing after the other, the highlight stays in its own list', () => {
  let bagN = 3, chestN = 3;
  const ui = bag([], []), rows = (k, n, y) => Array.from({ length: n }, (_, i) => [`${k}:${i}`, y, i * 50]);
  ui._btns = () => [['close', 0], ['slot:pack', 50], ...rows('bag', bagN, 100), ...(ui.shut ? [] : [['chestToggle', 150]]), ...rows('chest', chestN, 200), ['build', 300]].map(([a]) => ({ dataset: { a } }));
  const seen = () => { ui._shownPi = ui.pi; ui._on = ui.at(); }, on = (a) => { ui.pi = ui._btns().findIndex((b) => b.dataset.a === a); seen(); };
  const after = (f) => { f(); ui.stayAt(); seen(); return ui.at(); };       // what render() does once the lists have changed
  const store = () => { bagN--; chestN++; }, take = () => { bagN++; chestN--; };
  on('bag:2');
  assert.equal(after(store), 'bag:1', 'the last thing: the one before it, not the bar that closes the chest');
  assert.equal(after(store), 'bag:0');
  assert.equal(after(store), 'slot:pack', 'an empty backpack: not build mode');
  on('chest:1');
  assert.equal(after(take), 'chest:1', 'the next thing has moved up');
  on('chest:0'); for (let n = chestN; n > 1; n--) assert.equal(after(take), 'chest:0');
  assert.equal(after(take), 'chestToggle', 'an empty chest');
  on('bag:1'); ui.pi = 0;
  assert.equal(after(() => {}), 'close', 'whoever moves the highlight on purpose is left alone');
  on('bag:1'); ui.padMode = false; bagN = 1; ui.stayAt();
  assert.equal(ui.pi, ui._shownPi, 'nothing happens with a mouse');
});

test('F209: a second talk starts on the first topic too, not on Yes', () => {
  const npcs = Object.assign(Object.create(Npcs.prototype), { el: {}, playerSay() {}, _selNode: null, _selFocus: true });
  npcs.open({ name: 'Ann' });
  const n = { name: 'Ann', focused: true, node: null };
  assert.ok(n.node !== npcs._selNode && n.focused !== npcs._selFocus, 'so render() chooses the topic again');
  assert.match(Npcs.prototype.render.toString(), /n\.node !== this\._selNode \|\| n\.focused !== this\._selFocus/);
});

test('F209: with a controller the inventory says what A does, also beside an open chest', () => {
  const src = InventoryUI.prototype.render.toString();
  for (const t of ['(A: to the chest)', '(A: to the backpack)', 'press A on']) assert.ok(src.includes(t), t);
});
