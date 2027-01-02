// Farming (S38): digging plots, planting, watering, harvesting and breaking them up again.
// The rules are the game's own (CropWorld in app/game/crops-core.js), and so are the tools' tiers and enchantments
// (app/game/farm-tools.js). The client says which tool it swings and where it looks; the server works out the plots.
//
// A plot is a world_objects row of kind 'plot', owned by the character who dug it. It keeps moments (planted, wet until), not a
// countdown, so crops grow by the real clock, also while the server is off, and only changes made by players need saving.
//
// The watering can's level is `can` in the shared part of the character's inventory record, next to the chest.

import { change, inventoryOf, Refuse } from './inventory.mjs';
import { tooFast } from './chat.mjs';
import { soldBy } from './tools.mjs';
import { cutPlants } from './plants.mjs';

const ROW = 'plot';                // world_objects.kind
const REACH = 2.6;                 // metres to a plot you plant or harvest by hand
const LEVEL = 2;                   // metres up or down
const SEE = 90, UNSEE = 100;       // metres: plots appear and disappear
const RAIN_MS = 15 * 60000;        // no shower lasts this long
const RAIN_PLOTS = 500;            // plots the rain waters at a time, every 10 seconds
const PER_SECOND = 4;
const PER_AREA = 10000;
const LEFT_MS = 30 * 86400000;     // a plot nobody has touched for this long is plain ground again

const states = new WeakMap();      // ctx -> { crops: CropWorld, rows: Map plot -> row id }
const known = new WeakMap();       // session -> { sent: Map plot -> what was sent, left, at }
const knownBy = (session) => known.get(session) ?? known.set(session, { sent: new Map(), left: PER_SECOND, at: Date.now() }).get(session);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rowData = ({ row, owner, ...plot }) => plot;

/** yours, your party's, or left behind by a character that no longer exists */
const mayUse = (ctx, p, me) => p.owner === null || p.owner === me || !!ctx.party?.same(p.owner, me);

// ---------- one change, all or nothing

/** fn(act) may send actions to the game's rules and change the inventory. Every plot it touched is saved with the player, or all of it is undone. */
function farm(ctx, session, fn) {
  const { crops, rows } = states.get(ctx), { area } = session, plots = crops.plots(area), was = new Map(), now = Date.now();
  const { plotId } = ctx.game['app/game/crops-core.js'], ground = groundOf(ctx, session);
  const act = (a) => {
    for (const id of a.cells ?? [a.id ?? plotId(a.x, a.z)]) if (!was.has(id)) was.set(id, plots[id] && { ...plots[id] });
    return crops.act({ area, by: session.character.id, ...a }, now, ground);
  };
  const made = [], gone = [];
  try {
    const result = change(ctx, [session], () => { const r = fn(act, plots, now); inventoryOf(ctx, session).changed(); return { r }; }, (done) => {
      for (const [id, old] of was) {
        const p = plots[id], row = rows.get(id + area);
        if (p) delete p.left;
        if (p && !old) made.push([id, ctx.db.worldObjects.create({ area, kind: ROW, ownerId: p.owner, data: rowData(p) })]);
        else if (p) ctx.db.worldObjects.update(row, rowData(p));
        else if (old) { ctx.db.worldObjects.remove(row); gone.push(id); }
      }
      return done;
    });
    for (const [id, row] of made) rows.set(id + area, row);
    for (const id of gone) rows.delete(id + area);
    return result.r;
  } catch (e) {
    for (const [id, old] of was) if (old) plots[id] = old; else delete plots[id];
    throw e;
  }
}

/** what the game's rules ask about the land */
function groundOf(ctx, session) {
  const { world } = ctx.world.get(session.area);
  return {
    height: (x, z) => world.terrainHeight(x, z), water: (x, z) => world.waterAt?.(x, z) ?? null,
    zone: (x, z) => {
      if (Math.abs(world.terrainHeight(x, z) - session.pos.y) > LEVEL) return 'Stand on the ground you want to dig.';
      if (ctx.world.inSafeZone(session.area, x, z)) return "You can't farm in a safe zone. Go further from the town.";
      return ctx.buildings.noFarm(session.area, x, z, session.character.id);
    },
  };
}

// ---------- the tools

const own = (inv, ids) => ids.some((id) => inv.bagIndex(id) >= 0 || Object.values(inv.L.equip).includes(id));
function needTool(ctx, inv, what, name) {
  const { TOOLS } = ctx.game['app/game/crops-core.js'], ids = Object.keys(TOOLS).filter((id) => TOOLS[id] === what).map(Number);
  if (what === 'scythe') ids.push(ctx.game['app/game/farm-tools.js'].FARM_TOOLS.scythe.item);
  if (!own(inv, ids)) throw new Refuse(`You need a ${name}.${soldBy(name.split(' or ')[0])}`);
}
/** the spots an upgraded hoe or can works, as toolCells() in the game's main script */
function toolCells(ctx, inv, kind, { x, z }, yaw) {
  const FT = ctx.game['app/game/farm-tools.js'], fx = Math.sin(yaw), fz = Math.cos(yaw);
  return FT.areaCells(FT.toolState(inv.L, kind).t, FT.bonus(inv.L, kind, 'wide')).map(([f, s]) => ({ x: x + fx * (1.1 + f) + fz * s, z: z + fz * (1.1 + f) - fx * s }));
}

/** what the game's own tools say on the screen */
const note = (session, text) => session.send({ t: 'sys', kind: 'note', text });

function till(ctx, session, inv, { yaw }) {
  needTool(ctx, inv, 'hoe', 'hoe');
  const boost = ctx.game['app/game/farm-tools.js'].bonus(inv.L, 'hoe', 'fertile'), { crops } = states.get(ctx);
  if (Object.keys(crops.plots(session.area)).length >= PER_AREA) throw new Refuse('There is no room for more farm plots in this area. Farm in another one.');
  let dug = 0;
  farm(ctx, session, (act) => {
    let made = 0, why = null;
    for (const at of toolCells(ctx, inv, 'hoe', session.pos, yaw)) { const r = act({ type: 'till', ...at, boost }); if (r.ok) made++; else why ??= r.msg; }
    if (!made) throw new Refuse(why);
    dug = made;
  });
  if (dug > 1) note(session, `You dig ${dug} farm plots.`);
}

function water(ctx, session, inv, { yaw }) {
  needTool(ctx, inv, 'water', 'watering can');
  const FT = ctx.game['app/game/farm-tools.js'], { CAN_MAX, plotId } = ctx.game['app/game/crops-core.js'];
  const { world } = ctx.world.get(session.area), P = session.pos, ahead = (d) => ({ x: P.x + Math.sin(yaw) * d, z: P.z + Math.cos(yaw) * d });
  const max = FT.canCapacity(inv.L), wet = [1.2, 2, 0.6].map(ahead).some((a) => (world.waterAt?.(a.x, a.z, P.y + 0.5) ?? -Infinity) > world.terrainHeight(a.x, a.z) + 0.1);
  if (wet) {
    farm(ctx, session, () => { inv.data.can = max; });
    note(session, `You fill the ${FT.toolName(inv.L, 'can')} (${max} waterings).`);
    return;
  }
  const { n, hours } = farm(ctx, session, (act, plots) => {
    const can = Math.min(inv.data.can ?? CAN_MAX, max), a = ahead(1);
    if (!(can > 0)) throw new Refuse('The watering can is empty. Use it facing water to fill it.');
    // a basic can waters a small circle, an upgraded one its shape
    const shaped = FT.toolState(inv.L, 'can').t > 0 || FT.bonus(inv.L, 'can', 'wide') > 0;
    const cells = (shaped ? toolCells(ctx, inv, 'can', P, yaw).map((c) => plotId(c.x, c.z)) : Object.values(plots).filter((q) => flat(q, a) <= 1.25).map((q) => q.id))
      .filter((id) => plots[id] && Math.abs(world.terrainHeight(plots[id].x, plots[id].z) - P.y) < LEVEL);
    const extraMs = FT.bonus(inv.L, 'can', 'flowing') / 10 * 3600000, r = act({ type: 'water', ...a, cells, extraMs });
    if (!r.ok) throw new Refuse(r.msg);
    inv.data.can = can - 1;
    return { n: r.plots.length, hours: 6 + Math.round(extraMs / 3600000) };
  });
  note(session, `Watered ${n} plot${n > 1 ? 's' : ''} for ${hours} hours · can ${inv.data.can}/${max}`);
}

/** the plot a message names: close by, and yours to use */
function plotOf(ctx, session, id) {
  const plots = states.get(ctx).crops.plots(session.area), p = Object.hasOwn(plots, id) ? plots[id] : null, P = session.pos;
  if (!p) throw new Refuse('That plot is not there any more.');
  if (flat(p, P) > REACH || Math.abs(ctx.world.get(session.area).world.terrainHeight(p.x, p.z) - P.y) > LEVEL) throw new Refuse('Go closer first.');
  if (!mayUse(ctx, p, session.character.id)) throw new Refuse('That belongs to someone else.');
  return p;
}
const simple = (r) => { if (!r.ok) throw new Refuse(r.msg || 'There is nothing to do with that plot now.'); return r; };

function plant(ctx, session, inv, { id, item }) {
  plotOf(ctx, session, id);
  const i = inv.bagIndex(item);
  if (i < 0) throw new Refuse('You have none of that in your backpack.');
  const { plot } = farm(ctx, session, (act) => { const r = simple(act({ type: 'plant', id, item })); inv.takeOne(i); return r; });
  const { plantedText, MIXED_SEEDS } = ctx.game['app/game/crops-core.js'];
  note(session, plantedText(plot.crop, item === MIXED_SEEDS));
}
function harvest(ctx, session, inv, { id }) {
  plotOf(ctx, session, id);
  const r = farm(ctx, session, (act) => {
    const got = simple(act({ type: 'harvest', id }));
    if (!inv.give(got.give.id, got.give.n)) throw new Refuse('Make room in your backpack first.');
    return got;
  });
  const { countName } = ctx.game['app/game/inventory.js'];   // M41: "Harvested 1 grapes", "3 carrot"
  session.send({ t: 'sys', kind: 'loot', text: `Harvested ${countName(r.give.n, r.name)}.${r.regrows ? ` It will grow more ${countName(2, r.name).slice(2)}. Keep it watered.` : ''}` });
}
function clear(ctx, session, inv, { id }) {
  needTool(ctx, inv, 'pick', 'pick');
  plotOf(ctx, session, id);
  const { dug } = farm(ctx, session, (act) => simple(act({ type: 'clear', id })));
  note(session, dug ? `You dig up the ${dug}. The plot is free again.` : 'You break up the farm plot.');
}
/** the scythe: every ripe crop of yours within reach in front of you, as useScythe() in the game's main script */
function reap(ctx, session, inv, { yaw, swing }) {
  needTool(ctx, inv, 'scythe', 'scythe or sickle');
  const FT = ctx.game['app/game/farm-tools.js'], { advance, ripe } = ctx.game['app/game/crops-core.js'], { world } = ctx.world.get(session.area);
  const reach = FT.scytheReach(inv.L), plenty = FT.bonus(inv.L, 'scythe', 'plenty'), P = session.pos, me = session.character.id;
  const inArc = (p) => {
    const d = flat(p, P), a = Math.atan2(p.x - P.x, p.z - P.z) - yaw;
    return d <= reach && (d < 0.7 || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.25) && Math.abs(world.terrainHeight(p.x, p.z) - P.y) < LEVEL;
  };
  let crop = 0, full = false;
  const got = farm(ctx, session, (act, plots, now) => {
    const all = {};
    for (const p of Object.values(plots)) {
      if (!p.crop || !inArc(p) || !mayUse(ctx, p, me) || !ripe(advance(p, now))) continue;
      const before = { ...p }, r = act({ type: 'harvest', id: p.id }), n = r.give.n * (Math.random() < plenty ? 2 : 1);
      if (!inv.give(r.give.id, n)) { plots[p.id] = before; full = true; continue; }   // this one stays on the plant
      all[r.name] = (all[r.name] || 0) + n; crop++;
    }
    return all;
  });
  // grass and ferns too, but not when it's a blow with the scythe as a weapon
  const grass = swing ? 0 : cutPlants(ctx, session, inArc);
  if (!crop && !grass) throw new Refuse(full ? 'Make room in your backpack first.' : 'Nothing ripe or grassy within reach.');
  if (crop + grass > 1) note(session, `You cut ${[crop && `${crop} crop${crop > 1 ? 's' : ''}`, grass && `${grass} plant${grass > 1 ? 's' : ''}`].filter(Boolean).join(' and ')}.`);
  if (crop) session.send({ t: 'sys', kind: 'loot', text: `Harvested ${Object.entries(got).map(([name, n]) => ctx.game['app/game/inventory.js'].countName(n, name)).join(', ')}.` });
}

const dig = (ctx, session, inv, msg) => ctx.tools.dig(session, msg);   // tools.mjs
const OPS = { till, water, plant, harvest, clear, reap, mine: dig, pan: dig, milk: (ctx, session) => ctx.tools.milk(session), grave: (ctx, session, inv, msg) => ctx.tools.grave(session, msg) };   // tools.mjs
export const messages = {
  farm(session, msg, ctx) {
    const k = knownBy(session), now = Date.now();
    k.left = Math.min(PER_SECOND, k.left + Math.max(0, now - k.at) / 1000 * PER_SECOND);
    k.at = now;
    if (k.left < 1) return tooFast(session);
    k.left--;
    try {
      if (session.character.hp <= 0) throw new Refuse('You are dead.');
      OPS[msg.op](ctx, session, inventoryOf(ctx, session), msg);
      show(ctx, session);
    } catch (e) {
      if (!(e instanceof Refuse)) ctx.log.error(`${session.character.name}: "farm" failed and was undone`, e);
      session.send({ t: 'sys', kind: 'warn', text: e instanceof Refuse ? e.message : "That didn't work. Try again." });
    }
  },
};

// ---------- telling players what grows where

function show(ctx, session) {
  const { crops } = states.get(ctx), { sent } = knownBy(session), { advance } = ctx.game['app/game/crops-core.js'];
  const plots = crops.plots(session.area), P = session.pos, me = session.character.id, now = Date.now(), add = [], gone = [];
  if (knownBy(session).area !== session.area) { gone.push(...sent.keys()); sent.clear(); knownBy(session).area = session.area; }
  for (const id of sent.keys()) if (!Object.hasOwn(plots, id) || flat(plots[id], P) > UNSEE) { sent.delete(id); gone.push(id); }
  for (const p of Object.values(plots)) {
    const was = sent.get(p.id);
    if (was === undefined && flat(p, P) > SEE) continue;
    const mine = mayUse(ctx, p, me), is = `${p.crop}:${p.plantedAt}:${p.wetUntil}:${p.harvests}:${p.tilledAt}:${mine}`;   // growing by itself needs no message
    if (was === is) continue;
    sent.set(p.id, is);
    advance(p, now);
    add.push([p.id, p.x, p.z, p.crop, p.stage, Math.round(p.grownMs), Math.max(0, Math.round(p.wetUntil - now)), p.boost || 0, mine]);
  }
  for (let i = 0; i < Math.max(add.length, gone.length); i += 500) session.send({ t: 'plots', gone: gone.slice(i, i + 500), add: add.slice(i, i + 500) });
}

// ---------- the piece itself

const abandoned = (r) => Date.now() - (r.data.left ?? r.updatedAt) > LEFT_MS;
/** one area's abandoned plots go. Those who see them hear it from show(). */
function clearAbandoned(ctx, area) {
  const { crops, rows } = states.get(ctx), gone = ctx.db.worldObjects.forArea(area).filter((r) => r.kind === ROW && abandoned(r));
  if (!gone.length) return;
  ctx.db.transaction(() => { for (const r of gone) ctx.db.worldObjects.remove(r.id); });
  for (const { data: { id } } of gone) { delete crops.plots(area)[id]; rows.delete(id + area); }
  remember(ctx, area, gone);
}
/** M46: nobody was told that a field they had left for 30 days was plain ground again. Kept for its owner until they come in */
const GONE = 'farm.gone';
function remember(ctx, area, rows) {
  const list = ctx.db.kv.get(GONE, {}); let n = 0;
  for (const r of rows) if (r.ownerId != null) { const mine = list[r.ownerId] ||= {}; mine[area] = (mine[area] || 0) + 1; n++; }
  if (!n) return;
  ctx.db.kv.set(GONE, list); for (const s of ctx.players.values()) tellGone(ctx, s);
}
function tellGone(ctx, session) {
  const list = ctx.db.kv.get(GONE, {}), mine = list[session.character?.id]; if (!mine) return;
  delete list[session.character.id]; ctx.db.kv.set(GONE, list);
  const all = Object.entries(mine).map(([area, n]) => `${n} of your farm plots on ${ctx.world.get(area)?.name ?? 'an island'}`);
  const many = all.length > 1 || Object.values(mine)[0] > 1;
  session.send({ t: 'sys', kind: 'note', text: `Nobody has worked on ${all.join(' and ')} for 30 days, so ${many ? 'they are' : 'it is'} plain ground again. Dig and plant whenever you like.` });
}

export function start(ctx) {
  const { CropWorld, CROPS } = ctx.game['app/game/crops-core.js'], crops = new CropWorld(null), rows = new Map();
  states.set(ctx, { crops, rows });
  ctx.crops = { list: (area) => crops.list(area, Date.now()) };   // every plot in an area, grown to now (hq.mjs counts a player's crops)
  for (const area of ctx.world.areas.keys()) {
    const gone = [];
    for (const r of ctx.db.worldObjects.forArea(area)) {
      if (r.kind !== ROW) continue;
      if (abandoned(r)) { ctx.db.worldObjects.remove(r.id); gone.push(r); continue; }
      if (r.data.crop && !CROPS[r.data.crop]) Object.assign(r.data, { crop: 0, stage: 0, grownMs: 0 });   // a crop an update took away
      crops.plots(area)[r.data.id] = { ...r.data, owner: r.ownerId };
      rows.set(r.data.id + area, r.id);
    }
    if (gone.length) remember(ctx, area, gone);
  }
  ctx.on?.('player:enter', (session) => tellGone(ctx, session));
  if (rows.size) ctx.log.info(`farming: ${rows.size} plots`);
}

/** it rains by the world's clock (`time` in `welcome`), as the page draws it, and rain waters every plot (the page's updateWeather) */
function rain(ctx) {
  const { crops, rows } = states.get(ctx), { rainAt } = ctx.game['app/game/weather.js'], { WATER_MS, advance } = ctx.game['app/game/crops-core.js'], now = Date.now();
  if (rainAt(now / 1000) <= 0.3) return;
  ctx.db.transaction(() => {
    let n = 0;
    for (const area of ctx.world.areas.keys()) for (const p of Object.values(crops.plots(area))) {
      if (p.wetUntil >= now + WATER_MS - RAIN_MS) continue;          // once a shower is enough
      if (++n > RAIN_PLOTS) return;                                  // the rest the next time
      advance(p, now);
      p.wetUntil = now + WATER_MS;
      p.left ??= now;                                                // rain doesn't make an abandoned plot look used (LEFT_MS)
      ctx.db.worldObjects.update(rows.get(p.id + area), rowData(p));
    }
  });
}

export function tick(ctx) {   // once a second each, but not everyone in the same tick
  if (ctx.tick.n % 200 === 0) rain(ctx);
  if (ctx.tick.n % 1200 === 100) { const all = [...ctx.world.areas.keys()]; clearAbandoned(ctx, all[Math.floor(ctx.tick.n / 1200) % all.length]); }   // one area a minute
  for (const [id, session] of ctx.players) if ((ctx.tick.n + id) % 20 === 0) show(ctx, session);
}
