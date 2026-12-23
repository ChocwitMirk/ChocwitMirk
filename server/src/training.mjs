// Training yards and the trainers' trial (S51), as the game's main script has them since v0.7.326 (training, trainStation,
// trainSkillAt, trainGain, updateTraining and the trainers' talk there; they draw, so they can't run here).
//
// Every town in the game's TRAINERS (app/data/npcs.js) has a yard: a straw dummy (swords, axes, clubs, fists), an archery
// target (distance), a sparring dummy (shielding, with a shield) and a mana crystal (magic level). Its trainer stands
// behind the row (npcs.mjs asks trainerSpot). Training time: every creature you kill that gives experience earns a minute,
// up to an hour (`bank`); the trial's two hours (`bonus`) go first. State in inv.data.train = { bank, bonus, q, yards },
// as in the game, so it reaches the game in `invset`.
//
// `train { station, on }`: stand at a station and start, or stop. The server then trains you on its own clock (the game
// swings at the dummy for you there too): half a try each time, every `every` seconds of the station, and the crystal
// draws mana. Training rests your stamina at the bed speed (sleepers.mjs). The stations are boxes you can't walk through. Stepping more than 0.9 m away, dying, running out of time or changing weapons stops it.
//
// The trial (`q`: new → active → done): a full round, TRAIN_ROUND at every station, in every yard; then any trainer
// gives the two hours. "A Home of Your Own" chapter 2 needs it (hq.mjs).

import { change, inventoryOf, sendStats } from './inventory.mjs';

export const TRAIN_CAP = 3600, TRAIN_PER_KILL = 60, TRAIN_BONUS = 7200, TRAIN_RATE = 0.5;   // main.js
export const TRAIN_KINDS = {
  melee: { name: 'straw dummy', lx: -3.9, lz: 0, stand: 1.25, every: 1.5 },
  archery: { name: 'archery target', lx: -1.3, lz: -1.2, stand: 2.6, every: 1.9 },
  spar: { name: 'sparring dummy', lx: 1.3, lz: 0, stand: 1.25, every: 2.2 },
  magic: { name: 'mana crystal', lx: 3.9, lz: 0, stand: 1.3, every: 1.0 },
};
const STAY = 0.9, REACH = 1.3;   // metres: how far you may drift while training, and from the spot when you start
const SKILL_NAME = { sword: 'sword fighting', axe: 'axe fighting', club: 'club fighting', fist: 'fist fighting', distance: 'distance fighting', shielding: 'shielding' };

/** local yard coordinates (x along the row, z towards the side you stand on) to the world (main.js yardPoint) */
export function yardPoint(Y, lx, lz) { const c = Math.cos(Y.yaw), s = Math.sin(Y.yaw); return { x: Y.x + lx * c + lz * s, z: Y.z - lx * s + lz * c }; }
/** where a town's trainer stands (buildTrainingYard) */
export function trainerSpot(ctx, area, at, yaw) {
  yards(ctx);   // the stations first, as the game builds them
  const p = yardPoint({ x: at[0], z: at[1], yaw }, 0, -2.4);
  return ctx.world.standSpot(area, p.x, p.z, { maxR: 3 });
}

const yardsMemo = new WeakMap();   // ctx -> [{ area, town, name, x, z, yaw, st: [{ kind, K, x, y, z, sx, sz }] }]
export function yards(ctx) {
  let list = yardsMemo.get(ctx);
  if (list) return list;
  list = [];
  for (const [area, town, name, , at, yaw] of ctx.game['app/data/npcs.js'].TRAINERS || []) {
    if (!ctx.world.areas.has(area)) continue;
    const Y = { area, town, name, x: at[0], z: at[1], yaw, st: [] }, W = ctx.world.get(area).world;
    for (const [kind, K] of Object.entries(TRAIN_KINDS)) {
      const p = yardPoint(Y, K.lx, K.lz), sp = ctx.world.standSpot(area, p.x, p.z, { maxR: 2 }), s = yardPoint(Y, K.lx, K.lz + K.stand);
      const y = sp.y;
      W.addBox(p.x - 0.35, y, p.z - 0.35, p.x + 0.35, y + 1.6, p.z + 0.35, { color: 'none', tag: 'npc' });   // you can't walk through it
      Y.st.push({ kind, K, x: p.x, y, z: p.z, sx: s.x, sz: s.z });
    }
    list.push(Y);
  }
  yardsMemo.set(ctx, list);
  return list;
}

export function trainState(inv) {
  const t = inv.data.train || (inv.data.train = { bank: 0, bonus: 0, q: 'new', yards: {} });
  t.yards = t.yards || {};
  if (!Number.isFinite(t.bank)) t.bank = 0;
  if (!Number.isFinite(t.bonus)) t.bonus = 0;
  return t;
}
const timeLeft = (t) => Math.max(0, t.bank) + Math.max(0, t.bonus);
function words(sec) {
  const m = Math.round(sec / 60);
  if (m < 1) return 'less than a minute';
  const h = Math.floor(m / 60), r = m % 60;
  return [h ? h + (h > 1 ? ' hours' : ' hour') : '', r ? r + (r > 1 ? ' minutes' : ' minute') : ''].filter(Boolean).join(' and ');
}
const roundDone = (t, name) => { const r = t.yards[name] || {}; return Object.keys(TRAIN_KINDS).every((k) => (r[k] || 0) >= ctxRound.n); };
const ctxRound = { n: 5 };   // TRAIN_ROUND, read from the game in start()
const say = (session, text, kind = 'info') => session.send({ t: 'sys', kind, text });

/** what the station trains with what you hold now: { key, what } or { why } (main.js trainSkillAt) */
export function skillAt(ctx, inv, kind) {
  const w = inv.equipped('weapon');
  if (kind === 'magic') return { key: 'magic', what: 'magic level' };
  if (kind === 'spar') { const sh = inv.equipped('shield'); return sh && sh.weaponType === 'shield' ? { key: 'shielding', what: SKILL_NAME.shielding } : { why: 'Hold a shield to train shielding at the sparring dummy.' }; }
  if (kind === 'archery') return w && w.weaponType === 'distance' ? { key: 'distance', what: SKILL_NAME.distance } : { why: 'Hold a bow, crossbow, spear or throwing stones to train at the archery target.' };
  if (w && (w.weaponType === 'distance' || w.weaponType === 'wand')) return { why: 'Use the archery target or the mana crystal for that. The straw dummy is for swords, axes, clubs and fists.' };
  const fist = !(w && ['sword', 'axe', 'club'].includes(w.weaponType));
  const key = ctx.game['app/sim/combat-rules.js'].meleeSkill(w, fist);
  return { key, what: SKILL_NAME[key] || key };
}

function stationAt(ctx, session, kind) {
  const P = session.pos;
  for (const Y of yards(ctx)) {
    if (Y.area !== session.area) continue;
    const st = Y.st.find((q) => q.kind === kind);
    if (st && Math.abs(P.y - st.y) <= 1.5 && Math.hypot(P.x - st.sx, P.z - st.sz) < REACH) return { Y, st };
  }
  return null;
}

function stop(session, text, kind = 'note') {
  if (!session.training) return;
  session.trained = session.training.spent;   // seconds trained but not paid for yet: the next start pays them
  session.training = null;
  if (text) say(session, text, kind);
}

// ---------- train { station, on }

function train(session, msg, ctx) {
  if (!session.character || session.dead) return;
  const inv = inventoryOf(ctx, session), t = trainState(inv);
  if (!msg.on) { stop(session, `You stop training. ${words(timeLeft(t))} of training time left.`); return; }
  const at = stationAt(ctx, session, msg.station);
  if (!at) return say(session, 'Stand at a training station first.', 'warn');
  if (timeLeft(t) <= 0) return say(session, `You have no training time. Hunt to earn it: every creature you slay gives ${TRAIN_PER_KILL / 60} minute, up to ${TRAIN_CAP / 3600} hour.`, 'warn');
  const sk = skillAt(ctx, inv, msg.station);
  if (sk.why) return say(session, sk.why, 'warn');
  // starting again pays for the time before it and waits out the last action, so pressing the button fast gains nothing
  const spent = session.training?.spent ?? session.trained ?? 0, wait = ((session.trainNext ?? 0) - Date.now()) / 1000;
  session.training = { ...at, key: sk.key, x: session.pos.x, z: session.pos.z, next: spent + Math.max(at.st.K.every * 0.3, wait), spent };
  say(session, `Training ${sk.what} at the ${at.st.K.name}. ${words(timeLeft(t))} of training time left. Step away to stop.`, 'note');
}

export const messages = { train };

/** one action at a station counts for that yard's round while the trial is on (main.js trainGain) */
function gain(ctx, session, inv, T) {
  const t = trainState(inv);
  if (t.q !== 'active') return;
  const r = t.yards[T.Y.name] || (t.yards[T.Y.name] = {}), kind = T.st.kind, N = ctxRound.n;
  if ((r[kind] || 0) >= N) return;
  r[kind] = (r[kind] || 0) + 1;
  if (r[kind] < N) return;
  const left = Object.keys(TRAIN_KINDS).filter((k) => (r[k] || 0) < N).map((k) => TRAIN_KINDS[k].name);
  if (left.length) return say(session, `Trainer's trial: ${TRAIN_KINDS[kind].name} done here. Still to do in ${T.Y.town}: ${left.join(', ')}.`, 'note');
  const all = yards(ctx), done = all.filter((y) => roundDone(t, y.name)).length;
  say(session, done >= all.length ? `Trainer's trial: all ${all.length} training yards done! Go back to any trainer for your reward.` : `Trainer's trial: full round done in ${T.Y.town} (${done} of ${all.length} yards).`, 'note');
}

function step(ctx, session, dt) {
  const T = session.training;
  if (session.dead || !session.character) return stop(session, '');
  if (session.area !== T.Y.area || Math.hypot(session.pos.x - T.x, session.pos.z - T.z) > STAY) return stop(session, `You stop training. ${words(timeLeft(trainState(inventoryOf(ctx, session))))} of training time left.`);
  // saved once a second, or when the next action is due: every save goes to the database and to the player's game
  T.spent += dt;
  if (T.spent < 1 && T.next > T.spent) return;
  dt = T.spent; T.spent = 0;
  const inv = inventoryOf(ctx, session), c = session.character;
  change(ctx, [session], () => {
    const t = trainState(inv);
    // the clock: the trial's two hours first, then the hour you hunted for
    if (t.bonus > 0) t.bonus = Math.max(0, t.bonus - dt); else t.bank = Math.max(0, t.bank - dt);
    inv.changed();
    if (timeLeft(t) <= 0) return stop(session, `Your training time is used up. Go hunting to earn more: every creature you slay gives ${TRAIN_PER_KILL / 60} minute, up to ${TRAIN_CAP / 3600} hour.`, 'warn');
    if ((T.next -= dt) > 0) return;
    T.next = T.st.K.every;
    session.trainNext = Date.now() + T.next * 1000;
    const sk = skillAt(ctx, inv, T.st.kind);
    if (sk.why || sk.key !== T.key) return stop(session, sk.why || 'You changed weapons. Press the button again to train with it.', 'warn');
    if (T.st.kind === 'magic') {   // the crystal draws your mana: half of it counts towards magic level
      const max = ctx.game['app/data/vocations.js'].maxManaFor(c.vocation, c.level), draw = Math.min(c.mana, Math.max(5, Math.round(max * 0.04)));
      if (draw < 1) return;
      c.mana -= draw;
      gain(ctx, session, inv, T);
      const up = inv.addManaSpent(draw * TRAIN_RATE);
      if (up) session.send({ t: 'skill', skill: 'magic', level: up, pct: 0 });
      sendStats(ctx, session);
      return;
    }
    const up = inv.addSkillTry(T.key, TRAIN_RATE);
    gain(ctx, session, inv, T);
    if (up) session.send({ t: 'skill', skill: T.key, level: up, pct: 0 });
  });
}

let last = 0;
export function tick(ctx) {
  const now = Date.now(), dt = last ? Math.min(1, (now - last) / 1000) : 0;
  last = now;
  if (!dt) return;
  for (const s of ctx.players.values()) {
    if (!s.training) continue;
    try { step(ctx, s, dt); } catch (e) { s.training = null; ctx.log.warn(`training for ${s.character?.name}: ${e.message}`); }
  }
}

// ---------- the trainers' talk (train-time, train-quest, train-quest-yes)

export function trainTalk(ctx, session, name, topic) {
  const inv = inventoryOf(ctx, session), t = trainState(inv), N = ctxRound.n;
  if (topic === 'train-time') return `You have ${words(timeLeft(t))} of training time${t.bonus > 0 ? `, ${words(t.bonus)} of it from my trial` : ''}. Every creature you slay earns you ${TRAIN_PER_KILL / 60} minute, up to ${words(TRAIN_CAP)}. Then you must hunt again.`;
  const all = yards(ctx), left = all.filter((y) => !roundDone(t, y.name));
  const here = all.find((y) => y.name === name), list = (ys) => ys.map((y) => y.town).join(', ');
  if (topic === 'train-quest-yes') { if (t.q === 'new') t.q = 'active'; return { text: `Good. Visit every training yard: ${list(all)}. At each one, finish a full round: ${N} times at the straw dummy, the archery target, the sparring dummy and the mana crystal. Then come back to me or any trainer.` }; }
  if (t.q === 'new') return { ask: true, text: `A real fighter trains everywhere, not just at home. My trial: visit the training yard in every town, all ${all.length} of them, and finish a full round of training at each one: every station, ${N} times. Do it and I will give you two full hours of training on top of your usual hour. Will you do it?` };
  if (t.q === 'active' && left.length) {
    const r = (here && t.yards[here.name]) || {}, todo = here ? Object.keys(TRAIN_KINDS).filter((x) => (r[x] || 0) < N) : [];
    return { text: `${all.length - left.length} of ${all.length} yards done. Still to visit: ${list(left)}.` + (here && todo.length ? ` Here you still need: ${todo.map((x) => `the ${TRAIN_KINDS[x].name} (${r[x] || 0}/${N})`).join(', ')}.` : '') };
  }
  if (t.q === 'active') { t.q = 'done'; t.bonus += TRAIN_BONUS; return { text: 'Every yard in the land knows your name now. Two full hours of training are yours, on top of your usual hour. Use them at any training yard.' }; }
  return { text: 'You have finished my trial already. Earn your training time by hunting now.' };
}

export function start(ctx) {
  last = 0;
  yards(ctx);   // the stations stand from the start (their boxes block players and creatures)
  ctxRound.n = ctx.game['app/data/npcs.js'].TRAIN_ROUND || 5;
  const before = ctx.npcInfo;
  ctx.npcInfo = (session, name, topic) => {
    if (!String(topic || '').startsWith('train-')) return before?.(session, name, topic) ?? null;
    let r = null;
    change(ctx, [session], () => { r = trainTalk(ctx, session, name, topic); inventoryOf(ctx, session).changed(); });
    return r;
  };
  // every creature you slay that gives experience earns training time (main.js training.earn)
  ctx.on('creature:death', (creature, killer) => {
    if (!killer?.character || creature.friend || creature.pet || !(creature.def?.experience > 0)) return;
    const inv = inventoryOf(ctx, killer), t = trainState(inv);
    if (t.bank >= TRAIN_CAP) return;
    change(ctx, [killer], () => { t.bank = Math.min(TRAIN_CAP, t.bank + TRAIN_PER_KILL); inv.changed(); });
    if (t.bank >= TRAIN_CAP) say(killer, `Your training time is full: ${words(TRAIN_CAP)}.`, 'note');
  });
}
