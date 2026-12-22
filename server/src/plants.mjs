// Gathering by hand on the server (S59): the plants you pull up (ferns, tall grass, reeds, dry bushes: fiber and thatch,
// view/editor-objects.js GATHER), the loose stones and small stones on beaches and open ground (view/pebbles.js), and the
// blueberry bushes (build.js berryAhead / pickBerries). In the game these go straight into your bag (main.js gatherPlant,
// the "Gather" prompt); online the bag is the server's, so the game asks with `pluck` and the server gives.
//
//   client `pluck {yaw}`   gather what's in front of you: a blueberry bush you face, else the plant or stone within 1.7 m
//   server `plants {down: [[x, z], ...], up: [...]}`   plants and stones in your area that are gathered, or back. They grow
//          back after 5 minutes (GATHER_REGROW), for everyone. Picked blueberry bushes go out in `nodes` as before.
//
// The stones are scattered from a seed made of the area's name, the same way the game does it, so both have the same ones.

import { change, inventoryOf } from './inventory.mjs';

export const REGROW = 300, REACH = 1.7, SLACK = 0.4;   // main.js GATHER_REGROW, nearGatherable
const seedA = (key) => [...key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7), seedB = (key) => [...key].reduce((a, c) => a * 29 + c.charCodeAt(0), 5);

const S = new WeakMap();   // ctx -> Map(area -> { list, down: Set })
function areaOf(ctx, key) {
  let M = S.get(ctx);
  if (!M) S.set(ctx, M = new Map());
  let A = M.get(key);
  if (A) return A;
  const a = ctx.world.areas.get(key);
  A = { list: (a && a.world.gatherables) || [], down: new Set() };
  M.set(key, A);
  return A;
}
/** the plant or stone you'd gather at P (main.js nearGatherable), or null */
export function gatherableAt(ctx, area, P, reach = REACH) {
  let best = null, bd = reach;
  for (const g of areaOf(ctx, area).list) {
    if (g.back) continue;
    const d = Math.hypot(g.x - P.x, g.z - P.z);
    if (d < bd && Math.abs(g.y - P.y) < 1.6) { bd = d; best = g; }
  }
  return best;
}
const spot = (g) => [Math.round(g.x * 100) / 100, Math.round(g.z * 100) / 100];
const tellArea = (ctx, area, m) => { for (const s of ctx.players.values()) if (s.area === area) s.send(m); };

function pluck(session, msg, ctx) {
  const say = (text, kind = 'info') => session.send({ t: 'sys', kind, text }), P = session.pos, c = session.character;
  if (!P || !c || session.dead || !(c.hp > 0)) return;
  const now = Date.now();
  if (now < (session.pluckAt || 0)) return;   // a few a second at most
  session.pluckAt = now + 250;
  const inv = inventoryOf(ctx, session), { itemById } = ctx.game['app/game/inventory.js'];
  // a blueberry bush you face (main.js interaction: berries before plants)
  let berries = 0;
  change(ctx, [session], () => { berries = ctx.buildings?.pickBerries?.(session.area, inv, P, msg.yaw) || 0; if (berries) inv.changed(); });
  if (berries) return say(`+${berries} blueberries`);
  const g = gatherableAt(ctx, session.area, P, REACH + SLACK);
  if (!g) return say('There is nothing here to gather.', 'warn');
  if (!inv.roomFor(g.give.map(([id, n]) => [id, n]))) return say('Your backpack is full.', 'warn');
  const got = [];
  change(ctx, [session], () => {
    for (const [id, n] of g.give) { inv.give(id, n); got.push(n + ' ' + itemById(id).name.toLowerCase()); }
    inv.changed();
  });
  g.back = now + REGROW * 1000;
  areaOf(ctx, session.area).down.add(g);
  tellArea(ctx, session.area, { t: 'plants', down: [spot(g)], up: [] });
  say(g.id === 'snowpile' ? 'You pack ' + got.join(', ').replace(/^(\d+) snowball$/, '$1 snowballs') + ' from the snow.' : 'You gather the ' + g.name + ': ' + got.join(', ') + '.');
}
export const messages = { pluck };

export function start(ctx) {
  // the stones: view/pebbles.js, with the game's seeds (main.js, where an area loads)
  const PB = ctx.game['app/view/pebbles.js'], group = { add() {}, remove() {} };
  for (const [key, a] of ctx.world.areas) {
    if (!PB || !a.world.terrain) continue;
    try { PB.scatterStones(a.world, group, seedA(key)); PB.scatterSmallStones(a.world, group, seedB(key)); } catch (e) { ctx.log.warn(`loose stones in ${key}: ${e.message}`); }
  }
  const show = (session) => {
    const A = areaOf(ctx, session.area), down = [...A.down].map(spot);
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
  }
}
