// S68: from playing raids online in a browser (game v0.7.408): a raid's report counts the pieces its fires burnt down after
// the raider that lit them had gone, and a wolf pack's wave line says "wolves".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules, { Raids, RAID_TYPES } = game['app/game/raids.js'];

let quenched = 0;
function raid(pieces, saved = pieces) {
  const R = Object.create(Raids.prototype), toasts = [], reports = [];
  R.s = { reports: [], done: [], pending: null };
  R.save = () => {};
  R.ctx = { area: () => 'homestead', toast: (m) => toasts.push(m), report: (r) => reports.push(r), level: () => 20, player: () => ({ x: 0, z: 0 }),
    build: { get pieces() { return pieces; }, savedPieces: () => saved, quench: () => { quenched++; } }, farm: { animals: [], summary: () => ({ animals: [] }) }, stash: () => null,
    inv: { data: { chest: [] }, chestCount: () => 1 } };
  return { R, toasts, reports };
}

test('raids: the report counts what burnt down after the raider had gone, and what is left hurt', () => {
  const a = { id: 1, x: 0, z: 0, hp: 250 }, b = { id: 2, x: 3, z: 0, hp: 250 }, c = { id: 3, x: 6, z: 0, hp: 250 }, pieces = [a, b, c];
  const { R, reports } = raid(pieces);
  R.startLive('fire', 'r1');
  R.live.lost.damaged = 9;          // blows counted as they landed: one hit piece burns on after the raider dies
  pieces.splice(0, 2);              // a and b burnt down by the fire alone
  c.hp = 100; c.hurt = 150;         // as Build.damage leaves it
  R.finishLive('won');
  assert.equal(reports[0].destroyed, 2);
  assert.equal(reports[0].damaged, 1);
});

test('raids: leaving the island, the count isn\'t taken from another area\'s buildings', () => {
  const pieces = [{ id: 1, hp: 250 }, { id: 2, hp: 250 }], { R } = raid(pieces, [...pieces]);
  R.startLive('fire', 'r2');
  R.ctx.area = () => 'rookgaard';
  pieces.length = 0;
  const rep = R.finishLive('left');
  assert.equal(rep.destroyed, 0);
  assert.equal(quenched, 1, 'the fires go out with the raid you leave (L82)');
});

test('raids: single player: what fell before you left counts, and what comes down when you get home; closing the game puts the fires out (L82)', () => {
  const pieces = [{ id: 1, hp: 250 }, { id: 2, hp: 250 }], { R, reports } = raid([...pieces], [pieces[1]]);
  R.startLive('giant', 'r3');
  R.ctx.area = () => 'rookgaard';
  assert.equal(R.finishLive('left').destroyed, 1);
  R.s.reports = [{ id: 'away', unseen: true, live: false, destroyed: 1 }];
  R.ctx.build.fell = 1;                     // the door came down as the island loaded (Build.attach)
  R.showUnseen();
  assert.equal(reports.at(-1).destroyed, 2);
  R.s.pending = { id: 'r4', resolved: true, live: true }; R._t = 0; R.over = () => false;
  const n = quenched; R.update(0.1);
  assert.equal(quenched, n + 1);
  assert.equal(R.s.pending, null);
});

test('raids: "wolves"', async () => {
  const { R, toasts } = raid([]);
  R.live = { id: 'w', type: 'wolf', T: RAID_TYPES.wolf, wave: 0, waves: 2, per: 3, list: [], t: 0, lost: { animals: 0, pieces: 0, damaged: 0 }, centre: { x: 0, z: 0 }, ang: 0 };
  const { createWorld } = await import('../src/world/index.mjs');
  const W = await createWorld({ game, keys: [], startArea: 'homestead' }), w = W.get('homestead').world;
  R.ctx.world = () => w; R.live.centre = W.spawnPoint('homestead');
  R.ctx.creatures = { list: [], spawn: async () => ({}) };
  await R.spawnWave();
  assert.ok(toasts.some((m) => /3 wolves/.test(m)), toasts.join(' / '));
});

test('raids: wood that only wore down during the raid isn\'t damaged; blows and a fire that burns on are', () => {
  const { Build } = game['app/game/build.js'], now = Date.now(), b = Object.create(Build.prototype);
  const wood = (id, x) => ({ id, kind: 'wall', tier: 'wood', x, y: 0, z: 0, hp: 250, maxHp: 250, rep: now });
  // four walls too far apart for the fire to spread; `old` was hit before this raid
  const worn = wood(1, 0), old = wood(2, 20), hit = wood(3, 40), lit = wood(4, 60), pieces = [worn, old, hit, lit];
  // (nothing wears down on Settler's Isle; this is about telling wear from blows, so it plays where wood does)
  Object.assign(b, { key: 'island', pieces, fx: null, inZone: () => true, restyle() {}, burnFx() {}, save() {} });
  b.damage(old, 40, { smasher: 3 });
  const { R, reports } = raid(pieces);
  R.startLive('goblin', 'r3');
  const age = (ms) => { for (const p of pieces) b.decay(p, now + ms); };
  age(600e3);                                   // ten minutes of wear, far more than half a point
  assert.ok(worn.hp < 249, `it wore down: ${worn.hp}`);
  R.finishLive('won');
  assert.equal(reports[0].damaged, 0, 'nobody touched them');
  assert.equal(reports[0].destroyed, 0);

  R.startLive('fire', 'r4');
  assert.ok(b.damage(hit, 30, { smasher: 3 }) > 0);
  assert.ok(b.ignite(lit));                     // the raider that lit it does no more than this
  for (let i = 0; i < 20; i++) b.updateFire(0.25);
  age(660e3);
  assert.ok(lit.hurt > 0, 'the fire hurt it');
  R.finishLive('won');
  assert.equal(reports[1].damaged, 2);
});
