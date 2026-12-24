// Fishing on the server (S47). The game's fishing is a minigame played in the player's own game (app/view/fishing.js:
// cast, wait for a bite, hook, reel). The server can't play it for them, so it checks what it can when a game says how a
// try ended (`fish`), and then does what the game's fishing.onResult does: a fishing skill try, the worm used up if it
// was the bait, and the fish into the backpack (else the chest).
// Checked: a rod in the hand, the bobber over water deep enough to fish (the game's own Fishing.water) and within the
// rod's longest cast, a fish the game has (FISH_KINDS), and no faster than one try every few seconds.

import { change, giveOrChest, inventoryOf } from './inventory.mjs';

const WORM = 3976;          // main.js: the worm is the bait
const MIN_GAP = 3;          // seconds: a cast, a bite and a reel take longer than this
const SLACK = 2;            // metres of slack on the cast's length (lag)

const warn = (session, text) => session.send({ t: 'sys', kind: 'warn', text });

function fish(session, msg, ctx) {
  const c = session.character;
  if (!c || session.dead || !(c.hp > 0) || !session.pos) return;
  const inv = inventoryOf(ctx, session), rod = inv.equipped('weapon'), P = session.pos;
  if (!rod || rod.use !== 'fish') return warn(session, 'Hold a fishing rod in your hand to fish.');
  if (session.area === 'underwater') return warn(session, "You can't fish under the sea.");
  const now = ctx.tick.now / 1000;
  if (now - (session.fishedAt || -1e9) < MIN_GAP) return;
  const R = rod.rod || {}, reach = 2 + 7 * (R.cast || 1) + SLACK;
  if (Math.hypot(msg.x - P.x, msg.z - P.z) > reach) return warn(session, 'Your line doesn\'t reach that far.');
  const { Fishing, FISH_KINDS } = ctx.game['app/view/fishing.js'], W = ctx.world.get(session.area).world;
  if (Fishing.prototype.water.call({ world: W }, msg.x, msg.z, 0.3) === null) return warn(session, 'There is no water to fish in there.');
  // M11: water where no fish ever swims (shallower than the game's FISH_DEPTH within 9 m) gives no catch
  if (msg.caught && !Fishing.prototype.fishable.call({ world: W }, msg.x, msg.z)) return warn(session, 'The water is too shallow for fish here. Cast into deeper water.');
  const kind = msg.caught ? FISH_KINDS.find((k) => k.id === msg.kind) : null;
  if (msg.caught && !kind) return warn(session, 'There is no such fish.');
  session.fishedAt = now;
  const { itemById } = ctx.game['app/game/inventory.js'];
  let where = null;
  change(ctx, [session], () => {
    const up = inv.addSkillTry('fishing', 1);
    if (up) session.send({ t: 'skill', skill: 'fishing', level: up, pct: 0 });
    if (!kind) return;
    if (msg.bait) { const b = inv.bagIndex(WORM); if (b >= 0) inv.takeOne(b); }
    where = giveOrChest(ctx, inv, kind.id) ? 'bag' : 'chest';
  });
  const it = kind && itemById(kind.id), a = it && (/^[aeiou]/.test(it.name) ? 'an' : 'a');
  session.send({ t: 'sys', kind: 'info', text: !kind ? 'The fish got away.' : `You caught ${a} ${it.name}!${where === 'chest' ? ' Backpack full: it went to your chest.' : ''}` });
}

export const messages = { fish };
