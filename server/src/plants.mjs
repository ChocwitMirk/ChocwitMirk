// Gathering by hand on the server (S59): the plants you pull up (ferns, tall grass, reeds, dry bushes: fiber and thatch,
// view/editor-objects.js GATHER), the loose stones and small stones on beaches and open ground (view/pebbles.js), and the
// blueberry bushes (build.js berryAhead / pickBerries). In the game these go straight into your bag (main.js gatherPlant,
// the "Gather" prompt); online the bag is the server's, so the game asks with `pluck` and the server gives.
//
//   client `pluck {yaw}`   gather what's in front of you: a blueberry bush you face, else the plant or stone within 1.7 m
//   server `plants {down: [[x, z], ...], up: [...]}`   plants and stones in your area that are gathered, or back. They grow
//          back after 5 minutes (GATHER_REGROW), for everyone. Picked blueberry bushes go out in `nodes` as before.
//
// Snow piles (S62, main.js scatterSnowPiles): little heaps on snowy ground that give 3 to 5 snowballs, gathered with the
// same `pluck`. Where the snow is comes from the painted ground (ground.mjs), as in the game.
// Wild mushrooms (view/wild-mushrooms.js) are gathered the same way.
//
// The stones are scattered from a seed made of the area's name, the same way the game does it, so both have the same ones.

// L216: the few plants with fiber on the Home Island, where everybody sews their first clothes, are each player's own, as the chests are
// (chests.mjs): there are four ferns, and friends who start together picked them away from under each other, so that nobody got a shirt.

import { change, inventoryOf } from './inventory.mjs';
import { CROSSING_Z } from './world/ways.mjs';

export const REGROW = 300, REACH = 1.7, SLACK = 0.4;   // main.js GATHER_REGROW, nearGatherable
const seedA = (key) => [...key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7), seedB = (key) => [...key].reduce((a, c) => a * 29 + c.charCodeAt(0), 5);

const FIBER = 90011;
const S = new WeakMap();   // ctx -> Map(area -> { list, down: Set, own: Map(character id -> Map(plant -> when it's back)) })
function areaOf(ctx, key) {
  let M = S.get(ctx);
  if (!M) S.set(ctx, M = new Map());
  let A = M.get(key);
  if (A) return A;
  const a = ctx.world.areas.get(key);
  A = { list: (a && a.world.gatherables) || [], down: new Set(), own: new Map() };
  M.set(key, A);
  return A;
}
const isOwn = (area, g) => area === 'island' && g.z < CROSSING_Z && g.give.some(([id]) => id === FIBER);
/** is it gathered, for the player with this character id? */
const isDown = (A, g, id) => !!g.back || !!A.own.get(id)?.has(g);
/** the plant or stone you'd gather at P facing yaw (main.js nearGatherable), or null. What you face comes first, then the nearest
 *  (M11). `at`: the spot of the one the game showed you; that one when it's there and within reach. `id`: whose hands */
export function gatherableAt(ctx, area, P, reach = REACH, yaw = null, at = null, id = null) {
  const A = areaOf(ctx, area), { list } = A;
  if (Array.isArray(at) && at.every(Number.isFinite)) {
    const g = list.find((q) => !isDown(A, q, id) && Math.abs(q.x - at[0]) < 0.05 && Math.abs(q.z - at[1]) < 0.05);
    if (g && Math.hypot(g.x - P.x, g.z - P.z) < reach && Math.abs(g.y - P.y) < 1.6) return g;
  }
  let best = null, bd = reach, front = false;
  for (const g of list) {
    if (isDown(A, g, id) || Math.abs(g.y - P.y) >= 1.6) continue;
    const d = Math.hypot(g.x - P.x, g.z - P.z);
    if (d >= reach) continue;
    let f = true;
    if (Number.isFinite(yaw)) { let a = Math.atan2(g.x - P.x, g.z - P.z) - yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); f = d < 0.35 || Math.abs(a) < 1.2; }
    if ((f && !front) || (f === front && d < bd)) { bd = d; best = g; front = f; }
  }
  return best;
}
const spot = (g) => [Math.round(g.x * 100) / 100, Math.round(g.z * 100) / 100];
const tellArea = (ctx, area, m) => { for (const s of ctx.players.values()) if (s.area === area) s.send(m); };

/** g goes into this player's bag and is gone for a while, for everyone (or for them alone: isOwn). Returns the words for what it gave, or null when it doesn't fit */
function take(ctx, session, g) {
  const inv = inventoryOf(ctx, session), { itemById } = ctx.game['app/game/inventory.js'];
  if (!inv.roomFor(g.give.map(([id, n]) => [id, n]))) return null;
  change(ctx, [session], () => { for (const [id, n] of g.give) inv.give(id, n); inv.changed(); });
  const A = areaOf(ctx, session.area), back = Date.now() + REGROW * 1000, gone = { t: 'plants', down: [spot(g)], up: [] };
  if (isOwn(session.area, g)) {
    const { id } = session.character;
    if (!A.own.has(id)) A.own.set(id, new Map());
    A.own.get(id).set(g, back);
    session.send(gone);
  } else {
    g.back = back;
    A.down.add(g);
    tellArea(ctx, session.area, gone);
  }
  return g.give.map(([id, n]) => n + ' ' + itemById(id).name.toLowerCase()).join(', ');
}
/** the scythe (main.js useScythe): the plants, not the stones, where inArc(x, z). Returns how many came along */
export function cutPlants(ctx, session, inArc) {
  const A = areaOf(ctx, session.area); let n = 0;
  for (const g of A.list) if (!isDown(A, g, session.character.id) && g.id !== 'stone' && Math.abs(g.y - session.pos.y) < 1.6 && inArc(g) && take(ctx, session, g)) n++;
  return n;
}

function pluck(session, msg, ctx) {
  const say = (text, kind = 'info') => session.send({ t: 'sys', kind, text }), P = session.pos, c = session.character;
  if (!P || !c || session.dead || !(c.hp > 0)) return;
  const now = Date.now();
  if (now < (session.pluckAt || 0)) return;   // a few a second at most
  session.pluckAt = now + 250;
  const inv = inventoryOf(ctx, session);
  // a blueberry bush you face (main.js interaction: berries before plants)
  let berries = 0;
  change(ctx, [session], () => { berries = ctx.buildings?.pickBerries?.(session.area, inv, P, msg.yaw, msg.at) || 0; if (berries > 0) inv.changed(); });
  if (berries < 0) return say(inv.fullText(), 'warn');
  if (berries) return say(`+${berries} blueberries`);
  const g = gatherableAt(ctx, session.area, P, REACH + SLACK, Number.isFinite(msg.yaw) ? msg.yaw : null, msg.at, c.id);
  if (!g) return say('There is nothing here to gather.', 'warn');
  const got = take(ctx, session, g);
  if (got === null) return say(inv.fullText(), 'warn');
  say(g.id === 'snowpile' ? 'You pack ' + got.replace(/^(\d+) snowball$/, '$1 snowballs') + ' from the snow.' : /^some /.test(g.name) ? 'You gather ' + g.name + '.' : 'You gather the ' + g.name + ': ' + got + '.');
}
export const messages = { pluck };

/** main.js scatterSnowPiles without the drawing: the same spots from the same seed, put in world.gatherables */
export function snowPiles(ctx, key, world, seed = 1) {
  const t = world.terrain; if (!t || !t.heights || !ctx.ground) return 0;
  let r = seed >>> 0; const R = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
  const size = (t.n - 1) * t.cs, CELLS = 7;
  let n = 0;
  world.gatherables = world.gatherables || [];
  for (let gz = 0; gz < size; gz += CELLS) for (let gx = 0; gx < size; gx += CELLS) {
    const x = t.x0 + gx + R() * CELLS, z = t.z0 + gz + R() * CELLS, roll = R(), a = R(), b = R();
    void a;
    if (roll > 0.22) continue;
    const h = world.terrainHeight(x, z);
    if (!Number.isFinite(h) || h < (t.waterLevel ?? -1000) + 0.3 || (world._tSlope || 0) > 0.4) continue;
    const mix = ctx.ground.mix(key, x, z); if (!mix || mix.snow < 0.6) continue;
    if (world.caves && world.caves.inBox && world.caves.inBox(x, z, 0.5) && world.caves.under && world.caves.under(x, h + 0.4, z)) continue;
    let clear = true;
    for (const bx of world.near(x, z)) if (!bx.late && x > bx.min[0] - 0.8 && x < bx.max[0] + 0.8 && z > bx.min[2] - 0.8 && z < bx.max[2] + 0.8 && bx.max[1] > h + 0.1) { clear = false; break; }
    if (!clear) continue;
    world.gatherables.push({ id: 'snowpile', name: 'snow pile', verb: 'Make snowballs', give: [[2111, 3 + Math.floor(b * 3)]], x, y: h, z, back: 0 });
    if (++n >= 400) return n;
  }
  return n;
}

/** the wild mushrooms: view/wild-mushrooms.js itself, with nothing to draw */
export function mushrooms(ctx, key, world) {
  const M = ctx.game['app/view/wild-mushrooms.js'], { itemById } = ctx.game['app/game/inventory.js'];
  if (!M || !ctx.ground) return 0;
  const lib = { make: (id) => ({ name: itemById(id).name, updateMatrixWorld() {}, traverse() {} }) };
  return M.scatterMushrooms(world, { add() {} }, [...key].reduce((a, c) => a * 37 + c.charCodeAt(0), 11), lib, (x, z) => ctx.ground.mix(key, x, z));
}

export function start(ctx) {
  // the stones: view/pebbles.js, with the game's seeds (main.js, where an area loads)
  const PB = ctx.game['app/view/pebbles.js'], group = { add() {}, remove() {} };
  for (const [key, a] of ctx.world.areas) {
    if (!PB || !a.world.terrain) continue;
    // the game scatters all this before the pack models' boxes are there (world/areas.mjs `late`)
    const boxes = a.world.boxes;
    a.world.boxes = boxes.filter((b) => !b.late); a.world._grid = null;
    try { PB.scatterStones(a.world, group, seedA(key)); PB.scatterSmallStones(a.world, group, seedB(key)); } catch (e) { ctx.log.warn(`loose stones in ${key}: ${e.message}`); }
    try { mushrooms(ctx, key, a.world); } catch (e) { ctx.log.warn(`wild mushrooms in ${key}: ${e.message}`); }
    try { snowPiles(ctx, key, a.world, seedA(key)); } catch (e) { ctx.log.warn(`snow piles in ${key}: ${e.message}`); }
    a.world.boxes = boxes; a.world._grid = null;
  }
  const show = (session) => {
    const A = areaOf(ctx, session.area), down = [...A.down, ...(A.own.get(session.character.id)?.keys() ?? [])].map(spot);
    if (down.length) session.send({ t: 'plants', down, up: [] });
  };
  ctx.on('player:enter', show);
  ctx.on('player:area', show);
}

let lastLook = 0;
export function tick(ctx) {
  const now = Date.now();
  if (now - lastLook < 1000) return;
  lastLook = now;
  for (const [area, A] of S.get(ctx) || []) {
    const up = [];
    for (const g of A.down) if (g.back <= now) { g.back = 0; A.down.delete(g); up.push(spot(g)); }
    if (up.length) tellArea(ctx, area, { t: 'plants', down: [], up });
    for (const [id, mine] of A.own) {
      const back = [...mine].filter(([, at]) => at <= now).map(([g]) => g), s = ctx.players.get(id);
      for (const g of back) mine.delete(g);
      if (!mine.size) A.own.delete(id);
      if (back.length && s?.area === area) s.send({ t: 'plants', down: [], up: back.map(spot) });
    }
  }
}
