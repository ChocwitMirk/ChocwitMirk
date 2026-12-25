// L83: things laid down in a house, in single player: they fall when what they lie on goes, and lie the same way at the next visit.
// Online is in build.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { decorDef } from '../src/decor.mjs';

const { modules } = loadGameModules(), { Build } = modules['app/game/build.js'], { Carry } = modules['app/game/carry.js'], { World } = modules['app/sim/world.js'];

Object.assign(Object.create(Build.prototype), { pieces: [] }).setDecorApi({ def: decorDef, list: () => [], mesh: () => null, book() {} });
/** two storeys on 2 x 1 cells, on flat land */
function house() {
  const b = Object.create(Build.prototype), world = new World(), told = [];
  world.addBox(-50, -1, -50, 50, 0, 50, { tag: 'ground' }); world.terrainHeight = () => 0;
  Object.assign(b, { world, pieces: [], onGone: (gone) => told.push(gone) });
  b.addPiece = (p) => { p.boxes = []; p.ramps = []; b.collide(p); b.pieces.push(p); return p; };
  b.removePiece = (p) => { for (const o of p.boxes) world.boxes.splice(world.boxes.indexOf(o), 1); world._grid = null; b.pieces.splice(b.pieces.indexOf(p), 1); };
  const add = (kind, x, y, z, a = 0) => b.addPiece({ kind, tier: 'wood', x, y, z, a });
  const at = { floors: [0, 3].map((x) => add('foundation', x, 0.3, 0)), walls: [0, 3].map((x) => add('wall', x, 0.3, -1.5)), ceilings: [0, 3].map((x) => add('ceiling', x, 3.3, 0)) };
  return { b, told, at, up: b.top(at.ceilings[0]), down: b.top(at.floors[0]) };
}

test('what lay on a floor falls to the one below, what lies on the next one stays', () => {
  const { b, told, at, up, down } = house(), on = { x: 0, y: up, z: 0.5 }, beside = { x: 3.4, y: up, z: 0.5 }, over = { x: 0.2, y: up, z: -1.5 };
  assert.equal(b.thingLands(on), null, 'the floor holds it');
  b.removePiece(at.ceilings[0]); b.fallAround(at.ceilings[0]);
  const [gone] = told; assert.deepEqual(gone, [at.ceilings[0]]);
  assert.deepEqual([on, beside, over].map((t) => b.layOn(gone, t)), [true, false, true]);
  const lands = b.thingLands(on); assert.deepEqual([lands.x, lands.z], [0, 0.5]); assert.ok(Math.abs(lands.y - down) < 1e-6);
  const l = b.thingLands(over); assert.ok(Math.abs(l.y - down) < 1e-6 && l.z > -1.2, `inside, beside the wall: ${JSON.stringify(l)}`);
});

test('what lay on a table comes down when the table does', () => {
  const { b, told, at, up, down } = house(), table = b.addPiece({ kind: 'decor', d: 'f_table', tier: 'wood', x: 0, y: up, z: 0, a: 0 }), top = b.world.surfaceAt(0, 0.1, up + 1.5).h, t = { x: 0, y: top, z: 0.1 };
  assert.ok(top > up + 0.2); b.removePiece(at.ceilings[0]); b.fallAround(at.ceilings[0]);
  assert.ok(Math.abs(table.y - down) < 0.01 && b.layOn(told.flat(), t));
  assert.ok(Math.abs(b.thingLands(t).y - (top - up + down)) < 0.01, 'on the table again, a storey lower');
});

test('everything falls with the house, and the page hears of every piece that went', () => {
  const { b, told, at } = house(), t = { x: 0, y: b.top(at.ceilings[0]), z: 0.5 };
  for (const f of at.floors) b.pieces.splice(b.pieces.indexOf(f), 1), f.boxes.forEach((o) => b.world.boxes.splice(b.world.boxes.indexOf(o), 1));
  b.world._grid = null;
  assert.equal(b.collapse(), 4);
  const gone = told.flat(); assert.equal(gone.length, 4); assert.ok(b.layOn(gone, t)); assert.equal(b.thingLands(t).y, 0);
});

test('a thing lies the same way after a visit elsewhere, whatever its number, and can be put down lower', () => {
  const scene = new THREE.Group(), carry = new Carry({ scene }), world = { surfaceAt: () => ({ h: 0 }) }; carry.save = () => {};
  carry.data = { island: [{ id: 'item-a-1', kind: 'item', item: 2147, n: 1, x: 1, y: 2, z: 3, a: 1.25 }, { id: 'item-a-2', kind: 'item', item: 0, n: 1, x: 2, y: 2, z: 3, a: 0.5 }] };
  carry.attach(world, scene, 'island');
  assert.deepEqual(carry.objs.map((o) => [o.item, o.a, o.mesh.rotation.y]), [[2147, 1.25, 1.25], [0, 0.5, 0.5]]);
  carry.moveTo(carry.objs[0], { x: 1, y: 0.5, z: 3 });
  assert.deepEqual([carry.objs[0].y, ...carry.objs[0].mesh.position], [0.5, 1, 0.5, 3]);
});

test('L87: a house of which something falls while the page is still starting does not stop the game', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), from = page.indexOf('function thingsFall('), to = page.indexOf('\nconst inHouse', from); assert.ok(from > 0 && to > from);
  const run = (ready) => {
    const box = { pageReady: ready, ONLINE: false, build: { key: 'island', layOn: () => true, thingLands: (o) => ({ ...o, y: 0 }) }, areaKey: 'island', world: 1, moved: [] };
    // `carry` is declared below its first use, as in the page
    vm.runInNewContext(page.slice(from, to) + `\nif (!pageReady) thingsFall([{}]);\nconst carry = { world, objs: [{ y: 3 }], flying: [], held: null, moveTo: (o, to) => moved.push(to.y), save() {} };\nif (pageReady) thingsFall([{}]);`, box);
    return box.moved;
  };
  assert.deepEqual([...run(false)], []); assert.deepEqual([...run(true)], [0], 'and once the page has started, things fall as before');
});
