import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';
import { openDb } from '../src/db/index.mjs';
import { hashPassword } from '../src/accounts.mjs';
import { routes, start, stop, loadForEnter, cleanLook, playerLook } from '../src/characters.mjs';
import { asClass } from './as-class.mjs';


const game = loadGameModules().modules;
const SPAWN = { x: 10, y: 1.5, z: -20, yaw: 3.14 };
const PASS = 'correct horse', passHash = await hashPassword(PASS);

function server(t) {
  const bus = new EventEmitter(), errors = [];
  const ctx = {
    db: openDb(':memory:'), game, players: new Map(), config: { server: {}, world: { start_area: 'rookgaard' } }, errors,
    world: { spawnPoint: () => ({ ...SPAWN }) }, log: { info() {}, warn(m) { errors.push(m); }, error(m) { errors.push(m); } },
    on: (e, f) => bus.on(e, f), emit: (e, ...a) => bus.emit(e, ...a),
  };
  start(ctx); t.after(() => ctx.db.close());
  const user = (name) => {
    const account = ctx.db.accounts.create({ name, passHash }), token = `token-${name}`;
    ctx.db.sessions.create({ token, accountId: account.id, expiresAt: Date.now() + 1e6 });
    const call = async (method, body, id) => (await routes.find((r) => r.method === method).handler({ token, ip: '::1', params: { id: String(id) } }, body, ctx)).json;
    const make = async (n, vocation = 'knight', look = {}) => asClass(ctx, await call('POST', { name: n, look }), vocation).character;
    const enter = (id) => {
      const r = loadForEnter(ctx, { token, characterId: id });
      if (!r.ok) return r;
      const { character: c, account: a } = r, session = { account: a, character: c, area: c.area, pos: { x: c.x, y: c.y, z: c.z, yaw: c.yaw } };
      ctx.players.set(c.id, session);
      return { ok: true, session, leave() { ctx.players.delete(c.id); ctx.emit('player:leave', session); } };
    };
    return { account, token, call, make, enter };
  };
  return { ctx, user };
}

test('everyone starts as in single player: a level 1 human with nothing, whatever class is asked for', async (t) => {
  const { ctx, user } = server(t), u = user('Bob');
  for (const [i, asked] of [undefined, 'knight', '__proto__'].entries()) {
    const s = (await u.call('POST', { name: `hero ${'abc'[i]}`, vocation: asked, look: { outfit: 'knight' } })).character, c = ctx.db.characters.byId(s.id), { legends } = c.data.inv;
    assert.deepEqual(s, { id: s.id, name: `Hero ${'abc'[i]}`, vocation: 'none', level: 1, area: 'rookgaard', lastSeen: null });
    assert.deepEqual([c.xp, c.hp, c.mana, c.x, c.z, c.look.outfit], [0, 100, 35, 10, -20, 'none']);
    assert.deepEqual([Object.keys(legends), legends.none.equip, legends.none.bag, legends.none.exp], [['none'], {}, [], 0]);
  }
  assert.equal((await u.call('GET')).characters.length, 3);
  assert.deepEqual(ctx.errors, []);
});

test('a new character has nothing on, whatever their page says; one from before the sewing keeps their clothes', async (t) => {
  const { ctx, user } = server(t), u = user('Bob'), all = { shirt: '#b8262c', pants: '#7a4f2a', shoes: '#4b2e18' };
  const { character: { id } } = await u.call('POST', { name: 'Bare', look: { worn: all } }), c = ctx.db.characters.byId(id);
  assert.deepEqual([c.look.worn, c.data.inv.sewn], [{}, {}]);
  assert.deepEqual(cleanLook({ worn: all }, c, ctx).worn, {});
  c.data.inv.sewn.shirt = true;
  assert.deepEqual(cleanLook({ worn: all }, c, ctx).worn, { shirt: '#b8262c' });
  delete c.data.inv.sewn;
  assert.deepEqual(cleanLook({ worn: all }, c, ctx).worn, all);
});

test('bad names and too many characters are refused', async (t) => {
  const { user } = server(t), u = user('Bob');
  for (const n of ['ab', 'x'.repeat(21), 'Bob  Two', ' Bob', 'Bob ', 'Bob1', 'Bób', "Bob'; --", 'GM Bob', 'admin', 'Rat', 'naji', null, ['Bob']]) await assert.rejects(u.make(n), { code: 'bad_request' }, String(n));
  await u.make('Fine');
  await assert.rejects(user('Eve').make('FINE'), { status: 409, code: 'name_taken' });
  for (let i = 0; i < 9; i++) await u.make(`More ${'abcdefghi'[i]}`);
  await assert.rejects(u.make('One more'), { code: 'full' });
});

test('looks: only what the game has and the character has unlocked', (t) => {
  const { ctx } = server(t), c = { vocation: 'knight', data: {} };
  const plain = cleanLook(null, c, ctx);
  assert.deepEqual(plain, { height: 1, build: 0, skin: '#ffcc99', hair: { style: null, beard: null, color: '#5a3620' }, worn: { shirt: '#3a7ad0', pants: '#7a4f2a', shoes: '#4b2e18' }, wear: true, outfit: 'none' });
  assert.deepEqual(cleanLook({ height: 50, build: NaN, skin: 'url(x)', hair: { style: 'evil', color: 5 }, worn: { shirt: '#123456', hat: 'x' }, outfit: 'druid', admin: true }, c, ctx), { ...plain, height: 1.1 });
  const good = { ...plain, build: -0.5, skin: '#87503f', hair: { style: 'spiky', beard: 'studio:moustache', color: '#2b1d14' }, worn: { ...plain.worn, shirt: '#b8262c' }, wear: false, outfit: 'knight' };
  assert.deepEqual(cleanLook(good, c, ctx), good);
  const ice = game['app/ui/skin-palette.js'].SKIN_SETS.find((s) => s.id === 'ice').color(0.3, 0.4);
  assert.equal(cleanLook({ skin: ice }, c, ctx).skin, '#ffcc99');
  assert.equal(cleanLook({ skin: ice }, { ...c, data: { skins: { ice: true } } }, ctx).skin, ice);
  // how the outfit is worn: add-ons only once the Oracle gave them, for that style
  const dress = { style: 'evil', hat: 'pirate', addons: ['helmet', 'cape', 'x'], colors: { head: 5, body2: '#102030', pants: 9999, shoes: 'red', nose: 3 } };
  const worn = { style: 'evil', hat: 'pirate', addons: [], colors: { head: 5, body2: '#102030' } };
  assert.deepEqual(cleanLook({ dress }, c, ctx).dress, worn);
  const hunter = { ...c, data: { inv: { legends: { knight: { quests: { addons: { done: [':helmet', 'evil:cape'] } } } } } } };
  assert.deepEqual(cleanLook({ dress }, hunter, ctx).dress.addons, ['cape']);
  assert.deepEqual(cleanLook({ dress: { ...dress, style: '' } }, hunter, ctx).dress.addons, ['helmet']);
  assert.deepEqual(cleanLook({ dress: { style: 'nope', hat: '__proto__', addons: 5, colors: [] } }, c, ctx).dress, { style: '', hat: '', addons: [], colors: {} });
  assert.deepEqual(cleanLook({}, { ...c, look: { dress: worn } }, ctx).dress, worn);     // a look without it changes nothing
});

test('delete needs the password, your own character, and it logged out', async (t) => {
  const { ctx, user } = server(t), u = user('Bob'), eve = user('Eve'), { id } = await u.make('Hero');
  await assert.rejects(eve.call('DELETE', { password: PASS }, id), { status: 404 });
  await assert.rejects(u.call('DELETE', { password: 'wrong password' }, id), { code: 'bad_login' });
  await assert.rejects(u.call('DELETE', {}, id), { code: 'bad_login' });
  await assert.rejects(u.call('DELETE', { password: PASS }, '1 OR 1=1'), { status: 404 });
  const p = u.enter(id);
  await assert.rejects(u.call('DELETE', { password: PASS }, id), { code: 'in_use' });
  p.leave();
  assert.deepEqual(await u.call('DELETE', { password: PASS }, id), { ok: true });
  assert.equal(u.enter(id).ok, false);
  await eve.make('Hero');
  assert.equal(ctx.db.audit.recent(2)[1].kind, 'character_deleted');
});

test('enter: only your own, one at a time, and what you did is saved when you leave', async (t) => {
  const { ctx, user } = server(t), u = user('Bob'), a = await u.make('One'), b = await u.make('Two');
  assert.equal(user('Eve').enter(a.id).code, 'bad_token');
  assert.equal(loadForEnter(ctx, { token: 'nope', characterId: a.id }).code, 'bad_token');
  assert.equal(u.enter('1').ok, false);
  const p = u.enter(a.id);
  assert.equal(u.enter(a.id).code, 'in_use');
  assert.equal(u.enter(b.id).code, 'in_use');
  p.session.pos = { x: 1, y: 2, z: 3, yaw: 0.5 }; p.session.area = 'island';
  p.session.character.data.inv.legends.knight.exp = 6000;
  ctx.emit('save');
  assert.equal(ctx.db.characters.byId(a.id).x, 1);
  p.session.pos.x = 7; p.leave();
  const again = u.enter(a.id).session.character;
  assert.deepEqual([again.x, again.area, again.yaw, again.xp], [7, 'island', 0.5, 6000]);
  assert.equal(again.level, game['app/game/inventory.js'].levelFor(6000));
  const look = playerLook(ctx.players.get(a.id));
  assert.equal(look.look.gear.w, again.data.inv.legends.knight.equip.weapon);
  assert.equal(look.look.gear.h, null);
  again.data.inv.legends.knight.equip.head = 5461;
  assert.equal(playerLook(ctx.players.get(a.id)).look.gear.h, 5461, 'others see the helmet of the deep (F81)');
  assert.equal(look.data, undefined);
  assert.deepEqual(ctx.errors, []);
});

test('a save that fails is tried again before the character can enter', async (t) => {
  const { ctx, user } = server(t), u = user('Bob'), { id } = await u.make('Hero'), save = ctx.db.characters.save;
  const p = u.enter(id);
  ctx.db.characters.save = () => { throw new Error('disk full'); };
  p.session.pos.x = 99; p.leave();
  assert.equal(u.enter(id).code, 'server_error');
  ctx.db.characters.save = save;
  assert.equal(u.enter(id).session.pos.x, 99);
  p.session.pos.x = NaN; ctx.players.get(id).character.hp = 0;
  stop(ctx); ctx.players.clear();
  const c = u.enter(id).session.character;
  assert.deepEqual([c.hp, c.x, c.area], [135, 10, 'rookgaard'], 'someone who died wakes up at the start');
});

test('an add-on you took off is still off when you log in again', () => {
  const { huntOff } = game['app/data/addon-hunts.js'], L = { quests: { addons: { done: [':hood', 'evil:hood', 'evil:mantle'], on: '', n: 0 } } };
  assert.deepEqual(huntOff(L, 'druid', { style: 'evil', addons: ['hood'] }), ['mantle']);
  assert.deepEqual(huntOff(L, 'druid', { style: 'evil', addons: ['hood', 'mantle'] }), [], 'all worn');
  assert.deepEqual(huntOff(L, 'druid', { style: '', addons: [] }), ['hood'], 'the plain style has no mantle');
  assert.deepEqual(huntOff({}, 'druid', { style: 'evil', addons: [] }), [], 'nothing earned yet: it goes on when it is earned');
  assert.deepEqual(huntOff(L, 'druid', { style: 'evil' }), [], 'saved before add-ons were');
  assert.deepEqual(huntOff(undefined, 'druid', undefined), []);
  const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.match(page, /const off = huntOff\(inv\.data\.legends && inv\.data\.legends\[c\.vocation\], c\.vocation, d\);/, 'the page asks at log-in');
});
