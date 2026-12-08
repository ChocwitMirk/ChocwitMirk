// Dark Santa (wave 10, 20, ...): Santa's evil double. All-black suit, glowing red eyes and a roaring crimson power aura.
// He fights like you do: fast three/five-hit strings (counter them), red energy blasts (counter to bat them back),
// vanishing dashes that reappear behind you, boss clashes, and he follows you into the sky.
(function () {
  const V = THREE.Vector3, t1 = new V(), t2 = new V(), UP = new V(0, 1, 0);

  const AURA_V = `uniform float uTime; uniform float uPow; varying vec3 vN; varying vec3 vP; varying vec3 vV;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = p - i, u = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), u.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), u.x), u.y); }
void main(){
  vec3 p = position;
  float up = smoothstep(-0.3, 1.0, p.y);
  float fl = vn(vec2(p.x * 2.6 + p.z * 1.9, p.y * 2.2 - uTime * 4.5)) * 0.7 + vn(vec2(p.x * 6.0 - p.z * 4.3, p.y * 4.0 - uTime * 7.0)) * 0.3;
  p.xz *= 1.0 + (fl - 0.35) * 0.28 * uPow;
  p.y += up * pow(fl, 1.6) * 0.9 * uPow;                       // flames licking upward into spikes
  vP = position; vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const AURA_F = `uniform float uTime; uniform float uPow; uniform float uOutPow; uniform vec3 uCol; uniform vec3 uHot; varying vec3 vN; varying vec3 vP; varying vec3 vV;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = p - i, u = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), u.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), u.x), u.y); }
void main(){
  float fr = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  float f1 = vn(vec2(vP.x * 3.0 + vP.z * 2.2, vP.y * 3.0 - uTime * 6.0)), f2 = vn(vec2(vP.x * 7.0 - vP.z * 5.1 + 3.0, vP.y * 6.0 - uTime * 9.0));
  float flame = smoothstep(0.25, 0.95, f1 * 0.65 + f2 * 0.45);
  float bottom = smoothstep(-1.0, -0.55, vP.y);
  float a = (pow(fr, 1.6) * 0.85 + flame * 0.55 * fr) * bottom * uPow;
  a *= 0.75 + 0.25 * sin(uTime * 23.0 + vP.y * 4.0);            // flicker
  vec3 col = mix(uCol, uHot, clamp(flame * fr * 1.4, 0.0, 1.0));
  gl_FragColor = vec4(pow(col * a, vec3(uOutPow)), 1.0); }`;

  function glowTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,60,40,1)'); r.addColorStop(0.5, 'rgba(255,0,0,0.35)'); r.addColorStop(1, 'rgba(255,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  }
  let GT = null;

  G.DarkSanta = {
    build(e, scene) {
      GT = GT || glowTex();
      const U = { uTime: G.U.uTime, uPow: { value: 1 }, uOutPow: G.U.uOutPow };
      const mk = (col, hot, scale, side) => {
        const m = new THREE.ShaderMaterial({ vertexShader: AURA_V, fragmentShader: AURA_F, uniforms: Object.assign({}, U, { uCol: { value: new THREE.Color(col) }, uHot: { value: new THREE.Color(hot) } }),
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side, fog: false });
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 28), m); mesh.scale.set(0.72 * scale, 1.15 * scale, 0.72 * scale); mesh.frustumCulled = false; mesh.renderOrder = 3; return mesh;
      };
      const g = new THREE.Group(); g.add(mk(0x700002, 0xff2008, 1.0, THREE.BackSide), mk(0x9a0604, 0xff5a14, 0.82, THREE.FrontSide)); g.visible = false; scene.add(g);
      const eyes = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: 0xff2a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(0.13); s.renderOrder = 4; scene.add(s); return s; });
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: 0xff1a10, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(0.5); scene.add(halo);
      e.dark = { aura: g, U, eyes, halo, pow: 1, hideT: 0 };
      e.glowLight = new THREE.PointLight(0xff2014, 0, 14, 2); scene.add(e.glowLight);
    },
    tint(obj) { // all-black suit: keep the texture detail, drop the colour
      obj.traverse((o) => { if (!o.isMesh || !o.material) return;
        o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
        for (const m of [].concat(o.material)) { if (m.color) m.color.setRGB(0.07, 0.06, 0.065); if (m.emissive) { m.emissive.setRGB(0, 0, 0); } m.roughness = 0.45; m.metalness = 0.25; m.needsUpdate = true; } });
      G.rimify(obj, [1, 0.12, 0.06], 0.8);
    },
    // ------------------------------------------------------------------ AI
    ai(e, dt, p, world, dist, face) {
      const S = G.Poses, T = e.type, B = e.ds || (e.ds = { next: 1.2, combo: 0, n: 3, blast: 0 }), hpK = e.hp / (e.maxHp || T.hp);
      let pose = S.GUARD, rate = 14;
      const fl = world.floorAt(e.pos.x, e.pos.z), air = p.mode !== 'ground' && p.pos.y - p.floor > 2.5;
      e.flying = air || e.pos.y - fl > 0.25 || e.state === 'dIntro';
      const pdx = p.center.x - e.center.x, pdy = p.center.y - e.center.y, pdz = p.center.z - e.center.z, pd = Math.hypot(pdx, pdy, pdz) || 1;
      const turn = (r) => { e.yaw = G.dampAngle(e.yaw, face, r, dt); };
      const moveTo = (x, y, z, sp) => { const mx = x - e.pos.x, my = e.flying ? y - e.pos.y : 0, mz = z - e.pos.z, md = Math.hypot(mx, my, mz); if (md > 0.2) { const s = Math.min(sp, md * 3); e.mv.set((mx / md) * s, (my / md) * s, (mz / md) * s); } return md; };
      const ty = air ? p.pos.y : fl;
      const fast = hpK < 0.5 ? 0.8 : 1; // angrier when hurt
      if (e.state[0] !== 'd') e.setState('dIdle');
      switch (e.state) {
        case 'dIntro': { // drops out of the sky, then powers up
          pose = S.HOVER; rate = 8; turn(4);
          if (e.pos.y - fl > 0.3) { e.mv.set(0, -14, 0); B.pow = 2.2; }
          else { e.pos.y = fl; pose = S.TAUNT; B.pow = 2.6 + Math.sin(G.realNow * 30) * 0.3;
            if (!B.roared) { B.roared = true; G.camRig.shake(0.7); G.fx.groundShock(e.pos, 14, 0.9); G.Snow.crater(e.pos, 2.2, 0.8); G.Decor.blast(e.pos, 10); G.Audio.impact(1.2); G.Audio.boom(); G.UI.toast('DARK SANTA HAS ARRIVED', 'boom'); }
            if (e.st > 2.2) { e.setState('dIdle'); B.next = 0.8; } }
          break;
        }
        case 'dIdle': { // circle at fighting distance, then pick a move
          const a = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) + dt * 0.6, r = 4.2;
          const md = moveTo(p.pos.x + Math.sin(a) * r, ty, p.pos.z + Math.cos(a) * r, pd > 9 ? 22 : 7);
          turn(10); pose = e.flying ? S.HOVER : S.GUARD; B.pow = 1;
          B.next -= dt;
          if (B.next <= 0 && !G.DEBUG.passive && !G.locked && !p.dead) {
            const r0 = Math.random();
            if (pd > 10) e.setState(r0 < 0.5 ? 'dBlastP' : 'dTele');
            else if (!e.flying && r0 < 0.16 && G.QTE.want(e)) { e.lastAtk = G.now; G.QTE.start(e); }
            else if (r0 < 0.36) e.setState('dTele');
            else if (r0 < 0.5) e.setState('dBlastP');
            else { B.combo = 0; B.n = hpK < 0.5 ? 5 : 3; e.setState('dDash'); }
          }
          if (md < 0.2 && pd > 9) e.setState('dDash');
          break;
        }
        case 'dDash': { // closes the gap in a blur
          moveTo(p.pos.x - (pdx / pd) * 1.6, ty, p.pos.z - (pdz / pd) * 1.6, 30); turn(14); pose = e.flying ? S.FLY : S.PREP; rate = 16; B.pow = 1.6;
          if (Math.random() < 0.6) G.fx.glow.emit(e.center.x, e.center.y, e.center.z, 0, 0, 0, 0.35, 1.1, 1.6, 0.8, 0.05, 0.03, 0.5, 0, 0);
          if (pd < T.reach + 0.6 || e.st > 1.4) { B.combo = B.combo || 0; e.tele = 0.42 * fast * G.director.teleMul(); e.setState('dPrep'); G.Audio.warn(); e.lastAtk = G.now; }
          break;
        }
        case 'dPrep': { // telegraph (counter window)
          turn(16); rate = 10; B.pow = 1.4; const A = S.ATK[this.moves(e)[B.combo % 3]]; pose = A[0];
          if (pd > T.reach) moveTo(p.pos.x - (pdx / pd) * 1.2, ty, p.pos.z - (pdz / pd) * 1.2, 9);
          if (e.st >= e.tele) { e.setState('dAtk'); e.resolved = false; G.Audio.swing(1.2); }
          break;
        }
        case 'dAtk': {
          turn(10); rate = 32; B.pow = 1.8; const A = S.ATK[this.moves(e)[B.combo % 3]]; pose = A[1];
          if (e.st < 0.1 && pd > T.reach * 0.7) e.mv.set((pdx / pd) * 18, e.flying ? (pdy / pd) * 18 : 0, (pdz / pd) * 18);
          if (!e.resolved && e.st >= 0.1) { e.resolved = true;
            if (pd < T.reach + 0.4) { const r = p.takeHit(T.dmg * (B.combo === B.n - 1 ? 1.4 : 1), e.pos, B.combo === B.n - 1 ? 2.4 : 1.2); if (r === 'hit') { G.fx.flash(t1.copy(p.center).lerp(e.center, 0.4), 1.4, [1, 0.25, 0.15], 0.12); G.camRig.shake(0.2); } } }
          if (e.st > 0.3) { B.combo++; if (B.combo < B.n) { e.tele = 0.26 * fast * G.director.teleMul(); e.setState('dPrep'); G.Audio.warn(); } else { e.setState('dRec'); B.combo = 0; } }
          break;
        }
        case 'dRec': pose = e.flying ? S.HOVER : S.GUARD; rate = 9; B.pow = 0.9; if (e.st > 0.65) { e.setState('dIdle'); B.next = G.rand(0.9, 1.8) * fast; } break;
        case 'dBlastP': { // cups a red energy ball
          turn(12); pose = S.AIM || S.PREP; rate = 8; B.pow = 1.6 + e.st * 1.2;
          const hx = e.center.x + Math.sin(e.yaw) * 0.6, hz = e.center.z + Math.cos(e.yaw) * 0.6;
          for (let i = 0; i < 3; i++) G.fx.glow.emit(hx + G.rand(-0.6, 0.6), e.center.y + G.rand(-0.5, 0.6), hz + G.rand(-0.6, 0.6), (e.center.x - hx) * 0, 0, 0, 0.25, 0.35, 0.05, 1, 0.15, 0.08, 0.9, 0, 0);
          G.fx.glow.emit(hx, e.center.y + 0.1, hz, 0, 0, 0, 0.06, 0.5 + e.st, 0.6 + e.st, 1, 0.2, 0.1, 0.9, 0, 0);
          if (e.st > 0.7) { e.setState('dBlastA'); B.blast = 0; }
          break;
        }
        case 'dBlastA': { // three bolts, one after another
          turn(14); pose = S.ATK.crossR[1]; rate = 26; B.pow = 2;
          if (e.st > B.blast * 0.18 && B.blast < 3) { B.blast++; this.bolt(e, p); }
          if (e.st > 0.75) { e.setState('dRec'); }
          break;
        }
        case 'dTele': { // vanishes and reappears behind you
          pose = S.GUARD; B.pow = 2.5;
          if (e.st < 0.16) e.dark.hideT = 0.32;
          if (!B.ported && e.st >= 0.16) { B.ported = true;
            G.fx.flash(e.center, 2.5, [1, 0.15, 0.1], 0.15); G.fx.sparks(e.center, UP, 20, [1, 0.2, 0.1], 9);
            const bx = p.pos.x - Math.sin(p.yaw) * 2.4, bz = p.pos.z - Math.cos(p.yaw) * 2.4; e.pos.set(bx, air ? p.pos.y : world.floorAt(bx, bz), bz); e.yaw = Math.atan2(p.pos.x - bx, p.pos.z - bz);
            G.Audio.whoosh(1.8); }
          if (e.st > 0.32) { B.ported = false; G.fx.flash(e.center, 2.5, [1, 0.15, 0.1], 0.15); B.combo = 0; B.n = hpK < 0.5 ? 4 : 3; e.tele = 0.34 * G.director.teleMul(); e.setState('dPrep'); G.Audio.warn(); e.lastAtk = G.now; }
          break;
        }
        case 'dBlock': pose = S.BLOCK; rate = 30; turn(16); if (e.st > 0.35) { if (Math.random() < 0.6) { B.combo = 0; B.n = 2; e.tele = 0.22; e.setState('dPrep'); G.Audio.warn(); } else e.setState('dIdle'); } break; // punish after a block
      }
      if (e.flying && pose === S.GUARD) pose = S.HOVER;
      return [pose, rate];
    },
    moves(e) { return e.flying ? ['airL', 'airKickR', 'airSpinL'] : ['hookL', 'crossR', 'roundL']; },
    bolt(e, p) {
      const D = G.director, b = D.bolts.find((x) => !x.alive); if (!b) return;
      b.alive = true; b.owner = 'enemy'; b.shooter = e; b.life = 3; b.mesh.visible = true; b.mesh.material.color.set(0xff2a14);
      b.pos.copy(e.center).add(t1.set(Math.sin(e.yaw) * 0.6, 0.15, Math.cos(e.yaw) * 0.6)); b.vel.subVectors(p.center, b.pos).setLength(30);
      G.Audio.whoosh(1.2); G.fx.flash(b.pos, 1.2, [1, 0.3, 0.15], 0.1);
    },
    // a share of hits get blocked (he's as good as you); never during his own attacks' wind-up
    receive(e, h) {
      if (e.state === 'dIntro' || e.state === 'dTele') return 'blocked';
      const open = ['stunned', 'countered', 'hit', 'airborne', 'knocked', 'qte', 'dAtk', 'dBlastP', 'dBlastA', 'dRec'].includes(e.state);
      const B = e.ds || (e.ds = { next: 1.2, combo: 0, n: 3, blast: 0 });
      B.run = G.now - (B.lastHitT || -9) < 1.2 ? (B.run || 0) + 1 : 1; B.lastHitT = G.now;
      const breakOut = e.state === 'hit' && B.run >= 4 && Math.random() < 0.4; // won't be juggled forever
      if (breakOut || (!open && !h.special && Math.random() < 0.3)) { B.run = 0;
        e.setState('dBlock'); G.fx.sparks(t1.copy(e.center).addScaledVector(h.dir, -0.5), h.dir.clone().negate(), 18, [1, 0.3, 0.2], 8); G.Audio.block(); G.camRig.shake(0.1);
        return 'blocked';
      }
      return null;
    },
    // aura, eyes, light (after the body is posed)
    fx(e, dt) {
      const D = e.dark; if (!D) return; const on = e.active && e.alive && !e.sleeping;
      D.aura.visible = on; D.halo.visible = D.eyes[0].visible = D.eyes[1].visible = on;
      if (D.hideT > 0) { D.hideT -= dt; e.rig.root.visible = false; D.aura.visible = D.halo.visible = D.eyes[0].visible = D.eyes[1].visible = false; }
      if (!on) { e.glowLight.intensity = 0; return; }
      const B = e.ds || {}; D.pow = G.damp(D.pow, B.pow || 1, 6, dt); D.U.uPow.value = D.pow;
      const c = e.center; D.aura.position.set(c.x, c.y + 0.25, c.z);
      const s = e.state === 'airborne' || e.state === 'knocked' ? 0.6 : 1; D.aura.scale.setScalar(s);
      e.glowLight.intensity = 2 + D.pow * 1.2 + Math.sin(G.realNow * 17) * 0.4; e.glowLight.position.copy(c);
      // embers and the odd crackle of red lightning
      if (Math.random() < dt * 30 * D.pow) G.fx.glow.emit(c.x + G.rand(-0.7, 0.7), c.y + G.rand(-0.9, 0.6), c.z + G.rand(-0.7, 0.7), G.rand(-0.3, 0.3), G.rand(2, 4.5), G.rand(-0.3, 0.3), G.rand(0.3, 0.6), 0.12, 0.02, 1, 0.2, 0.08, 0.9, 0, 0);
      if (Math.random() < dt * 2.5 * D.pow) G.fx.sparks(t1.set(c.x + G.rand(-0.5, 0.5), c.y + G.rand(-0.6, 0.8), c.z + G.rand(-0.5, 0.5)), t2.set(G.rand(-1, 1), G.rand(-0.2, 1), G.rand(-1, 1)).normalize(), 6, [1, 0.35, 0.25], 6);
      // eyes: on the head, facing where he faces
      const g = e.gl, hb = g && g.map.find((x) => x.j === G.J.head);
      const head = hb ? hb.bone.getWorldPosition(t1) : t1.set(c.x, c.y + 0.75 * e.size, c.z);
      const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), rx = fz, rz = -fx, sz = e.size;
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; D.eyes[i].position.set(head.x + fx * 0.12 * sz + rx * 0.045 * sd * sz, head.y + 0.09 * sz, head.z + fz * 0.12 * sz + rz * 0.045 * sd * sz); D.eyes[i].scale.setScalar((0.11 + Math.sin(G.realNow * 9 + i) * 0.015) * sz); }
      D.halo.position.set(head.x + fx * 0.14 * sz, head.y + 0.09 * sz, head.z + fz * 0.14 * sz); D.halo.material.opacity = 0.35 + 0.15 * Math.sin(G.realNow * 5);
    },
  };
})();
