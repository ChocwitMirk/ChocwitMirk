// Rival detectives for solo play. They use the same messages as a person, find clues on foot,
// and may accuse only when the solver reaches a single answer from what they found themselves.
import { CASE_ROOMS, findPath, moveCircle } from '../layout.js';
import { CARDS } from '../tricks.js';
import { solve } from '../case/solver.js';

export const RIVALS = [{ name: 'Inspector Quill', tint: 1 }, { name: 'Dottie Fairweather', tint: 2 }, { name: 'Baron Fizz', tint: 3 }];
const PACE = { relaxed: { speed: 2.3, think: [40, 65], accuse: 60, card: 70 }, sharp: { speed: 3.3, think: [14, 24], accuse: 30, card: 40 } };

export class Bot {
  constructor(room, id, profile, pace = 'relaxed') {
    this.room = room; this.id = id; this.pace = PACE[pace]; this.name = profile.name; this.R = room.R;
    this.wait = 3 + this.R() * 6; this.path = null; this.goal = null; this.cardIn = this.pace.card * (0.7 + this.R() * 0.6); this.skip = new Map();
  }
  get me() { return this.room.players.get(this.id); }
  receive(m) { if (m.t === 'pageRequest') this.room.handle(this.id, { t: 'page', nonce: m.nonce, page: this.page() }); if (m.t === 'place') this.path = null; }
  facts() {
    const c = this.room.case, me = this.me, out = [];
    for (const i of c.items) if (me.clues.has(i.id)) out.push(...i.facts);
    for (const s of c.suspects) for (const [k, v] of Object.entries(s.topics)) if (me.clues.has(`ask:${s.id}:${k}`)) out.push(...(v.facts || []));
    return out;
  }
  // What a spy sees: the bot's honest working theory, drawn as a page.
  page() {
    const c = this.room.case, r = solve(c, this.facts()), n = (l, ids) => ids.length > 3 ? '???' : ids.map(i => l.find(o => o.id === i).name).join(' / ');
    const out = c.suspects.filter(s => !r.suspects.includes(s.id)).map(s => s.name), wob = () => this.R() * 14 - 7, strokes = [];
    const ring = (x, y, a, b) => { const p = []; for (let i = 0; i <= 22; i++) { const t = i / 21 * 6.6; p.push(Math.round(x + Math.cos(t) * a + wob()), Math.round(y + Math.sin(t) * b + wob())); } strokes.push({ c: '#8e2f2a', w: 6, e: 0, p }); };
    ring(330, 128, 300, 44); strokes.push({ c: '#42392d', w: 5, e: 0, p: [120, 900, 300, 820, 480, 905, 700, 800] }, { c: '#42392d', w: 5, e: 0, p: [700, 800, 660, 800, 700, 800, 690, 842] });
    return { text: `${this.name.toUpperCase()}: PRIVATE\n\nWho: ${n(c.suspects, r.suspects)}\nWhere: ${r.rooms.length > 3 ? '???' : r.rooms.join(' / ')}\nWith: ${n(c.weapons, r.weapons)}\nWhy: ${n(c.motives, r.motives)}\n\nRuled out: ${out.join(', ') || 'nobody yet'}`, strokes, labels: [{ x: 110, y: 950, t: `${this.me.found.size} clues so far` }], photos: [] };
  }
  nextGoal() {
    const me = this.me, c = this.room.case, t = this.room.now(), open = o => !this.room.sealed(me, o.room) && (this.skip.get(o.id) || 0) < t;
    const list = [...c.items.filter(i => !me.found.has(i.id)).map(i => ({ ...i, kind: 'item' })), ...c.suspects.filter(s => !me.found.has('talk:' + s.id)).map(s => ({ ...s, kind: 'talk' }))].filter(open);
    if (!list.length) return null;
    list.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
    return list[Math.floor(this.R() * Math.min(4, list.length))];
  }
  tick(dt) {
    const me = this.me, room = this.room; if (!me || room.phase !== 'play' || me.solved) { if (me) me.m = 0; return; }
    this.cardIn -= dt; if (this.cardIn < 0) { this.cardIn = this.pace.card * (0.7 + this.R() * 0.6); this.playCard(); }
    if (this.wait > 0) { this.wait -= dt; me.m = 0; if (this.goal) me.r = Math.atan2(this.goal.x - me.x, this.goal.z - me.z); return; }
    if (this.answer) { room.handle(this.id, { t: 'accuse', ...this.answer }); return; }
    if (!this.path) {
      this.goal = this.nextGoal(); if (!this.goal) { this.wait = 3; return; }
      this.path = findPath(me, this.goal, this.goal.kind === 'talk' ? 1.3 : 1.7, room.case.suspects);
      if (!this.path) { this.skip.set(this.goal.id, room.now() + 30); this.goal = null; this.wait = 1; return; }
    }
    let left = this.pace.speed * dt;
    while (left > 0 && this.path.length) {
      const n = this.path[0], dx = n.x - me.x, dz = n.z - me.z, d = Math.hypot(dx, dz);
      if (d < 0.06) { this.path.shift(); continue; }
      const s = Math.min(left, d), pos = { x: me.x, z: me.z }; moveCircle(pos, dx / d * s, dz / d * s);
      const moved = Math.hypot(pos.x - me.x, pos.z - me.z);
      room.handle(this.id, { t: 'move', x: pos.x, z: pos.z, r: Math.atan2(dx, dz), m: 1 });
      if (!this.path || moved < 0.001) { this.path = null; this.wait = 0.8; return; } // sealed door or stuck
      left -= s;
    }
    if (!this.path.length) {
      const g = this.goal, [a, b] = this.pace.think; this.path = null; this.wait = a + this.R() * (b - a);
      if (g.kind === 'talk') { for (const topic of ['alibi', 'seen', 'gossip', 'about']) room.handle(this.id, { t: 'ask', suspect: g.id, topic }); if (!me.found.has('talk:' + g.id)) this.skip.set(g.id, room.now() + 20); }
      else room.handle(this.id, { t: 'interact', id: g.id });
      const { answer } = solve(room.case, this.facts()); if (answer && me.found.size >= room.total * 0.6) { this.answer = answer; this.wait += this.pace.accuse; }
    }
  }
  playCard() {
    const me = this.me, room = this.room, card = me.hand.find(k => k !== 'photo'); if (!card) return;
    const rivals = [...room.players.values()].filter(p => p !== me && p.on); if (!rivals.length) return;
    const m = { t: 'play', card };
    if (CARDS[card].target?.includes('rival')) m.target = this.R.pick(rivals).id;
    if (CARDS[card].target === 'room') m.room = this.R.pick(CASE_ROOMS);
    if (CARDS[card].target === 'suspect+rival') m.suspect = this.R.pick(room.case.suspects).id;
    room.handle(this.id, m);
  }
}
