// G20: creatures think and move with no screen, using the game's own CreatureSim.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();
const { CreatureSim } = modules['app/sim/creature-ai.js'];
const { World } = modules['app/sim/world.js'];

function flatWorld() {
  const w = new World();
  const N = 129, CS = 1, X0 = -64;
  w.setTerrain({ heights: new Float32Array(N * N), n: N, x0: X0, z0: X0, cs: CS, waterLevel: -1000, seaLimit: -Infinity });
  return w;
}
function sim() { const C = new CreatureSim(); C.world = flatWorld(); return C; }
function run(C, player, secs, dt = 0.05) { for (let t = 0; t < secs; t += dt) C.update(dt, player); }

test('a wolf notices a player, chases and bites', () => {
  const C = sim();
  let bites = 0;
  C.onBite = () => { bites++; };
  const wolf = C.spawnData('Wolf', 5, 0);
  const player = { x: 0, y: 0, z: 0, alive: true };
  const d0 = Math.hypot(wolf.x - player.x, wolf.z - player.z);
  run(C, player, 8);
  const d1 = Math.hypot(wolf.x - player.x, wolf.z - player.z);
  assert.ok(d1 < d0 - 2, `came closer (${d0.toFixed(1)} m to ${d1.toFixed(1)} m)`);
  assert.ok(wolf.aggro, 'it is hunting');
  assert.ok(bites > 0, 'it bit');
});

test('whoever attacks you keeps their head out of your eyes, and still hits (F96)', () => {
  for (const kind of ['Pirate Corsair', 'Orc', 'Troll', 'Rat']) {
    const C = sim();
    let bites = 0;
    C.onBite = () => { bites++; };
    const r = C.spawnData(kind, 3, 0);
    const player = { x: 0, y: 0, z: 0, alive: true };
    r.aggro = true;
    run(C, player, 12);
    const d = Math.hypot(r.x, r.z) - r.radius;
    assert.ok(d >= 0.49 && d <= 0.7, `${kind}: its body's edge is ${d.toFixed(2)} m away`);
    assert.ok(bites >= 3, `${kind}: ${bites} bites in 12 s`);
  }
});

test('blows kill a rat and the body goes away', () => {
  const C = sim();
  const rat = C.spawnData('Rat', 3, 3);
  let lost = 0;
  for (let i = 0; i < 20 && !rat.dead; i++) lost += C.hit(rat, 10, 0, 0, {});
  assert.ok(rat.dead);
  assert.equal(lost, rat.maxHp);
  run(C, { x: 50, y: 0, z: 50, alive: true }, 35, 0.1);
  assert.equal(C.list.includes(rat), false, 'the body is gone after T_POOF');
});

test('a stunned creature stays stunned for its time', () => {
  const C = sim();
  const wolf = C.spawnData('Wolf', 2, 0);
  C.stun(wolf, 1);
  run(C, { x: 0, y: 0, z: 0, alive: true }, 0.5);
  assert.ok(wolf.stunUntil > C.clock, 'still stunned at 0.5 s');
  run(C, { x: 0, y: 0, z: 0, alive: true }, 1);
  assert.ok(!(wolf.stunUntil > C.clock), 'over after 1.5 s');
});
