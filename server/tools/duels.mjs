// Duels between two players, fought with the server's own fighting code and a clock of their own (L155), so that hundreds of them take a
// minute. For choosing numbers: how long a fight lasts and who wins, with the rules as they are and with others.
//
//   node tools/duels.mjs [--fights 20] [--levels 20,40,80] [--rules old,new] [--shield] [--json file]
//
// --shield: mages keep Magic Shield up. --from 15: a Knight starts so many metres away and runs in (else everybody stands in reach).
// Each does what hurts most for the time it takes: blows in their combos, bows drawn all the way, wands, and any attack spell they have
// the mana for. They heal below half health. Nobody dodges, raises a shield, drinks a potion or misses a blow.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { attack } from '../src/combat.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';
import { maxHp, maxMana } from '../src/characters.mjs';
import { regenStep } from '../src/regen.mjs';
import { cast, kitFor } from '../src/spells.mjs';
import { asClass } from '../test/as-class.mjs';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const FIGHTS = +arg('fights', 20), LEVELS = arg('levels', '20,40,80').split(',').map(Number), RULES = arg('rules', 'old,new').split(','), SHIELD = process.argv.includes('--shield'), FROM = +arg('from', 0);
const LONGEST = 240, RUN = 4.6;   // seconds a fight may last; metres a second
const CLASSES = ['knight', 'paladin', 'sorcerer', 'druid'], NAME = { knight: 'Knight', paladin: 'Ranger', sorcerer: 'Sorcerer', druid: 'Druid' };
export const GEAR = {
  20: { skill: 40, shielding: 30, magic: { knight: 2, paladin: 6, sorcerer: 14, druid: 14 },
    knight: ['spike sword', 'steel shield', 'brass helmet', 'brass armor', 'brass legs', 'leather boots'],
    paladin: ['bow', 'studded helmet', "ranger's cloak", 'ranger legs', 'leather boots', 'hawkeye arrow'],
    sorcerer: ['wand of decay', 'mage hat', "magician's robe", 'studded legs', 'leather boots'],
    druid: ['necrotic rod', 'mage hat', "magician's robe", 'studded legs', 'leather boots'] },
  40: { skill: 55, shielding: 40, magic: { knight: 4, paladin: 11, sorcerer: 26, druid: 26 },
    knight: ['bright sword', 'dwarven shield', 'steel helmet', 'knight armor', 'plate legs', 'steel boots'],
    paladin: ['bow', 'dark helmet', 'belted cape', 'ranger legs', 'steel boots', 'obsidian arrow'],
    sorcerer: ['wand of starstorm', 'mage hat', 'blue robe', 'studded legs', 'terra boots'],
    druid: ['springsprout rod', 'mage hat', 'blue robe', 'studded legs', 'terra boots'] },
  80: { skill: 75, shielding: 55, magic: { knight: 7, paladin: 18, sorcerer: 45, druid: 45 },
    knight: ['relic sword', 'dragon shield', 'royal helmet', 'crown armor', 'crown legs', 'steel boots'],
    paladin: ['bow', 'royal helmet', 'paladin armor', 'crown legs', 'steel boots', 'obsidian arrow'],
    sorcerer: ['wand of defiance', 'hat of the mad', 'spellweaver\'s robe', 'blue legs', 'terra boots'],
    druid: ['glacial rod', 'hat of the mad', 'spellweaver\'s robe', 'blue legs', 'terra boots'] },
};

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-duels-'));
const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
config.server.port = 0; config.database.file = path.join(dir, 'world.db');
const server = await startServer({ config, areas: ['island', 'rookgaard'], log: { info() {}, warn() {}, error: (m, e) => { console.error(m, e); } } }), { ctx } = server;
const G = ctx.game, { MOVES, ATTACK_PROFILES } = G['app/data/attacks.js'], S = G['app/data/spells.js'], R = G['app/sim/combat-rules.js'], I = G['app/game/inventory.js'];
const post = async (where, body, token) => (await fetch(`http://localhost:${server.port}${where}`, { method: 'POST', body: JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {} })).json();

async function join(name, vocation) {
  await post('/api/register', { account: name, password: 'a long password' });
  const { token } = await post('/api/login', { account: name, password: 'a long password' });
  const { character: { id } } = asClass(ctx, await post('/api/characters', { name, look: {} }, token), vocation);
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`);
  ws.on('message', () => {}); ws.on('open', () => ws.send(JSON.stringify({ t: 'enter', token, characterId: id, protocol: 1, gameVersion: '1' })));
  for (let i = 0; i < 500 && !ctx.players.get(id); i++) await new Promise((r) => setTimeout(r, 20));
  return ctx.players.get(id);
}
const people = {};
for (const [i, v] of CLASSES.entries()) people[v] = [await join('Duel' + 'abcd'[i] + 'one', v), await join('Duel' + 'abcd'[i] + 'two', v)];

// ---------- from here on nothing waits: the server's own ticks never run, and the clock is ours
let clock = Date.now();
Date.now = () => clock;
const C = ctx.creatures.get('rookgaard'); for (const r of [...C.all]) C.remove(r);
const step = (ms) => { clock += ms; ctx.tick.now = clock; ctx.tick.dt = ms / 1000; ctx.tick.n++; };
for (const s of Object.values(people).flat()) { s.send = () => {}; s.area = 'rookgaard'; if (s.motion) s.motion.first = false; }

/** a full stack of arrows again */
function quiver(s) { const inv = inventoryOf(ctx, s), id = inv.L.ammoPick?.arrow; if (id && s.character.vocation === 'paladin') { inv.L.bag = []; inv.L.stack = {}; inv.give(id, 100); } }
function dress(s, vocation, level) {
  const g = GEAR[level], inv = inventoryOf(ctx, s), L = inv.L;
  L.exp = I.expForLevel(level); L.attackSkill = level - 8; L.points = 0; L.mlvl = g.magic[vocation];
  const main = { knight: 'sword', paladin: 'distance' }[vocation];
  L.skills = { ...L.skills, sword: 10, distance: 10, shielding: vocation === 'knight' ? g.shielding : 10, ...(main && { [main]: g.skill }) };
  L.equip = { pack: L.equip.pack };
  for (const n of g[vocation]) { const it = I.findItem(n); if (!it) throw new Error('no ' + n); if (/arrow/.test(n)) { L.bag = []; L.stack = {}; inv.give(it.id, 100); (L.ammoPick ||= {}).arrow = it.id; } else L.equip[it.slot] = it.id; }
  inv.changed();
  change(ctx, [s], () => {});
}
const fresh = (s) => {
  const c = s.character; c.hp = maxHp(c, ctx); c.mana = maxMana(c, ctx);
  Object.assign(s, { dead: false, magic: null, buffs: null, hot: null, guard: null, combo: null, lastBlow: undefined, lastShot: undefined, lastDrawn: undefined, shotFree: undefined, safeUntil: 0, regen: null, lull: null, stealth: 0 });
};
const at = (a, b, gap) => { const p = ctx.world.standSpot('rookgaard', -120, -160); a.pos = { ...p, yaw: Math.PI / 2 }; b.pos = { ...p, x: p.x + gap, yaw: -Math.PI / 2 }; };

// ---------- what somebody can do: { id, secs it keeps their hands busy, when in that time it lands, do(a, b) }
const DEF_T = [0.08, 0.14, 0.26], CHAIN = 0.85, CONTACT = 0.45;
const spellMove = (sp) => (sp.shape === 'area' ? MOVES.castSlam : MOVES.castPush);
function combos(vocation) {   // the blows of a combo as one thing to do, so many seconds each
  const P = ATTACK_PROFILES[vocation].sword;
  return ['LLL', 'LLH', 'LHH', 'H', 'LH'].map((seq) => {
    let t = 0; const blows = [];
    for (let n = 1; n <= seq.length; n++) { const m = MOVES[P[seq.slice(0, n)]], [w, sw] = m.t || DEF_T; blows.push([t + w + CONTACT * sw, m.id]); t += w + CHAIN * sw; }
    return { id: seq, secs: t, blows };
  });
}
function doings(s, vocation) {
  const c = s.character, out = [];
  if (vocation === 'knight') for (const k of combos(vocation)) out.push({ kind: 'blow', id: k.id, secs: k.secs, acts: k.blows.map(([t, m]) => [t, (a, b) => attack(a, { t: 'attack', target: { player: b.character.id }, kind: 'melee', move: m }, ctx)]) });
  else if (vocation === 'paladin') out.push({ kind: 'bow', id: 'full draw', secs: 1.75, acts: [[1.0, (a, b) => attack(a, { t: 'attack', target: { player: b.character.id }, kind: 'ranged', move: 'bowShot', power: 1 }, ctx)]] });
  else out.push({ kind: 'wand', id: 'bolt', secs: 0.6, acts: [[0.15, (a, b) => attack(a, { t: 'attack', target: { player: b.character.id }, kind: 'wand', move: 'wandBolt' }, ctx)]] });
  for (const id of S.CLASS_WHEEL[vocation]) {
    const sp = S.SPELLS[id];
    if (sp.lvl > c.level || sp.group === 'support') continue;
    const m = sp.group === 'healing' ? MOVES.castRaise : spellMove(sp), [w, sw, rec] = m.t;
    out.push({ kind: sp.group === 'healing' ? 'heal' : 'spell', id, sp, secs: w + sw + rec, acts: [[w + CONTACT * sw, (a, b) => cast(a, { t: 'cast', spell: id, ...(sp.group === 'attack' && ['missile', 'melee'].includes(sp.shape) && { target: { player: b.character.id } }), ...(sp.group === 'attack' && { x: b.pos.x, z: b.pos.z }) }, ctx)]] });
  }
  return out;
}
const gapFor = (a, b) => ([a, b].includes('knight') ? 1 : 2.2);

/** what each of them does to the other on average, and what a heal gives back */
function measure(a, b, va, vb) {
  const D = doings(a, va);
  for (const d of D) {
    let sum = 0; const N = 60; d.most = 0; quiver(a);
    for (let i = 0; i < N; i++) {
      step(3600e3); fresh(a); fresh(b); at(a, b, gapFor(va, vb)); b.character.hp = 1e6; a.character.mana = 1e6;
      if (d.kind === 'heal') a.character.hp = 1;
      let t = 0; for (const [when, act] of d.acts) { step(Math.round((when - t) * 1000)); t = when; act(a, b); }
      const n = d.kind === 'heal' ? a.character.hp - 1 : 1e6 - b.character.hp; sum += n; d.most = Math.max(d.most, n);
    }
    d.does = sum / N; d.rate = d.does / d.secs;
  }
  return D;
}
function fight(a, b, Da, Db, va, vb) {
  step(3600e3); fresh(a); fresh(b);
  const near = gapFor(va, vb), knight = va === 'knight' ? a : vb === 'knight' ? b : null; let gap = FROM && knight && va !== vb ? FROM : near;
  at(a, b, gap);
  if (SHIELD) for (const [s, v] of [[a, va], [b, vb]]) if (v === 'sorcerer' || v === 'druid') (s.buffs ||= {}).manaShield = { until: 1e12, mul: 1 };
  const side = [{ s: a, o: b, D: Da, v: va }, { s: b, o: a, D: Db, v: vb }].map((q) => ({ ...q, free: Math.random() * 0.2, queue: [], done: 0 }));
  if (Math.random() < 0.5) side.reverse();
  for (let t = 0; t < LONGEST; t += 0.025) {
    step(25);
    if (gap > near) { gap = Math.max(near, gap - RUN * 0.025); at(a, b, gap); }
    for (const q of side) {
      regenStep(ctx, q.s, 0.025);
      while (q.queue.length && q.queue[0][0] <= t) { const [, act] = q.queue.shift(); act(q.s, q.o); if (q.o.character.hp <= 0) return { win: q.v, first: q.s === a, secs: t, left: q.s.character.hp / maxHp(q.s.character, ctx), done: q.done, heals: side.map((x) => x.heals || 0) }; }
      if (t < q.free) continue;
      if (q.s === knight && gap > near) continue;   // still running
      const c = q.s.character, M = q.s.magic || { cd: {}, group: {} }, now = ctx.tick.now / 1000;
      const can = (d) => !d.sp || (c.mana >= d.sp.mana && now >= (M.cd[d.id] || 0) && now >= (M.group[d.sp.group] || 0));
      const reach = (d) => !(gap > near) || d.kind === 'bow' || (d.sp && (d.sp.range || 0) >= gap) || d.kind === 'wand' && gap <= 4;
      let d = null;
      if (c.hp < maxHp(c, ctx) / 2) d = q.D.filter((x) => x.kind === 'heal' && can(x)).sort((x, y) => y.does - x.does)[0];
      if (d) q.heals = (q.heals || 0) + 1;
      d ||= q.D.filter((x) => x.kind !== 'heal' && can(x) && reach(x) && !(x.kind === 'wand' && c.mana < 20)).sort((x, y) => y.rate - x.rate)[0];
      if (!d) continue;
      q.done++; q.free = t + d.secs; q.queue = d.acts.map(([w, act]) => [t + w, act]);
    }
  }
  return { win: null, secs: LONGEST, left: 1, done: 0 };
}
const NEW = { armor: R.PVP.armor, bow: R.PVP.bow, most: R.PVP.bowMost, gain: +S.WEAPON_SPELLS.on };
/** 'old', 'new', or numbers as armor:bow:spells:most, such as 0.01:0.6:1:0.4 */
export function rules(name) {
  const [armor, bow, gain, bowMost = Infinity] = name === 'old' ? [0, 1, 0] : name === 'new' ? [NEW.armor, NEW.bow, NEW.gain, NEW.most] : name.split(':').map(Number);
  Object.assign(R.PVP, { armor, bow, bowMost }); S.WEAPON_SPELLS.on = !!gain;
}
const mid = (L) => { const q = [...L].sort((x, y) => x - y); return q[q.length >> 1]; };
const out = [];
for (const level of LEVELS) for (const v of CLASSES) for (const s of people[v]) dress(s, v, level) || 0;
for (const level of LEVELS) {
  for (const v of CLASSES) for (const s of people[v]) dress(s, v, level);
  console.log(`\nLevel ${level}: ` + CLASSES.map((v) => { const s = people[v][0]; return `${NAME[v]} ${maxHp(s.character, ctx)} health, armor ${inventoryOf(ctx, s).stats().armor}`; }).join('; '));
  for (const rule of RULES) {
    rules(rule);
    const does = {}, k = (a, b) => a + ' ' + b;
    for (const va of CLASSES) for (const vb of CLASSES) does[k(va, vb)] = measure(people[va][0], people[vb][1], va, vb);
    for (const [i, va] of CLASSES.entries()) for (const vb of CLASSES.slice(i)) {
      const F = []; for (let n = 0; n < FIGHTS; n++) { for (const s of [people[va][0], people[vb][1]]) dress(s, s === people[va][0] ? va : vb, level); F.push(fight(people[va][0], people[vb][1], does[k(va, vb)], does[k(vb, va)], va, vb)); }
      const wins = F.filter((f) => f.first).length, none = F.filter((f) => !f.win).length;
      const row = { level, rule, a: NAME[va], b: NAME[vb], secs: +mid(F.map((f) => f.secs)).toFixed(1), aWins: wins, none, of: FIGHTS, left: +(F.reduce((n, f) => n + f.left, 0) / F.length).toFixed(2) };
      out.push(row);
      console.log(`${rule.padEnd(12)} ${row.a} and ${row.b}`.padEnd(38), `${row.secs} s`.padEnd(9), va === vb ? '' : `${row.a} wins ${wins} of ${FIGHTS}`, none ? `(${none} without an end)` : '', `winner has ${Math.round(row.left * 100)}%`);
    }
    if (process.argv.includes('--does')) for (const va of CLASSES) for (const vb of CLASSES) console.log(`  ${rule} ${NAME[va]} on ${NAME[vb]}: ` + does[k(va, vb)].map((d) => `${d.id} ${Math.round(d.does)}${d.kind === 'heal' ? '' : ` (${Math.round(d.rate)}/s, at most ${d.most})`}`).join(', '));
    out.push({ level, rule, does: Object.fromEntries(Object.entries(does).map(([n, D]) => [n, D.map(({ id, kind, does: n2, rate, most }) => ({ id, kind, most, does: Math.round(n2), rate: Math.round(rate) }))])) });
  }
}
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(out, null, 1));
fs.rmSync(dir, { recursive: true, force: true });
process.exit(0);
