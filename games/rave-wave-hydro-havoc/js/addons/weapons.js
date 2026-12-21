// Gunner power-up weapons (granted when the DRIVER runs over a pickup):
//   heavy  – heavy fast machine gun (hitscan, high rate, high damage)
//   laser  – continuous piercing beam
//   emp    – hold to charge, release to fire an EMP orb that detonates in a shockwave
import { COLORS, rand } from './common.js';

export const WEAPONS = {
  heavy: { name: 'HEAVY MG',  glyph: 'HMG', color: '#ff9a1f', hex: COLORS.orange, duration: 18 },
  laser: { name: 'LASER',     glyph: 'LZR', color: '#ff3fb4', hex: COLORS.pink,   duration: 14 },
  emp:   { name: 'EMP CANNON',glyph: 'EMP', color: '#27f7ff', hex: COLORS.cyan,   duration: 20 },
};

const HEAVY = { rate: 22, dmg: 2.2, range: 230, spread: 0.012 };
const LASER = { dps: 30, range: 170 };
const EMP   = { chargeTime: 1.1, speed: 110, range: 150, r0: 8, r1: 30, dmg0: 6, dmg1: 40 };

export class GunnerWeapons {
  constructor(ctx) {
    this.ctx = ctx; const THREE = ctx.THREE;
    this.type = null; this.timeLeft = 0; this.cool = 0; this.charge = 0; this.wasFiring = false; this.barrel = 0;
    // heavy tracers: pooled thin boxes
    const tg = new THREE.BoxGeometry(0.16, 0.16, 1); tg.translate(0, 0, 0.5);
    const tm = new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.tracers = [];
    for (let i = 0; i < 32; i++) { const m = new THREE.Mesh(tg, tm); m.visible = false; m.frustumCulled = false; ctx.scene.add(m); this.tracers.push({ m, t: 0 }); }
    this.ti = 0;
    // laser beam: core + glow cylinders
    const bg = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true); bg.rotateX(Math.PI / 2); bg.translate(0, 0, 0.5);
    this.beam = new THREE.Group();
    this.beamCore = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.beamGlow = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: COLORS.pink, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.beamCore.scale.set(0.05, 0.05, 1); this.beamGlow.scale.set(0.16, 0.16, 1);
    this.beam.add(this.beamCore, this.beamGlow); this.beam.visible = false; this.beam.frustumCulled = false;
    this.beamCore.frustumCulled = this.beamGlow.frustumCulled = false;
    ctx.scene.add(this.beam);
    // EMP orbs
    const og = new THREE.IcosahedronGeometry(1, 1);
    this.orbGeo = og; this.orbEdges = new THREE.EdgesGeometry(og);
    this.orbs = [];
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3(); this._d = new THREE.Vector3(); this._p = new THREE.Vector3();
  }

  get active() { return !!this.type; }

  give(type) {
    this.type = type; this.timeLeft = WEAPONS[type].duration; this.charge = 0; this.cool = 0;
  }

  _expire() { this.type = null; this.beam.visible = false; this.charge = 0; this.ctx.hud.emp(0); }

  /** aim = { origin: Vector3, dir: Vector3 (normalized), firing: bool } */
  update(dt, aim) {
    this._updateTracers(dt); this._updateOrbs(dt);
    const hud = this.ctx.hud;
    if (!this.type) { this.beam.visible = false; return; }
    this.timeLeft -= dt;
    const W = WEAPONS[this.type];
    hud.chip('gunweapon', `${W.name}  ${Math.ceil(Math.max(0, this.timeLeft))}s`, 'GUNNER WEAPON', W.color, this.timeLeft / W.duration);
    if (this.timeLeft <= 0) { hud.chip('gunweapon', '', '', '', 0); this._expire(); return; }
    if (!aim) return;
    const firing = !!aim.firing;
    if (this.type === 'heavy') this._heavy(dt, aim, firing);
    else this.beam.visible = false;
    if (this.type === 'laser') this._laser(dt, aim, firing);
    if (this.type === 'emp') this._emp(dt, aim, firing);
    this.wasFiring = firing;
  }

  _heavy(dt, aim, firing) {
    this.cool -= dt;
    if (!firing) return;
    while (this.cool <= 0) {
      this.cool += 1 / HEAVY.rate;
      const d = this._d.copy(aim.dir);
      d.x += rand(-HEAVY.spread, HEAVY.spread); d.y += rand(-HEAVY.spread, HEAVY.spread); d.z += rand(-HEAVY.spread, HEAVY.spread); d.normalize();
      const a = this._a.copy(aim.origin), b = this._b.copy(a).addScaledVector(d, HEAVY.range);
      const hit = this.ctx.hits.hitSegment(a, b, HEAVY.dmg, 'heavy', 0.6);
      const len = hit ? HEAVY.range * hit.t : HEAVY.range;
      if (hit) this.ctx.shards.burst(this._p.copy(a).addScaledVector(d, len), COLORS.orange, 3, 8);
      this._tracer(a, d, len);
      this.ctx.sfx.heavy();
      this.ctx.game.onGunnerRecoil?.(0.35);
    }
  }
  _tracer(a, d, len) {
    const t = this.tracers[this.ti++ % this.tracers.length];
    t.m.visible = true; t.m.position.copy(a); t.len = len; t.t = 0; t.dir = (t.dir || a.clone()).copy(d);
    this._p.copy(a).add(d); t.m.lookAt(this._p);
  }
  _updateTracers(dt) {
    for (const t of this.tracers) {
      if (!t.m.visible) continue;
      t.t += dt;
      const f = t.t / 0.07;
      if (f >= 1) { t.m.visible = false; continue; }
      // a short bright streak that travels down the line of fire
      const seg = Math.min(14, t.len);
      t.m.position.addScaledVector(t.dir, (t.len - seg) * dt / 0.07);
      t.m.scale.set(1, 1, seg);
    }
  }

  _laser(dt, aim, firing) {
    if (!firing) { this.beam.visible = false; return; }
    const a = this._a.copy(aim.origin), b = this._b.copy(a).addScaledVector(aim.dir, LASER.range);
    const n = this.ctx.hits.pierceSegment(a, b, LASER.dps * dt, 'laser', 0.8);
    this.beam.visible = true; this.beam.position.copy(a).addScaledVector(aim.dir, 3); this.beam.lookAt(b);
    const flick = 0.85 + Math.random() * 0.3;
    this.beamCore.scale.set(0.05 * flick, 0.05 * flick, LASER.range - 3);
    this.beamGlow.scale.set(0.16 * flick, 0.16 * flick, LASER.range - 3);
    if (n && Math.random() < 0.5) this.ctx.shards.burst(this._p.copy(a).addScaledVector(aim.dir, rand(10, 60)), COLORS.pink, 2, 6);
    this.ctx.sfx.laser();
  }

  _emp(dt, aim, firing) {
    if (firing) {
      this.charge = Math.min(1, this.charge + dt / EMP.chargeTime);
      this.ctx.hud.emp(this.charge); this.ctx.sfx.charge(this.charge);
    } else if (this.wasFiring && this.charge > 0.12) {
      this._launch(aim, this.charge); this.charge = 0; this.ctx.hud.emp(0);
    } else { this.charge = 0; this.ctx.hud.emp(0); }
  }
  _launch(aim, charge) {
    const THREE = this.ctx.THREE;
    let o = this.orbs.find(o => !o.alive);
    if (!o) {
      const g = new THREE.Group();
      g.add(new THREE.LineSegments(this.orbEdges, new THREE.LineBasicMaterial({ color: COLORS.cyan, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
      g.add(new THREE.Mesh(this.orbGeo, new THREE.MeshBasicMaterial({ color: 0x9fffff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
      this.ctx.scene.add(g); o = { g, pos: g.position, vel: new THREE.Vector3(), alive: false }; this.orbs.push(o);
    }
    o.alive = true; o.g.visible = true; o.charge = charge; o.dist = 0;
    o.pos.copy(aim.origin); o.vel.copy(aim.dir).multiplyScalar(EMP.speed);
    const bv = this.ctx.game.getBoatVelocity(this._p); o.vel.add(bv);
    o.g.scale.setScalar(0.5 + charge * 0.9);
    this.ctx.sfx.tone('empfire', { type: 'square', f0: 300, f1: 1500, dur: 0.18, vol: 0.25 });
  }
  _updateOrbs(dt) {
    for (const o of this.orbs) {
      if (!o.alive) continue;
      const a = this._a.copy(o.pos);
      o.pos.addScaledVector(o.vel, dt); o.dist += EMP.speed * dt;
      o.g.rotation.x += dt * 7; o.g.rotation.y += dt * 5;
      const hit = this.ctx.hits.hitSegment(a, o.pos, 0, 'emp-probe', 0.8 + o.charge);
      const wy = this.ctx.game.waveHeight?.(o.pos.x, o.pos.z) ?? 0;
      if (hit || o.dist > EMP.range || o.pos.y < wy) this._detonate(o);
    }
  }
  _detonate(o) {
    o.alive = false; o.g.visible = false;
    const c = o.charge, r = EMP.r0 + (EMP.r1 - EMP.r0) * c, dmg = EMP.dmg0 + (EMP.dmg1 - EMP.dmg0) * c;
    this.ctx.hits.sphere(o.pos, r, dmg, 'emp');
    this.ctx.rings.spawn(o.pos, COLORS.cyan, 1, r, 0.55);
    this.ctx.rings.spawn(o.pos, 0xffffff, 1, r * 0.7, 0.35, { sphere: true });
    const wy = this.ctx.game.waveHeight?.(o.pos.x, o.pos.z) ?? 0;
    this.ctx.rings.spawn(o.pos, COLORS.cyan, 2, r * 1.2, 0.9, { y: wy + 0.15 });
    this.ctx.shards.burst(o.pos, COLORS.cyan, 50 + c * 60, 18 + c * 22);
    this.ctx.sfx.emp(); this.ctx.game.shake?.(0.25 + c * 0.5);
  }
}
