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
