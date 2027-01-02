// Accounts (S10): create one, log in, log out. HTTP shapes are in PROTOCOL.md, wiring in WIRING.md.
//
// For other pieces: requireAccount(req, ctx) returns the logged-in account or throws the right error;
// accountForToken(token, ctx) returns { account } or { code, message }; checkPassword(password, passHash).

import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { addressKey, Limiter } from './limiter.mjs';
import { useProof } from './steam.mjs';

const scrypt = promisify(crypto.scrypt);

const SESSION_MS = 24 * 3600_000;
export const ACCOUNT_NAME = /^[A-Za-z0-9_]{3,20}$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,180}\.[^\s@.]{2,}$/;

export { addressKey, Limiter };
export const fail = (status, code, message) => Object.assign(new Error(message), { status, code });
export const badRequest = (message) => fail(400, 'bad_request', message);

// ---------- passwords
// About 32 MB and a tenth of a second or two each. The numbers are kept in the hash, so they can go up later.
const COST = { N: 2 ** 15, r: 8, p: 3 };
const MAX_HASHING = 3, MAX_WAITING = 60;   // a flood of logins must not use up the memory, or every thread Node has
let hashing = 0;
const waiting = [];
async function derive(password, salt, length, { N, r, p }) {
  if (hashing >= MAX_HASHING) {
    if (waiting.length >= MAX_WAITING) throw fail(503, 'server_error', 'The server is busy. Try again in a moment.');
    await new Promise((go) => waiting.push(go));   // the one that finishes hands its place over
  } else hashing++;
  try { return await scrypt(password.normalize('NFKC'), salt, length, { N, r, p, maxmem: 256 * N * r }); } finally {
    const next = waiting.shift();
    if (next) next(); else hashing--;
  }
}
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16), hash = await derive(password, salt, 32, COST);
  return `scrypt$${COST.N}$${COST.r}$${COST.p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}
export async function checkPassword(password, passHash) {
  const [kind, N, r, p, salt, hash] = String(passHash).split('$');
  if (kind !== 'scrypt' || !hash) return false;
  const want = Buffer.from(hash, 'base64');
  const got = await derive(password, Buffer.from(salt, 'base64'), want.length, { N: +N, r: +r, p: +p });
  return crypto.timingSafeEqual(got, want);
}
// checked when the account doesn't exist, so the answer takes as long and doesn't give away which names are real
let dummy = null;
export const dummyHash = () => (dummy ||= hashPassword(crypto.randomBytes(16).toString('hex')));

// ---------- limits
const limits = new WeakMap();   // ctx -> its limiters
export function limitsFor(ctx) {
  let l = limits.get(ctx);
  if (!l) limits.set(ctx, l = { login: new Limiter(5, 60_000), register: new Limiter(10, 3600_000), confirm: new Limiter(5, 60_000), names: new Limiter(30, 3600_000), told: new Limiter(1, 60_000) });
  return l;
}
// L172: a line that breaks can lose the answer to "make this", and the page (or the browser by itself) asks again. `once` is a word the page
// makes up for each wish: with the same one it is the same wish, and gets the same answer instead of "that name is taken".
const ONCE = /^[A-Za-z0-9_-]{16,64}$/, ONCE_MS = 15 * 60_000, ONCE_MAX = 2000;
const wishes = new WeakMap();   // ctx -> Map: kind, who and the word -> { at, made }
const wishKey = (kind, who, once) => (typeof once === 'string' && ONCE.test(once) ? `${kind} ${who} ${once}` : null);
export function madeBefore(ctx, kind, who, once) {
  const key = wishKey(kind, who, once), w = key && wishes.get(ctx)?.get(key);
  return w && Date.now() - w.at < ONCE_MS ? w.made : null;
}
export function rememberMade(ctx, kind, who, once, made) {
  const key = wishKey(kind, who, once); if (!key) return;
  let all = wishes.get(ctx); if (!all) wishes.set(ctx, all = new Map());
  for (const [k, w] of all) { if (all.size < ONCE_MAX && Date.now() - w.at < ONCE_MS) break; all.delete(k); }   // the oldest are first
  all.set(key, { at: Date.now(), made });
}

const tooMany = (message) => fail(429, 'too_many_tries', message);

/** The account's own password again, for something that can't be undone. Wrong tries count per account.
 *  proof: instead of it, that Steam has just said who this is (steam.mjs): an account made through Steam has no password. */
export async function confirmPassword(account, password, ctx, proof) {
  const { confirm } = limitsFor(ctx);
  if (!confirm.take(account.id)) throw tooMany('Too many wrong passwords. Wait a minute and try again.');
  if (proof !== undefined) { if (!useProof(ctx, account.id, proof)) throw fail(403, 'bad_login', 'Steam\'s answer has run out. Confirm through Steam once more.'); } else if (!isPassword(password) || !await checkPassword(password, account.passHash)) throw fail(403, 'bad_login', 'That password is not right.');
  confirm.giveBack(account.id);
}

// ---------- checks
export const isPassword = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 72;
const isObject = (b) => b && typeof b === 'object' && !Array.isArray(b);

export function checkServerPassword(body, ctx, ip) {
  const want = String(ctx.config?.server?.password ?? '');
  if (!want) return;
  const sum = (s) => crypto.createHash('sha256').update(s).digest();
  if (typeof body.serverPassword !== 'string' || !crypto.timingSafeEqual(sum(body.serverPassword), sum(want))) {
    // a friend who can't get in calls the host: then the window has said why
    if (body.serverPassword && limitsFor(ctx).told.take(addressKey(ip))) ctx.log?.info(`Somebody at ${ip} tried a wrong join password.`);
    throw fail(403, 'bad_server_password', 'This server needs a join password, and that one is not right. Ask whoever runs the server for it.');
  }
}

export function banMessage(account, now = Date.now()) {
  if (!(account.bannedUntil > now)) return null;
  const mins = Math.ceil((account.bannedUntil - now) / 60_000), days = mins / 1440;
  const [n, word] = mins < 120 ? [mins, 'minute'] : mins < 2880 ? [Math.round(mins / 60), 'hour'] : [Math.round(days), 'day'];
  const until = days > 3650 ? '' : ` until ${new Date(account.bannedUntil).toISOString().slice(0, 16).replace('T', ' ')} UTC (${n} more ${word}${n === 1 ? '' : 's'})`;
  return `This account is banned${until}.${account.banReason ? ` Reason: ${account.banReason}` : ''}`;
}

export function accountForToken(token, ctx) {
  const s = ctx.db.sessions.get(token), account = s && ctx.db.accounts.byId(s.accountId);
  if (!account) return { code: 'bad_token', message: 'Your login has run out. Please log in again.' };
  const banned = banMessage(account);
  return banned ? { code: 'banned', message: banned } : { account };
}
export function requireAccount(req, ctx) {
  const r = accountForToken(req.token, ctx);
  if (!r.account) throw fail(r.code === 'banned' ? 403 : 401, r.code, r.message);
  return r.account;
}

// ---------- routes
async function register(req, body, ctx) {
  if (!isObject(body)) throw badRequest('Send an account name and a password.');
  const { account, password } = body, email = body.email === '' ? null : body.email ?? null;
  if (typeof account !== 'string' || !ACCOUNT_NAME.test(account)) throw badRequest('An account name is 3 to 20 letters, digits or _.');
  if (!isPassword(password)) throw badRequest('A password is 8 to 72 characters.');
  if (password.toLowerCase() === account.toLowerCase()) throw badRequest('The password can\'t be the account name.');
  if (email !== null && (typeof email !== 'string' || !EMAIL.test(email))) throw badRequest('That email address doesn\'t look right.');
  const { register: limit } = limitsFor(ctx), key = addressKey(req.ip);
  if (!limit.take(key)) throw tooMany('Too many tries at making an account from here. Try again in an hour.');
  checkServerPassword(body, ctx, req.ip);
  const ok = { status: 200, json: { ok: true } }, before = () => madeBefore(ctx, 'account', account.toLowerCase(), body.once) && (limit.giveBack(key), true);
  if (before()) return ok;
  // a taken name doesn't use up a try, but asking for name after name to find out who plays here does run out
  const taken = () => { if (limitsFor(ctx).names.take(key)) limit.giveBack(key); return fail(409, 'name_taken', 'That account name is taken. Pick another one.'); };
  // a name that server.ini makes an admin can't be grabbed by a stranger: it's made in the server window (admin.mjs)
  const forAdmin = (ctx.config?.admin?.accounts || []).some((n) => n.toLowerCase() === account.toLowerCase());
  if (forAdmin || ctx.db.accounts.byName(account)) throw taken();
  const passHash = await hashPassword(password);
  let made;
  try { made = ctx.db.accounts.create({ name: account, passHash, email }); } catch (e) { if (e.code === 'name_taken' && before()) return ok; throw e.code === 'name_taken' ? taken() : e; }
  rememberMade(ctx, 'account', account.toLowerCase(), body.once, true);
  ctx.db.audit.add('register', { accountId: made.id, detail: { ip: req.ip } });
  return ok;
}

function newToken(accountId, ip, ctx) {
  const token = crypto.randomBytes(32).toString('base64url');
  ctx.db.sessions.create({ token, accountId, expiresAt: Date.now() + SESSION_MS, ip });
  return token;
}
/** After a new password: whoever is playing on that account has to log in again (their tokens are gone already). */
export function signOut(accountId, ctx) {
  const message = 'The password of this account was changed. Please log in again.';
  for (const s of [...(ctx.players?.values() ?? [])]) if (s.account?.id === accountId) { s.send({ t: 'kick', message }); s.close(4001, message); }
}

/** A player's own new password. Everyone else on the account is logged out; the one who asked gets a new token. */
async function changePassword(req, body, ctx) {
  const account = requireAccount(req, ctx);
  if (!isObject(body) || !isPassword(body.newPassword)) throw badRequest('A password is 8 to 72 characters.');
  if (body.newPassword.toLowerCase() === account.name.toLowerCase()) throw badRequest('The password can\'t be the account name.');
  if (body.newPassword === body.password) throw badRequest('That is the password you have now.');
  await confirmPassword(account, body.password, ctx, body.proof);
  const passHash = await hashPassword(body.newPassword);
  if (requireAccount(req, ctx).passHash !== account.passHash) throw fail(401, 'bad_token', 'Your login has run out. Please log in again.');   // changed or banned meanwhile
  let token;
  ctx.db.transaction(() => {
    ctx.db.accounts.setPassHash(account.id, passHash);
    ctx.db.sessions.removeForAccount(account.id);
    token = newToken(account.id, req.ip, ctx);
    ctx.db.audit.add('password_changed', { accountId: account.id, detail: { ip: req.ip } });
  });
  signOut(account.id, ctx);
  return { status: 200, json: { token } };
}

async function login(req, body, ctx) {
  if (!isObject(body) || typeof body.account !== 'string' || typeof body.password !== 'string') throw badRequest('Send an account name and a password.');
  const { login: limit } = limitsFor(ctx), key = addressKey(req.ip);
  // counted before the slow password check, so many tries sent at once can't slip past; given back when it's right
  if (!limit.take(key)) throw tooMany('Too many failed logins. Wait a minute and try again.');
  checkServerPassword(body, ctx, req.ip);
  const known = ACCOUNT_NAME.test(body.account) ? ctx.db.accounts.byName(body.account) : null;
  const right = await checkPassword(isPassword(body.password) ? body.password : '', known ? known.passHash : await dummyHash());
  if (!known || !right) {
    ctx.db.audit.add('login_failed', { accountId: known ? known.id : null, detail: { ip: req.ip } });
    throw fail(401, 'bad_login', 'Account name or password is not right. Check both and try again.');
  }
  limit.giveBack(key);
  const account = ctx.db.accounts.byId(known.id), banned = banMessage(account);   // read again: it may have changed meanwhile
  if (account.passHash !== known.passHash) throw fail(401, 'bad_login', 'Account name or password is not right. Check both and try again.');   // changed while this one was checked
  if (banned) throw fail(403, 'banned', banned);
  return { status: 200, json: logIn(account, req, ctx) };
}
/** Somebody has shown who they are: what the page gets. kind: how, for the log of logins */
export function logIn(account, req, ctx, kind = 'login') {
  const banned = banMessage(account); if (banned) throw fail(403, 'banned', banned);
  let token;
  ctx.db.transaction(() => {
    token = newToken(account.id, req.ip, ctx);
    ctx.db.accounts.touchLogin(account.id);
    ctx.db.audit.add(kind, { accountId: account.id, detail: { ip: req.ip } });
  });
  return { token, characters: ctx.db.characters.listForAccount(account.id) };
}

function logout(req, body, ctx) {
  if (req.token) ctx.db.sessions.remove(req.token);
  return { status: 200, json: { ok: true } };
}

export const routes = [
  { method: 'POST', path: '/api/register', handler: register },
  { method: 'POST', path: '/api/login', handler: login },
  { method: 'POST', path: '/api/logout', handler: logout },
  { method: 'POST', path: '/api/password', handler: changePassword },
];

/** A new join password counts for everybody, also for who logged in before it (L109): they log in once more, with it. */
async function joinPasswordChanged(ctx) {
  const now = String(ctx.config?.server?.password ?? ''), was = ctx.db.kv.get('join_password');
  if (now ? was && await checkPassword(now, was) : !was) return;
  ctx.db.kv.set('join_password', now ? await hashPassword(now) : null);
  if (now && ctx.db.sessions.clear()) ctx.log?.info('The join password is new, so everybody has to log in again.');
}

export async function start(ctx) {
  await dummyHash();   // made now, so the first wrong login isn't slower than the rest
  await joinPasswordChanged(ctx);
}
