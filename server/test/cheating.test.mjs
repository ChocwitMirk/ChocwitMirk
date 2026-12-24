// L11: what a changed game could get away with in a fight. Swings follow the game's own combos and take their time; a class only
// swings and shoots what it can; a guard can't always be 'just raised'; nobody fights unseen, or runs at a mount's speed on foot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { checkMove } from '../src/players.mjs';
import { asClass } from './as-class.mjs';
import { loadGameModules } from '../shared/game-modules.mjs';
import { classOnly, swing, weaponKind } from '../src/swings.mjs';
import { blockKind, meleeMove, raised, shotMove } from '../src/combat.mjs';
import { drawn } from '../src/arrows.mjs';

const until = async (what, done, ms = 10000) => { for (const end = Date.now() + ms; Date.now() < end;) { const v = done(); if (v) return v; await new Promise((r) => setTimeout(r, 15)); } throw new Error(`no ${what}`); };
const game = loadGameModules().modules, { MOVES, ATTACK_PROFILES } = game['app/data/attacks.js'], { itemById } = game['app/game/inventory.js'];
const HELD = { fist: null, sword: 2376, axe: 2386, club: 2398, sword2: 2377, axe2: 2378, club2: 2391, spear: 2389 };
const held = (kind) => (HELD[kind] ? itemById(HELD[kind]) : null);
/** what a page does: [time it lands, move] of every press, each queued behind the swing before it (CombatController, view/combat.js) */
function play(vocation, kind, presses, rnd) {
  const P = ATTACK_PROFILES[vocation], T = P[kind], out = [];
  let start = 0, seq = '', pattern = null;
  for (const key of presses) {
    seq = T[seq + key] ? seq + key : key;
    if (T.patterns && seq === 'L') pattern = T.patterns[Math.floor(rnd() * T.patterns.length)];
    const speedy = T.patterns && /^L+$/.test(seq), m = MOVES[speedy ? pattern[seq.length - 1] : T[seq]], f = speedy ? 0.93 + rnd() * 0.14 : 1;
    if (m.shot) { seq = ''; continue; }
    const [w, s] = m.t || [0.08, 0.14, 0.26];
    out.push([start + (w + 0.45 * s) / f, m.id]);
    start += (w + 0.85 * s) / f;
  }
  return out;
}

test('every combo of every class lands on the server, with blows that miss and a connection that stutters', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let n = 0;
  for (const vocation of ['none', 'knight', 'paladin', 'sorcerer', 'druid']) for (const kind of Object.keys(HELD)) {
    if (!ATTACK_PROFILES[vocation][kind] || weaponKind(game, vocation, held(kind)) !== kind) continue;
    for (let round = 0; round < 40; round++) {
      const session = {}, weapon = held(kind), presses = Array.from({ length: 30 }, () => (rnd() < 0.7 ? 'L' : 'H'));
      let last = 0;
      for (const [t, id] of play(vocation, kind, presses, rnd)) {
        if (rnd() < 0.3) continue;                                       // hit nobody: the page says nothing
        const now = last = Math.max(last, 100 + t + rnd() * 0.25);       // up to 250 ms late, never out of order
        const move = meleeMove(game, id, weapon, vocation);
        assert.equal(move.id, id);
        assert.ok(swing(game, session, { vocation, weapon, move, now }), `${vocation} ${kind} ${id} at ${t.toFixed(2)}`);
        n++;
      }
    }
  }
  assert.ok(n > 10000, `${n} blows`);
});

test('the strongest move over and over does no more than its own swing allows', () => {
  const tries = (vocation, kind, id) => {
    const session = {}, weapon = held(kind), move = meleeMove(game, id, weapon, vocation); let hits = 0;
    for (let now = 100; now < 160; now += 0.02) if (swing(game, session, { vocation, weapon, move, now })) hits++;
    return 60 / hits;                                                    // seconds a blow
  };
  assert.ok(tries('knight', 'club', 'clubSmashC') > 0.9);                // club: swing, then the smash (it was one every 0.3 s)
  assert.ok(tries('knight', 'sword', 'swordHeavy') > 0.65);
  assert.ok(tries('knight', 'sword', 'swordThrust') > 0.6);              // the third blow of a combo: the first two take their time too
  assert.ok(tries('knight', 'fist', 'kick1') > 0.7);
  // a mage swings a knight's weapon like nothing at all; a small sword is fine
  const big = held('sword2');
  assert.equal(weaponKind(game, 'sorcerer', big), 'fist'); assert.equal(meleeMove(game, 'sword2Heavy', big, 'sorcerer').id, 'jab1');
  assert.equal(weaponKind(game, 'sorcerer', held('sword')), 'sword');
  assert.match(classOnly('druid', big), /Only Knights and Rangers/); assert.equal(classOnly('knight', big), null); assert.equal(classOnly('druid', itemById(2512)), null);
  // bows are for those who can shoot them; stones for everyone
  const bow = itemById(2456);
  assert.equal(shotMove(game, 'bowShot', bow, 'ranged', 'knight'), null); assert.equal(shotMove(game, 'bowShot', bow, 'ranged', 'paladin').id, 'bowShot');
  assert.equal(shotMove(game, 'stoneThrow', itemById(1294), 'ranged', 'druid').id, 'stoneThrow');
});

test('changing weapons between blows and shots gains nothing', () => {
  const vocation = 'paladin', session = {}, axe = held('axe'), chop = MOVES.axeChopC; let blows = 0, shots = 0;
  for (let now = 100; now < 160; now += 0.02) {
    if (swing(game, session, { vocation, weapon: axe, move: chop, now })) blows++;
    if (drawn(session, now, { cd: 0.75, draw: 1, want: 0 }) !== null) shots++;
  }
  assert.ok(blows * 0.5 + shots * 0.63 < 63, `${blows} blows and ${shots} shots in a minute`);
});

test('on a server: parries, fighting while arriving, a mount\'s speed, and gear that isn\'t for your class', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-cheat-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  await post('/api/register', { account: 'cheater', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'cheater', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Sly', look: {} }, token), 'druid');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.431' }));
  t.after(() => ws.close());
  const { area } = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], P = session.pos, C = ctx.creatures.get(area);
  const inv = inventoryOf(ctx, session);
  C.sim._behave = () => {};

  // a druid can't put on a knight's sword or shield, whatever the page asks, nor block with one
  change(ctx, [session], () => { inv.give(2377, 1); inv.give(2509, 1); inv.changed(); });
  p.send({ t: 'inv', op: 'equip', from: `bag:${inv.bagIndex(2377)}`, item: 2377 });
  await until('no', () => p.of('sys').some((m) => /Only Knights and Rangers can use the two handed sword/.test(m.text)));
  assert.ok(!inv.L.equip.weapon || inv.L.equip.weapon !== 2377);
  assert.equal(blockKind(game, 'druid', { equipped: (s) => (s === 'weapon' ? itemById(2377) : null) }), '');
  assert.equal(blockKind(game, 'paladin', { equipped: (s) => (s === 'weapon' ? itemById(2377) : null) }), '');
  assert.equal(blockKind(game, 'knight', { equipped: (s) => (s === 'weapon' ? itemById(2377) : null) }), 'weapon');

  // a guard lifted ten times a second parries once, then it's an ordinary guard until a moment has passed
  change(ctx, [session], () => { inv.L.equip = { shield: 2512 }; inv.changed(); });
  P.yaw = 0;
  const foe = { x: P.x, z: P.z + 1 }, lift = async () => { session.guard = null; p.send({ t: 'block', on: true }); await until('up', () => session.guard); return raised(ctx, session, foe, 50).blocked; };
  assert.equal(await lift(), 'parried'); assert.equal(await lift(), 'blocked'); assert.equal(await lift(), 'blocked');
  session.parryAt -= 1; assert.equal(await lift(), 'parried');
  // you walk slowly behind it, as in the game
  const step = (metres) => { Object.assign(session.motion, { at: 0, budget: 0, first: false }); const w = ctx.world.step; ctx.world.step = () => null; const at = { ...P }, r = checkMove(ctx, session, { ...P, x: P.x + metres, area }, 1000); ctx.world.step = w; Object.assign(session.pos, at); return r; };
  const far = session.topSpeed ? session.topSpeed * 0.8 : 5.6;
  session.guard.at -= 2; assert.equal(step(far), 'speed');
  session.guard = null; assert.notEqual(step(far), 'speed');

  // nobody fights before their game says it's there: the first blow makes them seen
  session.motion.first = true;
  const rat = C.add('Rat', P.x, P.z + 1, 0, P.y); await until('awake', () => C.sim.list.includes(rat));
  p.send({ t: 'attack', target: { nid: rat.nid }, kind: 'melee', move: 'jab1' });
  await until('seen', () => session.motion.first === false);

  // on and off a mount over and over: the head start comes once in 3 s, and no mount speed is left on foot
  const o = ctx.pets.ownerOf(session), get = () => { o.ride = { r: { owner: o, petRec: { id: 1, kind: 'Sheep', name: 'Dolly' }, ridden: {}, def: { name: 'Sheep' } } }; session.swift = { mul: 1.5, until: Infinity }; session.motion.budget = 0; ctx.pets.getOff(session); return session.motion.budget; };
  session.topSpeed ||= 7;
  assert.ok(get() > 5); assert.equal(session.swift, null); assert.equal(get(), 0);
  session.hopOff -= 4000; assert.ok(get() > 5);
});
