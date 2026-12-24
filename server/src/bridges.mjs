// The drawbridge toll on the server (S36 gap), as the game's main script has it since v0.7.296 (bridgeContext, updateBridges):
// a map's drawbridge (metadata.drawbridge: { cost, len, width, stay }) is up until someone pays its toll, then down for a
// while (stay seconds, 5 minutes unless the map says), then up again once nobody is standing on it.
//
// Online a bridge is shared: one player pays and it comes down for everyone in the area. Its deck is always in the server's
// world (world/areas.mjs), so a raised bridge is kept as a gap here: while it's up nobody can step onto it (players.mjs asks
// ctx.bridgeGap), though someone already on it can walk off.
//
// Messages: client `bridge {i}` pays the toll of bridge i (the map's order) within 5 m of either end; server `bridge {i, down}`
// says a bridge came down or went up, and on arriving in an area you get one for each bridge that is down.

import { change, inventoryOf } from './inventory.mjs';

const byArea = new Map();   // area -> [{ ...the map's drawbridge, i, until (down until; 0 up) }]

/** the drawbridges of an area, with when each is down until (0: up) */
export function bridgesOf(ctx, area) {
  let list = byArea.get(area);
  if (list) return list;
  const a = ctx.world.areas.get(area);
  list = ((a && a.meta && a.meta.drawbridges) || []).map((d, i) => ({ ...d, i, until: 0 }));
  byArea.set(area, list);
  return list;
}
/** main.js updateBridges: on the deck (along it and across it, near its height) */
export function onDeck(b, P) {
  const fx = Math.sin(b.facing), fz = Math.cos(b.facing), dx = P.x - b.x, dz = P.z - b.z, a = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx);
  return Math.abs(P.y - b.y - 0.3) < 1.5 && a > -0.5 && a < b.len + 0.5 && s < b.width / 2 + 0.6;
}
const ends = (b) => { const fx = Math.sin(b.facing), fz = Math.cos(b.facing); return [[b.x, b.z], [b.x + fx * b.len, b.z + fz * b.len]]; };
const tell = (ctx, area, b) => { for (const s of ctx.players.values()) if (s.area === area) s.send({ t: 'bridge', i: b.i, down: b.until > 0 }); };

/** a raised bridge's deck at this point (players.mjs refuses stepping onto one) */
export function bridgeGap(ctx, area, P) {
  // the deck itself, not its ends where you stand to pay: trim half a metre off each end
  return bridgesOf(ctx, area).some((b) => !b.until && onDeck({ ...b, x: b.x + Math.sin(b.facing) * 0.5, z: b.z + Math.cos(b.facing) * 0.5, len: b.len - 1 }, P));
}

function bridge(session, msg, ctx) {
  const say = (text, kind = 'info') => session.send({ t: 'sys', kind, text });
  const b = bridgesOf(ctx, session.area)[msg.i], P = session.pos;
  if (!b || !P || session.dead) return say('There is no drawbridge here. Stand at the end of one.', 'warn');
  if (b.until) return say('The drawbridge is already down. You can walk across.', 'warn');
  if (Math.abs(P.y - b.y) > 3 || !ends(b).some(([x, z]) => Math.hypot(P.x - x, P.z - z) < 5)) return say('There is no drawbridge here. Stand at the end of one.', 'warn');
  const inv = inventoryOf(ctx, session);
  if (inv.gold < b.cost) return say(`The bridge keeper wants ${b.cost} gold. You have ${inv.gold}.`, 'warn');
  let paid = false;
  change(ctx, [session], () => { paid = inv.spendGold(b.cost); });
  if (!paid) return say(`The bridge keeper wants ${b.cost} gold. You have ${inv.gold}.`, 'warn');
  b.until = Date.now() + b.stay * 1000;
  say(`You pay ${b.cost} gold. The drawbridge creaks down.`);
  tell(ctx, session.area, b);
}

export function start(ctx) {
  ctx.bridgeGap = (area, P) => bridgeGap(ctx, area, P);
  const show = (session) => { for (const b of bridgesOf(ctx, session.area)) if (b.until) session.send({ t: 'bridge', i: b.i, down: true }); };
  ctx.on('player:enter', show);
  ctx.on('player:area', show);
}
export const messages = { bridge };

export function tick(ctx) {
  const now = Date.now();
  for (const [area, list] of byArea) {
    for (const b of list) {
      if (!b.until || now < b.until) continue;
      if ([...ctx.players.values()].some((s) => s.area === area && s.pos && onDeck(b, s.pos))) continue;
      b.until = 0;
      tell(ctx, area, b);
    }
  }
}
