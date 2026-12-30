// Inventory and equipment (S30): moving, wearing, using, dropping and picking up items, and the items lying on the ground.
// The game's own Inventory class (app/game/inventory.js) does the work on session.character.data.inv, so the rules are the
// same as in single player. The client only says what it wants; it gets `invset` with what changed.
//
// For other pieces:
//   inventoryOf(ctx, session)          the game's Inventory of a player in the world. Change it only inside change()
//   change(ctx, sessions, fn, also?)   run fn (it may change those players' inventories) and save them, all or nothing.
//                                      also() can write other rows in the same save. Throw Refuse('why') in fn to undo it all.
//   undoWith(fn)                       inside a change(): fn puts back what isn't in a character, if none of it is saved after all
//   dropAt(ctx, area, item, n, pos)    put items on the ground, inside a change()'s `also`; returns what announces them
//   dropAll(ctx, area, lost, by, pos)  what a dead player lost, their backpack as one thing with everything in it
//   becomeClass(ctx, session, key)     another class, inside a change(); call classChanged(ctx, session) once that's saved
//   giveOrChest(ctx, inv, id, n)       into the backpack, or the chest when that's full, inside a change()
//   sendStats(ctx, session)            health, mana, level and so on to that player
//
// Everything that moves an item from one owner to another (dropping, picking up, trading, looting, paying) must go through
// change(), so a crash can never leave the item with both or with nobody.

import { tooFast } from './chat.mjs';
import { begun } from './late.mjs';
import { maxHp, maxMana, openInventory, playerLook, syncSession } from './characters.mjs';
import { isSpear, putWear } from './spears.mjs';
import { classOnly } from './swings.mjs';
import { douse, lightUp, noGood } from './lights.mjs';

export class Refuse extends Error {}

const REACH = 2.6;                 // metres: picking up, and opening a depot
const SEE = 60, UNSEE = 66;        // metres: items on the ground appear and disappear
const PER_AREA = 200;              // items lying in one area; past that the oldest crumbles away (DROP_CAP in the game)
const PER_HOUSE = 100;             // of those lying in one player's houses, the oldest this many never crumble and don't count (project chat, 2026-12-24)
const KIND = 'item';               // world_objects.kind
const PACK_DAYS = 7;               // game days a dropped backpack with things in it lasts (the game's main script)
const PER_SECOND = 12;             // inventory actions a player can do

const bags = new WeakMap();        // session -> { inv, sent (what their game has), dirty, allow, at, ready }
const grounds = new WeakMap();     // ctx -> Map area -> Map gid -> { gid, item, n, x, y, z }, and for a full backpack { inside: [[item, n]], until, by }

function bagOf(ctx, session) {
  let b = bags.get(session);
  if (!b) {
    const c = session.character;
    c.data.inv ||= {};
    ctx.game['app/game/inventory.js'].knowStrange(c.data.inv);   // things from a later version, after an update was taken back (L166)
    b = { sent: picture(c), voc: c.vocation, dirty: true, left: PER_SECOND, at: Date.now(), ready: 0, sees: new Set() };
    b.inv = openInventory(ctx, c.data.inv, c.vocation);
    b.inv.onChange = () => { b.dirty = true; };
    b.inv.canEquip = (it) => classOnly(c.vocation, it) || noGood(session.area, b.inv, it);
    b.inv.onTrim = (text) => session.send({ t: 'sys', kind: 'note', text });   // L242: a smaller pack was put on
    b.inv.onOverflow = (v) => session.send({ t: 'sys', kind: 'note', text: `Your backpack is full: ${v.toLocaleString('en-US')} gold in coins went to your chest.` });
    b.inv.onEquip = (slot) => { const lit = lightUp(ctx, session.area, b.inv, slot); if (lit) session.send({ t: 'sys', kind: 'note', text: `You light the ${lit.name.replace(/^lit /, '')}.` }); };
    bags.set(session, b);
  }
  return b;
}
export const inventoryOf = (ctx, session) => bagOf(ctx, session).inv;

// ---------- telling the player what changed

/** every field of the class's record and of the shared part (chest and so on), as text */
function picture(c) {
  const { legends, ...shared } = c.data.inv || {}, out = { mine: {}, shared: {} };
  for (const [k, v] of Object.entries(legends?.[c.vocation] || {})) out.mine[k] = JSON.stringify(v);
  for (const [k, v] of Object.entries(shared)) out.shared[k] = JSON.stringify(v);
  return out;
}
function differences(was, now) {
  const out = {};
  for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) if (was[k] !== now[k]) out[k] = now[k] === undefined ? null : JSON.parse(now[k]);
  return Object.keys(out).length ? out : null;
}
/** L202: the page shows it as one window (`joined`): as lines it was gone behind the note about fights before anybody had read it.
 *  Without news about sharing (a backpack that was too full) it's an ordinary note */
export function sayJoined(ctx, session, told) {
  ctx.game['app/game/inventory.js'].joinRows(told).forEach(([, text], i) => session.send({ t: 'sys', kind: 'note', text, ...(told.first && { joined: i ? true : told }) }));
}
function sendChanges(ctx, session) {
  const b = bagOf(ctx, session);
  tellClass(ctx, session);
  if (!b.dirty) return;
  b.dirty = false;
  const told = b.inv.joinTold();   // your classes share one backpack: what became of their things when they were joined (F206: pets too)
  if (told) sayJoined(ctx, session, told);
  const now = picture(session.character), mine = differences(b.sent.mine, now.mine), shared = differences(b.sent.shared, now.shared);
  b.sent = now;
  if (mine || shared) session.send({ t: 'invset', slots: { ...(mine && { mine }), ...(shared && { shared }) } });
  if (mine?.equip) {   // what they hold shows on them
    const m = { t: 'join', ...playerLook(session) };
    for (const s of ctx.players.values()) if (s.sees?.has(session)) s.send(m);
  }
}
export function sendStats(ctx, session) {
  const c = syncSession(session, ctx), inv = inventoryOf(ctx, session);
  tellClass(ctx, session);
  const b = bagOf(ctx, session);
  if (b.level !== c.level) {   // whoever sees them knows their level: who may fight whom goes by it
    if (b.level) { const m = { t: 'join', ...playerLook(session) }; for (const s of ctx.players.values()) if (s.sees?.has(session)) s.send(m); }
    b.level = c.level;
  }
  session.send({ t: 'stats', hp: c.hp, maxHp: maxHp(c, ctx), mana: c.mana, maxMana: maxMana(c, ctx), xp: c.xp, level: c.level, cap: inv.bagSize(), stamina: c.data.inv.stamina?.m ?? 0 });
}

// ---------- changing it safely

let undo = null;   // what to put back if the change() under way isn't saved: a list of functions, or null outside one
export function undoWith(fn) { undo?.push(fn); }
export function change(ctx, sessions, fn, also = null) {
  const outer = undo, mine = undo = [];
  const before = sessions.map((s) => ({ s, b: bagOf(ctx, s), c: s.character, inv: structuredClone(s.character.data.inv), hp: s.character.hp, mana: s.character.mana, rev: s.character.rev, seen: s.character.lastSeen, vocation: s.character.vocation, look: s.character.look, dresses: s.character.data.dresses }));
  const back = () => {
    for (const f of mine.reverse()) f();
    for (const o of before) {
      Object.assign(o.c, { hp: o.hp, mana: o.mana, rev: o.rev, lastSeen: o.seen, vocation: o.vocation, look: o.look });
      if (o.dresses) o.c.data.dresses = o.dresses; else delete o.c.data.dresses;
      o.c.data.inv = o.inv;
      o.b.inv.data = o.inv;
      o.b.inv.current = o.vocation;
      o.b.inv.joinTold();
      o.b.dirty = true;
      syncSession(o.s, ctx);
    }
  };
  try {
    const done = ctx.db.transaction(() => {
      const result = fn();
      const more = also ? also(result) : undefined;
      for (const s of sessions) inventoryOf(ctx, s).equipped('weapon');   // L203: small stones held for throwing are in the backpack: when the last are gone (put down, or thrown as another class) this empties the hand, as on the page
      ctx.db.characters.saveMany(sessions.map((s) => syncSession(s, ctx)));
      return also ? more : result;
    });
    outer?.push(back);   // one inside another: it's only saved once the outer one is
    return done;
  } catch (e) { back(); throw e; } finally { undo = outer; }
}

// ---------- classes: each has its own level, skills and worn gear (setOutfit in the game's main script)

/** The Oracle makes them a `key` (or they switch to one they have been, 'none' is the human: npcs.mjs), inside a change(). One they never played starts at level 8 with a first weapon; one
 *  they played carries on with its own level, skills and worn gear. The backpack, gold, pets and blessings come along (Inventory.shareThings), and the chest and the skill tree are shared. */
export function becomeClass(ctx, session, key) {
  const c = session.character, { inv } = bagOf(ctx, session), { expForLevel } = ctx.game['app/game/inventory.js'], start = expForLevel(ctx.game['app/data/vocations.js'].CLASS_START_LEVEL);
  const fresh = !inv.hasLegend(key), { dress } = c.look || {}, dresses = { ...c.data.dresses, ...(dress && { [c.vocation]: dress }) };
  c.vocation = key;
  inv.setLegend(key);
  if (key !== 'none' && !((inv.L.exp || 0) >= start)) inv.L.exp = start;
  if (fresh) ctx.game['app/data/oracle.js'].giveFirstWeapon(inv);
  inv.changed();
  if (dress) c.data.dresses = dresses;     // each class's outfit stays as it was worn; the hat goes along
  c.look = { ...c.look, outfit: key, ...(dress && { dress: { style: '', addons: [], colors: {}, ...dresses[key], hat: dress.hat } }) };
  syncSession(session, ctx);
  c.hp = fresh ? maxHp(c, ctx) : Math.min(c.hp, maxHp(c, ctx));
  c.mana = fresh ? maxMana(c, ctx) : Math.min(c.mana, maxMana(c, ctx));
  bagOf(ctx, session).fresh = fresh;
}
/** tell their game which class they are now, before anything else about it */
function tellClass(ctx, session) {
  const b = bagOf(ctx, session), c = session.character;
  if (b.voc === c.vocation) return;
  b.voc = c.vocation;
  b.sent = { ...b.sent, mine: picture(c).mine };
  session.send({ t: 'class', vocation: c.vocation, legend: c.data.inv.legends[c.vocation], look: c.look, fresh: !!b.fresh });
  const m = { t: 'join', ...playerLook(session) };
  for (const s of ctx.players.values()) if (s.sees?.has(session)) s.send(m);
}
/** after a becomeClass() was saved */
export function classChanged(ctx, session) {
  session.topLevel = null;     // how fast they may go (players.mjs)
  sendStats(ctx, session);
  sendChanges(ctx, session);
  ctx.emit('player:class', session);
}

/** Into the backpack (true), or the chest when that's full (false), inside a change(). Things that stack join their stack there,
 *  so a script that keeps making them can't fill the database. */
export const giveOrChest = (ctx, inv, id, n = 1) => inv.giveOrStore(id, n);
/** all n of it into the chest, joining its stack there */
export const toChest = (ctx, inv, id, n = 1) => inv.putAway(id, n);

// ---------- items on the ground

function groundOf(ctx, area) {
  let areas = grounds.get(ctx);
  if (!areas) grounds.set(ctx, areas = new Map());
  let g = areas.get(area);
  if (!g) {
    areas.set(area, g = new Map());
    for (const r of ctx.db.worldObjects.forArea(area)) if (r.kind === KIND) { const { unseen, ...it } = r.data; g.set(r.id, { gid: r.id, ...it }); }
    for (const it of g.values()) { const all = [[it.item, it.n], ...it.inside || []]; ctx.game['app/game/inventory.js'].knowStrange({ chest: all.map(([id]) => id), chestStack: Object.fromEntries(all.filter(([, n]) => n > 1)) }); }   // L166
  }
  return g;
}
const cm = (v) => Math.round(v * 100) / 100, lying = (item, n, { x, y, z }, more) => ({ item, n, x: cm(x), y: cm(y), z: cm(z), ...more });
/** the things in `g` that lie on a floor somebody built. Spent arrows and stones don't count */
function inHouses(ctx, area, g) {
  const safe = new Set(), of = new Map();
  if (ctx.buildings?.houseFloor) for (const [gid, it] of g) {
    const floor = !it.shot && ctx.buildings.houseFloor(area, it), n = floor ? of.get(floor.owner) || 0 : PER_HOUSE;
    if (n < PER_HOUSE) { of.set(floor.owner, n + 1); safe.add(gid); }
  }
  return safe;
}
/** Writes the row now and returns a function that makes it visible: call that once the change() has worked. */
export function dropAt(ctx, area, item, n, { x, y, z }, more = {}) {
  const data = lying(item, n, { x, y, z }, more), g = groundOf(ctx, area);
  // a Map keeps them oldest first; spent arrows and stones crumble before anything else, full backpacks only when there is nothing else.
  // Whoever drops things in a full area loses their own first (`who`, L65)
  const full = (gid) => { const it = g.get(gid); return it.inside ? 3 : it.shot ? 0 : more.who && it.who === more.who ? 1 : 2; };
  const safe = g.size >= PER_AREA ? inHouses(ctx, area, g) : null, loose = safe ? [...g.keys()].filter((gid) => !safe.has(gid)) : [];
  const old = loose.length >= PER_AREA ? loose.sort((a, b) => full(a) - full(b)).slice(0, loose.length - PER_AREA + 1) : [];
  for (const gid of old) ctx.db.worldObjects.remove(gid);
  const gid = ctx.db.worldObjects.create({ area, kind: KIND, data });
  return () => { for (const k of old) g.delete(k); g.set(gid, { gid, ...data }); return gid; };
}
/** Pieces of a house are gone (build.mjs, `b` is the area's Build): what lay on them falls to what is under it, or it would hang in the air
 *  where nobody can pick it up (L83) */
export function floorGone(ctx, area, gone, b) {
  const g = groundOf(ctx, area), falls = [];
  for (const it of g.values()) { const to = b.layOn(gone, it) && b.thingLands(it); if (to) falls.push({ ...it, x: cm(to.x), y: cm(to.y), z: cm(to.z) }); }
  if (falls.length) ctx.db.transaction(() => { for (const { gid, ...data } of falls) ctx.db.worldObjects.update(gid, data); });
  for (const it of falls) g.set(it.gid, it);   // a new object, so everyone hears about it again
}
/** Written down as lying there, but nobody sees it until the server starts again: for something the server only knows in its head,
 *  which a crash would lose. Returns the row's id; take the row away when the thing is somewhere else. */
export function dropUnseen(ctx, area, item, n, at, more = {}) {
  groundOf(ctx, area);   // read before the row is there, so it doesn't show
  return ctx.db.worldObjects.create({ area, kind: KIND, data: { ...lying(item, n, at, more), unseen: 1 } });
}
/** What someone lost by dying, at the spot where they fell, as dropAt: the backpack with everything from it still inside, and what
 *  they wore beside it. lost: deathLosses' items, by: their name. */
export function dropAll(ctx, area, lost, by, at) {
  const { DAY_SECS } = ctx.game['app/view/sky.js'], pack = lost.find((it) => it.pack), inside = pack ? lost.filter((it) => !it.pack && !it.worn).map((it) => [it.id, it.n]) : [];
  const shows = lost.filter((it) => it !== pack && (!pack || it.worn)).map((it) => dropAt(ctx, area, it.id, it.n, at));
  if (pack) shows.push(dropAt(ctx, area, pack.id, 1, at, inside.length ? { inside, until: Date.now() + PACK_DAYS * DAY_SECS * 1000, by } : {}));
  return () => shows.forEach((f) => f());
}
/** the spot in front of a player where something can be put down, or null */
function inFront(ctx, session) {
  const { x, y, z, yaw } = session.pos, area = session.area;
  const to = { x: x + 1.1 * Math.sin(yaw), z: z + 1.1 * Math.cos(yaw) }, h = ctx.world.heightAt(area, to.x, to.z, y + 0.6);
  if (h === null || Math.abs(h - y) > 1.2 || ctx.world.blocked(area, to.x, h, to.z, { r: 0.2, step: 0.15, head: 0.9 })) return null;
  return ctx.world.hidden(area, { x, y: y + 1, z }, { ...to, y: h + 0.5 }) ? null : { ...to, y: h };
}
function showGround(ctx, session) {
  const { sees } = bagOf(ctx, session), g = groundOf(ctx, session.area), P = session.pos, add = [], gone = [], packs = [], leans = [];
  for (const it of sees) if (g.get(it.gid) !== it || Math.hypot(it.x - P.x, it.z - P.z) > UNSEE) { sees.delete(it); gone.push(it.gid); }
  for (const it of g.values()) if (!sees.has(it) && Math.hypot(it.x - P.x, it.z - P.z) <= SEE) { sees.add(it); add.push([it.gid, it.item, it.n, it.x, it.y, it.z]); if (it.inside) packs.push([it.gid, it.inside.length, it.by]); if (it.lean) leans.push([it.gid, ...it.lean]); }
  if (add.length || gone.length) session.send({ t: 'items', add, gone, ...(packs.length && { packs }), ...(leans.length && { leans }) });
}

// ---------- the depot chest

const depots = new WeakMap();      // world -> [{ x, z }]
const DEPOT_ITEMS = new Set([1732, 1733, 1734, 1735, 2589, 2590, 2591, 2592, 2594]);
/** as depotsOf() in the game's main script: depot chests on the map, and lockers. An area with none has one where you arrive.
 *  The Home Island's is its stash chest. */
function depotsOf(ctx, area) {
  const a = ctx.world.get(area);
  let list = depots.get(a.world);
  if (!list) {
    const M = a.meta || {};
    list = [...(M.depots || []).map((p) => ({ x: p.x, z: p.z })), ...(M.props || []).filter((p) => /locker|depot/i.test(String(p[3] || '')))
      .map((p) => ({ x: p[0], z: p[1] })), ...(M.itemProps || []).filter((p) => DEPOT_ITEMS.has(p.id)).map((p) => ({ x: p.position[0], z: p.position[2] }))];
    // the stash chest on the Home Island, by the campfire (placeHomeLandmarks in the game's main script)
    if (area === 'island' && a.world.plan) list.push(ctx.world.standSpot(area, a.world.plan.coop.x + 3.6, a.world.plan.coop.z + 7.8));
    if (!list.length) list.push(ctx.world.spawnPoint(area));
    depots.set(a.world, list);
  }
  return list;
}
function needChest(ctx, session) {
  if (ctx.homeChest?.(session, REACH)) return;   // your house chest on Settler's Isle (hq.mjs)
  if (!depotsOf(ctx, session.area).some((d) => Math.hypot(d.x - session.pos.x, d.z - session.pos.z) < REACH)) throw new Refuse('Your chest only opens at a depot. Go closer to one.');
}

// ---------- what a player can do. Each gets the inventory and the place { box, i, key }, and may throw Refuse.

const ok = (why) => { if (why) throw new Refuse(why); };   // the game's functions answer with a reason, or null

function equip(ctx, session, inv, i, slot) {
  const { isHundreds, itemById } = ctx.game['app/game/inventory.js'], id = inv.L.bag[i], it = itemById(id);
  if ((slot === 'safe' || slot === 'safe2') && isHundreds(id)) throw new Refuse("Coins, arrows and stones don't go in the safe pocket. Put one single thing there.");
  // stones held for throwing never left the backpack; taking the mark away first keeps the game from adding one
  const held = it.slot && slot !== 'safe' && slot !== 'safe2' && inv.L.equip[it.slot];
  if (held && isHundreds(held)) delete inv.L.equip[it.slot];
  ok(inv.equipToSlot(i, slot ?? it.slot ?? 'none'));
}
function use(ctx, session, inv, i) {
  const { itemById } = ctx.game['app/game/inventory.js'], it = itemById(inv.L.bag[i]), c = session.character, b = bagOf(ctx, session), now = Date.now(), from = begun(session, now / 1000, b.ready / 1000) * 1000;
  const roll = ([min, max]) => Math.round(min + Math.random() * (max - min));
  if (!it.kind) return equip(ctx, session, inv, i, it.slot);
  if (it.kind === 'ammo') {
    const a = ctx.game['app/data/ammo.js'].AMMO_BY_ID.get(it.id);
    (inv.L.ammoPick ||= {})[a.ammo] = a.id;
    inv.changed();
    return undefined;
  }
  if (it.kind === 'potion') {
    if (from > now) throw new Refuse("That was too soon after the last one. Wait a second and try again.");
    const as = { monk: 'knight', necromancer: 'sorcerer' }[c.vocation] || c.vocation;
    if (it.voc && !it.voc.includes(as)) throw new Refuse(`This potion can only be drunk by ${it.voc.map((v) => (ctx.game['app/game/inventory.js'].LEGENDS.find((l) => l.key === v)?.name || v) + 's').join(' and ')}.`);
    if (it.level && inv.level < it.level) throw new Refuse(`This potion can only be drunk from level ${it.level}.`);
    inv.takeOne(i);
    if (it.heal) c.hp = Math.min(maxHp(c, ctx), c.hp + roll(it.heal));
    if (it.mana) c.mana = Math.min(maxMana(c, ctx), c.mana + Math.round(roll(it.mana) * (1 + (inv.perks.manaPotion || 0))));
    return () => { b.ready = from + 1000; sendStats(ctx, session); if (it.cure) ctx.emit('player:cure', session); };
  }
  if (it.kind === 'food') {
    if (from > now) throw new Refuse("That was too soon after the last one. Wait a second and try again.");
    if (!inv.eatFood(it)) throw new Refuse('You are full. Eat again later.');
    inv.takeOne(i);
    return () => { b.ready = from + 600; };
  }
  if (it.kind === 'shard' && ctx.pets) return ctx.pets.useShard(session, i, it);   // soul shards (S37)
  throw new Refuse(`The ${it.name} can't be used online yet.`);
}
/** Take `count` from bag slot i (all of that slot without a count). Returns how many. */
function takeOut(ctx, inv, i, count) {
  const have = inv.slotCount(i), n = Math.min(count ?? have, have);
  if (n >= have) inv.dropFromBag(i);
  else for (let k = 0; k < n; k++) inv.takeOne(i);
  return n;
}

// ---------- a whole backpack (dropPack and takePack in the game's main script)

const say = (session, text) => session.send({ t: 'sys', kind: 'info', text }), things = (n) => `${n} thing${n === 1 ? '' : 's'}`;

function dropPack(ctx, session, inv, id) {
  const { itemById, isHundreds } = ctx.game['app/game/inventory.js'], { DAY_SECS } = ctx.game['app/view/sky.js'], { L } = inv, { x, y, z } = session.pos;
  const at = inFront(ctx, session) || { x, y, z };   // no room ahead: at your feet
  const inside = change(ctx, [session], () => {
    const all = L.bag.map((item, i) => [item, inv.slotCount(i)]);
    L.bag = []; L.stack = {}; delete L.equip.pack;
    for (const [slot, item] of Object.entries(L.equip)) if (isHundreds(item)) delete L.equip[slot];   // held for throwing, but they were in the backpack
    inv.changed();
    return all;
  }, (all) => {
    const show = dropAt(ctx, session.area, id, 1, at, all.length ? { inside: all, until: Date.now() + PACK_DAYS * DAY_SECS * 1000, by: session.character.name } : {});
    return () => { show(); return all; };
  })();
  say(session, `You put down your ${itemById(id).name}${inside.length ? ` with ${things(inside.length)} in it` : ''}.`);
}
function takePack(ctx, session, inv, it) {
  const { name } = ctx.game['app/game/inventory.js'].itemById(it.item), g = groundOf(ctx, session.area), wore = !inv.L.equip.pack;
  let left = [], kept = true;
  const show = change(ctx, [session], () => {
    if (wore) inv.L.equip.pack = it.item;
    left = it.inside.filter(([id, n]) => !inv.give(id, n));
    if (!wore && !left.length) kept = inv.give(it.item, 1);
    inv.changed();
  }, () => {
    const still = !wore && left.length;
    if (!(still ? ctx.db.worldObjects.update(it.gid, { item: it.item, n: 1, x: it.x, y: it.y, z: it.z, until: it.until, by: it.by, inside: left }) : ctx.db.worldObjects.remove(it.gid))) throw new Refuse('That is gone. Someone else was faster.');
    if (still) return () => { g.set(it.gid, { ...it, inside: left }); };   // a new object, so everyone hears about it again
    const loose = wore ? left.map(([id, n]) => dropAt(ctx, session.area, id, n, it)) : kept ? [] : [dropAt(ctx, session.area, it.item, 1, it)];
    return () => { g.delete(it.gid); for (const put of loose) put(); };
  });
  show();
  if (wore) say(session, `You put on the ${name}.${left.length ? ` ${things(left.length)} didn't fit and lie${left.length === 1 ? 's' : ''} on the ground.` : ''}`);
  else if (left.length) say(session, `${left.length < it.inside.length ? 'You take what fits.' : 'Your backpack is full.'} ${things(left.length)} still in the ${name}.`);
  else say(session, `You empty the ${name} into your own backpack${kept ? ' and take it too' : ''}.`);
}
/** backpacks that have lain there too long crumble */
function crumble(ctx) {
  const now = Date.now();
  for (const [area, g] of grounds.get(ctx) || []) {
    const old = [...g.values()].filter((it) => it.until < now);
    if (!old.length) continue;
    const safe = inHouses(ctx, area, g);
    for (const it of old) if (!safe.has(it.gid)) { ctx.db.worldObjects.remove(it.gid); g.delete(it.gid); }
  }
}

function act(session, msg, ctx) {
  if (session.character.hp <= 0) throw new Refuse('You are dead.');
  const inv = inventoryOf(ctx, session), { SLOTS } = ctx.game['app/game/inventory.js'];
  const [box, rest] = msg.from.split(':'), i = Number(rest), [toBox, toKey] = (msg.to || '').split(':');
  const slotOk = (k) => { if (!SLOTS.some((s) => s.key === k)) throw new Refuse('There is no such slot.'); return k; };
  const id = box === 'bag' ? inv.L.bag[i] : box === 'chest' ? inv.data.chest[i] : inv.L.equip[slotOk(rest)];
  // the game may have asked before it heard of the last change: never act on another item than the one it means
  if (id === undefined || id !== msg.item || !ctx.game['app/game/inventory.js'].itemById(id)) { bagOf(ctx, session).dirty = true; throw new Refuse('That item is not there any more.'); }

  // L166: put away and taken out like anything else, but whoever put it down or used it up would have lost it
  if (ctx.game['app/game/inventory.js'].itemById(id).strange && msg.op !== 'move' && msg.op !== 'unequip') throw new Refuse('This is from a newer version of the game. Keep it: when that version is back, you can use it again.');

  const what = msg.op === 'move' ? `${box}>${toBox}` : `${msg.op}:${box}`;
  if (what === 'drop:bag') {
    const at = inFront(ctx, session);
    if (!at) throw new Refuse('There is no room in front of you to drop this. Turn to a free spot.');
    let thing = ctx.game['app/game/inventory.js'].itemById(id).name;
    change(ctx, [session], () => takeOut(ctx, inv, i, msg.count), (n) => { if (n > 1) thing = `${n} × ${thing}`; return dropAt(ctx, session.area, id, n, at, { who: session.character.id }); })();
    // M35: there is no trade window. A friend beside you reads what you put down for them
    const tell = (to, text) => to.send({ t: 'sys', kind: 'note', text }), { x, z } = session.pos;
    tell(session, `You put down ${thing}.`);
    for (const s of ctx.players.values()) if (s !== session && s.area === session.area && ctx.party?.same(s.character.id, session.character.id) && Math.hypot(s.pos.x - x, s.pos.z - z) < 10) tell(s, `${session.character.name} puts down ${thing}.`);
    return;
  }
  if (what === 'drop:slot' && rest === 'pack') { dropPack(ctx, session, inv, id); return; }
  const doIt = {
    'equip:bag': () => equip(ctx, session, inv, i),
    'bag>slot': () => equip(ctx, session, inv, i, slotOk(toKey)),
    'unequip:slot': () => ok(inv.unequip(rest)),
    'slot>bag': () => ok(inv.unequip(rest)),
    'bag>chest': () => { needChest(ctx, session); inv.toChest(i); },
    'chest>bag': () => { needChest(ctx, session); ok(inv.fromChest(i)); },
    'use:bag': () => use(ctx, session, inv, i),
  }[what];
  if (!doIt) throw new Refuse("That can't be done.");
  const after = change(ctx, [session], doIt);
  if (typeof after === 'function') after();
}

function pickup(session, msg, ctx) {
  if (session.character.hp <= 0) throw new Refuse('You are dead.');
  const g = groundOf(ctx, session.area), it = g.get(msg.gid), P = session.pos;
  if (!it) throw new Refuse('That is gone. Someone else was faster.');
  if (Math.hypot(it.x - P.x, it.z - P.z) > REACH || Math.abs(it.y - P.y) > 2 || ctx.world.hidden(session.area, { x: P.x, y: P.y + 1, z: P.z }, { x: it.x, y: it.y + 0.5, z: it.z })) throw new Refuse('Go closer to pick that up.');
  const inv = inventoryOf(ctx, session);
  if (it.inside) { takePack(ctx, session, inv, it); return; }
  change(ctx, [session], () => { 
    if (!inv.give(it.item, it.n)) throw new Refuse(inv.fullText());
    if (!isSpear(ctx.game['app/game/inventory.js'].itemById(it.item))) return;
    // a thrown spear keeps its throws, and goes straight back in an empty hand (main.js takeWorldItem)
    putWear(inv.L, it.item, it.wear);
    const at = inv.bagIndex(it.item);
    if (!inv.L.equip.weapon && at >= 0) inv.equipFromBag(at);
    inv.changed();
  }, () => {
    if (!ctx.db.worldObjects.remove(it.gid)) throw new Refuse('That is gone. Someone else was faster.');
  });
  g.delete(it.gid);
}

/** the limit on how often, the answer to a Refuse, and the news to the player */
const guarded = (fn) => (session, msg, ctx) => {
  const b = bagOf(ctx, session), now = Date.now();
  b.left = Math.min(PER_SECOND, b.left + Math.max(0, now - b.at) / 1000 * PER_SECOND);
  b.at = now;
  if (b.left < 1) return tooFast(session);
  b.left--;
  try { fn(session, msg, ctx); } catch (e) {
    if (!(e instanceof Refuse)) ctx.log.error(`${session.character.name}: "${msg.t}" failed and was undone`, e);
    session.send({ t: 'sys', kind: 'warn', text: e instanceof Refuse ? e.message : "That didn't work. Try again." });
  }
  sendChanges(ctx, session);
};
export const messages = { inv: guarded(act), pickup: guarded(pickup) };

export function start(ctx) {
  ctx.on('player:area', (session) => {
    if (session.area !== 'underwater') return;
    const text = change(ctx, [session], () => douse(ctx, inventoryOf(ctx, session)));
    if (text) session.send({ t: 'sys', kind: 'note', text });
  });
  ctx.on('player:enter', (session) => { bagOf(ctx, session); sendChanges(ctx, session); sendStats(ctx, session); });
}
export const NEWS_EVERY = 5;     // ticks: four times a second they are told what changed without their asking (tools/lost-line.mjs waits for it)
export function tick(ctx) {
  if (ctx.tick.n % NEWS_EVERY) return;
  if (ctx.tick.n % 100 === 0) crumble(ctx);
  for (const session of ctx.players.values()) { sendChanges(ctx, session); showGround(ctx, session); }
}
