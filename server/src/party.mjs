// Parties (S34): invite, join, leave, remove, friendly fire, party chat and shared experience. The game's own PartyNet
// (app/net/party.js) keeps the parties and decides everything, as it does on the host in peer to peer play; here the host is the
// server, and players are character ids. Parties aren't saved: a restart ends them.
//
// A kill's experience goes to the killer and the members close by whose level is near theirs, as in Tibia (partyApart): 20% more for
// each one past the first, split evenly. Combat asks ctx.xpShares for that, and this replaces its answer.
// Quests and missions count a kill for every member within the same distance, whatever their level (ctx.questers, Q59).
//
// In chat, without any buttons: /party, /party invite <name>, /party join, /party no, /party leave, /party remove <name>, /party ff on|off
//
// For other pieces, ctx.party (all ids are character ids):
//   same(a, b)              true when those two are in one party
//   atHome(owner, id)       true when that owner is out of the game, and `id` was in the last party they were in: friends still use the doors (F163)
//   friendlyFire(a, b)      true when they are, and the leader lets members hurt each other (S35)
//   command(session, text)  a chat line that starts with /party; returns false for anything else
//   say(session, message)   party chat; returns false when they're in no party
//
// `pin` (L9) is the game's ping: a mark on something, shown to the members in the same area.

import { maxHp } from './characters.mjs';
import { tell } from './chat.mjs';
import { DEATH_MS } from './players.mjs';

const BACK_MS = 120000;            // someone whose connection drops keeps their place this long
const ALL_MS = 15 * 60000;         // but when nobody of the party is here, as after a break of the server's own line, it waits for them this long (L127)
const LATE_MS = 12 * 3600e3;       // and is told that it's gone if they come back within this
const HOME = 'party.home';         // server_kv: { character id: [who was in the last party they were in] }
const BURST = 6, EVERY_MS = 700;   // party actions a player can do
const PINS = 4, PIN_MS = 700, PIN_FAR = 250;   // marks a player can set, and how far off (the game's aim reaches 160 m)
const states = new WeakMap();      // ctx -> { P: PartyNet, net, seen: Map id -> last known member row, gone: Map id -> { until, left }, late: Map id -> when they lost their place }
const down = new WeakMap(), rates = new WeakMap(), pins = new WeakMap(), sent = new WeakMap();   // session -> lies dead until; session -> { left, at }; session -> the last `party` message as text

const idOf = (session) => session.character.id;

/** the peer to peer network PartyNet expects, with the server in the host's place */
function network(ctx, seen) {
  return {
    on: true, isHost: true, myId: 0, ctx: {},
    remotes: { has: (id) => ctx.players.has(id), get: (id) => seen.get(id) },
    sendTo(id, m) {
      const s = ctx.players.get(id);
      if (!s) return;
      if (m.t === 'pmsg') tell(s, m.text);
      else if (m.t === 'pinv') {
        s.send({ t: 'pinv', from: m.from, name: m.name });
        tell(s, `${m.name} invited you to their party. Say "/party join" to join.`);
      }
    },
    _broadcast(m) { if (m.text) for (const id of new Set(m.who)) { const s = ctx.players.get(id); if (s) tell(s, m.text); } },
  };
}

/** counts an action: false when they come too fast */
function may(kept, session, burst, every) {
  const now = Date.now(), rate = kept.get(session) ?? { left: burst, at: now };
  rate.left = Math.min(burst, rate.left + Math.max(0, now - rate.at) / every); rate.at = now;
  kept.set(session, rate);
  if (rate.left < 1) return false;
  rate.left--;
  return true;
}

/** a mark for the party */
function pin(session, { x, y, z, kind, label }, ctx) {
  const p = states.get(ctx).P.mine(idOf(session)), { id, name } = session.character;
  if (!p || session.dead || !session.pos || Math.hypot(x - session.pos.x, z - session.pos.z) > PIN_FAR || !may(pins, session, PINS, PIN_MS)) return;
  for (const s of p.members.map((m) => ctx.players.get(m))) if (s && s !== session && s.area === session.area) s.send({ t: 'pin', from: id, name, x, y, z, kind, ...(label && { label }) });
}

/** F163: who was last in a party with this player, kept for while they're away: a party ends two minutes after they leave, and with a restart */
function remember(ctx, ids) {
  const st = states.get(ctx); let changed = false;
  for (const id of ids) {
    const others = (st.P.mine(id)?.members ?? []).filter((m) => m !== id), was = st.home[id] ?? [];
    if (!others.length || (others.length === was.length && others.every((m) => was.includes(m)))) continue;
    st.home[id] = others; changed = true;
  }
  if (changed) ctx.db?.kv.set(HOME, st.home);
}
/** somebody left that party or was removed from it: from now on they and the others are no friends of each other's houses */
function forget(ctx, id, members) {
  const { home } = states.get(ctx); let changed = false;
  const drop = (a, b) => { if (home[a]?.includes(b)) { home[a] = home[a].filter((m) => m !== b); if (!home[a].length) delete home[a]; changed = true; } };
  for (const m of members) { drop(id, m); drop(m, id); }
  if (changed) ctx.db?.kv.set(HOME, home);
}

/** `leave` without a party: the owner takes back what their last party may do while they're away. False when there was nothing to take back */
function forgetAll(ctx, id) {
  const { home } = states.get(ctx);
  if (!home[id]) return false;
  delete home[id]; ctx.db?.kv.set(HOME, home);
  return true;
}

function act(ctx, session, msg) {
  const { P } = states.get(ctx), me = idOf(session), now = Date.now();
  if (!may(rates, session, BURST, EVERY_MS)) return tell(session, "You're doing that too fast. Wait a moment.", 'warn');
  const { op, id } = msg;
  if (op === 'invite') {
    if (id === me) return tell(session, "You can't invite yourself.", 'warn');
    if (!ctx.players.has(id)) return tell(session, 'That player is not online.', 'warn');
    const open = P.invites.get(id);
    if (open && open.from !== me && open.until > now) return tell(session, 'They are answering another invitation. Try again in a minute.', 'warn');
  }
  const was = P.mine(me);
  if (op === 'leave' && !was && forgetAll(ctx, me)) return tell(session, "The party you were in last can't use your doors any more while you're away.");
  if ((op === 'leave' || op === 'kick' || op === 'ff') && !was) return tell(session, "You're not in a party. Type /party invite and a name to start one.", 'warn');
  if ((op === 'kick' || op === 'ff') && was.leader !== me) return tell(session, 'Only the party leader can do that. Type /party to see who leads.', 'warn');
  if (op === 'accept' && was) return tell(session, "You're already in a party. Type /party leave first.", 'warn');
  const before = [...was?.members ?? []];
  P.hostOp(me, { op, to: id, id, inviter: id, on: msg.on });
  if ((op === 'leave' || op === 'kick') && !P.mine(op === 'leave' ? me : id)) forget(ctx, op === 'leave' ? me : id, before);
  if (op === 'leave') tell(session, 'You left the party.');
  if (op === 'accept') levels(ctx, session, was);
  update(ctx);
}

/**
 * Somebody just joined: they and the others read it when their levels are too far apart to share experience, and what does work then (L200): quest kills
 * count for both (partyQuest), and the higher one can start a new class, which begins at CLASS_START_LEVEL. That is only said where that level would share.
 */
function levels(ctx, session, was) {
  const { P } = states.get(ctx), p = P.mine(idOf(session)), { partyApart } = ctx.game['app/net/party.js'], { CLASS_START_LEVEL } = ctx.game['app/data/vocations.js'];
  if (was || !p) return;
  const level = (s) => s.character.level, share = (a, b) => !partyApart({ level: a, x: 0, z: 0 }, { level: b, x: 0, z: 0 });
  const apart = p.members.map((id) => ctx.players.get(id)).filter((s) => s && s !== session && !share(level(session), level(s)));
  const no = (o) => `You and ${o.character.name} don't share experience: your levels are too far apart.`;
  const but = (list) => ' Quest kills still count for everybody close by.'
    + (list.some((s) => share(CLASS_START_LEVEL, Math.min(level(session), level(s)))) ? ` A new class starts at level ${CLASS_START_LEVEL}: whoever is higher can play one, and you share.` : '');
  apart.forEach((s, i) => { tell(session, no(s) + (i === apart.length - 1 ? but(apart) : '')); tell(s, no(session) + but([s])); });   // the one who joined reads it once
}

const COMMANDS = 'Say "/party invite <name>", "/party join", "/party no", "/party leave", "/party remove <name>" or "/party ff on" (or off).';
function command(ctx, session, text) {
  const m = /^\/party(?:\s+(\S+)(?:\s+(.+))?)?\s*$/i.exec(text);
  if (!m) return false;
  const { P, seen } = states.get(ctx), op = { invite: 'invite', join: 'accept', no: 'decline', leave: 'leave', remove: 'kick', ff: 'ff' }[m[1]?.toLowerCase()], rest = m[2]?.trim();
  const p = P.mine(idOf(session));
  if (!m[1] && p) tell(session, `Your party: ${p.members.map((id) => seen.get(id).name + (id === p.leader ? ' (leader)' : '') + (ctx.players.has(id) ? '' : ' (away)')).join(', ')}.`);
  if (!m[1] && !p && states.get(ctx).home[idOf(session)]) tell(session, 'Whoever was in your last party can still use your doors while you\'re away. Say "/party leave" to end that.');
  if (!op || (['invite', 'kick'].includes(op) && !rest) || (op === 'ff' && !/^(on|off)$/i.test(rest ?? ''))) { tell(session, COMMANDS); return true; }
  const named = (ids) => [...ids].find((id) => seen.get(id)?.name.toLowerCase() === rest.toLowerCase());
  if (op === 'invite' || op === 'kick') {
    const id = named(op === 'invite' ? ctx.players.keys() : p?.members ?? []);
    if (id === undefined && (op === 'invite' || p)) tell(session, op === 'invite' ? `${rest} is not online. Type /online to see who is.` : `${rest} is not in your party. Type /party to see who is.`, 'warn');
    else act(ctx, session, { op, id });
  } else act(ctx, session, op === 'ff' ? { op, on: rest.toLowerCase() === 'on' } : { op });
  return true;
}

/** tell every player how their party looks, if that changed */
function update(ctx) {
  const { P, seen } = states.get(ctx);
  for (const s of ctx.players.values()) seen.set(idOf(s), row(ctx, s));
  for (const s of ctx.players.values()) {
    const p = P.mine(idOf(s));
    const m = p ? { t: 'party', leader: p.leader, ff: p.ff, members: p.members.map((id) => ({ ...seen.get(id), online: ctx.players.has(id) })) } : { t: 'party', leader: 0, ff: false, members: [] };
    const text = JSON.stringify(m);
    if ((sent.get(s) ?? (p ? '' : text)) !== text) s.send(m);
    sent.set(s, text);
  }
}
const row = (ctx, s) => {
  const c = s.character, lies = Date.now() < (down.get(s) ?? 0);   // they have their health back at once, but still lie there
  return { id: c.id, name: c.name, vocation: c.vocation, level: c.level, hpPct: lies ? 0 : Math.max(0, Math.min(100, Math.round(c.hp / maxHp(c, ctx) * 100))), area: s.area, x: s.pos.x, y: s.pos.y, z: s.pos.z };
};

/** somebody died: the rest of the party reads who and by what, as the page says it to the one who died, and sees it in the list */
function fell(ctx, session, by) {
  const { P } = states.get(ctx), p = P.mine(idOf(session)), killer = String(by).slice(0, 80);
  down.set(session, Date.now() + DEATH_MS);
  if (!p) return;
  // as it is: a player's name, lava, and what says "a" itself ("a fire field")
  const known = session.fell?.player || killer === 'lava' || /^(an?|the) /i.test(killer) || [...ctx.players.values()].some((s) => s.character.name === killer);
  const text = `${session.character.name} was killed by ${known ? killer : (/^[aeiou]/i.test(killer) ? 'an ' : 'a ') + killer.toLowerCase()}.`;
  for (const s of p.members.map((m) => ctx.players.get(m))) if (s && s !== session && s.character.name !== killer) tell(s, text);   // pvp.mjs tells the one who did it
  update(ctx);
}

export const messages = { party: (session, msg, ctx) => act(ctx, session, msg), pin };

export function start(ctx) {
  const { PartyNet, partyShare, partyApart, partyQuest } = ctx.game['app/net/party.js'], seen = new Map(), P = new PartyNet(network(ctx, seen)), gone = new Map(), late = new Map();
  states.set(ctx, { P, seen, gone, late });
  ctx.party = {
    same: (a, b) => P.same(a, b),
    atHome: (owner, id) => !ctx.players.has(owner) && !!states.get(ctx).home[owner]?.includes(id),
    friendlyFire: (a, b) => P.friendlyFire(a, b),
    command: (session, text) => command(ctx, session, text),
    say(session, message) {
      const p = P.mine(idOf(session));
      for (const id of p?.members ?? []) ctx.players.get(id)?.send(message);
      return !!p;
    },
  };
  ctx.xpShares = (killer, xp) => {
    const me = row(ctx, killer), others = (P.mine(idOf(killer))?.members ?? []).map((id) => ctx.players.get(id)).filter((s) => s && s !== killer && !partyApart(me, row(ctx, s)));
    const each = partyShare(xp, others.length + 1);
    return [killer, ...others].map((s) => [s, each]);
  };
  /** whose quests a kill counts for (Q59): the killer's and every member's close by, whatever their level */
  ctx.questers = (killer) => {
    const me = row(ctx, killer);
    return [killer, ...(P.mine(idOf(killer))?.members ?? []).map((id) => ctx.players.get(id)).filter((s) => s && s !== killer && partyQuest(me, row(ctx, s)))];
  };
  ctx.on('player:enter', (session) => { sent.delete(session); gone.delete(idOf(session));
    // the first one back: from here the others have their two minutes
    for (const id of P.mine(idOf(session))?.members ?? []) { const g = gone.get(id); if (g?.waited) { g.until = Date.now() + BACK_MS; g.waited = false; } }
    update(ctx);
    if (late.delete(idOf(session))) tell(session, 'You were away for more than two minutes, so you are no longer in the party. Ask your friends to invite you again.');
  });
  ctx.on('player:died', (session, by) => fell(ctx, session, by));
  states.get(ctx).home = ctx.db?.kv.get(HOME) ?? {};
  ctx.on('save', () => remember(ctx, [...ctx.players.keys()]));   // in case the server stops without a goodbye
  ctx.on('player:leave', (session) => {
    const id = idOf(session);
    remember(ctx, [id]);
    P.invites.delete(id);
    for (const [to, inv] of P.invites) if (inv.from === id) P.invites.delete(to);
    if (P.mine(id)) gone.set(id, { until: Date.now() + BACK_MS, left: Date.now() }); else seen.delete(id);
  });
}

export function tick(ctx) {
  if (ctx.tick.n % 20) return;   // once a second
  const { P, seen, gone, late } = states.get(ctx), now = Date.now();
  for (const [id, g] of gone) {
    const p = P.mine(id), nobody = p && !p.members.some((m) => ctx.players.has(m));
    if (nobody) g.waited = true;
    if (now < g.until || nobody && now - g.left < ALL_MS) continue;
    gone.delete(id); P._remove(id, `${seen.get(id).name} was away for two minutes and is no longer in the party.`); seen.delete(id); late.set(id, now);
  }
  for (const [id, at] of late) if (now - at > LATE_MS) late.delete(id); else break;   // the oldest come first
  update(ctx);
}
