// The corner box on the first islands always names the next thing to do.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8');
const code = page.slice(page.indexOf('function nextStep() {'), page.indexOf('function openQuestLog() {'));

const step = ({ rats = 3, completed = true, meat = 9, level = 1, cls = 'none' }) => new Function('voyageQuest', 'voyageMeat', 'readyToLeave', 'classKey', 'classOpen', 'LEAVE_LEVEL', 'CLASS_LEVEL', `${code}\nreturn nextStep();`)(
  { rats, completed }, () => meat, () => level >= 10, () => cls, () => level >= 8, 10, 8);

test('from the first rat to the ship to the Mainland', () => {
  assert.equal(step({ completed: false, rats: 1, meat: 9 }), 'Voyage Supplies · Rats 1/3 · Meat 5/5');
  assert.equal(step({ completed: false }), 'Next: sail with Captain Seahorse');
  assert.equal(step({ level: 5 }), 'Next: reach level 8');
  assert.equal(step({ level: 8 }), 'Next: choose a class');
  assert.equal(step({ level: 8, cls: 'knight' }), 'Next: reach level 10');
  assert.equal(step({ level: 10, cls: 'knight' }), 'The ship to the Mainland is open');
  assert.equal(step({ level: 10 }), 'The ship to the Mainland is open');
});
