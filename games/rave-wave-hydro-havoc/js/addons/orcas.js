// Giant ghost killer whales: a glow rises beside the boat, then the orca leaps from the side,
// jaws open, and tries to land on (eat) the boat. The gunner can blast it out of the air.
import { COLORS, rand } from './common.js';

const ORCA = {
  firstDelay: 20, every: [13, 21], length: 15,
  telegraph: 1.7, leapTime: 1.35, apex: 13, lateral: [17, 25],   // close in: the river is narrow
  biteRadius: 7.5, biteDamage: 45, hp: 24,
};

function ghostMaterial(THREE, color, inner = 0.12, rim = 2.2) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uInner: { value: inner }, uRim: { value: rim }, uFade: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uInner, uRim, uFade, uTime;
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float rim = pow(f, 2.2) * uRim;
        float scan = 0.75 + 0.25 * sin(vW.y * 3.0 - uTime * 6.0);   // spectral scanlines
        vec3 c = uColor * (uInner + rim) * scan;
        gl_FragColor = vec4(c, clamp((uInner + rim) * uFade, 0.0, 1.0) * uFade); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  });
}

function buildOrca(THREE) {
  const root = new THREE.Group();
  const body = ghostMaterial(THREE, 0x7ff6ff, 0.10, 2.4);
  const patch = ghostMaterial(THREE, 0xffffff, 0.55, 1.6);   // the white eye/belly patches glow brighter
  const add = (geo, mat, parent = root) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  // local space: +Z is forward (nose), length ~1 (scaled later)
  const torso = new THREE.SphereGeometry(1, 24, 16); torso.scale(0.17, 0.17, 0.5);
  add(torso, body);
  const tail = new THREE.ConeGeometry(0.12, 0.42, 16); tail.rotateX(-Math.PI / 2); tail.translate(0, 0.01, -0.6);
  add(tail, body);
  const fluke = new THREE.SphereGeometry(1, 12, 6); fluke.scale(0.22, 0.012, 0.07); fluke.translate(0, 0.02, -0.82);
  add(fluke, body);
  const dorsal = new THREE.ConeGeometry(0.06, 0.32, 8); dorsal.scale(0.35, 1, 1); dorsal.rotateX(-0.45); dorsal.translate(0, 0.26, -0.02);
  add(dorsal, body);
  for (const s of [-1, 1]) {
    const pec = new THREE.SphereGeometry(1, 10, 6); pec.scale(0.12, 0.015, 0.06); pec.rotateY(s * 0.6); pec.translate(s * 0.2, -0.1, 0.18);
    add(pec, body);
    const eye = new THREE.SphereGeometry(1, 10, 6); eye.scale(0.012, 0.03, 0.07); eye.translate(s * 0.13, 0.06, 0.32);
    add(eye, patch);
  }
  const belly = new THREE.SphereGeometry(1, 16, 8); belly.scale(0.12, 0.06, 0.38); belly.translate(0, -0.11, 0.08);
  add(belly, patch);
  // jaw: upper head + hinged lower jaw with teeth
  const upper = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); upper.scale(0.14, 0.12, 0.2); upper.translate(0, 0.0, 0.42);
  add(upper, body);
  const jawPivot = new THREE.Group(); jawPivot.position.set(0, -0.02, 0.3); root.add(jawPivot);
  const lower = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); lower.scale(0.13, 0.09, 0.2); lower.translate(0, 0, 0.12);
  add(lower, body, jawPivot);
  const toothGeo = new THREE.ConeGeometry(0.008, 0.04, 4);
  const toothMat = ghostMaterial(THREE, 0xffffff, 0.9, 1);
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 2.2;
    const tu = new THREE.Mesh(toothGeo, toothMat); tu.position.set(Math.sin(a) * 0.12, -0.01, 0.42 + Math.cos(a) * 0.17); tu.rotation.x = Math.PI; root.add(tu);
    const tl = new THREE.Mesh(toothGeo, toothMat); tl.position.set(Math.sin(a) * 0.11, 0.01, 0.12 + Math.cos(a) * 0.17); jawPivot.add(tl);
  }
  const mats = [body, patch, toothMat];
  return { root, jaw: jawPivot, mats };
}

export class GhostOrcas {
  constructor(ctx) {
    this.ctx = ctx; const THREE = ctx.THREE;
    this.timer = ctx.opts.orcas?.firstDelay ?? ORCA.firstDelay;
    this.list = [];
    // underwater glow used for the telegraph
    this.glowGeo = new THREE.CircleGeometry(1, 40); this.glowGeo.rotateX(-Math.PI / 2);
    this._bp = new THREE.Vector3(); this._bv = new THREE.Vector3(); this._fw = new THREE.Vector3(); this._v = new THREE.Vector3(); this._w = new THREE.Vector3();
  }

  _get() {
    let o = this.list.find(o => o.state === 'off');
    if (o) return o;
    const THREE = this.ctx.THREE;
    const m = buildOrca(THREE);
    m.root.scale.setScalar(ORCA.length); m.root.visible = false;
    this.ctx.scene.add(m.root);
    const glow = new THREE.Mesh(this.glowGeo, new THREE.MeshBasicMaterial({ color: 0x5ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    glow.visible = false; this.ctx.scene.add(glow);
    o = { ...m, glow, state: 'off', t: 0, pos: m.root.position, launch: new THREE.Vector3(), land: new THREE.Vector3(), prev: new THREE.Vector3(),
          side: 1, lateral: 35, along: 10, hp: ORCA.hp, radius: 4.5, alive: false, kind: 'orca', bitten: false, hitPos: new THREE.Vector3() };
    o.hit = (dmg, p) => this._damage(o, dmg);
    this.list.push(o);
    return o;
  }

  /** Start an orca attack from the given side (-1 left, 1 right; random if omitted). */
  spawn(side) {
    const o = this._get();
    o.state = 'telegraph'; o.t = 0; o.hp = ORCA.hp; o.bitten = false;
    o.side = side ?? (Math.random() < 0.5 ? -1 : 1);
    o.lateral = rand(...ORCA.lateral); o.along = rand(0, 18);
    o.glow.visible = true; o.root.visible = true;
    for (const m of o.mats) m.uniforms.uFade.value = 0.25;
    this.ctx.sfx.whale();
    this.ctx.hud.warn(o.side < 0 ? 'l' : 'r');
    return o;
  }

  _damage(o, dmg) {
    if (!o.alive || dmg <= 0) return;
    o.hp -= dmg;
    this.ctx.shards.burst(o.hitPos.copy(o.pos), 0x9ff, 4, 8);
    if (o.hp <= 0) {
      o.alive = false; this.ctx.hits.remove(o);
      this.ctx.shards.burst(o.pos, 0x9ff, 120, 26); this.ctx.shards.burst(o.pos, 0xffffff, 60, 18);
      this.ctx.rings.spawn(o.pos, 0x7ff, 2, 26, 0.8, { sphere: true });
      this.ctx.sfx.boom(); this.ctx.hud.callout('ORCA BANISHED!', '#9ff');
      this.ctx.game.onOrcaKilled?.();
      o.state = 'fade'; o.t = 0;
    }
  }

  _sidePoint(o, out) {
    const g = this.ctx.game, bp = g.getBoatPosition(this._bp), fw = g.getBoatForward(this._fw);
    const l = o.side * o.lateral;
    out.set(bp.x + fw.x * o.along - fw.z * l, 0, bp.z + fw.z * o.along + fw.x * l);
    out.y = g.waveHeight?.(out.x, out.z) ?? 0;
    return out;
  }

  update(dt, time) {
    const g = this.ctx.game, racing = g.isRacing ? g.isRacing() : true;
    if (racing && (this.timer -= dt) <= 0) {
      const busy = this.list.some(o => o.state === 'telegraph' || o.state === 'leap');
      if (!busy) this.spawn();
      this.timer = rand(...ORCA.every);
    }
    let warn = null;
    for (const o of this.list) {
      if (o.state === 'off') continue;
      o.t += dt;
      for (const m of o.mats) m.uniforms.uTime.value = time;
      if (o.state === 'telegraph') {
        // a huge ghostly shape rises under the water, pacing the boat on one side
        const p = this._sidePoint(o, o.launch);
        const f = Math.min(1, o.t / ORCA.telegraph);
        o.pos.set(p.x, p.y - 6 + f * 4, p.z);
        const fw = g.getBoatForward(this._fw); this._v.copy(o.pos).add(fw); o.root.lookAt(this._v);
        o.glow.position.set(p.x, p.y + 0.15, p.z); o.glow.scale.setScalar(4 + f * 6);
        o.glow.material.opacity = (0.15 + f * 0.5) * (0.7 + 0.3 * Math.sin(time * 18));
        for (const m of o.mats) m.uniforms.uFade.value = 0.2 + f * 0.4;
        if (Math.random() < dt * 6) this.ctx.rings.spawn(o.glow.position, 0x7ff, 2, 9 + f * 6, 0.7);
        warn = o.side < 0 ? 'l' : 'r';
        if (o.t >= ORCA.telegraph) this._leap(o);
      } else if (o.state === 'leap') {
        const s = Math.min(1, o.t / ORCA.leapTime);
        o.prev.copy(o.pos);
        o.pos.lerpVectors(o.launch, o.land, s); o.pos.y += ORCA.apex * 4 * s * (1 - s);
        this._v.subVectors(o.pos, o.prev); if (this._v.lengthSq() > 1e-6) { this._v.add(o.pos); o.root.lookAt(this._v); }
        o.jaw.rotation.x = 0.15 + 0.75 * Math.sin(Math.min(1, s * 1.3) * Math.PI * 0.5) * (s < 0.85 ? 1 : (1 - s) / 0.15);
        o.glow.material.opacity = Math.max(0, o.glow.material.opacity - dt * 2);
        warn = o.side < 0 ? 'l' : 'r';
        // anything it lands on gets eaten (shapes too)
        if (s > 0.7) this.ctx.hits.sphere(o.pos, 5, 99, 'orca', e => e.kind === 'shape');
        if (!o.bitten && s > 0.82) {
          const bp = g.getBoatPosition(this._bp);
          // head is ~0.45 * length ahead of the body centre
          this._w.subVectors(o.pos, o.prev).normalize().multiplyScalar(ORCA.length * 0.42).add(o.pos);
          if (this._w.distanceTo(bp) < ORCA.biteRadius || o.pos.distanceTo(bp) < ORCA.biteRadius) {
            o.bitten = true;
            const dealt = this.ctx.addon.damageBoat(ORCA.biteDamage, 'orca', o.pos);
            this.ctx.sfx.chomp(); g.shake?.(1.0);
            this.ctx.hud.callout(dealt ? 'CHOMP!' : 'SHIELD BLOCKED THE BITE!', dealt ? '#ff3355' : '#3fa9ff');
          }
        }
        if (s >= 1) {
          this.ctx.rings.spawn(o.land, 0xffffff, 3, 24, 1.0, { y: (g.waveHeight?.(o.land.x, o.land.z) ?? 0) + 0.1 });
          this.ctx.shards.burst(o.land, 0x9ff, 70, 16); this.ctx.sfx.splash();
          if (!o.bitten) this.ctx.game.onOrcaDodged?.();
          o.alive = false; this.ctx.hits.remove(o);
          o.state = 'dive'; o.t = 0;
          this._v.subVectors(o.land, o.launch); this._v.y = 0; o.diveDir = (o.diveDir || o.land.clone()).copy(this._v.normalize());
        }
      } else if (o.state === 'dive') {
        o.pos.addScaledVector(o.diveDir, 18 * dt); o.pos.y -= 9 * dt;
        this._v.copy(o.pos).addScaledVector(o.diveDir, 1); this._v.y -= 0.6; o.root.lookAt(this._v);
        o.jaw.rotation.x *= 0.9;
        for (const m of o.mats) m.uniforms.uFade.value = Math.max(0, 1 - o.t / 1.2);
        if (o.t > 1.2) this._off(o);
      } else if (o.state === 'fade') {
        for (const m of o.mats) m.uniforms.uFade.value = Math.max(0, 1 - o.t / 0.4);
        o.root.scale.setScalar(ORCA.length * (1 + o.t * 0.6));
        if (o.t > 0.4) this._off(o);
      }
    }
    this.ctx.hud.warn(warn);
  }

  _leap(o) {
    const g = this.ctx.game, bp = g.getBoatPosition(this._bp), bv = g.getBoatVelocity(this._bv);
    o.state = 'leap'; o.t = 0; o.alive = true; this.ctx.hits.add(o);
    o.launch.copy(o.pos); o.launch.y = g.waveHeight?.(o.pos.x, o.pos.z) ?? 0;
    // aim where the boat will be — dodge by braking or swerving
    o.land.copy(bp).addScaledVector(bv, ORCA.leapTime * 0.92); o.land.y = g.waveHeight?.(o.land.x, o.land.z) ?? 0;
    for (const m of o.mats) m.uniforms.uFade.value = 1;
    this.ctx.rings.spawn(o.launch, 0xffffff, 3, 18, 0.8, { y: o.launch.y + 0.1 });
    this.ctx.shards.burst(o.launch, 0x9ff, 50, 14); this.ctx.sfx.splash();
  }
  _off(o) {
    o.state = 'off'; o.root.visible = false; o.glow.visible = false; o.alive = false; this.ctx.hits.remove(o);
    o.root.scale.setScalar(ORCA.length); o.jaw.rotation.x = 0;
  }
  clear() { for (const o of this.list) this._off(o); this.ctx.hud.warn(null); }
}
