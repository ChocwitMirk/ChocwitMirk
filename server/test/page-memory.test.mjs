// What the page lets go of (L56). Three.js keeps every shape it has drawn until dispose() is called on it, so whatever is made for
// one player, one outfit or one creature has to be disposed when that goes, and what others use too must not be.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { listModules, loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { CharacterView } = modules['app/view/character.js'], { OutfitManager } = modules['app/view/outfits.js'];
const { ServerNet } = modules['app/net/server-net.js'], { Creatures } = modules['app/view/creatures.js'];

/** counts how often a shape or picture was let go */
const gone = (thing) => { const n = { n: 0 }; thing.addEventListener('dispose', () => n.n++); return n; };
function body() {
  const geo = new THREE.BoxGeometry(1, 2, 1), n = geo.attributes.position.count;
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4), 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.25), 4));
  const bone = new THREE.Bone(), mesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial()); bone.name = 'spine'; mesh.add(bone); mesh.bind(new THREE.Skeleton([bone]));
  return mesh;
}

test('a player who leaves is let go, and what they share with others stays', () => {
  const view = new CharacterView(new THREE.Scene()), skin = body(), picture = new THREE.Texture(), tagPicture = new THREE.Texture();
  const sword = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: new THREE.Texture() }));
  view.body.add(skin); skin.skeleton.bones[0].add(sword); view.maps = new Set([picture]);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagPicture })); view.root.add(tag);
  const mine = [skin.geometry, picture, tagPicture].map(gone), shared = [sword.geometry, sword.material.map].map(gone);
  const rp = { id: 3, view, tag, fight: { gone() {} } };
  const net = Object.assign(Object.create(ServerNet.prototype), { remotes: new Map([[3, rp]]), voice: { hangup() {} }, _applyPets() {}, ctx: { scene: view.scene } });
  net._dropRemote(3);
  assert.deepEqual(mine.map((x) => x.n), [1, 1, 1]); assert.deepEqual(shared.map((x) => x.n), [0, 0]);
  assert.ok(!net.remotes.has(3) && !view.root.parent);
  new CharacterView(new THREE.Scene()).gone();   // left before their model was there
});

test('an outfit taken off is let go, and can be put on again', async () => {
  const skin = body(), model = new THREE.Group(); model.add(skin);
  const O = new OutfitManager({ loaded: true, model }), part = { geometry: body().geometry, material: new THREE.MeshStandardMaterial() };
  O.load = async () => ({ parts: [part], joints: [], hide: '', tuck: '', under: '', under2: '' });
  const key = modules['app/view/outfits.js'].OUTFITS.find((o) => o.key !== 'none').key, file = gone(part.geometry), was = gone(skin.geometry);
  const worn = [];
  for (let k = 0; k < 4; k++) { await O.wear(k % 2 ? 'none' : key); if (O.mesh) worn.push(gone(O.mesh.geometry)); }
  assert.deepEqual(worn.map((x) => x.n), [1, 1]); assert.equal(file.n, 0, 'the outfit as it was loaded stays'); assert.equal(was.n, 0, 'and so does the body');
});

test('a creature taken away while hurt and talking takes its health bar, its words and its bow along', () => {
  const C = Object.assign(Object.create(Creatures.prototype), { scene: new THREE.Scene() }), root = new THREE.Group();
  const sprite = () => new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.Texture() })), bar = sprite(), say = sprite(); root.add(bar, say);
  const pictures = [bar, say].map((s) => gone(s.material.map));
  const mesh = (data) => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); Object.assign(m.userData, data); root.add(m); return gone(m.geometry); };
  const bow = mesh({ made: true }), skin = mesh({});
  const r = { root, bar: { sp: bar, tex: bar.material.map }, say: { sprite: say } };
  C._remove(r); C._remove(r);
  assert.deepEqual(pictures.map((x) => x.n), [1, 1]); assert.ok(bow.n); assert.equal(skin.n, 0, 'its skin is every such creature\'s');
});

test('leaving a map lets go of the holes shaped to its ground', () => {
  const html = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8'), part = (name) => html.slice(html.indexOf(name)).split('\n}\n')[0];
  assert.match(part('async function switchArea('), /^ {2}letGo\(areaGroup\);/m);
  const line = part('function letGo(group) {').split('\n').slice(1).join('\n');
  const areaGroup = new THREE.Group(), add = (o, data) => { const m = Object.assign(new THREE.Mesh(new THREE.BufferGeometry()), o); Object.assign(m.userData, data); areaGroup.add(m); return gone(m.geometry); };
  const own = add({}, {}), item = add({}, { sharedMapItem: true }), hole = add({ _holeGeometry: new THREE.BufferGeometry() }, { sharedMapItem: true });
  new Function('group', line)(areaGroup);
  assert.deepEqual([own.n, item.n, hole.n], [1, 0, 1]);
  // L162: the picture of the shadows its sun throws
  const sun = new THREE.DirectionalLight(), shadows = sun.shadow.map = new THREE.WebGLRenderTarget(4, 4), n = gone(shadows); areaGroup.add(sun, new THREE.HemisphereLight());
  new Function('group', line)(areaGroup); assert.equal(n.n, 1);
});

test('L71: glowing eyes are one shape for everybody, and the ring round a friend goes with it', () => {
  const code = listModules().find((m) => m.name === 'app/view/eyes.js').code, pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
  const { attachEyes } = new Function('THREE', 'document', '__M', code)(THREE, { createElement: () => ({ getContext: () => pen }) }, modules);
  const shapes = new Set(); for (let k = 0; k < 3; k++) attachEyes(new THREE.Group(), 1.75).group.traverse((o) => { if (o.isMesh) shapes.add(o.geometry); });
  assert.equal(shapes.size, 1);
  const C = Object.assign(Object.create(Creatures.prototype), { scene: new THREE.Scene(), clock: 0 }), r = { root: new THREE.Group(), radius: 0.4 };
  const ring = () => r.root.getObjectByName('friendRing');
  C.makeFriend(r, 30); const summoned = gone(ring().geometry);
  C.makePet(r); const pet = gone(ring().geometry); assert.deepEqual([summoned.n, pet.n], [1, 0]);
  C._remove(r); assert.equal(pet.n, 1);
});

test('L71: every backpack and bag lying about shares its shapes with the others like it, and with the one on a back', () => {
  const html = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  const cut = (name) => { const a = html.indexOf(`\nfunction ${name}(`); return html.slice(a, html.indexOf('\n}\n', a) + 2); };
  let made = 0; const flicker = () => {};
  const pack = () => { made++; const g = new THREE.Group(), m = new THREE.MeshStandardMaterial(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(), m); b.position.x = k; g.add(b); } const glow = new THREE.Sprite(); glow.name = 'glow'; glow.onBeforeRender = flicker; g.add(glow); return g; };
  const { packModel, worn1 } = new Function('THREE', 'joinWorn', 'wornPack', 'makeBag', `const WORN = new Map(), PACK_TONES = { 1988: [0] }, BAG_TONES = { 1987: 1 };${cut('worn1')}${cut('packModel')}; return { packModel, worn1 };`)(THREE, modules['app/view/cull.js'].joinWorn, pack, pack);
  const shapes = new Set(), add = (o) => o.traverse((m) => { if (m.isMesh) shapes.add(m.geometry); });
  for (let k = 0; k < 5; k++) { add(packModel({ id: 1988 })); add(packModel({ id: 1987 })); }
  add(worn1('pack1988', pack));
  assert.equal(made, 2); assert.equal(shapes.size, 2);
  assert.equal(packModel({ id: 1988 }).getObjectByName('glow').onBeforeRender, flicker, 'what moves by itself still does');
});

test('L80: shields and things the game makes itself lie about in one shape each, and a thing still loading is asked for again', () => {
  const html = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  const cut = (name) => { const a = html.indexOf(`\nfunction ${name}(`); return html.slice(a, html.indexOf('\n}\n', a) + 2); };
  const made = {}, model = (what) => { made[what] = (made[what] || 0) + 1; const g = new THREE.Group(), m = new THREE.MeshStandardMaterial(); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(), m); b.position.x = k; g.add(b); } return g; };
  let loaded = false;
  const no = () => false, use = { THREE, joinWorn: modules['app/view/cull.js'].joinWorn, WORN: new Map(), PACK_TONES: {}, BAG_TONES: {}, pileRoots: {}, isCoin: no, mushLib: () => null, SMALL_STONE: 1, MIRN: 2, DIVING_HELMET: 3, DEMON_SHIELD: 4,
    hasMelee: no, rangedKind: () => '', cleanShieldShape: () => 'own', hasThing: no, hasArmour: no, requestBundledItem() {}, shieldArt: () => null, weaponArt: () => null,
    makeMirnRing: () => model('ring'), demonShieldModel: () => model('demon'), cleanShieldModel: (it) => model(it.id), madeModel: (it) => (loaded ? model(it.id) : null) };
  const itemModel = new Function(...Object.keys(use), `${cut('worn1')}${cut('lyingMade')}${cut('itemModel')}; return itemModel;`)(...Object.values(use));
  assert.equal(itemModel({ id: 2682 }), null); loaded = true;
  const shapes = new Set();
  for (let k = 0; k < 4; k++) for (const it of [{ id: 2 }, { id: 4, weaponType: 'shield' }, { id: 2512, weaponType: 'shield' }, { id: 2682 }]) itemModel(it).traverse((o) => { if (o.isMesh) shapes.add(o.geometry); });
  assert.deepEqual(made, { ring: 1, demon: 1, 2512: 1, 2682: 1 }); assert.equal(shapes.size, 4);
});

test('L80: the bones a dead rat turns into go with it, and all sacks are one shape', () => {
  const code = listModules().find((m) => m.name === 'app/view/creatures.js').code, a = code.indexOf('function sph('), b = code.indexOf('function makeRat(');
  const makeSkeleton = new Function('THREE', `const BONE_MAT = new THREE.MeshBasicMaterial(), SOCKET_MAT = BONE_MAT; ${code.slice(a, b)}; return makeSkeleton;`)(THREE);
  const root = new THREE.Group(), parts = { lL: new THREE.Group(), tail: new THREE.Group() }; root.add(parts.lL, parts.tail); makeSkeleton(root, parts);
  const bones = []; root.traverse((o) => { if (o.isMesh) bones.push(gone(o.geometry)); });
  Object.assign(Object.create(Creatures.prototype), { scene: new THREE.Scene() })._remove({ root });
  assert.ok(bones.length > 40 && bones.every((x) => x.n === 1));
  const { PROPS } = modules['app/game/carry.js'], shapes = new Set(); for (let k = 0; k < 3; k++) PROPS.sack.make().traverse((o) => { if (o.isMesh) shapes.add(o.geometry); });
  assert.equal(shapes.size, 2);
});
