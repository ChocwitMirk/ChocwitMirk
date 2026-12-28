// What moves you in the game other than your own feet, for bodies without a screen (wander.mjs): the main script's own functions for
// springy mushrooms, holes, ladders, stairs and doors, the levels of the old mainland, Levitate, mine carts, riding turtles and mounts.
// They are cut out of the page and run as they stand, so a change there is walked here too.
//
//   const M = pageMoves({ game, world, area, now, rnd });   world: createWorld()'s; now(): seconds
//   M.ctrl = a Controller; M.reset();        whose body it is from here on
//   M.step(input, dt)                        one step of the page's clock; M.frame(dt) what it does once a picture
//   M.can()                                  { name: function } what this body could do where it stands
//   M.busy()                                 'turtle', 'cart', 'levitating' or '' while something carries it
//   M.spots                                  [{ x, y, z, kind }] where there is something to do

import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import { GAME_PAGE } from '../shared/game-modules.mjs';

let page = null;
const source = () => (page ??= fs.readFileSync(GAME_PAGE, 'utf8'));
/** a function of the main script, or a `const NAME = ...;` on one line */
function cut(name) {
  const P = source();
  let at = P.indexOf(`\nfunction ${name}(`);
  if (at > 0) { const line = P.indexOf('\n', at + 1), first = P.slice(at, line); return /\}\s*(\/\/.*)?$/.test(first) ? first : P.slice(at, P.indexOf('\n}\n', at) + 2); }
  at = P.indexOf(`\nconst ${name} = `);
  if (at < 0) throw new Error(`The page has no ${name} any more: change tools/page-moves.mjs`);
  return P.slice(at, P.indexOf('\n', at + 1)).replace('\nconst ', '\nvar ');
}
const PARTS = ['updateBouncers', 'wayOpen', 'fitWay', 'fitFloor', 'placeCaveWays', 'waySpot', 'travelWay', 'nearWay', 'updateCaveWays', 'DOOR', 'placeDoorways', 'doorAhead', 'passDoor', 'updateDoorways',
  'levelWay', 'floorSpot', 'changeFloor', 'LEV', 'NO_LEDGE', 'levRoom', 'findLedge', 'startLevitate', 'endLevitate', 'levStep',
  'CART', 'cartAt', 'cartDir', 'cartPlace', 'cartContext', 'cartStart', 'cartEnd', 'cartStep',
  'TURTLE', 'turtleYaw', 'turtleRest', 'waterPath', 'pathAt', 'turnTo', 'turtleStart', 'standOnShell', 'turtleStep', 'turtleRelease', 'safeSpawn', 'MOUNT', 'mountStart', 'mountEnd', 'mountCheck'];
const SHELL = 0.42;                      // how high the shell stands over the water, for each size of the fairy turtle: its model isn't loaded here
const code = () => PARTS.map(cut).join('\n') + `
const mountDef = (c) => c.def, mountSaddle = () => ({ lift: 0, back: 0 });
var tride = null, cartRide = null, lev = null, mount = null, caveWays = [], doorways = [], cartTracks = [], wasUnder = false;
function shellTop(rec) { return { lx: 0, ly: ${SHELL} * (rec.f.ride.scale || 4), lz: 0 }; }
function turtleGoesHome(rec) { rec.busy = rec.swimming = false; rec.home(); }
function cartsHere() { return cartTracks; }
this.api = { get tride() { return tride; }, get cart() { return cartRide; }, get lev() { return lev; }, get mount() { return mount; }, get ways() { return caveWays; }, get doors() { return doorways; },
  carts(l) { cartTracks = l; }, clearMount() { mount = null; }, clear() { tride = cartRide = lev = mount = null; DOOR.at = 0; for (const w of caveWays) { w.cool = 0; w.left = undefined; } } };`;

export function pageMoves({ game, world, area, now, rnd = Math.random }) {
  const A = world.get(area), w = A.world, meta = A.meta || {}, { MOVE } = game['app/sim/config.js'], zones = game['app/game/zones.js'], { CAVE_WAYS, makeLandmark, makeShaft } = game['app/view/landmarks.js'];
  const nothing = () => {}, quiet = new Proxy(nothing, { get: () => quiet, apply: () => undefined });
  /** Creatures.blocked for a pet (app/view/creatures.js): a step, a drop, a wall or deep water */
  const petCant = (x, z, y) => { const h = w.surfaceAt(x, z, y + 0.4).h; return !(Math.abs(h - y) <= 0.3) || !!world.blocked(area, x, h, z, { r: 0.35 }) || w.isDeepWater(x, z, h); };
  const c = vm.createContext({
    THREE, MOVE, CAVE_WAYS, makeLandmark, makeShaft, mouthAt: game['app/view/library-objects.js'].mouthAt, alignHole: game['app/sim/shovel.js'].alignHole, wayOut: game['app/sim/levels.js'].wayOut, SAFE_ZONES: zones.SAFE_ZONES,
    findStandSpot: zones.findStandSpot, world: w, areaKey: area, areaGroup: new THREE.Group(), automap: {}, ctrl: null, prev: null, rig: {}, health: { dead: false, hp: 100, max: 100 }, magic: { cd: {} }, sneak: {}, seat: null, voyage: null,
    creatures: { list: [], poof: nothing, blocked: petCant }, hero: { clips: { Chair_Sit_Idle_M: {} }, playPreview: nothing, preview: null }, catchNet: {}, carry: {}, corpses: {}, blockState: {}, combat: {}, sfx: quiet, rideFrom: nothing, seenTip: () => true, darkTip: () => '', petTitle: () => 'Pet', pvp: { wanted: () => false }, hud: quiet, sfxAt: nothing, spellFx: quiet, runeFx: quiet, startFerry: nothing, warnDeadly: nothing, mapMeta: () => meta,
    performance: { now: () => now() * 1000 }, setTimeout: (fn) => fn(),
    _bS: new THREE.Matrix4(), _bM: new THREE.Matrix4(),
  });
  vm.runInContext(code(), c); vm.runInContext('Math', c).random = rnd;
  // (mushrooms carry their pictures on the page)
  for (const b of w.bouncers || []) { b.ims ||= []; b.t ??= -1; }
  c.placeCaveWays(); c.placeDoorways();
  c.api.carts((meta.cartTracks || []).map((t) => {
    const pts = t.pts.map((p) => new THREE.Vector3(...p)), cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const tr = { name: t.name, pts, cum, len: cum.at(-1), lift: t.lift, home: 0.6, cart: new THREE.Object3D() }; c.cartPlace(tr, tr.home); return tr;
  }));
  const by = new Map(); for (const f of meta.ferries || []) by.set(f.link, [...(by.get(f.link) || []), f]);
  const turtles = [...by.values()].filter((p) => p.length === 2 && p[0].ride).flatMap(([a, b]) => [[a, b], [b, a]]).map(([f, to]) => {
    const rest = c.turtleRest(f), root = new THREE.Object3D(), y0 = f.ride.y ?? -0.9, rec = { f, root, y0, t: 0, home() { root.position.set(rest.x, y0, rest.z); root.rotation.y = f.facing + Math.PI / 2; } };
    c.areaGroup.add(root); rec.home(); return { f, to, rec };
  });

  const M = {
    turtles, spots: [], api: c.api,
    get ctrl() { return c.ctrl; }, set ctrl(b) { c.ctrl = b; },
    reset() { c.api.clear(); for (const t of c.cartTracks) c.cartPlace(t, t.home); for (const t of turtles) { t.rec.busy = false; t.rec.home(); } },
    /** climbs on a pet standing at p that runs `speed` times as fast; off again: Dodge */
    mount(p, speed) { const pet = { ...p, pet: true, petRec: {}, radius: 0.5, def: { name: 'Pet', speed } }; c.creatures.list = [pet]; c.mountStart(pet); return !!c.api.mount; },
    dismount() { c.mountEnd(); },
    petCant, get speed() { return c.api.mount ? c.api.mount.c.def.speed : 1; },
    busy: () => (c.api.tride ? 'turtle' : c.api.cart ? 'cart' : c.api.lev ? 'levitating' : ''),
    step(input, dt) {
      const e = { jump: input.jumpPressed, dodge: input.dodgePressed }; c.prev = c.ctrl.snapshot();
      for (const t of turtles) t.rec.t += dt;
      if (c.api.tride) c.turtleStep(dt, input.moveX, input.moveZ, e);
      else if (c.api.cart) c.cartStep(dt, input.moveX, input.moveZ, e);
      else if (c.api.lev) c.levStep(dt, e.jump);
      else c.ctrl.step(input, dt);
    },
    frame(dt) { if (c.api.mount) c.mountCheck(); const R = c.api.mount; if (R) { const P = c.ctrl.pos; Object.assign(R.c, { x: P.x, y: P.y, z: P.z, yaw: c.ctrl.facing }); R.last = { ...P }; } c.updateBouncers(dt); if (!M.busy()) { c.updateCaveWays(); c.updateDoorways(); } },
    can() {
      const P = c.ctrl.pos, out = {}, busy = M.busy(); if (busy) return out;
      const lw = c.levelWay(P); if (lw) out.ladder = lw.run;
      const n = c.nearWay(P); if (n && n.w.b) out[n.top ? 'down a hole' : 'up a hole'] = () => c.travelWay(n.w, n.top);
      if (c.ctrl.grounded && !c.ctrl.swimming) out.levitate = () => c.startLevitate();
      const cart = c.cartContext(P); if (cart) out.cart = cart.run;
      for (const t of turtles) if (Math.hypot(P.x - t.f.x, P.z - t.f.z) < 3.4 && Math.abs(P.y - t.f.y) < 2.5) out.turtle = () => c.turtleStart(t.rec, t.f, t.to);
      return out;
    },
  };
  const spot = (kind, x, y, z) => M.spots.push({ kind, x, y, z });
  for (const b of w.bouncers || []) spot('mushroom', b.x, b.top, b.z);
  for (const q of c.api.ways) { spot('hole', q.a.x, q.a.y, q.a.z); if (q.b) spot('hole', q.b.x, q.b.y, q.b.z); }
  for (const d of c.api.doors) spot('door', d.x, d.y, d.z);
  for (const t of A.levels?.trans || []) if (t.type === 'use-up' || t.type === 'use-down') spot('ladder', t.x, t.y, t.zz);
  for (const t of meta.cartTracks || []) { spot('cart', t.pts[0][0], t.pts[0][1], t.pts[0][2]); }
  for (const t of turtles) spot('turtle', t.f.x, t.f.y, t.f.z);
  return M;
}
