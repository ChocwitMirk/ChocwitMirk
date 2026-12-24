// Torches and lamps online, and what can't be held under the sea (L26, src/lights.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { openInventory } from '../src/characters.mjs';
import * as bags from '../src/inventory.mjs';
import { FIRE_NAME, LIGHT_ON, LIT_LIGHTS, UNLIT } from '../src/lights.mjs';

const game = loadGameModules().modules, { itemById, CATALOG } = game['app/game/inventory.js'];
const TORCH = 2050, LIT = 2051, SWORD = 2376;

function player(t) {
  const db = openDb(':memory:'), log = { info() {}, warn() {}, error: (m, e) => { throw e || new Error(m); } }, ctx = { db, game, players: new Map(), log, ...createEvents(log) };
  bags.start(ctx);
  const account = db.accounts.create({ name: 'Anna', passHash: 'x' }), data = { inv: {} };
  openInventory(ctx, data.inv, 'knight').L.exp = 4200;
  const { id } = db.characters.create({ accountId: account.id, name: 'Anna', vocation: 'knight', level: 8, xp: 4200, area: 'island', x: 0, y: 0, z: 0, yaw: 0, hp: 100, mana: 10, look: {}, data });
  const said = [], s = { account, character: db.characters.byId(id), area: 'island', pos: { x: 0, y: 0, z: 0 }, sees: new Set(), send: (m) => { if (m.t === 'sys') said.push(m.text); } };
  ctx.players.set(id, s); ctx.emit('player:enter', s);
  const inv = bags.inventoryOf(ctx, s);
  const take = (item) => bags.change(ctx, [s], () => { if (inv.bagIndex(item) < 0) assert.ok(inv.give(item, 1)); return inv.equipFromBag(inv.bagIndex(item)); });
  const go = (area) => { s.area = area; ctx.emit('player:area', s); };
  return { db, s, inv, said, take, go };
}

test('the lists are the page\'s', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), of = (name) => new Function(`return ${page.match(new RegExp(`\\nconst ${name} = (.*?);`))[1]}`)();
  assert.deepEqual(LIGHT_ON, of('LIGHT_ON')); assert.deepEqual(UNLIT, of('UNLIT')); assert.deepEqual(LIT_LIGHTS, of('LIT_LIGHTS'));
  assert.equal(String(FIRE_NAME), String(of('FIRE_NAME')));
});

test('a torch burns when you take it in hand, and goes out under the sea', (t) => {
  const p = player(t);
  assert.equal(p.take(TORCH), null);
  assert.equal(p.inv.L.equip.shield, LIT); assert.deepEqual(p.said.splice(0), [`You light the ${itemById(LIT).name}.`]);
  p.go('underwater');
  assert.equal(p.inv.L.equip.shield, undefined); assert.ok(p.inv.bagIndex(TORCH) >= 0);
  assert.match(p.said.splice(0).join(), /went out\. .*put in your backpack\.$/);
  assert.match(p.take(TORCH), /won't work under the sea/);
  assert.equal(p.take(SWORD), null, 'a sword does');
  p.go('island'); assert.equal(p.take(TORCH), null); assert.equal(p.inv.L.equip.shield, LIT);
  assert.equal(p.db.characters.byId(p.s.character.id).data.inv.legends.knight.equip.shield, LIT, 'saved');
});

test('a better rod needs fishing skill, and no rod works under the sea', (t) => {
  const p = player(t), rods = CATALOG.filter((i) => i.use === 'fish' && i.rod), good = rods.find((i) => i.rod.skill > 10), plain = rods.find((i) => !(i.rod.skill > 10));
  assert.match(p.take(good.id), new RegExp(`fishing skill ${good.rod.skill}`));
  assert.equal(p.take(plain.id), null); p.go('underwater'); assert.notEqual(p.inv.L.equip.weapon, plain.id);
  assert.match(p.take(plain.id), /can't fish under the sea/);
});
