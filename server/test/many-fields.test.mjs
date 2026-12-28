// L149: a thousand fields on the ground. Which field hurts whom, and in what order, must be the same as when every body is held against
// every field one after the other.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { addFields, clearFields, tick } from '../src/fields.mjs';

const game = loadGameModules().modules, KINDS = ['fire', 'energy', 'poison'];
let seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

test('a thousand fields: everybody is hurt by the same one as when all are looked through in turn', () => {
  const log = [], told = new Map(), players = new Map(), list = [];
  const sim = { list, blockers: [], hit(r, dmg, x, z) { log.push(`${r.name ?? r.player.name} ${dmg} ${x.toFixed(3)} ${z.toFixed(3)}`); if (r.hp !== undefined && (r.hp -= dmg) <= 0) r.dead = true; return dmg; } };
  const ctx = { game, players, creatures: new Map([['wild', { sim }]]), tick: { now: 1e6, n: 1, dt: 0.05 }, config: {},
    pvp: { spared: (a, b) => (b.character.id % 5 === 0 ? 'no' : null), standIn: (s) => ({ player: s }) }, poison: { give: () => {} } };
  for (let id = 1; id <= 30; id++) players.set(id, { name: `p${id}`, area: 'wild', pos: { x: 0, y: 0, z: 0 }, character: { id, hp: 100, name: `p${id}` }, sees: new Set(), safeUntil: Infinity, send: (m) => { if (m.t === 'field') told.set(id, (told.get(id) ?? 0) + 1); } });
  for (let i = 0; i < 60; i++) list.push({ name: `c${i}`, x: 0, y: 0, z: 0, radius: 0.1 + rnd() * 3, hp: 4000, rewarded: true, friend: i % 11 === 0 });
  const everyone = [...players.values()], plain = [];   // plain: the list as it must be
  const wander = () => { for (const o of [...list, ...everyone.map((s) => s.pos)]) { o.x = (rnd() - 0.5) * 50; o.z = (rnd() - 0.5) * 50; o.y = rnd() * 2.4 - 0.6; } };
  let hurt = 0;
  for (let n = 1; n <= 1200; n++) {
    ctx.tick.now += 50; ctx.tick.n = n; const now = ctx.tick.now / 1000;
    if (n % 2) {
      wander();
      const x = Math.round((rnd() - 0.5) * 40) + (rnd() < 0.3 ? 0.2 : 0), z = Math.round((rnd() - 0.5) * 40), kind = KINDS[n % 3], by = everyone[n % 30];
      const tiles = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) tiles.push({ x: x + a, z: z + b });
      const on = everyone.filter((s) => s !== by && Math.abs(s.pos.y) < 2 && tiles.some((t) => Math.hypot(s.pos.x - t.x, s.pos.z - t.z) < 1.5));
      addFields(ctx, 'wild', tiles, kind, 0, by);
      for (const t of tiles) { const k = plain.findIndex((f) => Math.hypot(f.x - t.x, f.z - t.z) < 0.3); if (k >= 0) plain.splice(k, 1); plain.push({ ...t, kind, by, on, until: now + 120 }); }
    }
    if (n % 97 === 0) { const at = plain[plain.length >> 1], left = plain.filter((f) => Math.hypot(f.x - at.x, f.z - at.z) > 1.6); assert.equal(clearFields(ctx, 'wild', at.x, at.z, 1.6), plain.length - left.length); plain.splice(0, plain.length, ...left); }
    if (n === 700) { for (let i = 0; i < 300; i++) { ctx.fields.get('wild')[i].until = 0; } plain.splice(0, 300); }   // over
    // everyone against every field in turn
    const want = [], cd = new Map([...list, ...everyone].map((o) => [o, o.fieldCd ?? 0])), hp = new Map(list.map((r) => [r, r.hp]));
    for (const f of plain) {
      const { damage } = game['app/data/runes.js'].FIELDS[f.kind], line = (name) => `${name} ${damage} ${f.x.toFixed(3)} ${f.z.toFixed(3)}`;
      for (const r of list) if (hp.get(r) > 0 && !r.friend && now >= cd.get(r) && Math.hypot(r.x - f.x, r.z - f.z) <= 0.55 + r.radius * 0.5 && Math.abs(r.y) <= 1) { cd.set(r, now + 2); hp.set(r, hp.get(r) - damage); want.push(line(r.name)); }
      for (const s of everyone) if (now >= cd.get(s) && Math.hypot(s.pos.x - f.x, s.pos.z - f.z) < 0.6 && Math.abs(s.pos.y) < 1 && !(f.by !== s && s.character.id % 5 === 0)) { cd.set(s, now + 2); if (f.by !== s && f.on.includes(s)) want.push(line(s.name)); }
    }
    log.length = 0; tick(ctx);
    assert.deepEqual(log, want, `tick ${n}`); hurt += log.length;
    for (const [o, v] of cd) assert.equal(o.fieldCd ?? 0, v);
    const L = ctx.fields.get('wild'); assert.equal(L.length, plain.length);
    for (let i = 0; i < L.length; i++) if (L[i].x !== plain[i].x || L[i].z !== plain[i].z) assert.fail(`tick ${n}: another field at ${i}`);
  }
  assert.ok(plain.length > 1000 && hurt > 300, `${plain.length} fields, ${hurt} hurts`);
  assert.equal(told.size, 30);
});
