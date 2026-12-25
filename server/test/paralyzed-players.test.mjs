// F107: the bands of Paralyze on another player go when their own game says they are free again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), codec = Object.values(modules).find((m) => m.packAnim);
const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const from = page.indexOf('spellFx.hits.who = '), text = page.slice(from, page.indexOf('\n};', from) + 3);

test('being held travels with a move, and an older page says nothing about it', () => {
  for (const held of [true, false]) assert.equal(codec.unpackAnim(codec.packAnim({ grounded: true, ward: 1, held })).held, held);
  assert.equal(codec.unpackAnim('0,0,1').held, false);
});

test('the bands stay while they are held, end when they are free, and last their time for an older page', () => {
  const place = () => { const rp = { id: 7, dead: false, buf: [], view: { root: { visible: true, position: { x: 1, y: 0, z: 1 } } } }, spellFx = { hits: {} };
    new Function('spellFx', 'creatures', 'net', 'ctrl', 'health', 'buff', 'rig', text)(spellFx, { list: [], clock: 0 }, { remotes: new Map([[7, rp]]) }, { pos: { x: 50, y: 0, z: 0 } }, {}, () => null, {});
    return { rp, at: spellFx.hits.who(1, 1, 1), says: (up) => { const s = []; s[25] = up; rp.buf.push({ s }); } }; };
  const a = place(); assert.ok(a.at(), 'before their game has said anything');
  a.says(1); assert.ok(a.at(), 'nor does a magic shield end it'); a.says(4); assert.ok(a.at()); a.says(5); a.rp.view.root.position.x = 3; assert.equal(a.at().x, 3); a.says(1); assert.equal(a.at(), null);
  const old = place(); old.says(undefined); assert.ok(old.at()); old.rp.dead = true; assert.equal(old.at(), null);
});
