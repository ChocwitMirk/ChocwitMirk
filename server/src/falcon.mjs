// The golden falcon (S50): using it flies you to your bed, or home when you have none. It isn't given to anybody (Tim, 2026-12-26: "should not be a free item");
// who had one before keeps it.
// The rules are the game's own (useFalcon() and falconHome() in its main script): not in a fight, not on a mount, not under the
// sea, and 60 seconds between flights. Being hit, or a fight with another player, also counts as a fight for 10 seconds.

import { change, inventoryOf } from './inventory.mjs';
import { place } from './players.mjs';

const FALCON = 40300;
const REST_S = 60, FOE = 15, FIGHT_S = 10;
const PER_SECOND_MS = 1000;

const bitten = new WeakMap();   // session -> when a creature last hit them (ms)
const asked = new WeakMap();    // session -> their last try (ms)
const warn = (session, text) => session.send({ t: 'sys', kind: 'warn', text });

/** where the falcon takes them: { area, pos, name } */
function home(ctx, session, inv) {
  const W = ctx.world, me = session.character.id;
  let bed = null;
  for (const area of W.areas.keys()) {
    if (area === 'rookgaard' || (area === 'island' && inv.data.leftTutorial)) continue;   // L251: no way back there: no ship sails to the old Mainland, nor home once you have left (bedLeft in the page)
    const b = ctx.buildings?.bed(area, me);
    if (b && !b.dead && (!bed || (b.home || 0) - (bed.b.home || 0) || b.id - bed.b.id) > 0) bed = { area, b };   // the one built or slept in last
  }
  if (bed) {
    const { x, y = 0, z, kind } = bed.b;
    return { area: bed.area, pos: { ...W.standSpot(bed.area, x + 1.1, z, { y: y + 0.1, allowRoof: true }), yaw: 0 }, name: kind === 'sleepbag' ? 'your sleeping bag' : 'your bed' };
  }
  const left = inv.data.leftTutorial, last = inv.data.lastSpot?.area === 'newisland' ? 'newisland' : 'lootalulu';
  const area = [inv.L.homeQuest?.step >= 5 && 'homestead', left && last, W.startArea].find((a) => a && W.has(a));
  return { area, pos: W.spawnPoint(area), name: W.get(area).name };
}

function falcon(session, msg, ctx) {
  const c = session.character, now = Date.now(), P = session.pos;
  if (!P || session.dead || !(c.hp > 0) || now - (asked.get(session) ?? 0) < PER_SECOND_MS) return;
  asked.set(session, now);
  const inv = inventoryOf(ctx, session);
  if (inv.bagIndex(FALCON) < 0) return warn(session, 'You have no golden falcon in your backpack.');
  if (ctx.pets?.ownerOf(session).ride) return warn(session, 'Get down first: the falcon carries only you.');
  if (session.area === 'arena' || session.area === 'underwater') return warn(session, "The falcon can't reach you here.");
  if (now - Math.max(bitten.get(session) ?? 0, session.foughtAt ?? 0) < FIGHT_S * 1000) return warn(session, "The falcon won't come while you are fighting.");
  if (ctx.pvp?.barred?.(session)) return warn(session, "The falcon won't come while safe houses are shut to you: you attacked or killed a player.");   // it would carry them past the door
  const foe = ctx.creatures?.get(session.area)?.all.find((r) => !r.dead && !r.friend && !r.pet && (r.aggro || r.def?.flags?.hostile) && Math.abs(r.y - P.y) < 5 && Math.hypot(r.x - P.x, r.z - P.z) < FOE);
  if (foe) return warn(session, `The falcon won't come with ${/^[aeiou]/i.test(foe.def.name) ? 'an' : 'a'} ${foe.def.name.toLowerCase()} so close.`);
  const left = Math.ceil(((inv.L.falconAt || 0) + REST_S * 1000 - now) / 1000);
  if (left > 0) return warn(session, `Your golden falcon is resting (${left} s).`);
  const H = home(ctx, session, inv);
  change(ctx, [session], () => { inv.L.falconAt = now; inv.changed(); });
  session.send({ t: 'falcon', to: H.name });
  place(ctx, session, { area: H.area, ...H.pos });
}

export const messages = { falcon };

export function start(ctx) {
  ctx.on('creature:hit', ({ session }) => { bitten.set(session, Date.now()); });
}
