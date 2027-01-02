// Characters (S11): list, create, delete, load when a player enters, save while they play and when they leave.
// HTTP shapes are in PROTOCOL.md, tables in DATABASE.md, wiring in WIRING.md.
//
// For S13 (players): loadForEnter, cleanLook, playerLook. For everyone: maxHp, maxMana, saveSession.
// What a character owns and has learned is `character.data.inv`, the same shape as the game's own save, so the game's
// Inventory class can work on it. The experience in there is the real one: `xp` and `level` are copied from it on save.

import { ferryOf, inUse, takeBack } from './players.mjs';
import { accountForToken, confirmPassword, fail, madeBefore, rememberMade, requireAccount } from './accounts.mjs';

export const MAX_CHARACTERS = 10;
const badRequest = (message) => fail(400, 'bad_request', message);
const isObject = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

// ---------- names
const NAME = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
const STAFF = /\b(admin|administrator|gm|gamemaster|game master|moderator|mod|god|server|system)\b/i;
const reservedFor = new WeakMap();   // the game's creature and NPC names, so nobody can pass for one
function reserved(ctx) {
  let set = reservedFor.get(ctx.game);
  if (!set) {
    const names = [...Object.keys(ctx.game['app/data/monsters.js'].MONSTERS)];
    for (const [key, n] of Object.entries(ctx.game['app/data/npcs.js'].NPCS)) names.push(key, n.name);
    reservedFor.set(ctx.game, set = new Set(names.map((n) => n.toLowerCase())));
  }
  return set;
}
/** The name as it will be saved ("bob the brave" becomes "Bob the brave"), or throws. */
export function cleanName(name, ctx) {
  if (typeof name !== 'string' || name.length < 3 || name.length > 20 || !NAME.test(name)) {
    throw badRequest('A character name is 3 to 20 letters, with single spaces between words.');
  }
  if (STAFF.test(name) || reserved(ctx).has(name.toLowerCase())) throw badRequest('That name can\'t be used. Pick another one.');
  return name[0].toUpperCase() + name.slice(1);
}

// ---------- looks
const HEX = /^#[0-9a-f]{6}$/i;
const DEFAULT_SKIN = '#ffcc99';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const palettes = new WeakMap();   // skin set -> its colours
function paletteOf(set) {
  let p = palettes.get(set);
  if (!p) {
    p = [];
    for (let v = 0; v <= 24; v++) for (let u = 0; u <= 96; u++) p.push(rgb(set.color(u / 96, v / 24)));
    palettes.set(set, p);
  }
  return p;
}
/** Is this skin colour on a palette the character has? The colourful ones are quest rewards. */
function ownsSkin(color, character, ctx) {
  if (color.toLowerCase() === DEFAULT_SKIN) return true;
  const have = (character.data && character.data.skins) || {}, c = rgb(color);
  return ctx.game['app/ui/skin-palette.js'].SKIN_SETS.some((s) => (s.id === 'real' || have[s.id] === true)
    && paletteOf(s).some((p) => Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) + Math.abs(p[2] - c[2]) <= 18));
}
const between = (v, min, max, normal) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v * 1000) / 1000)) : normal);
/** How the class outfit is worn: its style, a hat, the add-ons earned from the Oracle, and the colours of each part. */
function cleanDress(dress, character, ctx) {
  const { OUTFITS, HATS, COLOR_PARTS, OUTFIT_PALETTE } = ctx.game['app/view/outfits.js'];
  const outfit = OUTFITS.find((o) => o.key === character.vocation), style = outfit?.styles?.find((s) => s.id === dress.style);
  const earned = character.data?.inv?.legends?.[character.vocation]?.quests?.addons?.done, asked = Array.isArray(dress.addons) ? dress.addons : [];
  const colors = {}, wanted = isObject(dress.colors) ? dress.colors : {};
  for (const part of COLOR_PARTS) for (const n of ['', '2', '3']) {
    const c = Object.hasOwn(wanted, part + n) ? wanted[part + n] : null;
    if (typeof c === 'string' ? HEX.test(c) : Number.isInteger(c) && c > 0 && c < OUTFIT_PALETTE.length) colors[part + n] = c;
  }
  return {
    style: style ? style.id : '',
    hat: HATS.some((h) => h.id === dress.hat) ? dress.hat : '',
    addons: ((style || outfit)?.pieces || []).filter((p) => p.addon && asked.includes(p.id) && Array.isArray(earned) && earned.includes(`${style ? style.id : ''}:${p.id}`)).map((p) => p.id),
    colors,
  };
}
/** A look made only of things the game has and this character may wear. Anything else becomes the default. */
export function cleanLook(look, character, ctx) {
  const l = isObject(look) ? look : {}, hair = isObject(l.hair) ? l.hair : {}, worn = isObject(l.worn) ? l.worn : {};
  const { HAIR_STYLES, BEARD_STYLES, STUDIO_HAIR_COLOR } = ctx.game['app/view/hair.js'];
  const { CLOTH_PARTS, CLOTH_COLORS } = ctx.game['app/view/clothes.js'];
  const dress = isObject(l.dress) ? cleanDress(l.dress, character, ctx) : character.look?.dress;   // left out: as it was
  // new characters own only the clothes they sewed (inv.sewn, decor.mjs). Those from before it existed were all given the full set, and keep it
  const sewn = character.data?.inv?.sewn, owns = (part) => !isObject(sewn) || sewn[part] === true;
  const one = (list, id) => (list.some((x) => x.id === id) ? id : null);
  return {
    height: between(l.height, 0.9, 1.1, 1),
    build: between(l.build, -1, 1, 0),
    skin: typeof l.skin === 'string' && HEX.test(l.skin) && ownsSkin(l.skin, character, ctx) ? l.skin.toLowerCase() : DEFAULT_SKIN,
    hair: { style: one(HAIR_STYLES, hair.style), beard: one(BEARD_STYLES, hair.beard), color: typeof hair.color === 'string' && HEX.test(hair.color) ? hair.color.toLowerCase() : STUDIO_HAIR_COLOR },
    worn: Object.fromEntries(Object.entries(CLOTH_PARTS).filter(([part]) => owns(part)).map(([part, p]) => [part, CLOTH_COLORS.includes(worn[part]) ? worn[part] : p.color])),
    wear: l.wear !== false,
    outfit: l.outfit === character.vocation ? character.vocation : 'none',
    ...(dress && { dress }),
  };
}
/** What other players need to draw this one (PlayerLook in PROTOCOL.md). */
export function playerLook(session) {
  const c = session.character, p = session.pos || c, L = c.data.inv?.legends?.[c.vocation], e = (L && L.equip) || {};
  const h = e.head === 5461 ? 5461 : null;   // the helmet of the deep is the only one that shows on others (F81)
  return {
    id: c.id, name: c.name, vocation: c.vocation, level: c.level, x: p.x, y: p.y, z: p.z, yaw: p.yaw,
    ...(session.eyes && { eyes: session.eyes }),
    look: { ...c.look, gear: { w: e.weapon ?? null, s: e.shield ?? null, p: e.pack ?? null, h } },
  };
}

// ---------- a new character
// As in single player: a level 1 human ('none') with nothing but themselves. At level 8 the Oracle gives them a class
// (becomeClass in inventory.mjs), and every class has a record of its own in data.inv.legends.
/** The game's own Inventory working on `data` (a character's data.inv), without the browser storage it normally uses. */
export function openInventory(ctx, data, vocation) {
  const inv = new (ctx.game['app/game/inventory.js'].Inventory)();
  inv.save = () => {};   // the modules share one pretend browser storage, so nothing may be written there
  inv.data = data;
  data.legends ||= {}; data.chest ||= [];
  if (!Array.isArray(data.constellation)) data.constellation = [];
  inv.perks = ctx.game['app/data/constellation.js'].constellationBonuses(data.constellation);
  inv.setLegend(vocation);
  return inv;
}
function readProgress(c, ctx) {
  const L = c.data.inv?.legends?.[c.vocation];
  if (!L || !Number.isFinite(L.exp)) return;
  c.xp = L.exp; c.level = ctx.game['app/game/inventory.js'].levelFor(L.exp);
}
export const maxHp = (c, ctx) => ctx.game['app/data/vocations.js'].maxHpFor(c.vocation, c.level)
  + (ctx.game['app/data/constellation.js'].constellationBonuses(c.data.inv?.constellation || []).hp || 0);
export const maxMana = (c, ctx) => ctx.game['app/data/vocations.js'].maxManaFor(c.vocation, c.level);

// ---------- routes
const summary = ({ id, name, vocation, level, area, lastSeen }) => ({ id, name, vocation, level, area, lastSeen });

function list(req, body, ctx) {
  const account = requireAccount(req, ctx);
  return { status: 200, json: { characters: ctx.db.characters.listForAccount(account.id).map(summary) } };
}

function create(req, body, ctx) {
  const account = requireAccount(req, ctx);
  if (!isObject(body)) throw badRequest('Send a name and a look.');
  const name = cleanName(body.name, ctx), vocation = 'none', who = `${account.id} ${name.toLowerCase()}`;
  const before = ctx.db.characters.byId(madeBefore(ctx, 'character', who, body.once) ?? 0);   // L172: the same wish again, because the answer got lost
  if (before && before.accountId === account.id) return { status: 200, json: { character: summary(before) } };
  if (ctx.db.characters.countForAccount(account.id) >= MAX_CHARACTERS) throw fail(409, 'full', `An account can have ${MAX_CHARACTERS} characters. Delete one to make room.`);
  const c = { accountId: account.id, name, vocation, data: { inv: structuredClone(openInventory(ctx, {}, vocation).data) }, area: ctx.config.world.start_area };
  c.data.inv.sewn = {};   // nothing on: the first clothes are sewn from fiber
  readProgress(c, ctx);
  c.look = cleanLook(body.look, c, ctx);
  c.hp = maxHp(c, ctx); c.mana = maxMana(c, ctx);
  const { x, y, z, yaw } = ctx.world.spawnPoint(c.area);
  Object.assign(c, { x, y, z, yaw });
  let made;
  try { made = ctx.db.characters.create(c); } catch (e) { throw e.code === 'name_taken' ? fail(409, 'name_taken', 'That name is taken. Pick another one.') : e; }
  rememberMade(ctx, 'character', who, body.once, made.id);
  ctx.db.audit.add('character_created', { accountId: account.id, characterId: made.id, detail: { name, vocation } });
  return { status: 200, json: { character: summary(made) } };
}

async function remove(req, body, ctx) {
  const account = requireAccount(req, ctx), id = /^\d{1,15}$/.test(req.params.id) ? Number(req.params.id) : 0;
  const mine = () => { const c = ctx.db.characters.byId(id); return c && c.accountId === account.id ? c : null; };
  const missing = () => fail(404, 'bad_request', 'You have no such character.');
  if (!mine()) throw missing();
  await confirmPassword(account, isObject(body) ? body.password : null, ctx, isObject(body) ? body.proof : undefined);
  if (ctx.players.has(id)) throw fail(409, 'in_use', 'That character is in the world. Log it out first.');
  const c = mine();
  if (!c || !ctx.db.characters.remove(id)) throw missing();
  unsavedOf(ctx).delete(id);
  ctx.db.audit.add('character_deleted', { accountId: account.id, characterId: id, detail: { name: c.name, ip: req.ip } });
  return { status: 200, json: { ok: true } };
}

export const routes = [
  { method: 'GET', path: '/api/characters', handler: list },
  { method: 'POST', path: '/api/characters', handler: create },
  { method: 'DELETE', path: '/api/characters/:id', handler: remove },
];

// ---------- saving
const unsaved = new WeakMap();   // ctx -> Map id -> a character that left but couldn't be saved yet (a full disk, say)
const unsavedOf = (ctx) => { let m = unsaved.get(ctx); if (!m) unsaved.set(ctx, m = new Map()); return m; };

function write(c, ctx) {
  try {
    readProgress(c, ctx);
    if (ctx.db.characters.save(c)) return true;
    ctx.log.error(`${c.name} (${c.id}) was not saved: a newer copy is in the database`);
    return true;   // trying again can't help
  } catch (e) { ctx.log.error(`${c.name} (${c.id}) could not be saved, will try again`, e); return false; }
}
/** Bring session.character up to date with where the player is and what they earned. */
export function syncSession(session, ctx) {
  const c = session.character, p = session.pos;
  if (session.area) c.area = session.area;
  if (p && [p.x, p.y, p.z].every(Number.isFinite)) { c.x = p.x; c.y = p.y; c.z = p.z; if (Number.isFinite(p.yaw)) c.yaw = p.yaw; }
  readProgress(c, ctx);
  const ferry = ferryOf(session); if (ferry) (c.data ||= {}).ferry = ferry; else if (c.data) delete c.data.ferry;   // M46: on a turtle's back
  return c;
}
/** Save the character of one player in the world. */
export const saveSession = (session, ctx) => !session.character || write(syncSession(session, ctx), ctx);
function saveAll(ctx) {
  for (const [id, c] of unsavedOf(ctx)) if (write(c, ctx)) unsavedOf(ctx).delete(id);
  for (const s of ctx.players.values()) saveSession(s, ctx);
}

/** For `enter`: { ok: true, account, character } or { ok: false, code, message }. */
export function loadForEnter(ctx, { token, characterId }) {
  const { account, code, message } = accountForToken(token, ctx);
  if (!account) return { ok: false, code, message };
  // closed the game in a fight, and their body still stands there (L157): it's theirs again. Another character of the account has to wait
  let stays = 0;
  for (const s of ctx.players.values()) if (s.stays && s.account?.id === account.id) {
    if (s.character.id !== characterId) return { ok: false, code: 'in_fight', message: `${s.character.name} is still in a fight with a player and stays in the world for another ${Math.max(1, Math.ceil((s.stays - Date.now()) / 1000))} seconds. Play ${s.character.name}, or wait until then.` };
    stays = takeBack(ctx, s);
    break;
  }
  const late = unsavedOf(ctx).get(characterId);
  if (late) {
    if (!write(late, ctx)) return { ok: false, code: 'server_error', message: 'Your character could not be saved yet. Try again in a minute.' };
    unsavedOf(ctx).delete(characterId);
  }
  const c = Number.isSafeInteger(characterId) ? ctx.db.characters.byId(characterId) : null;
  if (!c || c.accountId !== account.id) return { ok: false, code: 'bad_token', message: 'You have no such character.' };
  for (const s of ctx.players.values()) {
    if (s.account?.id === account.id) return { ok: false, ...inUse(s) };
  }
  readProgress(c, ctx);
  if (!(c.hp > 0)) { const { x, y, z, yaw } = ctx.world.spawnPoint(); Object.assign(c, { area: ctx.config.world.start_area, x, y, z, yaw, hp: maxHp(c, ctx) }); }
  c.hp = Math.min(c.hp, maxHp(c, ctx)); c.mana = Math.max(0, Math.min(c.mana, maxMana(c, ctx)));
  return { ok: true, account, character: c, stays };
}

export function start(ctx) {
  ctx.on('player:leave', (session) => {
    if (session.character && !saveSession(session, ctx)) unsavedOf(ctx).set(session.character.id, session.character);
  });
  ctx.on('save', () => saveAll(ctx));   // main.mjs sends it every minute and when the server stops
}
export function stop(ctx) { saveAll(ctx); }

// What someone earns, spends, finds or loses is saved at once (inventory.mjs change()). Where they stand and their health and
// mana are saved here: every SAVE_MS while they change, a few players a tick, so a server that is stopped by force puts
// everyone back within a few steps of where they were (L25).
export const SAVE_MS = 5000;
const A_TICK = 3, last = new WeakMap();   // session -> what was saved
const where = ({ character: c, area, pos: p }) => `${area} ${p.x} ${p.y} ${p.z} ${c.hp} ${c.mana}`;
export function tick(ctx) {
  let n = 0;
  for (const s of ctx.players.values()) {
    if (!s.character || !s.pos || ctx.tick.now - s.character.lastSeen < SAVE_MS || last.get(s) === where(s)) continue;
    last.set(s, where(s));
    saveSession(s, ctx);
    if (++n >= A_TICK) return;
  }
}
