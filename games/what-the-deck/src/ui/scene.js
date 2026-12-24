/* What the Deck?! — the 3D table: skies, island, table, cards, characters and effects.
   It is given views and told about events. It never reads or changes the match. If WebGL is missing,
   W.scene stays null and the flat table is used instead.
   The sky, water and particle approach comes from the studio's own Really Fun Checkers. */
(function (root) {
  'use strict';
  const T = root.THREE, W = root.WTD = root.WTD || {}, A = W.art;
  W.scene = null;
  if (!T) return;
  const canvas = document.getElementById('view'), TAU = Math.PI * 2, V3 = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c);
  const rnd = (a, b) => a + Math.random() * (b - a);
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) { return; }

  W.WORLDS = [
    { id: 'moon', name: 'Moonlit isle', top: '#0a0b2e', mid: '#33307e', low: '#9a7fd0', glowA: '#7fa8ff', glowB: '#ff9df0', aurora: 0.55, stars: 1, sun: '#fdf3ff', sunDir: [-0.45, 0.3, -1], sunSize: 0.05, sea: '#1a1650', key: '#e4dcff', keyI: 2.5, fill: '#ff9a5c', felt: '#23356e', felt2: '#16204d', wood: '#5b2c22', rock: '#3a3358', cap: '#8d5bff', grass: '#3d6b62', bloom: 0.42 },
    { id: 'sunset', name: 'Sunset cove', top: '#2b3f8f', mid: '#f08a6a', low: '#ffd79a', glowA: '#ffe0a0', glowB: '#ff8fae', aurora: 0, stars: 0.15, sun: '#fff0c0', sunDir: [-0.35, 0.16, -1], sunSize: 0.03, sea: '#a34a5c', key: '#ffe2bd', keyI: 2.9, fill: '#ff7f9c', felt: '#0f5f58', felt2: '#08403f', wood: '#74371c', rock: '#7a4a44', cap: '#ff5f6d', grass: '#8a8a3c', bloom: 0.28 },
    { id: 'aurora', name: 'Aurora peak', top: '#04142c', mid: '#0c4a63', low: '#4fb3a8', glowA: '#3dffb0', glowB: '#8f7fff', aurora: 1, stars: 1, sun: '#eafff8', sunDir: [0.5, 0.35, -1], sunSize: 0.03, sea: '#0b3a4c', key: '#d6fff2', keyI: 2.5, fill: '#ffb066', felt: '#6b1f3c', felt2: '#451028', wood: '#3f2a26', rock: '#2d4654', cap: '#35e0c2', grass: '#2f6f62', bloom: 0.45 },
  ];

  let ratio = Math.min(devicePixelRatio || 1, 2), calm = false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, 1, 0.1, 400); scene.add(camera);
  const composer = new T.EffectComposer(renderer, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 })), bloom = new T.UnrealBloomPass(new T.Vector2(1, 1), 0.4, 0.6, 0.92);
  composer.addPass(new T.RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new T.OutputPass());

  /* ---------- sky and water ---------- */
  const U = { time: { value: 0 }, sunDir: { value: V3(0, 0.2, -1) } };
  for (const k of ['top', 'mid', 'low', 'glowA', 'glowB', 'sun', 'sea']) U[k] = { value: C('#000') };
  for (const k of ['aurora', 'stars', 'sunSize']) U[k] = { value: 0 };
  const SKY = `uniform float time,aurora,stars,sunSize;uniform vec3 top,mid,low,glowA,glowB,sun,sea,sunDir;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 sky(vec3 d,float disc){float y=max(d.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.18,y));c=mix(c,top,smoothstep(.1,.62,y));
 float cl=fbm(vec2(d.x/(y+.18),d.z/(y+.18))*1.4+time*.012);c=mix(c,mix(low,sun,.35),smoothstep(.5,.85,cl)*.5*smoothstep(.02,.15,y)*(1.-smoothstep(.3,.7,y)));
 vec2 q=d.xz/(y+.28);float band=fbm(vec2(q.x*1.1+time*.03,q.y*.5-time*.02));float cur=pow(1.-abs(sin(q.y*1.7+band*6.)),5.)*(.35+.65*n(vec2(q.x*16.+time*.35,3.)));
 c+=aurora*cur*mix(glowA,glowB,smoothstep(.3,.75,y+band*.3))*smoothstep(.06,.25,y)*.75;
 vec2 g=vec2(atan(d.x,d.z)*42.,asin(clamp(d.y,-1.,1.))*42.);vec2 id=floor(g);float st=h(id);c+=disc*stars*step(.955,st)*smoothstep(.12,.0,length(fract(g)-.5))*(.5+.5*sin(time*2.+st*90.))*smoothstep(.1,.4,y)*1.4;
 float s=dot(d,normalize(sunDir));c+=sun*(disc*smoothstep(1.-sunSize*.5,1.-sunSize*.5+.0012,s)*1.3+pow(max(s,0.),40.)*.4);return c;}`;
  const skyMat = new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 v;${SKY}void main(){gl_FragColor=vec4(sky(normalize(v),1.),1.);}` });
  scene.add(new T.Mesh(new T.SphereGeometry(180, 48, 32), skyMat));
  const sea = new T.Mesh(new T.CircleGeometry(178, 64).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: U, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;${SKY}void main(){vec3 e=normalize(w-cameraPosition);float ds=length(w-cameraPosition);vec2 p=w.xz*.32;float t=time*.25,k=1./(1.+ds*.035);float a=fbm(p+vec2(t,-t*.6)),b=fbm(p.yx*1.3+vec2(-t*.7,t));
 vec3 nn=normalize(vec3((a-.5)*1.1*k,1.,(b-.5)*1.1*k));vec3 r=reflect(e,nn);r.y=abs(r.y);float f=.42+.58*pow(1.-max(dot(-e,nn),0.),3.);vec3 c=mix(sea*(.7+.6*a),sky(normalize(r),0.),f);gl_FragColor=vec4(mix(c,low,smoothstep(70.,175.,ds)*.8),1.);}` }));
  sea.position.y = -7; scene.add(sea);

  const key = new T.DirectionalLight('#fff', 2.5); key.position.set(-5, 11, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 5;
  const rim = new T.DirectionalLight('#fff', 0.7); rim.position.set(6, 5, -8);
  const flash = new T.PointLight('#fff', 0, 18, 1.5), lamp = new T.PointLight('#ffb870', 26, 12, 1.7); lamp.position.set(0, 4.2, -1); scene.add(key, rim, flash, lamp);

  /* ---------- materials and textures ---------- */
  const tex = (c, srgb, rep) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
  function paint(n, f) {
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
    const h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, no = (u, v) => { const i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
    const fb = (u, v) => no(u, v) * 0.5 + no(u * 2, v * 2) * 0.27 + no(u * 4, v * 4) * 0.15 + no(u * 8, v * 8) * 0.08;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, g = Math.max(0, Math.min(1, f(i / n, j / n, fb))) * 255; d.data[o] = d.data[o + 1] = d.data[o + 2] = g; d.data[o + 3] = 255; }
    x.putImageData(d, 0, 0); return c;
  }
  const clothC = paint(256, (u, v, f) => 0.45 + 0.28 * Math.sin(u * 402) * Math.sin(v * 402) + 0.5 * (f(u * 30, v * 30) - 0.5));
  const woodC = paint(256, (u, v, f) => { const w = f(u * 1.6, v * 7), g = 0.5 + 0.5 * Math.sin((v * 17 + w * 8) * 3.14); return 0.5 + 0.28 * g + 0.25 * w; });
  const feltM = new T.MeshPhysicalMaterial({ roughness: 0.92, sheen: 1, sheenRoughness: 0.4, bumpMap: tex(clothC, false, [5, 5]), bumpScale: 0.7 });
  const woodM = new T.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.34, map: tex(woodC, true, [0.3, 0.3]) });
  const goldM = new T.MeshPhysicalMaterial({ color: '#f0ad38', roughness: 0.22, metalness: 1, clearcoat: 0.5 });
  const rockM = new T.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), grassM = new T.MeshStandardMaterial({ roughness: 0.95, flatShading: true, map: tex(paint(256, (u, v, f) => 0.45 + 0.75 * f(u * 14, v * 14) - 0.25 * f(u * 5, v * 5)), true, [2, 2]) });
  const capM = new T.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8, emissiveIntensity: 0.28 }), stemM = new T.MeshStandardMaterial({ color: '#e9dccb', roughness: 0.7 }), gillM = new T.MeshStandardMaterial({ color: '#fff', emissiveIntensity: 1.1, side: T.DoubleSide }), crystalM = new T.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, flatShading: true, emissiveIntensity: 0.55 });
  const lanternM = new T.MeshStandardMaterial({ color: '#ffcf87', emissive: '#ffa040', emissiveIntensity: 2.4 }), arrowM = new T.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffb23c', emissiveIntensity: 1.1, roughness: 0.4 });
  const glowM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false });

  /* ---------- cards ---------- */
  const CW = 1, CH = W.cards.h / W.cards.w, R = 0.085;
  const cardG = (() => {
    const s = new T.Shape(), a = CW / 2, b = CH / 2; s.moveTo(-a + R, -b); s.lineTo(a - R, -b); s.quadraticCurveTo(a, -b, a, -b + R); s.lineTo(a, b - R); s.quadraticCurveTo(a, b, a - R, b); s.lineTo(-a + R, b); s.quadraticCurveTo(-a, b, -a, b - R); s.lineTo(-a, -b + R); s.quadraticCurveTo(-a, -b, -a + R, -b);
    const uv = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / CW + 0.5, p.getY(i) / CH + 0.5); return g; }, t = 0.022;
    const front = uv(new T.ShapeGeometry(s, 8)).toNonIndexed(), back = front.clone().rotateY(Math.PI); front.translate(0, 0, t / 2); back.translate(0, 0, -t / 2);
    const side = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -t / 2), g0 = side.groups.find(g => g.materialIndex === 1), cut = new T.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) { const at = side.attributes[k]; cut.setAttribute(k, new T.BufferAttribute(at.array.slice(g0.start * at.itemSize, (g0.start + g0.count) * at.itemSize), at.itemSize)); }
    return T.mergeGeometries([front, back, cut], true);
  })();
  const foil = tex(W.cards.foil()), edgeM = new T.MeshStandardMaterial({ color: '#e9cf98', roughness: 0.6 }), faceM = {};
  function cardMat(c, mult, dim) {
    const k = W.cards.key(c, mult) + (dim ? 'd' : '');
    return faceM[k] || (faceM[k] = new T.MeshPhysicalMaterial({ map: tex(W.cards.canvas(c, mult), true), roughness: 1, metalness: 1, roughnessMap: foil, metalnessMap: foil, clearcoat: dim ? 0 : 0.55, clearcoatRoughness: 0.18, color: dim ? '#7d7488' : '#ffffff', iridescence: c && W.CARDS[c.kind].wild && !dim ? 0.7 : 0, envMapIntensity: dim ? 0.35 : 0.8 }));
  }
  let mult = 1;
  const mats = (c, dim) => [cardMat(c || null, c ? mult : 1, dim), cardMat(null, 1, dim), edgeM];
  const cardMesh = (c, s) => { const m = new T.Mesh(cardG, mats(c)); m.scale.setScalar(s || 1); m.castShadow = m.receiveShadow = true; return m; };

  /* ---------- table, rebuilt when the window changes shape ---------- */
  const world = new T.Group(), table = new T.Group(); scene.add(world, table);
  let L = null; // layout: rx, rz, wide
  const ellipse = (rx, rz) => { const s = new T.Shape(); s.absellipse(0, 0, rx, rz, 0, TAU); return s; };
  const slab = (rx, rz, d, bev, hole) => { const s = ellipse(rx, rz); if (hole) { const p = new T.Path(); p.absellipse(0, 0, hole[0], hole[1], 0, TAU, true); s.holes.push(p); } return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!bev, bevelSize: bev, bevelThickness: bev, bevelSegments: 6, curveSegments: 72 }).rotateX(-Math.PI / 2); };
  const arrows = [];
  function buildTable() {
    table.traverse(o => o.geometry && o.geometry !== cardG && o.geometry.dispose()); table.clear(); arrows.length = 0;
    const { rx, rz } = L, put = (g, m, y) => { const o = new T.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; table.add(o); return o; };
    const felt = slab(rx, rz, 0.05, 0), uv = felt.attributes.uv, p = felt.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5, p.getZ(i) * 0.5);
    put(felt, feltM, -0.055);
    put(slab(rx + 0.42, rz + 0.42, 0.2, 0.11, [rx - 0.02, rz - 0.02]), woodM, -0.2);
    const ring = (a, b, r, y) => put(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 64 }, (_, i) => V3(Math.cos(i / 64 * TAU) * a, 0, Math.sin(i / 64 * TAU) * b)), true), 160, r, 8, true), goldM, y);
    ring(rx + 0.02, rz + 0.02, 0.045, 0.04); ring(rx + 0.52, rz + 0.52, 0.03, -0.1); ring(rx * 0.72, rz * 0.72, 0.012, -0.003);
    put(slab(rx + 0.3, rz + 0.3, 0.12, 0), woodM, -0.36);
    put(new T.LatheGeometry([[1.5, -2.4], [1.55, -2.2], [0.7, -1.8], [0.55, -1.2], [0.9, -0.7], [1.9, -0.36]].map(q => new T.Vector2(...q)), 40), woodM, 0);
    const chev = (() => { const s = new T.Shape([[-0.12, 0.15], [0.1, 0], [-0.12, -0.15], [-0.04, 0]].map(q => new T.Vector2(...q))); return new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }).rotateX(-Math.PI / 2); })();
    for (let i = 0; i < 16; i++) { const m = new T.Mesh(chev, arrowM); table.add(m); arrows.push(m); }
  }

  /* ---------- scenery ---------- */
  const wob = (x, y, z, f) => Math.sin(x * f + z * 2.1) * Math.cos(z * f * 1.13 - y * 3) + 0.5 * Math.sin(x * f * 2.3 - z * f * 1.7 + y * 4);
  const rough = (g, amp, f) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + amp * wob(y, z, x, f), y + amp * 0.6 * wob(z, x, y, f), z + amp * wob(x, y, z, f)); } g.computeVertexNormals(); return g; };
  const lanterns = [], floats = [];
  function buildWorld() {
    const isle = (r, d, seg) => { const g = new T.Group(), a = new T.Mesh(rough(new T.CylinderGeometry(r, r * 0.12, d, seg || 26, 7), r * 0.035, 2.2 / Math.sqrt(r)), rockM), b = new T.Mesh(rough(new T.CylinderGeometry(r * 1.02, r * 0.97, 0.35, seg || 26, 1), 0.06, 1.4), grassM); a.position.y = -d / 2 - 0.1; b.receiveShadow = a.receiveShadow = true; g.add(a, b); return g; };
    const home = isle(9.6, 7, 34); home.position.y = -2.55; world.add(home);
    const cap = new T.LatheGeometry(new T.SplineCurve([[1, 0], [1.02, 0.12], [0.85, 0.42], [0.45, 0.7], [0.001, 0.78]].map(q => new T.Vector2(...q))).getPoints(18), 28), gill = new T.CylinderGeometry(1, 0.2, 0.14, 28, 1, true), stem = new T.LatheGeometry([[0.24, 0], [0.16, 0.5], [0.13, 1.2], [0.2, 2]].map(q => new T.Vector2(...q)), 14), crys = new T.LatheGeometry([[0, 0], [0.16, 0], [0.2, 0.55], [0.13, 0.86], [0, 1.1]].map(q => new T.Vector2(...q)), 6);
    const shroom = (x, y, z, s, t) => { const g = new T.Group(), k = [new T.Mesh(stem, stemM), new T.Mesh(cap, capM), new T.Mesh(gill, gillM)]; k[1].position.y = 1.9; k[2].position.y = 1.87; k.forEach(o => { o.castShadow = o.receiveShadow = true; g.add(o); }); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.set(t || 0, x * 3, (t || 0) * 0.7); return g; };
    for (const [x, z, s, t] of [[-7.6, -3.6, 1.6, 0.06], [-6.4, -5.4, 1.05, -0.1], [-8.4, -1.4, 0.7, 0.1], [7.4, -4, 1.9, -0.05], [8.3, -1.9, 0.9, 0.12], [5.7, -6.4, 0.9, 0.08], [-4.4, -7.4, 1.4, 0.05], [2.2, -8.2, 1.1, -0.08], [-8, 2, 0.6, 0], [8.2, 1.6, 0.6, 0]]) world.add(shroom(x, -2.4, z, s, t));
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = rnd(6.6, 9), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 4) continue; const m = new T.Mesh(crys, crystalM), s = rnd(0.35, 1.2); m.position.set(x, -2.5, z); m.scale.set(s, s * rnd(1, 1.8), s); m.rotation.set(rnd(-0.35, 0.35), a, rnd(-0.35, 0.35)); m.castShadow = true; world.add(m); }
    for (const [x, y, z, r] of [[-22, 1, -30, 4.5], [20, 0.5, -34, 5.5], [-9, -1, -46, 4], [34, -1, -22, 4], [-38, 4, -26, 5], [8, 1.5, -60, 7]]) { const g = isle(r, r * 1.1, 16); g.position.set(x, y, z); for (let i = 0; i < 4; i++) g.add(shroom(rnd(-0.6, 0.6) * r, 0.1, rnd(-0.6, 0.6) * r, rnd(0.6, 1.3) * r / 4, rnd(-0.1, 0.1))); world.add(g); floats.push({ g, y, p: x }); }
    const lg = new T.SphereGeometry(0.2, 20, 14).scale(1, 1.2, 1), tg = new T.CylinderGeometry(0.1, 0.13, 0.07, 16);
    const lights = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [-8.6 + 17.2 * t, 4.9 - Math.sin((t * 3 % 1) * Math.PI) * 0.85, -5.6 - Math.sin(t * Math.PI) * 1.8]; });
    const wire = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 49 }, (_, i) => { const t = i / 48; return V3(-8.6 + 17.2 * t, 5.12 - Math.sin((t * 3 % 1) * Math.PI) * 0.85, -5.6 - Math.sin(t * Math.PI) * 1.8); })), 120, 0.018, 5), new T.MeshStandardMaterial({ color: '#2a1a14' })); world.add(wire);
    lights.forEach(([x, y, z], i) => { const g = new T.Group(), a = new T.Mesh(lg, lanternM), b = new T.Mesh(tg, goldM), c = new T.Mesh(tg, goldM); b.position.y = 0.23; c.position.y = -0.23; g.add(a, b, c); g.position.set(x, y - 0.12, z); world.add(g); lanterns.push({ g, i }); });
  }
  let env = null;
  function applyWorld(id) {
    const w = W.WORLDS.find(x => x.id === id) || W.WORLDS[0];
    for (const k of ['top', 'mid', 'low', 'glowA', 'glowB', 'sun', 'sea']) U[k].value.set(w[k]);
    for (const k of ['aurora', 'stars', 'sunSize']) U[k].value = w[k];
    U.sunDir.value.set(...w.sunDir);
    feltM.color.set(w.felt); feltM.sheenColor.set(w.felt).lerp(C('#fff'), 0.35); woodM.color.set(w.wood).multiplyScalar(1.7); rockM.color.set(w.rock); grassM.color.set(w.grass);
    capM.color.set(w.cap); capM.emissive.set(w.cap); gillM.color.set(w.glowA); gillM.emissive.set(w.cap).lerp(C('#fff'), 0.3); crystalM.color.set(w.glowA); crystalM.emissive.set(w.glowA).lerp(C(w.cap), 0.35);
    aura.material.color.set(id === 'sunset' ? '#ff4d00' : '#ff9a12').multiplyScalar(1.7); key.color.set(w.key); key.intensity = w.keyI; rim.color.set(w.glowB); lamp.color.set(w.fill); bloom.strength = w.bloom;
    const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(50, 32, 24), skyMat));
    for (const [x, y, z, a, b, k] of [[-8, 12, 6, 7, 3, 5], [9, 10, 4, 3, 7, 4], [0, 14, -9, 10, 1.5, 6], [0, 5, 16, 12, 2, 1.6]]) { const m = new T.Mesh(new T.PlaneGeometry(a, b), new T.MeshBasicMaterial({ color: C(w.key).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    const pm = new T.PMREMGenerator(renderer); if (env) env.dispose(); env = pm.fromScene(s, 0.01, 0.1, 100); scene.environment = env.texture; pm.dispose();
    document.documentElement.style.setProperty('--sky', w.top);
  }

  /* ---------- particles, light and motion ---------- */
  let now = 0; const tw = new Set(), rings = [], o3 = new T.Object3D();
  const tween = (s, f, done, delay) => tw.add({ t0: now + (delay || 0), s: Math.max(0.01, s), f, done });
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2), out = t => 1 - (1 - t) ** 3;
  const N = 340, SH = [], shards = new T.InstancedMesh(new T.TetrahedronGeometry(0.1), new T.MeshPhysicalMaterial({ roughness: 0.15, clearcoat: 1, flatShading: true }), N);
  const Mx = 640, SP = [], spP = new Float32Array(Mx * 3), spC = new Float32Array(Mx * 3), spG = new T.BufferGeometry(); let shI = 0, spI = 0, shake = 0, amb = 0;
  { const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) { SH.push({ life: 0, p: V3(), v: V3(), r: new T.Euler(), w: V3(), s: 1 }); shards.setMatrixAt(i, z); shards.setColorAt(i, C('#fff')); } shards.frustumCulled = false; shards.castShadow = true; scene.add(shards); for (let i = 0; i < Mx; i++) { SP.push({ life: 0, max: 1, v: V3(), c: C('#000') }); spP[i * 3 + 1] = -99; } }
  spG.setAttribute('position', new T.BufferAttribute(spP, 3)); spG.setAttribute('color', new T.BufferAttribute(spC, 3));
  const dotT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#ffffffaa'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const sparks = new T.Points(spG, new T.PointsMaterial({ size: 0.17, map: dotT, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sparks.frustumCulled = false; scene.add(sparks);
  function spark(p, col, n, pow) { for (let i = 0; i < n; i++) { const s = SP[spI], a = rnd(0, TAU), e = rnd(0.2, 3) * pow; s.life = s.max = rnd(0.4, 1.2); s.f = 0; s.c.set(col); s.v.set(Math.cos(a) * e, rnd(0.3, 4) * pow, Math.sin(a) * e); spP.set([p.x, p.y, p.z], spI * 3); spI = (spI + 1) % Mx; } }
  function shatter(p, cols, n, pow) { for (let i = 0; i < n; i++) { const s = SH[shI], a = rnd(0, TAU), e = rnd(0.5, 3.6) * pow; s.life = rnd(1, 1.9); s.p.copy(p); s.v.set(Math.cos(a) * e, rnd(2, 6) * pow, Math.sin(a) * e); s.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); s.s = rnd(0.5, 1.6); shards.setColorAt(shI, C(cols[i % cols.length])); shI = (shI + 1) % N; } shards.instanceColor.needsUpdate = true; }
  const ringG = new T.RingGeometry(0.93, 1, 72).rotateX(-Math.PI / 2);
  function shock(p, col, size) { const m = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: C(col).multiplyScalar(1.6), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.position.copy(p); scene.add(m); rings.push({ m, t: 0, size }); }
  function boom(p, col, i) { flash.color.set(col); flash.position.copy(p).y += 0.8; flash.intensity = i * (calm ? 0.3 : 1); if (!calm) shake = Math.min(0.24, shake + i / 160); }

  /* ---------- seats, piles and hand ---------- */
  const seats = new Map(); let view = null, me = 0, region = { x: 0, y: 0, w: 1, h: 1 }, inMenu = true, pxPer = 0.01;
  const HAND_D = 5, MAXFAN = 13;
  const fans = new T.InstancedMesh(cardG, [edgeM, edgeM, edgeM], 7 * MAXFAN); fans.castShadow = true; fans.frustumCulled = false; fans.count = 0; scene.add(fans);
  const deckG = new T.Group(), pile = [], hand = new Map(), bombs = new Map(), extras = new Map(); scene.add(deckG);
  const deckAt = V3(-0.85, 0, 0.9), pileAt = V3(0.75, 0, 0.9), PS = 1.18;
  const halo = new T.Mesh(new T.RingGeometry(1.06, 1.17, 72).rotateX(-Math.PI / 2), glowM), haloIn = new T.PointLight('#fff', 5, 4, 1.6); halo.position.set(pileAt.x, 0.012, pileAt.z); haloIn.position.set(pileAt.x, 0.9, pileAt.z); scene.add(halo, haloIn);
  const edgeGlow = new T.MeshBasicMaterial({ color: C('#ffd36b').multiplyScalar(1.5), transparent: true, opacity: 0.95 });
  const HEXC = { red: '#ff4030', blue: '#3a8cff', green: '#35e070', yellow: '#ffc928' };

  /* Who sits where. Seat 0 is always your jester. The rest are the bots, or jesters when cast.all is on.
     With friends, cast.bots names the bot in each seat, and null there means a friend's jester. */
  const FLOOR = -0.14, cast = { all: false, who: W.JESTERS.map(j => Object.assign({}, j)), rev: 0 };
  const botAt = p => (!p || cast.all ? null : cast.bots ? (cast.bots[p] === undefined ? null : cast.bots[p]) : p - 1); // which bot sits here, or null for a jester
  const castKey = p => (botAt(p) !== null ? 'bot' + botAt(p) : ['jester', p, cast.rev].join());
  const drop = g => { scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); };
  function makeSeats(list) {
    const sig = list.join();
    if (seats.sig !== sig) {
      const old = new Map(seats); seats.clear(); seats.sig = sig;
      list.forEach(p => { const k = castKey(p), o = old.get(p); if (o && o.key === k) { old.delete(p); seats.set(p, o); return; } const g = botAt(p) !== null ? W.creature(botAt(p)) : W.jester(cast.who[p], p), u = g.userData; scene.add(g); seats.set(p, { g, key: k, count: 0 }); u.grow = calm ? 1 : 0.01; tween(0.5, t => { u.grow = Math.max(0.01, 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2); }, null, seats.size * 0.05); });
      for (const s of old.values()) drop(s.g); for (const [k, x] of extras) { scene.remove(x); extras.delete(k); } }
    const n = list.length, half = ({ 1: 0, 2: 34, 3: 52, 4: 64, 5: 74, 6: 82, 7: 88, 8: 92 }[n] + (L.wide ? 0 : n > 4 ? 14 : 0)) * Math.PI / 180;
    list.forEach((p, i) => {
      const s = seats.get(p), a = n < 2 ? 0 : -half + 2 * half * i / (n - 1), x = Math.sin(a), z = -Math.cos(a), g = s.g;
      s.a = a; s.pos = V3(x * (L.rx + 0.85), 0, z * (L.rz + 0.85)); s.fan = V3(x * (L.rx - 0.25), 0.3, z * (L.rz - 0.25)); s.plate = L.strip ? V3(s.pos.x, FLOOR + (g.userData.tall + 0.03) * L.size, s.pos.z) : L.wide ? V3(x * (L.rx - 0.85), 0.05, z * (L.rz - 0.55)) : V3(x * (L.rx - 0.4), 0.05, z * (L.rz - 0.62));
      Object.assign(g.userData, { size: L.size, floor: FLOOR }); g.position.set(s.pos.x, FLOOR, s.pos.z); g.scale.setScalar(L.size); g.lookAt(0, FLOOR, 0.6); g.updateMatrixWorld();
      g.userData.hold.copy(g.worldToLocal(s.fan.clone().setY(0.16))); s.top = V3(s.pos.x, FLOOR + g.userData.tall * L.size, s.pos.z);
    });
  }
  function drawFans() {
    let k = 0;
    for (const s of seats.values()) {
      const n = Math.min(s.count, MAXFAN, s.dealt === undefined ? 99 : s.dealt), f = s.g.rotation.y, sc = 0.44 * L.size, spread = Math.min(0.13, 0.9 / Math.max(1, n - 1));
      for (let i = 0; i < n; i++) { const t = i - (n - 1) / 2; o3.position.copy(s.fan); o3.rotation.set(0, 0, 0); o3.rotation.order = 'YXZ'; o3.rotation.y = f; o3.rotateX(-0.28); o3.rotateZ(-t * spread); o3.translateY(CH * sc * 0.5 - 0.2); o3.translateX(t * 0.055 * sc * 2); o3.translateZ(t * 0.012); o3.scale.setScalar(sc); o3.updateMatrix(); fans.setMatrixAt(k++, o3.matrix); }
    }
    fans.count = k; fans.instanceMatrix.needsUpdate = true;
  }
  const spot = p => (p === 'deck' ? deckAt.clone().setY(0.4) : p === 'discard' ? pileAt.clone().setY(0.4) : p === me ? V3(0, 0.6, L.rz + 0.9) : seats.has(p) ? seats.get(p).fan.clone().setY(0.8) : V3(0, 1, 0));
  const flat = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  function flight(mesh, from, to, qFrom, qTo, sTo, delay, arc, done) {
    const s0 = mesh.scale.x, spin = qFrom.clone(); mesh.visible = false;
    const twirl = arc > 1 ? (Math.random() < 0.5 ? -1 : 1) * TAU : 0, z = V3(0, 0, 1), tw1 = new T.Quaternion();
    tween(calm ? 0.01 : 0.46, t => { mesh.visible = true; const e = 1 - (1 - t) ** 1.6; mesh.position.lerpVectors(from, to, e); mesh.position.y += Math.sin(Math.PI * t ** 0.85) * arc; mesh.quaternion.slerpQuaternions(spin, qTo, ease(t)); if (twirl) mesh.quaternion.multiply(tw1.setFromAxisAngle(z, twirl * (1 - e))); mesh.scale.setScalar(s0 + (sTo - s0) * e); }, done, delay);
  }
  const facing = p => { const q = new T.Quaternion(); if (p === me) return camera.quaternion.clone(); if (seats.has(p)) return seats.get(p).g.quaternion.clone(); return q.copy(flat); };
  function addToPile(c, from, delay) {
    const i = pile.length, m = cardMesh(c, PS), q = flat.clone().multiply(new T.Quaternion().setFromAxisAngle(V3(0, 0, 1), i ? rnd(-0.28, 0.28) : 0.06)), y = 0.02;
    m.userData.card = c.id; m.userData.q = q; scene.add(m); pile.push(m);
    while (pile.length > 9) scene.remove(pile.shift());
    pile.forEach((x, k) => { x.userData.y = y + k * 0.024; if (x !== m) x.position.y = x.userData.y; });
    const to = V3(pileAt.x + rnd(-0.05, 0.05), m.userData.y, pileAt.z + rnd(-0.05, 0.05));
    if (from === null) { m.position.copy(to); m.quaternion.copy(q); return; }
    const h = from === me && hand.get(c.id), a = h ? h.position.clone() : spot(from), qa = h ? h.quaternion.clone() : facing(from).multiply(new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI));
    if (h) m.scale.setScalar(h.scale.x);
    flight(m, a, to, qa, q, PS, delay, 1.1, () => { if (!calm) tween(0.22, t => m.scale.setScalar(PS * (1 + 0.1 * Math.sin(t * Math.PI)))); const w = W.CARDS[c.kind].wild; spark(to.clone().setY(0.2), w ? '#c99bff' : HEXC[c.color], c.kind === 'number' ? 10 : 34, c.kind === 'number' ? 0.5 : 0.9); shock(to.clone().setY(0.06), w ? '#c99bff' : HEXC[c.color], c.kind === 'number' ? 1.5 : 2.6); if (c.kind !== 'number' && !calm) shake = Math.min(0.12, shake + 0.05); });
  }
  const bombG = new T.SphereGeometry(0.3, 36, 24), bombM = new T.MeshPhysicalMaterial({ color: '#1c1426', roughness: 0.22, metalness: 0.4, clearcoat: 1 }), fuseM = new T.MeshStandardMaterial({ color: '#c99a5c', roughness: 0.9 }), numT = {};
  const numTex = n => { if (!numT[n]) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '92px "Lilita One", Impact, sans-serif'; x.textAlign = 'center'; x.lineWidth = 14; x.lineJoin = 'round'; x.strokeStyle = '#1c0a14'; x.strokeText(n, 64, 96); x.fillStyle = n <= 2 ? '#ff6a4a' : '#fff'; x.fillText(n, 64, 96); numT[n] = tex(c, true); } return numT[n]; };
  function makeBomb() {
    const g = new T.Group(), b = new T.Mesh(bombG, bombM), n = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 0.1, 20), goldM), f = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V3(0, 0.33, 0), V3(0.03, 0.48, 0), V3(0.14, 0.54, 0), V3(0.2, 0.62, 0)]), 12, 0.022, 8), fuseM), num = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false }));
    n.position.y = 0.3; num.scale.setScalar(0.42); num.renderOrder = 5; [b, n, f].forEach(o => { o.castShadow = true; }); g.add(b, n, f, num); g.userData = { num, count: 0, pop: 0, air: 0, arc: 0.3, s: 0.5, s0: 0.5 }; scene.add(g); return g;
  }
  /* ---------- the glow around whoever's turn it is ---------- */
  const auraT = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 128); [[0, '#fff'], [0.55, '#fffffff0'], [0.7, '#ffffffa0'], [0.86, '#ffffff38'], [1, '#fff0']].forEach(q => g.addColorStop(...q)); x.fillStyle = g; x.fillRect(-128, -128, 256, 256);
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 14; i++) { x.save(); x.rotate(i / 14 * TAU); const r = x.createLinearGradient(0, 60, 0, 128); r.addColorStop(0, '#0000'); r.addColorStop(1, '#000c'); x.fillStyle = r; x.beginPath(); x.moveTo(0, 50); x.lineTo(-17, 128); x.lineTo(17, 128); x.fill(); x.restore(); }
    return new T.CanvasTexture(c);
  })();
  const aura = new T.Sprite(new T.SpriteMaterial({ map: auraT, color: C('#ff9a12').multiplyScalar(1.7), transparent: true, depthWrite: false, opacity: 0 })), auraL = new T.PointLight('#ffc04a', 0, 5, 1.4), auraTo = V3(), auraDir = V3();
  aura.visible = false; scene.add(aura, auraL);
  function stepAura(dt, turn) {
    const s = seats.get(turn), mine = turn === me && meG && meG.visible, on = !inMenu && view && view.winner === null && (s || mine); let size = 0;
    if (on) {
      if (mine) { size = meBox.h * pxPer * 1.3 * 1.75; place(meBox.x, meBox.y - meBox.h * 0.45, HAND_D * 1.3, auraTo); } // behind your jester, which sits close to the camera
      else { size = s.g.userData.tall * L.size * 1.95; auraTo.copy(s.pos).setY(FLOOR + s.g.userData.tall * L.size * 0.55); auraDir.subVectors(auraTo, camera.position).normalize(); auraTo.addScaledVector(auraDir, 0.8 * L.size); }
      if (aura.userData.p !== turn) { aura.userData.p = turn; aura.userData.at = 0; aura.position.copy(auraTo); if (s && !calm) { shock(s.pos.clone().setY(0.1), '#ffc04a', 1.9 * L.size); spark(s.top, '#ffd36b', 16, 0.6); } }
    } else aura.userData.p = null;
    const u = aura.userData; u.at = Math.max(0, Math.min(1, (u.at || 0) + (on ? dt * 4 : -dt * 4))); aura.visible = u.at > 0; auraL.intensity = 0; if (!aura.visible) return;
    const beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(now * 3.6);
    if (on) { aura.position.lerp(auraTo, calm ? 1 : 1 - Math.exp(-dt * 14)); u.size = size; }
    aura.scale.setScalar(u.size * (0.7 + 0.3 * out(u.at)) * (0.97 + 0.07 * beat)); aura.material.opacity = u.at * (0.78 + 0.22 * beat); if (!calm) aura.material.rotation = now * 0.25;
    if (on && s) { auraL.position.copy(s.top).setY(s.top.y + 0.5).addScaledVector(auraDir, -0.9); auraL.intensity = u.at * (7 + 4 * beat); if (!calm && Math.random() < dt * 16) { const q = SP[spI], a = rnd(0, TAU); q.life = q.max = rnd(0.7, 1.4); q.f = 1; q.c.set('#ffcf5c'); q.v.set(0, rnd(0.7, 1.5), 0); spP.set([s.pos.x + Math.cos(a) * 0.85 * L.size, FLOOR + rnd(0.1, 0.8), s.pos.z + Math.sin(a) * 0.85 * L.size], spI * 3); spI = (spI + 1) % Mx; } }
  }
  /* ---------- bombs: each floats by whoever holds it, and is thrown in an arc when it changes hands ---------- */
  const bombTo = V3();
  function stepBombs(dt) {
    for (const g of bombs.values()) {
      const u = g.userData, hot = u.count <= 2, held = !u.to && meBox; let size = L.size;
      if (held) { const slim = innerWidth <= 760; place(meBox.x + meBox.h * ((slim ? -0.46 : 0.62) + u.k * 0.42), meBox.y - meBox.h * (slim ? 0.24 : 0.42), HAND_D * (slim ? 0.96 : 1.02), bombTo); size = meBox.h * 0.4 * pxPer * 1.02 / 0.6; } else if (u.to) bombTo.copy(u.to);
      if (u.air < 1) { u.air = calm ? 1 : Math.min(1, u.air + dt / 0.6); const e = ease(u.air); g.position.lerpVectors(u.from, bombTo, e); g.position.y += Math.sin(Math.PI * u.air) * u.arc; u.s = u.s0 + (size - u.s0) * e; if (u.air === 1) { spark(bombTo, '#ffb03a', 26, 0.7); u.pop = 1; } } else { g.position.copy(bombTo); u.s = size; }
      u.pop = Math.max(0, u.pop - dt * 2.6);
      const b = 1 + (calm ? 0 : Math.max(0, Math.sin(now * (hot ? 13 : 6))) * (hot ? 0.13 : 0.05) + Math.sin(u.pop * Math.PI) * 0.4); g.scale.setScalar(b * u.s); g.rotation.z = calm ? 0 : u.air < 1 ? Math.sin(u.air * Math.PI) * 0.7 : Math.sin(now * 5) * 0.08; g.children[0].material = hot ? hotM : bombM;
      if (Math.random() < dt * (u.air < 1 ? 160 : 50)) { const s = SP[spI], k = u.s / L.size; s.life = s.max = rnd(0.2, 0.5); s.f = 0; s.c.set(Math.random() < 0.5 ? '#ffd24a' : '#ff7a2a'); s.v.set(rnd(-0.6, 0.6) * k, rnd(0.4, 1.6) * k, rnd(-0.6, 0.6) * k); spP.set([g.position.x + 0.2 * u.s, g.position.y + 0.62 * u.s, g.position.z], spI * 3); spI = (spI + 1) % Mx; }
    }
    hotM.emissiveIntensity = 0.1 + 0.45 * Math.abs(Math.sin(now * 6.5));
  }
  const statusMesh = {
    freeze() { const m = new T.Mesh(rough(new T.IcosahedronGeometry(1, 1).scale(0.95, 1.1, 0.85), 0.04, 3), new T.MeshPhysicalMaterial({ color: '#bdeeff', roughness: 0.06, transparent: true, opacity: 0.34, clearcoat: 1, flatShading: true, emissive: '#3aa8e8', emissiveIntensity: 0.25, depthWrite: false })); m.position.y = 0.75; return m; },
    trap() { const g = new T.Group(), st = new T.MeshPhysicalMaterial({ color: '#aab2bd', roughness: 0.25, metalness: 0.95 }), r = new T.Mesh(new T.TorusGeometry(0.72, 0.06, 12, 48).rotateX(Math.PI / 2), st), k = new T.ConeGeometry(0.07, 0.24, 8); g.add(r); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, m = new T.Mesh(k, st); m.position.set(Math.cos(a) * 0.72, 0.13, Math.sin(a) * 0.72); m.rotation.set(-Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4); g.add(m); } g.position.y = 0.55; return g; },
    smoke() { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#cbb9dd', roughness: 1, transparent: true, opacity: 0.55, depthWrite: false }), b = new T.IcosahedronGeometry(1, 2); for (let i = 0; i < 9; i++) { const o = new T.Mesh(b, m), a = i / 9 * TAU; o.position.set(Math.cos(a) * 0.55, 0.35 + (i % 3) * 0.16, 0.75 + Math.sin(a) * 0.25); o.scale.setScalar(0.24 + (i % 4) * 0.05); g.add(o); } return g; },
    mind() { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: C('#ff7fd0').multiplyScalar(1.4) }); for (let i = 0; i < 3; i++) { const o = new T.Mesh(new T.TorusGeometry(0.42 + i * 0.13, 0.018, 8, 48).rotateX(Math.PI / 2), m); o.position.y = i * 0.1; g.add(o); } g.position.y = 1.42; return g; },
    silence() { const m = new T.Mesh(new T.TorusGeometry(0.5, 0.075, 6, 40).scale(1, 0.55, 1).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#d9c9a5', roughness: 0.9 })); m.position.y = 0.72; return m; },
  };

  /* ---------- camera ---------- */
  const pt = V3();
  const toPx = v => { pt.copy(v).project(camera); return { x: (pt.x + 1) / 2 * innerWidth, y: (1 - pt.y) / 2 * innerHeight }; };
  function layout(r) {
    region = r; const wide = r.w / r.h > 1.15;
    const was = L && L.key, seatsN = seats.size, big = seatsN > 4;
    const strip = innerHeight <= 520 && r.w / r.h > 3 && !inMenu; // a phone held sideways: long, shallow table
    L = strip ? { wide, rx: 5.6, rz: 2.3, size: big ? 1.3 : 1.55, tilt: 0.4 } : wide ? { wide, rx: big ? 5.2 : 4.3, rz: big ? 3.1 : 2.8, size: big ? 1.22 : 1.5, tilt: inMenu ? 0.27 : 0.5 } : { wide, rx: big ? 3 : 2.75, rz: big ? 4.1 : 3.1, size: big ? 1.08 : 1.25, tilt: inMenu ? 0.36 : big ? 0.82 : 0.7 };
    L.strip = strip; document.body.classList.toggle('strip', strip); L.key = [L.rx, L.rz, L.size].join();
    if (was !== L.key) buildTable();
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h);
    if (seatsN) makeSeats([...seats.keys()]);
    const pts = [V3(L.rx + 0.5, 0, 0), V3(-L.rx - 0.5, 0, 0), V3(0, 0, inMenu ? 0.6 : L.rz + 0.1)];
    for (const s of seats.values()) { pts.push(s.top.clone().add(V3(0, strip ? 1.45 : 0.1, 0))); for (const d of [-1, 1]) pts.push(s.pos.clone().add(V3(d * 0.7 * L.size, 0.5, 0))); }
    let best = null;
    for (let d = 7; d < 34; d += 0.35) { // nearest distance, best height, at which everything fits the free area
      for (let ty = -1.2; ty <= 1.6; ty += 0.2) {
        aim(d, ty); let ok = true;
        for (const p of pts) { const q = toPx(p); if (q.x < r.x + 4 || q.x > r.x + r.w - 4 || q.y < r.y + 4 || q.y > r.y + r.h - 2) { ok = false; break; } }
        if (ok) { best = [d, ty]; break; }
      }
      if (best) break;
    }
    cam = best || [30, 0]; settle(); if (!shot || calm) shot = goal();
    pxPer = 2 * HAND_D * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) / r.h;
    drawFans();
  }
  let cam = [14, 0];
  /* The camera glides from its last framing to the new one. Anything measured for the interface uses the settled framing. */
  let shot = null; const goal = () => ({ d: cam[0], ty: cam[1], e: L.tilt, x: region.x, y: region.y, w: region.w, h: region.h }), settle = () => aim(cam[0], cam[1]);
  function glide(dt) { const g = goal(), k = calm ? 1 : 1 - Math.exp(-dt * 4.2); for (const n in g) shot[n] += (g[n] - shot[n]) * k; }
  function aim(d, ty, yaw, e, r) { if (e === undefined) e = L.tilt; r = r || region; const a = yaw || 0; camera.aspect = r.w / r.h; camera.setViewOffset(r.w, r.h, -r.x, -r.y, innerWidth, innerHeight); camera.position.set(Math.sin(a) * Math.cos(e) * d, ty + Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d); camera.lookAt(0, ty, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }

  /* A DOM box in pixels becomes a card held just in front of the camera. */
  const fwd = V3(), right = V3(), up = V3(), ray = V3();
  function place(cx, cy, depth, outv) {
    pt.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2, 0.5).unproject(camera); ray.copy(pt).sub(camera.position).normalize(); camera.getWorldDirection(fwd);
    return outv.copy(camera.position).addScaledVector(ray, depth / ray.dot(fwd));
  }
  const faceDown = flat.clone().multiply(new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI));
  function stepHand(dt) {
    const box = document.getElementById('hand'); if (!box || inMenu) return;
    camera.updateMatrixWorld();
    const k = calm ? 1 : 1 - Math.exp(-dt * 14), q = camera.quaternion, target = V3(), t = now;
    [...box.children].forEach((b, i) => {
      const m = hand.get(+b.dataset.card); if (!m) return;
      const r = b.getBoundingClientRect(), hot = b.matches(':hover') || b.matches(':focus-visible'), u = m.userData; u.rise = (u.rise || 0) + ((hot ? 1 : 0) - (u.rise || 0)) * k;
      place(r.left + r.width / 2, r.top + r.height / 2 - u.rise * 12, HAND_D - i * 0.012 - u.rise * 0.35, target);
      const s = r.width * pxPer * (HAND_D - i * 0.012) / HAND_D;
      if (u.fresh) { u.fresh = false; m.position.copy(u.from); m.scale.setScalar(PS); u.wait = now + u.delay; m.quaternion.copy(faceDown); }
      if (now < (u.wait || 0)) return;
      const kk = u.wait ? (calm ? 1 : 1 - Math.exp(-dt * 9)) : k; m.position.lerp(target, kk); m.scale.setScalar(m.scale.x + (s - m.scale.x) * kk);
      o3.quaternion.copy(q); o3.rotateY(0.05 * Math.sin(t * 1.1 + i) * (calm ? 0 : 1) + u.rise * 0.16); o3.rotateX(-0.04 + u.rise * 0.1); m.quaternion.slerp(o3.quaternion, kk);
      if (u.glow) { u.glow.visible = u.ok; }
    });
  }

  /* ---------- your jester, sitting by your hand ---------- */
  let meG = null, meKey = '', meBox = null, dealAt = -9, dealEnd = -9, fidget = 2; const meLook = V3();
  const folk = () => [...[...seats].map(([p, s]) => [p, s.g]), ...(meG && !inMenu ? [[me, meG]] : [])];
  function stepMe(dt) {
    const on = !inMenu && !!meBox && !!view; if (meG) meG.visible = on; if (!on) return;
    if (!meG || meKey !== castKey(0)) { const o = meG && meG.userData; if (meG) drop(meG); meG = W.jester(cast.who[0], 0); meKey = castKey(0); meG.traverse(x => { x.castShadow = false; }); if (o) meG.userData.party = o.party; meG.userData.cards = 0; scene.add(meG); }
    const u = meG.userData, turn = view.turn && view.turn.p === me && view.winner === null; place(meBox.x, meBox.y, HAND_D * 1.04, meG.position);
    u.size = meBox.h * pxPer * 1.04 / 2; u.floor = meG.position.y; u.active = false; meG.quaternion.copy(camera.quaternion); meG.rotateX(0.12); meG.rotateY(meBox.x < innerWidth / 2 ? 0.3 : -0.3);
    camera.getWorldDirection(fwd); right.crossVectors(fwd, up.set(0, 1, 0)).normalize(); meLook.copy(meG.position).addScaledVector(fwd, -2.4).addScaledVector(right, turn ? 0.3 : 2.4 + Math.sin(now * 0.5)); meLook.y += turn ? 0.2 : 0.9;
    W.poseCreature(meG, now, dt, meLook, calm);
  }

  /* ---------- frame ---------- */
  let prev = null, slow = 16, frames = 0, drawn = -1e9; const lookAt = V3(0, 0.3, 0);
  function frame(ms) {
    requestAnimationFrame(frame);
    if (!L) return;
    const raw = prev === null ? 16 : ms - prev; prev = ms; const dt = Math.min(raw, 60) / 1000; now += dt; if (!calm) U.time.value = now;
    if (++frames > 40 && document.visibilityState === 'visible') { slow = slow * 0.95 + raw * 0.05; if (slow > 36 && ratio > 0.8 && frames > 100) { ratio = Math.max(0.75, ratio * 0.8); frames = 0; slow = 16; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); composer.setPixelRatio(ratio); composer.setSize(innerWidth, innerHeight); drawn = -Infinity; } }
    for (const t of [...tw]) { if (now < t.t0) continue; const k = Math.min(1, (now - t.t0) / t.s); t.f(k); if (k === 1) { tw.delete(t); if (t.done) t.done(); } }
    const turn = view && view.turn ? view.turn.p : null;
    lookAt.copy(turn !== null && turn !== undefined && !inMenu ? (turn === me ? V3(0, 1, L.rz + 2) : seats.has(turn) ? seats.get(turn).pos : pileAt) : camera.position);
    for (const [p, s] of seats) { s.g.userData.active = p === turn && !inMenu; W.poseCreature(s.g, now, dt, s.g.userData.active ? pileAt : lookAt, calm); }
    if (now < dealEnd + 0.2) { let i = 0; for (const s of seats.values()) s.dealt = now > dealEnd ? undefined : Math.max(0, Math.floor((now - dealAt - i++ * 0.03) / 0.12)); drawFans(); }
    if (inMenu && !calm && now > fidget) { fidget = now + rnd(1.4, 3); const l = [...seats.values()], u = l[Math.floor(Math.random() * l.length)].g.userData, m = ['happy', 'shock', 'worry', 'angry', 'happy'][Math.floor(Math.random() * 5)]; u.mood = m; if (Math.random() < 0.4) W.react({ userData: u }, m === 'happy' ? 'jump' : 'flinch'); tween(1.5, () => {}, () => { if (u.mood === m) u.mood = 'idle'; }); }
    const dir = view ? -view.dir : -1;
    arrows.forEach((m, i) => { const a = i / arrows.length * TAU - (calm ? 0 : now * 0.22 * dir), rx = L.rx * 0.72, rz = L.rz * 0.72; m.position.set(Math.cos(a) * rx, 0.01, Math.sin(a) * rz); m.rotation.y = Math.atan2(-Math.cos(a) * rz * -dir, Math.sin(a) * rx * dir); });
    lanterns.forEach(({ g, i }) => { if (!calm) g.rotation.z = Math.sin(now * 1.1 + i) * 0.09; }); if (!calm) floats.forEach(f => { f.g.visible = inMenu; f.g.position.y = f.y + Math.sin(now * 0.4 + f.p) * 0.35; });
    for (const [k, x] of extras) if (/mind/.test(k)) x.rotation.y = now * 2; else if (/smoke/.test(k)) x.rotation.y = Math.sin(now) * 0.15;
    for (let i = 0; i < N; i++) { const s = SH[i]; if (s.life <= 0) continue; s.life -= dt; s.v.y -= 12 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < 0.05 && s.v.y < 0 && (s.p.x / L.rx) ** 2 + (s.p.z / L.rz) ** 2 < 1) { s.p.y = 0.05; s.v.y *= -0.42; s.v.x *= 0.7; s.v.z *= 0.7; } o3.position.copy(s.p); o3.rotation.set(s.r.x += s.w.x * dt, s.r.y += s.w.y * dt, s.r.z += s.w.z * dt); o3.scale.setScalar(s.life <= 0 ? 0 : s.s * Math.min(1, s.life * 2.5)); o3.updateMatrix(); shards.setMatrixAt(i, o3.matrix); } shards.instanceMatrix.needsUpdate = true; o3.scale.setScalar(1);
    if (!calm && (amb += dt) > 0.1) { amb = 0; const s = SP[spI]; s.life = s.max = rnd(3, 6); s.c.copy(U.glowA.value).lerp(U.glowB.value, Math.random()).multiplyScalar(0.6); s.v.set(rnd(-0.15, 0.15), rnd(0.15, 0.5), rnd(-0.15, 0.15)); s.f = 1; spP.set([rnd(-9, 9), rnd(-2, 1), rnd(-8, 3)], spI * 3); spI = (spI + 1) % Mx; }
    for (let i = 0; i < Mx; i++) { const s = SP[i]; if (s.life <= 0) continue; s.life -= dt; if (!s.f) s.v.y -= 4 * dt; spP[i * 3] += s.v.x * dt; spP[i * 3 + 1] += s.v.y * dt; spP[i * 3 + 2] += s.v.z * dt; const a = s.life <= 0 ? 0 : Math.sin(Math.min(1, s.life / s.max) * Math.PI * (s.f ? 1 : 0.5)) * 1.7; spC[i * 3] = s.c.r * a; spC[i * 3 + 1] = s.c.g * a; spC[i * 3 + 2] = s.c.b * a; if (s.life <= 0) spP[i * 3 + 1] = -99; } spG.attributes.position.needsUpdate = spG.attributes.color.needsUpdate = true;
    for (let i = rings.length; i--;) { const r = rings[i]; r.t += dt / 0.7; const e = out(Math.min(1, r.t)); r.m.scale.setScalar(0.2 + e * r.size); r.m.material.opacity = (1 - e) * 0.8; if (r.t >= 1) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); } }
    flash.intensity *= Math.exp(-dt * 6); shake *= Math.exp(-dt * 7); halo.material.opacity = 0.8 + (calm ? 0 : 0.2 * Math.sin(now * 2.2));
    glide(dt); aim(shot.d, shot.ty, inMenu && !calm ? Math.sin(now * 0.12) * 0.16 : 0, shot.e, shot); stepHand(dt); stepMe(dt); stepAura(dt, turn); stepBombs(dt);
    const cx = camera.position.x, cy = camera.position.y; if (shake > 0.002) { camera.position.x += rnd(-1, 1) * shake; camera.position.y += rnd(-1, 1) * shake; }
    if (ms - drawn >= S.pace) { drawn = ms; composer.render(); } camera.position.x = cx; camera.position.y = cy;
  }
  const hotM = bombM.clone(); hotM.emissive = C('#ff2a10');

  let studio = null;
  function picture(g, mood, size) {
    if (!studio) { studio = { s: new T.Scene(), c: new T.PerspectiveCamera(26, 1, 0.1, 30) }; studio.s.background = C('#4a2a5c'); const k = new T.DirectionalLight('#fff', 2.4); k.position.set(-2, 3, 4); studio.s.add(k, new T.HemisphereLight('#ffe9ff', '#4a2a5c', 0.7)); }
    const { s, c } = studio, u = g.userData, hat = !!u.setHat, y = u.headY + (hat ? 0.62 : 0.45), z = V3(0.4, y, 9); s.environment = scene.environment; u.cards = 0; u.mood = mood; s.add(g); g.updateMatrixWorld();
    for (let j = 0; j < 45; j++) { u.blink = 9; W.poseCreature(g, 0, 0.03, z, true); } u.arms.forEach(a => { a.g.visible = false; });
    renderer.setPixelRatio(1); renderer.setSize(size, size, false); c.position.set(0.5, y + 0.2, hat ? 5.1 : 4.3); c.lookAt(0, y, 0); renderer.render(s, c); s.remove(g); return canvas.toDataURL('image/webp', 0.92);
  }
  const restore = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); if (L && shot) composer.render(); };

  /* ---------- used by the interface ---------- */
  const iconT = {};
  function iconTex(id, cb) { // icons are SVG without text, so they can be drawn straight onto a texture
    if (iconT[id]) return cb(iconT[id]);
    const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 90, 10, 128, 128, 128); g.addColorStop(0, '#fffbe8'); g.addColorStop(1, '#f1c878'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.drawImage(im, 46, 46, 164, 164); cb(iconT[id] = tex(c, true)); };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(A.item(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '));
  }
  const RAR = { common: ['#9fe0ff', '#4aa8ff'], rare: ['#e2a6ff', '#a44dff'], legendary: ['#ffe28a', '#ff9d1f'] };
  const S = {
    /* view: one player's view. moods: temporary expressions by player. */
    sync(v, moodOf) {
      const list = []; for (let i = 1; i < v.players.length; i++) list.push((v.me + i) % v.players.length);
      const change = seats.sig !== list.join(); view = v; me = v.me; mult = v.cfg.penaltyX; inMenu = false;
      if (change) { makeSeats(list); layout(region); }
      let redraw = change;
      for (const p of v.players) { const s = seats.get(p.id); if (!s) continue; const n = p.count === null ? 6 : p.count; if (n !== s.count) { s.count = n; redraw = true; } s.g.userData.mood = moodOf(p); s.g.userData.cards = n; for (const k in statusMesh) { const id = p.id + k, on = !!p.status[k]; if (on && !extras.has(id)) { const m = statusMesh[k](); extras.set(id, m); s.g.add(m); } else if (!on && extras.has(id)) { s.g.remove(extras.get(id)); if (k === 'freeze') shatter(s.top.clone().setY(1), ['#bdeeff', '#ffffff'], 26, 0.7); extras.delete(id); } } }
      if (redraw) drawFans(); if (meG) meG.userData.mood = moodOf(v.players[me]);
      fans.material = mats(null).map((m, i) => (i === 0 ? cardMat(null, 1) : m));
      const h = Math.min(20, Math.ceil(v.deck / 5)); if (deckG.children.length !== h) { while (deckG.children.length > h) deckG.remove(deckG.children[deckG.children.length - 1]); while (deckG.children.length < h) { const i = deckG.children.length, m = cardMesh(null, PS); m.quaternion.copy(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, Math.sin(i * 5) * 0.03))); m.position.set(deckAt.x, 0.02 + i * 0.028, deckAt.z); deckG.add(m); } }
      if (!pile.some(m => m.userData.card === v.top.id) || pile[pile.length - 1].userData.card !== v.top.id) addToPile(v.top, null);
      const c = C(HEXC[v.color]); glowM.color.copy(c).multiplyScalar(1.7); haloIn.color.copy(c);
      const ids = new Set(v.hand.map(x => x.id)), mine = !!(v.wait && v.wait.mine && v.wait.kind === 'turn'), legal = new Set(v.legal); let fresh = 0;
      for (const [id, m] of hand) if (!ids.has(id)) { scene.remove(m); hand.delete(id); }
      for (const x of v.hand) {
        let m = hand.get(x.id);
        if (!m) { m = cardMesh(x, PS); m.castShadow = m.receiveShadow = false; Object.assign(m.userData, { fresh: true, from: deckAt.clone().setY(0.6), delay: calm ? 0 : fresh++ * (now < dealEnd ? 0.12 : 0.07) }); const g = new T.Mesh(cardG, edgeGlow); g.scale.set(1.075, 1.055, 0.4); g.position.z = -0.012; m.userData.glow = g; g.visible = false; m.add(g); scene.add(m); hand.set(x.id, m); m.userData.dim = null; }
        const dim = mine && !legal.has(x.id); m.userData.ok = mine && legal.has(x.id); if (m.userData.dim !== dim) { m.userData.dim = dim; m.material = mats(x, dim); }
      }
      const per = {}; const live = new Set(v.bombs.map(b => b.id)); for (const [id, g] of bombs) if (!live.has(id)) { scene.remove(g); bombs.delete(id); }
      for (const b of v.bombs) {
        const k = per[b.p] = (per[b.p] || 0) + 1, s = seats.get(b.p); let g = bombs.get(b.id);
        if (!g) { g = makeBomb(); g.position.set(0, 4, 0); g.userData.from = g.position.clone(); bombs.set(b.id, g); }
        const u = g.userData; if (u.p !== undefined && u.p !== b.p) Object.assign(u, { air: 0, arc: 1.5, from: g.position.clone(), s0: u.s }); u.p = b.p; u.k = k - 1;
        u.to = s ? s.pos.clone().multiplyScalar(0.93).setY(1.25 * L.size + k * 0.1).add(V3((s.pos.x > 0.1 ? -1 : 1) * (0.75 + (k - 1) * 0.55) * L.size, 0, 0.1)) : null; // null: yours, held next to your jester
        if (u.count !== b.count) { if (u.count) u.pop = 1; u.count = b.count; u.num.material.map = numTex(b.count); u.num.material.needsUpdate = true; }
      }
    },
    play(p, c) { S.act(p, 'throw'); const i = pile.findIndex(m => m.userData.card === c.id); if (i >= 0) { scene.remove(pile[i]); pile.splice(i, 1); } addToPile(c, p, p === me || calm ? 0 : 0.17); },
    /* Card backs flying between two places: 'deck', 'discard' or a player. */
    fly(a, b, n, step) { if (a === 'deck') S.act(b, 'grab'); for (let i = 0; i < n; i++) { const m = cardMesh(null, 0.8), q = flat.clone(); scene.add(m); m.position.copy(spot(a)); flight(m, spot(a), spot(b), q, b === me ? camera.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI)) : facing(b).multiply(new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI)), 0.6, i * (step || 0.07), 0.9, () => scene.remove(m)); } },
    blast(p) { S.act(p, 'flinch'); const s = seats.get(p), at = s ? s.pos.clone().setY(0.9) : V3(0, 0.5, L.rz * 0.6); boom(at, '#ff8a2a', 60); shatter(at, ['#2a1f2e', '#5a4a55', '#ff7a2a'], 60, 1.2); spark(at, '#ffb03a', 90, 1.6); spark(at, '#ff4a1a', 60, 1.1); shock(at, '#ffb03a', 5); shock(at.clone().setY(0.05), '#ff6a2a', 7); const m = new T.Mesh(new T.IcosahedronGeometry(1, 3), new T.MeshBasicMaterial({ color: C('#ff8a2a').multiplyScalar(1.5), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.position.copy(at); scene.add(m); tween(0.5, t => { m.scale.setScalar(0.3 + out(t) * 1.1); m.material.opacity = 1 - t; }, () => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); },
    /* A medallion rises from the user, spins, and strikes the target. */
    coin(id, p, target) {
      S.act(p, target === null || target === undefined ? 'jump' : 'point'); if (target !== null && target !== undefined) tween(0.01, () => {}, () => S.act(target, 'flinch'), 1.1);
      const r = RAR[W.ITEM[id].rarity]; iconTex(id, t => {
        const g = new T.Group(), f = new T.MeshPhysicalMaterial({ map: t, roughness: 0.3, clearcoat: 1, metalness: 0.1 }), disc = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 0.1, 56), [goldM, f, f]), hoop = new T.Mesh(new T.TorusGeometry(0.64, 0.08, 16, 64).rotateX(Math.PI / 2), goldM); disc.rotation.y = hoop.rotation.y = Math.PI / 2; const inner = new T.Group(); inner.add(disc, hoop); inner.rotation.x = Math.PI / 2; g.add(inner); scene.add(g); disc.castShadow = true;
        const a = spot(p), mid = V3(0, 1.5, L.rz * 0.55), b = target === null || target === undefined ? null : spot(target); g.position.copy(a);
        tween(calm ? 0.3 : 0.45, k => { const e = out(k); g.position.lerpVectors(a, mid, e); g.scale.setScalar((0.3 + e * 1.1)); g.quaternion.copy(camera.quaternion); g.rotateY((1 - e) * (calm ? 0 : 7)); }, () => { spark(mid, r[0], 46, 1); boom(mid, r[1], 14); shock(mid, r[1], 3); });
        tween(0.35, k => { g.quaternion.copy(camera.quaternion); if (b) { g.position.lerpVectors(mid, b, k * k); g.scale.setScalar(1.4 - k * 0.7); } else g.scale.setScalar(1.4 * (1 - k)); g.rotateY(calm ? 0 : k * 6); }, () => { scene.remove(g); hoop.geometry.dispose(); disc.geometry.dispose(); f.dispose(); if (b) { spark(b, r[0], 50, 1.1); shock(b, r[1], 2.6); boom(b, r[1], 18); } }, 0.8);
        if (id === 'apocalypse') { for (let i = 0; i < 9; i++) tween(0.6, () => {}, () => { const q = V3(rnd(-3, 3), 0.1, rnd(-2, 2)); boom(q, '#ff5a1a', 26); spark(q, '#ff8a2a', 26, 1.1); shock(q, '#ff6a2a', 2.4); }, 0.7 + i * 0.1); }
        if (id === 'dragon') for (let i = 0; i < 40; i++) tween(0.02, () => {}, () => { const a = -2.6 + i * 0.055; spark(V3(Math.sin(a) * L.rx * 0.9, 0.7, -Math.abs(Math.cos(a)) * L.rz * 0.9), i % 2 ? '#ff7a2a' : '#ffd24a', 9, 0.8); }, 0.8 + i * 0.02);
      });
    },
    shield(p, id) { const at = seats.has(p) ? seats.get(p).pos.clone().setY(0.6) : V3(0, 0.3, L.rz * 0.8), col = id === 'mirror' ? '#d9f6ff' : id === 'bandage' ? '#ffd0a8' : '#5fd0ff', m = new T.Mesh(new T.IcosahedronGeometry(1.15, 2), new T.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.5, transparent: true, opacity: 0.4, roughness: 0.05, metalness: id === 'mirror' ? 0.9 : 0, flatShading: true, clearcoat: 1, depthWrite: false })); m.position.copy(at); scene.add(m); shock(at, col, 3); spark(at, col, 40, 1); tween(0.9, t => { m.scale.setScalar(0.4 + out(Math.min(1, t * 3)) * 0.75 * L.size); m.material.opacity = 0.45 * (1 - t); m.rotation.y = t * 1.5; }, () => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); },
    blackhole(ids) { const g = new T.Group(), b = new T.Mesh(new T.SphereGeometry(0.62, 40, 28), new T.MeshBasicMaterial({ color: '#000' })), d = new T.Mesh(new T.RingGeometry(0.72, 1.9, 80, 4), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform float time;void main(){float r=length(p.xy),a=atan(p.y,p.x);float s=.55+.45*sin(a*3.+r*9.-time*9.);gl_FragColor=vec4(mix(vec3(1.9,.8,.25),vec3(.9,.3,1.8),(r-.7)/1.2)*s,(1.-smoothstep(.75,1.9,r))*1.2);}' })); d.rotation.x = -1.15; g.add(b, d); g.position.set(0, 1.4, 1); scene.add(g); tween(1.3, t => g.scale.setScalar(Math.max(0.01, Math.sin(Math.min(1, t * 1.05) * Math.PI) ** 0.6 * 1.15)), () => { scene.remove(g); b.geometry.dispose(); d.geometry.dispose(); spark(V3(0, 1.5, 0), '#c98aff', 80, 1.5); }); ids.forEach(p => { S.fly(p, 'discard', 3, 0.06); setTimeout(() => S.fly('discard', p, 3, 0.06), 650); }); },
    rewind() { for (let i = 0; i < 5; i++) tween(0.01, () => {}, () => shock(V3(0, 0.1 + i * 0.25, 0), i % 2 ? '#ffe28a' : '#7fe0ff', 7 - i), i * 0.1); boom(V3(0, 1, 0), '#7fe0ff', 26); },
    win(p, loser) { for (const [k, g] of folk()) { g.userData.party = k === p; if (k === loser && g.userData.setHat) g.userData.setHat('loser'); } const at = spot(p).setY(1); for (let i = 0; i < 7; i++) tween(0.01, () => {}, () => { const q = V3(rnd(-3, 3), rnd(1.4, 3), rnd(-2, 1.5)); shatter(q, Object.values(HEXC), 34, 0.7); spark(q, ['#ff6a5a', '#5aa8ff', '#5aff9a', '#ffe05a'][i % 4], 50, 1.2); }, i * 0.22); boom(at, '#ffe08a', 24); },
    screen(p) { settle(); const s = seats.get(p); return s ? toPx(s.plate) : { x: innerWidth / 2, y: innerHeight * 0.7 }; },
    head(p) { settle(); const s = seats.get(p); return s ? toPx(s.top) : null; },
    deckBox() { settle(); const a = toPx(deckAt.clone().add(V3(-0.6, 0.3, 0.82))), b = toPx(deckAt.clone().add(V3(0.6, 0.3, -0.82))); return { x: a.x, y: b.y, w: b.x - a.x, h: a.y - b.y }; },
    side() { settle(); return Object.assign(toPx(pileAt.clone().add(L.strip ? V3(1.5, 0, -0.9) : L.wide ? V3(1.35, 0, 0.1) : V3(-0.8, 0, 1.6))), { wide: L.wide }); },
    layout, world: applyWorld,
    menu(r, n) { inMenu = true; for (const s of seats.values()) { s.g.userData.party = false; s.dealt = undefined; } view = null; pile.splice(0).forEach(m => scene.remove(m)); for (const [k, m] of hand) { scene.remove(m); hand.delete(k); } for (const [k, g] of bombs) { scene.remove(g); bombs.delete(k); } me = 0; if (!L) layout(r); const all = Array.from({ length: (n || 4) - 1 }, (_, i) => i + 1); all.splice(Math.ceil(all.length / 2), 0, 0); makeSeats(all); for (const s of seats.values()) { s.count = 7; s.g.userData.cards = 7; s.g.userData.mood = 'idle'; } layout(r); while (deckG.children.length < 14) { const i = deckG.children.length, m = cardMesh(null, PS); m.quaternion.copy(flat); m.position.set(deckAt.x, 0.02 + i * 0.028, deckAt.z); deckG.add(m); } glowM.color.set('#ffb03a'); addToPile({ id: -1, kind: 'wild4' }, null); fans.material = mats(null); drawFans(); },
    reset() { inMenu = false; dealAt = now + 0.1; dealEnd = calm ? -9 : now + 1.15; for (const [k, g] of folk()) { g.userData.party = false; if (g.userData.setHat) g.userData.setHat(cast.who[k].hat); } if (meG) { drop(meG); meG = null; } pile.splice(0).forEach(m => scene.remove(m)); for (const [k, m] of hand) { scene.remove(m); hand.delete(k); } for (const [k, g] of bombs) { scene.remove(g); bombs.delete(k); } },
    set calm(v) { calm = v; },
    /* A gesture: throw, grab, flinch, jump or point. */
    act(p, kind) { const g = p === me && !inMenu ? meG : seats.has(p) ? seats.get(p).g : null; if (g) W.react(g, kind); },
    talk(p, ms) { const s = seats.get(p); if (s) s.g.userData.talk = now + ms / 1000 * 0.75; },
    /* Where your jester sits on screen: middle, bottom edge and height in pixels. */
    set seat(b) { meBox = b; },
    cast(all, who, bots) { seats.sig = ''; cast.all = all; cast.bots = bots || null; who.forEach((w, i) => Object.assign(cast.who[i], w)); cast.rev++; },
    /* Small pictures of the characters for menus and prompts: the seven bots, then any jester on request. */
    portraits() { const out = []; for (let i = 0; i < 7; i++) { const g = W.creature(i); out[i] = {}; for (const m of ['idle', 'happy']) out[i][m] = picture(g, m, 192); drop(g); } restore(); return out; },
    jesterPic(o, mood, size) { const g = W.jester(o, 0), url = picture(g, mood || 'idle', size || 192); drop(g); restore(); return url; },
  };
  buildWorld();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.classList.remove('three'); W.scene = null; if (W.app) W.app.refresh(); });
  document.body.classList.add('three');
  S.pace = 0; // least milliseconds between drawn frames; the browser checks raise it because they run without a GPU
  W.scene = S; requestAnimationFrame(frame);
})(globalThis);
