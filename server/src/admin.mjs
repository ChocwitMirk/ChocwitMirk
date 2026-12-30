// Admin (S40): commands typed in the server's window, or in the game's chat as /command by an account that server.ini
// lists under [admin] accounts. Type "help" to see them.
//
// For chat (S14): ctx.admin.chat(session, text) returns true when an admin's "/..." line was a command and has been dealt with.

import readline from 'node:readline';
import { place } from './players.mjs';
import { ACCOUNT_NAME, banMessage, hashPassword, isPassword, signOut } from './accounts.mjs';

const FOREVER_MS = 100 * 365 * 86_400_000;
const UNIT = { m: 60_000, h: 3600_000, d: 86_400_000 };
const WORDS = { m: 'minute', h: 'hour', d: 'day' };

/** Something the person typed wrong: shown to them, nothing more. */
class Oops extends Error {}
const need = (ok, message) => { if (!ok) throw new Oops(message); return ok; };

const when = (ms) => new Date(ms).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });   // this computer's time
const players = (ctx) => [...ctx.players.values()];

function kick(session, message) {
  session.send({ t: 'kick', message });
  session.putOut = true;                      // an admin's word, no way out of a fight: they don't stay in the world for the rest of it (L157)
  if (session.stays) session.stays = 1;       // closed the game before that: out with the next tick
  session.close(4001, message);
}

/** Names can have spaces, so take the longest start of the words that names something. Returns { hit, rest }. */
function longest(words, find) {
  for (let n = Math.min(words.length, 10); n > 0; n--) {
    const hit = find(words.slice(0, n).join(' '));
    if (hit) return { hit, rest: words.slice(n) };
  }
  return null;
}
/** The account behind a character name, or "@account". Refuses to guess when a name could mean two different people. */
function accountOf(words, ctx) {
  const { accounts, characters } = ctx.db;
  if (words[0].startsWith('@')) return { account: need(accounts.byName(words[0].slice(1)), `There is no account "${words[0].slice(1)}".`), rest: words.slice(1) };
  const c = longest(words, (n) => characters.byName(n)), a = accounts.byName(words[0]);
  need(c || a, `There is no character or account called "${words.join(' ')}".`);
  if (!c) return { account: a, rest: words.slice(1) };
  need(!a || a.id === c.hit.accountId, `"${words[0]}" is one player's account and part of another's character name. Write @${words[0]} for the account${c.hit.name.includes(' ') ? '' : `, or @${accounts.byId(c.hit.accountId).name} for the owner of the character ${c.hit.name}`}.`);
  return { account: accounts.byId(c.hit.accountId), rest: c.rest };
}

/** Stop the server, after the answer is sent. say: what the players read; hold: leave the window open, there's something to do next */
function stopNow(ctx, { say, hold = false } = {}) {
  const s = states.get(ctx);
  clearInterval(s.countdown); s.countdown = null;
  setImmediate(async () => { await ctx.shutdown(say); ctx.log.info('Everything is saved. Goodbye!'); if (hold) await ctx.hold?.(); });
}
/** What a host may look for that isn't a command */
const INSTEAD = {
  who: 'Type: players', online: 'Type: players', stop: 'Type: shutdown', exit: 'Type: shutdown', quit: 'Type: shutdown',
  restart: 'Type shutdown, and then start the server again yourself.',
  password: 'The join password is in server.ini, after "password =". Change it there, then stop and start the server. For a player\'s own password: account <name> <password>',
};

const COMMANDS = {
  help: { use: 'help', does: 'this list', run: (words, ctx, by) => Object.values(COMMANDS).filter((c) => (by ? !c.windowOnly : !c.gameOnly)).map((c) => `${c.use}: ${c.does}`).join('\n') },
  players: {
    use: 'players', does: 'who is in the world',
    run(words, ctx, by) {
      const list = players(ctx).map((s) => `${s.character.name} (level ${s.character.level} ${s.character.vocation}, account ${s.account.name}${by ? '' : `, ${s.ip}`})`);
      return `${list.length} online${list.length ? `:\n${list.join('\n')}` : '.'}`;
    },
  },
  say: {
    use: 'say <text>', does: 'tell everyone something',
    run(words, ctx) {
      const text = need(words.join(' '), 'Say what?').slice(0, 500);
      for (const s of players(ctx)) s.send({ t: 'sys', kind: 'warn', text: `Server: ${text}` });
      return `Told ${ctx.players.size} player${ctx.players.size === 1 ? '' : 's'}.`;
    },
  },
  kick: {
    use: 'kick <character> [reason]', does: 'disconnect a player (they can come back)',
    run(words, ctx) {
      need(words.length, 'Kick who?');
      const r = need(longest(words, (n) => players(ctx).find((s) => s.character.name.toLowerCase() === n.toLowerCase())), `"${words.join(' ')}" is not in the world.`);
      const why = r.rest.join(' ');
      kick(r.hit, `You were removed from the server.${why ? ` Reason: ${why}` : ''}`);
      return `Kicked ${r.hit.character.name}.`;
    },
  },
  ban: {
    use: 'ban <character or @account> [30m, 12h or 7d] [reason]', does: 'ban the whole account, for good if you give no time',
    run(words, ctx, by) {
      need(words.length, 'Ban who?');
      const { account, rest } = accountOf(words, ctx);
      need(!by || !account.isAdmin, 'Admins can only be banned from the server window.');
      // "2h", but also "2 h" and "2 hours": taken for a reason, those would ban for good
      const one = /^([1-9]\d{0,5})(m|mins?|minutes?|h|hours?|d|days?)$/i, joined = one.exec(rest[0] || ''), time = joined || one.exec(rest.slice(0, 2).join(''));
      need(time || !/^\d/.test(rest[0] || ''), `How long is "${rest[0]}"? Write 30m, 12h or 7d after the name, or no number for good.`);
      const unit = time && time[2][0].toLowerCase();
      if (time) rest.splice(0, joined ? 1 : 2);
      ctx.db.accounts.ban(account.id, Date.now() + (time ? time[1] * UNIT[unit] : FOREVER_MS), rest.join(' ') || null);
      const message = banMessage(ctx.db.accounts.byId(account.id));
      for (const s of players(ctx)) if (s.account.id === account.id) kick(s, message);
      return `Banned the account ${account.name} ${time ? `for ${time[1]} ${WORDS[unit]}${time[1] === '1' ? '' : 's'}` : 'for good'}. To lift it: unban @${account.name}`;
    },
  },
  unban: {
    use: 'unban <character or @account>', does: 'lift a ban',
    run(words, ctx) {
      need(words.length, 'Unban who?');
      const { account } = accountOf(words, ctx);
      need(banMessage(account), `The account ${account.name} isn't banned.`);
      ctx.db.accounts.unban(account.id);
      return `The account ${account.name} can log in again.`;
    },
  },
  account: {
    use: 'account <name> <password>', does: 'make an account, or give an existing one a new password', windowOnly: true,
    async run(words, ctx) {
      // L257: a friend who forgot the account's name tells the host the character's. That made a new, empty account of that name
      const c = words.length && !words[0].startsWith('@') && longest(words, (n) => ctx.db.characters.byName(n)), owner = c && ctx.db.accounts.byId(c.hit.accountId);
      need(!owner || owner.name.toLowerCase() === words[0].toLowerCase(), `${c && c.hit.name} is a character of the account ${owner && owner.name}. For a new password write: account ${owner && owner.name} <password>${c && c.hit.name.includes(' ') ? '' : `. If you do mean an account called ${words[0]}, write @${words[0]}`}`);
      need(words.length === 2, 'Write: account <name> <password> (a password with spaces can only be set in the game)');
      const name = words[0].replace(/^@/, ''), password = words[1];
      need(ACCOUNT_NAME.test(name), 'An account name is 3 to 20 letters, digits or _.');
      need(isPassword(password), 'A password is 8 to 72 characters.');
      const passHash = await hashPassword(password), old = ctx.db.accounts.byName(name);
      if (!old) {
        ctx.db.accounts.create({ name, passHash });
        setAdmins(ctx, name);
        return `Made the account ${name}.${ctx.db.accounts.byName(name).isAdmin ? ' It may use the admin commands.' : ''}`;
      }
      ctx.db.accounts.setPassHash(old.id, passHash);
      ctx.db.sessions.removeForAccount(old.id);   // whoever was logged in with the old one has to log in again
      signOut(old.id, ctx);
      return `The account ${old.name} has a new password.`;
    },
  },
  goto: {
    use: 'goto <area> [x z [y]], or goto <character>', does: 'teleport yourself (only in the game)', gameOnly: true,
    run(words, ctx, by) {
      need(words.length, 'Go where?');
      need(!by.dead && by.pos && !by.motion?.first, "You can't teleport right now.");
      const W = ctx.world, area = words[0].toLowerCase();
      if (!W.has(area)) {
        const other = need(players(ctx).find((s) => s.character.name.toLowerCase() === words.join(' ').toLowerCase()), `There is no area or player in the world called "${words.join(' ')}". Areas: ${[...W.areas.keys()].join(', ')}.`);
        need(other !== by && other.pos, 'You are already there.');
        ctx.pets?.getOff(by);
        place(ctx, by, { area: other.area, ...other.pos });
        return `You are with ${other.character.name}.`;
      }
      const at = words.slice(1).map(Number);
      need([0, 2, 3].includes(at.length) && at.every((n) => Number.isFinite(n) && Math.abs(n) < 5000), 'Write: goto <area>, goto <area> x z or goto <area> x z y');
      const [x, z, y] = at, cave = y !== undefined && y < W.get(area).world.terrainHeight(x, z) - 2;
      const spot = !at.length ? W.spawnPoint(area) : W.standSpot(area, x, z, y === undefined ? {} : { y: y + 0.3, ...(cave && { keepY: true, inCave: true, allowRoof: true, maxR: 10 }) });
      ctx.pets?.getOff(by);
      place(ctx, by, { area, ...spot });
      return `You are at ${W.get(area).name}.`;
    },
  },
  save: { use: 'save', does: 'save everyone now', run: async (words, ctx) => { await ctx.emit('save'); return `Saved ${ctx.players.size} player${ctx.players.size === 1 ? '' : 's'}.`; } },
  backup: {
    use: 'backup', does: 'copy the database now (it also happens by itself)', windowOnly: true,
    async run(words, ctx) { await ctx.emit('save'); const to = await ctx.db.backup(); return to ? `The database is copied to ${to}` : 'This server keeps nothing on disk.'; },
  },
  backups: {
    use: 'backups', does: 'list the copies of the database, newest first', windowOnly: true,
    run(words, ctx) {
      const list = ctx.db.backups();
      return list.length ? `${list.map((b, i) => `${i + 1}: ${when(b.at)} (${(b.size / 1048576).toFixed(1)} MB)`).join('\n')}\nTo go back to one: restore <number>` : 'There are no copies yet. Type "backup" to make one.';
    },
  },
  restore: {
    use: 'restore <number>', does: 'go back to a copy of the database (see "backups")', windowOnly: true,
    run(words, ctx) {
      const s = states.get(ctx), [n, name] = words, list = ctx.db.backups();
      need(/^\d{1,4}$/.test(n || ''), 'Which one? Type "backups" to see them, then: restore <number>');
      if (name !== 'yes') {
        const b = need(list[n - 1], `There is no copy ${n}. Type "backups" to see them.`);
        s.restore = { n, file: b.file };   // the numbers move when a new copy is made
        return `This takes everyone and everything back to ${when(b.at)}: what was earned, built or registered since then is gone, and so are bans and new passwords since then. The database of today is kept in the data folder. To do it, type: restore ${n} yes`;
      }
      const b = need(s.restore?.n === n && list.find((x) => x.file === s.restore.file), `First type: restore ${n}`);
      try { ctx.db.restoreNext(b); } catch (e) { throw new Oops(`That copy can't be used: ${e.message}`); }
      s.restore = null;
      stopNow(ctx, { say: `The server goes back to how it was on ${when(b.at)}. It will be back soon.`, hold: true });
      return `Shutting down. Start the server again, and it's back at ${when(b.at)}.`;
    },
  },
  shutdown: {
    use: 'shutdown [minutes, or "cancel"]', does: 'save everything and stop, now or after a countdown',
    run(words, ctx) {
      const s = states.get(ctx), word = (words[0] || '0').toLowerCase();
      if (word === 'cancel') {
        need(s.countdown, 'No shutdown is planned.');
        clearInterval(s.countdown); s.countdown = null;
        COMMANDS.say.run(['The shutdown is cancelled.'], ctx);
        return 'The shutdown is cancelled.';
      }
      need(/^\d{1,4}$/.test(word), 'Write: shutdown, shutdown <minutes> or shutdown cancel');
      clearInterval(s.countdown); s.countdown = null;
      const minutes = Number(word);
      if (!minutes) { stopNow(ctx); return 'Shutting down...'; }
      let left = minutes;
      const tell = () => COMMANDS.say.run([`The server shuts down in ${left} minute${left === 1 ? '' : 's'}.`], ctx);
      tell();
      s.countdown = setInterval(() => {
        left--;
        if (left <= 0) stopNow(ctx); else if (left <= 5 || left % 10 === 0) tell();
      }, 60_000);
      return `Shutting down in ${minutes} minute${minutes === 1 ? '' : 's'}. "shutdown cancel" stops that.`;
    },
  },
};

/** Run one line. by: the admin's session, or null for the server window. Returns the answer, never throws. */
export async function command(line, ctx, by = null) {
  const words = line.trim().split(/\s+/), name = words.shift().toLowerCase();
  const c = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : null;
  if (!by && Object.hasOwn(INSTEAD, name)) return INSTEAD[name];
  if (!c || (by ? c.windowOnly : c.gameOnly)) return `There is no command "${name}". Try "help".`;
  try {
    const answer = await c.run(words, ctx, by);
    if (!['help', 'players'].includes(name)) {
      ctx.db.audit.add('admin', { accountId: by ? by.account.id : null, detail: { command: name, words: name === 'account' ? words.slice(0, 1) : words } });
    }
    return answer;
  } catch (e) {
    if (e instanceof Oops) return e.message;
    ctx.log.error(`The command "${name}" failed`, e);
    return 'That didn\'t work. The server\'s log says why.';
  }
}

function chat(session, text, ctx) {
  // asked again each time, so taking someone's admin away works at once
  if (!text.startsWith('/')) return false;
  if (!ctx.db.accounts.byId(session.account.id)?.isAdmin) {
    if (!/^\/goto\b/i.test(text)) return false;
    session.send({ t: 'sys', kind: 'warn', text: 'Only an admin can teleport.' });   // the game's own menu sends this one
    return true;
  }
  const line = text.slice(1).trim();
  if (!Object.hasOwn(COMMANDS, line.split(/\s+/)[0].toLowerCase())) return false;   // chat has its own, such as /online
  ctx.log.info(`${session.character.name} (admin): /${line}`);
  command(line, ctx, session).then((answer) => { for (const row of answer.split('\n')) session.send({ t: 'sys', kind: 'info', text: row.slice(0, 1000) }); });
  return true;
}

/** Exactly the accounts in server.ini are admins. made: an account just made in this window, so it's theirs */
function setAdmins(ctx, made = null) {
  const missing = [], want = new Set();
  for (const name of ctx.config.admin?.accounts || []) {
    const a = ctx.db.accounts.byName(name);
    if (a) want.add(a.id); else missing.push(name);
  }
  for (const a of ctx.db.accounts.admins()) if (!want.has(a.id)) ctx.db.accounts.setAdmin(a.id, false);
  for (const id of want) {
    const a = ctx.db.accounts.byId(id);
    if (a.isAdmin) continue;
    ctx.db.accounts.setAdmin(id, true);
    if (a.name === made) continue;
    // someone may have taken that name before server.ini named it
    ctx.log.warn(`The account "${a.name}" is an admin from now on. If it isn't yours, take it over by typing here: account ${a.name} <password>`);
  }
  return missing;
}

const states = new WeakMap();
/** What's typed in the window, or null when there's nothing to read from (a Windows service): even asking for it throws then. */
function keyboard() { try { return process.stdin; } catch { return null; } }
/** input: where typed commands come from (a test passes its own) */
export function start(ctx, input = keyboard()) {
  const s = { countdown: null, lines: null };
  states.set(ctx, s);
  ctx.admin = { chat: (session, text) => chat(session, text, ctx), command: (line) => command(line, ctx) };
  for (const name of setAdmins(ctx)) ctx.log.warn(`The admin account "${name}" doesn't exist yet. Make it by typing here: account ${name} <password>`);
  if (!input) { ctx.log.warn("Commands can't be typed here, because this program has no window to type in"); return; }
  // terminal: false leaves Ctrl+C to main.mjs
  s.lines = readline.createInterface({ input, terminal: false });
  let last = Promise.resolve();   // one after the other, in the order they were typed
  s.lines.on('line', (line) => { if (line.trim()) last = last.then(async () => ctx.log.info(await command(line, ctx))); });
  input.on('error', () => {});   // no window to read from (a service): the server runs on without commands
  input.unref?.();
}
export function stop(ctx) {
  const s = states.get(ctx);
  if (!s) return;
  clearInterval(s.countdown);
  s.lines?.close();
}
