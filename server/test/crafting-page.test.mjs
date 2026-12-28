// L44: the crafting bench's window and the Decor bar in the game page: a clean list, an answer by the button, a choice that
// never turns into something else, a bar that follows the backpack, and one prompt for one key.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), { Build } = loadGameModules().modules['app/game/build.js'];

/** a Decor bar over a backpack of kits { id: count }, without the screen */
function decorBar(kits) {
  const DEFS = [['f_table', 'Table'], ['f_chair', 'Chair'], ['f_shelf', 'Bookshelf'], ['w_bench', 'Crafting bench']].map(([id, name]) => ({ id, name, cost: id === 'w_bench' ? { wood: 25 } : {} }));
  const b = Object.assign(Object.create(Build.prototype), { active: true, decorOn: true, drawn: 0, pieces: [], el: { hidden: false }, cross: {}, clearGhost() {} });
  b.decorList = () => [...DEFS.flatMap((D) => (D.id === 'w_bench' ? [D] : kits[D.id] ? [{ ...D, useKit: 1, name: `${D.name} (kit ×${kits[D.id]})` }] : [])), ...(kits.sword ? [{ id: 'stand', it: 2376, name: 'Stand: sword' }] : [])];
  b.render = () => { b.drawn++; b.barHas = b.decorList().map((D) => D.name).join(); };
  return b;
}
const chosen = (b) => { const D = b.decorSel(); return D && D.id; };

test('after your last kit nothing is chosen, and the next click says why', () => {
  const kits = { f_table: 1, f_chair: 2, f_shelf: 1 }, b = decorBar(kits);
  assert.equal(chosen(b), 'f_table', 'the first one, until you choose');
  b.decorPick(1); assert.equal(chosen(b), 'f_chair');
  kits.f_chair = 1; assert.equal(chosen(b), 'f_chair');
  delete kits.f_table; assert.equal(chosen(b), 'f_chair', 'another kit going does not move the choice');
  delete kits.f_chair; assert.equal(b.decorSel(), null);
  const p = b.planDecor({ x: 0, y: 0, z: 0 });
  assert.equal(p.d, undefined); assert.equal(p.kit, undefined);
  assert.match(p.needSnap, /[Cc]hoose/);
  assert.equal(b.checkDecor(p), p.needSnap, 'so place() refuses');
});

test('the keys choose only what the bar shows', () => {
  const kits = { f_table: 1, f_chair: 1, f_shelf: 1 }, b = decorBar(kits);
  b.decorPick(1); b.decorPick(8); assert.equal(chosen(b), 'f_chair', 'there is no ninth');
  b.decorStep(1); assert.equal(chosen(b), 'f_shelf'); b.decorStep(-1); assert.equal(chosen(b), 'f_chair');
  delete kits.f_chair; b.decorStep(1); assert.equal(chosen(b), 'f_shelf', 'the one that took its place');
  b.decorPick(1); delete kits.f_shelf; b.decorStep(-1); assert.equal(chosen(b), 'f_table');
  b.decorStep(-1); assert.equal(chosen(b), 'w_bench', 'round the end');
  kits.sword = 1; b.decorStep(1); assert.equal(b.decorSel().it, 2376);
});

test('the open bar follows the backpack, and is left alone when nothing in it changed', () => {
  const kits = { f_chair: 1 }, b = decorBar(kits);
  b.followBag(); assert.equal(b.drawn, 1); b.followBag(); assert.equal(b.drawn, 1);
  kits.f_chair = 2; b.followBag(); assert.equal(b.drawn, 2);
  b.decorOn = false; kits.f_chair = 3; b.followBag(); assert.equal(b.drawn, 2);
  const hook = page.slice(page.indexOf('inv.onChange = ((orig) => () => {'), page.indexOf('})(inv.onChange);'));
  assert.match(hook, /build\.followBag\(\)/);
});

test('things you use can be demolished with E only where they can be used', () => {
  const reach = eval('(' + /const USE_REACH = (\{.*?\});/.exec(page)[1] + ')');
  for (const [name, ids] of [['benchNear', ['w_bench']], ['lootChestNear', ['c_wood', 'c_iron']]]) {
    const m = new RegExp(`const ${name} = \\(P\\) => decorNear\\(P, \\[(.*?)\\], ([\\d.]+)\\)`).exec(page);
    for (const id of ids) { assert.ok(m[1].includes(id)); assert.equal(reach[id], +m[2], id); }
  }
  assert.match(page, /const furnaceNear = \(P\) => decorNear\(P, \[FT\.FURNACE\.id\], FT\.FURNACE\.reach\)/);
  const { FURNACE } = loadGameModules().modules['app/game/farm-tools.js']; assert.equal(reach[FURNACE.id], FURNACE.reach);
  const bed = +/nearBed\(pos\) \{ let best = null, bd = ([\d.]+)/.exec(page)[1];
  assert.deepEqual([reach.bed, reach.sleepbag], [bed, bed]);
  const b = Object.assign(Object.create(Build.prototype), { world: {}, owner: 'me' });
  const at = (q, d) => { b.pieces = [{ x: 0, y: 0, z: 0, owner: 'me', ...q }]; b.aimed = (L) => L[0]; return !!b.aimedOwn({ x: d, y: 0, z: 0 }); };
  assert.deepEqual([at({ kind: 'decor', d: 'w_bench' }, 3.5), at({ kind: 'decor', d: 'w_bench' }, 2)], [false, true]);
  assert.deepEqual([at({ kind: 'wall' }, 3.5), at({ kind: 'decor', d: 'f_table' }, 3.5)], [true, true], 'the rest as before');
});

/** the bench's window, drawn from the page's own code */
function bench({ count = 0, msg = '', bad = true, msgSel = 0 }) {
  const from = page.indexOf('const craftUI = {'), code = page.slice(from, page.indexOf('\nfunction craftDo()', from));
  const el = {};
  const out = new Function('CRAFT_TABS', 'CRAFT', 'GLIDER_ID', 'CRAFT_MAT_NAME', 'craftHave', 'craftMissing', 'inv', 'itemById', 'input', 'UPGRADE', 'myKey', 'el', 'msg', 'bad', 'msgSel', 'TOUCH',
    `${code}\ncraftUI.el = el; Object.assign(craftUI, { msg, msgBad: bad, msgSel }); renderCraft(); return craftEsc;`)(
    ['Furniture', 'Loot chests', 'Upgrades', 'Gear'], [{ tab: 'Furniture', id: 1, cost: { wood: 20 } }, { tab: 'Furniture', id: 2, cost: { wood: 8 } }], 9, { wood: 'wood' }, () => 0, () => '20 more wood',
    { L: { bag: count ? [1] : [] }, data: { chest: [] }, count: () => count }, (id) => ({ id, icon: '', name: ['', 'table kit', 'chair kit'][id] }), { device: 'mouse' }, {}, () => 'F', el, msg, bad, msgSel, false);
  assert.equal(typeof out, 'function');
  return el.innerHTML;
}

test('the bench shows how many you have without any code, and its answer in the row you clicked', () => {
  const html = bench({ count: 1, msg: 'Needs 20 more <wood>', msgSel: 0 });
  assert.doesNotMatch(html, /&lt;span/);
  assert.match(html.replace(/<[^>]*>/g, ''), /Table \(you have 1\)/);
  assert.doesNotMatch(bench({}), /you have/);
  const [, first, second] = html.split('data-a="do"').length === 3 ? [0, html.slice(0, html.indexOf('data-a="do"')), html.slice(html.indexOf('data-a="do"'))] : [];
  assert.match(html, /F or Esc closes/, 'your own key (L47)');
  assert.match(first, /class="said"[^>]*>Needs 20 more &lt;wood&gt;</, 'beside its button');
  assert.doesNotMatch(second, /class="said"/);
  assert.doesNotMatch(bench({}), /class="said"/);
});
