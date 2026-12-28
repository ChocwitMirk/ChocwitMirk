// L7: every rune in app/data/runes.js on the server, as useRune() in the game has it.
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
import { asClass } from './as-class.mjs';

test('every rune: missiles, areas, fields, bombs, walls and the ones that change creatures', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-druid-'));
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
  const until = async (what, fn, secs = 60) => { for (const end = Date.now() + secs * 1000; Date.now() < end;) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'druid', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'druid', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Runa', look: {} }, token), 'druid');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.428' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character, inv = inventoryOf(ctx, session), C = ctx.creatures.get(welcome.area), P = session.pos;
  const { RUNES, FIELDS } = ctx.game['app/data/runes.js'], { expForLevel } = ctx.game['app/game/inventory.js'];
  C.sim._behave = () => {}; session.motion.first = false;
  change(ctx, [session], () => { inv.L.exp = expForLevel(100); inv.L.mlvl = 30; inv.changed(); });
  const by = (id) => RUNES.find((r) => r.id === id), add = (x, z, kind = 'Bear') => { const r = C.add(kind, P.x + x, P.z + z, 0, P.y); r.hp = r.maxHp = 1e5; return r; };
  // all of them, also the ones that sleep: C.sim.list holds only those awake, and a deer that wasn't yet could stand nearer than the bears
  C.slots.length = 0;   // and none comes back
  const clear = () => { for (const r of C.all) C.remove(r); };
  const use = (id, more = {}) => { change(ctx, [session], () => { inv.L.bag = []; inv.give(by(id).item, 3); inv.changed(); }); session.magic = null; c.mana = 5000; p.got.length = 0; p.send({ t: 'rune', rune: id, ...more }); };
  const at = (x, z) => ({ x: P.x + x, z: P.z + z }), left = (id) => inv.coins(by(id).item), told = (re) => until(String(re), () => p.of('sys').some((m) => re.test(m.text)));
  const seen = new Set(RUNES.filter((r) => ['blank', 'heal', 'cure', 'stealth', 'chameleon'].includes(r.kind) || !r.item).map((r) => r.id));   // blank runes do nothing; the healing ones are in druid.test, Antidote and Stealth in spells.test

  // missiles: only what they are aimed at. In first person one can be aimed at nothing, and is lost
  for (const r of RUNES.filter((o) => o.kind === 'missile')) {
    clear(); const a = add(0, 6), b = add(1, 6), burns = r.burnTotal && r.burnTotal(100, 30);
    use(r.id, { target: { nid: a.nid } }); await until(r.id, () => a.hp < 1e5 || a.burn);
    if (burns) assert.ok(a.burn.left > 0 && a.burn.left <= burns, r.id);
    assert.equal(b.hp, 1e5); assert.equal(left(r.id), 2); seen.add(r.id);
  }
  clear(); const beside = add(2, 3);
  use('sd', at(0, 8)); await until('it flew past', () => left('sd') === 2); assert.equal(beside.hp, 1e5);
  use('sd'); await until('without an aim, the nearest', () => beside.hp < 1e5);

  // areas: everything on their tiles, up to 18 m away in first person
  for (const r of RUNES.filter((o) => o.kind === 'area')) {
    clear(); const a = add(0, 6), b = add(0, 16);
    use(r.id, at(0, 6)); await until(r.id, () => a.hp < 1e5); assert.equal(b.hp, 1e5, r.id); seen.add(r.id);
  }
  clear(); const distant = add(0, 17.8); use('gfb', at(0, 17.8)); await until('far away', () => distant.hp < 1e5);

  // fields, walls of fields and bombs. A bomb hurts at once, and its fields not again for 2 seconds
  for (const r of RUNES.filter((o) => o.kind === 'field')) {
    clear(); ctx.fields?.clear(); const a = add(0, 6), F = FIELDS[r.field], tiles = { SINGLE: 1, AREA_WALLFIELD: 5, AREA_SQUARE1X1: 9 }[r.area];
    use(r.id, at(0, 6)); await until(r.id, () => a.hp < 1e5);
    await new Promise((f) => setTimeout(f, 200));
    const once = 1e5 - a.hp; assert.ok(once <= F.damage * 1.3, `${r.id} hurt ${once}`);
    const laid = ctx.fields.get(session.area); assert.equal(laid.length, tiles, r.id); seen.add(r.id);
    for (const f of laid) assert.ok(Math.abs(f.y - ctx.world.heightAt(session.area, f.x, f.z, P.y + 1)) < 0.01, `${r.id} lies on the ground`);
    assert.equal(p.of('field').length, tiles);
    for (const m of p.of('field')) assert.ok(Math.abs(m.wait - 6 / 16) < 0.05, `${r.id} shows as the stone lands: ${m.wait}`);
  }
  // someone who comes later is told too, with the seconds left; and hears that they're gone
  const f0 = ctx.fields.get(session.area)[0];
  p.got.length = 0; f0.told.delete(session); f0.until -= 30;
  const late = await until('told later', () => p.of('field')[0]); assert.ok(late.secs < 91 && late.secs > 80, String(late.secs)); assert.equal(p.of('field').length, 1); assert.equal(late.wait, undefined, 'no stone in the air for them');
  use('destroyfield', at(0, 6)); const gone = await until('cleared', () => p.of('cleared')[0]); seen.add('destroyfield'); assert.ok(Math.abs(gone.wait - 6 / 16) < 0.05, String(gone.wait));

  // walls: wild growth takes three cuts, or one with a machete; magic walls can't be cut
  const walls = () => ctx.walls?.get(session.area) || [], chop = async (w) => { for (const s of w.cutAt.keys()) w.cutAt.set(s, -1e9); p.send({ t: 'chop', x: Math.round(w.x * 100) / 100, z: Math.round(w.z * 100) / 100 }); await new Promise((r) => setTimeout(r, 120)); };
  clear(); use('wildgrowth', at(0, 1.5)); const bush = await until('wild growth', () => walls()[0]); seen.add('wildgrowth');
  const put = await until('told of it', () => p.of('wall')[0]); assert.ok(Math.abs(put.wait - 1.5 / 16) < 0.05, String(put.wait));
  await chop(bush); await chop(bush); assert.equal(walls().length, 1);
  await chop(bush); assert.equal(walls().length, 0); assert.ok(!C.sim.blockers.includes(bush)); assert.ok(p.of('cleared').some((m) => m.what === 'wall' && m.wait === undefined), 'cut down: gone at once');
  const machete = [...ctx.game['app/game/inventory.js'].allItems?.() ?? []].find((i) => /^machete$/.test(i.name))?.id ?? 2420;
  change(ctx, [session], () => { inv.L.equip = { weapon: machete }; inv.changed(); });
  use('wildgrowth', at(0, 1.5)); await chop(await until('more of it', () => walls()[0])); assert.equal(walls().length, 0);
  use('magicwall', at(0, 1.5)); await chop(await until('a magic wall', () => walls()[0])); assert.equal(walls().length, 1); seen.add('magicwall');
  walls().length = C.sim.blockers.length = 0;
  use('magicwall', at(0, 0.5)); await told(/Too close/);
  use('magicprison', at(0, 1)); await told(/Too close/);
  use('magicprison', at(0, 5)); await until('a prison', () => walls().length === 8); seen.add('magicprison');
  walls().length = C.sim.blockers.length = 0;

  // what they do to creatures
  let r = add(0, 5); use('paralyze', { target: { nid: r.nid } }); await until('slow', () => C.sim.slowOf(r) === by('paralyze').slow); seen.add('paralyze');
  use('polymorph', at(0, 5)); await until('a chicken', () => r.polyUntil > C.sim.clock); seen.add('polymorph');
  use('drunk', at(0, 5)); await until('drunk', () => r.drunkUntil > C.sim.clock); seen.add('drunk');
  use('convince', { target: { nid: r.nid } }); await told(/can't convince a bear/);
  clear(); const troll = add(1, 4, 'Troll'); use('convince', { target: { nid: troll.nid } }); await until('convinced', () => troll.friend); seen.add('convince');
  assert.ok(c.mana <= 5000 - 290);
  // the body you aim at rises, not one beside you
  const near = add(-1, 0, 'Rat'), aimed = add(0, 7, 'Rat'); for (const o of [near, aimed]) C.sim.hit(o, 1e6, P.x, P.z, { blockArmor: false });
  use('animatedead', at(0, 7)); await until('it rises', () => aimed.risen); assert.ok(!near.risen); seen.add('animatedead');
  use('animatedead', at(-1, 0)); await until('a third', () => near.risen);   // a mage may have three
  use('animatedead', at(-1, 0)); await told(/cannot control more/);
  use('disintegrate', at(0, 7)); await until('dust', () => aimed.dust); seen.add('disintegrate');
  // L147: nothing happens before the stone lands. 12 m are 0.75 s for a stone, 0.55 s for a missile and 0.6 s for the other two
  const flight = async (id, secs, more, done) => {
    use(id, more); await until(`${id} is thrown`, () => left(id) === 2); const t = Date.now();
    assert.ok(!done(), `${id} waits`); await until(`${id} lands`, done);
    const took = (Date.now() - t) / 1000; assert.ok(took > secs - 0.15 && took < secs + 0.6, `${id} took ${took} s`);
  };
  const fresh = (kind) => { clear(); ctx.fields.clear(); return add(0, 12, kind); }, nid = (o) => ({ target: { nid: o.nid } });
  let o = fresh(); await flight('polymorph', 0.75, at(0, 12), () => o.poly);
  o = fresh(); await flight('drunk', 0.75, at(0, 12), () => o.drunkUntil > C.sim.clock);
  o = fresh(); await flight('gfb', 0.75, nid(o), () => o.hp < 1e5);
  o = fresh(); await flight('firebomb', 0.75, at(0, 12), () => o.hp < 1e5);
  o = fresh(); await flight('firefield', 0.75, at(0, 12), () => o.hp < 1e5);   // the field itself hurts nobody earlier either
  o = fresh(); await flight('sd', 0.55, nid(o), () => o.hp < 1e5);
  o = fresh(); await flight('soulfire', 0.55, nid(o), () => o.burn);
  o = fresh(); await flight('paralyze', 0.6, nid(o), () => o.slowUntil > C.sim.clock);
  o = fresh('Troll'); await flight('convince', 0.6, nid(o), () => o.friend); assert.ok(!session.rising);
  // whoever is gone when it lands isn't changed, and who came meanwhile is
  o = fresh(); const comes = add(0, 5); use('polymorph', at(0, 12)); await until('thrown', () => left('polymorph') === 2);
  [o.z, comes.z] = [comes.z, o.z]; await until('it lands on the other', () => comes.poly); assert.ok(!o.poly);
  // what died in the meantime isn't hit again, and a dead one can't be convinced
  o = fresh('Troll'); use('convince', nid(o)); await until('thrown', () => left('convince') === 2); C.sim.hit(o, 1e6, P.x, P.z, { blockArmor: false }); await told(/too late for the troll/); assert.ok(!o.friend);
  o = fresh('Troll'); o.wooed = ctx.tick.now / 1000 + 1; use('convince', nid(o)); await told(/already on its way/); assert.equal(left('convince'), 3);
  // bodies: everyone near hears which ones are gone. Two raised at once count for the limit while their stones fly
  const dust = (r) => p.of('dust').some((m) => m.nids.includes(r.nid)), dead = (x, z) => { const r = add(x, z, 'Rat'); C.sim.hit(r, 1e6, P.x, P.z, { blockArmor: false }); return r; };
  clear(); o = dead(0, 12); await flight('disintegrate', 0.75, at(0, 12), () => dust(o)); assert.ok(o.dust);
  o = dead(0, 12); await flight('animatedead', 0.75, at(0, 12), () => dust(o)); assert.equal(C.all.filter((r) => r.kind === 'Skeleton' && r.friend).length, 1);
  session.rising = 2; dead(0, 12); use('animatedead', at(0, 12)); await told(/cannot control more/); session.rising = 0;
  // a slow line: the thrower is told a shorter wait, others the whole one
  session.rtt = 0.3; use('firefield', at(0, 12)); assert.ok(Math.abs((await until('field', () => p.of('field')[0])).wait - 0.45) < 0.05); session.rtt = 0;
  // whoever left the map in the meantime changes nothing there any more
  o = fresh(); use('polymorph', at(0, 12)); await until('thrown', () => left('polymorph') === 2); const was = session.area; session.area = 'nowhere';
  await new Promise((f) => setTimeout(f, 1000)); session.area = was; assert.ok(!o.poly);

  // L37: with nothing there you keep the rune, and may use another at once
  const kept = async (id, text) => { use(id, at(0, 7)); await told(text); assert.equal(left(id), 3, `${id} is kept`); assert.ok(!session.magic?.group.runeA, id); };
  clear(); ctx.fields.clear(); await kept('disintegrate', /no body there/); await kept('destroyfield', /no field there/);
  assert.deepEqual(RUNES.map((o) => o.id).filter((id) => !seen.has(id)), []);
});
