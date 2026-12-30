// The Quest Log online: the world goes on behind it, and a friend's kills count for you. While it is open it follows them
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8');

test('an open Quest Log follows the counts, and what you unfolded stays open', () => {
  const from = page.indexOf("let logShown = ''"), code = page.slice(from, page.indexOf('\n}\n', from) + 3);
  let now = 5000, rows = [['The Pirate Ship', 'Corsairs 1/10', 'north'], ['The Graveyard', 'Zombies 0/10', 'east']], drawn = 0, focused = '', all = { scrollTop: 0 };
  let details = [];
  const make = () => rows.map(([name]) => { const d = { open: false, closest: () => ({ querySelector: () => ({ textContent: name }) }), querySelector: () => ({ focus: () => { focused = name; } }) }; return d; });
  const reportEl = { contains: () => true, querySelectorAll: () => details, querySelector: (q) => (q === '.rep-all' ? all : { focus: () => { focused = 'OK'; } }) };
  const document = { activeElement: null };
  const keep = vm.runInNewContext(`${code}\nkeepQuestLog`, { performance: { now: () => now }, JSON, Map, inOrder: (r) => r, questRows: () => rows, reportEl, document,
    showReport: () => { drawn++; details = make(); all = { scrollTop: 0 }; } });
  keep(); assert.equal(drawn, 1);
  details[1].open = true; all.scrollTop = 60; document.activeElement = { id: 'rep-ok' };
  now += 2000; keep(); assert.equal(drawn, 1, 'nothing changed: it is left alone');
  rows = [['The Pirate Ship', 'Corsairs 2/10', 'north'], ['The Graveyard', 'Zombies 0/10', 'east']];
  now += 500; keep(); assert.equal(drawn, 1, 'it looks once a second');
  now += 600; keep(); assert.equal(drawn, 2);
  assert.deepEqual(details.map((d) => d.open), [false, true]); assert.equal(all.scrollTop, 60); assert.equal(focused, 'OK');
});
