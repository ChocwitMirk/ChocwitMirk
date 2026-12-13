// Boot, game loop, time scaling (hit-stop / slow-mo), floating origin, graphics settings, GLB loading.
(function () {
  G.showError = (msg) => { const e = document.getElementById('err'); if (e) { e.hidden = false; e.textContent = 'Error: ' + msg; } console.error(msg); };
  addEventListener('error', (e) => { const st = e.error && e.error.stack ? ' · ' + String(e.error.stack).split('\n').slice(1, 3).map((l) => l.trim().split('/').pop()).join(' < ') : ''; G.showError(`${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})${st}`); });
  // run a game system without letting one bad frame stop everything else; the first failure is reported on screen
  const failed = {};
  G.safe = (name, fn) => { try { fn(); } catch (err) { if (!failed[name]) { failed[name] = 1; G.showError(`${name}: ${err && err.message} · ${String(err && err.stack || '').split('\n').slice(1, 3).map((l) => l.trim().split('/').pop()).join(' < ')}`); } } };
  if (!window.THREE) { G.showError('Three.js could not be loaded from the CDN.'); return; }

  G.U = { uHurt: { value: 0 }, uTime: { value: 0 }, uOrigin: { value: new THREE.Vector2() }, uR: { value: G.CFG.R }, uPointScale: { value: 500 }, uOutPow: { value: 1 } };
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(G.CFG.cam.fov, innerWidth / innerHeight, 0.25, 3e7);
  scene.add(camera);
  Object.assign(G, { renderer, scene, camera });
  G.updatePointScale = () => { G.U.uPointScale.value = renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360)); };

  G.applyQuality = () => {
    const pr = { low: 1, medium: 1.5, high: 2, ultra: 2.5 }[G.SET.quality] || 2; // multiples of CSS pixels, capped at the screen's own density
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pr) * G.SET.renderScale);
    renderer.setSize(innerWidth, innerHeight); G.updatePointScale();
    if (G.setupPost) G.setupPost();
  };
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); G.applyQuality(); });

  // ---- cinematic post-processing: MSAA (or FXAA), bloom, colour grade + vignette + grain ----
  const GRADE = {
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; varying vec2 vUv;
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec3 c = toSRGB(max(texture2D(tDiffuse, vUv).rgb, vec3(0.0)));
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, c * vec3(0.95, 1.0, 1.07), (1.0 - l) * 0.35);   // cool shadows
  c = mix(c, c * vec3(1.04, 1.0, 0.95), l * l * 0.25);        // warm highlights
  c = clamp((c - 0.5) * 1.06 + 0.5, 0.0, 1.0);                // gentle contrast
  vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.42;            // vignette
  c += (fract(sin(dot(vUv * uRes + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.014; // film grain
  gl_FragColor = vec4(c, 1.0);
}`,
  };
  G.GRADE = GRADE; G.post = null;
  G.setupPost = () => {
    if (G.post) { G.post.comp.renderTarget1.dispose(); G.post.comp.renderTarget2.dispose(); G.post = null; }
    const want = G.SET.post !== false && G.SET.quality !== 'low';
    if (!want || !THREE.EffectComposer || !THREE.RenderPass || !THREE.UnrealBloomPass || !THREE.ShaderPass) { G.U.uOutPow.value = 1; return; }
    try {
      const pr = renderer.getPixelRatio(), w = innerWidth, h = innerHeight, gl2 = renderer.capabilities.isWebGL2;
      const rt = gl2 && THREE.WebGLMultisampleRenderTarget ? new THREE.WebGLMultisampleRenderTarget(w * pr, h * pr, { format: THREE.RGBAFormat }) : new THREE.WebGLRenderTarget(w * pr, h * pr, { format: THREE.RGBAFormat });
      if (rt.isWebGLMultisampleRenderTarget) rt.samples = 4;
      const comp = new THREE.EffectComposer(renderer, rt); comp.setPixelRatio(pr); comp.setSize(w, h);
      comp.addPass(new THREE.RenderPass(scene, camera));
      const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.32, 0.55, 0.93); comp.addPass(bloom);
      const grade = new THREE.ShaderPass(GRADE); grade.uniforms.uRes.value.set(w * pr, h * pr); comp.addPass(grade);
      if (!rt.isWebGLMultisampleRenderTarget && THREE.FXAAShader) { const fx = new THREE.ShaderPass(THREE.FXAAShader); fx.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr)); comp.addPass(fx); }
      G.post = { comp, bloom, grade }; G.U.uOutPow.value = 2.2;
    } catch (e) { console.warn('post-processing unavailable', e); G.post = null; G.U.uOutPow.value = 1; }
  };
  G.hitstopT = 0; G.hitstop = (t) => { G.hitstopT = Math.max(G.hitstopT, t); };
  G.slowT = 0; G.slowScale = 1; G.slowmo = (s, d) => { G.slowScale = s; G.slowT = d; };
  G.paused = true; G.fps = 60;

  G.fx = new G.FX(scene);
  const world = (G.world = new G.World(scene, renderer));
  G.director = new G.Director(scene, world);
  try { G.Decor.build(scene); } catch (e) { console.warn("decor", e); } G.Igloos.init(scene); G.Powerups.init(scene); G.Gore.init(scene); G.Cane.init(scene); G.XRay.init(scene); G.Finder.init(scene); G.Death.init(scene); G.Blood.init(scene); G.BloodFX.init(scene); G.Ground.init(scene);
  const player = (G.player = new G.Player(scene, world)); player.rig.setVisible(false); // Santa's real model drops in once loaded
  new G.Combat(player);
  G.camRig = new G.CameraRig(camera, world); G.camRig.vectors();
  G.applyQuality();
  player.pos.y = world.floorAt(player.pos.x, player.pos.z);
  G.Input.init(canvas); G.UI.init(); G.Title.setup(); document.body.classList.add('title');

  // Debug teleports between altitude layers (testing only — normal play flies there seamlessly)
  G.debugTeleport = (alt) => {
    if (alt === 0) { const dx = -G.origin.x, dz = -G.origin.z; G.origin.x = G.origin.z = 0; G.U.uOrigin.value.set(0, 0); player.shift(-dx, -dz); G.director.shift(-dx, -dz); G.fx.shift(-dx, -dz); G.camRig.shift(-dx, -dz); world.rebase(-dx, -dz); player.pos.set(0, world.floorAt(0, 10), 10); player.vel.set(0, 0, 0); player.mode = 'ground'; player.lock = null; player.combat.action = null; return; }
    player.pos.y = alt; player.vel.set(0, 0, 0); player.mode = 'flight'; player.lock = null; player.combat.action = null;
  };

  function floatingOrigin() {
    const p = player.pos; if (Math.abs(p.x) < 2000 && Math.abs(p.z) < 2000) return;
    const dx = Math.round(p.x), dz = Math.round(p.z);
    G.origin.x += dx; G.origin.z += dz; G.U.uOrigin.value.set(G.origin.x, G.origin.z);
    player.shift(dx, dz); player.combat.shiftBalls(dx, dz); G.director.shift(dx, dz); G.fx.shift(dx, dz); G.camRig.shift(dx, dz); world.rebase(dx, dz); G.Decor.rebase(); G.Igloos.shift(dx, dz); G.Powerups.shift(dx, dz); G.Gore.shift(dx, dz); G.Death.rebase(dx, dz); G.Crumbs.shift(dx, dz); G.Rings.shift(dx, dz); G.Chase.shift(dx, dz); G.Blood.shift(dx, dz); G.BloodFX.shift(dx, dz); G.Ground.shift(dx, dz); G.Fatality.shift(dx, dz);
  }

  // Characters: Santa (hero), wicked elves (small fighters), monster rabbit (heavy). Each ships as a base64 script
  // and loads after the game starts. A hero file picked in Settings overrides Santa and is kept in this browser only.
  G.CHARS = {};
  const idb = (fn) => new Promise((res, rej) => { try { const r = indexedDB.open('els-models', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => { const tx = r.result.transaction('m', 'readwrite'); const q = fn(tx.objectStore('m')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  const parse = (buf) => new Promise((res) => { if (!THREE.GLTFLoader) return res(null); new THREE.GLTFLoader().parse(buf, '', res, (err) => { console.warn(err); res(null); }); });
  // The Santa model ships with stubby cartoon arms (fingertip span ~0.74× his height). Lengthen each arm from the
  // shoulder to the wrist — mesh and skeleton together, hands and arm thickness unchanged — and rebind the skin.
  G.lengthenArms = (gltf, k) => {
    const root = gltf.scene; root.updateMatrixWorld(true);
    const meshes = []; root.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); }); if (!meshes.length) return;
    const sk = meshes[0].skeleton; // freshly loaded: bones are already in the bind pose
    const find = (re) => sk.bones.find((b) => re.test(b.name));
    const sides = [];
    for (const s of ['Left', 'Right']) {
      const arm = find(new RegExp(s + 'Arm$')), hand = find(new RegExp(s + 'Hand$')); if (!arm || !hand) continue;
      const A = arm.getWorldPosition(new THREE.Vector3()), H = hand.getWorldPosition(new THREE.Vector3()), d = H.clone().sub(A), L = d.length(); d.normalize();
      const set = new Set(); arm.traverse((b) => { if (b.isBone) set.add(b); });
      sides.push({ A, d, L, set });
    }
    const shift = (w, sd, out) => out.copy(sd.d).multiplyScalar(Math.max(0, Math.min(sd.L, w.clone().sub(sd.A).dot(sd.d))) * (k - 1));
    const tmp = new THREE.Vector3(), dv = new THREE.Vector3(), comp = (A, i, c) => (c === 0 ? A.getX(i) : c === 1 ? A.getY(i) : c === 2 ? A.getZ(i) : A.getW(i)); // r128 has no getComponent
    // mesh: every vertex moves by its arm-bone skin weight, so the shoulder blends smoothly
    for (const m of meshes) {
      const g = m.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, mw = m.bindMatrix, inv = m.bindMatrixInverse;
      for (let i = 0; i < P.count; i++) {
        tmp.fromBufferAttribute(P, i).applyMatrix4(mw);
        for (const sd of sides) {
          let w = 0; for (let c = 0; c < 4; c++) { const b = m.skeleton.bones[comp(SI, i, c)]; if (sd.set.has(b)) w += comp(SW, i, c); }
          if (w > 0) tmp.add(shift(tmp, sd, dv).multiplyScalar(w));
        }
        tmp.applyMatrix4(inv); P.setXYZ(i, tmp.x, tmp.y, tmp.z);
      }
      P.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
    }
    // skeleton: move the arm joints the same way (parents first), then recompute the bind inverses
    for (const sd of sides) {
      const list = [...sd.set], targets = list.map((b) => { const w = b.getWorldPosition(new THREE.Vector3()); return w.add(shift(w, sd, dv.clone())); });
      list.forEach((b, i) => { if (b === list[0]) return; b.parent.updateMatrixWorld(true); b.position.copy(b.parent.worldToLocal(targets[i].clone())); b.updateMatrixWorld(true); });
    }
    root.updateMatrixWorld(true);
    for (const m of meshes) m.skeleton.calculateInverses();
    // clips must not snap the bones back: drop position tracks on the arm bones
    const names = new Set(); for (const sd of sides) for (const b of sd.set) names.add(b.name);
    for (const clip of gltf.animations || []) clip.tracks = clip.tracks.filter((t) => !(t.name.endsWith('.position') && names.has(t.name.slice(0, -9))));
  };
  const loadChar = (key) => new Promise((res) => {
    const sc = document.createElement('script'); sc.src = `assets/${key}.js`; sc.async = true;
    sc.onload = () => { try { const s = atob(window.G_GLB[key]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); window.G_GLB[key] = null; parse(u.buffer).then((g) => { if (g) { g.metaKey = key; if (key === 'santa') G.safe('arm fix', () => G.lengthenArms(g, 1.6)); G.CHARS[key] = g; } res(g); }); } catch (e) { console.warn(e); res(null); } };
    sc.onerror = () => res(null); document.head.appendChild(sc);
  });
  G.loadChar = loadChar;
  let customHero = false;
  const setHero = (gltf, label) => {
    if (player.gltf) player.rig.root.remove(player.gltf.obj);
    const hero = new G.GltfHero(gltf, player.rig);
    if (!hero.ok) { player.rig.root.remove(hero.obj); player.gltf = null; player.rig.setVisible(true); G.UI.toast('No humanoid skeleton found in that model'); return false; }
    player.gltf = hero; player.rig.setVisible(false); G.rimify(hero.obj, [0.55, 0.66, 0.95], 0.45, true); document.getElementById('heroName').textContent = label; return true;
  };
  G.loadHeroGLB = (file) => file.arrayBuffer().then((buf) => parse(buf).then((g) => {
    if (!g) return G.UI.toast('Could not read that model');
    if (setHero(g, file.name.replace(/\.glb$/i, '').slice(0, 24))) { customHero = true; idb((st) => st.put(buf, 'custom')).catch(() => {}); G.UI.toast('Custom hero loaded'); }
  }));
  G.clearHeroGLB = () => { customHero = false; idb((st) => st.delete('custom')).catch(() => {}); if (G.CHARS.santa) setHero(G.CHARS.santa, 'Santa'); G.UI.toast('Santa is back!'); };
  idb((st) => st.get('custom')).then((buf) => buf && parse(buf)).then((g) => { if (g && setHero(g, 'Custom hero')) customHero = true; }).catch(() => {})
    .finally(() => loadChar('santa').then((g) => { if (g && !customHero) setHero(g, 'Santa'); })
      .then(() => Promise.all([loadChar('elf'), loadChar('rabbit'), loadChar('santasack'), loadChar('jet')])).then(() => { G.director.attachModels(); G.modelsReady = !!(G.CHARS.santa && G.CHARS.elf && G.CHARS.rabbit);
        if (!G.modelsReady) G.modelsFallback(); })
      .catch(() => G.modelsFallback()));
  // only if a character model can't load at all: fall back to the stand-in bodies so the game still works
  G.modelsFallback = () => { if (G.modelsReady) return; G.modelsBroken = true; G.modelsReady = true; if (!player.gltf) player.rig.setVisible(true); for (const e of G.director.enemies) if (!e.gl && !e.type.cookie) e.rig.setVisible(true); };

  let last = performance.now(), fpsAcc = 0, fpsN = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const rdt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000)); last = now; G.realNow += rdt;
    fpsAcc += rdt; fpsN++; if (fpsAcc > 0.5) { G.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
    const I = G.Input.sample(); G.Cutscene.rawPressed = Object.assign({}, I.pressed);
    G.UI.handleGlobal(I);
    G.QTE.update(rdt); G.safe('air finisher', () => G.AirQTE.update(rdt));
    if (G.locked || G.QTE.active || (G.AirQTE.active && !G.AirQTE.res) || G.Cutscene.beatOn || G.Talk.on || G.XRay.active || G.mode === 'cutscene' || (player && player.dead)) { I.move.x = I.move.y = 0; I.pressed = {}; I.held = {}; } // countdown / boss clash: normal controls are off
    G.Audio.tickMusic(rdt);
    if (G.mode === 'title') G.Title.update(rdt);
    else if (G.mode === 'cutscene') G.safe('cutscene', () => G.Cutscene.update(rdt, { pressed: G.Cutscene.rawPressed }));
    else if (!G.paused) {
      let ts = (G.DEBUG.slowmo ? 0.25 : 1) * (G.DEV ? G.DEV.timeScale : 1);
      if (G.QTE.active) ts *= 0.08; // boss clash: near-frozen time
      if (G.slowT > 0) { G.slowT -= rdt; ts *= G.slowScale; if (G.slowT <= 0) G.camRig.zoomFx = 0; }
      if (G.hitstopT > 0) { G.hitstopT -= rdt; ts *= 0.06; }
      if (G.XRay.active) ts *= 0.05; // x-ray: time all but stops
      const dt = rdt * ts; G.now += dt; G.U.uTime.value = G.now;
      G.camRig.input(I);
      player.combat.update(dt, I);
      player.update(dt, I, G.camRig);
      G.director.update(dt, player);
      G.safe('story', () => G.Story.update(dt)); G.safe('bonus', () => G.Bonus.update(dt)); G.safe('rings', () => G.Rings.update(dt)); G.safe('sleigh', () => G.Sleigh.update(dt)); G.safe('laser', () => G.Laser.update(dt, I)); G.safe('exhaust', () => G.Exhaust.update(dt)); G.safe('chase', () => G.Chase.update(dt)); G.safe('town', () => G.Town.update(dt)); for (const e of G.director.enemies) if (e.type.king) G.King.tick(e);
      G.Tut.update(dt);
      G.safe('igloos', () => G.Igloos.update(dt)); G.safe('power-ups', () => G.Powerups.update(dt, player)); G.safe('buffs', () => G.Buffs.update(dt)); G.safe('scenery', () => G.Decor.update(dt, camera));
      G.safe('gore', () => G.Gore.update(dt)); G.safe('blood', () => G.Blood.update(dt)); G.safe('blood fx', () => G.BloodFX.update(dt, camera)); G.safe('fatality', () => G.Fatality.update(dt)); G.safe('death', () => G.Death.update(dt)); G.safe('crumbs', () => G.Crumbs.update(dt)); G.safe('cane', () => G.Cane.update(dt, player)); G.safe('ground', () => G.Ground.update(dt, player)); G.safe('snow', () => G.Snow.update(dt, player));
      floatingOrigin();
      G.camRig.update(dt, rdt, player); G.safe('story beat', () => G.Cutscene.beatCam(rdt)); G.safe('talk', () => G.Talk.update(rdt)); G.safe('x-ray', () => G.XRay.update(rdt));
      G.fx.update(dt, camera, player);
      G.Audio.update(player.speed, G.density(player.pos.y), player.heat, world.space > 0.8, dt);
    } else { G.camRig.update(0, rdt, player); player.updateVisual(0.0001); }
    world.update(rdt, camera, player.pos);
    if (G.post) scene.fog.color.convertSRGBToLinear(); // fog blends in the linear buffer under post-processing
    G.UI.update(rdt); G.safe('finder', () => G.Finder.update()); G.safe('bubbles', () => G.Talk.bubbleTick(rdt));
    if (G.post) { G.post.grade.uniforms.uTime.value = G.realNow; G.post.comp.render(rdt); } else renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
})();
