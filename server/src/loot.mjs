// Loot (S24): what a dead creature carries, who may take it and for how long, and taking it into the backpack.
// The rolls are rollLoot() from the game's main script, which can't load without a screen: test/loot.test.mjs fails if it changes.
//
// The body belongs to whoever killed the creature, and their party, for the first 10 seconds, as in Tibia, then to anyone. A body is known by the
// creature's nid. Bodies aren't saved: a restart brings the creatures back alive.

import { change, inventoryOf, Refuse } from './inventory.mjs';
import { tooFast } from './chat.mjs';

const OWN_MS = 10000;              // the killer's alone for this long
const LAST_MS = 90000;             // then the body is gone, whatever is left in it (30 s, plus 60 s for loot, in the game)
const RANGE = 2.2 + 2, HIGH = 3;    // metres from the edge of the body: LOOT_RANGE in the game, and 2 more, because each page lets a body slide
// on from the last blow: up to 1.7 metres from its place here (H13). With 0.5 more "Loot" was offered and refused, however often you pressed
const SEE = 40, UNSEE = 45;        // metres: who is told what a body holds
const DUST = 100;                  // metres: who is told that a body crumbles away (creatures are drawn up to about 70)
const PER_SECOND = 20;             // things a player can take

const all = new WeakMap();         // ctx -> Map area -> Map nid -> body { nid, creature, area, items, owner, freeAt, goneAt, v }
const known = new WeakMap();       // session -> { bodies: Map body -> version sent, left, at }
const bodiesIn = (ctx, area) => all.get(ctx)?.get(area) ?? new Map();
const knownBy = (session) => known.get(session) ?? known.set(session, { bodies: new Map(), left: PER_SECOND, at: 0 }).get(session);

/** what a creature of this kind has on it: [{ id, n }]. luck: the killer's skill tree bonus; rate: loot_rate in server.ini */
export function rollLoot(game, def, { luck = 0, rate = 1, random = Math.random } = {}) {
  const { itemById, GOLD_COIN } = game['app/game/inventory.js'], { RUNES } = game['app/data/runes.js'], out = [];
  for (const l of def?.loot || []) {
    const chance = l.chance || 0, rare = chance < 10000 && l.id !== GOLD_COIN;   // out of 100000
    if (random() * 100000 >= chance * (rare ? 1 + luck : 1) * rate) continue;
    const it = itemById(l.id);
    if (!it) continue;
    const rune = it.kind === 'rune' && RUNES.find((r) => r.item === l.id);
    out.push({ id: l.id, n: rune ? Math.max(1, rune.charges) : 1 + Math.floor(random() * (l.countmax || 1)) });
  }
  return out;
}

function died(ctx, creature, killer) {
  if (creature.loot || creature.friend || creature.pet || !creature.nid) return;   // never twice, and nothing on pets and summons
  const area = killer?.area ?? [...(ctx.creatures ?? [])].find(([, C]) => C.sim.list.includes(creature))?.[0];
  if (!area) return;
  const luck = killer ? inventoryOf(ctx, killer).perks.lootLuck || 0 : 0;
  creature.loot = rollLoot(ctx.game, creature.def, { luck, rate: ctx.config.world.loot_rate ?? 1 });   // while it has loot, the body stays
  ctx.emit('creature:loot', creature, killer, creature.loot);   // a piece may add to it (quests.mjs: the voyage rats' meat)
  if (!creature.loot.length) return;
  const areas = all.get(ctx), now = Date.now();
  if (!areas.has(area)) areas.set(area, new Map());
  areas.get(area).set(creature.nid, {
    nid: creature.nid, creature, area, v: 1, items: creature.loot.map((l, slot) => ({ slot, ...l })),
    owner: killer?.character.id ?? null, freeAt: killer ? now + OWN_MS : now, goneAt: now + LAST_MS,
  });
}
const mayTake = (ctx, body, session, now) => body.owner === session.character.id || now >= body.freeAt || !!ctx.party?.same(body.owner, session.character.id);
const away = (body, P) => Math.hypot(body.creature.x - P.x, body.creature.z - P.z);

function loot(session, msg, ctx) {
  const c = session.character, P = session.pos, now = Date.now(), body = bodiesIn(ctx, session.area).get(msg.corpse);
  if (c.hp <= 0) throw new Refuse('You are dead.');
  if (!body || now >= body.goneAt) throw new Refuse('There is nothing left to take.');
  if (away(body, P) - (body.creature.radius || 0.3) > RANGE || Math.abs(body.creature.y - P.y) > HIGH) throw new Refuse('Go closer to the body.');
  if (ctx.world.get(session.area).world.wallBetween(P, body.creature)) throw new Refuse('Something is in the way. Walk around to the body.');   // CM's rule; the game's own check
  if (!mayTake(ctx, body, session, now)) throw new Refuse(`That belongs to whoever killed it, for ${Math.ceil((body.freeAt - now) / 1000)} more seconds.`);
  const want = body.items.filter((l) => (msg.all || l.slot === msg.slot) && !l.gone?.());
  if (!want.length) throw new Refuse('That is gone. Someone else was faster.');
  const inv = inventoryOf(ctx, session);
  const got = change(ctx, [session], () => want.filter((l) => { const fits = inv.give(l.id, l.n); if (fits) l.taken?.(session); return fits; }));   // what doesn't fit stays in the body
  const news = got.length < want.length && inv.fullNews(body, now);   // M20: not at every body
  if (!got.length) { if (news) throw new Refuse(inv.fullText()); return; }
  body.items = body.items.filter((l) => !got.includes(l));
  body.v++;
  body.creature.loot = body.items;
  const { itemById, countName } = ctx.game['app/game/inventory.js'];
  const { COIN_VALUE } = ctx.game['app/game/inventory.js'], gold = got.reduce((sum, { id, n }) => sum + n * (COIN_VALUE[id] || 0), 0);
  // `from`: whose chest a raider took it from (raids.mjs)
  const names = got.map(({ id, n, from }) => countName(n, itemById(id).name) + (from && from.id !== session.character.id ? ` (stolen from ${from.name})` : ''));
  session.send({ t: 'sys', kind: 'loot', text: `You loot ${names.join(', ')}.${news ? ' Your backpack is full, so the rest is left.' + inv.coinHint() : ''}`, ...(gold && { gold }) });
}

export const messages = {
  loot(session, msg, ctx) {
    const k = knownBy(session), now = Date.now();
    k.left = Math.min(PER_SECOND, k.left + Math.max(0, now - k.at) / 1000 * PER_SECOND);
    k.at = now;
    if (k.left < 1) return tooFast(session);
    k.left--;
    try { loot(session, msg, ctx); } catch (e) {
      if (!(e instanceof Refuse)) ctx.log.error(`${session.character.name}: looting failed and was undone`, e);
      session.send({ t: 'sys', kind: 'warn', text: e instanceof Refuse ? e.message : "That didn't work. Try again." });
    }
  },
};

/** tell a player what they could take from the bodies around them, and when that's over */
function show(ctx, session, now) {
  const { bodies } = knownBy(session), here = bodiesIn(ctx, session.area), P = session.pos, r = (v) => Math.round(v * 100) / 100;
  const tell = (b, items) => session.send({ t: 'body', corpse: b.nid, x: r(b.creature.x), y: r(b.creature.y), z: r(b.creature.z), items: items.map((l) => [l.slot, l.id, l.n]) });
  for (const b of bodies.keys()) {
    if (b.area !== session.area) bodies.delete(b);               // another area may have a body with the same number
    else if (here.get(b.nid) !== b || away(b, P) > UNSEE) { bodies.delete(b); tell(b, []); }
  }
  for (const b of here.values()) {
    if (bodies.get(b) === b.v || !mayTake(ctx, b, session, now) || away(b, P) > (bodies.has(b) ? UNSEE : SEE)) continue;
    bodies.set(b, b.v);
    tell(b, b.items);
  }
}

/** the Disintegrate rune (main.js: creatures.crumble on the dead within r): bodies there turn to dust, with what's in them.
 *  Everyone near is told (`dust`), so that nobody goes on seeing them (L147). */
export function crumble(ctx, area, x, z, r) {
  const C = ctx.creatures && ctx.creatures.get(area), bodies = bodiesIn(ctx, area), gone = [];
  for (const o of C ? C.sim.list : []) if (o.dead && !o.dust && Math.hypot(o.x - x, o.z - z) < r) { o.dust = true; gone.push(o); }
  for (const b of bodies.values()) if (Math.hypot(b.creature.x - x, b.creature.z - z) < r) { b.items = []; if (!b.creature.dust) { b.creature.dust = true; gone.push(b.creature); } }
  dust(ctx, area, gone);
}
/** is there a body that crumble() would turn to dust? */
export function lies(ctx, area, x, z, r) {
  const near = (o) => !o.dust && Math.hypot(o.x - x, o.z - z) < r, C = ctx.creatures && ctx.creatures.get(area);
  return !!C?.sim.list.some((o) => o.dead && near(o)) || [...bodiesIn(ctx, area).values()].some((b) => near(b.creature));
}
/** these bodies crumble away, on every screen near them */
export function dust(ctx, area, bodies) {
  for (const s of ctx.players.values()) {
    const nids = s.area === area && s.pos ? bodies.filter((o) => o.nid && Math.hypot(o.x - s.pos.x, o.z - s.pos.z) < DUST).map((o) => o.nid) : [];
    if (nids.length) s.send({ t: 'dust', nids: nids.slice(0, 200) });
  }
}

export function start(ctx) {
  all.set(ctx, new Map());
  ctx.loot = { ...ctx.loot, crumble: (area, x, z, r) => crumble(ctx, area, x, z, r), lies: (area, x, z, r) => lies(ctx, area, x, z, r), dust: (area, bodies) => dust(ctx, area, bodies) };
  ctx.on('creature:death', (creature, killer) => died(ctx, creature, killer));
}
export function tick(ctx) {
  if (ctx.tick.n % 5 !== 2) return;   // four times a second, not in the tick the inventory uses
  const now = Date.now();
  for (const bodies of all.get(ctx).values()) for (const [nid, b] of bodies) if (!b.items.length || now >= b.goneAt) { b.creature.loot = []; bodies.delete(nid); }
  for (const session of ctx.players.values()) show(ctx, session, now);
}
