// Monster Wake add-on pack: Geometry Wars swarm, co-op power-ups, ghost orcas, Venice skyline.
//
//   import { installAddons } from './addons/index.js';
//   const addon = installAddons(gameAdapter, { venice: true });
//   // every frame:  addon.update(dt, time, aim)
//
// See INTEGRATION.md for the adapter and the four hook points in the existing code.
import { HitRegistry, Shards, Rings, Sfx, AddonHud, Glass, Flashes } from './common.js';
import { Swarm } from './swarm.js';
import { Snakes } from './snakes.js';
import { GunnerWeapons, WEAPONS } from './weapons.js';
import { PowerUps, AttackDolphins, DRIVER_POWERUPS } from './powerups.js';
import { GhostOrcas } from './orcas.js';
import { addVeniceSkyline, VENICE_CREDIT } from './venice.js';

export { VENICE_CREDIT };

/**
 * game adapter (required unless marked optional):
 *   THREE, scene, camera
 *   getBoatPosition(out) / getBoatVelocity(out) / getBoatForward(out)   -> fill & return Vector3 (forward is unit, flat)
 *   applyDamage(amount, source, fromPos)   -> the game's normal hull-damage path (spawn shield etc.)
 *   waveHeight(x, z)        optional, CPU Gerstner mirror (default 0)
 *   isWater(x, z)           optional, false on land / sandbars (spawns are skipped there)
 *   isRacing()              optional, spawns only while true (e.g. after the start line)
 *   getLap()                optional, difficulty scaling
 *   isMuted()               optional
 *   shake(amount)           optional camera shake
 *   summonDolphins()        optional, the existing dolphin escort (MW.summonDolphins)
 *   boatRadius              optional, default 2.6
 *   onShapeKilled/onPowerUp/onOrcaKilled/onOrcaDodged/onSpeedBoost/onGunnerRecoil   optional callbacks
 */
export function installAddons(game, opts = {}) {
  const THREE = game.THREE;
  const ctx = { THREE, scene: game.scene, camera: game.camera, game, opts };
  ctx.hits = new HitRegistry(THREE);
  ctx.shards = new Shards(THREE, game.scene);
  ctx.rings = new Rings(THREE, game.scene);
  ctx.sfx = new Sfx(game.isMuted);
  ctx.hud = new AddonHud(opts.hudParent || document.body);
  ctx.glass = new Glass(THREE, game.scene); ctx.glass.waveHeight = game.waveHeight || null;
  ctx.flashes = new Flashes(THREE, game.scene);
  ctx.aim = null;
  /** Geometry-Wars kill: glowing firework + shattered neon glass + centre flash. size ~1 small, 2-3 big. */
  ctx.explode = (p, color, size = 1, inherit = null) => {
    ctx.shards.firework(p, color, Math.round(36 * size), 16 + 6 * size, inherit);
    ctx.shards.firework(p, 0xffffff, Math.round(8 * size), 10 + 4 * size, inherit);
    ctx.glass.shatter(p, color, Math.round(12 + 8 * size), 9 + 3 * size, 1.0 * size, inherit);
    ctx.flashes.flash(p, color, 3 + 2.5 * size, 0.18 + 0.06 * size);
  };

  const addon = {
    ctx,
    enabled: true,
    /** Route ALL hull damage through here so the shield works. Returns damage actually dealt. */
    damageBoat(amount, source = 'other', fromPos = null) {
      if (ctx.powerups.shielded) {
        if (fromPos) ctx.shards.burst(fromPos, 0x3fa9ff, 10, 8);
        return 0;
      }
      game.applyDamage(amount, source, fromPos);
      return amount;
    },
    /** Use as a filter inside the game's own damage function (bombs, collisions) instead, if easier. */
    filterDamage(amount) { return ctx.powerups.shielded ? 0 : amount; },
    get shielded() { return ctx.powerups.shielded; },
    get speedMultiplier() { return ctx.powerups.speedMultiplier; },
    /** True while the gunner holds a power-up weapon -> skip the default machine gun this frame. */
    get overridesGun() { return ctx.weapons.active; },
    get gunnerWeapon() { return ctx.weapons.type; },
    /** Default machine-gun tracers call this per segment step: returns true if something was hit. */
    hitSegment(a, b, dmg = 1.5, weapon = 'mg') { return !!ctx.hits.hitSegment(a, b, dmg, weapon); },
    hitSphere(p, r, dmg, weapon = 'other') { return ctx.hits.sphere(p, r, dmg, weapon); },

    update(dt, time, aim) {
      if (!addon.enabled) return;
      dt = Math.min(dt, 0.1);
      ctx.aim = aim || null;
      if (game.shapesEnabled && !game.shapesEnabled() && (ctx.swarm.shapes.length || ctx.snakes.list.some((x) => x.alive))) { ctx.swarm.clear(); ctx.snakes.clear(); }
      ctx.swarm.update(dt, time);
      ctx.snakes.update(dt, time);
      ctx.powerups.update(dt, time);
      ctx.weapons.update(dt, aim);
      ctx.dolphins.update(dt);
      ctx.orcas.update(dt, time);
      ctx.shards.update(dt);
      ctx.glass.update(dt);
      ctx.flashes.update(dt);
      ctx.rings.update(dt);
      ctx.hud.update(dt);
      addon.venice?.update(dt, time, game.getBeat?.() ?? 0);
    },
    /** Call on race restart / respawn-to-start. */
    reset() {
      ctx.swarm.clear(); ctx.snakes.clear(); ctx.powerups.clear(); ctx.orcas.clear();
      for (const k in ctx.powerups.effects) { ctx.powerups.effects[k] = 0; ctx.hud.chip('drv-' + k, '', '', '', 0); }
      ctx.dolphins.time = 0;
      ctx.weapons.timeLeft = 0; ctx.swarm.kills = 0; ctx.hud.kills(0);
    },

    // --- debug / tuning (exposed as MW.addon) ----------------------------------
    giveGunner(type) { ctx.weapons.give(type); ctx.hud.callout(`DEBUG: ${WEAPONS[type].name}`, WEAPONS[type].color); },
    giveDriver(type) { ctx.powerups.grantDriver(type); },
    spawnPickup(type) { ctx.powerups.spawnPickup(type); },
    spawnTarget(type) { ctx.powerups.spawnTarget(type); },
    spawnOrca(side) { return ctx.orcas.spawn(side); },
    spawnWave() { ctx.swarm._wave(); },
    spawnShape(type, ahead = 40) { const p = game.getBoatPosition(new THREE.Vector3()), f = game.getBoatForward(new THREE.Vector3()); return ctx.swarm.spawn(type, p.addScaledVector(f, ahead).setY(p.y + 2)); },
    spawnSnake(ahead = 60) { return ctx.snakes.spawn(ahead); },
    WEAPONS, DRIVER_POWERUPS,
  };
  ctx.addon = addon;
  ctx.swarm = new Swarm(ctx);
  ctx.snakes = new Snakes(ctx);
  ctx.weapons = new GunnerWeapons(ctx);
  ctx.powerups = new PowerUps(ctx);
  ctx.dolphins = new AttackDolphins(ctx);
  ctx.orcas = new GhostOrcas(ctx);

  if (opts.venice !== false) {
    addVeniceSkyline(ctx, typeof opts.venice === 'object' ? opts.venice : {})
      .then(v => { addon.venice = v; })
      .catch(e => console.warn('[addon] Venice skyline failed to load:', e));
  }
  return addon;
}
