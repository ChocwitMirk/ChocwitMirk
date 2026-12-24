// The match host. The same class runs inside the browser for solo play and inside
// server/server.mjs for online play, so the rules exist once.
//
// Privacy rules, enforced here:
//  - the hidden solution and all undiscovered evidence text never leave this class
//  - a clue is sent only to the detective who found it
//  - notebooks are never stored; one page passes through, once, when a peek is authorised
import { blocked, CASE_ROOMS, PASSAGES, roomOf, START } from '../layout.js';
import { CARDS, CARD_COOLDOWN, CLUES_PER_CARD, FALSE_TIPS, HAND_LIMIT, PEEK_SECS } from '../tricks.js';
import { rng } from '../case/generator.js';
import { solve } from '../case/solver.js';

const TOPICS = ['alibi', 'seen', 'gossip', 'about'];
const TOPIC_TITLE = { alibi: 'alibi', seen: 'what they saw', gossip: 'rumours', about: 'background' };
const cleanText = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, n);
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(+v) ? +v : 0));

// A page from another player is untrusted: rebuild it from known fields only.
export function cleanPage(p) {
  if (!p || typeof p !== 'object') return { text: '', strokes: [], labels: [], photos: [] };
  let budget = 40000;
  return {
    text: cleanText(p.text, 4000),
    strokes: (Array.isArray(p.strokes) ? p.strokes : []).slice(0, 1500).map(s => {
      const pts = (Array.isArray(s?.p) ? s.p : []).slice(0, Math.min(4000, budget)).map(n => Math.round(num(n, -100, 1300)));
      budget -= pts.length;
      return { c: /^#[0-9a-f]{6}$/i.test(s?.c) ? s.c : '#42392d', w: num(s?.w, 1, 60), e: s?.e ? 1 : 0, p: pts };
    }),
    labels: (Array.isArray(p.labels) ? p.labels : []).slice(0, 60).map(l => ({ x: num(l?.x, 0, 1000), y: num(l?.y, 0, 1150), t: cleanText(l?.t, 120) })),
    photos: (Array.isArray(p.photos) ? p.photos : []).slice(0, 6).filter(f => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,60000}$/.test(f?.src)).map(f => ({ x: num(f.x, -100, 1000), y: num(f.y, -100, 1150), w: num(f.w, 80, 600), cap: cleanText(f.cap, 60), src: f.src })),
  };
}

// Says in plain words what one found clue proves. Built only from the clue the detective already has.
export function meaningOf(facts, c) {
  const any = l => l.length < 2 ? l[0] : l.slice(0, -1).join(', ') + ' or ' + l.at(-1), who = id => c.suspects.find(s => s.id === id).name, out = [];
  const names = (list, ids) => any(ids.map(id => list.find(o => o.id === id).name.toLowerCase()));
  for (const f of facts || []) {
    if (f.k === 'roomIn') out.push(`The murder happened in the ${any(f.ids)}.`);
    if (f.k === 'weaponIn') out.push(`The weapon was the ${names(c.weapons, f.ids)}.`);
    if (f.k === 'motiveIn') out.push(`The reason was: ${names(c.motives, f.ids)}.`);
    if (f.k === 'culprit') out.push({ hand: `The murderer is ${f.value}-handed.`, shoe: `The murderer wore ${f.value}.`, colour: `The murderer wore a ${f.value} coat.` }[f.trait]);
    if (f.k === 'trait') out.push({ hand: `${who(f.who)} is ${f.value}-handed.`, shoe: `${who(f.who)} wears ${f.value}.`, colour: `${who(f.who)} wears a ${f.value} coat.` }[f.trait]);
    if (f.k === 'present') out.push(`${who(f.who)} really was in the ${f.room} at ${c.time}.`);
    if (f.k === 'claim') out.push(`${who(f.who)} says they were in the ${f.room}. That could be a lie.`);
    if (f.k === 'with') out.push(`${who(f.who)} should tell you the same story.`);
    if (f.k === 'alone') out.push('If anyone else says they were in that room, somebody is lying.');
    if (f.k === 'saw') out.push(`${who(f.who)} was seen at the ${f.room}.`);
  }
  return out.join(' ');
}

// The questions a clue helps to answer, so the accusation screen can show it in the right place.
const ANSWERS = { roomIn: 'room', weaponIn: 'weapon', motiveIn: 'motive' };
const aboutOf = facts => [...new Set((facts || []).map(f => ANSWERS[f.k] || 'suspect'))];

export class Room {
  constructor({ caseData, send, now = () => performance.now() / 1000, seed = 'room' }) {
    this.case = caseData; this.send = send; this.now = now; this.R = rng(seed);
    this.players = new Map(); this.phase = 'lobby'; this.locks = []; this.plants = []; this.events = 0;
    this.total = caseData.items.length + caseData.suspects.length;
  }
  publicCase() {
    const c = this.case;
    return {
      id: c.id, seed: c.seed, title: c.title, intro: c.intro, time: c.time, victim: c.victim, weapons: c.weapons, rooms: c.rooms, motives: c.motives, total: this.total,
      items: c.items.map(({ id, x, z, y, room, prop }) => ({ id, x, z, y, room, prop, kind: 'evidence' })),
      suspects: c.suspects.map(({ id, name, role, room, x, z, look, traits }) => ({ id, name, role, room, x, z, look, traits })),
    };
  }
  roster() { return [...this.players.values()].map(p => ({ id: p.id, name: p.name, tint: p.tint, bot: !!p.bot, on: p.on, found: this.progress(p), solved: !!p.solved })); }
  // Which of the four questions this detective's own clues settle. Says that an answer can be worked out, never what it is.
  ready(p) {
    const facts = this.case.items.filter(i => p.clues.has(i.id)).flatMap(i => i.facts || []); for (const s of this.case.suspects) for (const [k, v] of Object.entries(s.topics)) if (p.clues.has(`ask:${s.id}:${k}`)) facts.push(...(v.facts || []));
    const r = solve(this.case, facts); return { suspect: r.suspects.length === 1, weapon: r.weapons.length === 1, room: r.rooms.length === 1, motive: r.motives.length === 1 };
  }
  sendReady(p, quiet) { if (!p.bot) this.send(p.id, { t: 'ready', ...this.ready(p), quiet }); }
  // Everything needed to carry on later. It holds the clues of every player, so it stays with the host.
  save() { return { phase: this.phase, events: this.events, locks: this.locks, plants: this.plants, players: [...this.players.values()].map(p => ({ ...p, clues: [...p.clues], found: [...p.found], peek: null, lastPeek: null })) }; }
  load(s) { Object.assign(this, { phase: s.phase, events: s.events, locks: s.locks, plants: s.plants }); this.players = new Map(s.players.map(p => [p.id, { ...p, on: false, clues: new Map(p.clues), found: new Set(p.found), lastMove: this.now() }])); }
  everyone(m) { for (const p of this.players.values()) if (p.on) this.send(p.id, m); }
  join(id, name, { bot = false, tint } = {}) {
    const all = [...this.players.values()], base = cleanText(name, 18).trim() || 'Detective'; let called = base; for (let i = 2; all.some(p => p.name.toLowerCase() === called.toLowerCase()); i++) called = `${base.slice(0, 16)} ${i}`;
    tint ??= [0, 1, 2, 3, 4, 5].find(n => !all.some(p => p.tint === n)) ?? 0;
    const s = START[this.players.size % START.length];
    const p = { id, name: called, bot, tint, on: true, x: s[0], z: s[1], r: 0, m: 0, clues: new Map(), found: new Set(), hand: [], nextCard: 0, free: 0, effects: [], bribes: [], wrong: 0, accuseAt: 0, lastMove: this.now(), lastPeek: null, solved: false };
    this.players.set(id, p);
    this.send(id, { t: 'welcome', you: id, phase: this.phase, roster: this.roster() });
    this.everyone({ t: 'roster', roster: this.roster() });
    if (this.phase === 'play') this.begin(p);
    return p;
  }
  resume(id) {
    const p = this.players.get(id); if (!p) return null;
    p.on = true; this.send(id, { t: 'welcome', you: id, phase: this.phase, roster: this.roster() });
    if (this.phase === 'play') {
      const t = this.now(); p.lastMove = t; this.send(id, { t: 'begin', case: this.publicCase(), at: [p.x, p.z], back: true });
      for (const l of this.locks) this.send(id, { t: 'lock', room: l.room, by: l.by, left: l.until - t });
      for (const o of this.plants) this.send(id, { t: 'plant', id: o.id, x: o.x, z: o.z, y: o.y, room: o.room, mine: o.by === id });
      for (const c of p.clues.values()) this.send(id, { t: 'clue', clue: c, quiet: true });
      this.sendHand(p); this.sendEffects(p); this.sendReady(p, true);
      if (p.solved) this.send(id, { t: 'verdict', ok: !p.gaveUp, gaveUp: p.gaveUp, place: p.place, explain: this.case.explain, quiet: true });
    }
    this.everyone({ t: 'roster', roster: this.roster() });
    return p;
  }
  leave(id, forGood) {
    const p = this.players.get(id); if (!p) return;
    p.on = false; if (forGood) this.players.delete(id);
    this.everyone({ t: 'roster', roster: this.roster() });
  }
  start() { if (this.phase !== 'lobby') return; this.phase = 'play'; for (const p of this.players.values()) this.begin(p); }
  begin(p) { this.send(p.id, { t: 'begin', case: this.publicCase(), at: [p.x, p.z] }); this.giveCard(p, true); }

  progress(p) { return p.found.size; }
  busyUntil(p) { return this.now() < p.nextCard && !p.free; }
  has(p, kind) { const t = this.now(); return p.effects.find(e => e.kind === kind && e.until > t); }
  drop(p, kind) { p.effects = p.effects.filter(e => e.kind !== kind); this.sendEffects(p); }
  sendEffects(p) { const t = this.now(); this.send(p.id, { t: 'effects', list: p.effects.filter(e => e.until > t).map(e => ({ kind: e.kind, left: e.until - t, x: e.x, z: e.z, label: e.label })) }); }
  sendHand(p) { this.send(p.id, { t: 'hand', hand: p.hand, wait: p.free ? 0 : Math.max(0, p.nextCard - this.now()) }); }
  say(p, text, tone = '') { this.send(p.id, { t: 'say', text, tone }); }
  giveCard(p, quiet) {
    if (p.hand.length >= HAND_LIMIT) return;
    const pool = Object.keys(CARDS).filter(k => !p.hand.includes(k) && (k !== 'photo' || p.lastPeek) && (this.players.size > 1 || !['sticky', 'tip', 'bribe', 'lockdown', 'herring', 'return', 'confidential', 'photo'].includes(k)));
    if (!pool.length) return;
    const card = this.R.pick(pool); p.hand.push(card); this.sendHand(p);
    if (!quiet) this.say(p, `New Dirty Trick: ${CARDS[card].name}`, 'card');
  }
  addClue(p, clue, counts) {
    if (p.clues.has(clue.id)) { this.send(p.id, { t: 'clue', clue: p.clues.get(clue.id), again: true }); return; }
    p.clues.set(clue.id, clue);
    if (counts && !p.found.has(counts)) {
      p.found.add(counts); this.everyone({ t: 'roster', roster: this.roster() });
      this.send(p.id, { t: 'clue', clue, found: p.found.size });
      if (p.found.size % CLUES_PER_CARD === 0) this.giveCard(p);
    } else this.send(p.id, { t: 'clue', clue, found: p.found.size });
    if (clue.about?.length) this.sendReady(p);
  }
  near(p, o, range) { return Math.hypot(p.x - o.x, p.z - o.z) <= range + 0.5 && roomOf(p.x, p.z) === (o.room || roomOf(o.x, o.z)); }
  sealed(p, room) { const t = this.now(); return this.locks.find(l => l.room === room && l.by !== p.id && l.until > t); }

  handle(id, m) {
    const p = this.players.get(id);
    if (!p || !m || typeof m.t !== 'string' || this.phase !== 'play') return;
    const fn = { move: this.onMove, interact: this.onInteract, ask: this.onAsk, confront: this.onConfront, examine: this.onExamine, accuse: this.onAccuse, play: this.onPlay, page: this.onPage, reveal: this.onReveal }[m.t];
    if (fn) fn.call(this, p, m);
  }
  onMove(p, m) {
    if (!Number.isFinite(m.x) || !Number.isFinite(m.z)) return;
    const t = this.now(), dt = Math.min(2, t - p.lastMove), from = roomOf(p.x, p.z), to = roomOf(m.x, m.z);
    const back = () => this.send(p.id, { t: 'place', x: p.x, z: p.z });
    if (Math.hypot(m.x - p.x, m.z - p.z) > 7 * dt + 0.8 || blocked(m.x, m.z, 0.15)) return back();
    if (from !== to && this.sealed(p, to)) return back();
    p.lastMove = t; p.x = m.x; p.z = m.z; p.r = num(m.r, -10, 10); p.m = num(m.m, 0, 2);
  }
  onInteract(p, m) {
    const pass = PASSAGES.find(o => o.id === m.id);
    if (pass) {
      if (!this.near(p, pass, pass.range)) return;
      if (this.sealed(p, roomOf(...pass.to))) return this.say(p, 'The other side is sealed by the police.');
      [p.x, p.z] = pass.to; p.lastMove = this.now();
      this.send(p.id, { t: 'place', x: p.x, z: p.z, via: 'passage' }); return;
    }
    const plant = this.plants.find(o => o.id === m.id && o.by !== p.id);
    if (plant) { if (this.near(p, plant, 1.8)) { this.addClue(p, { id: plant.id, kind: 'evidence', title: plant.title, text: plant.text, fake: undefined, prop: 'paper', room: plant.room, about: ['suspect'], meaning: 'Can you trust this? Look closer to check.' }); } return; }
    const i = this.case.items.find(o => o.id === m.id); if (!i || !this.near(p, i, 2)) return;
    if (this.sealed(p, i.room)) return this.say(p, 'This room is sealed by the police for now.');
    this.addClue(p, { id: i.id, kind: 'evidence', title: i.title, text: i.text, room: i.room, prop: i.prop, about: aboutOf(i.facts), meaning: meaningOf(i.facts, this.case) }, i.id);
  }
  talkable(p, id) {
    const s = this.case.suspects.find(o => o.id === id); if (!s || !this.near(p, s, 1.9)) return null;
    const t = this.now(), b = p.bribes.find(o => o.suspect === id && o.until > t);
    if (b) { this.send(p.id, { t: 'refuse', suspect: id, left: b.until - t }); return null; }
    return s;
  }
  onAsk(p, m) {
    const s = this.talkable(p, m.suspect); if (!s || !TOPICS.includes(m.topic) || !s.topics[m.topic]) return;
    const room = m.topic === 'alibi' ? s.topics.alibi.facts?.find(f => f.k === 'claim')?.room : undefined;
    this.addClue(p, { id: `ask:${s.id}:${m.topic}`, kind: 'witness', suspect: s.id, topic: m.topic, title: `${s.name}: ${TOPIC_TITLE[m.topic]}`, text: s.topics[m.topic].text, claim: room, about: aboutOf(s.topics[m.topic].facts), meaning: meaningOf(s.topics[m.topic].facts, this.case) }, 'talk:' + s.id);
  }
  onConfront(p, m) {
    const s = this.talkable(p, m.suspect), c = p.clues.get(m.clue); if (!s || !c || c.kind !== 'evidence') return;
    const hit = s.confront[c.id];
    if (!hit) return this.send(p.id, { t: 'shrug', suspect: s.id, text: this.R.pick(['“I cannot help you with that.”', '“That means nothing to me, detective.”', '“You should ask someone else about that.”']) });
    this.addClue(p, { id: `conf:${s.id}:${c.id}`, kind: 'witness', suspect: s.id, topic: 'confront', title: `${s.name}, shown: ${c.title}`, text: hit.text });
  }
  onExamine(p, m) {
    const c = p.clues.get(m.clue); if (!c || c.detail) return;
    const item = this.case.items.find(i => i.id === c.id);
    if (item) c.detail = item.detail; else if (/^(plant|tip)/.test(c.id)) { c.detail = 'The ink is still wet, and the paper is from this very house. This is a forgery planted by a rival.'; c.fake = true; c.meaning = 'Ignore this. It was a trick.'; } else return;
    this.send(p.id, { t: 'clue', clue: c, update: true });
  }
  onAccuse(p, m) {
    const t = this.now(); if (p.solved) return;
    if (t < p.accuseAt) return this.send(p.id, { t: 'verdict', ok: false, wait: p.accuseAt - t, early: true });
    const s = this.case.solution, ok = ['suspect', 'weapon', 'room', 'motive'].every(k => m[k] === s[k]);
    if (!ok) {
      p.wrong++; p.accuseAt = t + Math.min(90, 30 * p.wrong);
      this.send(p.id, { t: 'verdict', ok: false, wait: p.accuseAt - t });
      for (const o of this.players.values()) if (o !== p) this.say(o, `${p.name} made a wrong accusation.`);
      return;
    }
    p.solved = true; const place = p.place = [...this.players.values()].filter(o => o.solved && !o.gaveUp).length;
    this.send(p.id, { t: 'verdict', ok: true, place, explain: this.case.explain });
    for (const o of this.players.values()) if (o !== p) this.send(o.id, { t: 'rivalSolved', name: p.name, place });
    this.everyone({ t: 'roster', roster: this.roster() });
  }
  // A detective who has been beaten may give up and read the answer. They can no longer win.
  onReveal(p) { if (p.solved || ![...this.players.values()].some(o => o.solved)) return; p.solved = p.gaveUp = true; this.send(p.id, { t: 'verdict', gaveUp: true, explain: this.case.explain }); }

  onPlay(p, m) {
    const card = CARDS[m.card], at = p.hand.indexOf(m.card), t = this.now();
    if (!card || at < 0) return;
    const no = text => { this.say(p, text); this.sendHand(p); };
    if (t < p.nextCard && !p.free) return no(`Wait ${Math.ceil(p.nextCard - t)} seconds before the next trick.`);
    let victim = this.players.get(m.target);
    if (card.target?.includes('rival') && (!victim || victim === p || !victim.on)) return no('Choose a rival detective first.');
    if (card.target === 'room' && !CASE_ROOMS.includes(m.room)) return no('Choose a room to seal.');
    const suspect = this.case.suspects.find(s => s.id === m.suspect);
    if (card.target === 'suspect+rival' && !suspect) return no('Choose a suspect to bribe.');
    if (m.card === 'photo' && (!p.lastPeek || t - p.lastPeek.at > 45)) return no('Peek at a notebook first, then use this within 45 seconds.');
    if (m.card === 'herring' && [...this.case.items, ...this.case.suspects].some(i => Math.hypot(i.x - p.x, i.z - p.z) < 1.2)) return no('Too close to something real. Step away first.');
    const undiscovered = this.case.items.filter(i => !p.found.has(i.id));
    if (m.card === 'inside' && !undiscovered.length) return no('You have already found all the physical evidence.');

    p.hand.splice(at, 1);
    if (p.free) p.free--; else p.nextCard = t + CARD_COOLDOWN;
    let actor = p, bounced = false;
    if (card.hostile && this.has(victim, 'return')) {
      this.drop(victim, 'return'); bounced = true;
      this.say(victim, `${p.name} tried ${card.name} on you. Returned to sender!`, 'good'); this.say(p, `${victim.name} bounced your ${card.name} back at you!`, 'bad');
      actor = victim; victim = p;
    }
    const effect = (who, e) => { who.effects = who.effects.filter(o => o.kind !== e.kind); who.effects.push(e); this.sendEffects(who); };
    switch (m.card) {
      case 'sticky':
        if (this.has(victim, 'confidential')) { this.say(actor, `${victim.name}’s notebook is locked up tight.`); this.say(victim, 'Someone tried to read your notebook. Your lock held.', 'good'); break; }
        actor.peek = { from: victim.id, until: t + 25, nonce: ++this.events }; this.send(victim.id, { t: 'pageRequest', nonce: actor.peek.nonce }); break;
      case 'tip': {
        const s = this.R.pick(this.case.suspects); const id = 'tip' + ++this.events;
        this.addClue(victim, { id, kind: 'evidence', title: 'Anonymous tip', text: this.R.pick(FALSE_TIPS)(s.name), prop: 'paper', unverified: true, about: ['suspect'], meaning: 'Can you trust this? Look closer to check.' });
        if (!bounced) this.say(p, `Your tip is on its way to ${victim.name}.`, 'good'); break;
      }
      case 'bribe':
        victim.bribes.push({ suspect: suspect.id, until: t + card.secs });
        this.say(victim, `${suspect.name} suddenly refuses to talk to you.`, 'bad'); if (!bounced) this.say(p, `${suspect.name} will keep quiet around ${victim.name}.`, 'good'); break;
      case 'lockdown':
        this.locks.push({ room: m.room, by: p.id, until: t + card.secs }); this.everyone({ t: 'lock', room: m.room, by: p.id, left: card.secs });
        for (const o of this.players.values()) this.say(o, o === p ? `The ${m.room} is sealed to everyone but you.` : `Police lockdown: the ${m.room} is sealed.`, o === p ? 'good' : 'bad'); break;
      case 'inside': { const i = this.R.pick(undiscovered); effect(p, { kind: 'inside', until: t + card.secs, x: i.x, z: i.z, id: i.id, label: i.room }); this.say(p, `Your contact whispers: look in the ${i.room}.`, 'good'); break; }
      case 'photo': this.send(p.id, { t: 'keepPeek', page: p.lastPeek.page, name: p.lastPeek.name }); p.lastPeek = null; break;
      case 'herring': {
        const s = this.R.pick(this.case.suspects), id = 'plant' + ++this.events;
        const o = { id, by: p.id, x: p.x, z: p.z, y: 0.12, room: roomOf(p.x, p.z), until: t + card.secs, title: 'Suspicious note', text: `“Meet me at midnight and tell nobody.” It is signed ${s.name}.` };
        this.plants.push(o); for (const q of this.players.values()) this.send(q.id, { t: 'plant', id, x: o.x, z: o.z, y: o.y, room: o.room, mine: q === p });
        this.say(p, 'You plant a convincing fake.', 'good'); break;
      }
      case 'double': p.free = 2; p.nextCard = 0; this.say(p, 'Your next two cards can be played straight away.', 'good'); break;
      default: effect(p, { kind: m.card, until: t + card.secs }); this.say(p, `${card.name} is active.`, 'good');
    }
    this.sendHand(p); this.send(p.id, { t: 'played', card: m.card });
  }
  // A page travels only as the answer to a peek this class authorised.
  onPage(p, m) {
    for (const a of this.players.values()) {
      if (a.peek && a.peek.from === p.id && a.peek.nonce === m.nonce && a.peek.until > this.now()) {
        const page = cleanPage(m.page); a.peek = null; a.lastPeek = { page, name: p.name, at: this.now() };
        this.send(a.id, { t: 'peek', name: p.name, page, secs: PEEK_SECS }); this.say(p, 'Someone just read your open notebook page!', 'bad');
      }
    }
  }
  tick() {
    const t = this.now();
    for (const l of this.locks.filter(l => l.until <= t)) this.everyone({ t: 'unlock', room: l.room, by: l.by });
    this.locks = this.locks.filter(l => l.until > t);
    for (const o of this.plants.filter(o => o.until <= t)) {
      this.everyone({ t: 'unplant', id: o.id });
      for (const p of this.players.values()) { const c = p.clues.get(o.id); if (c && !c.fake) this.onExamine(p, { clue: o.id }); }
    }
    this.plants = this.plants.filter(o => o.until > t);
    for (const p of this.players.values()) { const n = p.effects.length; p.effects = p.effects.filter(e => e.until > t && !(e.id && p.found.has(e.id))); if (p.effects.length !== n) this.sendEffects(p); p.bribes = p.bribes.filter(b => b.until > t); }
    if (this.phase === 'play') this.everyone({ t: 'state', p: [...this.players.values()].filter(p => p.on).map(p => [p.id, +p.x.toFixed(2), +p.z.toFixed(2), +p.r.toFixed(2), p.m]) });
  }
}
