// Single player, second round: what is still loading when you leave stays behind, a tree falls with a full backpack too, and only the page
// opened last writes the save.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();
const { Farm } = modules['app/game/farm.js'], { Inventory, expForLevel } = modules['app/game/inventory.js'], { Build } = modules['app/game/build.js'];

/** a farm whose animals take as long to load as the test likes */
function farm() {
  const wait = [], gone = [];
  const creatures = { chickenLook() {}, hush() {}, despawn: (r) => gone.push(r),
    spawn: (type, x, z) => new Promise((ok) => wait.push(() => ok({ x, y: 0, z, yaw: 0, hp: 10, maxHp: 10, radius: 0.3, height: 1, hitH: 0.5, type: {}, root: { scale: { setScalar() {} } } }))) };
  const f = new Farm({ creatures, carry: { objs: [], groundAt: () => 0 }, toast() {}, inv: null });
  return { f, gone, load: async () => { for (const go of wait.splice(0)) go(); await new Promise((r) => setTimeout(r, 5)); } };
}

test('an animal born just before you leave is there when you come back, and nowhere else', async () => {
  const { f, gone, load } = farm();
  await f.attach({}, null, 'homestead', () => ({ animals: [], eggs: [] }));
  const born = f.addAnimal('cow', 1, 2);
  assert.equal(f.data.homestead.animals.length, 1, 'saved at once');
  f.detach(); await f.attach({}, null, 'lootalulu', () => ({ animals: [], eggs: [] }));
  await load();
  assert.equal(await born, null); assert.equal(gone.length, 1);
  assert.equal(f.animals.length, 0); f.save();
  assert.equal(f.data.lootalulu.animals.length, 0); assert.equal(f.data.homestead.animals.length, 1);
  const back = (f.detach(), f.attach({}, null, 'homestead')); await load(); await back;
  assert.equal(f.animals.length, 1); assert.equal(f.data.homestead.animals.length, 1, 'only once');
});

test('with room for the wood but not for the thatch, a tree still falls', () => {
  const inv = new Inventory(); inv.data = { legends: {}, chest: [], constellation: [] }; inv.L.exp = expForLevel(20);
  inv.give(5901, 1); while (inv.give(2376));
  let felled = 0;
  const tree = { kind: 'tree', x: 0, z: 1, r: 0.3, hits: 0, regrow: 0 };
  const b = Object.assign(Object.create(Build.prototype), { world: {}, key: 'lootalulu', nodes: [tree], inv, toast() {}, trees: { shake() {}, fell: () => { felled++; tree.felled = true; } } });
  for (let i = 0; i < 8; i++) b.gather(0, 0, 0, { weaponType: 'axe' });
  assert.equal(felled, 1);
});

test('two tabs: the page opened last saves, the older one says that it does not', () => {
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  const from = page.indexOf('// Single player open in two tabs'), code = page.slice(from, page.indexOf('</script>', from));
  const store = new Map();
  const tab = () => {
    class Storage { getItem(k) { return store.has(k) ? store.get(k) : null; } setItem(k, v) { store.set(k, String(v)); } removeItem(k) { store.delete(k); } }
    const shown = [], el = () => ({ style: {}, setAttribute() {}, addEventListener() {}, append() {} });
    const window = { localStorage: new Storage(), addEventListener() {} };
    vm.runInNewContext(code, { window, Storage, document: { body: { append: (b) => shown.push(b) }, createElement: el }, location: {} });
    return { save: window.localStorage, shown };
  };
  const A = tab(); A.save.setItem('ll-gold', 1); assert.equal(store.get('ll-gold'), '1');
  const B = tab(); B.save.setItem('ll-gold', 500);
  A.save.setItem('ll-gold', 1); A.save.removeItem('ll-gold'); A.save.setItem('ll-gold', 1);
  assert.equal(store.get('ll-gold'), '500'); assert.equal(A.shown.length, 1); assert.equal(B.shown.length, 0);
  for (const k of [...store.keys()]) B.save.removeItem(k);                 // "Start over"
  B.save.setItem('ll-gold', 2); assert.equal(store.get('ll-gold'), '2');
});
