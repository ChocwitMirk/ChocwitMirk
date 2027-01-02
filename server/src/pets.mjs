// Pets, taming and mounts (S37). Small creatures worn down to red health are caught with a net; wolves, bears and sheep are
// tamed with food and can be ridden. A pet is a record in its owner's progress (inv.L.pets, as in the game: kind, experience,
// skill, health, orders), and while the owner is in an area also a creature there, run by the game's own _petThink.
// These rules are in the game's main script, which can't load without a screen: test/pets.test.mjs fails if they change there.
//
// For other pieces: ctx.pets.getOff(session)              a rider climbs down (does nothing to anyone else)
//                   ctx.pets.useShard(session, i, item)   using a soul shard from bag slot i, inside change()
//                   ctx.pets.ownerOf(session)             the owner record pets (and summons, S39) follow
//                   creature.owner.session                whose pet a creature is

import { lull, seen } from './late.mjs';
import { change, inventoryOf, Refuse } from './inventory.mjs';
import { tooFast } from './chat.mjs';
import { soldBy } from './tools.mjs';
import { reward, tell } from './combat.mjs';

/** the game's MOUNTS: speed times your own, food item ids (best first), how many feeds, wild: only while it's worn out */
export const MOUNTS = {
  'Wolf': { speed: 1.55, food: [2666, 2671], feeds: 3, wild: true },
  'Winter Wolf': { speed: 1.6, food: [2666, 2671], feeds: 3, wild: true },
  'Bear': { speed: 1.35, food: [2677, 2667, 2669, 7158, 7159], feeds: 4, wild: true },
  'Polar Bear': { speed: 1.4, food: [2667, 2669, 7158, 7159], feeds: 4, wild: true },
  'Sheep': { speed: 1.25, food: [2694, 2684, 2674], feeds: 2 },
  'Black Sheep': { speed: 1.5, food: [2694, 2684, 2674], feeds: 3 },
  'Horse': { speed: 1.9, food: [2684, 2674, 2694], feeds: 3 },
};
export const MOUNT = { red: 0.3, calm: 9, again: 20, reach: 2.6, ride: 3.4, forget: 180 };
export const PET = { maxLevel: 100, hpPerLevel: 5, skill0: 10, triesBase: 50, triesMul: 1.1, skillDmg: 0.04, levelDmg: 0.03, regen: 0.01, bodySecs: 600 };
export const NECRO = { base: 1000, perLevel: 200 };
export const CROSSING_Z = -235;        // the training net works on the Home Island, not past the water to the Hunting Island
export const homeIsland = (area, z) => area === 'island' && z < CROSSING_Z;   // starterShore() in the main script
const MOVES = ['follow', 'stay', 'wander', 'goto'], COMBAT = ['passive', 'flee', 'neutral', 'assist', 'aggressive'];
const GROUPS = ['', 'combat', 'mounts', 'farm', 'gather', 'guards', 'companions'], WANDER = [6, 10, 16];
const FLIGHT = 0.7, HOP_GAP = 3000;    // seconds of riding that may still be on its way when you get off; ms between two such allowances
const NET_REACH = 2.1, LAG = 1.2;      // metres: the net's longest swing, and slack for where things were when you acted
const HEAR = 40, FAR = 60;             // metres: pets hear your orders, and how far off you can send one
const NO_PETS = new Set(['underwater', 'arena']);
const PER_SECOND = 8;                  // things a player can do here

const owners = new WeakMap();          // session -> { session, here: Map pet id -> creature, speed, hurt, hits, ride, left, at }
const souls = new WeakMap();           // ctx -> bodies of dead pets: { rec, owner (character id), area, x, y, z, until }

const ownerOf = (session) => {
  let o = owners.get(session);
  if (!o) owners.set(session, o = { session, here: new Map(), speed: 0, was: null, hurt: null, hits: new Map(), ride: null, left: PER_SECOND, at: 0, checkAt: 0 });
  return o;
};
const say = (session, text, kind = 'note') => session.send({ t: 'sys', kind, text });
const low = (kind) => kind.toLowerCase();
const an = (word) => (/^[aeiou]/i.test(word) ? 'an ' : 'a ') + word;
const away = (session, r) => { const at = seen(session, r, Date.now() / 1000); return Math.hypot(at.x - session.pos.x, at.z - session.pos.z); };   // where you saw it (late.mjs)
const area = (ctx, session) => ctx.creatures?.get(session.area);

// ---------- the record of a pet

const petsOf = (inv) => (Array.isArray(inv.L.pets) ? inv.L.pets : (inv.L.pets = []));
const list = (inv, key) => (Array.isArray(inv.L[key]) ? inv.L[key] : (inv.L[key] = []));
const newRecord = (kind) => ({ id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), kind, exp: 0, skill: PET.skill0, tries: 0 });
/** its orders, filled in: follow you and fight back when bitten */
function orders(rec) {
  const C = (rec.cmd ||= {});
  if (!MOVES.includes(C.move)) C.move = 'follow';
  if (!COMBAT.includes(C.combat)) C.combat = 'neutral';
  if (!(C.dist >= 0 && C.dist <= 4)) C.dist = 1;
  if (!(C.wander > 0)) C.wander = 10;
  if (!GROUPS.includes(C.group)) C.group = '';
  C.ignore = !!C.ignore;
  if (C.move === 'goto' && !C.go) C.move = 'stay';
  return C;
}
const petLevel = (ctx, rec) => Math.min(PET.maxLevel, ctx.game['app/game/inventory.js'].levelFor(rec.exp || 0));
export const triesFor = (skill) => Math.round(PET.triesBase * Math.pow(PET.triesMul, skill - PET.skill0));
const title = (rec) => rec.name || rec.kind[0].toUpperCase() + rec.kind.slice(1).toLowerCase();
/** what a line calls it: the name its owner gave it, or "your wolf" (the page's rule) */
const word = (ctx, rec, first = false) => ctx.game['app/data/capture.js'].petWord(rec, first);
const waitsAt = (rec) => { const C = orders(rec); return C.move === 'stay' || C.move === 'wander' ? C.stay : C.move === 'goto' ? C.go : null; };
const isHere = (rec, key) => { const at = waitsAt(rec); return !at?.area || at.area === key; };

/** the record's level and skill on the creature: more health, harder bites */
function applyStats(ctx, r, rec, heal = false) {
  r.petRec = rec; orders(rec);
  const L = petLevel(ctx, rec);
  r.petLevel = L;
  r.maxHp = (r.def.health || r.maxHp || 20) + (L - 1) * PET.hpPerLevel;
  r.hp = heal || rec.hp == null ? r.maxHp : Math.max(1, Math.min(r.maxHp, rec.hp));
  rec.hp = r.hp;
  r.petMul = (1 + ((rec.skill || PET.skill0) - PET.skill0) * PET.skillDmg) * (1 + (L - 1) * PET.levelDmg);
  retag(r);
}
/** what players near it are told about it: a `pet` line whenever this changes (src/creatures.mjs sends it) */
function retag(r) {
  const { session, ride } = r.owner, rec = r.petRec;
  const foe = r.petTarget;
  r.foe = foe && !foe.dead && !foe.gone ? foe.nid : 0;
  r.tag = { t: 'pet', nid: r.nid, owner: session.character.id, id: rec.id, name: title(rec), level: r.petLevel, ride: ride?.r === r, ...(r.foe && { foe: r.foe }) };
}

// ---------- pets as creatures in the area

function join(ctx, o, r, rec, heal) {
  r.owner = o;
  o.here.set(rec.id, r);
  applyStats(ctx, r, rec, heal);
}
function leave(ctx, o, r) {
  if (o.ride?.r === r) getOff(ctx, o.session);
  if (!r.dead) r.petRec.hp = r.hp;
  o.here.delete(r.petRec.id);
  ctx.creatures.get(r.petArea)?.remove(r);
}
/** the pets that should be with this player come, the others go */
function gather(ctx, o) {
  const { session } = o, key = session.area, C = area(ctx, session);
  const mine = C && !NO_PETS.has(key) && !session.motion?.first ? petsOf(inventoryOf(ctx, session)).filter((rec) => isHere(rec, key)) : [];
  for (const [id, r] of [...o.here]) {
    const rec = mine.find((p) => p.id === id);
    if (!rec || r.petArea !== key) leave(ctx, o, r);
    else r.petRec = rec;                 // change() may have put back a copy of the records
  }
  if (session.dead) return;
  for (const [n, rec] of mine.entries()) {
    if (o.here.has(rec.id) || !ctx.game['app/data/monsters.js'].MONSTERS[rec.kind]) continue;
    const P = session.pos, a = P.yaw + Math.PI + (n - 1) * 0.6, C1 = orders(rec);
    const at = C1.move !== 'goto' && waitsAt(rec);   // one told to stay is still where you left it
    let spot = at ? { x: at.x, y: at.y, z: at.z } : { x: P.x + Math.sin(a) * 1.5, y: P.y, z: P.z + Math.cos(a) * 1.5 };
    if (!at && (ctx.world.blocked(key, spot.x, P.y, spot.z, {}) || Math.abs((ctx.world.heightAt(key, spot.x, spot.z, P.y + 0.3) ?? -1e3) - P.y) > 1)) spot = { x: P.x, y: P.y, z: P.z };
    const r = C.add(rec.kind, spot.x, spot.z, P.yaw, spot.y);
    r.petArea = key;
    C.sim.makePet(r, o);
    join(ctx, o, r, rec, false);
  }
}

// ---------- catching and taming

const room = (ctx, inv) => petsOf(inv).length < ctx.game['app/data/capture.js'].MAX_FOLLOWERS;
/** no room for another (petsFull in the main script says the same) */
function fullText(ctx, session, inv) {
  const G = ctx.game['app/data/capture.js'], L = petsOf(inv), away = L.filter((rec) => !isHere(rec, session.area)).length;
  return `You already have ${G.MAX_FOLLOWERS} pets${away ? ` (${away} waiting somewhere else)` : ''}. ${L.some((rec) => G.filledShardOf(rec.kind)) ? 'Put a small one in a soul shard, or let one go' : 'Let one go first'} (look at it and open its commands).${ctx.game['app/game/inventory.js'].restLine(inv.L.petsRest)}`;
}
const needRoom = (ctx, session, inv) => { if (!room(ctx, inv)) throw new Refuse(fullText(ctx, session, inv)); };
function keep(ctx, session, r, rec, C) {
  C.tame(r, ownerOf(session), ctx.tick.now / 1000);
  r.petArea = session.area;
  r.tame = null;
  join(ctx, ownerOf(session), r, rec, true);
}
/** the creature a player means, if it's wild, alive and close enough */
function wild(ctx, session, nid, reach) {
  const C = area(ctx, session), r = C?.byNid(nid), P = session.pos;
  if (!r || r.dead || r.friend || r.pet || r.gone || r.asleep) return {};
  if (away(session, r) - (r.radius || 0.25) > reach + LAG || Math.abs(r.y - P.y) > 2.5 || ctx.world.hidden(session.area, { x: P.x, y: P.y + 1, z: P.z }, { x: r.x, y: r.y + 0.5, z: r.z })) return {};
  return { C, r };
}

/** the net touched a creature */
function caught(ctx, session, msg) {
  const G = ctx.game['app/data/capture.js'], inv = inventoryOf(ctx, session), { r, C } = wild(ctx, session, msg.nid, NET_REACH);
  const training = msg.item === G.TRAINING_NET;
  if ((!training && msg.item !== G.NET) || inv.bagIndex(msg.item) < 0) throw new Refuse(`You need a net to catch a creature.${soldBy('net')}`);
  if (!r) return;                        // it got away
  const name = low(r.def.name), chk = G.catchCheck(r);
  if (chk.why === 'big') throw new Refuse(`The net bounces off the ${name}. Only small creatures fit in a net.`);
  if (chk.why === 'healthy') {
    const d = away(session, r) || 1;
    r.kx = ((r.x - session.pos.x) / d) * 1.2; r.kz = ((r.z - session.pos.z) / d) * 1.2; r.flinch = 0.5; r.aggro = true;
    throw new Refuse(`The ${name} is too lively! Wear it down to red health first (${Math.round((chk.f || 1) * 100)}% left).`);
  }
  if (!chk.ok) return;
  if (training && !homeIsland(session.area, session.pos.z)) throw new Refuse('The training net is too worn for these critters. It only works on the Home Island.');
  const shard = inv.bagIndex(G.SOUL_SHARD) >= 0;
  if (!shard) needRoom(ctx, session, inv);
  const rec = newRecord(chk.kind);
  let text = `Gotcha! You caught ${an(name)}.`;
  change(ctx, [session], () => {
    if (shard) {
      inv.takeOne(inv.bagIndex(G.SOUL_SHARD));
      list(inv, 'shardPets').push(rec);
      text += ` It is sealed in a soul shard${inv.giveOrStore(G.filledShardOf(chk.kind)) ? '' : ' (backpack full: the shard went to your chest)'}.`;
    } else {
      petsOf(inv).push(rec);
      text += ` It follows you now (${petsOf(inv).length}/${G.MAX_FOLLOWERS}). It is level 1.`;
    }
    if (!training) inv.L.netUses = (inv.L.netUses || 0) + 1;
    const left = training ? 0 : G.NET_CATCHES - inv.L.netUses;
    if (left <= 0) {
      inv.L.bag.splice(inv.bagIndex(msg.item), 1);
      if (!training) inv.L.netUses = 0;
    }
    text += left > 0 ? ` (net: ${left} catch${left === 1 ? '' : 'es'} left)` : training ? ' The training net tears apart!' : ' Your net breaks!';
    inv.changed();
  });
  if (shard) { C.tame(r, null, ctx.tick.now / 1000); C.remove(r); } else keep(ctx, session, r, rec, C);
  say(session, text);
}

const foodNames = (ctx, M) => {
  const n = [...new Set(M.food.map((id) => ctx.game['app/game/inventory.js'].itemById(id)?.name).filter(Boolean))];
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} or ${n.at(-1)}` : n[0];
};
const foodIn = (inv, M) => M.food.find((id) => inv.bagIndex(id) >= 0);
const wornOut = (C, r) => !!r.tame?.calm && r.stunUntil > C.sim.clock;

function feed(ctx, session, msg) {
  const { r, C } = wild(ctx, session, msg.nid, MOUNT.reach), M = r && MOUNTS[r.def.name], inv = inventoryOf(ctx, session);
  if (!r) throw new Refuse('Go closer to feed it.');
  const name = low(r.def.name), me = session.character.id;
  if (!M) throw new Refuse(`You can't tame ${an(name)}. Only animals you can ride are tamed with food.`);
  if (M.wild && !wornOut(C, r)) throw new Refuse(`The ${name} is too wild. Wear it down to red health first.`);
  needRoom(ctx, session, inv);
  const food = foodIn(inv, M);
  if (!food) throw new Refuse(`The ${name} wants ${foodNames(ctx, M)}. You have none with you.`);
  const T = (r.tame ||= { by: {}, t: 0 }), now = C.sim.clock, n = (T.by[me] || 0) + 1, done = n >= M.feeds, rec = done && newRecord(r.def.name);
  if (rec) orders(rec).group = 'mounts';
  change(ctx, [session], () => { inv.takeOne(inv.bagIndex(food)); if (rec) petsOf(inv).push(rec); inv.changed(); });
  T.by[me] = n; T.t = now;
  // it keeps still while it eats, and a worn-out one stays worn out a while longer
  if (M.wild) { C.sim.stun(r, MOUNT.calm); T.again = now + MOUNT.calm + MOUNT.again; }
  Object.assign(r, { goal: null, speed: 0, wait: Math.max(r.wait || 0, 2.5), aggro: false, pending: null, flee: 0, yaw: Math.atan2(session.pos.x - r.x, session.pos.z - r.z) });
  if (!done) return say(session, `The ${name} eats the ${ctx.game['app/game/inventory.js'].itemById(food).name} (${n}/${M.feeds}).`);
  keep(ctx, session, r, rec, C);
  return say(session, `You tamed ${an(name)}! It follows you now (${petsOf(inv).length}/${ctx.game['app/data/capture.js'].MAX_FOLLOWERS}). You can ride it (${Math.round(M.speed * 100 - 100)}% faster).`);
}
/** wild wolves and bears near players give up for a moment when they drop into red health */
function tire(ctx, C, sessions) {
  const now = C.sim.clock;
  for (const r of C.sim.list) {
    const M = MOUNTS[r.def?.name];
    if (!M || r.dead || r.friend || r.pet) continue;
    if (r.tame && now - r.tame.t > MOUNT.forget) r.tame = null;
    if (!M.wild || r.hp / (r.maxHp || 1) > MOUNT.red || r.stunUntil > now || r.tame?.again > now) continue;
    const near = sessions.filter((s) => away(s, r) < 16);
    if (!near.length) continue;
    const T = (r.tame ||= { by: {}, t: now });
    T.calm = true; T.again = now + MOUNT.calm + MOUNT.again; T.t = now;
    C.sim.stun(r, MOUNT.calm);
    r.aggro = false; r.pending = null; r.flee = 0;
    if (T.told > now - 30) continue;
    T.told = now;
    for (const s of near) {
      if (!ownerOf(s).hits.has(r)) continue;   // only who fights it
      const mine = inventoryOf(ctx, s), food = foodIn(mine, M), name = low(r.def.name);
      say(s, `The ${name} is worn out. ${!room(ctx, mine) ? fullText(ctx, s, mine) : food ? `Feed it ${ctx.game['app/game/inventory.js'].itemById(food).name} now to tame it (${T.by[s.character.id] || 0}/${M.feeds}).` : `Feed it ${foodNames(ctx, M)} to tame it. You have none with you.`}`);
    }
  }
}

// ---------- riding

const swims = (ctx, session) => {
  const { x, y, z } = session.pos, { world: w } = ctx.world.get(session.area);
  if (!w.inSwimZone(x, z)) return false;
  const wl = w.waterAt(x, z, y), ground = ctx.world.heightAt(session.area, x, z, y + 0.3);
  return wl !== undefined && y < wl + 0.1 && (ground === null || ground < wl - 1.2);
};
function myPet(o, nid) { for (const r of o.here.values()) if (r.nid === nid && !r.dead) return r; return null; }

function ride(ctx, session, msg) {
  const o = ownerOf(session), r = myPet(o, msg.nid), M = r && MOUNTS[r.def.name], P = session.pos;
  if (o.ride) { if (o.ride.r === r) return retag(r); throw new Refuse('Get off the one you are riding first.'); }
  if (!M) throw new Refuse("You can't ride that.");
  if (away(session, r) > MOUNT.ride + LAG || Math.abs(r.y - P.y) > 2.5) throw new Refuse('Go closer to climb on.');
  if (swims(ctx, session)) throw new Refuse("You can't climb on in the water. Go ashore first.");
  if (session.motion?.rideAt !== undefined) throw new Refuse("You can't climb on right now. Wait a second and try again.");
  o.ride = { r, motion: session.motion, y: P.y };
  Object.assign(r, { goal: null, petTarget: null, petSic: false, fleeFrom: null, fpending: null });
  // it stands under its rider wherever they go
  r.ridden = { get x() { return session.pos.x; }, get y() { return session.pos.y; }, get z() { return session.pos.z; }, get yaw() { return session.pos.yaw; }, get speed() { return o.speed / (M.speed * 0.9); } };
  session.swift = { mul: M.speed, until: Infinity };
  hop(session, 'hopOn', MOUNT.ride + LAG);   // climbing on moves you to its back
  retag(r);
}
/** metres you may have ahead of what your own legs earn, once in a while: climbing on and off over and over is no way to run faster */
function hop(session, key, metres) {
  const now = Date.now();
  if (!session.motion || now - (session[key] || 0) < HOP_GAP) return;
  session[key] = now;
  session.motion.budget = Math.max(session.motion.budget, metres);
}
function getOff(ctx, session) {
  const o = owners.get(session), R = o?.ride;
  if (!R) return;
  o.ride = null;
  hop(session, 'hopOff', (FLIGHT + (session.rtt || 0) + lull(session)) * session.swift.mul * (session.topSpeed || 0));   // moves already on their way
  session.swift = null;
  R.r.ridden = null; R.r.goal = null; R.r.speed = 0;
  retag(R.r);
}
/** what gets a rider off: the mount's death, their own, water, a ladder or a hole, a turtle or a cart, being put elsewhere */
function checkRide(ctx, o) {
  const R = o.ride, { session } = o;
  if (!R) return;
  const m = session.motion, fell = Math.abs(session.pos.y - R.y) > 2.5;
  R.y = session.pos.y;
  if (R.r.dead || R.r.gone || session.dead || fell || m !== R.motion || m?.rideAt !== undefined || R.r.petArea !== session.area) getOff(ctx, session);
  else if (swims(ctx, session)) { getOff(ctx, session); say(session, `${title(R.r.petRec)} won't swim with you on its back.`); }
}

// ---------- orders

/** "Recall all" also reaches the pets that wait in another area: they follow you again, and stand beside you at once */
function recall(ctx, session, group) {
  const inv = inventoryOf(ctx, session);
  let n = 0;
  for (const rec of petsOf(inv)) {
    const K = orders(rec);
    if (K.ignore || (group && K.group !== group) || isHere(rec, session.area)) continue;
    Object.assign(K, { move: 'follow', go: null, stay: null });
    n++;
  }
  if (!n) return;
  inv.changed();
  gather(ctx, ownerOf(session));
}
function command(ctx, session, msg) {
  const o = ownerOf(session), C = area(ctx, session), { val, order: what } = msg;
  if (what === 'recall') return recall(ctx, session, val);
  const mine = [...new Set(msg.nids)].map((nid) => myPet(o, nid)).filter((r) => r && away(session, r) < HEAR && !r.ridden);
  if (!mine.length) throw new Refuse('No pets of yours near enough to hear you.');
  const wrong = () => { throw new Refuse("A pet doesn't understand that."); };
  let foe = null;
  if (what === 'attack') {
    foe = C.byNid(msg.foe);
    if (!foe || foe.dead || foe.friend || foe.pet || foe.def?.flags?.attackable === 0 || away(session, foe) > FAR) throw new Refuse('Your pets see nothing to attack there. Aim at a creature close by.');
    foe.aggro = true;
  }
  if (what === 'goto' && Math.hypot(msg.x - session.pos.x, msg.z - session.pos.z) > FAR) throw new Refuse('That is too far away for your pets. Pick a spot closer to you.');
  if (what === 'combat' && !COMBAT.includes(val)) wrong();
  if (what === 'group' && !GROUPS.includes(val)) wrong();
  if (what === 'dist' && !(Number.isInteger(val) && val <= 4)) wrong();
  if (what === 'wanderSize' && !WANDER.includes(val)) wrong();
  if (what === 'name' && typeof val !== 'string') wrong();
  const r2 = (v) => Math.round(v * 100) / 100;
  mine.forEach((r, i) => {
    const K = orders(r.petRec), here = { x: r2(r.x), y: r2(r.y), z: r2(r.z), area: session.area };
    if (['follow', 'stay', 'wander', 'goto', 'attack'].includes(what)) r.recallUntil = 0;
    if (['follow', 'stay', 'wander', 'return'].includes(what)) K.go = null;
    if (what === 'follow') K.move = 'follow';
    else if (what === 'stay' || what === 'wander') { K.move = what; K.stay = here; r.goal = null; }
    else if (what === 'return') { K.move = 'follow'; r.recallUntil = C.sim.clock + 15; r.petTarget = r.fleeFrom = null; r.petSic = false; }
    else if (what === 'goto') {
      const a = i * 2.4, k = mine.length > 1 ? 0.9 + (r.radius || 0.3) : 0;   // a group spreads round the spot
      K.move = 'goto'; K.go = { x: r2(msg.x + Math.sin(a) * k), y: msg.y, z: r2(msg.z + Math.cos(a) * k), area: session.area };
      r.goStuck = 0; r.goLast = null;
    } else if (what === 'attack') { r.petTarget = foe; r.petSic = true; r.aggro = false; }
    else if (what === 'combat') { K.combat = val; if ((val === 'passive' || val === 'flee') && !r.petSic) r.petTarget = null; }
    else if (what === 'dist') K.dist = val;
    else if (what === 'wanderSize') K.wander = val;
    else if (what === 'group') K.group = val;
    else if (what === 'ignore') K.ignore = typeof val === 'boolean' ? val : !K.ignore;
    else if (what === 'name') {
      const name = val.replace(/[<>&"\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim();
      if (name) r.petRec.name = name; else delete r.petRec.name;
      retag(r);
    }
  });
  inventoryOf(ctx, session).changed();
}

// ---------- soul shards, and the necromancer who brings pets back

/** put a pet into an empty shard from the bag, inside change(); returns what to do once that's saved */
function intoShard(ctx, session, r) {
  const G = ctx.game['app/data/capture.js'], inv = inventoryOf(ctx, session), kind = r.petRec.kind, full = G.filledShardOf(kind), at = inv.bagIndex(G.SOUL_SHARD);
  if (at < 0) throw new Refuse(`You need an empty soul shard. ${G.SHARD_FROM}`);
  if (!full) throw new Refuse(`Only small creatures fit in a soul shard, not ${an(low(kind))}.`);
  const L = petsOf(inv), i = L.findIndex((p) => p.id === r.petRec.id);
  if (i < 0) throw new Refuse('That is not your pet.');
  r.petRec.hp = r.hp;
  L.splice(i, 1);
  list(inv, 'shardPets').push(r.petRec);
  inv.takeOne(at);
  inv.giveOrStore(full);
  inv.changed();
  return () => { leave(ctx, ownerOf(session), r); say(session, `${title(r.petRec)} goes into the soul shard.`); };
}
function useShard(ctx, session, i, it) {
  const G = ctx.game['app/data/capture.js'], inv = inventoryOf(ctx, session), o = ownerOf(session), P = session.pos;
  if (it.id === G.DEAD_SHARD) {
    const d = list(inv, 'deadShards')[0];
    throw new Refuse(`This shard holds the soul of ${d?.name ? '' : 'your fallen '}${d ? `${d.name || low(d.kind)} (level ${petLevel(ctx, d)})` : 'pet'}. Only a necromancer can bring it back to life.`);
  }
  const kind = G.kindInShard(it.id);
  if (kind) {                            // let it out; the empty shard comes back
    needRoom(ctx, session, inv);
    if (NO_PETS.has(session.area)) throw new Refuse('Not under the sea: it would drown. Let it out on land.');
    const S = list(inv, 'shardPets'), k = S.findIndex((r) => r.kind === kind), rec = k >= 0 ? S.splice(k, 1)[0] : newRecord(kind);
    Object.assign(orders(rec), { move: 'follow', go: null, stay: null });
    petsOf(inv).push(rec);
    inv.takeOne(i);
    inv.giveOrStore(G.SOUL_SHARD);
    inv.changed();
    return () => { gather(ctx, o); say(session, `${rec.name || `The ${low(kind)}`} (level ${petLevel(ctx, rec)}) bursts out of the soul shard and follows you.`); };
  }
  if (it.id !== G.SOUL_SHARD) throw new Refuse("That can't be used.");
  // by your dead pet's body it takes its soul
  const dist = (b) => Math.hypot(b.x - P.x, b.z - P.z), bodies = souls.get(ctx);
  const body = bodies.filter((b) => b.owner === session.character.id && b.area === session.area && dist(b) < 3 && Math.abs(b.y - P.y) < 2.5).sort((a, b) => dist(a) - dist(b))[0];
  if (body) {
    inv.takeOne(i);
    list(inv, 'deadShards').push(body.rec);
    noBody(inv, body.rec);
    inv.giveOrStore(G.DEAD_SHARD);
    inv.changed();
    return () => { bodies.splice(bodies.indexOf(body), 1); buried(ctx, body, true); say(session, `You seal ${word(ctx, body.rec)}'s soul in the soul shard. Only a necromancer can bring it back now.`); };
  }
  const near = [...o.here.values()].filter((r) => !r.dead && !r.ridden && away(session, r) <= 8)
    .sort((a, b) => !G.filledShardOf(a.petRec.kind) - !G.filledShardOf(b.petRec.kind) || away(session, a) - away(session, b))[0];   // the nearest that fits
  if (!near) throw new Refuse('An empty soul shard. Catch a small creature in red health with a net while you carry it, or use it near a creature that follows you to put it inside.');
  return intoShard(ctx, session, near);
}

/** Necromancer Mortis and Captain Seahorse's rat job, for npcs.mjs; runs inside change() */
function npcInfo(ctx, session, name, topic) {
  const inv = inventoryOf(ctx, session), G = ctx.game['app/data/capture.js'];
  if (name === 'Captain Seahorse' && (topic === 'netjob' || topic === 'netjob-yes')) {
    const r = G.netJob(inv.L, topic === 'netjob' ? 'ask' : 'accept');
    if (r.give && !inv.giveOrStore(r.give)) r.text += ' Your backpack is full, so I put it in your chest.';
    inv.changed();
    return r;
  }
  if (name !== 'Necromancer Mortis' || !/^necro-revive(-yes)?$/.test(topic)) return null;
  const D = list(inv, 'deadShards'), at = inv.bagIndex(G.DEAD_SHARD), rec = D[0], coins = (n) => n.toLocaleString('en-US');
  if (at < 0 || !rec) return { text: "You carry no fallen soul. Seal a dead pet's body in an empty soul shard first, before it crumbles. Then come back." };
  const kind = word(ctx, rec), price = NECRO.base + NECRO.perLevel * petLevel(ctx, rec), full = G.filledShardOf(rec.kind);
  if (topic === 'necro-revive') return { text: `${word(ctx, rec, true)}, level ${petLevel(ctx, rec)}. Its soul still clings to the shard. ${coins(price)} gold, and I pour it back into flesh. Shall I?`, ask: true };
  if (inv.gold < price) return { text: `${coins(price)} gold. You have ${coins(inv.gold)}. The dead are patient; I am not.` };
  if (!room(ctx, inv) && !full) return { text: `You already have ${G.MAX_FOLLOWERS} following you, and ${kind} is too big for a shard. Come back when there is room.${ctx.game['app/game/inventory.js'].restLine(inv.L.petsRest)}` };
  if (!inv.spendGold(price)) return { text: 'Your coins would not come out of that full backpack. Make some room in it first.' };
  inv.takeOne(inv.bagIndex(G.DEAD_SHARD));
  D.shift();
  rec.hp = null;
  Object.assign(orders(rec), { move: 'follow', go: null, stay: null });
  inv.changed();
  if (!room(ctx, inv)) {
    list(inv, 'shardPets').push(rec);
    inv.giveOrStore(full);
    return { text: `It is done. You already have ${G.MAX_FOLLOWERS} following you, so ${kind} wakes inside a soul shard. Let it out when there is room.` };
  }
  petsOf(inv).push(rec);                 // it stands beside you on the next check
  return { text: `It is done. ${word(ctx, rec, true)} breathes again, level ${petLevel(ctx, rec)} as it was. Keep it alive this time.` };
}

// ---------- fighting: what happens to pets in the simulation

function watch(ctx, key, C) {
  const { sim } = C;
  sim.onHitBy = (r, { by } = {}, x, z) => {
    if (by?.pet) (r.petHits ||= new Set()).add(by);
    else if (by?.character) { r.youHit = true; ownerOf(by).hits.set(r, sim.clock); if (r.raid) ctx.raids?.struck(by, r, x, z); }
  };
  sim.onDeath = (r, { by } = {}) => {
    if (r.pet && r.owner) return died(ctx, key, r);
    if (r.oneBlow && by?.character) tameTip(ctx, by, r);
    return learn(ctx, r, by);
  };
  const seen = (r, tgt, lost) => tell(ctx, (r.owner || tgt.owner).session, { t: 'hit', from: { nid: r.nid }, to: { nid: tgt.nid }, dmg: lost, kind: 'melee', ...(lost ? {} : { miss: true }) });
  sim.onPetHurt = (p, r, lost) => {
    if (!p.owner) return;
    if (r.nid) seen(r, p, lost);
    if (!(lost > 0) || p.dead || !p.petRec || p.hp / (p.maxHp || 1) >= 0.3 || sim.clock < (p.lowWarnT || 0)) return;
    p.lowWarnT = sim.clock + 8;
    say(p.owner.session, `${word(ctx, p.petRec, true)} is badly hurt!`, 'warn');
  };
  sim.onPetArrived = (r) => { if (r.owner) r.owner.news = true; };   // it was sent somewhere, and waits there now: its owner's game shows that
  sim.onFriendGone = (r) => { if (r.owner && !r.pet) say(r.owner.session, `Your ${low(r.def.name)} is gone.`); };   // a summon whose time is up
  sim.onFriendHit = (r, tgt, lost) => {
    if (!r.owner) return;
    seen(r, tgt, lost);
    const rec = r.petRec;
    if (!rec) return;   // a convinced or raised summon: it fights, but has no pet record to train
    rec.tries = (rec.tries || 0) + 1;
    r.owner.news = true;
    if (rec.tries >= triesFor(rec.skill || PET.skill0)) {
      rec.tries = 0; rec.skill = (rec.skill || PET.skill0) + 1; rec.hp = r.hp;
      applyStats(ctx, r, rec);
      say(r.owner.session, `${word(ctx, rec, true)} advanced to melee fighting ${rec.skill}.`);
    }
    if (!tgt.dead) return;
    tgt.byPet = true;   // your calling card counts only what you kill yourself
    try { reward(ctx, r.owner.session, tgt, { kills: [tgt] }); } catch (e) { ctx.log.error(`Paying for a kill by ${title(rec)} failed`, e); }
  };
}
/** F206: a pet that waited because three followed you already comes as soon as there is room */
function waiting(ctx, session) {
  const inv = inventoryOf(ctx, session);
  if (!inv.L.petsRest?.length || !room(ctx, inv)) return;
  const back = inv.petsBack();
  if (back.length) say(session, `There is room: ${ctx.game['app/game/inventory.js'].listOf(back)} ${back.length > 1 ? 'follow' : 'follows'} you again.`, 'note');
}
/** a pet dies: gone for good, unless its soul is taken in time */
function died(ctx, key, r) {
  const o = r.owner, { session } = o, rec = r.petRec, inv = inventoryOf(ctx, session), L = petsOf(inv), i = L.findIndex((p) => p.id === rec.id);
  if (o.ride?.r === r) getOff(ctx, session);
  rec.hp = 0;
  if (i >= 0) L.splice(i, 1);
  const lies = { rec, area: key, x: r.x, y: r.y, z: r.z, until: Date.now() + PET.bodySecs * 1000 };
  list(inv, 'petBodies').push(lies);     // saved with its owner, as in single player: the server may stop before the ten minutes are over (L260)
  o.here.delete(rec.id);
  const { sim } = ctx.creatures.get(key);
  sim.petsHere = sim.petsHere.filter((c) => c !== r);
  inv.changed();
  souls.get(ctx).push({ ...lies, nid: r.nid, owner: session.character.id });
  const shard = inv.bagIndex(ctx.game['app/data/capture.js'].SOUL_SHARD) >= 0;
  say(session, `${word(ctx, rec, true)} died. ${shard ? 'Use an empty soul shard by its body to keep its soul (10 minutes), then find Necromancer Mortis in the west of Kyra.' : `Only a soul shard used by its body (within 10 minutes) and a necromancer can bring it back. ${ctx.game['app/data/capture.js'].SHARD_FROM}`}`, 'warn');
}
/** its owner's save forgets a body whose soul was taken or that crumbled away */
function noBody(inv, rec) { const B = inv.L.petBodies, i = B ? B.findIndex((b) => b.rec?.id === rec.id) : -1; if (i >= 0) B.splice(i, 1); }
/** L260: bodies from before the server was started again lie there as before; those that crumbled meanwhile are gone */
function dugUp(ctx, session) {
  const inv = inventoryOf(ctx, session), S = souls.get(ctx), now = Date.now();
  for (const b of [...inv.L.petBodies || []]) {
    if (b.until > now) {
      const C = ctx.creatures.get(b.area);
      if (C && !S.some((q) => q.rec.id === b.rec.id)) S.push({ ...b, nid: C.newNid(), owner: session.character.id });
    } else if (!S.some((q) => q.rec.id === b.rec.id)) {   // (one that is still there crumbles in rest())
      noBody(inv, b.rec); inv.changed();
      say(session, `${word(ctx, b.rec, true)}'s body has crumbled away. Its soul is gone.`);
    }
  }
}
/** the body of a dead pet is gone: everyone there clears it away */
function buried(ctx, body, taken) {
  for (const s of ctx.players.values()) if (s.area === body.area) s.send({ t: 'soul', nid: body.nid, secs: 0, ...(taken && { taken }) });
}
/** whoever comes back to where their pet died (another area, a lost connection) sees its body again */
function mourn(ctx, session) {
  const o = ownerOf(session);
  if (o.mourned === session.area || session.motion?.first) return;
  o.mourned = session.area;
  dugUp(ctx, session);
  for (const b of souls.get(ctx)) {
    if (b.owner !== session.character.id || b.area !== session.area) continue;
    session.send({ t: 'soul', nid: b.nid, id: b.rec.id, kind: b.rec.kind, ...(b.rec.name && { name: b.rec.name }), x: b.x, y: b.y, z: b.z, secs: Math.max(1, Math.ceil((b.until - Date.now()) / 1000)) });
  }
}
/** L263: a good weapon goes past red health, so a wolf can't be tamed with it. Said once to each character (data.notices, as in quests.mjs) */
function tameTip(ctx, session, r) {
  const K = ctx.game['app/data/capture.js'], seen = session.character.data.notices ||= {};
  if (!MOUNTS[r.def?.name]?.wild || seen[K.TAME_TIP] || !inventoryOf(ctx, session).equipped('weapon')) return;
  seen[K.TAME_TIP] = Date.now();
  ctx.characters.saveSession(session, ctx);
  say(session, K.tameTip(r.def.name), 'note');
}
/** pets that hurt a creature get its experience when it dies: all of it for the one that killed it, half for others */
function learn(ctx, r, killer) {
  const xp = Math.round(r.def?.experience || 0);
  if (!r.petHits || !(xp > 0)) return;
  for (const p of r.petHits) {
    if (p.dead || p.gone || !p.owner) continue;
    const rec = p.petRec, before = petLevel(ctx, rec);
    if (before >= PET.maxLevel) continue;
    rec.exp = (rec.exp || 0) + (p === killer ? xp : Math.ceil(xp / 2));
    p.owner.news = true;
    const after = petLevel(ctx, rec);
    if (after <= before) continue;
    const part = p.hp / (p.maxHp || 1);
    rec.hp = p.hp;
    applyStats(ctx, p, rec);
    p.hp = rec.hp = Math.max(p.hp, Math.round(p.maxHp * part));
    say(p.owner.session, `${word(ctx, rec, true)} advanced to level ${after}${after >= PET.maxLevel ? ' (the highest)' : ''}. Health ${p.maxHp}.`);
  }
}

// ---------- plugging in

const acts = {
  catch: caught, feed, ride, order: command,
  off: (ctx, session) => getOff(ctx, session),
  shard(ctx, session, msg) {
    const r = myPet(ownerOf(session), msg.nid);
    if (r?.ridden) throw new Refuse('Get off it first.');
    if (!r || away(session, r) > 8) throw new Refuse('Go closer to your pet.');
    change(ctx, [session], () => intoShard(ctx, session, r))();
  },
  /** F193: you part with a pet for good */
  free(ctx, session, msg) {
    const o = ownerOf(session), r = myPet(o, msg.nid);
    if (r?.ridden) throw new Refuse('Get off it first.');
    if (!r || away(session, r) > HEAR) throw new Refuse('Go closer to your pet.');
    change(ctx, [session], () => {
      const inv = inventoryOf(ctx, session), L = petsOf(inv), i = L.findIndex((p) => p.id === r.petRec.id);
      if (i < 0) throw new Refuse('That is not your pet.');
      L.splice(i, 1);
      inv.changed();
    });
    leave(ctx, o, r);
    say(session, `${title(r.petRec)} goes back to the wild.`);
  },
};
export const messages = {
  pet(session, msg, ctx) {
    const o = ownerOf(session), now = Date.now();
    o.left = Math.min(PER_SECOND, o.left + Math.max(0, now - o.at) / 1000 * PER_SECOND);
    o.at = now;
    if (o.left < 1) return tooFast(session);
    o.left--;
    if (session.dead || !(session.character.hp > 0) || !area(ctx, session)) return;
    try { acts[msg.op](ctx, session, msg); } catch (e) {
      if (!(e instanceof Refuse)) ctx.log.error(`${session.character.name}: "pet ${msg.op}" failed`, e);
      say(session, e instanceof Refuse ? e.message : "That didn't work. Try again.", 'warn');
    }
  },
};

export function start(ctx) {
  souls.set(ctx, []);
  ctx.pets = { getOff: (session) => getOff(ctx, session), useShard: (session, i, it) => useShard(ctx, session, i, it), ownerOf };   // ownerOf: summons (spells.mjs) follow it too
  const others = ctx.npcInfo;   // a piece that started earlier (hq.mjs) answers its own topics
  ctx.npcInfo = (session, name, topic) => npcInfo(ctx, session, name, topic) ?? others?.(session, name, topic) ?? null;
  for (const [key, C] of ctx.creatures ?? []) watch(ctx, key, C);
  ctx.on('creature:hit', ({ creature, session, area: key }) => { const C = ctx.creatures.get(key); if (C) ownerOf(session).hurt = { by: creature, t: C.sim.clock }; });
  ctx.on('creature:death', (creature, killer) => {
    if (!killer) return;
    for (const s of ctx.questers?.(killer) ?? [killer]) {   // Q59: the party close by too
      const inv = inventoryOf(ctx, s), text = ctx.game['app/data/capture.js'].questKill(inv.L, creature.def?.name);
      if (text) say(s, text, 'note');
      inv.changed();
    }
  });
  const away1 = (session) => { const o = owners.get(session); if (o) { for (const r of [...o.here.values()]) leave(ctx, o, r); o.hits.clear(); o.hurt = null; } };
  // creatures you convinced or raised don't come along to another area, nor wait for you when you log out
  const dismiss = (session) => { const o = owners.get(session); if (o) for (const C of ctx.creatures?.values() ?? []) for (const r of C.all) if (r.friend && !r.pet && r.owner === o) { C.tame(r, null, ctx.tick.now / 1000); C.remove(r); } };
  ctx.on('player:area', (session) => { away1(session); dismiss(session); ownerOf(session).mourned = null; });
  ctx.on('player:leave', (session) => { away1(session); dismiss(session); });
  // M63: all classes share the same pets (P14), so they stay as they are, also the one you sit on: it threw you off before. gather() gives each its new record
  ctx.on('player:class', dismiss);
}

export function tick(ctx) {
  if (!ctx.creatures) return;
  const { dt, n } = ctx.tick, now = ctx.tick.now, by = new Map();
  for (const session of ctx.players.values()) {
    const o = ownerOf(session), P = session.pos, C = ctx.creatures.get(session.area);
    if (!C) continue;
    if (!by.has(C)) by.set(C, []);
    by.get(C).push(session);
    if (dt > 0) o.speed += ((o.was ? Math.min(20, Math.hypot(P.x - o.was.x, P.z - o.was.z) / dt) : 0) - o.speed) * Math.min(1, dt * 5);   // moves come unevenly
    o.was = P;
    for (const [r, t] of o.hits) if (r.dead || r.gone || C.sim.clock - t > 8) o.hits.delete(r);
    checkRide(ctx, o);
    for (const r of o.here.values()) if (!r.dead && r.foe !== (r.petTarget && !r.petTarget.dead && !r.petTarget.gone ? r.petTarget.nid : 0)) retag(r);   // whom it fights
    if (now < o.checkAt) continue;
    o.checkAt = now + 1000;
    waiting(ctx, session);
    gather(ctx, o);
    mourn(ctx, session);
  }
  if (n % 4 === 0) for (const [C, sessions] of by) tire(ctx, C, sessions);
  if (n % 40 === 0) rest(ctx);
}
/** every two seconds: unhurt pets heal, records keep their health, old bodies crumble */
function rest(ctx) {
  for (const session of ctx.players.values()) {
    const o = ownerOf(session), clock = area(ctx, session)?.sim.clock;
    for (const r of o.here.values()) {
      if (r.hp < r.maxHp && !(clock - (r.hurtT ?? -99) < 8)) r.hp = Math.min(r.maxHp, r.hp + Math.max(1, Math.round(r.maxHp * PET.regen)));
      if (r.petRec.hp !== r.hp) { r.petRec.hp = r.hp; o.news = true; }
    }
    if (o.news) { o.news = false; inventoryOf(ctx, session).changed(); }
  }
  const S = souls.get(ctx), now = Date.now();
  for (let i = S.length - 1; i >= 0; i--) {
    if (S[i].until > now) continue;
    const s = ctx.players.get(S[i].owner);
    if (s) { const inv = inventoryOf(ctx, s); noBody(inv, S[i].rec); inv.changed(); say(s, `${word(ctx, S[i].rec, true)}'s body crumbles away. Its soul is gone.`); }
    buried(ctx, S[i], false);
    S.splice(i, 1);
  }
}
