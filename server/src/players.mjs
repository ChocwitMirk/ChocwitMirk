// Players in the world (S13): logging in with a character, moving, seeing each other, leaving.
//
// The game sends where it is up to 15 times a second. checkMove() decides whether a person could have got there since the last
// message; if not, the player is told where they really are (`fix`) and nobody else ever sees the wrong position.
//
// For other pieces:
//   nearby(ctx, session, metres)   the other players within that distance, in the same area
//   place(ctx, session, pos)       put a player somewhere (teleport, respawn); tells their game
//   ctx.players                    Map character id -> session, with session.pos { x, y, z, yaw }, session.area, session.anim

export const SEE = 90, UNSEE = 100;      // metres: a player appears inside the first and disappears outside the second
const SEND_HZ = 15;
const NUDGE = 1.5;                       // the first move after `welcome` may differ this much
const JUMP = 1.7;                        // the highest a jump takes your feet, with every perk
const FAST = 17;                         // m/s while going down: sliding (16) and diving with a glider (15)
const SLACK = 1.08;                      // clocks and rounding
const QUIET_MS = 400;                    // after a `fix`, moves already on their way are dropped without another one
const STUCK_MS = 4000;                   // refused for this long without a break: move them to a clear spot

// ---------- how fast may this character go

/** the fastest this character could move on foot (m/s), from the game's own numbers: sprint, perks and the speed spells they know */
export function topSpeed(game, character) {
  const { MOVE } = game['app/sim/config.js'], { SPELLS, CLASS_WHEEL } = game['app/data/spells.js'];
  const inv = (character.data && character.data.inv) || {};
  const perks = game['app/data/constellation.js'].constellationBonuses(Array.isArray(inv.constellation) ? inv.constellation : []);
  let haste = 1;
  for (const id of CLASS_WHEEL[character.vocation] || []) {
    const s = SPELLS[id];
    if (s && s.buff && s.buff.kind === 'speed' && (s.lvl || 1) <= character.level) haste = Math.max(haste, s.buff.mul);
  }
  const hunter = (perks.huntEye || 0) >= 3 ? 1.15 : 1;     // HUNT_EYE.speed in the game's main script
  return MOVE.sprintSpeed * (1 + (perks.sprint || 0)) * (1 + (perks.stride || 0)) * haste * hunter;
}

// ---------- could they have got there

const startMoving = (session, now) => { session.motion = { at: now, budget: 3, groundY: session.pos.y, air: 0, first: true, fixAt: -Infinity, badSince: null, refused: 0 }; };

/** climbing out of the water onto a steep bank (CLIMB_OUT in app/sim/controller.js): is there land that high close by? */
function bankAbove(w, x, y, z) {
  for (let r = 0.5; r <= 6.5; r += 0.5) for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (w.terrainHeight(x + Math.cos(a) * r, z + Math.sin(a) * r) >= y - 0.4) return true;
  }
  return false;
}

/** null when the move is fine (and the player is there now), or why not: 'area', 'speed', 'wall', 'floor', 'ceiling', 'water', 'flying' */
export function checkMove(ctx, session, to, now) {
  const m = session.motion, from = session.pos, area = session.area;
  if (to.area !== area) return 'area';
  if (session.topLevel !== session.character.level) { session.topLevel = session.character.level; session.topSpeed = topSpeed(ctx.game, session.character); }
  const dt = Math.max(0, Math.min(1.5, (now - m.at) / 1000));
  const len = Math.hypot(to.x - from.x, to.z - from.z);
  const accept = () => { session.pos = { x: to.x, y: to.y, z: to.z, yaw: to.yaw }; m.at = now; m.first = false; m.badSince = null; return null; };
  const land = (y = to.y) => { m.groundY = y; m.air = 0; };

  if (m.first && len <= NUDGE && Math.abs(to.y - from.y) <= NUDGE && !ctx.world.blocked(area, to.x, to.y, to.z, { r: 0.15, soft: false })) { land(); return accept(); }

  // speed: distance is earned with time, and a little can be saved up, so a hiccup in the connection doesn't count against you
  const top = SLACK * (len > 0.05 && from.y - to.y > len * 0.05 ? Math.max(FAST, session.topSpeed) : session.topSpeed);
  const budget = Math.min(top * 1.5, m.budget + dt * top);
  const far = len > budget;
  const why = far ? 'speed' : ctx.world.step(area, from, to);
  if (why) {
    if ((len > 1 || Math.abs(to.y - from.y) > 1) && ctx.world.ladder(area, from, to)) { land(); m.budget = 3; return accept(); }
    return why;
  }

  // height: on something, or in the air no higher than a jump from where you last stood, and coming down again
  const w = ctx.world.get(area).world, high = Math.max(from.y, to.y) + 0.42;
  const water = w.inSwimZone(to.x, to.z) ? w.waterAt(to.x, to.z, to.y) : undefined;
  const floor = Math.max(w.groundUnder(to.x, to.z, 0.3, high).h, water ?? -Infinity);
  if (to.y - floor <= 0.6) land(floor);
  else {
    const air = m.air + Math.min(dt, 0.2);
    if (to.y > floor + JUMP && to.y > m.groundY + JUMP - 1.2 * Math.max(0, air - 1.2)) {
      const wl = w.waterAt(to.x, to.z, m.groundY);
      if (!(wl !== undefined && m.groundY < wl + 1.3 && bankAbove(w, to.x, to.y, to.z))) return 'flying';
    }
    m.air = air;
  }
  m.budget = budget - len;
  return accept();
}

// ---------- who sees whom

export function nearby(ctx, session, metres) {
  const out = [], P = session.pos;
  for (const s of ctx.players.values()) {
    if (s !== session && s.area === session.area && Math.hypot(s.pos.x - P.x, s.pos.z - P.z) <= metres) out.push(s);
  }
  return out;
}

/** send `join` for players who came near and `leave` for those who went away */
function look(ctx, session) {
  const near = new Set(nearby(ctx, session, SEE)), P = session.pos;
  for (const s of session.sees) {
    if (near.has(s)) continue;
    const here = ctx.players.get(s.character.id) === s && s.area === session.area;
    if (here && Math.hypot(s.pos.x - P.x, s.pos.z - P.z) <= UNSEE) continue;
    session.sees.delete(s);
    session.send({ t: 'leave', id: s.character.id });
  }
  for (const s of near) if (!session.sees.has(s)) { session.sees.add(s); session.send({ t: 'join', ...ctx.characters.playerLook(s) }); }
}

const row = (s) => [s.character.id, s.pos.x, s.pos.y, s.pos.z, s.pos.yaw, s.anim];

const send = (ctx, session, seq) => { const { x, y, z } = session.pos; session.send({ t: 'fix', seq, x, y, z }); };

/** put a player somewhere: teleports, respawning, being moved out of the way. pos.area may be another area. */
export function place(ctx, session, pos) {
  if (pos.area && pos.area !== session.area) throw new Error('moving between areas needs task S36');
  const r = (v) => Math.round(v * 100) / 100;
  session.pos = { x: r(pos.x), y: r(pos.y), z: r(pos.z), yaw: r(pos.yaw ?? session.pos.yaw) };
  const now = Date.now();
  startMoving(session, now);
  session.motion.fixAt = now;
  send(ctx, session, session.seq);
}

// ---------- coming in and leaving

/** where a character starts: where they logged out if someone can stand there, or the area's spawn */
export function arrival(ctx, c) {
  const W = ctx.world;
  if (!W.has(c.area) || ![c.x, c.y, c.z].every(Number.isFinite)) return { area: W.startArea, ...W.spawnPoint() };
  const h = W.heightAt(c.area, c.x, c.z, c.y), w = W.get(c.area).world, yaw = Number.isFinite(c.yaw) ? c.yaw : 0;
  if (w.inSwimZone(c.x, c.z) && h !== null) return { area: c.area, x: c.x, y: Math.max(h, c.y), z: c.z, yaw };
  const deep = w.isDeepWater(c.x, c.z, c.y) && !(w.isUnder && w.isUnder(c.x, c.z, c.y + 0.5));
  if (h === null || deep || c.y - h < -0.6 || c.y - h > 30 || W.blocked(c.area, c.x, h, c.z, { soft: false, r: 0.15 })) return { area: c.area, ...W.spawnPoint(c.area) };
  return { area: c.area, x: c.x, y: h, z: c.z, yaw };
}

const entering = new WeakMap();   // ctx -> how many are logging in right now
const gone = new WeakSet();       // sessions whose connection has closed

async function enter(session, msg, ctx) {
  if (session.entering) return;
  session.entering = true;
  const refuse = (code, message) => { session.send({ t: 'refuse', code, message }); session.close(4000, code); };
  if (msg.protocol !== (ctx.protocolVersion ?? 1)) return refuse('old_version', 'This server and your game are different versions. Reload the page and try again.');
  if (!ctx.characters) return refuse('server_error', "This server can't load characters yet.");
  const count = (d) => entering.set(ctx, (entering.get(ctx) || 0) + d);
  const max = ctx.config.server.max_players;
  if (ctx.players.size + (entering.get(ctx) || 0) >= max) return refuse('full', `The server is full (${max} players). Try again later.`);
  count(1);
  let r;
  try { r = await ctx.characters.loadForEnter(ctx, { token: msg.token, characterId: msg.characterId }); } catch (e) {
    ctx.log.error('Loading a character failed', e);
    r = { ok: false, code: 'server_error', message: 'Your character could not be loaded. Try again in a moment.' };
  } finally { count(-1); }
  if (gone.has(session)) return;
  if (!r.ok) return refuse(r.code, r.message);
  // someone may have come in with the same character or account while this one was loading
  for (const s of ctx.players.values()) if (s.character.id === r.character.id || s.character.accountId === r.character.accountId) return refuse('in_use', 'This account is already playing.');

  const { area, ...at } = arrival(ctx, r.character), r2 = (v) => Math.round(v * 100) / 100;
  session.account = r.account;
  session.character = r.character;
  session.area = area;
  session.pos = { x: r2(at.x), y: r2(at.y), z: r2(at.z), yaw: r2(at.yaw) };
  session.anim = '';
  session.seq = 0;
  session.sees = new Set();
  startMoving(session, Date.now());
  ctx.players.set(r.character.id, session);
  for (const s of nearby(ctx, session, SEE)) session.sees.add(s);
  session.send({
    t: 'welcome', you: r.character.id, character: r.character, area, pos: session.pos, time: Math.floor(Date.now() / 1000),
    players: [...session.sees].map((s) => ctx.characters.playerLook(s)),
  });
  ctx.log.info(`${r.character.name} entered (${ctx.players.size} online)`);
  ctx.emit('player:enter', session);
}

/** the character leaves the world; the promise settles when it's saved */
function leave(ctx, session) {
  gone.add(session);
  const c = session.character;
  if (!c || ctx.players.get(c.id) !== session) return undefined;
  const saved = ctx.emit('player:leave', session);
  ctx.players.delete(c.id);
  for (const s of ctx.players.values()) if (s.sees.delete(session)) s.send({ t: 'leave', id: c.id });
  session.sees.clear();
  ctx.log.info(`${c.name} left (${ctx.players.size} online)`);
  return saved;
}

function move(session, msg, ctx) {
  const now = Date.now(), m = session.motion;
  if (msg.seq <= session.seq) return;                     // sequence numbers only go up
  session.seq = msg.seq;
  const why = checkMove(ctx, session, msg, now);
  if (!why) { session.anim = msg.anim; return; }
  m.badSince ??= now;
  if (now - m.badSince > STUCK_MS) {
    const s = ctx.world.standSpot(session.area, session.pos.x, session.pos.z, { y: session.pos.y, allowRoof: true });
    ctx.log.warn(`${session.character.name} was stuck (${why}) and moved to a clear spot`);
    place(ctx, session, s);
    return;
  }
  if (now - m.fixAt < QUIET_MS) return;
  m.fixAt = now;
  if (++m.refused % 20 === 0) ctx.log.warn(`${session.character.name}: ${m.refused} moves corrected, the last one: ${why}`);
  send(ctx, session, msg.seq);
}

function changeLook(session, msg, ctx) {
  const now = Date.now();
  if (now - (session.lookAt || 0) < 500) { session.nextLook = msg.look; return; }   // the tick applies the last one
  session.lookAt = now;
  session.nextLook = null;
  session.character.look = ctx.characters.cleanLook(msg.look, session.character, ctx);
  const m = { t: 'join', ...ctx.characters.playerLook(session) };
  for (const s of ctx.players.values()) if (s.sees.has(session)) s.send(m);
}

export const messages = {
  enter,
  move,
  look: changeLook,
  bye: (session) => session.close(1000, 'bye'),
  ping: (session, msg) => session.send({ t: 'pong', n: msg.n }),
  pong: () => {},
};

let sendIn = 0;
export function tick(ctx) {
  sendIn -= ctx.tick.dt;
  if (sendIn > 0.001) return;
  sendIn = Math.max(0, sendIn + 1 / SEND_HZ);
  for (const session of ctx.players.values()) {
    if (session.nextLook) changeLook(session, { look: session.nextLook }, ctx);
    session.row = row(session);            // made once, for everyone who sees them
  }
  for (const session of ctx.players.values()) {
    look(ctx, session);
    if (session.sees.size) session.send({ t: 'st', p: Array.from(session.sees, (s) => s.row) });
  }
}

export async function start(ctx) {
  // the characters piece (S11); a test can hand in its own
  if (!ctx.characters) {
    try { ctx.characters = await import('./characters.mjs'); } catch (e) {
      if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e;
      ctx.log.warn('src/characters.mjs is missing (task S11), so nobody can enter the world yet');
    }
  }
  ctx.on('session:close', (session) => leave(ctx, session));
}
