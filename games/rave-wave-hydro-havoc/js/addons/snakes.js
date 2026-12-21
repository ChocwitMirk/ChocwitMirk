// 3D Geometry Wars snakes: a glowing blue-white head trailing a long chain of gold arrow
// segments. They slither toward the boat and arc up out of the water and back under like sea
// serpents. Only the HEAD can be killed; touching the body hurts. Killing the head sets off
// fireworks down the whole chain.
import { rand } from './common.js';

const SNAKE = {
  every: [11, 17], firstDelay: 12, max: 4,
  segments: 20, spacing: 1.7, speed: 15, hp: 4,
  headColor: 0x8fa2ff, bodyColor: 0xffa21f,
  headDmg: 8, bodyDmg: 5, hitCooldown: 0.6,
};

export class Snakes {
  constructor(ctx) {
    this.ctx = ctx; const THREE = ctx.THREE;
    this.list = []; this.timer = ctx.opts.snakes?.firstDelay ?? SNAKE.firstDelay;
    // head: shield/crescent shape like the GW snake head (open cup), made 3D with a few rings
    const hp = [], N = 14;
    for (let ring = 0; ring < 3; ring++) {
      const z = (ring - 1) * 0.35, r = 0.95 - Math.abs(ring - 1) * 0.25;
      for (let i = 0; i < N; i++) {
        const a0 = -Math.PI * 0.8 + (i / N) * Math.PI * 1.6, a1 = -Math.PI * 0.8 + ((i + 1) / N) * Math.PI * 1.6;
        hp.push(Math.sin(a0) * r, -Math.cos(a0) * r, z, Math.sin(a1) * r, -Math.cos(a1) * r, z);
      }
    }
    // cross-ribs + mouth bar
    for (const a of [-2.5, -1.2, 0, 1.2, 2.5]) hp.push(Math.sin(a) * 0.7, -Math.cos(a) * 0.7, -0.35, Math.sin(a) * 0.7, -Math.cos(a) * 0.7, 0.35);
    this.headGeo = new THREE.BufferGeometry(); this.headGeo.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
    this.headGeo.rotateX(-Math.PI / 2);   // cup opens forward (+Z)
    // body segment: flat arrowhead pointing forward (+Z) with a 3D keel
    const bp = [0, 0, 0.7, -0.55, 0, -0.4, -0.55, 0, -0.4, 0, 0, -0.1, 0, 0, -0.1, 0.55, 0, -0.4, 0.55, 0, -0.4, 0, 0, 0.7,
                0, 0, 0.7, 0, 0.35, -0.3, 0, 0.35, -0.3, 0, 0, -0.1];
    this.segGeo = new THREE.BufferGeometry(); this.segGeo.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
    const lm = (c) => new THREE.LineBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.headMat = lm(SNAKE.headColor); this.segMat = lm(SNAKE.bodyColor);
    this.headMat.color.multiplyScalar(2.6); this.segMat.color.multiplyScalar(2.6);
    this.headFill = new THREE.MeshBasicMaterial({ color: SNAKE.headColor, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    this.headFillGeo = new THREE.SphereGeometry(0.75, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); this.headFillGeo.rotateX(-Math.PI / 2);
    this._bp = new THREE.Vector3(); this._bv = new THREE.Vector3(); this._fw = new THREE.Vector3(); this._v = new THREE.Vector3();
  }

  heads() { return this.list.filter(s => s.alive).map(s => s.head); }

  _make() {
    const THREE = this.ctx.THREE, scene = this.ctx.scene;
    const headObj = new THREE.Group();
    headObj.add(new THREE.LineSegments(this.headGeo, this.headMat), new THREE.Mesh(this.headFillGeo, this.headFill));
    headObj.scale.setScalar(2.2); scene.add(headObj);
    const segs = [];
    for (let i = 0; i < SNAKE.segments; i++) {
      const o = new THREE.LineSegments(this.segGeo, this.segMat);
      o.scale.setScalar(2.0 - (i / SNAKE.segments) * 0.8); scene.add(o);
      segs.push({ obj: o, pos: o.position, popped: false });
    }
    const sn = { headObj, segs, alive: false, heading: 0, phase: 0, hitCd: 0, dying: -1 };
    sn.head = { pos: headObj.position, radius: 1.5, alive: false, kind: 'shape', type: 'snake', hp: SNAKE.hp };
    sn.head.hit = (dmg) => {
      if (!sn.head.alive || dmg <= 0) return;
      sn.head.hp -= dmg;
      this.ctx.shards.burst(sn.head.pos, SNAKE.headColor, 5, 7);
      if (sn.head.hp <= 0) this.kill(sn, true);
    };
    sn.head.onKill = (scored) => this.kill(sn, scored);
    return sn;
  }

  spawn(ahead = rand(90, 130)) {
    if (this.list.filter(s => s.alive || s.dying >= 0).length >= SNAKE.max) return null;
    const g = this.ctx.game, bp = g.getBoatPosition(this._bp), fw = g.getBoatForward(this._fw);
    const side = rand(-40, 40);
    const x = bp.x + fw.x * ahead - fw.z * side, z = bp.z + fw.z * ahead + fw.x * side;
    if (g.isWater && !g.isWater(x, z)) return null;
    let sn = this.list.find(s => !s.alive && s.dying < 0);
    if (!sn) { sn = this._make(); this.list.push(sn); }
    sn.alive = true; sn.dying = -1; sn.phase = Math.random() * 10; sn.hitCd = 0;
    sn.head.alive = true; sn.head.hp = SNAKE.hp;
    sn.heading = Math.atan2(bp.x - x, bp.z - z);
    const y = (g.waveHeight?.(x, z) ?? 0) - 1;
    sn.headObj.position.set(x, y, z); sn.headObj.visible = true;
    // lay the body out behind the head, coiled under the water so it "surfaces"
    sn.segs.forEach((sg, i) => { sg.pos.set(x - Math.sin(sn.heading) * SNAKE.spacing * (i + 1), y - 2, z - Math.cos(sn.heading) * SNAKE.spacing * (i + 1)); sg.obj.visible = true; sg.popped = false; });
    this.ctx.hits.add(sn.head);
    this.ctx.rings.spawn(sn.headObj.position, SNAKE.headColor, 1, 8, 0.7, { y: y + 1.1 });
    return sn;
  }

  kill(sn, scored = true) {
    if (!sn.alive) return;
    sn.alive = false; sn.head.alive = false; this.ctx.hits.remove(sn.head);
    if (!scored) { this._hide(sn); return; }
    this.ctx.explode(sn.head.pos, SNAKE.headColor, 1.8, this.ctx.game.getBoatVelocity(this._bv));
    this.ctx.sfx.boom();
    sn.headObj.visible = false;
    sn.dying = 0;                      // body pops one segment at a time
    const sw = this.ctx.swarm; sw.kills++; this.ctx.hud.kills(sw.kills); this.ctx.game.onShapeKilled?.('snake');
  }
  _hide(sn) { sn.headObj.visible = false; sn.dying = -1; for (const sg of sn.segs) sg.obj.visible = false; }

  update(dt, time) {
    const g = this.ctx.game, racing = (g.isRacing ? g.isRacing() : true) && (g.shapesEnabled ? g.shapesEnabled() : true);
    if (racing && (this.timer -= dt) <= 0) { this.spawn(); this.timer = rand(...SNAKE.every); }
    const bp = g.getBoatPosition(this._bp), bv = g.getBoatVelocity(this._bv);
    const bR = g.boatRadius ?? 2.6;
    for (const sn of this.list) {
      if (sn.dying >= 0) {                                  // chain-reaction fireworks down the body
        sn.dying += dt;
        const n = Math.min(sn.segs.length, Math.floor(sn.dying / 0.045));
        for (let i = 0; i < n; i++) {
          const sg = sn.segs[i]; if (sg.popped) continue;
          sg.popped = true; sg.obj.visible = false;
          this.ctx.explode(sg.pos, SNAKE.bodyColor, 0.55, bv);
          if (i % 4 === 0) this.ctx.sfx.kill();
        }
        if (n >= sn.segs.length) sn.dying = -1;
        continue;
      }
      if (!sn.alive) continue;
      sn.phase += dt; sn.hitCd -= dt;
      const h = sn.headObj.position;
      // steer toward the boat with a slither
      const want = Math.atan2(bp.x - h.x, bp.z - h.z) + Math.sin(sn.phase * 2.6) * 0.9;
      let d = ((want - sn.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      sn.heading += Math.max(-2.4 * dt, Math.min(2.4 * dt, d));
      const dx = Math.sin(sn.heading), dz = Math.cos(sn.heading);
      const dist = Math.hypot(bp.x - h.x, bp.z - h.z);
      h.x += (bv.x + dx * SNAKE.speed) * dt; h.z += (bv.z + dz * SNAKE.speed) * dt;
      // serpent arcs: rises out of the water and dives back under
      const wy = g.waveHeight?.(h.x, h.z) ?? 0;
      h.y += (wy + 1.4 + Math.sin(sn.phase * 1.7) * 2.2 - h.y) * Math.min(1, dt * 4);
      this._v.set(h.x + dx, h.y, h.z + dz); sn.headObj.lookAt(this._v);
      // follow-the-leader body
      let prev = h;
      for (const sg of sn.segs) {
        const p = sg.pos;
        this._v.subVectors(p, prev); const l = this._v.length() || 1e-3;
        if (l > SNAKE.spacing) p.copy(prev).addScaledVector(this._v, SNAKE.spacing / l);
        sg.obj.lookAt(prev);
        if (sn.hitCd <= 0 && Math.abs(p.y - bp.y) < 3 && Math.hypot(p.x - bp.x, p.z - bp.z) < bR + 0.8) {
          this.ctx.addon.damageBoat(SNAKE.bodyDmg, 'snake', p); sn.hitCd = SNAKE.hitCooldown;
          this.ctx.shards.burst(p, SNAKE.bodyColor, 10, 8);
        }
        prev = p;
      }
      // head ram
      if (dist < bR + 1.5 && Math.abs(h.y - bp.y) < 3 && sn.hitCd <= 0) {
        this.ctx.addon.damageBoat(SNAKE.headDmg, 'snake', h); sn.hitCd = SNAKE.hitCooldown;
      }
      if (dist > 280) { sn.alive = false; sn.head.alive = false; this.ctx.hits.remove(sn.head); this._hide(sn); }
    }
  }
  clear() { for (const sn of this.list) { sn.alive = false; sn.head.alive = false; this.ctx.hits.remove(sn.head); this._hide(sn); } }
}
