// Geometry-Wars style neon shape swarm that chases the boat.
import { COLORS, neonLineMat, neonFillMat, rand, pick } from './common.js';

export const SIZE_MUL = 1.6;   // overall enemy scale (readability at racing speed)

export const SHAPE_TYPES = {
  //           hp  size speed  dmg  color           score
  diamond:  { hp: 2, size: 1.6, speed: 12, dmg: 6,  color: COLORS.cyan,   weight: 5 },
  pinwheel: { hp: 1, size: 1.5, speed: 6,  dmg: 5,  color: COLORS.purple, weight: 4 },
  square:   { hp: 3, size: 1.5, speed: 10, dmg: 6,  color: 0x5b6bff,      weight: 2 },
  mini:     { hp: 1, size: 0.8, speed: 15, dmg: 4,  color: 0x5b6bff,      weight: 0 },
  pinkX:    { hp: 2, size: 1.6, speed: 9,  dmg: 6,  color: 0xff3fd2,      weight: 5 },   // pink X-diamond, splits in two
  pinkMini: { hp: 1, size: 0.9, speed: 14, dmg: 4,  color: 0xff3fd2,      weight: 0 },
  weaver:   { hp: 2, size: 1.5, speed: 11, dmg: 6,  color: COLORS.green,  weight: 4 },   // green nested cubes, dodges your aim
  dart:     { hp: 1, size: 1.4, speed: 20, dmg: 6,  color: COLORS.orange, weight: 3 },
  hex:      { hp: 8, size: 3.0, speed: 5,  dmg: 12, color: COLORS.yellow, weight: 1 },
};

/** Diamond (cube turned 45°) with an X across front and back faces — 3D take on the pink GW enemy. */
function pinkXGeo(THREE) {
  const h = 0.7, v = [[-h,-h,-h],[h,-h,-h],[h,h,-h],[-h,h,-h],[-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h]];
  const e = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7],[0,2],[1,3],[4,6],[5,7]];
  const p = []; for (const [a, b] of e) p.push(...v[a], ...v[b]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.rotateZ(Math.PI / 4); return g;
}

function pinwheelGeo(THREE) {
  const p = [];
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, b = a + Math.PI / 2;
    const tip = [Math.cos(a), Math.sin(a)], side = [Math.cos(b) * 0.55 + Math.cos(a) * 0.45, Math.sin(b) * 0.55 + Math.sin(a) * 0.45];
    p.push(0, 0, 0, tip[0], tip[1], 0, tip[0], tip[1], 0, side[0], side[1], 0, side[0], side[1], 0, 0, 0, 0);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
}

export class Swarm {
  constructor(ctx) {
    this.ctx = ctx; const THREE = ctx.THREE;
    this.shapes = []; this.pool = {}; this.kills = 0;
    this.spawnT = 3; this.elapsed = 0;
    this.maxAlive = ctx.opts.swarm?.maxAlive ?? 60;
    this.geos = {
      diamond: (() => { const g = new THREE.OctahedronGeometry(1); g.scale(0.75, 1.3, 0.75); return g; })(),
      square: new THREE.BoxGeometry(1.3, 1.3, 1.3),
      mini: new THREE.BoxGeometry(1.3, 1.3, 1.3),
      pinkX: (() => { const g = new THREE.BoxGeometry(1.4, 1.4, 1.4); g.rotateZ(Math.PI / 4); return g; })(),
      pinkMini: (() => { const g = new THREE.BoxGeometry(1.4, 1.4, 1.4); g.rotateZ(Math.PI / 4); return g; })(),
      weaver: new THREE.BoxGeometry(1.5, 1.5, 1.5),
      dart: (() => { const g = new THREE.ConeGeometry(0.6, 2, 3); g.rotateX(Math.PI / 2); return g; })(),
      hex: (() => { const g = new THREE.CylinderGeometry(1, 1, 0.45, 6); g.rotateX(Math.PI / 2); return g; })(),
    };
    this.edges = {}; for (const k in this.geos) this.edges[k] = new THREE.EdgesGeometry(this.geos[k]);
    this.edges.pinwheel = pinwheelGeo(THREE);
    this.edges.pinkX = this.edges.pinkMini = pinkXGeo(THREE);
    this.weaverInner = (() => { const g = new THREE.BoxGeometry(0.85, 0.85, 0.85); g.rotateY(Math.PI / 4); g.rotateX(Math.PI / 4); return new THREE.EdgesGeometry(g); })();
    this.mats = {}; this.fills = {};
    for (const k in SHAPE_TYPES) { this.mats[k] = neonLineMat(THREE, SHAPE_TYPES[k].color); this.fills[k] = neonFillMat(THREE, SHAPE_TYPES[k].color, 0.07, 1); }
    this._v = new THREE.Vector3(); this._w = new THREE.Vector3(); this._bp = new THREE.Vector3(); this._bv = new THREE.Vector3(); this._fw = new THREE.Vector3();
  }

  _make(type) {
    const THREE = this.ctx.THREE;
    const grp = new THREE.Group();
    const line = new THREE.LineSegments(this.edges[type], this.mats[type]);
    grp.add(line);
    let inner = null;
    if (type === 'weaver') { inner = new THREE.LineSegments(this.weaverInner, this.mats[type]); grp.add(inner); }
    if (this.geos[type]) { const f = new THREE.Mesh(this.geos[type], this.fills[type]); grp.add(f); }
    else { const f = new THREE.Mesh(new THREE.CircleGeometry(0.9, 4), this.fills[type]); grp.add(f); }
    this.ctx.scene.add(grp);
    const s = { type, obj: grp, line, pos: grp.position, vel: new THREE.Vector3(), hp: 1, radius: 1, alive: false, kind: 'shape', phase: 0, dash: 0, inner, dodge: 0, dodgeCd: 0, dodgeX: 0, dodgeZ: 0 };
    s.hit = (dmg, p, weapon) => this._damage(s, dmg, weapon);
    return s;
  }

  spawn(type, at) {
    const pool = this.pool[type] || (this.pool[type] = []);
    const s = pool.pop() || this._make(type);
    const T = SHAPE_TYPES[type];
    s.alive = true; s.hp = T.hp; s.radius = T.size * 0.9 * SIZE_MUL; s.obj.visible = true;
    s.obj.scale.setScalar(T.size * 0.01); s.grow = 0; s.phase = Math.random() * 10; s.dash = rand(0.5, 1.5);
    s.pos.copy(at); s.vel.set(0, 0, 0);
    this.shapes.push(s); this.ctx.hits.add(s);
    return s;
  }

  _damage(s, dmg, weapon) {
    if (!s.alive || dmg <= 0) return;
    s.hp -= dmg;
    if (s.hp <= 0) this.kill(s, true);
    else this.ctx.shards.burst(s.pos, SHAPE_TYPES[s.type].color, 4, 6);
  }

  kill(s, scored = true) {
    if (s.onKill) return s.onKill(scored);          // snake heads
    if (!s.alive) return;
    s.alive = false; s.obj.visible = false; this.ctx.hits.remove(s);
    const T = SHAPE_TYPES[s.type];
    this.ctx.explode(s.pos, T.color, T.size * SIZE_MUL / 2, this._bv);
    this.ctx.sfx.kill();
    const child = s.type === 'square' ? 'mini' : s.type === 'pinkX' ? 'pinkMini' : null;
    if (child && scored) for (let i = 0; i < 2; i++) { this._w.copy(s.pos); this._w.x += rand(-1.5, 1.5); this._w.z += rand(-1.5, 1.5); this.spawn(child, this._w); }
    if (scored) { this.kills++; this.ctx.hud.kills(this.kills); this.ctx.game.onShapeKilled?.(s.type); }
  }

  /** Spawn one wave in an arc mostly ahead of the boat. */
  _wave() {
    const g = this.ctx.game;
    const lap = g.getLap?.() ?? 1;
    const bp = g.getBoatPosition(this._bp), fw = g.getBoatForward(this._fw);
    const count = Math.min(this.maxAlive - this.shapes.length, Math.round(rand(6, 10) + lap * 2 + this.elapsed / 40));
    if (count <= 0) return;
    // pick formation: cluster, ring, or line
    const form = pick(['cluster', 'cluster', 'arc', 'line']);
    const ahead = rand(70, 120), side = rand(-35, 35);
    const cx = bp.x + fw.x * ahead - fw.z * side, cz = bp.z + fw.z * ahead + fw.x * side;
    const types = Object.keys(SHAPE_TYPES).filter(k => SHAPE_TYPES[k].weight > 0);
    const tw = types.reduce((a, k) => a + SHAPE_TYPES[k].weight, 0);
    for (let i = 0; i < count; i++) {
      let r = Math.random() * tw, type = types[0];
      for (const k of types) { if ((r -= SHAPE_TYPES[k].weight) < 0) { type = k; break; } }
      let x, z;
      if (form === 'cluster') { x = cx + rand(-10, 10); z = cz + rand(-10, 10); }
      else if (form === 'arc') { const a = (i / count - 0.5) * 2.4 + Math.atan2(fw.z, fw.x); x = bp.x + Math.cos(a) * ahead; z = bp.z + Math.sin(a) * ahead; }
      else { const t = (i / count - 0.5) * 60; x = cx - fw.z * t; z = cz + fw.x * t; }
      if (g.isWater && !g.isWater(x, z)) continue;
      this._v.set(x, (g.waveHeight?.(x, z) ?? 0) + 1.5, z);
      this.spawn(type, this._v);
    }
  }

  update(dt, time) {
    const g = this.ctx.game, A = this.ctx.addon;
    const racing = (g.isRacing ? g.isRacing() : true) && (g.shapesEnabled ? g.shapesEnabled() : true);
    const bp = g.getBoatPosition(this._bp), bv = g.getBoatVelocity(this._bv);
    if (racing) {
      this.elapsed += dt;
      if ((this.spawnT -= dt) <= 0) { this._wave(); const lap = g.getLap?.() ?? 1; this.spawnT = Math.max(2.2, rand(5, 7.5) - lap * 0.6 - this.elapsed / 120); }
    }
    const shapes = this.shapes;
    for (let i = shapes.length - 1; i >= 0; i--) {
      const s = shapes[i];
      if (!s.alive) { shapes.splice(i, 1); (this.pool[s.type] || (this.pool[s.type] = [])).push(s); continue; }
      const T = SHAPE_TYPES[s.type];
      s.phase += dt;
      if (s.grow < 1) { s.grow = Math.min(1, s.grow + dt * 2.5); s.obj.scale.setScalar(T.size * SIZE_MUL * s.grow); }
      // desired relative velocity
      const to = this._v.subVectors(bp, s.pos); to.y = 0;
      const dist = to.length() || 1e-3; to.multiplyScalar(1 / dist);
      let sp = T.speed;
      if (s.type === 'pinwheel') { to.x += Math.sin(s.phase * 1.3) * 1.2; to.z += Math.cos(s.phase * 1.1) * 1.2; to.normalize(); }
      if (s.type === 'dart') { s.dash -= dt; sp *= s.dash > 0 ? 0.35 : 2.2; if (s.dash < -0.45) s.dash = rand(0.6, 1.4); }
      if (s.type === 'diamond' || s.type === 'pinkX') { const w = Math.sin(s.phase * (s.type === 'pinkX' ? 2.5 : 4)) * 0.5; to.x += -to.z * w; to.z += to.x * w; }
      let dodgeVx = 0, dodgeVz = 0;
      if (s.type === 'weaver') {
        s.dodgeCd -= dt; s.dodge -= dt;
        const aim = this.ctx.aim;
        if (aim && aim.firing && s.dodgeCd <= 0) {
          const ax = s.pos.x - aim.origin.x, ay = s.pos.y - aim.origin.y, az = s.pos.z - aim.origin.z, ad = Math.hypot(ax, ay, az);
          if (ad < 130 && (ax * aim.dir.x + ay * aim.dir.y + az * aim.dir.z) / ad > 0.995) {   // within ~6° of the crosshair
            const side = Math.random() < 0.5 ? -1 : 1, px = -aim.dir.z, pz = aim.dir.x, pl = Math.hypot(px, pz) || 1;
            s.dodgeX = px / pl * side; s.dodgeZ = pz / pl * side; s.dodge = 0.32; s.dodgeCd = 0.9;
          }
        }
        if (s.dodge > 0) { dodgeVx = s.dodgeX * 26; dodgeVz = s.dodgeZ * 26; }
        if (s.inner) { s.inner.rotation.y -= dt * 4; s.inner.rotation.x += dt * 2.5; }
      }
      // shapes keep pace with the boat (like the synth bombs) then close in
      const follow = dist < 160 ? 1 : 0.6;
      const tx = bv.x * follow + to.x * sp + dodgeVx, tz = bv.z * follow + to.z * sp + dodgeVz;
      const k = 1 - Math.exp(-(s.dodge > 0 ? 12 : 3) * dt);
      s.vel.x += (tx - s.vel.x) * k; s.vel.z += (tz - s.vel.z) * k;
      // separation (cheap)
      for (let j = i - 1; j >= Math.max(0, i - 12); j--) {
        const o = shapes[j]; if (!o.alive) continue;
        const dx = s.pos.x - o.pos.x, dz = s.pos.z - o.pos.z, d2 = dx * dx + dz * dz, rr = (s.radius + o.radius) * 1.1;
        if (d2 < rr * rr && d2 > 1e-4) { const d = Math.sqrt(d2), push = (rr - d) * 3; s.vel.x += dx / d * push; s.vel.z += dz / d * push; }
      }
      s.pos.x += s.vel.x * dt; s.pos.z += s.vel.z * dt;
      const wy = (g.waveHeight?.(s.pos.x, s.pos.z) ?? 0) + 1.6 + T.size * SIZE_MUL * 0.5;
      s.pos.y += (wy + Math.sin(s.phase * 3) * 0.25 - s.pos.y) * Math.min(1, dt * 6);
      // spin / orient
      if (s.type === 'pinwheel') { s.obj.lookAt(this.ctx.camera.position); s.line.rotation.z += dt * 6; }
      else if (s.type === 'dart') { this._w.copy(s.pos).add(to); s.obj.lookAt(this._w.x, s.pos.y, this._w.z); }
      else { s.obj.rotation.y += dt * (s.type === 'hex' ? 0.8 : s.type === 'pinkX' || s.type === 'pinkMini' ? 3.2 : 2.2); s.obj.rotation.x = s.type === 'square' || s.type === 'mini' || s.type === 'weaver' ? s.obj.rotation.y * 0.7 : 0; }
      // despawn when far behind
      if (dist > 260) { this._despawn(s); continue; }
      // contact with boat
      const hitR = s.radius + (g.boatRadius ?? 2.6);
      if (dist < hitR && Math.abs(s.pos.y - bp.y) < 4) {
        A.damageBoat(T.dmg, 'shape', s.pos);
        this.kill(s, false);
      }
    }
  }

  nearest(p, maxDist, exclude) {
    let best = null, bd = maxDist * maxDist;
    const all = this.ctx.snakes ? this.shapes.concat(this.ctx.snakes.heads()) : this.shapes;
    for (const s of all) { if (!s.alive || (exclude && exclude.has(s))) continue; const d = s.pos.distanceToSquared(p); if (d < bd) { bd = d; best = s; } }
    return best;
  }
  _despawn(s) { s.alive = false; s.obj.visible = false; this.ctx.hits.remove(s); }
  clear() { for (const s of this.shapes) this._despawn(s); }
}
