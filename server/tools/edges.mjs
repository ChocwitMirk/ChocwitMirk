// Tries the edges of every map: bodies of the game's own start beside walls, on roofs, at cliffs and shores, in caves and at ladders, and
// run, jump, roll and glide about from there. It lists who falls out of the world, ends up inside a wall or under the land, or gets
// somewhere they can't leave again (they tried for ten seconds, 24 times). The server isn't asked: that is what wander.mjs does.
//
//   node tools/edges.mjs                                     500 bodies at each kind of place on every map, about a minute
//   node tools/edges.mjs --area island --kind roof --bodies 12000 --seed 3

import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const arg = (name, or) => { const i = process.argv.indexOf('--' + name); return i < 0 ? or : process.argv[i + 1]; };
const LAND = { island: 360, newisland: 600, lootalulu: 470, homestead: 70, rookgaard: 250 }, DT = 1 / 60;   // how far out there is land
export const KINDS = ['wall', 'roof', 'rim', 'cave', 'way'];

export function edges({ game, world, area, kind, bodies = 500, seconds = 10, seed = 1 }) {
  const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'], A = world.get(area), w = A.world, C = w.caves, half = LAND[area] || 200;
  let s = seed * 7919 + 1; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, any = (l) => l[Math.floor(rnd() * l.length)];
  const boxes = w.boxes.filter((b) => b.max[0] - b.min[0] > 0.15 || b.max[2] - b.min[2] > 0.15), at = (b, i, t) => b.min[i] + (b.max[i] - b.min[i]) * t;
  const side = (b, d) => { const e = Math.floor(rnd() * 4), t = rnd(); return e < 2 ? [e ? b.max[0] + d : b.min[0] - d, at(b, 2, t)] : [at(b, 0, t), e === 2 ? b.max[2] + d : b.min[2] - d]; };
  const start = {
    roof() { const b = any(boxes), [x, z] = side(b, 0); return { x, y: b.max[1], z, a: rnd() * 7 }; },
    wall() {
      const b = any(boxes); if (b.max[1] - b.min[1] < 0.8) return null;
      const [x, z] = side(b, 0.45 + rnd() * 0.4), y = w.surfaceAt(x, z, b.min[1] + 1.2).h; return y < b.min[1] - 2 ? null : { x, y, z, a: Math.atan2(at(b, 0, 0.5) - x, at(b, 2, 0.5) - z) };
    },
    rim() {   // where the land drops, or ends
      const x = (rnd() * 2 - 1) * half, z = (rnd() * 2 - 1) * half, y = w.terrainHeight(x, z); if (!(y > (w.waterAt(x, z, y) ?? -Infinity) - 0.2)) return null;
      const down = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => k * Math.PI / 4).filter((a) => !(w.terrainHeight(x + Math.sin(a) * 3, z + Math.cos(a) * 3) > y - 1.6)); return down.length ? { x, y, z, a: any(down) } : null;
    },
    cave() { const x = (rnd() * 2 - 1) * half, z = (rnd() * 2 - 1) * half; if (!C?.inBox(x, z)) return null; const y = C.floorBelow(x, z, 6 - rnd() * 50, 8); return Number.isFinite(y) && C.under(x, y + 1.2, z) ? { x, y, z, a: rnd() * 7 } : null; },
    way() { if (!A.jumps?.length) return null; const j = any(A.jumps), q = rnd() < 0.5 ? j.a : j.b, a = rnd() * 7, r = 0.5 + rnd() * 2.5, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; return { x, y: w.surfaceAt(x, z, q.y + 0.6).h, z, a: rnd() * 7 }; },
  }[kind];
  const inside = (p) => w.near(p.x, p.z).find((b) => b.tag !== 'landmark' && !b.shape && p.x > b.min[0] + 0.12 && p.x < b.max[0] - 0.12 && p.z > b.min[2] + 0.12 && p.z < b.max[2] - 0.12 && p.y + 0.6 > b.min[1] && p.y + 0.5 < b.max[1]);
  const buried = (p) => w.terrain && p.y < w.terrainHeight(p.x, p.z) - 0.7 && !(C?.inBox(p.x, p.z) && (C.under(p.x, p.y + 1, p.z) || C.under(p.x, p.y + 0.4, p.z) || C.carve(p.x, p.y + 1, p.z) < 0)) && !w.isUnder?.(p.x, p.z, p.y + 0.5);
  const free = (p, tries) => {   // does anybody get 3 m away?
    for (let n = 0; n < tries; n++) {
      const b = new Controller(w, MOVE); b.reset(p, 0); let a = rnd() * 7;
      for (let i = 0; i < 600; i++) { if (i % 25 === 0 && rnd() < 0.6) a = rnd() * 7; b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'sprint', jumpPressed: rnd() < 0.015, jumpHeld: true, dodgePressed: rnd() < 0.01 }, DT); if (Math.hypot(b.pos.x - p.x, b.pos.z - p.z) > 3) return true; }
    }
    return false;
  };
  const out = { fell: [], buried: [], inside: [], stuck: [] }; let n = 0;
  for (let tries = 0; n < bodies && tries < 200000 + bodies * 400; tries++) {
    const p = start(); if (!p || !Number.isFinite(p.y)) continue; p.y += 0.02;
    if (world.blocked(area, p.x, p.y, p.z, { r: 0.3 }) || buried(p) || inside(p)) continue; n++;
    const b = new Controller(w, MOVE); b.gliderOk = rnd() < 0.3; b.reset(p, 0); let a = p.a, gait = 'sprint', turn = 60 + rnd() * 120, under = 0, stuckIn = 0, h = [], last = p;
    const tell = (what) => out[what].push({ at: { ...last }, from: { x: p.x, y: p.y, z: p.z } });
    for (let i = 0; i < seconds * 60; i++) {
      if (i > turn) { turn = i + 20 + rnd() * 120; a += (rnd() - 0.5) * 5; gait = any(['walk', 'run', 'sprint', 'sprint']); }
      b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait, jumpPressed: b.grounded ? rnd() < 0.04 : !b.glide && rnd() < 0.02, jumpHeld: rnd() < 0.9, dodgePressed: rnd() < 0.008 }, DT);
      if (b.events.some((e) => e.type === 'respawn')) { tell('fell'); break; }
      last = { ...b.pos };
      under = buried(b.pos) && !b.climbOut ? under + 1 : 0; if (under === 40 && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) > 0.5) { tell('buried'); break; }
      stuckIn = inside(b.pos) && !b.climbOut ? stuckIn + 1 : 0; if (stuckIn === 12) { tell('inside'); break; }
      if (i % 60) continue;
      h.push(last); const q = h.at(-4);
      if (q && Math.hypot(q.x - last.x, q.z - last.z) < 0.5 && !b.swimming && Math.hypot(last.x - p.x, last.z - p.z) > 1.2) { if (!free(last, 24)) { tell('stuck'); break; } h = []; }   // (somebody put down in a gap nobody can walk into doesn't count)
    }
  }
  return { bodies: n, out };
}

if (import.meta.main ?? process.argv[1]?.endsWith('edges.mjs')) {
  const game = loadGameModules().modules, one = arg('area'), areas = one ? [one] : ['island', 'lootalulu', 'newisland', 'homestead'], cm = (v) => v.toFixed(2);
  const world = await createWorld({ game, startArea: areas[0], keys: areas });
  for (const area of areas) for (const kind of arg('kind') ? [arg('kind')] : KINDS) {
    const { bodies, out } = edges({ game, world, area, kind, bodies: +arg('bodies', 500), seconds: +arg('seconds', 10), seed: +arg('seed', 1) });
    console.log(`${area}, ${kind}: ${bodies} bodies, ` + Object.entries(out).map(([k, l]) => `${k} ${l.length}`).join(', '));
    for (const [k, l] of Object.entries(out)) for (const o of l.slice(0, 12)) console.log(`  ${k} at ${Object.values(o.at).map(cm).join(', ')}, started at ${Object.values(o.from).map(cm).join(', ')}`);
  }
  process.exit(0);
}
