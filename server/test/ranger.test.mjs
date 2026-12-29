// L4: the Ranger online: arrows and bolts that can be picked up again, walls, drawing the bow, aiming, stones and every spell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { ARROW, DRAW, STONES_KEPT, clearShot, drawn } from '../src/arrows.mjs';
import { asClass } from './as-class.mjs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { shotCooldown, shotMove } from '../src/combat.mjs';
import { weaponKind } from '../src/swings.mjs';

test("arrows: the game's numbers", () => {
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.match(page, new RegExp(`const ARROW = \\{ keep: ${ARROW.keep}, bury: [\\d.]+, inCreature: ${ARROW.inCreature} \\};`));
  assert.ok(page.includes(`const CHARGE_T = { stone: ${DRAW.stone}, bow: ${DRAW.bow.toFixed(1)}, `));
  assert.ok(page.includes(`if (Math.random() < ${STONES_KEPT}) { const a = Math.random() * 6.28, r = 0.3 + Math.random() * 0.5;`));
  assert.ok(page.includes('SHOTS.bow.mul * (move.heavy ? SHOTS.bow.heavyMul : SHOTS.bow.soft + (1 - SHOTS.bow.soft) * power) * COMBAT_RULES.bowPower(classKey(), lvl);'));
});

test('the arbalest and the others without "bow" in their name shoot bolts, as slowly as a crossbow', () => {
  const game = loadGameModules().modules, { itemById } = game['app/game/inventory.js'], { ammoKindOf, BOW_LEVEL } = game['app/data/ammo.js'], { CombatController } = game['app/game/combat-controller.js'];
  const xbow = itemById(2455), move = game['app/data/attacks.js'].MOVES.bowShot;
  for (const id of [5803, 8850, 8852, 8853, 16111]) {
    const w = itemById(id);
    assert.equal(ammoKindOf(w), 'bolt', w.name); assert.ok(BOW_LEVEL[id], w.name);
    assert.equal(weaponKind(game, 'paladin', w), 'bow', w.name); assert.equal(CombatController.prototype.kindOf(w), 'bow', w.name);
    assert.equal(shotMove(game, 'spearThrust', w, 'ranged', 'paladin'), move, w.name); assert.equal(shotCooldown(game, move, w), shotCooldown(game, move, xbow), w.name);
  }
  for (const id of [2389, 2399, 2410]) assert.equal(weaponKind(game, 'paladin', itemById(id)), 'spear', 'still thrown or stabbed with');
});

test('drawing: nobody shoots faster than the bow can be drawn', () => {
  const s = {}, bow = { cd: 0.75, draw: 1 };
  assert.equal(drawn(s, 100, { ...bow, want: 1 }), 1);
  assert.ok(drawn(s, 100, { ...bow, want: 1 }) > 0.9);         // two may land together after a pause
  assert.equal(drawn(s, 100.1, { ...bow, want: 0 }), null);    // not three
  let shots = 0, power = 0;                                    // a changed game asks for a full draw all the time
  for (let now = 110; now < 210; now += 0.05) { const p = drawn(s, now, { ...bow, want: 1 }); if (p !== null) { shots++; power += 0.5 + 0.5 * p; } }
  const honest = 100 / 1.75;                                   // full draws, one after the other
  const quick = 100 / 0.75;                                    // no drawing at all
  assert.ok(shots <= quick / 0.85 + 3, String(shots));
  assert.ok(power <= Math.max(honest, quick * 0.5) / 0.85 * 1.05 + 3, `${power} ${honest}`);
});

test('the ranger: shots, walls, what is left lying, and spells', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-ranger-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'ranger', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'ranger', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Rangy', look: {} }, token), 'paladin');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.422' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character, inv = inventoryOf(ctx, session), C = ctx.creatures.get(welcome.area), P = session.pos;
  const { MOVES, ATTACK_PROFILES } = ctx.game['app/data/attacks.js'], { SPELLS, CLASS_WHEEL } = ctx.game['app/data/spells.js'], { expForLevel } = ctx.game['app/game/inventory.js'];
  const random = Math.random; t.after(() => { Math.random = random; });
  const BOW = 2456, XBOW = 2455, ARROWS = 2544, BOLTS = 2543, STONE = 1294, BLAST = 2546;
  C.sim._behave = () => {};
  P.yaw = 0;
  change(ctx, [session], () => { inv.L.exp = expForLevel(100); inv.L.mlvl = 40; inv.L.skills = { ...inv.L.skills, distance: 80 }; inv.changed(); });
  const wear = (weapon, ammo) => change(ctx, [session], () => { inv.L.equip = { weapon }; inv.give(ammo, 20); (inv.L.ammoPick ||= {})[weapon === XBOW ? 'bolt' : 'arrow'] = ammo; inv.changed(); });
  const bear = (x, z, hp = 1e6) => { const r = C.add('Bear', P.x + x, P.z + z, 0, P.y); r.hp = r.maxHp = hp; return r; };
  const awake = (...rs) => until('awake', () => rs.every((r) => C.sim.list.includes(r)));
  const lying = (id) => ctx.db.worldObjects.forArea(session.area).filter((o) => o.kind === 'item' && o.data.item === id && !o.data.unseen);
  const say = async (m, roll) => { session.lastShot = -1e9; p.got.length = 0; if (roll !== undefined) Math.random = () => roll; p.send(m); };
  const at = (r, more) => ({ t: 'attack', target: { nid: r.nid }, kind: 'ranged', move: 'bowShot', ...more });
  const hitOn = (r) => until('a hit', () => p.of('hit').find((m) => m.to.nid === r.nid));
  const shoot = async (r, roll, more) => { await say(at(r, more), roll); const h = await hitOn(r); Math.random = random; return h; };

  // L19: a new Ranger has a bow and no arrows: 100 come with the first shot, once for each kind, also when it hits nobody
  const shots = async (weapon, id, m) => { change(ctx, [session], () => { inv.L.equip = { weapon }; inv.changed(); }); await say(m, 0.3); await until('told', () => p.of('sys').some((q) => /here are 100/.test(q.text))); Math.random = random; assert.equal(inv.coins(id), 99); };
  const first = bear(0, 6); await awake(first);
  const none = () => { inv.L.bag = inv.L.bag.filter((id) => id !== ARROWS && id !== BOLTS); delete inv.L.stack[ARROWS]; delete inv.L.stack[BOLTS]; };
  none(); const bag = inv.L.bag; change(ctx, [session], () => { inv.L.equip = { weapon: BOW }; inv.L.bag = Array(60).fill(2376); inv.changed(); });
  await say(at(first)); await until('no room', () => p.of('sys').some((q) => /Make room in your backpack/.test(q.text))); assert.ok(!inv.L.ammoGift?.arrow, 'and they still come later');
  change(ctx, [session], () => { inv.L.bag = bag; inv.changed(); });
  await shots(BOW, ARROWS, at(first)); await shots(XBOW, BOLTS, { t: 'shoot', move: 'bowShot', x: P.x + 5, z: P.z });
  change(ctx, [session], () => { none(); inv.L.equip = { weapon: BOW }; inv.changed(); });
  await say(at(first)); await until('none left', () => p.of('sys').some((q) => /You have no arrows. Look where you shot them/.test(q.text))); assert.equal(inv.coins(ARROWS), 0);
  first.stuck = []; C.remove(first);
  change(ctx, [session], () => { inv.give(ARROWS, 100); inv.changed(); });

  // an arrow stays in the creature, at most 10 of them, and they fall beside the body
  wear(BOW, ARROWS);
  const foe = bear(0, 6); await awake(foe);
  let had = inv.coins(ARROWS);
  const hit = await shoot(foe, 0.3);
  assert.ok(hit.dmg > 0); assert.equal(hit.stuck, ARROWS); assert.equal(inv.coins(ARROWS), had - 1); assert.equal(lying(ARROWS).length, 0);
  for (let i = 0; i < ARROW.inCreature + 1; i++) await shoot(foe, 0.3);
  assert.equal(foe.stuck.length, ARROW.inCreature);
  foe.hp = 1;
  assert.equal((await shoot(foe, 0.3)).stuck, undefined);   // it killed it: beside the body at once
  assert.ok(foe.dead);
  await until('they fall', () => lying(ARROWS).length === ARROW.inCreature + 1);
  for (const o of lying(ARROWS)) assert.ok(Math.hypot(o.data.x - foe.x, o.data.z - foe.z) < 2);
  // and can be picked up again
  const one = lying(ARROWS)[0]; Object.assign(P, { x: one.data.x, z: one.data.z });
  had = inv.coins(ARROWS); p.send({ t: 'pickup', gid: one.id }); await until('picked up', () => inv.coins(ARROWS) === had + 1);
  Object.assign(P, { x: welcome.you?.pos?.x ?? P.x, z: welcome.you?.pos?.z ?? P.z });
  for (const o of lying(ARROWS)) ctx.db.worldObjects.remove(o.id);

  // a miss lies near it, 1 in 5 snaps, and a blast leaves nothing
  const calm = bear(0, 6); await awake(calm);
  for (let i = 0; i < 200 && !lying(ARROWS).length; i++) { calm.stuck = Array(ARROW.inCreature).fill({ shot: true }); await shoot(calm); }   // its own rolls: 1 in 5 or so misses
  assert.equal(lying(ARROWS).length, 1); assert.ok(lying(ARROWS)[0].data.lean);
  // L79: and it doesn't notice, as in single player. One that hits it does wake it
  calm.stuck = null; calm.aggro = false;
  assert.ok((await shoot(calm, 0.999)).miss); assert.ok(!calm.aggro, 'a miss wakes nobody');
  for (const o of lying(ARROWS).slice(1)) ctx.db.worldObjects.remove(o.id);
  assert.ok(!(await shoot(calm, 0.85, { aimed: true })).miss); assert.ok(calm.aggro, 'a hit does'); calm.stuck = null;
  assert.equal((await shoot(calm, 0.85, { aimed: true })).stuck, undefined); assert.equal(lying(ARROWS).length, 1);
  wear(BOW, BLAST);
  assert.equal((await shoot(calm, 0.3)).stuck, undefined); assert.equal(lying(BLAST).length, 0);
  // shot at nothing it lies where it came down; 100s of metres away it is lost
  wear(BOW, ARROWS); had = inv.coins(ARROWS);
  await say({ t: 'shoot', move: 'bowShot', x: P.x + 3, z: P.z + 2 }, 0.5); await until('it comes down', () => lying(ARROWS).length === 2);
  await say({ t: 'shoot', move: 'bowShot', x: P.x + 900, z: P.z }, 0.5); await until('used up', () => inv.coins(ARROWS) === had - 2);
  assert.equal(lying(ARROWS).length, 2);

  // the further it's drawn the harder it hits; the page's word counts only as far as there was time
  const soft = (await shoot(calm, 0.3, { power: 0 })).dmg, half = (await shoot(calm, 0.3, { power: 0.5 })).dmg, full = (await shoot(calm, 0.3, { power: 1 })).dmg;
  assert.ok(soft < half && half < full, `${soft} ${half} ${full}`); assert.ok(Math.abs(soft / full - 0.5) < 0.06, `${soft} ${full}`);

  // a shot you aim yourself hits what it meets, further off than the bow picks targets for you; one that isn't can miss
  const away = bear(0, 30); await awake(away);
  if (clearShot(ctx, session, away)) {
    wear(XBOW, BOLTS);
    await say(at(away)); await new Promise((r) => setTimeout(r, 150)); assert.equal(away.hp, 1e6);
    for (let i = 0; i < 15; i++) assert.ok(!(await shoot(away, undefined, { aimed: true })).miss);
    assert.ok(away.hp < 1e6);
  }

  // walls stop arrows, bolts and spears
  wear(BOW, ARROWS);
  const hidden = ctx.world.hidden; ctx.world.hidden = () => true; t.after(() => { ctx.world.hidden = hidden; });
  had = inv.coins(ARROWS); const hp = calm.hp;
  await say(at(calm, { aimed: true })); await until('a word', () => p.of('sys').some((m) => /in the way/.test(m.text)));
  assert.equal(calm.hp, hp); assert.equal(inv.coins(ARROWS), had);
  ctx.world.hidden = hidden;

  // small stones: 7 in 10 fall beside it, harder when wound up
  change(ctx, [session], () => { inv.L.equip = { weapon: STONE }; inv.give(STONE, 20); inv.changed(); });
  const near = bear(0, 3); await awake(near);
  await shoot(near, 0.6, { move: 'stoneThrow' }); await until('it falls', () => lying(STONE).length === 1);
  await shoot(near, 0.8, { move: 'stoneThrow' }); assert.equal(lying(STONE).length, 1);
  await say({ t: 'shoot', move: 'stoneThrow', x: P.x + 2, z: P.z + 2 }); await until('and one thrown at nothing', () => lying(STONE).length === 2);

  // up close: every cut, chop and thrust in the ranger's tables lands
  const foeNear = bear(0, 1.5); await awake(foeNear);
  for (const [kind, weapon] of [['spear', 2389], ['sword', 2376], ['axe', 2386], ['club', 2398]]) {
    change(ctx, [session], () => { inv.L.equip = { weapon }; inv.changed(); });
    const tries = () => JSON.stringify([inv.L.skills?.distance, inv.L.tries?.distance]), before = tries();
    for (const id of new Set(Object.values(ATTACK_PROFILES.paladin[kind]).flat(3).filter((m) => MOVES[m] && !MOVES[m].shot))) {
      Object.assign(foeNear, { x: P.x, z: P.z + 1.5 }); session.lastBlow = -1e9; p.got.length = 0;
      p.send({ t: 'attack', target: { nid: foeNear.nid }, kind: 'melee', move: id });
      assert.ok((await hitOn(foeNear)).dmg > 0, `${kind} ${id}`);
    }
    if (kind === 'spear') assert.notEqual(tries(), before, 'a thrust trains distance fighting');
  }
  C.remove(foeNear);

  // every spell on the ranger's wheel does something
  wear(BOW, ARROWS);
  for (const id of CLASS_WHEEL.paladin) {
    c.mana = 5000; c.hp = 50; session.magic = { cd: {}, group: {} }; session.buffs = {}; near.hp = 1e6; p.got.length = 0;
    const sp = SPELLS[id];
    p.send({ t: 'cast', spell: id, target: { nid: near.nid } });
    if (sp.group === 'attack') await until(id, () => near.hp < 1e6);
    else if (sp.group === 'healing') await until(id, () => c.hp > 60);
    else await until(id, () => p.of('buff').some((m) => m.kind === sp.buff.kind));
    assert.ok(c.mana < 5000 - sp.mana + 20, `${id} takes its mana`);
  }
});

test('F184: in single player the first 100 arrows wait until your backpack has room', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), code = page.slice(page.indexOf('function loadedAmmo(w) {'), page.indexOf('// venom arrows: poison on a creature'));
  let room = false; const L = { bag: [] }, had = {};
  const inv = { L, coins: (id) => had[id] || 0, bagIndex: (id) => L.bag.indexOf(id), give: (id, n) => { if (room) { L.bag.push(id); had[id] = n; } return room; }, changed() {}, ammoGiftText: () => '' };
  const load = new Function('inv', 'ammoKindOf', 'AMMO_BY_ID', 'ONLINE', 'hud', `${code}\nreturn loadedAmmo({});`), AMMO = new Map([[2544, { id: 2544, ammo: 'arrow' }]]);
  const shot = () => load(inv, () => 'arrow', AMMO, false, { toast() {} });
  assert.equal(shot(), null, 'no room'); assert.ok(!L.ammoGift.arrow, 'they still come later');
  room = true; assert.equal(shot().id, 2544); assert.equal(had[2544], 100);
  L.bag.length = 0; had[2544] = 0; assert.equal(shot(), null, 'only once');
});
