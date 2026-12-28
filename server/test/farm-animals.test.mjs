// F102: four bugs of the chicken farm (F101): feeding used up no food, a grown chicken kept a chick's health, nothing said how an
// egg was doing, and the Farmer's Catalog took the button from the egg in your arms.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { Farm, SPECIES, FARM_CONFIG } = modules['app/game/farm.js'], { clock } = modules['app/game/clock.js'], { Inventory } = modules['app/game/inventory.js'];
const BREAD = 2689, WORM = 3976, GROW = SPECIES.chicken.growSecs;

const store = new Map(); globalThis.localStorage ??= { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
let time = 100000; const real = clock.now; clock.now = () => time; test.after(() => { clock.now = real; });

/** a farm on flat ground at noon, with a campfire at 0, 0 if you like */
async function farm({ fire = false, saved = null } = {}) {
  const said = [], group = new THREE.Group();
  const creatures = { hush() {}, chickenLook(r, k) { r.bird = k; }, spawn: async (type, x, z) => ({ x, y: 0, z, yaw: 0, hp: 15, maxHp: 15, radius: 0.16, height: 0.5, hitH: 0.25, speed: 1, bird: 'hen', root: new THREE.Group() }) };
  const f = new Farm({ creatures, carry: { objs: [], held: null, groundAt: () => 0 }, toast: (m) => said.push(m), inv: null });
  f.data = saved ? { home: JSON.parse(JSON.stringify(saved)) } : {};
  await f.attach({}, group, 'home');
  if (fire) f.heaters.push({ kind: 'campfire', x: 0, y: 0, z: 0 });
  return { f, said };
}
/** time goes on, a second at a time as far as the farm can tell */
const pass = (f, secs, step = 1) => { for (let t = 0; t < secs; t += step) { time += step; f.update(step); } };
const egg = (f, x, more = {}) => f._addEgg({ id: 'e' + x, species: 'chicken', fertile: true, progress: 0, viability: 1, parents: [], x, y: 0, z: 0, ...more });

test('feeding uses up one piece of food, and the last one too', async () => {
  const { f } = await farm(), inv = f.inv = new Inventory(), hen = await f.addAnimal('chicken', 0, 0, { sex: 'f', adult: true });
  inv.L.bag = []; inv.L.stack = {}; inv.L.equip.pack = 1988;
  assert.ok(inv.give(BREAD, 2)); const other = 2148; inv.give(other, 5);
  for (const left of [1, 0]) {
    hen.rec.hunger = 0.9; assert.equal(f.feed(hen), true); assert.equal(hen.rec.hunger, 0);
    assert.equal(inv.bagIndex(BREAD) >= 0 ? inv.count(BREAD) : 0, left);
  }
  hen.rec.hunger = 0.9; assert.equal(f.feed(hen), false, 'nothing left to feed'); assert.equal(hen.rec.hunger, 0.9);
  assert.equal(inv.count(other), 5, 'nothing else is gone');
  assert.ok(inv.give(WORM, 1)); assert.equal(f.feed(hen), true); assert.equal(inv.bagIndex(WORM), -1);
});

test('a chick grows up to a grown bird\'s health', async () => {
  const { f } = await farm(), a = await f.addAnimal('chicken', 0, 0, { born: time });
  assert.deepEqual([a.r.hp, a.r.maxHp], [6, 6]);
  pass(f, GROW / 2, 10); assert.ok(a.r.maxHp > 6 && a.r.hp === a.r.maxHp, `${a.r.hp} of ${a.r.maxHp}`);
  pass(f, GROW / 2 + 20, 10); assert.deepEqual([a.r.hp, a.r.maxHp], [15, 15]);
});

test('what a chick lost it still misses when it is grown', async () => {
  const { f } = await farm(), a = await f.addAnimal('chicken', 0, 0, { born: time });
  a.r.hp -= 4; pass(f, GROW + 20, 10); assert.deepEqual([a.r.hp, a.r.maxHp], [11, 15]);
});

test('leaving and coming back changes nobody\'s health, and birds saved with a chick\'s health get theirs', async () => {
  const { f } = await farm(), a = await f.addAnimal('chicken', 0, 0, { born: time }), b = await f.addAnimal('chicken', 3, 0, { adult: true });
  pass(f, GROW / 3, 10); a.r.hp -= 2; b.r.hp = 9; f.save();
  const saved = f.data.home, again = (await farm({ saved })).f;
  assert.deepEqual(again.animals.map((q) => [q.r.hp, q.r.maxHp]), [[a.r.hp, a.r.maxHp], [9, 15]]);
  const old = { ...saved, animals: saved.animals.map(({ maxHp, ...q }) => ({ ...q, hp: 6 })) };
  assert.deepEqual((await farm({ saved: old })).f.animals.map((q) => q.r.hp), [a.r.maxHp, 15]);
});

test('an egg says how it is doing, and says so when it goes bad', async () => {
  const { f, said } = await farm({ fire: true }), far = egg(f, 5), good = egg(f, 1.5);
  assert.match(f.eggState(far).text, /^too cold · \d+°C .* · 0%$/);
  pass(f, SPECIES.chicken.incubate / 2); assert.match(f.eggState(good).text, /^incubating · 3\d°C .* · (49|50)%$/);
  assert.deepEqual(said, []);
  pass(f, FARM_CONFIG.eggSpoilSecs); assert.equal(far.egg.fertile, false);
  assert.equal(said.filter((s) => /went bad: too cold/.test(s)).length, 1, said.join(' | '));
});

test('before you put an egg down you know what would become of it there', async () => {
  const { f } = await farm({ fire: true }), at = (d) => f.eggHere({ x: d + 0.8, y: 0, z: 0 }, -Math.PI / 2);      // facing the fire, the egg d metres from it
  assert.match(at(0.8), /would cook/); assert.match(at(1.15), /too hot/); assert.match(at(1.5), /just right/); assert.match(at(3), /too cold/);
  const o = egg(f, 0.8); f.update(1); assert.ok(o.gone, 'and so it does');
});

const page = readFileSync(GAME_PAGE, 'utf8');
const code = (name) => { const i = page.indexOf(`\nfunction ${name}(`); assert.ok(i > 0, name); return page.slice(i, page.indexOf('\n}\n', i) + 3); };
/** what the button by the campfire says, with the Farmer's Catalog or somebody beside you */
function button({ held = null, npc = null } = {}) {
  const no = () => null, off = { nearest: no, near: no, context: no };
  const given = { ctrl: { pos: { x: 0, y: 0, z: 0 }, facing: 0 }, health: {}, net: null, caveWayContext: no, feedContext: no, hqContext: no, training: off, grinder: off, corpses: { dragging: null }, input: { takeUiEdge() {} },
    carry: { held, nearest: no }, npcs: { nearest: () => npc }, farm: { eggHere: () => '36°C here: just right' } };
  return new Function(...Object.keys(given), code('interaction') + 'return interaction();')(...Object.values(given));
}
test('with something in your arms the button puts it down, also beside the Farmer\'s Catalog', () => {
  const catalog = { name: "Farmer's Catalog", def: { catalog: true } }, held = { name: 'fertile chicken egg', egg: { fertile: true } };
  assert.match(button({ npc: catalog }).label, /^Read the/);
  const b = button({ npc: catalog, held }); assert.equal(b.label, 'Put down fertile chicken egg'); assert.match(b.sub, /just right/); assert.ok(!b.talk);
  assert.equal(button({ npc: catalog, held: { name: 'wooden crate' } }).sub, '', 'only an egg says how warm it is');
  assert.match(button({ npc: { name: 'Tobias', def: {} }, held }).label, /^Talk to/, 'people still come first');
});

test('F193: an animal says how it is, and what it eats once it is hungry', () => {
  const { Farm } = loadGameModules().modules['app/game/farm.js'], { clock } = loadGameModules().modules['app/game/clock.js'];
  const f = new Farm({ creatures: {}, carry: { objs: [] }, inv: null }), hen = f.newAnimal('chicken', 0, 0, { sex: 'f', adult: true, hunger: 0.2 });
  assert.equal(f.how(hen), 'fed');
  hen.hunger = 0.55; assert.match(f.how(hen), /^hungry · eats \w+, \w+ or red apple$/);
  hen.hunger = 1.1; assert.match(f.how(hen), /^starving · eats /);
  assert.match(f.how(f.newAnimal('pig', 0, 0, { born: clock.now(), hunger: 0 })), /^growing 0% · fed$/);
});
