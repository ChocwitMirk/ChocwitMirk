// Sends bodies of the game's own over every map: they run, sprint, jump, roll, slide and swim about, and the server's move check looks at
// each place, as it does with players. Every refusal is a player who is pulled back though they did nothing wrong.
//
//   node tools/wander.mjs                       every map, 300 bodies for 25 seconds each
//   node tools/wander.mjs --area lootalulu --bodies 1000 --seconds 40 --seed 3 --level 30
//
// It says why and where, the places with the most refusals first. Not in here: mounts, turtles, carts, ladders, spells and mushrooms.

import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { checkMove } from '../src/players.mjs';

const arg = (name, or) => { const i = process.argv.indexOf('--' + name); return i < 0 ? or : process.argv[i + 1]; };

export function wander({ game, world, area, bodies = 300, seconds = 25, seed = 1, level = 30, hz = 15, glide = 0.15 }) {
  const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'], ctx = { game, world }, w = world.get(area).world;
  let s = seed * 7919 + 1; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, cm = (v) => Math.round(v * 100) / 100;
  const spawn = world.spawnPoint(area), box = w.terrain ? null : 60, half = w.half || (w.terrain && w.terrain.half) || 200, out = [];
  let moves = 0;
  const start = () => {
    for (let i = 0; i < 400; i++) {
      const x = (rnd() * 2 - 1) * (box || half) * 0.95, z = (rnd() * 2 - 1) * (box || half) * 0.95;
      let y = w.terrainHeight(x, z); const C = w.caves;
      if (C && C.inBox(x, z) && rnd() < 0.6) { const f = C.floorBelow(x, z, y - 4, 40); if (Number.isFinite(f)) y = f; }
      if (!Number.isFinite(y)) continue;
      const wl = w.waterAt(x, z, y); if (wl !== undefined && y < wl - 0.2) { if (!w.inSwimZone(x, z)) continue; y = wl - 0.95; }   // dry land, or water you can swim in: nobody gets to the bottom of the sea
      if (!world.blocked(area, x, y + 0.02, z, { r: 0.35 })) return { x, y: y + 0.02, z };
    }
    return { x: spawn.x, y: spawn.y, z: spawn.z };
  };
  for (let n = 0; n < bodies; n++) {
    const p = start(), b = new Controller(w, MOVE); b.glideOk = () => true; b.gliderOk = true; b.reset(p, 0);
    const me = { area, character: { level, vocation: 'knight', look: {}, data: {} }, topLevel: -1, pos: { ...p, yaw: 0 }, motion: { at: 0, since: 0, budget: 5, groundY: p.y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 } };
    let a = rnd() * 7, gait = 'run', until = 0, hold = false, next = 1 / hz, glider = rnd() < glide, was = '';
    for (let i = 1; i <= seconds * 60; i++) {
      const t = i / 60;
      if (t > until) { until = t + 0.4 + rnd() * 3; a += (rnd() - 0.5) * 4; gait = ['walk', 'run', 'sprint', 'sprint'][Math.floor(rnd() * 4)]; hold = rnd() < 0.8; }
      const jump = b.grounded ? rnd() < 0.03 : glider && rnd() < 0.05, dodge = rnd() < 0.008;
      b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait, jumpPressed: jump, jumpHeld: hold, dodgePressed: dodge }, 1 / 60);
      if (jump || dodge) was = jump ? 'jump' : 'dodge';
      if (t < next) continue;
      next += 1 / hz; moves++;
      const to = { area, x: cm(b.pos.x), y: cm(b.pos.y), z: cm(b.pos.z), yaw: 0 }, from = me.pos, why = checkMove(ctx, me, to, t * 1000);
      if (!why) continue;
      out.push({ why, from: [from.x, from.y, from.z].map(cm), to: [to.x, to.y, to.z], doing: `${b.climbOut ? 'climbing out' : b.swimming ? 'swimming' : b.gliding || b.glide ? 'gliding' : b.slide ? 'sliding' : b.dodge ? 'rolling' : b.grounded ? gait : 'in the air'}${was ? ' after ' + was : ''}`, body: n, t: cm(t) });
      if (b.pos.y < -60 || !Number.isFinite(b.pos.y)) break;
      const f = b.facing; b.reset(me.pos, f); was = '';                                                     // the page puts you back where the server has you
    }
  }
  return { out, moves };
}

if (import.meta.main ?? process.argv[1]?.endsWith('wander.mjs')) {
  const game = loadGameModules().modules, only = arg('area'), keys = only ? [only] : ['island', 'rookgaard', 'lootalulu', 'newisland', 'homestead'];
  const world = await createWorld({ game, startArea: keys[0], keys });
  for (const area of keys) {
    const t0 = Date.now(), { out, moves } = wander({ game, world, area, bodies: +arg('bodies', 300), seconds: +arg('seconds', 25), seed: +arg('seed', 1), level: +arg('level', 30) });
    const by = {}; for (const o of out) { const k = o.why + ', ' + o.doing; (by[k] ||= []).push(o); }
    console.log(`\n${area}: ${out.length} of ${moves} moves refused (${new Set(out.map((o) => o.body)).size} bodies), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    for (const [k, l] of Object.entries(by).sort((a, b) => b[1].length - a[1].length).slice(0, 12)) {
      const spots = {}; for (const o of l) { const c = `${Math.round(o.from[0] / 4) * 4}, ${Math.round(o.from[2] / 4) * 4}`; spots[c] = (spots[c] || 0) + 1; }
      console.log(`  ${String(l.length).padStart(5)}  ${k}   e.g. ${l[0].from.join(', ')} -> ${l[0].to.join(', ')}   most at ${Object.entries(spots).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c, n]) => `(${c}) x${n}`).join(' ')}`);
    }
  }
  process.exit(0);
}
