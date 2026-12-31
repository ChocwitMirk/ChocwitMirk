// Rave Wave – Hydro Havoc adapter: connects the add-on pack (swarm, snakes, power-ups, ghost orcas,
// Venice skyline) to the game's boat, turret, course and render loop. Called once from main.js.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { installAddons } from './index.js';
import { VENICE_GLB } from './veniceData.js';

export function installRaveWaveAddons({ scene, camera, boat, turret, course, waves, terrain, audio, chase, summonDolphins, getTime, isGunView, shapesEnabled }) {
  const ph = () => boat.physics;
  const game = {
    THREE, scene, camera,
    getBoatPosition: o => o.set(ph().x, ph().y, ph().z),
    getBoatVelocity: o => o.set(ph().vx, ph().vy || 0, ph().vz),
    getBoatForward: o => o.set(Math.sin(ph().yaw), 0, Math.cos(ph().yaw)),
    applyDamage: (a, src) => ph().damage(a, src),
    waveHeight: (x, z) => Math.max(waves.heightAt(x, z, getTime()), terrain.heightAt(x, z)),   // the course also crosses land
    isWater: (x, z) => terrain.heightAt(x, z) < -1.2,
    isRacing: () => course.started && !ph().dead,
    getLap: () => Math.max(1, course.lap),
    isMuted: () => !!audio.muted,
    shake: a => chase.addShake(a * 0.6),
    summonDolphins: () => { try { summonDolphins(); } catch { /* escort is optional */ } },
    getBeat: () => audio.beat || 0,
    isFirstPerson: () => !!isGunView(),
    boatRadius: 1.4,
    shapesEnabled: shapesEnabled || (() => true),
  };
  const addon = installAddons(game, {
    venice: CONFIG.city ? false : {
      url: VENICE_GLB,
      placements: [
        { x: 60, z: -880, rotY: 0, scale: 1.1, y: -3 },              // across the lagoon ahead of the start
        { x: -900, z: -120, rotY: Math.PI / 2, scale: 1.0, y: -3 },  // west shore
      ],
    },
  });
  const a = new THREE.Vector3(), b = new THREE.Vector3(), origin = new THREE.Vector3();
  const aim = { origin, dir: turret.aimDir, firing: false };
  let wasStarted = false;
  /** Tracer rounds (default machine gun) hit shapes, snakes, orcas and power-up targets. */
  addon.hitXYZ = (x0, y0, z0, x1, y1, z1, dmg) => !!addon.ctx.hits.hitSegment(a.set(x0, y0, z0), b.set(x1, y1, z1), dmg, 'mg', 0.5);
  /** Once per rendered frame, after boat / turret / bombs have updated. */
  addon.frame = (dt, time) => {
    wasStarted = course.started;
    origin.copy(turret.pivot).addScaledVector(turret.aimDir, 1.5);
    aim.firing = turret.firing;
    addon.update(dt, time, aim);
  };
  return addon;
}
