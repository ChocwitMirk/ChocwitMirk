// F73: the body under an outfit made of pieces is a dark lining, but the head, the neck and the hands stay skin (games/looting-legends-playtest)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const from = page.indexOf('const LINING = {'), to = page.indexOf('\nclass OutfitManager {', from);
const { lining, LINING } = new Function(page.slice(from, to) + '\nreturn { lining, LINING };')();

const names = ['spine001', 'spine006', 'upper_armL', 'forearmL', 'handL', 'upper_armR', 'forearmR', 'handR'];
/** points: [x, y, z, bone] */
function geometry(points) {
  const at = (n, f) => ({ count: points.length, getX: (i) => f(points[i], 0), getY: (i) => f(points[i], 1), getZ: (i) => f(points[i], 2), getComponent: (i, k) => f(points[i], k) });
  return { attributes: { position: at(3, (p, k) => p[k]), skinIndex: at(4, (p, k) => (k ? 0 : names.indexOf(p[3]))), skinWeight: at(4, (p, k) => (k ? 0 : 1)) } };
}

test('lining: chest and upper arm are lining, hand, head and open neck are skin', () => {
  const body = { skeleton: { bones: names.map((name) => ({ name })) }, geometry: geometry([
    [0, 0.7, 0.1, 'spine001'], [0.25, 0.9, 0, 'upper_armL'], [0.6, 0.9, 0, 'handL'], [-0.6, 0.9, 0, 'handR'], [-0.25, 0.9, 0, 'upper_armR'], [0, 1.4, 0, 'spine006'], [0.05, 1, 0.1, 'spine001'],
  ]) };
  const sleeves = []; for (let x = 0.2; x <= 0.5; x += 0.01) sleeves.push([x, 0.9, 0, 'forearmL'], [-x, 0.9, 0, 'forearmR']);
  const { out, cuff } = lining(body, geometry(sleeves));
  assert.deepEqual([...out], [1, 1, 0, 0, 1, 0, 0]);
  assert.ok(Math.abs(cuff.L - 0.47) < 0.02 && Math.abs(cuff.R - 0.47) < 0.02, JSON.stringify(cuff));
});

test('every class look has a lining colour', () => {
  for (const k of ['knight', 'paladin', 'sorcerer', 'druid']) for (const s of ['', ':evil']) assert.match(LINING[k + s] || '', /^#[0-9a-f]{6}$/, k + s);
});
