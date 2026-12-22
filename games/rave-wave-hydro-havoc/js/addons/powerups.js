// Co-op power-up loop:
//  • DRIVER runs over floating pickups  -> gives the GUNNER a weapon (heavy MG / laser / EMP)
//  • GUNNER shoots targets on the course sides -> gives the DRIVER an effect (speed / shield / dolphins)
import { COLORS, rand, iconTexture, neonLineMat, neonFillMat } from './common.js';
import { WEAPONS } from './weapons.js';

export const DRIVER_POWERUPS = {
  speed:   { name: 'SPEED BOOST', glyph: '»',  color: '#fff23a', hex: COLORS.yellow, duration: 8,  mult: 1.35 },
  shield:  { name: 'SHIELD',      glyph: '⬢',  color: '#3fa9ff', hex: COLORS.blue,   duration: 10 },
  dolphin: { name: 'DOLPHIN POD', glyph: '🐬', color: '#27f7ff', hex: COLORS.cyan,   duration: 12 },
};

const PICKUP_EVERY = [9, 13], PICKUP_MAX = 2, PICKUP_RADIUS = 5.5;
const TARGET_EVERY = [7, 11], TARGET_MAX = 3, TARGET_HP = 2;

export class PowerUps {
  constructor(ctx) {
    this.ctx = ctx; const THREE = ctx.THREE;
    this.pickups = []; this.targets = [];
    this.pickT = 4; this.targT = 6;
    this.effects = { speed: 0, shield: 0, dolphin: 0 };
    this.icons = {};
    for (const k in WEAPONS) this.icons[k] = iconTexture(THREE, WEAPONS[k].glyph, WEAPONS[k].color);
    for (const k in DRIVER_POWERUPS) this.icons[k] = iconTexture(THREE, DRIVER_POWERUPS[k].glyph, DRIVER_POWERUPS[k].color);
    this.octEdges = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.6));
    this.torus = new THREE.TorusGeometry(2.8, 0.12, 6, 32);
    this.torusEdges = new THREE.EdgesGeometry(new THREE.TorusGeometry(2.8, 0.25, 4, 16));
    this.pole = new THREE.CylinderGeometry(0.12, 0.2, 1, 6); this.pole.translate(0, 0.5, 0);
    // shield bubble
    const sg = new THREE.IcosahedronGeometry(1, 2);
    this.shield = new THREE.Group();
    this.shieldFill = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: COLORS.blue, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    this.shieldLines = new THREE.LineSegments(new THREE.EdgesGeometry(sg), neonLineMat(THREE, 0x7fd0ff, 0.55));
    this.shield.add(this.shieldFill, this.shieldLines); this.shield.visible = false;
    ctx.scene.add(this.shield);
    this._bp = new THREE.Vector3(); this._bv = new THREE.Vector3(); this._fw = new THREE.Vector3(); this._v = new THREE.Vector3();
  }

  get speedMultiplier() { return this.effects.speed > 0 ? DRIVER_POWERUPS.speed.mult : 1; }
  get shielded() { return this.effects.shield > 0; }

  // --- spawning --------------------------------------------------------------
  _spot(ahead, lateral) {
    const g = this.ctx.game, bp = g.getBoatPosition(this._bp), fw = g.getBoatForward(this._fw);
    for (let tries = 0; tries < 6; tries++) {
      const a = ahead + rand(-10, 10), l = lateral * (tries < 3 ? 1 : 0.6);
      const x = bp.x + fw.x * a - fw.z * l, z = bp.z + fw.z * a + fw.x * l;
      if (!g.isWater || g.isWater(x, z)) return this._v.set(x, 0, z);
    }
    return null;
  }
  _pickType(table, exclude) {
    const keys = Object.keys(table).filter(k => k !== exclude);
    return keys[(Math.random() * keys.length) | 0];
  }

  spawnPickup(type) {
    const THREE = this.ctx.THREE;
    type = type || this._pickType(WEAPONS, this.ctx.weapons.type);
    const p = this._spot(rand(90, 140), rand(-12, 12)); if (!p) return;
    const W = WEAPONS[type];
    const grp = new THREE.Group();
    const oct = new THREE.LineSegments(this.octEdges, neonLineMat(THREE, W.hex));
    const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.icons[type], transparent: true, depthWrite: false, toneMapped: false }));
    icon.scale.setScalar(3.2); icon.position.y = 3.6;
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.6, 40), neonFillMat(THREE, W.hex, 0.6)); ring.rotation.x = -Math.PI / 2; ring.position.y = -1.2;
    grp.add(oct, icon, ring); grp.position.copy(p);
    this.ctx.scene.add(grp);
    this.pickups.push({ type, grp, oct, ring, pos: grp.position, life: 35, t: Math.random() * 6 });
  }

  spawnTarget(type) {
    const THREE = this.ctx.THREE;
    type = type || this._pickType(DRIVER_POWERUPS, null);
    const side = Math.random() < 0.5 ? -1 : 1;
    const p = this._spot(rand(80, 130), side * rand(20, 32)); if (!p) return;
    const D = DRIVER_POWERUPS[type];
    const grp = new THREE.Group();
    const pole = new THREE.Mesh(this.pole, new THREE.MeshBasicMaterial({ color: 0x2a1450 }));
    pole.scale.y = 6;
    const head = new THREE.Group(); head.position.y = 8.5;
    head.add(new THREE.LineSegments(this.torusEdges, neonLineMat(THREE, D.hex)));
    head.add(new THREE.Mesh(this.torus, new THREE.MeshBasicMaterial({ color: D.hex, toneMapped: false })));
    head.add(new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), neonFillMat(THREE, D.hex, 0.22)));
    const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.icons[type], transparent: true, depthWrite: false, toneMapped: false }));
    icon.scale.setScalar(4.6); head.add(icon);
    grp.add(pole, head); grp.position.copy(p);
    this.ctx.scene.add(grp);
    const worldHead = new THREE.Vector3();
    const t = { type, grp, head, pos: worldHead, radius: 3.2, hp: TARGET_HP, alive: true, kind: 'target', life: 40, t: Math.random() * 6, flash: 0 };
    t.hit = (dmg) => {
      if (!t.alive || dmg <= 0) return;
      t.hp -= dmg; t.flash = 0.12;
      if (t.hp <= 0) this._shootTarget(t);
    };
    this.targets.push(t); this.ctx.hits.add(t);
  }

  // --- granting --------------------------------------------------------------
  _collectPickup(pk) {
    this.ctx.weapons.give(pk.type);
    const W = WEAPONS[pk.type];
    this.ctx.hud.callout(`DRIVER ▸ GUNNER: ${W.name}!`, W.color);
    this.ctx.shards.burst(pk.pos, W.hex, 40, 14); this.ctx.rings.spawn(pk.pos, W.hex, 2, 12, 0.6);
    this.ctx.sfx.pickup();
    this.ctx.game.onPowerUp?.('gunner', pk.type);
  }
  _shootTarget(t) {
    t.alive = false; this.ctx.hits.remove(t);
    const D = DRIVER_POWERUPS[t.type];
    this.ctx.shards.burst(t.pos, D.hex, 60, 20); this.ctx.rings.spawn(t.pos, D.hex, 1, 14, 0.6, { sphere: true });
    this.ctx.sfx.pickup();
    this.grantDriver(t.type);
    this._removeObj(t.grp);
  }
  grantDriver(type) {
    const D = DRIVER_POWERUPS[type];
    this.effects[type] = D.duration;
    this.ctx.hud.callout(`GUNNER ▸ DRIVER: ${D.name}!`, D.color);
    if (type === 'shield') this.ctx.sfx.shield();
    if (type === 'dolphin') { this.ctx.dolphins.start(D.duration); this.ctx.game.summonDolphins?.(); }
    if (type === 'speed') this.ctx.game.onSpeedBoost?.(D.duration);
    this.ctx.game.onPowerUp?.('driver', type);
  }
  _removeObj(o) {
    this.ctx.scene.remove(o);
    o.traverse(c => { if (c.material && c.material.dispose && !c.material.map) c.material.dispose(); });
  }

  // --- per frame -------------------------------------------------------------
  update(dt, time) {
    const g = this.ctx.game, racing = g.isRacing ? g.isRacing() : true;
    const bp = g.getBoatPosition(this._bp), fw = g.getBoatForward(this._fw);
    if (racing) {
      if ((this.pickT -= dt) <= 0) { if (this.pickups.length < PICKUP_MAX) this.spawnPickup(); this.pickT = rand(...PICKUP_EVERY); }
      if ((this.targT -= dt) <= 0) { if (this.targets.length < TARGET_MAX) this.spawnTarget(); this.targT = rand(...TARGET_EVERY); }
    }
    // pickups: bob, spin, collect, expire
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.t += dt; pk.life -= dt;
      const wy = g.waveHeight?.(pk.pos.x, pk.pos.z) ?? 0;
      pk.pos.y = wy + 2.2 + Math.sin(pk.t * 2.5) * 0.4;
      pk.oct.rotation.y += dt * 2; pk.oct.rotation.x = Math.sin(pk.t) * 0.4;
      pk.ring.scale.setScalar(1 + Math.sin(pk.t * 5) * 0.08);
      const dx = pk.pos.x - bp.x, dz = pk.pos.z - bp.z;
      const behind = dx * fw.x + dz * fw.z < -40;
      if (dx * dx + dz * dz < PICKUP_RADIUS * PICKUP_RADIUS) { this._collectPickup(pk); this._removeObj(pk.grp); this.pickups.splice(i, 1); continue; }
      if (pk.life <= 0 || behind) { this._removeObj(pk.grp); this.pickups.splice(i, 1); }
    }
    // targets
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      if (!t.alive) { this.targets.splice(i, 1); continue; }
      t.t += dt; t.life -= dt;
      const wy = g.waveHeight?.(t.grp.position.x, t.grp.position.z) ?? 0;
      t.grp.position.y = wy - 0.5 + Math.sin(t.t * 1.6) * 0.3;
      t.head.rotation.y += dt * 1.2;
      t.head.scale.setScalar(t.flash > 0 ? 1.18 : 1); t.flash -= dt;
      t.head.getWorldPosition(t.pos);
      const dx = t.pos.x - bp.x, dz = t.pos.z - bp.z;
      if (t.life <= 0 || dx * fw.x + dz * fw.z < -50) { t.alive = false; this.ctx.hits.remove(t); this._removeObj(t.grp); this.targets.splice(i, 1); }
    }
    // driver effects
    for (const k in this.effects) {
      if (this.effects[k] > 0) {
        this.effects[k] = Math.max(0, this.effects[k] - dt);
        const D = DRIVER_POWERUPS[k];
        this.ctx.hud.chip('drv-' + k, `${D.name}  ${Math.ceil(this.effects[k])}s`, 'DRIVER', D.color, this.effects[k] / D.duration);
        if (this.effects[k] === 0) this.ctx.hud.chip('drv-' + k, '', '', '', 0);
      }
    }
    // shield bubble
    const sh = this.effects.shield;
    this.shield.visible = sh > 0 && (sh > 2 || Math.sin(time * 30) > 0);
    if (this.shield.visible) {
      this.shield.position.copy(bp); this.shield.position.y += 0.8;
      this.shield.rotation.y = Math.atan2(fw.x, fw.z);
      this.shield.scale.set(3.6, 2.4, 5.6);
      this.shieldLines.rotation.y += dt * 0.6;
      const fp = !!this.ctx.game.isFirstPerson?.();          // camera is inside the bubble in gunner view
      this.shieldLines.visible = !fp;
      this.shieldFill.material.opacity = (fp ? 0.05 : 0.12) + Math.sin(time * 8) * (fp ? 0.02 : 0.04);
    }
  }

  clear() {
    for (const pk of this.pickups) this._removeObj(pk.grp);
    for (const t of this.targets) { this.ctx.hits.remove(t); this._removeObj(t.grp); }
    this.pickups.length = this.targets.length = 0;
  }
}

// ---------------------------------------------------------------------------
// Attack dolphins: swim beside the boat and leap out of the water onto shapes.
// ---------------------------------------------------------------------------
export class AttackDolphins {
  constructor(ctx, count = 4) {
    this.ctx = ctx; const THREE = ctx.THREE;
    this.time = 0; this.list = [];
    const body = new THREE.SphereGeometry(1, 12, 8); body.scale(0.42, 0.45, 1.35);
    const snout = new THREE.ConeGeometry(0.16, 0.7, 6); snout.rotateX(Math.PI / 2); snout.translate(0, -0.08, 1.55);
    const fin = new THREE.ConeGeometry(0.25, 0.7, 4); fin.scale(0.3, 1, 1); fin.translate(0, 0.65, -0.1); fin.rotateX(-0.35);
    const fluke = new THREE.BoxGeometry(1.3, 0.06, 0.4); fluke.translate(0, 0, -1.55);
    const fillMat = new THREE.MeshBasicMaterial({ color: 0x1f6dff, transparent: true, opacity: 0.85, toneMapped: false });
    const lineMat = neonLineMat(THREE, COLORS.cyan);
    for (let i = 0; i < count; i++) {
      const g = new THREE.Group();
      for (const geo of [body, snout, fin, fluke]) { g.add(new THREE.Mesh(geo, fillMat)); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), lineMat)); }
      g.scale.setScalar(1.3); g.visible = false; ctx.scene.add(g);
      const side = i % 2 ? 1 : -1;
      this.list.push({ g, pos: g.position, state: 'off', side: side * (5 + (i >> 1) * 3.5), back: -2 - (i >> 1) * 4,
        cd: rand(0.2, 0.8), s: 0, dur: 0.7, start: new THREE.Vector3(), end: new THREE.Vector3(), prev: new THREE.Vector3(), target: null, phase: Math.random() * 6 });
    }
    this.claimed = new Set();
    this._bp = new THREE.Vector3(); this._bv = new THREE.Vector3(); this._fw = new THREE.Vector3(); this._v = new THREE.Vector3();
  }
  start(duration) {
    this.time = duration;
    const bp = this.ctx.game.getBoatPosition(this._bp);
    for (const d of this.list) if (d.state === 'off') { d.state = 'swim'; d.g.visible = true; d.pos.copy(bp); d.pos.y -= 3; }
  }
  update(dt) {
    if (this.time <= 0 && this.list.every(d => d.state === 'off')) return;
    this.time -= dt;
    const g = this.ctx.game, bp = g.getBoatPosition(this._bp), bv = g.getBoatVelocity(this._bv), fw = g.getBoatForward(this._fw);
    for (const d of this.list) {
      if (d.state === 'off') continue;
      d.prev.copy(d.pos); d.phase += dt;
      if (d.state === 'swim' || d.state === 'dive') {
        const tx = bp.x + fw.x * d.back - fw.z * d.side, tz = bp.z + fw.z * d.back + fw.x * d.side;
        const wy = g.waveHeight?.(tx, tz) ?? 0;
        const k = 1 - Math.exp(-6 * dt);
        d.pos.x += (tx - d.pos.x) * k + bv.x * dt * (1 - k); d.pos.z += (tz - d.pos.z) * k + bv.z * dt * (1 - k);
        const hop = d.state === 'dive' ? -2.5 : Math.max(-0.6, Math.sin(d.phase * 3.2) * 1.4);
        d.pos.y += (wy + hop - d.pos.y) * Math.min(1, dt * 5);
        if (d.state === 'dive' && (d.cd -= dt) <= 0) d.state = this.time > 0 ? 'swim' : 'off';
        if (d.state === 'off') { d.g.visible = false; continue; }
        if (d.state === 'swim' && this.time > 0 && (d.cd -= dt) <= 0) {
          const tgt = this.ctx.swarm.nearest(d.pos, 45, this.claimed);
          if (tgt) {
            d.target = tgt; this.claimed.add(tgt); d.state = 'leap'; d.s = 0;
            d.start.copy(d.pos); d.end.copy(tgt.pos);
            d.dur = Math.min(1.0, Math.max(0.5, d.pos.distanceTo(tgt.pos) / 32));
            this.ctx.rings.spawn(d.pos, COLORS.cyan, 0.5, 4, 0.5, { y: (g.waveHeight?.(d.pos.x, d.pos.z) ?? 0) + 0.1 });
            this.ctx.sfx.dolphin();
          } else d.cd = 0.3;
        }
        if (this.time <= 0 && d.state === 'swim') { d.state = 'dive'; d.cd = 0.8; }
      } else if (d.state === 'leap') {
        d.s += dt / d.dur;
        d.start.addScaledVector(bv, dt);              // launch point travels with the boat
        if (d.target && d.target.alive) d.end.copy(d.target.pos);
        const s = Math.min(1, d.s), apex = 3 + d.start.distanceTo(d.end) * 0.12;
        d.pos.lerpVectors(d.start, d.end, s); d.pos.y += apex * 4 * s * (1 - s);
        if (d.s >= 1) {
          if (d.target && d.target.alive) this.ctx.swarm.kill(d.target, true);
          this.ctx.hits.sphere(d.end, 3.5, 99, 'dolphin', e => e.kind === 'shape');
          this.ctx.shards.burst(d.end, COLORS.cyan, 18, 10);
          this.ctx.rings.spawn(d.end, 0xffffff, 0.5, 6, 0.6, { y: (g.waveHeight?.(d.end.x, d.end.z) ?? 0) + 0.1 });
          this.ctx.sfx.splash();
          this.claimed.delete(d.target); d.target = null;
          d.state = 'dive'; d.cd = rand(0.35, 0.7);
        }
      }
      // face the direction of travel
      this._v.subVectors(d.pos, d.prev);
      if (this._v.lengthSq() > 1e-6) { this._v.add(d.pos); d.g.lookAt(this._v); }
    }
  }
}
