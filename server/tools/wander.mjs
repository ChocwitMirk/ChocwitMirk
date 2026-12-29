// Sends bodies of the game's own over every map: they run, sprint, jump, roll, slide and swim about, and the server's move check looks at
// each place, as it does with players. Every refusal is a player who is pulled back though they did nothing wrong.
//
//   node tools/wander.mjs                       every map, 300 bodies for 25 seconds each
//   node tools/wander.mjs --area lootalulu --bodies 1000 --seconds 40 --seed 3 --level 30
//
//   node tools/wander.mjs --only cart           bodies that start at the mine cart (mushroom, hole, door, ladder, cart, turtle)
//   node tools/wander.mjs --plain               on foot only
//
// It says why and where, the places with the most refusals first. Half of the bodies start where there is something to use, and they do:
// springy mushrooms, holes, ladders, stairs, doors, mine carts and turtles, with the page's own code (page-moves.mjs). Some ride a mount,
// some run under a speed spell, and now and then one levitates. Not in here: boats, ropes and shovels as things, and other people.

import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { checkMove, topSpeed } from '../src/players.mjs';
import { MOUNTS } from '../src/pets.mjs';
import { pageMoves } from './page-moves.mjs';

const arg = (name, or) => { const i = process.argv.indexOf('--' + name); return i < 0 ? or : process.argv[i + 1]; };

export function wander({ game, world, area, bodies = 300, seconds = 25, seed = 1, level = 30, hz = 15, glide = 0.15, plain = false, only = null }) {
  const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'], ctx = { game, world }, w = world.get(area).world;
  let s = seed * 7919 + 1; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, cm = (v) => Math.round(v * 100) / 100;
  const spawn = world.spawnPoint(area), box = w.terrain ? null : 60, half = w.half || (w.terrain && w.terrain.half) || 200, out = [];
  let moves = 0, clock = 0;
  const M = plain ? null : pageMoves({ game, world, area, now: () => clock, rnd }), spots = M ? M.spots.filter((q) => !only || q.kind === only) : [], used = {}, big = Object.values(MOUNTS).map((m) => m.speed);
  if (only && !spots.length) return { out, moves, used };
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
  const open = (p, q) => !w.near(q.x, q.z).concat(w.near(p.x, p.z)).some((o) => { for (let k = 0; k <= 1; k += 0.05) { const x = p.x + (q.x - p.x) * k, y = p.y + (q.y - p.y) * k, z = p.z + (q.z - p.z) * k; if (o.tag !== 'landmark' && x > o.min[0] && x < o.max[0] && y > o.min[1] && y < o.max[1] && z > o.min[2] && z < o.max[2]) return true; } return false; });
  /** somewhere to stand near a thing to use, or on a mushroom's cap */
  const near = (q) => {
    if (q.kind === 'mushroom' && rnd() < 0.7) return { x: q.x, y: q.y + 1 + rnd() * 2, z: q.z };
    for (let i = 0; i < 60; i++) {
      const a = rnd() * 7, r = 0.6 + rnd() * 3, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r, y = w.surfaceAt(x, z, q.y + 0.6).h;
      if (Math.abs(y - q.y) < 1.5 && !world.blocked(area, x, y + 0.02, z, { r: 0.35 }) && open({ x: q.x, y: q.y + 0.5, z: q.z }, { x, y: y + 0.5, z })) return { x, y: y + 0.02, z };
    }
    return start();
  };
  const TICK = 3;                                                 // the server looks at riders 20 times a second (pets.mjs checkRide)
  for (let n = 0; n < bodies; n++) {
    const q = spots.length && (only || rnd() < 0.5) ? spots[Math.floor(rnd() * spots.length)] : null, p = q ? near(q) : start(), b = new Controller(w, MOVE); b.glideOk = () => true; b.gliderOk = true; b.reset(p, 0);
    const me = { area, character: { level, vocation: 'knight', look: {}, data: {} }, topLevel: -1, pos: { ...p, yaw: 0 }, motion: { at: 0, since: 0, budget: 5, groundY: p.y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 } };
    let a = rnd() * 7, gait = 'run', until = 0, hold = false, next = 1 / hz, glider = rnd() < glide, was = '', mount = 0, tickY = p.y, since = 0, i = 0, again = 0;   // again: nobody presses twice between two messages, up a ladder and down again
    const haste = !plain && rnd() < 0.3 ? topSpeed(game, me.character) / MOVE.sprintSpeed : 1;
    if (M) { M.ctrl = b; M.reset(); clock += 1000; }
    const t0 = clock, stand = () => { if (M) M.reset(); b.reset(me.pos, b.facing); was = ''; };
    /** climbing on: to the back of a pet close by, and the server's part of it (pets.mjs ride and hop) */
    const climbOn = () => {
      const a0 = rnd() * 7, x = b.pos.x + Math.sin(a0) * 2, z = b.pos.z + Math.cos(a0) * 2, y = w.surfaceAt(x, z, b.pos.y + 0.6).h, at = { x, y, z };
      if (Math.abs(y - b.pos.y) > 1 || [0.25, 0.5, 0.75, 1].some((k) => M.petCant(b.pos.x + (x - b.pos.x) * k, b.pos.z + (z - b.pos.z) * k, b.pos.y + (y - b.pos.y) * k)) || world.step(area, me.pos, at) || world.step(area, b.pos, at)) return;
      if (!M.mount({ ...at, yaw: a0 }, big[Math.floor(rnd() * big.length)])) return;
      since = i; mount = M.speed; me.swift = { mul: mount, until: Infinity }; me.motion.budget = Math.max(me.motion.budget, 4.6); was = 'climbing on'; used.mount = (used.mount || 0) + 1;
    };
    const gotOff = () => { me.motion.budget = Math.max(me.motion.budget, 0.7 * mount * topSpeed(game, me.character)); mount = 0; me.swift = null; was = 'getting off'; };
    for (i = 1; i <= seconds * 60; i++) {
      const t = i / 60;
      if (t > until) { until = t + 0.4 + rnd() * 3; a += (rnd() - 0.5) * 4; gait = ['walk', 'run', 'sprint', 'sprint'][Math.floor(rnd() * 4)]; hold = rnd() < 0.8; if (q && rnd() < 0.4 && Math.hypot(q.x - b.pos.x, q.z - b.pos.z) < 14) a = Math.atan2(q.x - b.pos.x, q.z - b.pos.z); }
      const busy = M ? M.busy() : '', jump = busy ? rnd() < 0.0015 : b.grounded ? rnd() < 0.03 : glider && rnd() < 0.05, dodge = rnd() < 0.008, input = { moveX: Math.sin(a), moveZ: Math.cos(a), gait, jumpPressed: jump, jumpHeld: hold, dodgePressed: dodge && !mount };
      if (!M) b.step(input, 1 / 60);
      else {
        clock = t0 + t; b.speedMul = haste * (mount || 1); b.gliderOk = !mount;
        if (!busy && t >= again && rnd() < (q ? 0.02 : 0.004)) {                                                          // something to use
          const can = Object.entries(M.can()).filter(([k]) => k !== 'levitate' || rnd() < 0.15), pick = can[Math.floor(rnd() * can.length)];
          if (pick) {
            const [what, run] = pick; again = t + 0.15; was = what; used[what] = (used[what] || 0) + 1; run();
            if (what === 'levitate') me.levitate = { until: t * 1000 + 6000, x: me.pos.x, y: me.pos.y, z: me.pos.z };
          } else if (!mount && b.grounded && !b.swimming && i > since + 30 && rnd() < 0.3) climbOn();
        }
        const at = { ...b.pos };
        M.step(input, 1 / 60); M.frame(1 / 60);
        const gone = Math.hypot(b.pos.x - at.x, b.pos.z - at.z) > 1.5 || Math.abs(b.pos.y - at.y) > 2.5;    // a hole, a ladder or a door
        if (gone) { was = 'a way'; used.way = (used.way || 0) + 1; }
        if (b.vel.y > 7.5 && !b.grounded && !busy && !jump && was !== 'mushroom') { was = 'mushroom'; used.mushroom = (used.mushroom || 0) + 1; }
        if (mount && dodge && i > since + 30) M.dismount();
        if (gone) since = i;
        if (mount && !M.api.mount) gotOff();
        if (i % TICK === 0) { if (mount && (Math.abs(me.pos.y - tickY) > 2.5 || me.motion.rideAt !== undefined)) { M.api.clearMount(); gotOff(); } tickY = me.pos.y; }
      }
      if (jump || dodge) was = jump ? 'jump' : 'dodge';
      if (t < next) continue;
      next += 1 / hz; moves++;
      const to = { area, x: cm(b.pos.x), y: cm(b.pos.y), z: cm(b.pos.z), yaw: 0 }, from = me.pos, why = checkMove(ctx, me, to, t * 1000);
      if (!why) continue;
      out.push({ why, from: [from.x, from.y, from.z].map(cm), to: [to.x, to.y, to.z], doing: `${M && M.busy() ? M.busy() : b.climbOut ? 'climbing out' : b.swimming ? 'swimming' : b.gliding || b.glide ? 'gliding' : b.slide ? 'sliding' : b.dodge ? 'rolling' : b.grounded ? gait : 'in the air'}${mount ? ', mounted' : ''}${was ? ' after ' + was : ''}`, body: n, t: cm(t) });
      if (b.pos.y < -60 || !Number.isFinite(b.pos.y)) break;
      stand();                                                     // the page puts you back where the server has you
    }
  }
  return { out, moves, used };
}

if (import.meta.main ?? process.argv[1]?.endsWith('wander.mjs')) {
  const game = loadGameModules().modules, one = arg('area'), keys = one ? [one] : ['island', 'rookgaard', 'lootalulu', 'newisland', 'homestead'];
  const world = await createWorld({ game, startArea: keys[0], keys });
  for (const area of keys) {
    const t0 = Date.now(), { out, moves, used } = wander({ game, world, area, bodies: +arg('bodies', 300), seconds: +arg('seconds', 25), seed: +arg('seed', 1), level: +arg('level', 30), plain: process.argv.includes('--plain'), only: arg('only') });
    const by = {}; for (const o of out) { const k = o.why + ', ' + o.doing; (by[k] ||= []).push(o); }
    console.log(`\n${area}: ${out.length} of ${moves} moves refused (${new Set(out.map((o) => o.body)).size} bodies), ${((Date.now() - t0) / 1000).toFixed(0)} s   ${Object.entries(used || {}).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    for (const [k, l] of Object.entries(by).sort((a, b) => b[1].length - a[1].length).slice(0, 12)) {
      const spots = {}; for (const o of l) { const c = `${Math.round(o.from[0] / 4) * 4}, ${Math.round(o.from[2] / 4) * 4}`; spots[c] = (spots[c] || 0) + 1; }
      console.log(`  ${String(l.length).padStart(5)}  ${k}   e.g. ${l[0].from.join(', ')} -> ${l[0].to.join(', ')}   most at ${Object.entries(spots).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c, n]) => `(${c}) x${n}`).join(' ')}`);
    }
  }
  process.exit(0);
}
