// The way in for everybody breaks at once (L127): the tunnel, the router or the internet of this home, while the server runs on.
//
// One player whose line goes dead stands there for up to half a minute and can be hurt, as before (Q46, Q68: CM decides). But when nobody
// from outside is heard any more, it's no player's own doing, and none of them can run or fight. So from then on nothing hurts them
// (`adrift`, in players.mjs safe()), until they are heard again. After 14 seconds, just before their page gives the line up (CUT_S in the
// page), they leave the world, so that they get back in at their first try.
//
// The host reads it in the window, for the friends will ask: the server itself is fine.
import { atHome } from './pace.mjs';

const QUIET_MS = 4500;   // a page answers every 2 seconds (ws.mjs)
const SAY_MS = 8000, DROP_MS = 14000;
const AT_ONCE_MS = 3000;  // lines that break within this break together
const states = new WeakMap();   // ctx -> { lost: [{ home, at }], down: said that nobody gets through, seenAt: the last look }

const outside = (ctx) => [...ctx.players.values()].filter((s) => !s.stays && !atHome(s.ip));   // (stays: closed the game in a fight, L157)
const homes = (list) => new Set(list.map((s) => s.home)).size;

function say(ctx) {
  const S = states.get(ctx);
  if (S.down) return;
  S.down = true;
  ctx.log.warn('Everybody from outside lost the connection at the same moment. The server is fine: look at the tunnel and at this computer\'s internet. They get back in by themselves if it works again within ten minutes at the same address.');
}

export function start(ctx) {
  states.set(ctx, { lost: [], down: false, seenAt: Date.now() });
  const lost = (session) => {
    const S = states.get(ctx), at = Date.now();
    if (!session.dropped || atHome(session.ip)) return;
    S.lost = [...S.lost.filter((q) => at - q.at < AT_ONCE_MS), { home: session.home, at }];
    if (homes(S.lost) > 1 && !outside(ctx).some((s) => s !== session)) {
      say(ctx);
      for (const s of ctx.players.values()) if (s.stays && s.dropped && !atHome(s.ip)) s.stays = 1;   // no player's own doing: nobody has to stand there for it
    }
  };
  ctx.on('player:stays', lost);
  ctx.on('player:leave', (session) => { if (!session.stays) lost(session); });
}

export function tick(ctx) {
  if (ctx.tick.n % 10) return;   // twice a second
  const S = states.get(ctx), now = Date.now(), late = now - S.seenAt;
  S.seenAt = now;
  if (late > 2000) return;       // this computer stood still itself: what they sent is only read now
  const list = outside(ctx), quiet = (s, ms = QUIET_MS) => now - (s.lineAt ?? now) > ms;
  const all = homes(list) > 1 && list.every((s) => quiet(s));   // one home alone may just have lost its own line
  if (all && list.every((s) => quiet(s, SAY_MS))) say(ctx);
  if (S.down && list.some((s) => !quiet(s))) { S.down = false; S.lost = []; ctx.log.info('Players from outside get through again.'); }
  for (const s of list) {
    s.adrift = quiet(s) && (all || !!s.adrift);   // whoever isn't heard yet stays safe when the first are back
    if (s.adrift && now - s.lineAt > DROP_MS) { s.dropped = true; s.close(1001, 'No message for too long'); }
  }
}
