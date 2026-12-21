import { CONFIG } from '../config.js';

/**
 * Rapid-fire machine gun with a heat gauge. Holding the trigger builds heat and spread;
 * at 100% it locks until it cools to `overheatRecover`.
 * Pure logic so the same class can run on a server for multiplayer.
 */
export class MachineGun {
  constructor(cfg = CONFIG.weapons.machineGun) {
    this.cfg = cfg;
    this.name = 'MACHINE GUN';
    this.heat = 0;
    this.overheated = false;
    this._cool = 0;
    this.barrel = 0;
  }

  get spread() {
    const c = this.cfg;
    return c.spread + (c.spreadHot - c.spread) * this.heat * this.heat;
  }

  /** Returns how many rounds leave the barrel this frame. */
  update(dt, trigger) {
    const c = this.cfg;
    let shots = 0;
    this._cool = Math.max(0, this._cool - dt);
    if (this.overheated) {
      if (this.heat <= c.overheatRecover) this.overheated = false;
    }
    if (trigger && !this.overheated) {
      while (this._cool <= 0 && !this.overheated) {
        shots++;
        this._cool += 1 / c.rate;
        this.heat = Math.min(1, this.heat + c.heatPerShot);
        if (this.heat >= 1) this.overheated = true;
      }
    } else {
      this.heat = Math.max(0, this.heat - c.coolRate * dt * (this.overheated ? 0.8 : 1));
    }
    if (!trigger) this._cool = Math.max(this._cool, 0);
    return shots;
  }
}
