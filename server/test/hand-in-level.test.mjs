// H18: a mission pays the class that hands it in, so that class needs the mission's level: a level 8 Druid gets nothing for a level 50 Knight's kills. Somebody who died since and lost a level still gets it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules, { KillingInTheNameOf, MISSIONS, PREY, HAND_IN_SLACK: SLACK } = game['app/game/kitno.js'], { TOWN_HUNTS, huntTalk, huntKill } = game['app/game/town-hunts.js'];

test('Grizzly Adams pays a mission with a level only to a class of that level', () => {
  for (const m of MISSIONS.filter((q) => q.lvl)) {
    const k = new KillingInTheNameOf(); let level = 60; k.level = () => level; k.save = () => {};
    k.s = { m: 5 + MISSIONS.filter((q) => q.lvl).indexOf(m), active: false, count: {}, did: MISSIONS.filter((q) => q.lvl && q !== m).map((q) => q.id) };
    k.talk('mission'); k.talk('yes');
    for (const [prey, n] of m.kill) for (let i = 0; i < n; i++) k.onKill(PREY[prey].names[0]);
    level = 8; const no = k.talk('yes'); assert.equal(no.reward, undefined, m.id); assert.match(no.text, new RegExp(`level ${m.lvl - SLACK} or more`)); assert.ok(k.s.active, 'it stays open');
    level = m.lvl - 1; assert.equal(k.talk('yes').reward.exp, m.exp, m.id); assert.ok(k.has(m.id));
  }
});

test('the townspeople too, and the hunt can be handed in later', () => {
  for (const [id, H] of Object.entries(TOWN_HUNTS)) {
    const inv = { level: H.lvl, data: {} }; huntTalk(inv, id, true);
    for (const [name, , n] of H.hunt) for (let i = 0; i < n; i++) huntKill(inv, H.area, name);
    inv.level = 8; const no = huntTalk(inv, id); assert.equal(no.exp, undefined, id); assert.match(no.text, new RegExp(`level ${H.lvl - SLACK} or more`));
    inv.level = H.lvl - 1; assert.equal(huntTalk(inv, id).exp, H.exp, id); assert.equal(huntTalk(inv, id).exp, undefined, 'once');
  }
});
