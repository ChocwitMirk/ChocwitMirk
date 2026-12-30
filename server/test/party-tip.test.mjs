// L218: new players side by side on the Home Island read once that a party helps, and how to ask. The page's own code with a pretend game around it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { check } from '../shared/protocol.mjs';

const page = readFileSync(GAME_PAGE, 'utf8');
const code = page.slice(page.indexOf("const PARTY_TIP = "), page.indexOf('setInterval(partyTip, 1000);'));

const friend = (name, x, z, more) => ({ name, area: 'island', level: 1, dead: false, buf: [{ s: [x, 0, z] }], ...more });
function game(more = {}, friends = [friend('Bob', 2, -340)]) {
  const said = [], told = [], W = { quiet: true, party: null };
  const env = { ctrl: { pos: { x: 0, y: 0, z: -340 } }, areaKey: 'island', CLASS_LEVEL: 8, notices: {}, voyageQuest: { completed: false }, inv: { level: 1 }, starterShore: (z) => z < -235, window: {}, document: { hidden: false }, ONLINE: true, saveNotices() {},
    net: { on: true, remotes: new Map(friends.map((f, i) => [i, f])), party: { mine: () => W.party, invited: null }, request: (m) => told.push(m) }, quietMoment: () => W.quiet, hud: { toast: (m) => said.push(m) }, ...more };
  const step = new Function('env', `with (env) { ${code}\nreturn partyTip; }`)(env);
  return { said, told, env, W, wait: (n = 6) => { for (let i = 0; i < n; i++) step(); } };
}

test('two new players side by side: one line, once, and the server remembers it', () => {
  const g = game();
  g.wait(4); assert.deepEqual(g.said, [], 'somebody running past is no friend yet');
  g.wait(20);
  assert.deepEqual(g.said, ['In a party every rat counts for all of you. Ask Bob: your inventory › Party › Invite Bob.']);
  assert.deepEqual(g.told, [{ t: 'noticed', id: 'party1' }]);
  assert.ok(check(g.told[0]).ok, 'the server takes it');
});

test('nobody else hears it', () => {
  const none = (why, more, friends, W) => { const g = game(more, friends); Object.assign(g.W, W); g.wait(20); assert.deepEqual(g.said, [], why); };
  none('alone', {}, []);
  none('told before', { notices: { party1: 5 } });
  none('done with the rats', { voyageQuest: { completed: true } });
  none('on the Hunting Island', { ctrl: { pos: { x: 0, y: 0, z: 50 } } }, [friend('Bob', 0, 50)]);
  none('in a party', {}, undefined, { party: {} });
  none('in a fight or a window', {}, undefined, { quiet: false });
  none('just invited', { net: { ...game().env.net, party: { mine: () => null, invited: { until: Date.now() + 9e4 } } } });
  none('has asked already', { net: { ...game().env.net, party: { mine: () => null, invited: null, askedUntil: Date.now() + 9e4 } } });   // L230
  for (const [why, f] of [['far away', friend('Bob', 20, -340)], ['in the sewer below', friend('Bob', 0, -340, { buf: [{ s: [0, -9, -340] }] })], ['an old hand', friend('Bob', 1, -340, { level: 30 })], ['dead', friend('Bob', 1, -340, { dead: true })], ['on another map', friend('Bob', 1, -340, { area: 'lootalulu' })], ['not heard from yet', friend('Bob', 1, -340, { buf: [] })]]) none(why, {}, [f]);
});

test('it names the nearest, and an invitation that ran out is no reason to stay silent', () => {
  const g = game({}, [friend('Bob', 6, -340), friend('Cid', 1, -340)]); g.env.net.party.invited = { until: Date.now() - 1 };
  g.wait(); assert.match(g.said[0], /Ask Cid/);
});
