// L70: the new armor has about 10,000 triangles a piece. Its pictures in a shop or a backpack, and pieces landing on the ground,
// are made a little at a time, so the game doesn't stand still.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { loadGameModules, GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8');
const cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); assert.ok(a > 0 && b > a, 'the page has: ' + from); return page.slice(a, b); };
/** a clock and an animation frame that go on only when told */
function stage() {
  const S = { now: 1000, frames: [], did: [] };
  S.box = { performance: { now: () => S.now }, requestAnimationFrame: (f) => S.frames.push(f), console: { warn() {} } };
  S.work = (what, ms) => { S.now += ms; S.did.push(what); };
  /** one frame: what was done in it */
  S.frame = () => { S.did = []; for (const f of S.frames.splice(0)) f(); S.now += 16; return S.did; };
  return S;
}

function pictures(S) {
  Object.assign(S.box, { icons: new Map(), queue: [], src: {}, drawIcon: (k) => { S.work('draw ' + k, 9); S.box.icons.set(k, 'data:' + k); } });
  vm.runInNewContext('let pumping = false, made = null, iconVersion = 0;\n' + cut('function pump() {', 'const runeIcon = ') + '\nglobalThis.iconFor = iconFor;', S.box);
  return S.box.iconFor;
}

test('40 pictures of armor asked for at once: one step a frame, and all of them come', () => {
  const S = stage(), iconFor = pictures(S);
  const ask = () => Array.from({ length: 40 }, (_, i) => iconFor('armour-' + i, () => { S.work('make ' + i, 12); return {}; }));
  assert.ok(ask().every((u) => u === null));
  assert.equal(S.frames.length, 1, 'one run for all of them, not one each');
  let n = 0, longest = 0;
  while (S.frames.length) { longest = Math.max(longest, S.frame().length); if (++n === 7) ask(); assert.ok(n < 200); }      // the window asks again while they come
  assert.equal(longest, 1);
  assert.equal(n, 80, 'made and drawn once each');
  assert.ok(ask().every((u) => u));
  assert.equal(S.frames.length, 0);
});

test('small pictures still come several a frame, and one that fails or is not there yet holds nobody up', () => {
  const S = stage(), iconFor = pictures(S);
  S.box.drawIcon = (k) => { S.work(k, 1); if (k === 'bad') throw new Error('no'); S.box.icons.set(k, 'data:' + k); };
  let there = false;
  iconFor('later', () => (there ? {} : null)); iconFor('bad', () => ({}));
  for (let i = 0; i < 6; i++) iconFor('coin-' + i, () => ({}));
  let n = 0; while (S.frames.length) { S.frame(); assert.ok(++n < 10); }
  assert.ok(n <= 3, `${n} frames`);
  assert.equal(iconFor('coin-5'), 'data:coin-5');
  assert.equal(iconFor('bad'), null);
  assert.equal(S.frames.length, 0, 'a bad one is not tried again');
  there = true; iconFor('later', () => ({})); S.frame();
  assert.equal(iconFor('later'), 'data:later');
});

test('50 pieces of armor landing at once lie there as sacks and get their looks one a frame', () => {
  const S = stage(), made = new Set(), objs = [];
  const lib = { made: (n) => made.has(n), model: (n) => { if (!made.has(n)) { made.add(n); S.work(n, 14); } return n; } };
  Object.assign(S.box, { armourLib: () => lib, hasArmour: (it) => it.armour, itemModel: (it) => (it.armour ? lib.model(it.name) : it.name), carry: { objs, reshape: (o) => { o.mesh = S.box.groundModel(o.it); } } });
  vm.runInNewContext(cut('const lateArmour = new Map();', 'const carry = new Carry(') + '\npageReady = true; globalThis.groundModel = groundModel;', S.box);
  const drop = (it) => { const o = { it, item: it.id }; o.mesh = S.box.groundModel(it, 1); objs.push(o); return o; };
  const armour = (i) => ({ id: i, name: 'piece ' + i, armour: true });
  assert.equal(drop(armour(0)).mesh, 'piece 0', 'one piece is there at once');
  for (let i = 1; i < 50; i++) drop(armour(i));
  drop(armour(7));      // two of a kind
  assert.equal(drop({ id: 99, name: 'torch' }).mesh, 'torch', 'other things are not held up');
  assert.equal(S.did.length, 1);
  objs.splice(20, 1);      // somebody picks one up meanwhile
  let n = 0; while (S.frames.length) { assert.ok(S.frame().length <= 1); assert.ok(++n < 60); }
  for (const o of objs) assert.equal(o.mesh, o.it.name);
  assert.equal(drop(armour(12)).mesh, 'piece 12', 'a kind that was made before is there at once');
  S.now += 5000;
  assert.equal(drop(armour(60)).mesh, 'piece 60', 'and so is the next new one later on');
});

test('pictures that arrive go into the open shop without drawing its list again', () => {
  const { Npcs } = loadGameModules().modules['app/game/npc.js'], have = {};
  const row = (i) => { const pic = { innerHTML: '' }; return { dataset: { i: String(i) }, pic, querySelector: () => pic }; };
  const rows = [row(0), row(1)], el = { innerHTML: 'the list', querySelectorAll: () => rows };
  const n = { def: { shopList: [{ item: 1, price: 1 }, { item: 2, price: 1 }] } };
  const P = Object.assign(Object.create(Npcs.prototype), { el, talking: n, shopping: true, shopTab: 'buy', iconFor: (id) => have[id] || '🧥' });
  P.showPics(); assert.match(rows[1].pic.innerHTML, /🧥/);
  have[2] = 'data:image/png;base64,AA'; P.showPics();
  assert.match(rows[1].pic.innerHTML, /<img src="data:image/);
  assert.match(rows[0].pic.innerHTML, /🧥/);
  assert.equal(el.innerHTML, 'the list');
  P.shopping = false; P.talking = null; P.showPics();      // closed
});

test('L83: what lies on the ground before the page has read all of itself is a sack, and gets its look afterwards', () => {
  const S = stage(), objs = []; let loaded = false, asked = 0;
  const itemModel = (it) => { asked++; if (it.throws) throw new Error("Cannot access 'DEMON_SHIELD' before initialization"); return it.late && !loaded ? null : { of: it.name }; };
  const carry = { objs, reshape: (o) => { const m = S.box.groundModel(o.it, 1); if (m) o.mesh = { ...m, add: (g) => { o.mesh.glow = g; } }; } };
  Object.assign(S.box, { armourLib: () => ({ made: () => true }), hasArmour: () => false, itemModel, carry });
  vm.runInNewContext(cut('const lateArmour = new Map();', 'const carry = new Carry(') + '\nObject.assign(globalThis, { groundModel, dressPlainThings, ready: () => { pageReady = true; } });', S.box);
  const drop = (it, more) => { const o = { it, item: it.id, mesh: S.box.groundModel(it, 1) || 'sack', ...more }; objs.push(o); return o; };
  const shield = { id: 1, name: 'shield', throws: true }, potion = { id: 2, name: 'potion', late: true }, wasSack = drop(shield), pack = drop({ id: 3, name: 'pack' }, { glow: 'glow' }), stuck = drop({ id: 5, name: 'arrow' }, { laid: {} }), still = drop({ id: 6, name: 'rope' }, { laid: {}, body: {} });
  assert.deepEqual([wasSack.mesh, asked], ['sack', 0], 'a shield in the save asks nothing of a page that is still starting');
  shield.throws = false; S.box.ready();
  const a = drop(potion), b = drop(potion);
  assert.equal(a.mesh, 'sack');
  S.box.dressPlainThings(1);
  assert.deepEqual([wasSack.mesh.of, pack.mesh.of, pack.mesh.glow, a.mesh, stuck.mesh], ['shield', 'pack', 'glow', 'sack', 'sack'], 'a full backpack keeps its glow, an arrow in the ground stays as it is');
  assert.equal(still.mesh.of, 'rope', 'a sack that lies still, drawn together with others (L84), gets its look too');
  loaded = true; S.box.dressPlainThings(0.1); assert.equal(a.mesh, 'sack', 'not every frame');
  S.box.dressPlainThings(1); assert.deepEqual([a.mesh.of, b.mesh.of], ['potion', 'potion']);
  asked = 0; for (let i = 0; i < 5; i++) S.box.dressPlainThings(1); assert.equal(asked, 0, 'and then it is over');
});

test('L83: the page only says it is ready once everything is declared', () => {
  const at = page.indexOf('\npageReady = true;'); assert.ok(at > 0);
  for (const name of ['DEMON_SHIELD', 'SHIELD_FLIP']) assert.ok(page.indexOf(`const ${name} = `) < at, name);
});
