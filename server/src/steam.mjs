// "Sign in through Steam" for browser players (M53). Steam is asked with OpenID 2.0: no key and no Steamworks account are needed.
// Off unless server.ini says [steam] login = true and address = the one address friends open. Calls: PROTOCOL.md. Setting it up: HOSTING.md.
//
// How it goes, and why each step is there:
//   1. POST /api/steam/start    the page asks to begin. Here the join password counts, and the tries of an address. The answer is Steam's address, and
//                               a cookie that only these calls get: whoever comes back must be the browser that left. (A link from a stranger that
//                               signs you in as the stranger doesn't work, and neither does an answer that somebody else caught.)
//   2. the browser goes to Steam, signs in there, and Steam sends it to GET /api/steam/back with a signed answer in the address.
//   3. we ask Steam itself whether it gave that answer (check_authentication). Nothing the browser says is believed without that. Every sign-in has a
//                               return address of its own, which Steam signs, and is used up by its first answer.
//   4. the browser goes back to the game, and the page fetches the login with POST /api/steam/finish. So the token is never part of an address.
// A SteamID is text everywhere: it is too large for a JavaScript number.
import crypto from 'node:crypto';
import { ACCOUNT_NAME, badRequest, banMessage, checkPassword, checkServerPassword, confirmPassword, dummyHash, fail, hashPassword, isPassword, limitsFor, logIn, requireAccount } from './accounts.mjs';
import { addressKey, Limiter } from './limiter.mjs';

const NS = 'http://specs.openid.net/auth/2.0', ANY = `${NS}/identifier_select`;
export const STEAM = { login: 'https://steamcommunity.com/openid/login', id: 'https://steamcommunity.com/openid/id/' };
const STEAM_ID = /^7656119\d{10}$/;      // a person's account; groups and game servers have other numbers
const ALIVE = 10 * 60_000, PROOF = 5 * 60_000, MOST = 2000, ASK_MS = 10_000, COOKIE = 'll_steam';
const SIGNED = ['op_endpoint', 'claimed_id', 'identity', 'return_to', 'response_nonce', 'assoc_handle'];

const states = new WeakMap();   // ctx -> { tries: fingerprint of the cookie -> one sign-in, proofs, nonces, starts }
const stateOf = (ctx) => { let s = states.get(ctx); if (!s) states.set(ctx, s = { tries: new Map(), proofs: new Map(), nonces: new Map(), starts: new Limiter(20, 600_000) }); return s; };
const word = () => crypto.randomBytes(32).toString('base64url'), sum = (s) => crypto.createHash('sha256').update(String(s)).digest('base64url');
const steamOf = (ctx) => ctx.config.steam?.provider ?? STEAM;      // (the tests have a Steam of their own; server.ini can't name one)
export const steamOn = (ctx) => !!(ctx.config?.steam?.login && ctx.config.steam.address);
const mustBeOn = (ctx) => { if (!steamOn(ctx)) throw fail(404, 'bad_request', 'This server has no sign-in through Steam.'); };
const old = () => fail(410, 'steam_expired', 'That took too long, or it was used already. Press "Sign in through Steam" again.');

/** the oldest go first: those that ran out, then the rest if there are too many */
function tidy(map, ms) { for (const [k, v] of map) { if (map.size < MOST && Date.now() - v.at < ms) break; map.delete(k); } }
const cookieOf = (req) => new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})(?:;|$)`).exec(req.headers?.cookie || '')?.[1] ?? null;
const cookie = (ctx, value, secs) => `${COOKIE}=${value}; Path=/api/steam; Max-Age=${secs}; HttpOnly; SameSite=Lax${ctx.config.steam.address.startsWith('https:') ? '; Secure' : ''}`;
/** the sign-in that this browser began, or null */
function mine(req, ctx) {
  const key = cookieOf(req), t = key ? stateOf(ctx).tries.get(sum(key)) : null;
  return t && Date.now() - t.at < ALIVE ? t : null;
}
/** the page must be open at the address Steam sends people back to: the cookie belongs to that one */
function atHome(req, ctx) {
  const origin = req.headers?.origin;
  if (origin && origin !== ctx.config.steam.address) throw fail(409, 'steam_address', `To sign in through Steam, open the game at ${ctx.config.steam.address}`);
}

/** { confirm: true } with a login: Steam says once more that it is you, in place of the account's password */
async function start(req, body, ctx) {
  mustBeOn(ctx); atHome(req, ctx);
  const S = stateOf(ctx), account = body.confirm === true ? requireAccount(req, ctx) : null;
  if (!S.starts.take(addressKey(req.ip))) throw fail(429, 'too_many_tries', 'Too many tries. Wait a few minutes and try again.');
  if (account && !ctx.db.steam.forAccount(account.id)) throw badRequest('This account is not linked to Steam.');
  if (!account) checkServerPassword(body, ctx, req.ip);
  tidy(S.tries, ALIVE);
  const id = word(), key = word(), back = `${ctx.config.steam.address}/api/steam/back?s=${id}`;
  S.tries.set(sum(key), { id, in: sum(key), back, at: Date.now(), step: 'sent', confirm: account?.id ?? null, steamId: null });
  const ask = new URLSearchParams({ 'openid.ns': NS, 'openid.mode': 'checkid_setup', 'openid.return_to': back, 'openid.realm': ctx.config.steam.address, 'openid.identity': ANY, 'openid.claimed_id': ANY });
  return { status: 200, json: { url: `${steamOf(ctx).login}?${ask}` }, headers: { 'Set-Cookie': cookie(ctx, key, ALIVE / 1000) } };
}

/** What Steam's answer says, if it is one for this sign-in: its fields, without believing them yet. Throws why not. */
export function readAnswer(query, { back, provider = STEAM }) {
  const q = new URLSearchParams(query), f = {};
  for (const [k, v] of q) if (k.startsWith('openid.')) { const n = k.slice(7); if (Object.hasOwn(f, n)) throw new Error(`${n} twice`); f[n] = v; }
  if (f.mode === 'cancel') return { cancelled: true };
  if (f.ns !== NS || f.mode !== 'id_res') throw new Error('not an answer');
  if (f.op_endpoint !== provider.login) throw new Error('not from Steam');
  if (f.return_to !== back) throw new Error('another return address');
  const signed = (f.signed || '').split(','); for (const n of SIGNED) if (!signed.includes(n) || !f[n]) throw new Error(`${n} is not signed`);
  if (f.claimed_id !== f.identity || !f.claimed_id.startsWith(provider.id)) throw new Error('no SteamID');
  const steamId = f.claimed_id.slice(provider.id.length);
  if (!STEAM_ID.test(steamId)) throw new Error('no SteamID');
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ[\x21-\x7e]{0,235}$/.test(f.response_nonce)) throw new Error('no moment in it');
  return { steamId, nonce: f.response_nonce, fields: f };
}

/** Asks Steam whether it gave this answer. true or false; throws when Steam can't be reached. */
async function askSteam(fields, provider) {
  const body = new URLSearchParams(Object.entries(fields).map(([k, v]) => [`openid.${k}`, k === 'mode' ? 'check_authentication' : v]));
  const r = await fetch(provider.login, { method: 'POST', body, redirect: 'error', signal: AbortSignal.timeout(ASK_MS), headers: { Accept: 'text/plain' } });
  if (!r.ok) throw new Error(`Steam answered ${r.status}`);
  let text = ''; for await (const part of r.body) { text += Buffer.from(part).toString('latin1'); if (text.length > 4096) throw new Error('Steam answered too much'); }
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (!lines.some((l) => l.startsWith('is_valid:'))) throw new Error('Steam answered something else');
  return lines.filter((l) => l.startsWith('is_valid:')).join() === 'is_valid:true' && lines.includes(`ns:${NS}`);
}

/** Steam sends the browser here. It always goes on to the game, which then asks with finish what came of it. */
async function back(req, body, ctx) {
  mustBeOn(ctx);
  const on = { status: 303, json: {}, headers: { Location: `${ctx.config.steam.address}/#steam`, 'Referrer-Policy': 'no-referrer' } }, S = stateOf(ctx);
  const query = (req.url || '').split('?')[1] || '', t = mine(req, ctx), provider = steamOf(ctx);
  if (!t || t.step !== 'sent' || new URLSearchParams(query).getAll('s').join() !== t.id) return on;   // finish says that it ran out
  t.step = 'asking';                                                                                    // used up, whatever comes of it
  const no = (why, code, message) => { t.step = 'no'; t.why = fail(code === 'steam_down' ? 503 : 403, code, message); if (why) ctx.db.audit.add('steam_failed', { accountId: null, detail: { ip: req.ip, why } }); return on; };
  let a; try { a = readAnswer(query, { back: t.back, provider }); } catch (e) { return no(e.message, 'steam_no', 'Steam\'s answer was not right, so nobody was signed in. Try again.'); }
  if (a.cancelled) return no(null, 'steam_cancelled', 'You didn\'t sign in at Steam.');
  tidy(S.nonces, ALIVE * 6);
  if (S.nonces.has(a.nonce)) return no('repeated', 'steam_no', 'Steam\'s answer was used already. Try again.');
  S.nonces.set(a.nonce, { at: Date.now() });
  let right; try { right = await askSteam(a.fields, provider); } catch (e) { ctx.log?.warn(`Steam could not be asked about a sign-in: ${e.message}`); return no(null, 'steam_down', 'Steam can\'t be reached right now. Try again later, or log in with your account name and password.'); }
  if (!right) return no('not given by Steam', 'steam_no', 'Steam says that it didn\'t give this answer, so nobody was signed in. Try again.');
  t.steamId = a.steamId; t.step = 'yes'; t.at = Math.max(t.at, Date.now() - ALIVE / 2);   // (at least five minutes to pick a name)
  return on;
}

const gone = (ctx, t, answer) => { stateOf(ctx).tries.delete(t.in); return { ...answer, headers: { 'Set-Cookie': cookie(ctx, '', 0) } }; };

/** What came of it. {}: you're in, or `new` when this Steam account has none here yet. { account }: make one with this name. { account, password }: link the one you have. */
async function finish(req, body, ctx) {
  mustBeOn(ctx); atHome(req, ctx);
  const t = mine(req, ctx); for (let i = 0; i < 60 && t?.step === 'asking'; i++) await new Promise((y) => setTimeout(y, 200));      // somebody reloaded while we were asking Steam
  if (!t || t.step === 'sent' || t.step === 'asking') throw old();
  if (t.step === 'no') { const why = t.why; stateOf(ctx).tries.delete(t.in); throw why; }
  if (t.confirm !== null) {
    const account = requireAccount(req, ctx), link = ctx.db.steam.forAccount(account.id);
    if (account.id !== t.confirm || link?.steamId !== t.steamId) { stateOf(ctx).tries.delete(t.in); throw fail(403, 'steam_other', 'That is another Steam account than the one this account is linked to.'); }
    const proof = word(), { proofs } = stateOf(ctx); tidy(proofs, PROOF); proofs.set(proof, { at: Date.now(), accountId: account.id });
    return gone(ctx, t, { status: 200, json: { proof } });
  }
  const enter = (accountId, kind) => { const account = ctx.db.accounts.byId(accountId); return gone(ctx, t, { status: 200, json: { ...logIn(account, req, ctx, kind), account: account.name, hasPassword: ctx.db.steam.forAccount(accountId).hasPassword } }); };
  const link = ctx.db.steam.byId(t.steamId);
  if (link) return enter(link.accountId, 'login_steam');
  if (body.account === undefined) return { status: 200, json: { new: true } };
  if (typeof body.account !== 'string' || !ACCOUNT_NAME.test(body.account)) throw badRequest('An account name is 3 to 20 letters, digits or _.');
  const L = limitsFor(ctx), home = addressKey(req.ip);

  if (body.password !== undefined) {      // the account you have: its password, once
    if (!L.login.take(home)) throw fail(429, 'too_many_tries', 'Too many failed logins. Wait a minute and try again.');
    const known = ctx.db.accounts.byName(body.account), right = await checkPassword(isPassword(body.password) ? body.password : '', known ? known.passHash : await dummyHash());
    if (!known || !right) { ctx.db.audit.add('login_failed', { accountId: known ? known.id : null, detail: { ip: req.ip } }); throw fail(401, 'bad_login', 'Account name or password is not right. Check both and try again.'); }
    L.login.giveBack(home);
    const now = ctx.db.accounts.byId(known.id), banned = banMessage(now);
    if (now.passHash !== known.passHash) throw fail(401, 'bad_login', 'Account name or password is not right. Check both and try again.');
    if (banned) throw fail(403, 'banned', banned);
    if (ctx.db.steam.forAccount(known.id)) throw fail(409, 'steam_linked', 'That account is linked to another Steam account already.');
    if (!stateOf(ctx).tries.has(t.in) || ctx.db.steam.byId(t.steamId)) throw old();      // another answer of this page, or another window, was quicker
    ctx.db.steam.link({ steamId: t.steamId, accountId: known.id, hasPassword: true });
    ctx.db.audit.add('steam_linked', { accountId: known.id, detail: { ip: req.ip } });
    return enter(known.id, 'login_steam');
  }

  // a new one. Its password is one that nobody knows: pass_hash can't be empty, and so a login with a password looks and takes the same as for any other
  if (!L.register.take(home)) throw fail(429, 'too_many_tries', 'Too many tries at making an account from here. Try again in an hour.');
  const taken = () => { if (L.names.take(home)) L.register.giveBack(home); return fail(409, 'name_taken', 'That account name is taken. Pick another one.'); };
  if ((ctx.config.admin?.accounts || []).some((n) => n.toLowerCase() === body.account.toLowerCase()) || ctx.db.accounts.byName(body.account)) throw taken();
  const passHash = await hashPassword(word());
  if (!stateOf(ctx).tries.has(t.in) || ctx.db.steam.byId(t.steamId)) throw old();
  let made;
  try {
    ctx.db.transaction(() => {
      made = ctx.db.accounts.create({ name: body.account, passHash });
      ctx.db.steam.link({ steamId: t.steamId, accountId: made.id, hasPassword: false });
      ctx.db.audit.add('register', { accountId: made.id, detail: { ip: req.ip, steam: true } });
    });
  } catch (e) { throw e.code === 'name_taken' ? taken() : e; }
  return enter(made.id, 'login_steam');
}

/** true once for a proof that finish gave this account in the last five minutes */
export function useProof(ctx, accountId, proof) {
  const { proofs } = stateOf(ctx), p = typeof proof === 'string' ? proofs.get(proof) : null;
  if (!p || p.accountId !== accountId || Date.now() - p.at > PROOF) return false;
  return proofs.delete(proof);
}

function mineIs(req, body, ctx) {
  mustBeOn(ctx);
  const link = ctx.db.steam.forAccount(requireAccount(req, ctx).id);
  return { status: 200, json: { linked: !!link, hasPassword: link ? link.hasPassword : true } };
}
async function unlink(req, body, ctx) {
  mustBeOn(ctx);
  const account = requireAccount(req, ctx), link = ctx.db.steam.forAccount(account.id);
  if (!link) throw badRequest('This account is not linked to Steam.');
  if (!link.hasPassword) throw fail(409, 'steam_only', 'Set a password first. Without one, Steam is the only way into this account.');
  await confirmPassword(account, body.password, ctx);
  ctx.db.steam.unlink(account.id);
  ctx.db.audit.add('steam_unlinked', { accountId: account.id, detail: { ip: req.ip } });
  return { status: 200, json: { ok: true } };
}

export const routes = [
  { method: 'GET', path: '/api/steam', handler: mineIs },
  { method: 'POST', path: '/api/steam/start', handler: start },
  { method: 'GET', path: '/api/steam/back', handler: back },
  { method: 'POST', path: '/api/steam/finish', handler: finish },
  { method: 'POST', path: '/api/steam/unlink', handler: unlink },
];

export function begin(ctx) {
  const s = ctx.config?.steam; if (!s?.login) return;
  if (!s.address) ctx.log?.warn('Sign in through Steam stays off: [steam] login is true, but address is empty. Write the address your friends open, such as https://play.example.com');
  else ctx.log?.info(`Players can sign in through Steam, at ${s.address}`);
}
export { begin as start };
