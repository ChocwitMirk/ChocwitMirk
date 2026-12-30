// Buildings (S32): placing, removing, repairing, doors, wear and damage, and gathering the wood, thatch, fiber and stone for it.
// The game's own Build class (app/game/build.js) decides where a piece fits, what holds it up and what it costs. The client
// says which piece it wants where; the server finds the spot itself and takes the materials from the backpack.
//
// A piece is a world_objects row of kind 'build', owned by the character who placed it. Its walls and floors are part of
// ctx.world, so they stop players, creatures and lines of sight like any other wall.
//
// Who may do what (F163, CM's rules): houses only go on your own island (the game's Build.ownLand), and only the owner builds on theirs. Older
// houses that friends built together stay, and whoever has most of the floor goes on building. A door opens for the owner, their friends (those
// in the party, or for an owner who is away: in the last one they were in) and everybody who built part of the floor.
//
// For other pieces, ctx.buildings:
//   damage(area, id, dmg, how?)      hurt a piece; how as in the game: { smasher: 0-3 } for creatures. Returns the damage done
//   near(area, pos, metres)          the piece closest to a point, or null
//   bed(area, characterId)           that character's bed or sleeping bag there, the one built or slept in last (`home`), or null (for respawning, S23)
//   noFarm(area, x, z, characterId)  why that character can't dig a farm plot there, or null (S38)
//   onFloor(area, x, z)              true on or right beside a foundation (creatures shouldn't appear there)
//   ignite(area, id)                 set a wooden or thatch piece alight (S63); it burns, spreads and can be doused
//
// Fire (S63): creatures marked `igniter` (Emberfang, Dragon Lord, Demon) set what they bump into alight, as in the game's
// updateCreatureStructures. Burning pieces lose health, catch their neighbours and end charred (build.js updateFire);
// `pieces` rows say fire and burnt. The client's `douse {}` is the water bucket.

import { change, floorGone, inventoryOf, Refuse } from './inventory.mjs';
import { tooFast } from './chat.mjs';
import { soldBy } from './tools.mjs';
import { place as movePlayer } from './players.mjs';
import { decorDef, decorChoice } from './decor.mjs';
import { PIECE_KINDS } from '../shared/protocol.mjs';

const ROW = 'build';               // world_objects.kind
const SLEEP_REACH = 3;              // metres to a bed, as bedNear
const REACH = 13.5;                // metres: 10 m of aiming plus the 2.6 m a piece may jump to a snap spot
const DOOR_REACH = 3;
const TOUCH = 3.3;                 // metres between the middles of two pieces of one house: a cell is 3
const OTHERS = 12;                 // metres to keep from someone else's building
const PER_PLAYER = 600, PER_AREA = 10000;
const FRESH_MS = 31000;            // a piece placed this recently comes back whole (30 s in the game, and a second for the trip)
const HIT_SEEN = 60;               // metres: blows on buildings are shown
const SEE = 160, UNSEE = 175;      // metres: buildings appear and disappear
const BLUEBERRY = 2677, BERRY_REACH = 1.5 + 0.8;   // build.js berryAhead, and the way you walk while your last steps are still coming
const BLUEBERRY_BUSH = 2785;                // main.js: a bush with berries (2786 once picked)
export const TREE_BACK = 3600;            // seconds until a felled tree is back (view/trees.js)
const CROSSING_Z = -235;          // the water between the Home Island and the Hunting Island (the game's main script)
const LIMITS = { build: 4, gather: 2 };   // a second. Each change of a wall or door makes the server sort its map again (7 ms)

const states = new WeakMap();      // ctx -> { areas: Map key -> Area, clock() }
const known = new WeakMap();       // session -> { pieces: Map piece -> what was sent, down: Set of nodes, left: {}, at: {} }
const knownBy = (session) => known.get(session) ?? known.set(session, { pieces: new Map(), down: new Set(), left: {}, at: {} }).get(session);
const areaOf = (ctx, key) => states.get(ctx)?.areas.get(key);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** a friend of the owner: in their party now, or while they're away: in the last one they were in (party.mjs) */
const friends = (ctx, owner, id) => !!(ctx.party?.same(owner, id) || ctx.party?.atHome?.(owner, id));

// ---------- one area's buildings

class Area {
  constructor(ctx, key) {
    const { Build, TIER_HP, KIND_HP } = ctx.game['app/game/build.js'];
    this.ctx = ctx; this.key = key; this.world = ctx.world.get(key).world;
    // The game's Build without its screen half: no models, no buttons, nothing kept in a browser.
    const b = this.b = Object.create(Build.prototype);
    Object.assign(b, { world: this.world, key, pieces: [], nodes: [], rot: 0, free: false, fx: null, inv: null, said: null });
    b.toast = (text) => { b.said = text; };
    b.root = { add() {} };         // where the Home Island's own rocks and bushes would be drawn
    b.save = b.restyle = b.renderCost = () => {};
    b.addPiece = (p) => {
      p.maxHp = Math.round((TIER_HP[p.tier] || 1000) * (KIND_HP[p.kind] || 1));
      p.hp = Math.min(p.hp ?? p.maxHp, p.maxHp);
      p.boxes = []; p.ramps = []; p.area = key; p.savedHurt = `${p.hurt || 0}:${p.fire ? Math.round(p.fire.left) : ''}:${!!p.burnt}`;
      if (p.fire) p.fire.emit = 0;
      b.collide(p); b.pieces.push(p); b.sills(p); this.floors = this.houses = null;
      return p;
    };
    b.removePiece = (p) => {
      for (const [list, mine] of [[this.world.boxes, p.boxes], [this.world.ramps, p.ramps]]) for (const o of mine) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); }
      this.world._grid = null;
      b.pieces.splice(b.pieces.indexOf(p), 1); b.sills(p); this.floors = this.houses = null;
      p.gone = true;
    };
    b.destroyPiece = (p, why) => { this.hits.push([p, 0]); this.destroy(p, why); };
    b.damage = (p, dmg, how = {}) => {      // what those who see it are told: a number for a blow, dust when it breaks
      const d = Build.prototype.damage.call(b, p, dmg, how);
      if (d && !how.fire) this.hits.push([p, d]);
      return d;
    };
    this.hits = [];                // [piece, damage; 0 = it broke] since the last tick
    b.homeBuildAllowed = (z) => key === 'island' && (!this.world.home || z < CROSSING_Z);   // starterShore() in the main script
    b.trees = { shake() {}, fell: (n) => { n.felled = true; n.back = performance.now() / 1000 + TREE_BACK; } };
    b.seedNodes();
    this.nodes = b.nodes;
    this.strange = [];             // L166, load()
    this.down = new Set();         // trees, rocks and bushes that are used up for now
  }

  /** run fn while the game's code only looks at the floors around (x, z). They are kept by square: this is asked for many things at once */
  floorsNear(x, z, fn) {
    const key = (a, c) => `${a},${c}`, at = (v) => Math.floor(v / 4);
    if (!this.floors) {
      this.floors = new Map();
      for (const q of this.b.pieces) if (this.b.isCell(q)) { const k = key(at(q.x), at(q.z)); (this.floors.get(k) || this.floors.set(k, []).get(k)).push(q); }
    }
    const near = [];
    for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) near.push(...this.floors.get(key(at(x) + a, at(z) + c)) || []);
    const all = this.b.pieces;
    this.b.pieces = near;
    try { return near.length ? fn(this.b) : null; } finally { this.b.pieces = all; }
  }
  /** whose house this piece is part of: of all the pieces that touch each other, whoever has most of the floor, or else laid the first piece */
  houseOf(p) {
    if (!this.houses) {
      this.houses = new Map();
      const at = (v) => Math.floor(v / TOUCH), key = (a, c) => `${a},${c}`, grid = new Map();
      for (const q of this.b.pieces) { const k = key(at(q.x), at(q.z)); (grid.get(k) || grid.set(k, []).get(k)).push(q); }
      for (const first of this.b.pieces) {
        if (this.houses.has(first)) continue;
        const all = [first]; this.houses.set(first, null);
        for (const q of all) for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const r of grid.get(key(at(q.x) + a, at(q.z) + c)) || [])
          if (!this.houses.has(r) && flat(q, r) < TOUCH && Math.abs(q.y - r.y) < 4) { this.houses.set(r, null); all.push(r); }
        all.sort((q, r) => q.id - r.id);
        const floors = all.filter((q) => this.b.isCell(q)), n = new Map();
        for (const q of floors.length ? floors : all.slice(0, 1)) n.set(q.owner, (n.get(q.owner) || 0) + 1);
        const owner = [...n].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
        for (const q of all) this.houses.set(q, owner);
      }
    }
    return this.houses.get(p);
  }
  /** is there a building of somebody else so close that this player can't build here? */
  tooClose(at, me) { return this.b.pieces.some((q) => q.owner !== me && flat(q, at) < OTHERS && this.houseOf(q) !== me); }
  /** may they open this door? Whoever may walk into the house behind it may */
  opens(q, id) {
    return q.owner === id || friends(this.ctx, q.owner, id) || this.b.pieces.some((f) => this.b.isCell(f) && flat(f, q) < 2.2 && Math.abs(f.y - q.y) < 1 && this.ctx.buildings.guest(this.key, f, id));
  }
  /** run fn while the game's code only looks at the pieces near a spot */
  around({ x, z }, metres, fn, from = this.b.pieces) {
    const all = this.b.pieces;
    this.b.pieces = from.filter((q) => Math.abs(q.x - x) < metres && Math.abs(q.z - z) < metres);
    try { return fn(this.b); } finally { this.b.pieces = all; }
  }

  /** the pieces in `first` and everything that falls when they're gone. Changes nothing. */
  falling(first) {
    const gone = new Set(first);
    for (let last = [...first]; last.length;) {
      const next = [], close = this.b.pieces.filter((q) => !gone.has(q) && last.some((r) => flat(q, r) < 11));   // a ceiling hangs at most 3 cells out
      for (const q of close) if (!this.around(q, 11, (b) => b.supported(q, gone))) next.push(q);
      for (const q of next) gone.add(q);
      last = next;
    }
    return gone;
  }

  destroy(p, why) {
    if (p.gone) return;
    const gone = this.falling([p]), { db, players } = this.ctx;
    db.transaction(() => { for (const q of gone) db.worldObjects.remove(q.id); });
    for (const q of gone) this.b.removePiece(q);
    this.lower([...gone]);
    const more = gone.size - 1;
    othersLost(this.ctx, gone, p.owner); fellAway(this.ctx, this.key, gone, /never repaired/.test(why));
    players.get(p.owner)?.send({ t: 'sys', kind: 'warn', text: `Your ${nameOf(p)} ${why === 'smashed' ? 'was smashed' : why}${more ? `, and ${more} more piece${more > 1 ? 's' : ''} fell with it` : ''}.` });
  }

  /** beds and furniture that stood on what is gone come down, if they didn't fall with it. Without `gone`: whatever hangs in the air */
  lower(gone) {
    const left = [];
    for (const q of this.b.pieces) {
      if ((!isBed(q) && q.kind !== 'decor') || !this.b.adrift(q, gone) || (!gone && this.byStrange(q))) continue;
      left.push({ ...q });
      q.y = this.b.landing(q);
      this.b.collide(q);
      this.ctx.db.worldObjects.update(q.id, rowData(q));
    }
    left.push(...gone || []);
    if (left.length) floorGone(this.ctx, this.key, left, this.b);   // and what lay on any of it falls (L83)
  }

  load(now) {
    const strange = this.strange = [];   // L166: pieces that only a later version knows, after an update was taken back. They stay in the database until it returns
    for (const r of this.ctx.db.worldObjects.forArea(this.key)) if (r.kind === ROW) {
      if (!this.knows(r.data)) { strange.push(r.data); continue; }
      if (r.data.it) this.ctx.game['app/game/inventory.js'].knowStrange({ chest: [r.data.it] });   // on a display stand
      this.b.addPiece({ ...r.data, id: r.id, owner: r.ownerId });
    }
    if (strange.length) this.ctx.log.warn(`${this.key}: ${strange.length} building piece${strange.length > 1 ? 's are' : ' is'} from a newer version of the game. Nobody sees them now, and they are back with that version`);
    this.wear(now);
    // rules or land that changed with an update may have left something in the air. (Not what one of those pieces may hold up)
    for (const p of [...this.b.pieces]) if (!p.gone && !this.around(p, 11, (b) => b.supported(p)) && !this.byStrange(p)) this.destroy(p, 'fell down');
    this.lower();
    return this.b.pieces.length;
  }
  /** L166: is this a piece this version has? */
  knows(d) { const { TIER_HP } = this.ctx.game['app/game/build.js']; return d.kind === 'decor' ? !!decorDef(d.d) : PIECE_KINDS.includes(d.kind) && !!TIER_HP[d.tier]; }
  byStrange(p) { return this.strange.some((q) => flat(p, q) < 11); }
  wear(now) { for (const p of [...this.b.pieces]) if (!p.gone) this.b.decay(p, now); }
  /** only hits need saving: wear follows from `rep`, the time of the last repair */
  saveHits() {
    for (const p of this.b.pieces) {
      const is = `${p.hurt || 0}:${p.fire ? Math.round(p.fire.left) : ''}:${!!p.burnt}`;
      if (is !== p.savedHurt) { this.ctx.db.worldObjects.update(p.id, rowData(p)); p.savedHurt = is; }
    }
  }

  /** used-up trees, rocks and bushes that are back */
  regrow() {
    const now = performance.now() / 1000;
    for (const n of this.down) {
      if ((n.felled ? n.back : n.berryBack || n.regrow) > now || (n.felled && this.b.covers(n.x, n.z))) continue;   // no tree grows under a floor
      if (n.berryBack) { n.berryBack = 0; n.id = BLUEBERRY_BUSH; }   // a blueberry bush with berries again (plants.mjs picks them)
      n.felled = false; n.regrow = 0; n.hits = 0;
      this.down.delete(n);
    }
  }
}

/** the bush with berries that the game showed them, if they're close enough. The page sees it from where they are, the server from where they
 *  were a moment ago */
function berriesAt(A, P, at) {
  if (!Array.isArray(at) || !at.every(Number.isFinite)) return null;
  const n = A.b.nodes.find((q) => q.kind === 'berry' && q.id === BLUEBERRY_BUSH && Math.abs(q.x - at[0]) < 0.05 && Math.abs(q.z - at[1]) < 0.05);
  return n && Math.hypot(n.x - P.x, n.z - P.z) - n.r <= BERRY_REACH ? n : null;
}

/** the page's wakesHere() */
const wakesHere = (area) => (area === 'island' ? 'you wake up here if you die on this island' : 'with a roof over it you wake up here if you die');
const falconToo = (inv) => (inv.bagIndex(40300) >= 0 ? ', and your golden falcon flies you here' : '');
/** friends who built on this one's base hear that theirs came down with it */
function othersLost(ctx, gone, owner) {
  const lost = new Map();
  for (const q of gone) if (q.owner !== owner) lost.set(q.owner, (lost.get(q.owner) || 0) + 1);
  for (const [who, n] of lost) ctx.players.get(who)?.send({ t: 'sys', kind: 'warn', text: `${n} of your building pieces fell: what held ${n > 1 ? 'them' : 'it'} up is gone.` });
}

/** L233: whose pieces came down while they were away hears it when they are back. A house on the Home Island is gone after two days without repairs, and nobody said a word */
const AWAY = 'build.fell';         // server_kv: { character id: { area: [pieces, of them worn out] } }
function fellAway(ctx, area, gone, worn) {
  const all = [...gone].filter((q) => q.owner && !ctx.players.has(q.owner)); if (!all.length) return;
  const list = ctx.db.kv.get(AWAY, {});
  for (const q of all) { const n = ((list[q.owner] ??= {})[area] ??= [0, 0]); n[0]++; if (worn) n[1]++; }
  ctx.db.kv.set(AWAY, list);
}
function tellFell(ctx, session) {
  const list = ctx.db.kv.get(AWAY, {}), mine = list[session.character.id]; if (!mine) return;
  delete list[session.character.id]; ctx.db.kv.set(AWAY, list);
  for (const [area, [n, worn]] of Object.entries(mine)) {
    const why = worn * 2 >= n ? 'wore out and fell down. Without repairs that takes a day and a half' + (area === 'island' ? ", but nothing wears out on Settler's Isle, your later home" : '') : n > 1 ? 'were destroyed' : 'was destroyed';
    session.send({ t: 'sys', kind: 'warn', text: `While you were away, ${n} of your building pieces on ${ctx.world.get(area)?.name ?? 'an island'} ${why}.` });
  }
}

const NAMES = { tri: 'triangle foundation', window: 'window wall', triceil: 'triangle ceiling', stairs: 'staircase', roof: 'sloped roof', gate: 'fence gate', sleepbag: 'sleeping bag' };
const nameOf = (p) => (p.kind === 'decor' ? (decorDef(p.d)?.name ?? 'decoration').toLowerCase() : NAMES[p.kind] || p.kind);
/** what's kept in the database: the shape of the game's own save */
const rowData = ({ kind, tier, x, y, z, a, open, hp, maxHp, rep, hurt, d, it, kit, fire, burnt, home }) => ({ kind, tier, x, y, z, a, open: open || undefined, hp: hp < maxHp ? Math.round(hp) : undefined, rep, hurt: hurt ? Math.round(hurt) : undefined, d, it, kit, fire: fire ? { left: Math.round(fire.left) } : undefined, burnt: burnt || undefined, home });

// ---------- placing

const TAU = Math.PI * 2;
const turn = (a, b) => Math.abs(a - b - TAU * Math.round((a - b) / TAU));

/** the spot the player means, worked out here: the snap spot at that place and angle, or loose on the ground */
function plan(b, { kind, tier, x, y, z, yaw }) {
  if (kind === 'bed' || kind === 'sleepbag') for (b.rot = 0; b.rot < 4; b.rot++) {   // where you aimed, if nothing stands there
    const s = b.bedSpot(kind, { x, y, z });
    if (s && turn(s.a, yaw) < 0.03 && Math.hypot(s.x - x, s.z - z) < 0.2) return { ...s, tier, a: ((s.a % TAU) + TAU) % TAU };
  }
  let best = null, bd = 0.2;
  for (b.rot = 0; b.rot < 4; b.rot++) {
    for (const s of b.sockets(kind, { x, y, z })) {
      const d = Math.hypot(s.x - x, s.y - y, s.z - z);
      if (d < bd && turn(s.a, yaw) < 0.03) { bd = d; best = s; }
    }
  }
  if (best) return { kind, tier, x: best.x, y: best.y, z: best.z, a: ((best.a % TAU) + TAU) % TAU, snapped: true };
  const a = (((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4) * Math.PI / 2, loose = { kind, tier, x, z, a, snapped: false };
  if (kind === 'foundation' || kind === 'tri') { const [top, even] = b.foundationY(x, z, a, kind); return { ...loose, y: top, groundOk: even }; }
  const ground = b.world.terrainHeight(x, z), stands = ['pillar', 'fence', 'gate', 'bed', 'sleepbag', 'stairs'].includes(kind);
  // at the height you aimed at, as in the game: on a triangle foundation, or the edge of a floor. supported() says what's too high
  return { ...loose, y, needSnap: !(stands && (Math.abs(y - ground) < 0.6 || b.supported({ ...loose, y }))) };
}

const overlap = (a, P) => a[0][0] < P.x + 0.3 && a[1][0] > P.x - 0.3 && a[0][1] < P.y + 1.7 && a[1][1] > P.y + 0.05 && a[0][2] < P.z + 0.3 && a[1][2] > P.z - 0.3;

const indoorsWith = (b, pieces, P) => !!Object.assign(Object.create(b), { pieces }).indoors(P.x, P.y + 0.05, P.z);

function build(session, msg, ctx) {
  const A = need(ctx, session), P = session.pos, me = session.character.id, inv = inventoryOf(ctx, session);
  if (Math.hypot(msg.x - P.x, msg.z - P.z) > REACH || Math.abs(msg.y - P.y) > 12) throw new Refuse('That is too far away. Go closer.');
  if (ctx.world.inSafeZone(session.area, msg.x, msg.z)) throw new Refuse("You can't build in a protection zone. Go further from the town.");
  if (A.tooClose(msg, me)) throw new Refuse(`That is too close to someone else's building. Only they can build on it. Stay ${OTHERS} m away from it.`);
  if (A.b.pieces.length >= PER_AREA) throw new Refuse('There is no room for more buildings in this area. Build in another one.');
  if (A.b.pieces.filter((q) => q.owner === me).length >= PER_PLAYER) throw new Refuse(`You have ${PER_PLAYER} pieces in this area already. Remove some first.`);
  const p = A.around(msg, 17, (b) => {
    b.inv = inv;
    const want = plan(b, msg), why = b.check(want, P);
    if (why) throw new Refuse(why + (/[.!]$/.test(why) ? '' : '.'));
    const boxes = b.aabbs(want);
    for (const s of ctx.players.values()) if (s !== session && s.area === session.area && boxes.some((a) => overlap(a, s.pos))) throw new Refuse('Someone is standing in the way. Wait until they move.');
    // who attacked or killed a player gets into no house, so none is closed over their head either
    for (const s of ctx.players.values()) if (s.area === session.area && ctx.pvp?.barred?.(s) && flat(s.pos, want) < 6 && !indoorsWith(b, b.pieces, s.pos) && indoorsWith(b, [...b.pieces, want], s.pos)) throw new Refuse(s === session ? "You attacked or killed a player, so safe houses are shut to you: you can't build one over yourself." : `Safe houses are shut to ${s.character.name}, who attacked or killed a player. Wait until they move away.`);
    return want;
  });
  const r = (v) => +v.toFixed(3);
  const made = { kind: p.kind, tier: p.tier, x: r(p.x), y: r(p.y), z: r(p.z), a: +p.a.toFixed(5), rep: states.get(ctx).clock(), ...(isBed(p) && { home: Date.now() }) };
  made.id = change(ctx, [session], () => A.b.take(A.b.cost(p.kind, tierIndex(p.tier))), () => ctx.db.worldObjects.create({ area: session.area, kind: ROW, ownerId: me, data: made }));
  A.b.addPiece(Object.assign(made, { owner: me, placedAt: Date.now() }));
  if (isBed(p)) session.send({ t: 'sys', kind: 'note', text: `Your new ${nameOf(p)} is home now: ${wakesHere(session.area)}${falconToo(inv)}.` });
  if (p.lift) movePlayer(ctx, session, { x: P.x, y: Math.max(P.y, made.y + 0.02), z: P.z });   // a foundation under your feet lifts you onto it
}
const isBed = (p) => p.kind === 'bed' || p.kind === 'sleepbag';
const tierIndex = (t) => ['thatch', 'wood', 'stone'].indexOf(t);

// ---------- decorations (S52): the game's Build.planDecor, with the side of a wall taken from the angle

const rot = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
function planDecor(b, D, msg, P, base) {
  const CELL = 3, WALL_H = 3, aim = msg, a = msg.yaw;   // build.js CELL and WALL_H
  if (D.wall) {   // on the face of one of your walls, turned to face the side you're on
    let best = null, bd = 0.6;
    for (const q of b.pieces) {
      if (!['wall', 'doorframe', 'window'].includes(q.kind) || q.owner !== base.owner) continue;
      const [nx, nz] = rot(0, 1, q.a), [tx, tz] = rot(1, 0, q.a), dx = aim.x - q.x, dz = aim.z - q.z, dn = dx * nx + dz * nz, dt = dx * tx + dz * tz;
      if (Math.abs(dn) > bd || Math.abs(dt) > CELL / 2 - 0.25 || aim.y < q.y + 0.2 || aim.y > q.y + WALL_H - 0.1) continue;
      bd = Math.abs(dn); best = { q, nx, nz, tx, tz, dt };
    }
    if (!best) return { ...base, x: aim.x, y: aim.y, z: aim.z, a, needSnap: 'Aim at a wall you built' };
    // the side it faces is the one your camera sees, which the angle you sent says
    const { q, nx, nz, tx, tz, dt } = best, sd = Math.sin(a) * nx + Math.cos(a) * nz >= 0 ? 1 : -1, hh = (D.h || 0.8) / 2;
    const y = Math.min(q.y + WALL_H - hh - 0.05, Math.max(q.y + hh + 0.2, aim.y));
    return { ...base, x: q.x + tx * dt + nx * sd * 0.13, y, z: q.z + tz * dt + nz * sd * 0.13, a: Math.atan2(nx * sd, nz * sd), snapped: true };
  }
  // on the floor: the top of a foundation or ceiling under the aim, else the ground
  const c = b.floorUnder(aim.x, aim.z, aim.y + 0.4), g = b.world.terrainHeight(aim.x, aim.z);
  return { ...base, x: aim.x, y: c ? Math.max(g, b.top(c)) : g, z: aim.z, a };
}

function decor(session, msg, ctx) {
  const A = need(ctx, session), P = session.pos, me = session.character.id, inv = inventoryOf(ctx, session);
  if (Math.hypot(msg.x - P.x, msg.z - P.z) > 10 || Math.abs(msg.y - P.y) > 6) throw new Refuse('That is too far away. Go closer.');
  if (ctx.world.inSafeZone(session.area, msg.x, msg.z)) throw new Refuse("You can't build in a protection zone. Go further from the town.");
  if (A.tooClose(msg, me)) throw new Refuse(`That is too close to someone else's building. Only they can build on it. Stay ${OTHERS} m away from it.`);
  if (A.b.pieces.filter((q) => q.owner === me).length >= PER_PLAYER) throw new Refuse(`You have ${PER_PLAYER} pieces in this area already. Remove some first.`);
  const pick = decorChoice(ctx, session, inv, msg.d, msg.it);
  if (pick.why) throw new Refuse(pick.why);
  const base = { kind: 'decor', d: pick.D.id, it: pick.it, kit: pick.kit, tier: 'wood', owner: me };
  const p = A.around(msg, 17, (b) => {
    b.inv = inv;
    const want = planDecor(b, pick.D, msg, P, base), why = b.check(want, P);
    if (why) throw new Refuse(why + (/[.!]$/.test(why) ? '' : '.'));
    return want;
  });
  const r = (v) => +v.toFixed(3);
  const made = { kind: 'decor', tier: 'wood', x: r(p.x), y: r(p.y), z: r(p.z), a: +p.a.toFixed(5), d: p.d, it: p.it, kit: p.kit, rep: states.get(ctx).clock() };
  made.id = change(ctx, [session], () => {
    A.b.take(A.b.cost('decor', 1, made));
    const on = made.it ? inv.L.bag.indexOf(made.it) : -1, kit = made.kit ? inv.L.bag.indexOf(made.kit) : -1;
    if (on >= 0) inv.dropFromBag(on);   // onto the stand (it holds a single thing)
    if (kit >= 0) inv.takeOne(kit);     // the kit is used up
  }, () => ctx.db.worldObjects.create({ area: session.area, kind: ROW, ownerId: me, data: rowData(made) }));
  A.b.addPiece(Object.assign(made, { owner: me, placedAt: Date.now() }));
}

// ---------- what you can do with a piece of yours

function piece(session, msg, ctx) {
  const A = need(ctx, session), P = session.pos, q = A.b.pieces.find((x) => x.id === msg.id), inv = inventoryOf(ctx, session);
  if (!q) throw new Refuse('That is not there any more.');
  const door = msg.op === 'open' || msg.op === 'close', me = session.character.id;
  if (msg.op === 'sleep') return sleep(ctx, session, q);
  // L233: from inside anybody gets out: a friend who slept here was shut in when the owner came back and the party was long over
  const out = msg.op === 'open' && q.owner !== me && !!ctx.buildings.indoors(session.area, P);
  if (q.owner !== me && !(door && (out || A.opens(q, me)))) throw new Refuse(door ? 'That door belongs to someone else. Only they and their party can use it.' : 'That belongs to someone else.');
  if (flat(q, P) > (door ? DOOR_REACH : REACH) || Math.abs(q.y - P.y) > (door ? 2 : 12)) throw new Refuse('Go closer first.');
  if (door) return swing(ctx, A, q, msg.op === 'open');
  A.b.inv = inv;
  return msg.op === 'repair' ? repair(ctx, session, A, q) : remove(ctx, session, A, q);
}

/** the page's sleepIn(): this bed is home from now on. The night is everyone's here, so nobody can sleep it away */
function sleep(ctx, session, q) {
  if (!isBed(q)) throw new Refuse("You can't sleep in that.");
  if (flat(q, session.pos) > SLEEP_REACH || Math.abs(q.y - session.pos.y) > 2.5) throw new Refuse('Go closer first.');
  const name = nameOf(q), say = (text) => session.send({ t: 'sys', kind: 'note', text });
  if (q.owner !== session.character.id) return say(`This ${name} is someone else's. You can log out beside it to sleep in it, but only one of your own can be your home.`);
  const home = Date.now();
  ctx.db.worldObjects.update(q.id, rowData({ ...q, home }));
  q.home = home;
  say(`This ${name} is home now: ${wakesHere(session.area)}${falconToo(inventoryOf(ctx, session))}. To sleep in it, log out beside it.`);
}

function swing(ctx, A, q, open) {
  if (q.kind !== 'door' && q.kind !== 'gate') throw new Refuse('That does not open.');
  if (!!q.open === open) return;
  if (!open) {
    const shut = A.b.aabbs({ ...q, open: false });
    for (const s of ctx.players.values()) if (s.area === A.key && shut.some((a) => overlap(a, s.pos))) throw new Refuse('Someone is standing in the doorway. Wait until they move.');
  }
  ctx.db.worldObjects.update(q.id, rowData({ ...q, open }));
  q.open = open;
  if (!open) q.shutAt = Date.now();
  A.b.collide(q);
}

function repair(ctx, session, A, q) {
  const cost = A.b.repairCost(q), short = Object.entries(cost).filter(([m, n]) => A.b.have(m) < n);
  if (short.length) throw new Refuse(`To repair it you need ${short.map(([m, n]) => `${n} ${m}`).join(', ')}.`);
  const as = { hp: q.maxHp, hurt: 0, burnt: false, rep: states.get(ctx).clock() }, worn = q.hp < q.maxHp - 0.5, name = nameOf(q);
  change(ctx, [session], () => A.b.take(cost), () => ctx.db.worldObjects.update(q.id, rowData({ ...q, ...as })));
  Object.assign(q, as);
  const paid = Object.entries(cost).map(([m, n]) => `${n} ${m}`).join(', ');
  session.send({ t: 'sys', kind: 'note', text: worn ? `Repaired ${name}${paid ? ': ' + paid : ''}.` : `${name[0].toUpperCase() + name.slice(1)} is in good repair.` });
}

function remove(ctx, session, A, q) {
  const fresh = Date.now() - (q.placedAt ?? -Infinity) < FRESH_MS, gone = A.falling([q]), back = [];
  const { BUILD_MATERIALS } = ctx.game['app/game/build.js'];
  change(ctx, [session], () => {
    const decorK = q.kind === 'decor';   // a decoration comes back whole: its materials, the kit, the item on the stand
    for (const id of decorK ? [q.it, q.kit] : []) if (id && !A.b.inv.give(id, 1)) throw new Refuse('Make room in your backpack first.');
    for (const [m, cost] of Object.entries(A.b.cost(q.kind, tierIndex(q.tier), q))) {
      const n = Math.floor(cost * (fresh || decorK ? 1 : 0.5));
      if (n > 0 && !A.b.inv.give(BUILD_MATERIALS[m], n)) throw new Refuse('Make room in your backpack for the materials first.');
      if (n > 0) back.push(`${n} ${m}`);
    }
  }, () => { for (const x of gone) if (!ctx.db.worldObjects.remove(x.id)) throw new Refuse('That is not there any more.'); });
  for (const x of gone) A.b.removePiece(x);
  A.lower([...gone]);
  othersLost(ctx, gone, q.owner);
  const fell = gone.size - 1;
  session.send({ t: 'sys', kind: 'note', text: `${fresh ? 'Picked up' : 'Demolished'} ${nameOf(q)}${back.length ? ': ' + back.join(', ') + ' back' : ''}${fell ? `. ${fell} piece${fell > 1 ? 's' : ''} collapsed` : ''}.` });
}

// ---------- gathering

function gather(session, msg, ctx) {
  const A = need(ctx, session), P = session.pos, inv = inventoryOf(ctx, session), b = A.b, before = [];
  b.nodes = A.nodes.filter((n) => flat(n, P) < 6 && Math.abs(n.y - P.y) < 3);
  for (const n of b.nodes) before.push([n, { hits: n.hits, regrow: n.regrow, felled: n.felled, back: n.back }]);
  for (const n of b.nodes) if (n.felled) n.regrowLeft = n.back - performance.now() / 1000;   // the game says how long a stump still takes
  b.inv = inv; b.said = null;
  b.pickBonus = () => ctx.game['app/game/farm-tools.js'].pickStone(inv.L);   // only asked with a pickaxe in the backpack
  const axe = msg.axe ? ctx.tools?.axe(inv) : null;   // the axe tool with its upgrades (tools.mjs), or else the weapon in hand
  try {
    change(ctx, [session], () => { b.gather(P.x, P.z, msg.yaw, axe ?? inv.equipped('weapon')); });
  } catch (e) { for (const [n, was] of before) Object.assign(n, was); throw e; } finally { b.nodes = A.nodes; }
  for (const [n] of before) if (n.felled || n.regrow > performance.now() / 1000) A.down.add(n);
  if (b.said) session.send({ t: 'sys', kind: 'note', text: b.said });
}

// ---------- messages

function need(ctx, session) {
  if (session.character.hp <= 0) throw new Refuse('You are dead.');
  const A = areaOf(ctx, session.area);
  if (!A) throw new Refuse("You can't build in this area.");
  return A;
}
const guarded = (kind, fn) => (session, msg, ctx) => {
  const k = knownBy(session), now = Date.now(), max = LIMITS[kind];
  k.left[kind] = Math.min(max, (k.left[kind] ?? max) + Math.max(0, now - (k.at[kind] ?? now)) / 1000 * max);
  k.at[kind] = now;
  if (k.left[kind] < 1) return kind === 'gather' ? undefined : tooFast(session);   // a swing at a tree is no question
  k.left[kind]--;
  try { fn(session, msg, ctx); } catch (e) {
    if (!(e instanceof Refuse)) ctx.log.error(`${session.character.name}: "${msg.t}" failed and was undone`, e);
    session.send({ t: 'sys', kind: 'warn', text: e instanceof Refuse ? e.message : "That didn't work. Try again." });
  }
};
/** the water bucket (main.js useItem 'douse'): puts out burning pieces within 4 m of you, anyone's */
function douse(session, msg, ctx) {
  const A = need(ctx, session), inv = inventoryOf(ctx, session), { itemById } = ctx.game['app/game/inventory.js'];
  const bucket = (id) => id && itemById(id)?.use === 'douse';
  if (!inv.L.bag.some(bucket) && !Object.values(inv.L.equip).some(bucket)) throw new Refuse(`You need a bucket to put out a fire.${soldBy('bucket')}`);
  const n = A.b.extinguishNear(session.pos, 4, 1);
  if (!n) throw new Refuse('Nothing burning close enough. Stand by the fire and use the bucket.');
  session.send({ t: 'sys', kind: 'note', text: n > 1 ? `You put out ${n} fires.` : 'You put out the fire.' });
}
export const messages = { build: guarded('build', build), decor: guarded('build', decor), piece: guarded('build', piece), gather: guarded('gather', gather), douse: guarded('gather', douse) };

// ---------- telling players what stands where

const percent = (p) => Math.max(1, Math.round(p.hp / p.maxHp * 100));
function show(ctx, session, A) {
  const k = knownBy(session), P = session.pos, me = session.character.id, add = [], gone = [], decorAdd = [];
  for (const [p, { y }] of k.pieces) {
    if (p.gone || p.area !== session.area || flat(p, P) > UNSEE) { k.pieces.delete(p); gone.push(p.id); }
    else if (p.y !== y) { k.pieces.delete(p); gone.unshift(p.id); }   // it came down: away with it, and again where it is now (first, so before its `add`)
  }
  const known = new Map(), friend = (id) => { let f = known.get(id); if (f === undefined) known.set(id, f = friends(ctx, id, me)); return f; };
  for (const p of A ? A.b.pieces : []) {
    const other = p.owner !== me, pal = other && friend(p.owner);      // L137: whose it is counts too, so it goes out again when they join or leave your party
    const yours = other && A.houseOf(p) === me;                        // a friend's piece in a house of yours: you may build beside it (F163)
    const is = percent(p) * 32 + (p.open ? 1 : 0) + (p.fire ? 2 : 0) + (p.burnt ? 4 : 0) + (pal ? 8 : 0) + (yours ? 16 : 0), was = k.pieces.get(p)?.is;
    if (was === is || (was === undefined && flat(p, P) > SEE)) continue;
    k.pieces.set(p, { is, y: p.y });
    if (p.kind === 'decor') { decorAdd.push([p.id, p.d, p.x, p.y, p.z, p.a, p.it || 0, percent(p), p.owner === me, !!p.fire, !!p.burnt, pal, yours]); continue; }
    add.push([p.id, p.kind, p.tier, p.x, p.y, p.z, p.a, percent(p), !!p.open, p.owner === me, !!p.fire, !!p.burnt, pal, yours]);
  }
  for (let i = 0; i < Math.max(add.length, gone.length); i += 500) session.send({ t: 'pieces', add: add.slice(i, i + 500), gone: gone.slice(i, i + 500) });
  for (let i = 0; i < decorAdd.length; i += 500) session.send({ t: 'decor', add: decorAdd.slice(i, i + 500) });   // gone ones are in `pieces`
  const down = [], up = [], spot = (n) => [n.x, n.z];
  for (const n of k.down) if (!A?.down.has(n)) { k.down.delete(n); up.push(spot(n)); }
  for (const n of A ? A.down : []) if (!k.down.has(n)) { k.down.add(n); down.push(spot(n)); }
  if (down.length || up.length) session.send({ t: 'nodes', down, up });
}

/** a creature that ran into a wall on its way to you hits it, as updateCreatureStructures() in the game's main script */
function chew(A, creatures, dt) {
  for (const r of creatures.sim.list) {
    if (!r.bumped) continue;
    const at = r.bumped;
    r.smashT = (r.smashT || 0) - dt;
    if (r.dead || r.friend || !r.aggro || r.smashT > 0) continue;
    const p = A.b.nearestPiece(at.x, at.z, 1.6, null, r.y);
    // a raider breaks through its victim's walls by the raid's own rules (raids.js objective()): here only what is somebody else's
    if (r.raid && (!p || p.owner === r.raidOwner)) continue;
    r.bumped = null;
    if (!p) continue;
    r.smashT = 2;
    const m = r.def.attacks.find((a) => a.name === 'melee');
    if (r.type.igniter) A.b.ignite(p);   // Emberfang, Dragon Lord, Demon (S63)
    A.b.damage(p, (m ? Math.max(5, (m.skill || 10) * (m.attack || 10) / 40) : 8) * 2, { smasher: r.type.smasher || 0 });
  }
}

// ---------- the piece itself

export function start(ctx) {
  // Buildings wear down in hours the server is running, so a night with the server off costs nobody their house.
  const base = ctx.db.kv.get('build.clock', 0), from = Date.now(), clock = () => base + Math.max(0, Date.now() - from);
  const areas = new Map();
  states.set(ctx, { areas, clock });
  // the decorations' catalogue for the game's Build (decor.mjs): what each one is and costs, before any piece is loaded
  const { Build } = ctx.game['app/game/build.js'];
  Object.assign(Object.create(Build.prototype), { pieces: [] }).setDecorApi({ def: decorDef, list: () => [], mesh: () => null, book() {} });
  let n = 0;
  for (const key of ctx.world.areas.keys()) { const A = new Area(ctx, key); areas.set(key, A); n += A.load(clock()); }
  ctx.buildings = {
    damage(area, id, dmg, how = {}) { const A = areaOf(ctx, area), p = A?.b.pieces.find((q) => q.id === id); return p ? A.b.damage(p, dmg, how) : 0; },
    near: (area, pos, metres = 3) => areaOf(ctx, area)?.b.nearestPiece(pos.x, pos.z, metres, null, pos.y) ?? null,
    bed: (area, characterId) => areaOf(ctx, area)?.b.pieces.filter((p) => p.owner === characterId && isBed(p)).reduce((a, p) => (a && (a.home || 0) > (p.home || 0) ? a : p), null) ?? null,
    /** the bed to sleep in, anyone's: the nearest one that is free, or else the nearest, with `taken` (L233: two friends lay across each other in one, with another free) */
    bedNear(area, { x, y, z }) {
      const far = (p) => Math.hypot(p.x - x, p.z - z), beds = (areaOf(ctx, area)?.b.pieces ?? []).filter((p) => isBed(p) && !p.dead && far(p) < 3 && Math.abs((p.y || 0) - y) < 2.5).sort((p, q) => far(p) - far(q));
      if (!beds.length) return null;
      const lie = ctx.db.sleepers.forArea(area), free = beds.find((p) => !lie.some((r) => flat(r, p) < 0.5 && Math.abs(r.y - (p.y || 0)) < 1));
      return free ?? { kind: beds[0].kind, x: beds[0].x, y: beds[0].y, z: beds[0].z, taken: true };
    },
    noFarm(area, x, z, who) {   // why this character can't dig there, or null
      const b = areaOf(ctx, area)?.b;
      if (!b) return "You can't farm in this area.";
      if (b.pieces.some((q) => q.owner !== who && flat(q, { x, z }) < OTHERS && !ctx.party?.same(q.owner, who))) return `That is too close to someone else's building. Stay ${OTHERS} m away from it, or join their party.`;
      return b.onFoundation(x, z) ? 'Something is built there.' : b.zoneMsg(x, z)?.replace('building', 'farming').replace(/[^.]$/, '$&.') ?? null;
    },
    /** the floor somebody built that a thing lies on, or null: what lies in a house doesn't crumble (inventory.mjs) */
    houseFloor(area, { x, y, z }) { const A = areaOf(ctx, area); return A ? A.floorsNear(x, z, (b) => b.houseFloor(x, y, z)) : null; },
    /** v0.7.518: the floor of the house a player built that this place is in (a roof or a floor overhead), or null */
    indoors(area, { x, y, z }) { const A = areaOf(ctx, area); return A && A.b.pieces.length && A.floorsNear(x, z, (b) => b.houseFloor(x, y + 0.05, z)) ? A.b.indoors(x, y + 0.05, z) : null; },
    /** may they walk into the house that this floor is part of? Its owner, their party, and whoever built part of it */
    guest: (area, f, id) => f.owner === id || friends(ctx, f.owner, id) || areaOf(ctx, area).b.pieces.some((q) => q.owner === id && areaOf(ctx, area).b.isCell(q) && flat(q, f) < 9),
    /** is that inside the house of somebody who hasn't let them in? */
    shut(area, p, id) { const f = ctx.buildings.indoors(area, p); return !!f && !ctx.buildings.guest(area, f, id); },
    /** where this character wakes up in a house of their own on that island: { x, y, z, yaw, home }, or null */
    homeSpot: (area, id) => areaOf(ctx, area)?.b.homeSpot((q) => q.owner === id, (x, y, z) => !ctx.world.blocked(area, x, y + 0.05, z, { r: 0.3 })) ?? null,
    onFloor: (area, x, z) => areaOf(ctx, area)?.b.onFoundation(x, z) ?? false,
    ignite(area, id) { const A = areaOf(ctx, area), p = A?.b.pieces.find((q) => q.id === id); return !!(p && A.b.ignite(p)); },
    /** put out these pieces (raids.mjs, L82) */
    quench(area, pieces) { const A = areaOf(ctx, area); for (const p of pieces) if (p.fire && !p.gone) { p.fire = null; A.b.dirty = true; } },
    pieces: (area) => areaOf(ctx, area)?.b.pieces ?? [],
    /** L86: do this with the doors near P open that were shut in the last `secs` seconds: somebody on a slow line still sees them open. null: there are none */
    asSeen(area, P, secs, fn) {
      const since = Date.now() - secs * 1000, B = (areaOf(ctx, area)?.b.pieces ?? []).filter((q) => q.shutAt > since && !q.open && flat(q, P) < 20).flatMap((q) => q.boxes);
      if (!B.length) return null;
      const were = B.map((b) => [b.min[1], b.max[1]]);
      for (const b of B) b.min[1] = b.max[1] = -1e6;
      try { return fn(); } finally { B.forEach((b, i) => { [b.min[1], b.max[1]] = were[i]; }); }
    },
    nodes: (area) => areaOf(ctx, area)?.nodes ?? [],   // the trees, rocks and bushes (plants.mjs, tests)
    /** pick the blueberry bush in front of you, or the one the game showed you (plants.mjs, inside its change()): how many berries, 0 for none, -1 for no room */
    pickBerries(area, inv, P, yaw, at) {
      const A = areaOf(ctx, area), n = A && (berriesAt(A, P, at) || A.b.berryAhead(P.x, P.z, yaw, P.y));
      if (!n || n.regrow > performance.now() / 1000 || Math.abs(n.y - P.y) > 2) return 0;
      if (!inv.roomFor([[BLUEBERRY, 3]])) return -1;
      A.b.inv = inv;
      const got = A.b.pickBerries(n);
      if (got) A.down.add(n);   // its spot goes out in `nodes` as used up, and back when it has berries again
      return got;
    },   // everything standing in an area (hq.mjs: Old Hester's tasks)
  };
  ctx.on('save', () => ctx.db.transaction(() => { ctx.db.kv.set('build.clock', clock()); for (const A of areas.values()) A.saveHits(); }));
  ctx.on('player:enter', (session) => tellFell(ctx, session));
  if (n) ctx.log.info(`buildings: ${n} pieces standing`);
}

/** blows and breaking, to everyone who sees the piece, before `pieces` says that it's gone */
function tellHits(ctx, A) {
  const list = A.hits.splice(0);
  for (const s of ctx.players.values()) {
    if (s.area !== A.key) continue;
    const k = knownBy(s), hits = list.filter(([p]) => k.pieces.has(p) && flat(p, s.pos) < HIT_SEEN).slice(-60).map(([p, d]) => [p.id, Math.min(d, 1e6)]);
    if (hits.length) s.send({ t: 'pieces', add: [], gone: [], hits });
  }
}

export function tick(ctx) {
  const { areas, clock } = states.get(ctx);
  for (const [key, A] of areas) {
    const creatures = ctx.creatures?.get(key);
    if (creatures && A.b.pieces.length) chew(A, creatures, ctx.tick.dt);
    // Burning pieces hurt themselves and catch their neighbours (S63), a second at a time: build.js rounds each bit of damage,
    // and a tick's worth (8 per second times 0.05 s) rounds to nothing.
    A.fireT = (A.fireT || 0) + ctx.tick.dt;
    if (A.fireT >= 1) { const dt = A.fireT; A.fireT = 0; if (A.b.pieces.some((p) => p.fire)) A.b.updateFire(dt); }
    if (ctx.tick.n % 100 === 0) { A.wear(clock()); A.regrow(); }
    if (A.hits.length) tellHits(ctx, A);
  }
  // four times a second each, but not everyone in the same tick
  for (const [id, session] of ctx.players) if ((ctx.tick.n + id) % 5 === 0) show(ctx, session, areas.get(session.area));
}
