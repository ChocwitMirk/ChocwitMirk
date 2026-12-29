// Natural regeneration on the server (the game's updateMagic in main.js): while you are fed, 1 hit point every 6 seconds (2 from cooked food, F196);
// mana always comes back at your class's rate (CLASS_KIT regen, mana per second, with the constellation's regen perk);
// a regeneration spell (session.hot, from spells.mjs) heals its amount every few seconds.
// In online mode the game shows only what `stats` says, so this has to happen here. Stats go out when a whole point changes,
// at most once a second.

import { maxHp, maxMana } from './characters.mjs';
import { inventoryOf, sendStats } from './inventory.mjs';

const FOOD_TICK = 6;   // seconds per hit point while fed (main.js magic.foodTick)
const SEND_EVERY = 1;  // seconds

export function regenStep(ctx, session, dt, inv = null) {
  const c = session.character;
  if (!c || session.dead || !(c.hp > 0)) { if (session.regen) session.regen.food = 0; return false; }
  inv ||= inventoryOf(ctx, session);
  const R = session.regen ||= { food: 0, mana: 0, since: 0 };
  const hp0 = c.hp, mana0 = c.mana, hpMax = maxHp(c, ctx), manaMax = maxMana(c, ctx);
  if (inv.fullSeconds() > 0 && c.hp < hpMax) {
    R.food += dt;
    if (R.food >= FOOD_TICK) { c.hp = Math.min(hpMax, c.hp + Math.floor(R.food / FOOD_TICK) * inv.fedHeal()); R.food %= FOOD_TICK; }
  } else R.food = 0;
  if (session.hot) {   // a regeneration spell (S39): amount every few seconds for its duration
    const h = session.hot;
    h.left -= dt; h.t -= dt;
    if (h.t <= 0) { h.t += h.every; if (c.hp < hpMax) c.hp = Math.min(hpMax, c.hp + Math.round(h.amount * (1 + ((inv.perks && inv.perks.healing) || 0)))); }
    if (h.left <= 0) session.hot = null;
  }
  const { CLASS_KIT } = ctx.game['app/data/spells.js'], kit = CLASS_KIT[c.vocation] || CLASS_KIT.none;
  if (c.mana < manaMax) {
    R.mana += kit.regen * (1 + ((inv.perks && inv.perks.regen) || 0)) * dt;
    const whole = Math.floor(R.mana);
    if (whole > 0) { c.mana = Math.min(manaMax, c.mana + whole); R.mana -= whole; }
  } else R.mana = 0;
  return c.hp !== hp0 || c.mana !== mana0;
}

export function tick(ctx) {
  const dt = ctx.tick.dt;
  for (const s of ctx.players.values()) {
    if (!s.character || !s.pos) continue;
    const R = s.regen;
    if (regenStep(ctx, s, dt)) s.regen.dirty = true;
    if (R && R.dirty && (R.since += dt) >= SEND_EVERY) { R.dirty = false; R.since = 0; sendStats(ctx, s); }
  }
}
