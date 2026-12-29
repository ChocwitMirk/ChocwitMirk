// Chat (S14): say, yell and private messages, emotes and effects for the players nearby, notices when someone comes or goes,
// and "/online" to see who's here. The text arrives already cleaned and at most 255 characters (shared/protocol.mjs).

import { nearby } from './players.mjs';

const SAY = 40, YELL = 150, FX = 90;     // metres you can be heard or seen from
const ONLINE_SHOWN = 30;

// How often: `burst` at once, then one every `every` seconds.
const RATES = { chat: { burst: 6, every: 1.2 }, yell: { burst: 2, every: 5 }, emote: { burst: 4, every: 0.7 }, fx: { burst: 24, every: 0.08 } };
function allowed(session, kind) {
  const now = Date.now(), { burst, every } = RATES[kind], all = (session.rates ??= {}), r = (all[kind] ??= { left: burst, at: now });
  r.left = Math.min(burst, r.left + (now - r.at) / 1000 / every);
  r.at = now;
  if (r.left < 1) return false;
  r.left--;
  return true;
}

export const tell = (session, text, kind = 'info') => session.send({ t: 'sys', text, kind });
const hurried = new WeakMap();
/** more clicks a second than the server takes: say so, not at every one of them */
export function tooFast(session) {
  const now = Date.now();
  if (now - (hurried.get(session) ?? 0) < 3000) return;
  hurried.set(session, now);
  tell(session, "That was too fast, so the last one didn't count. Wait a second and try again.", 'warn');
}

function find(ctx, to) {
  if (typeof to === 'number') return ctx.players.get(to);
  const name = to.trim().toLowerCase();
  for (const s of ctx.players.values()) if (s.character.name.toLowerCase() === name) return s;
  return undefined;
}

function online(ctx) {
  const names = [...ctx.players.values()].map((s) => s.character.name).sort((a, b) => a.localeCompare(b));
  const more = names.length - ONLINE_SHOWN;
  return `Online now (${names.length}): ${names.slice(0, ONLINE_SHOWN).join(', ')}${more > 0 ? ` and ${more} more` : ''}`;
}

/** what to say about a line that starts with / and is none of the commands. It is never said out loud: it may be meant for one player. */
function mistyped(text) {
  const word = /^\/\s*(\S*)/.exec(text)[1].toLowerCase();
  if (/^(w|pm|msg|tell|whisper)$/.test(word)) return 'Nobody read that. Write it as /w Name: message';
  if (/^(y|yell)$/.test(word)) return 'Write it as /y message';
  if (word === 'p') return 'Write it as /p message';
  return `There is no command "/${word.slice(0, 20)}". You can use /w Name: message, /y message, /p message, /party, /online and /help.`;
}

/** what you can type, one line each: only the one who asks sees it */
const HELP = [
  'What you can type here:',
  'message: everyone near you reads it',
  '/y message: everyone far around reads it',
  '/w Name: message: only that player reads it',
  '/p message: only your party reads it',
  '/party: how your party stands, and how to invite, join and leave',
  '/online: who is in the world',
];

function chat(session, msg, ctx) {
  if (!allowed(session, 'chat')) return tell(session, "You're talking too fast. Wait a moment.", 'warn');
  if (msg.ch !== 'pm' && /^\/(help|\?)$/i.test(msg.text)) for (const line of HELP) tell(session, line);   // an admin gets the admin's list after it
  if (msg.ch !== 'pm' && ctx.admin?.chat(session, msg.text)) return;   // an admin's /command (admin.mjs)
  if (msg.ch !== 'pm' && ctx.party?.command(session, msg.text)) return;   // /party (party.mjs)
  const { id, name } = session.character, out = { t: 'chat', ch: msg.ch, from: id, name, text: msg.text };
  if (msg.ch === 'pm') {
    const to = find(ctx, msg.to);
    if (!to) return tell(session, typeof msg.to === 'string' ? `${msg.to} is not online. Type /online to see who is.` : 'That player is not online.', 'warn');
    if (to === session) return tell(session, "You can't send a message to yourself.", 'warn');
    to.send(out);
    return tell(session, `Message sent to ${to.character.name}.`);
  }
  if (msg.ch === 'party') return ctx.party?.say(session, out) || tell(session, "You're not in a party. Type /party invite and a name to start one.", 'warn');
  if (/^\/(help|\?)$/i.test(msg.text)) return;
  if (/^\/online$/i.test(msg.text)) return tell(session, online(ctx));
  if (msg.text.startsWith('/')) return tell(session, mistyped(msg.text), 'warn');
  if (msg.ch === 'yell' && !allowed(session, 'yell')) return tell(session, "You can't yell again so soon. Wait 5 seconds.", 'warn');
  session.send(out);
  for (const s of nearby(ctx, session, msg.ch === 'yell' ? YELL : SAY)) s.send(out);
}

function emote(session, msg, ctx) {
  if (!allowed(session, 'emote')) return;
  for (const s of nearby(ctx, session, FX)) if (s.sees.has(session)) s.send({ t: 'emote', from: session.character.id, id: msg.id });
}

// Only for show: nothing on the server reads it. The numbers in it were chosen by the player's page, so they are brought back to what
// the game itself draws and plays (app/net/effects.js) before they reach anybody else's (L65).
function fx(session, msg, ctx) {
  if (msg.ar !== session.area || !allowed(session, 'fx')) return;
  const a = ctx.game['app/net/effects.js'].cleanFx(msg.n, msg.a);
  if (!a) return;
  const m = { t: 'fx', ar: msg.ar, o: msg.o, n: msg.n, a, from: session.character.id };
  for (const s of nearby(ctx, session, FX)) if (s.sees.has(session)) s.send(m);
}

export const messages = { chat, emote, fx };

export function start(ctx) {
  const others = (session, text) => { for (const s of ctx.players.values()) if (s !== session) tell(s, text); };
  ctx.on('player:enter', (session) => {
    if (ctx.config.server.motd) tell(session, ctx.config.server.motd);
    tell(session, online(ctx));
    others(session, `${session.character.name} joined the game.`);
  });
  const left = (session) => others(session, session.dropped ? `${session.character.name} lost the connection.` : `${session.character.name} left the game.`);
  ctx.on('player:stays', left);                                             // closed the game in a fight (L157): said then, not when their body goes
  ctx.on('player:leave', (session) => { if (!session.stays) left(session); });
}
