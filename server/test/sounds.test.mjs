// L34: sounds come from the right side, and what a player does is heard by the players near them, only with the clips for it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';

const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const { modules } = loadGameModules();
/** the page's own sound functions, for somebody at 0, 0 looking along `yaw` */
function ears(yaw, net) {
  const from = page.indexOf('function sfxAt('), code = page.slice(from, page.indexOf('// which clip a spell makes', from)), played = [];
  const sfx = { play: (name, o) => played.push([name, o]), playHealing: (tier, o) => played.push([tier, o]) };
  return { played, ...new Function('sfx', 'ctrl', 'rig', 'net', `${code}\nreturn { sfxAt, panTo, sfxOut, heardFrom };`)(sfx, { pos: { x: 0, z: 0 } }, { yaw }, net) };
}

test('what is on the right of the screen is heard on the right', () => {
  for (const yaw of [0, 1, 2.5, -2]) {
    // the camera looks along (sin, cos), so its right is (-cos, sin), as view/camera.js has it
    const e = ears(yaw), right = [-Math.cos(yaw) * 5, Math.sin(yaw) * 5];
    e.sfxAt('boom', ...right); e.sfxAt('boom', -right[0], -right[1]); e.sfxAt('boom', Math.sin(yaw) * 5, Math.cos(yaw) * 5);
    const [r, l, ahead] = e.played.map(([, o]) => o.pan);
    assert.ok(r > 0.7 && l < -0.7 && Math.abs(ahead) < 1e-9, `yaw ${yaw}: ${[r, l, ahead]}`);
  }
  assert.match(page, /const right = new THREE\.Vector3\(-Math\.cos\(this\.yaw\), 0, Math\.sin\(this\.yaw\)\)/);
});

test('your swing or spell is heard by the players near you, from where it is', () => {
  const { Net } = modules['app/net/p2p.js'], sent = [], heard = [];
  const net = Object.assign(Object.create(Net.prototype, { on: { value: true } }), { fxObj: {}, myId: 1, ctx: { areaKey: () => 'island', sound: (...a) => heard.push(a) }, _broadcast: (m) => sent.push(m) });
  const me = ears(0, net);
  me.sfxOut('whoosh_03', { vol: 0.65, delay: 0.1 }); me.sfxOut('healing.strong'); me.sfxOut('bomb', {}, { x: 4, z: -3 });
  assert.equal(me.played.length, 3, 'you hear each once yourself');
  for (const m of sent) net._replayFx(m);
  assert.deepEqual(heard, [['whoosh_03', 0, 0, 0.65, 1, 0.1], ['healing.strong', 0, 0, 1, 1, 0], ['bomb', 4, -3, 1, 1, 0]]);
  assert.equal(sent.length, 3, 'and hearing it sends nothing on');
});

test('another player can only make the sounds of blows, spells and runes, never louder than your own', () => {
  const e = ears(0);
  for (const name of ['level_up', 'quest_complete', 'coins_6', 'voice', 'uw_explosion', '__proto__']) e.heardFrom(name, 1, 1, 1, 1, 0);
  e.heardFrom('boom', NaN, 1, 1, 1, 0); e.heardFrom('boom', 40, 0, 1, 1, 0);
  assert.equal(e.played.length, 0);
  e.heardFrom('boom', 1, 0, 900, 50, 1e9);
  const [[, o]] = e.played; assert.ok(o.vol <= 0.7 && o.rate === 2 && o.delay === 1, JSON.stringify(o));
  // every clip a spell or rune shares is on the list
  const { SPELLS } = modules['app/data/spells.js'];
  for (const sp of Object.values(SPELLS)) for (const name of [sp.sound, sp.healingSound && 'healing.' + sp.healingSound].filter(Boolean)) { e.played.length = 0; e.heardFrom(name, 1, 1, 1, 1, 0); assert.equal(e.played.length, 1, name); }
});

test('online, a fight with a big creature has its music, from the last blow on either side', () => {
  const from = page.indexOf('const BATTLE_EXP'), code = page.slice(from, page.indexOf('// v0.7.112 (owner): cave music', from));
  const foe = { kind: 'Dragon', x: 3, y: 0, z: 0 };
  const fight = new Function('hud', 'health', 'creatures', 'ctrl', 'MONSTERS', 'performance', `${code}\nreturn inBigFight;`)({ started: true }, {}, { list: [foe] }, { pos: { x: 0, y: 0, z: 0 } }, { Dragon: { experience: 700 } }, { now: () => 100000 });
  assert.equal(fight(), false); foe.fightT = 95; assert.equal(fight(), true); foe.fightT = 80; assert.equal(fight(), false); foe.aggro = true; assert.equal(fight(), true);
});

// F227
test('a quest: taking it has a small sound, the last kill too, and only its end has the tune', () => {
  const fx = [], page1 = (from, to) => { const i = page.indexOf(from); assert.ok(i > 0, from); return page.slice(i, page.indexOf(to, i)); };
  const code = page1('const questsReady = ', '/** shows what a kill') + page1('function killNote(', '\n');
  const { TOWN_HUNTS, huntReady, huntKill } = modules['app/game/town-hunts.js'], inv = { level: 20, data: { townHunts: { turtles: { s: 1, k: { Tortoise: 19, Toad: 10 } } } } };
  const kitno = { s: { active: false }, done: () => true };
  const g = new Function('kitno', 'helmetState', 'helmetReady', 'inv', 'TOWN_HUNTS', 'townHuntReady', 'setTimeout', 'hud', 'itemSound', `${code}\nreturn { questsReady, killNote };`)(
    kitno, () => ({ s: 0 }), () => false, inv, TOWN_HUNTS, huntReady, (f) => f(), { toast: (t) => fx.push(t) }, () => fx.push('sound'));
  assert.equal(g.questsReady(), 0);
  const said = huntKill(inv, 'newisland', 'Tortoise'); g.killNote(said, 2, 900, g.questsReady() > 0);
  assert.deepEqual(fx, ['That was the last one. Tell First Mate Gully!', 'sound']);
  kitno.s.active = true; assert.equal(g.questsReady(), 2, 'Grizzly\'s mission counts too');
  inv.data.townHunts.turtles.s = 2; kitno.s.active = false; assert.equal(g.questsReady(), 0, 'paid');
  const talk = page1("  if (topic.startsWith('hq-helmet')) {", "  const s = hqState(), lv"); 
  assert.equal(talk.split('if (r.exp) questSound(); else itemSound();').length, 3, 'the helmet and the townspeople\'s hunts');
});

test('the tune of a new level waits until the quest\'s tune is over', () => {
  const at = page.indexOf('function questTuneLeft()'), code = page.slice(at, page.indexOf('\n', at)), sfx = { last: {}, buf: { quest_complete: { duration: 2.1 } }, ctx: { currentTime: 10 } };
  const left = new Function('sfx', `${code}\nreturn questTuneLeft;`)(sfx);
  assert.equal(left(), 0); sfx.last.quest_complete = 9.9; assert.ok(Math.abs(left() - 1.7) < 1e-9); sfx.ctx.currentTime = 30; assert.equal(left(), 0);
  sfx.buf = {}; assert.equal(left(), 0, 'not loaded');
});

test('online Grizzly Adams speaks: his line comes with the names of the clips, and only names', () => {
  const { ServerItems } = modules['app/net/server-items.js'], heard = [], n = { name: 'Grizzly Adams', def: {}, node: null };
  const items = Object.assign(Object.create(ServerItems.prototype), { _news: (f) => f(), npcs: { talking: n, playerName: () => 'Astrid', npcSay: (_, text, voice) => heard.push(voice) } });
  const say = (voice) => { items.npcsay({ npc: n.name, text: 'x', choices: [], voice }); return heard.at(-1); };
  assert.deepEqual(say(['grizzly_ten', 'grizzly_rats']), ['grizzly_ten', 'grizzly_rats']);
  for (const bad of [undefined, 'grizzly_ten', ['../../x'], [{}]]) assert.ok(!say(bad), JSON.stringify(bad));
});

// L235
test('getting an item sounds the same everywhere, crafted or from a supply drop too', () => {
  assert.deepEqual(page.match(/sfx\.play\('item_received'.*?\)/g), ["sfx.play('item_received', { vol: 0.6, exact: true })"]);
});

/** the page's own answer to a new level, with a clock that runs its timers at once */
function levels() {
  const at = page.indexOf('// (L235: without a sound'), code = page.slice(at, page.indexOf('  spellFx.celebrateLevel(', at)) + '};';
  const inv = {}, heard = [], said = [], sfx = { ctx: { currentTime: 5 }, buf: { level_up: {}, skill_up: {} }, play: (name) => {
    const tune = { name, ramps: [], gain: { value: 0.7, setValueAtTime() {}, linearRampToValueAtTime: (...a) => tune.ramps.push(a) } }; heard.push(tune); return tune; } };
  new Function('inv', 'sfx', 'hud', 'setTimeout', 'syncKit', 'magic', 'health', 'questTuneLeft', 'skillAdvanced', code)(
    inv, sfx, { toast: (t) => said.push(t) }, (f) => f(), () => {}, {}, {}, () => 0, () => sfx.play('skill_up'));
  return { inv, heard, said };
}
test('an ability point is told without a second sound: the level or skill it came with had one', () => {
  const { inv, heard, said } = levels();
  inv.onSkillPoint(1, 'level 10');
  assert.match(said[0], /^You reached level 10 and earned an ability point!/); assert.equal(heard.length, 0);
});
test('two levels in a row: the first tune fades away when the second starts', () => {
  const { inv, heard } = levels();
  inv.onLevelUp(2, 1); assert.equal(heard[0].ramps.length, 0);
  inv.onLevelUp(3, 2); assert.equal(heard.length, 2); assert.deepEqual(heard[0].ramps, [[0, 5.3]]); assert.equal(heard[1].ramps.length, 0);
});

test('all sounds together go through one limit, which leaves the quiet ones as loud as they were', () => {
  const { Sfx } = modules['app/view/sfx.js'], node = (o) => Object.assign(o, { connect(to) { this.to = to; } }), p = () => ({ value: 0 });
  const C = { destination: {}, createGain: () => node({ gain: p() }), createDynamicsCompressor: () => node({ threshold: p(), knee: p(), ratio: p(), attack: p(), release: p() }) };
  const hold = Sfx.prototype._limit.call({ ctx: C });
  assert.equal(hold.to.to, C.destination);
  // the Web Audio standard: a compressor with a hard knee makes everything louder by (what it takes from a full sound) ^ -0.6
  const full = 10 ** (hold.threshold.value * (1 - 1 / hold.ratio.value) / 20);
  assert.ok(Math.abs(hold.to.gain.value * full ** -0.6 - 1) < 1e-9, 'evened out');
  assert.equal(Sfx.prototype._limit.call({ ctx: { destination: 7 } }), 7, 'a browser without one plays as before');
  assert.match(page, /this\.master\.connect\(this\._limit\(\)\)/);
});
