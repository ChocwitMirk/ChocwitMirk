// Disguises other players can see (S56, an S39 gap): the Shapeshift spell (you become a creature for 30 seconds) and the
// Chameleon rune (you look like the thing you faced, or an item from your backpack, for a minute). The game builds the look
// and, in the peer-to-peer game, tells the others with { t: 'dis', id, d, l } every few seconds (main.js tellDisguise).
// Online the server does the telling, and only after it has seen the spell or the rune work (spells.mjs sets
// session.disguiseOk), so a client can't wear a disguise it never paid for, or for longer than it lasts.
//
//   client `dis {d}`   the look you took on (the game's look description: { k: 'l', n: creature } for shapeshift, anything
//                      the game can build for chameleon), or d: null to take it off
//   server `dis {id, d, l}`   that player's look to everyone who sees them, every few seconds while it lasts (l: seconds
//                      left), and d: null once when it ends

export const AGAIN = 3000;   // ms between tellings, so someone who comes into view gets it too

function tellAll(ctx, session, d, left) {
  const m = { t: 'dis', id: session.character.id, d, l: Math.max(0, Math.ceil(left)) };
  for (const s of ctx.players.values()) if (s !== session && s.sees && s.sees.has(session)) s.send(m);
}
function end(ctx, session) {
  if (!session.disguise) return;
  session.disguise = null;
  if (session.character) tellAll(ctx, session, null, 0);
}

function dis(session, msg, ctx) {
  if (msg.d === null) return end(ctx, session);
  const ok = session.disguiseOk, now = Date.now();
  if (!ok || now > ok.until || session.dead) return session.send({ t: 'sys', kind: 'warn', text: 'Cast Shapeshift or use a Chameleon rune first.' });
  let { d } = msg;
  if (!ok.any) {   // shapeshift: a creature the game knows
    const { MONSTERS } = ctx.game['app/data/monsters.js'];
    if (d.k !== 'l' || typeof d.n !== 'string' || !Object.hasOwn(MONSTERS, d.n)) return session.send({ t: 'sys', kind: 'warn', text: "You can't turn into that." });
    d = { k: 'l', n: d.n };
  }
  session.disguiseOk = null;
  session.disguise = { d, until: now + ok.secs * 1000, told: now };
  tellAll(ctx, session, d, ok.secs);
}
export const messages = { dis };

export function start(ctx) {
  ctx.on('player:died', (session) => end(ctx, session));
  ctx.on('player:area', (session) => end(ctx, session));
}
export function tick(ctx) {
  const now = Date.now();
  for (const s of ctx.players.values()) {
    const D = s.disguise;
    if (!D) continue;
    if (now >= D.until || s.dead) { end(ctx, s); continue; }
    if (now - D.told >= AGAIN) { D.told = now; tellAll(ctx, s, D.d, (D.until - now) / 1000); }
  }
}
