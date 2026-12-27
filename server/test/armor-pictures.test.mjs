// L70: the new armor has about 10,000 triangles a piece. Its pictures in a shop or a backpack, and pieces landing on the ground,
// are made a little at a time, so the game doesn't stand still.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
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

/** the page's own row of pictures, with a graphics card that takes S.card milliseconds for each thing it's given */
function pictures(S) {
  S.card = 0; S.fresh = new Set();
  const flag = () => ({ at: S.now + S.card });
  Object.assign(S.box, { icons: new Map(), queue: [], src: {}, mayRead: () => true, passed: (f) => S.now >= f.at,
    stageIcon: (k) => { S.work('stage ' + k, 0); return S.fresh.has(k) ? flag() : null; }, drawIcon: (k) => { S.work('draw ' + k, 5); return flag(); }, readIcon: (k) => { S.work('read ' + k, 4); S.box.icons.set(k, 'data:' + k); } });
  vm.runInNewContext('let pumping = false, made = null, iconVersion = 0;\n' + cut('let shot = null;', 'const runeIcon = ') + '\nglobalThis.iconFor = iconFor;', S.box);
  return S.box.iconFor;
}

test('40 pictures of armor asked for at once: a little each frame, and all of them come', () => {
  const S = stage(), iconFor = pictures(S);
  const ask = () => Array.from({ length: 40 }, (_, i) => iconFor('armour-' + i, () => { S.work('make ' + i, 12); return {}; }));
  assert.ok(ask().every((u) => u === null));
  assert.equal(S.frames.length, 1, 'one run for all of them, not one each');
  let n = 0, longest = 0; const did = [];
  while (S.frames.length) { const t = S.now; for (const w of S.frame()) did.push(w); longest = Math.max(longest, S.now - 16 - t); if (++n === 7) ask(); assert.ok(n < 200); }      // the window asks again while they come
  assert.ok(longest <= 5 + 12, `a frame took ${longest} ms: at most a short step and one more`);
  for (const w of ['make ', 'draw armour-', 'read armour-']) assert.equal(new Set(did.filter((d) => d.startsWith(w))).size, 40, w);
  assert.equal(did.filter((d) => /^(make|draw|read)/.test(d)).length, 120, 'made, drawn and read once each');
  assert.ok(ask().every((u) => u));
  assert.equal(S.frames.length, 0);
});

test('small pictures still come several a frame, and one that fails or is not there yet holds nobody up', () => {
  const S = stage(), iconFor = pictures(S);
  S.box.drawIcon = (k) => { S.work(k, 0.5); if (k === 'bad') throw new Error('no'); return { at: 0 }; };
  S.box.readIcon = (k) => { S.work(k, 0.5); S.box.icons.set(k, 'data:' + k); };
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

test('L89: while the graphics card prepares a new material or draws, the page makes the next model and never waits', () => {
  const S = stage(), iconFor = pictures(S); S.card = 200; S.fresh.add('a');
  const ask = () => ['a', 'b'].map((k) => iconFor(k, () => { S.work('make ' + k, 12); return {}; }));
  ask(); const did = []; let n = 0;
  while (S.frames.length) { const t = S.now; did.push(...S.frame()); assert.ok(S.now - 16 - t <= 17, 'no long frame'); ask(); assert.ok(++n < 200); }
  assert.deepEqual(did, ['make a', 'stage a', 'draw a', 'make b', 'read a', 'stage b', 'draw b', 'read b']);
  assert.ok(n * 16 > 600, 'three things to wait for, 200 ms each');
  assert.deepEqual(ask(), ['data:a', 'data:b']);
});

test('L89: a model made ahead goes in short steps, and one that fails there holds nobody up', () => {
  const S = stage(), iconFor = pictures(S); let left = 10; const did = [];
  const steps = { step(until) { do { left--; S.work('step', 3); } while (left && S.now < until); return !left; } };
  iconFor('helmet', () => { assert.equal(left, 0, 'whole before its picture'); return {}; }, () => steps);
  iconFor('bad', () => ({}), () => ({ step() { throw new Error('no'); } })); iconFor('there', () => ({}), () => null);
  let n = 0; while (S.frames.length) { const t = S.now; did.push(...S.frame()); assert.ok(S.now - 16 - t <= 11); assert.ok(++n < 40); }
  assert.equal(did.filter((d) => d === 'step').length, 10);
  assert.deepEqual([iconFor('helmet'), iconFor('bad'), iconFor('there')], ['data:helmet', null, 'data:there']);
});

/** the page's four workshops for models */
function workshops() {
  const src = ['makeMeleeLib', 'makeRangedLib', 'makeArmourLib', 'makeThingLib'].map((n) => cut('\nfunction ' + n + '(', '\n}\n') + '\n}\n').join('');
  return new Function('THREE', src + 'const m = makeMeleeLib(THREE), r = makeRangedLib(THREE, m.kit), a = makeArmourLib(THREE, m.kit), t = makeThingLib(THREE, m.kit, a.kit); return { m, r, a, t };')(THREE);
}
const shapes = (g) => { const out = []; g.traverse((o) => { if (o.isMesh) out.push(o.name, o.material.roughness, ...['position', 'normal', 'color'].map((k) => o.geometry.attributes[k] && Buffer.from(o.geometry.attributes[k].array.buffer).toString('base64'))); }); return out; };

test('L89: a model made a little at a time is the same as one made at once', () => {
  const A = workshops(), B = workshops(), some = (l, n) => l.filter((_, i) => i % n === 0); let steps = 0;
  const run = (job) => { assert.ok(job); let n = 1; while (!job.step(0)) n++; steps += n; return job; };
  for (const n of [...some(A.m.names(), 12), 'fiery ' + A.m.names().find((x) => A.m.has('fiery ' + x)), 'sword']) {
    const job = B.m.ahead(n); if (!job) continue;      // had it already
    job.step(0); assert.deepEqual(shapes(B.m.model(n)), shapes(A.m.model(n)), n + ', wanted in your hand meanwhile'); run(job);
    assert.deepEqual(shapes(B.m.model(n)), shapes(A.m.model(n)), n); assert.equal(B.m.ahead(n), null, 'made once');
  }
  for (const n of some(A.r.names(), 6)) { run(B.r.ahead(n)); assert.deepEqual(shapes(B.r.model(n)), shapes(A.r.model(n)), n); }
  for (const n of some(A.a.names(), 12)) assert.deepEqual(shapes(run(B.a.ahead(n)).made), shapes(A.a.make(n)), n);
  for (const n of some(A.t.ids(), 12)) { const job = B.t.ahead(n); if (job) run(job); assert.deepEqual(shapes(B.t.icon(n)), shapes(A.t.icon(n)), String(n)); }
  assert.ok(steps > 500, steps + ' steps');
  assert.equal(B.m.ahead('no such sword'), null); assert.equal(B.a.ahead('no such hat'), null);
});

test('L89: pictures that arrive go into the open backpack without drawing the window again', () => {
  const have = {}, body = cut('  /** a picture of the model when one has been drawn', '\n  render() {');
  const InventoryUI = new Function('SMALL_ICON', 'itemById', `return class { ${body} };`)(new Set(), (id) => ({ id, icon: '🗡️' }));
  const cell = (id, n) => { let html = ''; const e = { dataset: { pic: id + ':' + n }, sets: 0, querySelector: () => { const m = /src="([^"]*)"/.exec(html); return m && { getAttribute: () => m[1] }; } }; Object.defineProperty(e, 'innerHTML', { get: () => html, set: (h) => { html = h; e.sets++; } }); return e; };
  const cells = [cell(2400, 1), cell(2148, 50)], P = Object.assign(Object.create(InventoryUI.prototype), { el: { querySelectorAll: () => cells }, iconFor: (it, n) => have[it.id + ':' + n] || null, render() { assert.fail('drawn again'); } });
  P.showPics(); assert.deepEqual(cells.map((c) => c.sets), [0, 0], 'the emoji stays until there is a picture');
  have['2148:50'] = 'data:image/png;base64,AA'; P.showPics(); P.showPics();
  assert.deepEqual(cells.map((c) => c.sets), [0, 1]); assert.match(cells[1].innerHTML, /<img class="ico-img" src="data:image\/png;base64,AA"/);
  have['2148:50'] = 'data:image/png;base64,BB'; P.showPics(); assert.match(cells[1].innerHTML, /BB/, 'a new picture for the same thing');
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

test('L116: where hundreds of things lie you arrive at once, and they get their looks a few a frame, the nearest first', () => {
  const S = stage(), objs = [], itemModel = (it) => { S.now += 10; return { of: it.name }; };
  const carry = { objs, attach: () => { for (let i = 0; i < 200; i++) { const it = { id: i, name: 'thing ' + i }; objs.push({ it, item: i, x: 200 - i, z: 0, mesh: S.box.groundModel(it, 1) || 'sack' }); } }, reshape: (o) => { const m = S.box.groundModel(o.it, 1); if (m) o.mesh = m; } };
  Object.assign(S.box, { armourLib: () => ({ made: () => true }), hasArmour: () => false, itemModel, carry, world: 0, areaGroup: 0, key: 0 });
  const start = S.now;
  vm.runInNewContext(cut('const lateArmour = new Map();', 'const carry = new Carry(') + '\nObject.assign(globalThis, { groundModel, dressPlainThings }); pageReady = true;\n' + cut('  arriving = performance.now()', '// L116'), S.box);
  const sacks = () => objs.filter((o) => o.mesh === 'sack').length, began = S.now;
  assert.ok(began - start < 460, `${began - start} ms`); assert.ok(sacks() > 150 && sacks() < 165, `${sacks()} sacks`);
  S.box.dressPlainThings(0.01, { x: 0, z: 0 });
  assert.notEqual(objs[199].mesh, 'sack', 'the nearest one'); assert.ok(S.now - began <= 20, 'and no more in this frame');
  let n = 1; while (sacks()) { S.box.dressPlainThings(0.01, { x: 0, z: 0 }); assert.ok(++n < 200); }
});

test('L83: the page only says it is ready once everything is declared', () => {
  const at = page.indexOf('\npageReady = true;'); assert.ok(at > 0);
  for (const name of ['DEMON_SHIELD', 'SHIELD_FLIP']) assert.ok(page.indexOf(`const ${name} = `) < at, name);
});
