// The floors of Marigold House. Each stage is the same place, remembered worse.
import { stuff, tub } from './pieces.js';
import { whiteRoom, extra } from './white.js';
import { THREE, CS, H, DADO, Batch, Plan, dreamMat, rbox, limb, U } from './world.js';
import * as T from './textures.js';
import * as P from './props.js';
import * as Q from './props2.js';
import { LOOKS, furnish, light } from './dream.js';
import { vestFurniture } from './vest.js';
const { AT, rnd } = T;

export const LOOK = [
  { day: [1.55, 1.28, .95], lamp: [.42, .33, .2], amb: [.05, .045, .04], sun: [0xffd79a, 11, [.38, -.78, .95]], decay: 0, hour: 3.1, out: 'day', fog: [0xe9d9b8, .008], expo: 1.0, sat: 1.05, tint: [1.04, 1.0, .93], grain: .035, ca: .5, vig: .35, scale: 1, warp: 0, trip: 0, wet: .5 },
  { day: [1.25, .50, .24], lamp: [.62, .50, .26], amb: [.045, .035, .06], sun: [0xff6a2a, 13, [.55, -.5, .9]], decay: .3, hour: 3.1, out: 'dusk', fog: [0x7a3f28, .022], expo: .95, sat: .95, tint: [1.05, .97, .95], grain: .07, ca: 1.0, vig: .55, scale: .9, warp: .12, trip: .35, wet: .6 },
  { gore: 1, day: [.035, .06, .085], lamp: [.62, .74, .60], amb: [.007, .009, .011], sun: null, decay: .82, hour: 3.1, out: 'night', fog: [0x030504, .055], expo: 1.05, sat: .62, tint: [.95, 1.03, .96], grain: .13, ca: 1.7, vig: .85, scale: .9, warp: .4, trip: .7, wet: 1.0 },
  { day: [0, 0, 0], lamp: [.92, .76, .36], amb: [.012, .010, .004], sun: null, decay: .5, hour: 3.1, out: 'night', fog: [0x0b0802, .062], expo: 1.0, sat: .85, tint: [1.05, 1.02, .82], grain: .16, ca: 2.2, vig: .8, scale: .8, warp: .7, trip: 1.1, wet: .12 },
  { day: [0, 0, 0], lamp: [.95, .62, .45], amb: [.010, .006, .007], sun: null, decay: 1, hour: 3.1, out: 'night', fog: [0x060202, .045], expo: 1.0, sat: .7, tint: [1.08, .94, .9], grain: .15, ca: 2.0, vig: .95, scale: .85, warp: .55, trip: 1.4, wet: .9 },
  { day: [1.55, 1.28, .95], lamp: [.42, .33, .2], amb: [.05, .045, .04], sun: [0xffd79a, 11, [.38, -.78, .95]], decay: 0, hour: 3.1, out: 'day', fog: [0xe9d9b8, .008], expo: 1.05, sat: 1.1, tint: [1.04, 1.0, .93], grain: .035, ca: .5, vig: .35, scale: 1, warp: .05, trip: .25, wet: .5 },
];
LOOK[32] = LOOK[30] = { ...LOOK[0], sky: [1.6, 1.7, 1.5] }; for (const k in LOOKS) LOOK[k] = LOOKS[k]; // the new places sit beside the old floors, never on top of them

export function materials(style, L) {
  P.spoil(L.decay); T.srand(11); const wp = T.wallpaper(style, L.decay), wn = T.panelling(L.decay, { maze: '#8c7b3c', care: '#b39f8a', club: '#7d6a45', med: '#8fa39a', bath: '#fbf7ec', dark: '#4c5148' }[style] || '#93ab98'), fl = T.lino(style, L.decay), ce = T.ceiling(L.decay), wd = T.wood(), cl = (c => { for (const k of ['map', 'bump']) if (c[k]) { c[k].wrapS = c[k].wrapT = THREE.RepeatWrapping; c[k].repeat.set(3, 3); } return c; })(T.cloth()), /* threads, not waffles */ pa = T.paint(L.decay), at = T.atlas(L.decay, L.hour);
  // the author's woods; Christmas keeps its snow
  const woods = (k, o) => [{ map: P.views[k]?.userData.k ? P.views[k] : T.outside(o), roughness: 1, side: THREE.DoubleSide }, { view: P.views[k]?.userData.k || 0, mist: { day: [.30, .36, .27], dusk: [.42, .20, .09], night: [.016, .034, .052] }[o], glow: { day: 2.0, snow: 2.0, dusk: 1.7 }[o] || (P.views[k] ? 2.4 : .9) }];
  const D = L.decay, d = THREE.DoubleSide, bc = document.createElement('canvas'); bc.width = bc.height = 64; const bx = bc.getContext('2d'), gr = bx.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, '#999'); gr.addColorStop(1, '#000'); bx.fillStyle = gr; bx.fillRect(0, 0, 64, 64);
  const defs = {
    wall: [{ map: wp.map, bumpMap: wp.bump, bumpScale: 1 + D * 3, roughness: .8 - D * .2 }, { wall: true, vein: true, eyes: !['care', 'med', 'dark'].includes(style) }], wains: [{ map: wn.map, bumpMap: wn.bump, bumpScale: 1 + D * 2, roughness: .5 }, { wall: true, vein: true }],
    floor: [{ map: fl.map, bumpMap: fl.bump, bumpScale: 1 + D * 2, roughness: style === 'maze' ? 1 : .38 }, { floor: true, vein: true }], ceil: [{ map: ce.map, bumpMap: ce.bump, bumpScale: 1.5, roughness: 1 }, { vein: true }],
    wood: [{ map: wd.map, roughness: .45 }], cloth: [{ map: cl.map, bumpMap: cl.bump, bumpScale: 1.2, roughness: 1 }], cloth2: [{ map: cl.map, roughness: 1, side: d }], paint: [{ map: pa.map, roughness: .5 }], paint2: [{ roughness: .9, side: d }],
    metal: [{ roughness: .32, metalness: .35 }], skin: [{ roughness: .55 }], enamel: [{ map: pa.map, roughness: .2, side: d }], leaf: [{ roughness: .6, side: d }], pic: [{ map: at, roughness: .7, side: d }], photo: [{ map: P.photoMap, roughness: .38, side: d }], photobad: [{ map: P.badMap, roughness: .38, side: d, emissive: 0xffffff, emissiveMap: P.badEyes, emissiveIntensity: .55 }], art: [{ map: P.artMap, roughness: .5, side: d }],
    blob: [{ color: 0, alphaMap: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }], glowp: [{ roughness: 1, side: d, emissive: 0xffd9a0, emissiveIntensity: .55 }], lampc: [{ roughness: 1, side: d }], panel: [{ roughness: 1 }], gore: [{ map: L.gore ? T.gore() : null, transparent: true, depthWrite: false, roughness: .16, side: d, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }], glass: [{ color: 0x9fb4b0, transparent: true, opacity: .16, roughness: .05, depthWrite: false, side: d }], out: woods(L.out, L.out), out2: woods(L.out === 'day' ? 'walk' : L.out, L.out),
  };
  if (L.rot) for (const k in defs) if (!['out', 'out2', 'glass', 'blob', 'gore', 'panel'].includes(k)) defs[k][1] = { ...defs[k][1], rot: true };
  const cache = {}; const mats = (k, dyn) => { const [p, o] = defs[k] ||= extra(k) || stuff(k) || defs.paint; if (dyn) return dreamMat(p, { ...o, dyn }); return cache[k] ||= dreamMat(p, o); };
  mats.dispose = () => { for (const k in defs) for (const q of ['map', 'bumpMap', 'alphaMap']) defs[k][0][q]?.dispose(); }; return mats;
}

// ---------- architecture ----------
function gridPlane(b, mat, x0, x1, y0, y1, ou, su, sv, z = 0) {
  if (x1 - x0 < .005 || y1 - y0 < .005) return; const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, Math.max(1, Math.ceil((x1 - x0) / .32)), Math.max(1, Math.ceil((y1 - y0) / .32))), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (x0 + x1) / 2, y = p.getY(i) + (y0 + y1) / 2; p.setXYZ(i, x, y, z); u.setXY(i, (ou + x) / su, y / sv); } b.add(mat, g);
}
function wallStrip(b, x0, x1, y0, y1, ou) { if (y0 === 0) y0 = -.03; if (y1 === H) y1 = H + .03; gridPlane(b, 'wains', x0, x1, y0, Math.min(y1, DADO), ou, 1.2, DADO); gridPlane(b, 'wall', x0, x1, Math.max(y0, DADO), y1, ou, 2.4, 2.4); }
const doorCol = [0xc9a06b, 0xb98956, 0x8a5b3d];
export function leaf(b, num, col, hinge = 0) { // centred at x=hinge offset, closed, facing +z
  b.push([hinge, 0, 0]); b.add('wood', rbox(.96, 2.1, .05, .01), [0, 1.06, 0], undefined, 1, col);
  for (const s of [-1, 1]) { for (const [y, h] of [[.52, .7], [1.5, .9]]) b.add('wood', rbox(.7, h, .016, .008), [0, y, s * .027], undefined, 1, new THREE.Color(col).multiplyScalar(.86).getHex()); b.add('metal', limb([.4, 1.02, s * .06], [.29, 1.02, s * .065], .012, .012), undefined, undefined, 1, 0xb59b63); b.add('metal', limb([.4, 1.02, s * .02], [.4, 1.02, s * .06], .02, .014), undefined, undefined, 1, 0xb59b63); if (num >= 0) b.add('pic', P.pic(P.quad(.17, .17), AT.num + num), [0, 1.42, s * .04], [0, s < 0 ? Math.PI : 0, 0]); }
  b.pop();
}
// Hallway E: one of a pair of steel ward doors, with a slot of glass, a kick band and a lever. in: which side they meet on
export function wardLeaf(b, inn, hinge = 0, k = 1) {
  const c = h => new THREE.Color(h).multiplyScalar(k).getHex(), P0 = (g, p, h, r) => b.add('paint', g, p, r, 1, c(h)); b.push([hinge, 0, 0]);
  P0(rbox(.955, 2.1, .05, .006), [0, 1.06, 0], 0x8fb4c8); const x = inn * .17, y = 1.50, w = .17, h = .72;
  for (const s of [-1, 1]) { const f = s * .027; for (const q of [-1, 1]) { P0(rbox(.022, h + .044, .014, .004), [x + q * (w / 2 + .011), y, f], 0x0d0f10); P0(rbox(w + .044, .022, .014, .004), [x, y + q * (h / 2 + .011), f], 0x0d0f10); } P0(new THREE.PlaneGeometry(w, h), [x, y, s * .0262], 0x07090a, [0, s < 0 ? Math.PI : 0, 0]);
    b.add('metal', rbox(.955, .17, .006, .002), [0, .90, s * .027], undefined, 1, c(0x6b757c)); const hx = inn * .425; b.add('metal', new THREE.CylinderGeometry(.027, .027, .012, 20), [hx, 1.10, s * .031], [Math.PI / 2, 0, 0], 1, c(0xa9adae)); b.add('metal', limb([hx, 1.10, s * .03], [hx, 1.10, s * .072], .011, .010, 10), undefined, undefined, 1, c(0xb9bdbe)); b.add('metal', limb([hx, 1.10, s * .072], [hx - inn * .125, 1.10, s * .072], .010, .010, 10), undefined, undefined, 1, c(0xb9bdbe)); if (inn > 0) { b.add('metal', new THREE.CylinderGeometry(.022, .022, .008, 18), [hx, 1.03, s * .030], [Math.PI / 2, 0, 0], 1, c(0x9a9ea0)); P0(rbox(.006, .018, .004, .001), [hx, 1.028, s * .0355], 0x050505); } }
  b.pop();
}
export const wardFrame = (b, z, d, k = 1) => { const c = h => new THREE.Color(h).multiplyScalar(k).getHex(); for (const s of [-1, 1]) { b.add('paint', rbox(.09, 2.2, d, .008), [s * 1.012, 1.1, z], undefined, 1, c(0x839fa8)); b.add('paint', rbox(.104, .16, d + .014, .008), [s * 1.012, .08, z], undefined, 1, c(0x718b93)); } b.add('paint', rbox(2.114, .09, d, .008), [0, 2.17, z], undefined, 1, c(0x839fa8)); };
export function architecture(b, plan, style, only) { // only: which cells to build, when it is not all of them
  const DW = .5, DH = 2.14, WY0 = .72, WY1 = 2.36, WW = .52, white = { maze: 0xa8924e, med: 0xc4cdc4, dark: 0x565244 }[style] || 0xefe6d2;
  for (let z = 0; z < plan.D; z++) for (let x = 0; x < plan.W; x++) {
    if (only && !only(x, z)) continue;
    const id = plan.at(x, z); if (!id) continue; const cx = (x + .5) * CS, cz = (z + .5) * CS;
    b.push([cx, 0, cz], [-Math.PI / 2, 0, 0]); { const g = new THREE.PlaneGeometry(CS, CS, 4, 4), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (cx + p.getX(i)) / 2.4, (cz - p.getY(i)) / 2.4); b.add('floor', g); } b.pop();
    b.push([cx, H, cz], [Math.PI / 2, 0, 0]); { const g = new THREE.PlaneGeometry(CS, CS, 4, 4), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (cx + p.getX(i)) / 1.2, (cz + p.getY(i)) / 1.2); b.add('ceil', g); } b.pop();
    b.add('wood', new THREE.BoxGeometry(CS + .3, .04, CS + .3), [cx, H + .08, cz], undefined, 1, 0x080605);
    for (const [o, ex, ez, px, pz, ry, ou] of [['h', x, z, cx, z * CS + .07, 0, cx], ['h', x, z + 1, cx, (z + 1) * CS - .07, Math.PI, -cx], ['v', x, z, x * CS + .07, cz, Math.PI / 2, -cz], ['v', x + 1, z, (x + 1) * CS - .07, cz, -Math.PI / 2, cz]]) {
      const s = plan.edge(o, ex, ez); if (!s) continue; const h = CS / 2, key = o + ex + ',' + ez, lab = plan.labels.get(key);
      b.push([px, 0, pz], [0, ry, 0]);
      if (!plan.at(o === 'v' ? (ex === x ? x - 1 : x + 1) : x, o === 'h' ? (ez === z ? z - 1 : z + 1) : z)) { const sh = (w, y0, y1, cxx = 0) => b.add('wood', style === 'dark' ? new THREE.BoxGeometry(w, y1 - y0, .05, 5, 9, 1) : new THREE.BoxGeometry(w, y1 - y0, .05), [cxx, (y0 + y1) / 2, -.1], undefined, 1, 0x080605); if (s === 2) { sh(CS + .12, -.1, WY0 - .02); sh(CS + .12, WY1 + .02, H + .15); for (const q of [-1, 1]) sh(.1, 0, H, q * (WW + .085)); } else sh(CS + .12, plan.clear?.has(key) ? DH + .04 : -.1, H + .15); }
      if (s === 1) { wallStrip(b, -h, h, 0, H, ou); if (plan.rails.has(id)) { /* the rail stops short of a door round the corner, so that the door has room to swing */ const end = q => { const dx = Math.round(Math.cos(ry)) * q, dz = Math.round(-Math.sin(ry)) * q, [k, a, c] = dx ? ['v', dx > 0 ? x + 1 : x, z] : ['h', x, dz > 0 ? z + 1 : z], e = plan.edge(k, a, c); return e === 5 && !plan.wide?.has(k + a + ',' + c) ? .42 : e === 3 || e === 5 ? .17 : 0; }; b.add('wood', limb([-h + end(-1), .8, .085], [h - end(1), .8, .085], .028, .028, 10), undefined, undefined, 1, { care: 0x3f6b4c, med: 0x55211c, dark: 0x55211c }[style] || 0x9a653c); b.add('metal', limb([0, .77, 0], [0, .79, .08], .012, .012, 6), undefined, undefined, 1, 0xb59b63); } }
      else if (s === 2) {
        wallStrip(b, -h, -WW, 0, H, ou); wallStrip(b, WW, h, 0, H, ou); wallStrip(b, -WW, WW, 0, WY0, ou); wallStrip(b, -WW, WW, WY1, H, ou);
        for (const sx of [-1, 1]) { b.add('paint', rbox(.07, WY1 - WY0 + .1, .2, .01), [sx * WW, (WY0 + WY1) / 2, -.07], undefined, 1, white); } for (const y of [WY0, WY1]) b.add('paint', rbox(WW * 2 + .14, .06, y < 1 ? .28 : .2, .01), [0, y, y < 1 ? -.03 : -.07], undefined, 1, white);
        b.add('paint', rbox(.03, WY1 - WY0, .04, .006), [0, (WY0 + WY1) / 2, -.12], undefined, 1, white); b.add('paint', rbox(WW * 2, .035, .04, .006), [0, 1.78, -.12], undefined, 1, white);
        b.add(id === 'N' ? 'out' : 'out2', P.quad(plan.rails.has(id) ? 2.36 : 1.75, 2.6), [0, 1.62, -.34]); if (!plan.rails.has(id)) { const y0 = WY0 + .075, y1 = 2.47; b.add('wood', limb([-h + .02, y1 + .02, .150], [h - .02, y1 + .02, .150], .013, .013, 12), undefined, undefined, 1, 0x6b4229); for (const sx of [-1, 1]) { b.add('wood', limb([sx * (h - .05), y1 + .02, 0], [sx * (h - .05), y1 + .02, .15], .010, .010, 8), undefined, undefined, 1, 0x6b4229); b.push([sx * .425, (y0 + y1) / 2, .150]); P.curtain(b, .29, y1 - y0, 0xc8803f); b.pop(); for (let i = 0; i < 5; i++) b.add('metal', new THREE.TorusGeometry(.019, .0035, 6, 16), [sx * .425 + (i - 2) * .062, y1 + .018, .150], [0, Math.PI / 2, 0], 1, 0xb59b63); } }
      } else if (s === 6) { wallStrip(b, -h, h, 0, WY0, ou); wallStrip(b, -h, h, WY1, H, ou); for (const y of [WY0, WY1]) b.add('paint', rbox(CS, .06, .2, .01), [0, y, -.07], undefined, 1, white); b.add('paint', rbox(.04, WY1 - WY0, .12, .01), [-h, (WY0 + WY1) / 2, -.07], undefined, 1, white); b.add('glass', P.quad(CS, WY1 - WY0), [0, (WY0 + WY1) / 2, -.07]);
      } else if (s === 5 && plan.wide?.has(key)) { // half of a double door: plan.wide says on which side of it the wall is
        const q = plan.wide.get(key) * (ry === 0 || ry < 0 ? 1 : -1), e = .40; wallStrip(b, q > 0 ? e : -h, q > 0 ? h : -e, 0, H, ou); wallStrip(b, q > 0 ? -h : -e, q > 0 ? e : h, DH, H, ou); if (q > 0) { b.push([-h, 0, 0]); wardFrame(b, -.055, .19, style === 'dark' ? .6 : 1); b.pop(); }
      } else if (s === 3 || s === 5) {
        wallStrip(b, -h, -DW, 0, H, ou); wallStrip(b, DW, h, 0, H, ou); wallStrip(b, -DW, DW, DH, H, ou); for (const sx of [-1, 1]) b.add('wood', rbox(.08, DH + .04, .19, .01), [sx * (DW + .005), DH / 2, -.055], undefined, 1, 0x86583a); b.add('wood', rbox(DW * 2 + .09, .08, .19, .01), [0, DH + .02, -.055], undefined, 1, 0x86583a);
        if (s === 3) { b.push([0, 0, -.045]); leaf(b, lab ?? -1, plan.doorTint?.get(key) ?? doorCol[(ex + ez) % 3]); b.pop(); }
      } else if (s === 4) { gridPlane(b, 'wall', -h, h, 2.34, H, ou, 2.4, 2.4); b.add('wood', rbox(CS, .05, .17, .01), [0, 2.34, -.07], undefined, 1, 0x86583a); }
      if (s === 1 || s === 2) b.add('wood', new THREE.BoxGeometry(CS, .13, .02, 4, 1, 1), [0, .065, .01], undefined, 1, 0x7a4f33); if (s === 1) b.add('wood', new THREE.BoxGeometry(CS, .035, .025, 4, 1, 1), [0, DADO, .012], undefined, 1, 0x86583a);
      b.pop();
    }
  }
  const solid = (o, x, z) => { const s = plan.edge(o, x, z); return s && s !== 4; };
  for (let z = 0; z <= plan.D; z++) for (let x = 0; x <= plan.W; x++) { // posts where walls end or turn
    const e = [solid('v', x, z - 1), solid('v', x, z), solid('h', x - 1, z), solid('h', x, z)], n = e.filter(Boolean).length; if (!n || (n === 2 && ((e[0] && e[1]) || (e[2] && e[3])))) continue; if (only && ![[x, z], [x - 1, z], [x, z - 1], [x - 1, z - 1]].some(([i, j]) => plan.at(i, j) && only(i, j))) continue;
    b.push([x * CS, 0, z * CS]); for (let k = 0; k < 4; k++) { b.push([0, 0, 0], [0, k * Math.PI / 2, 0]); gridPlane(b, 'wains', -.075, .075, 0, DADO, x + z, 1.2, DADO, .075); gridPlane(b, 'wall', -.075, .075, DADO, H, x + z, 2.4, 2.4, .075); b.pop(); } b.pop();
  }
  for (const l of plan.lamps) if (l.panel && (!only || only(Math.floor(l.x / CS), Math.floor(l.z / CS)))) { b.add('metal', rbox(1.32, .07, .72, .012), [l.x, H - .035, l.z], undefined, 1, 0xb9b4a4); b.add('panel', P.quad(1.22, .62), [l.x, H - .072, l.z], [Math.PI / 2, 0, 0], 1, 0xffffff, l.g); }
}

// ---------- stage assembly ----------
export function buildStage(n, renderer) {
  const arrive = n === 32, first = n === 30 || arrive; const small = n === 23, again = n === 33; if (small) n = 1; if (again) n = 2; if (first) n = 0; // the first walk is the first afternoon, before anything is wrong with it
  const L = LOOK[n], group = new THREE.Group(), S = { n, first, arrive, L, group, words: [], items: [], residents: [], doors: [], update: [], beams: [] }; T.srand(100 + n);
  const maze = n === 3, style = maze ? 'maze' : L.style || 'home', mats = materials(style, L), b = new Batch(); S.mats = mats;
  const word = (x, y, z, text, at, r = 1.8, o = {}) => S.words.push({ p: [x, y, z], text, at: at || [x, z], r, ...o });
  const item = (o) => { S.items.push(o); return o; };
  const heads = [];
  const sit = (x, z, ry, o = {}) => { // a resident in a wheelchair
    b.push([x, 0, z], [0, ry, 0]); if (o.chair === 'arm') P.armchair(b, 0x7f6a52); else P.wheelchair(b); P.resident(b, o); b.pop(); plan.boxes.push([x - .33, z - .33, x + .33, z + .33]);
    const c = Math.cos(ry), s = Math.sin(ry), hx = x - .08 * s, hz = z - .08 * c; heads.push({ x: hx, z: hz, ry, o, cx: x, cz: z });
  };
  const box = (x, z, w, d) => plan.boxes.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
  let plan;

  const nanaRoom = (o = {}) => {
    const bz = o.bz ?? 4.72; // bed
    b.push([1.5, 0, bz], [0, Math.PI, 0]); P.bed(b, o.lump || 0, n < 2 || n === 5); b.pop(); box(1.5, bz, 1.04, 2.1); S.bed = { x: 1.5, z: bz, pz: bz + .74 };
    b.push([2.42, 0, bz + .82]); P.table(b, .46, .42, .58); b.push([.06, .6, .06]); P.lampshade(b, 1); b.pop(); b.pop(); box(2.42, bz + .82, .46, .42);
    if (o.long) return;
    const [ax, az, ar] = o.chair || [4.85, 1.15, -.8]; b.push([ax, 0, az], [0, ar, 0]); P.armchair(b); b.pop(); if (!o.chair) box(ax, az, .8, .8); else box(ax, az, .75, .75); S.chair = { x: ax, z: az, r: ar };
    if (!first) { b.push([5.6, 0, 5.32], [0, -Math.PI / 2, 0]); P.wardrobe(b); b.pop(); } box(5.6, 5.32, .6, 1); b.push([3.0, 0, .2]); P.radiator(b); b.pop();
    b.push([5.55, 0, 2.4], [0, -Math.PI / 2, 0]); P.table(b, .7, .4, .62); for (const [i, x, w] of [[n === 0 || n === 15 || n === 5 ? 5 : 6, -.16, .22], [1, .17, .12]]) { b.push([x, .75, 0], [-.16, .15 * (x > 0 ? -1 : 1), 0]); P.photo(b, i, w); b.pop(); } b.pop(); box(5.55, 2.4, .4, .7);
    [[1.72, 1.56, 7, .44], [2.42, 1.70, 8, .62], [3.14, 1.58, n === 0 || n === 15 || n === 5 ? 6 : 5, .46]].forEach(([z, y, i, w]) => { b.push([.075, y, z], [0, Math.PI / 2, 0]); P.photo(b, i, w); b.pop(); });
    b.push([5.925, 2.38, 3.2], [0, -Math.PI / 2, 0]); P.clock(b); b.pop();
    const rug = [0xb5564a, 0xe9dcc0, 0xc98a4b, 0x7d9a86, 0xe9dcc0, 0xb5564a, 0x5f7382]; for (let i = 0; i < 7; i++) b.add('cloth', new THREE.TorusGeometry(.09 + i * .13, .075, 5, 44), [3.35, .004, 2.7], [Math.PI / 2, 0, 0], [1, 1, .22], rug[i]);
    b.push([5.57, 0, .42]); P.plant(b); b.pop(); box(5.57, .42, .3, .3); if (again || n === 5) box(.545, .905, 1.03, 1.55); else if (!small) box(.335, .43, .46, .58); /* Nana's dollhouse stands in that corner: js/dollhouse.js */
    b.push([2.9, 0, 5.5], [0, 3.0, 0]); P.walker(b); b.pop();
  };
  const door = (o, x, z, num, opt = {}) => {
    const s = opt.flip ? -1 : 1, g = P.dyn(mats, bb => opt.ward ? wardLeaf(bb, 1, .48, opt.ward) : leaf(bb, num, opt.col ?? doorCol[(x + z) % 3], .48)), d = { o, x, z, open: 0, want: 0, g, s, ...opt };
    const hx = o === 'v' ? x * CS : (x + .5) * CS - .48 * s, hz = o === 'v' ? (z + .5) * CS + .48 * s : z * CS; g.position.set(hx + (o === 'h' ? opt.shift || 0 : 0), 0, hz + (o === 'v' ? opt.shift || 0 : 0)); d.ry = (o === 'v' ? Math.PI / 2 : 0) + (s < 0 ? Math.PI : 0); g.rotation.y = d.ry; group.add(g); d.cx = o === 'v' ? x * CS : (x + .5) * CS; d.cz = o === 'v' ? (z + .5) * CS : z * CS;
    plan.sample(d.cx + (o === 'v' ? .3 : 0), 1.2, d.cz + (o === 'h' ? -.3 : 0), g.userData.u); plan.doors.push(d); S.doors.push(d); return d;
  };
  // two leaves that meet in the middle of cells c and c + 1. The first follows the second when they are one door
  const pair = (o, x, z, k = 1, opt = {}) => { const v = o === 'v', A = door(o, x, z, -1, { ward: k, flip: v, shift: .12, ...opt }), B = door(o, v ? x : x + 1, v ? z + 1 : z, -1, { ward: k, flip: !v, shift: -.12, ...opt }); return [A, B]; }; S.pair = pair;
  const plates = (list) => { for (const [x, y, z, ry, i] of list) b.add('pic', P.plate(i, .13), [x, y, z], [0, ry, (rnd() - .5) * .3]); };

  // ---------- the house (stages 0, 1, 2, 5) ----------
  if (n <= 2 || n === 5) {
    const vest = !arrive, hallE = true, past = first && !arrive; plan = new Plan(vest ? 28 : 23, past ? 42 : 18); plan.rect('N', 0, 0, 5, 5).rect('C', 5, 2, 18, 2).rect('C', 21, 4, 2, 14).rect('D', 11, 4, 8, 7).rect('B', 16, 12, 5, 4).rect('R', 6, 4, 4, 5); plan.rails.add('C');
    for (const x of [1, 2, 3]) plan.set('h', x, 0, 2); for (const x of [7, 9, 11, 13, 15, 17, 19]) plan.set('h', x, 2, 2); for (const x of [12, 14, 16]) plan.set('h', x, 11, 2);
    plan.set('v', 5, 3, 5); for (const x of [13, 14, 15]) plan.set('h', x, 4, 4); plan.set('v', 21, 13, 5); plan.set('h', 21, 18, 5).set('h', 22, 18, 5);
    if (hallE) { plan.set('v', 23, 2, 5).set('v', 23, 3, 5); plan.wide = new Map([['v23,2', -1], ['v23,3', 1]]); if (n === 5) plan.clear = new Set(['v23,2', 'v23,3']); } // Hallway E
    (plan.wide ||= new Map()).set('h21,18', -1).set('h22,18', 1); // and the far end of the long hall has the same steel doors
    const doll = first || n === 2, wrong = n === 2; plan.set('h', 7, 4, n === 2 ? 5 : 3, 4).set('h', 10, 4, 3, wrong ? 9 : 5).set('h', 19, 4, 3, wrong ? 9 : 6); plan.set('v', 23, 5, 3, wrong ? 9 : 7).set('v', 23, 8, 3, n === 1 ? 6 : 8).set('v', 23, 11, 3, wrong ? 9 : 1).set('v', 23, 15, 3, wrong ? 9 : 2).set('v', 21, 6, 3, wrong ? 9 : 4).set('v', 21, 9, 3, wrong ? 9 : -1);
    if (n <= 1) { plan.rect('Q', 19, 5, 2, 3).set('v', 21, 6, 5).set('v', 21, 9, 5).lamp(20, 6.0, 0, 1.15); } // room 4: 22.8..25.2, 6..9.6. The white door further down is the lady with the dolls
    if (doll) { plan.rect('W', 17, 8, 4, 4).set('v', 21, 9, 5); plan.set('h', 16, 11, 1); if (first) plan.lamp(17.7, 5.4, 0, .8, 1.0, false).lamp(18.2, 9.8, 0, 1.9).lamp(20, 9.8, 0, 1.9).lamp(20.80 / CS, 13.9 / CS, 0, .40, 1.0, false).lamp(24.92 / CS, 13.24 / CS, 0, .40, 1.25, false); } // her white room: js/white.js. At night nothing in it is lit
    if (n === 2) { plan.rect('V', 19, 5, 2, 3); plan.set('v', 21, 6, 5); plan.lamp(20, 6.5, 0, .75); } // the room that drips: 22.8..25.2, 6..9.6
    const f = n === 2 ? [2, 0, 2, 1, 3, 2, 0, 2, 3, 1] : [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], dim = n === 0 || n === 5 ? .5 : 1; [7, 10, 13, 16, 19].forEach((x, i) => plan.lamp(x, 3, f[i], dim)); [3, 6, 9, 12, 15, 17].forEach((z, i) => plan.lamp(22, z, f[4 + i] ?? 1, dim * (n === 2 && i > 3 ? 1.2 : 1)));
    [[13, 6], [17, 6], [13, 9], [doll ? 15.6 : 17, 9]].forEach(([x, z], i) => plan.lamp(x, z, n === 2 ? [3, 2, 0, 3][i] : 0, dim * (n === 2 ? .8 : 1))); plan.lamp(18.5, 14, n === 2 ? 2 : 1, 1.7).lamp(8, 6.5, 0, 1); plan.lamp(2.48 / CS, 5.6 / CS, 0, n === 0 || n === 5 ? .25 : .42, 1.0, false);
    if (past) { plan.rect('X', 21, 18, 2, 24).set('h', 21, 42, 5).set('h', 22, 42, 5); plan.wide.set('h21,42', -1).set('h22,42', 1); for (const [x, z] of [[21, 21], [23, 23], [21, 26], [23, 29], [21, 31], [23, 34], [21, 36], [23, 39]]) plan.set('v', x, z, 3); for (const z of [20, 24, 28, 32, 36]) plan.lamp(22, z, 2, .95); plan.lamp(22, 40.6, 3, 1.0); } // the hallway past the double doors: js/exit.js
    if (vest) { plan.rect('J', 23, 10, 4, 4).set('v', 23, 11, 5); plan.lamp(25, 12.2, n === 2 ? 3 : 0, n === 2 ? .8 : 1.75).lamp(30.95 / CS, 16.3 / CS, n === 2 ? 3 : 0, n === 2 ? 0.02 : .45, 1.1, false); } // the man in the vest: js/vest.js
    plan.finish(); if (vest) vestFurniture(b, box, n);
    if (doll) whiteRoom(b, plan, P, n === 2);
    nanaRoom({ lump: again ? 0 : [0, .25, .7][n] || 0, });
    // corridor
    b.push([6.075, 1.55, 2.9], [0, Math.PI / 2, 0]); b.pop(); const sw = 4.73;
    [[14.25, 2, 1.0], [20.75, 4, .74], [21.75, 1, .44]].forEach(([x, i, w]) => { b.push([x, 1.62, sw], [0, Math.PI, 0]); P.photo(b, i, w); b.pop(); });
    // the author's paintings: roses at the corner, the big pot and the tiles down the long side, shapes either side of the telly. At night they have slipped
    [[25.15, 2.475, 0, 1, .92, .05], [25.275, 9.6, Math.PI / 2, 2, 1.0, -.07], [25.275, 18.9, Math.PI / 2, 3, .58, .10], [13.275, 7.35, Math.PI / 2, 4, .84, -.05], [13.275, 11.75, Math.PI / 2, 5, .80, .08], [27.525, 8.4, -Math.PI / 2, 6, .66, -.06], [27.525, 12.0, -Math.PI / 2, 7, 1.02, .05]].forEach(([x, z, r, i, w, a]) => { b.push([x, 1.64, z], [0, r, n === 2 ? a : 0]); P.painting(b, i, w); b.pop(); });
    b.push([6.65, 1.45, sw], [0, Math.PI, 0]); b.add('wood', rbox(.86, .66, .03, .01), [0, 0, .015], undefined, 1, 0x86583a); b.add('pic', P.pic(P.quad(.78, .58), AT.notice), [0, 0, .035]); b.pop();
    const pf = n === 2 ? [3, 1, 3, 4, 1, 3, 1] : [1, 2, 3, 4, 2, 1, 4]; [[10.0, 1.42], [10.45, 1.3], [10.9, 1.45], [11.35, 1.33], [11.8, 1.44]].forEach(([x, y], i) => plates([[x, y, sw - .01, Math.PI, pf[i]]]));
    if (n !== 2) { P.chain(b, [6.2, 2.55, 3.6], [12, 2.55, 3.6]); P.chain(b, [12, 2.55, 3.6], [18, 2.55, 3.6]); }
    b.push([23.2, 0, 2.75]); P.plant(b); b.pop(); box(23.2, 2.75, .3, .3); if (n !== 2) { b.push([19.6, 0, 4.35], [0, 1.5, 0]); P.trolley(b); b.pop(); box(19.6, 4.35, .74, .5); } else { b.push([26.9, .29, 12.6], [0, .4, 1.5]); P.wheelchair(b); b.pop(); box(26.9, 12.6, .7, .6); }
    b.push([27.52, 2.3, 8.3], [0, -Math.PI / 2, 0]); P.clock(b); b.pop();
    // day room: 13.2..22.8, 4.8..13.2
    b.push([13.62, 0, 9.2], [0, Math.PI / 2, 0]); P.telly(b); b.pop(); box(13.6, 9.2, .5, .8); b.push([13.55, 0, 10.55]); P.table(b, .5, .5, .58); b.pop(); box(13.55, 10.55, .5, .5);
    for (const [x, z] of first ? [[19.1, 11.45]] : doll ? [[21.4, 7.2]] : [[21.4, 7.2], [21.4, 10.8]]) { P.shadowBlob(b, x, z, 1.8, 1.8); b.add('wood', new THREE.CylinderGeometry(.62, .62, .03, 30), [x, .66, z], undefined, 1, 0x8a5a38); b.add('cloth', new THREE.CylinderGeometry(.64, .7, .2, 30, 3, true), [x, .59, z], undefined, 1, n === 2 ? 0x6b5a4a : 0xf0e4cc); b.add('cloth', new THREE.CircleGeometry(.64, 30), [x, .69, z], [-Math.PI / 2, 0, 0], 1, n === 2 ? 0x6b5a4a : 0xf0e4cc); b.add('wood', limb([x, 0, z], [x, .6, z], .16, .05), undefined, undefined, 1, 0x6f4529); box(x, z, 1.1, 1.1); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .3; b.add('paint', new THREE.CylinderGeometry(.12, .08, .014, 20), [x + Math.cos(a) * .42, .7, z + Math.sin(a) * .42], undefined, 1, 0xf5f0e4); b.add('paint', new THREE.CylinderGeometry(.036, .026, .07, 14), [x + Math.cos(a + .5) * .3, .73, z + Math.sin(a + .5) * .3], undefined, 1, 0xd6b49a); } }
    if (n !== 2) { P.chain(b, [13.4, 2.6, 6], [22.6, 2.6, 6], .5); P.chain(b, [13.4, 2.6, 11], [doll ? 20.2 : 22.6, 2.6, 11], .5); } b.push([doll ? 19.95 : 22.3, 0, 12.7]); P.plant(b); b.pop();
    const tv = Math.atan2(-1, 0); // facing the television (-x)
    if (n === 0) { [[16.6, 8.0], [17.3, 9.1], [16.6, 10.3], [18.6, 8.5], first ? [18.9, 6.9] : [18.6, 10.0]].forEach(([x, z], i) => sit(x, z, tv + (z - 9.2) * .16, { i })); sit(16.3, 2.98, Math.PI, { i: 5 }); }
    if (small) { b.push([25.72, 0, 9.0], [0, 1.4, 0]); P.wheelchair(b); b.pop(); box(25.72, 9.0, .7, .7); b.push([26.98, 0, 12.0], [0, 1.57, 0]); P.trolley(b); b.pop(); box(26.98, 12.0, .74, .5); b.push([25.75, 0, 14.6], [0, 1.9, 0]); P.wheelchair(b); b.pop(); box(25.75, 14.6, .7, .7); b.push([10.4, 0, 4.3], [0, 2.9, 0]); P.wheelchair(b); b.pop(); box(10.4, 4.3, .7, .7); }
    if (n === 1) { if (small) sit(14.4, 12.75, 0, { i: 0 }); sit(16.8, 12.75, 0, { i: 1 }); sit(19.2, 12.75, 0, { i: 2 }); sit(22.35, 8.9, Math.PI / 2, { i: 3 }); sit(15.7, 5.35, Math.PI, { i: 4 }); if (!small) sit(16.3, 2.98, Math.PI, { i: 5 }); sit(22.4, 2.98, Math.PI, { i: 7 }); }
    if (n === 2) { [[15.8, 7.2], [17.1, 7.0], [18.4, 7.2], [16.4, 8.6], [17.9, 8.5]].forEach(([x, z], i) => sit(x, z, Math.PI + (17.4 - x) * -.12, { i, plate: 1 + i % 4 })); sit(26.9, 6.9, -Math.PI / 2, { i: 2, plate: 3 }); }
    if (n <= 1 && !first) { b.push([23.35, 0, 6.6], [0, -2.0, 0]); P.wheelchair(b); b.pop(); box(23.35, 6.6, .7, .7); b.push([23.3, 0, 9.15], [0, 1.57, 0]); P.trolley(b); b.pop(); box(23.3, 9.15, .74, .5); }
    // washroom: 19.2..25.2, 14.4..19.2
    for (const x of [20.4, 21.6, 22.8]) { b.push([x, 0, 14.75]); P.sink(b); b.pop(); box(x, 14.7, .5, .5); b.push([x, 1.5, 14.48]); P.mirror(b, .42, .56, n === 2 ? 1 : 0); b.pop(); } b.add('blob', new THREE.PlaneGeometry(1.15, 2.1), [19.78, .012, 17.55], [-Math.PI / 2, 0, 0]); box(19.78, 17.55, .85, 1.75); b.push([20.42, 1.35, 18.46], [0, Math.PI / 2, 0]); P.curtain(b, .46, 2.1, n === 2 ? 0x8a8a70 : 0xd9e2d6); b.pop();
    b.push([24.6, 0, 18.5], [0, 2.4, 0]); P.wheelchair(b); b.pop(); box(24.6, 18.5, .7, .7);
    if (n === 1) { b.add('metal', rbox(.4, .02, .14, .006), [21.6, .885, 14.62], undefined, 1, 0xb5b9b8); }
    if (n === 2) { // the hairdresser's, room 4: 7.2..12, 4.8..10.8
      for (const [i, z] of [[0, 6.6], [1, 8.0], [2, 9.4]]) { sit(7.85, z, Math.PI / 2, { i, chair: 'arm', plate: [4, 1, 3][i] }); b.push([7.62, 1.36, z]); b.add('metal', new THREE.SphereGeometry(.2, 20, 12, 0, 6.3, 0, 1.75), undefined, undefined, 1, 0xa9b4a8); b.add('metal', limb([-.1, .1, 0], [-.35, -.2, 0], .02, .02), undefined, undefined, 1, 0x8d9297); b.pop(); }
      b.push([10.9, 0, 9.6]); P.table(b, .9, .5, .62); b.pop(); box(10.9, 9.6, .9, .5); b.push([10.9, .72, 9.6], [0, -2.2, 0]); const hb = P.head({ blank: 1, skin: 0xcfc2ab, old: 0 }); b.add('skin', hb, [0, .1, 0]); b.add('wood', limb([0, -.09, 0], [0, .02, 0], .05, .035), undefined, undefined, 1, 0x6b4229); b.pop(); for (let i = 0; i < 70; i++) b.add('cloth', new THREE.SphereGeometry(.018 + rnd() * .02, 6, 5), [8.8 + rnd() * 2.6, .012, 6 + rnd() * 3.4], undefined, [1, .4, 1], [0xd8d4cf, 0x8f8880, 0xb9b3ab][i % 3]);
    }
  }
  // ---------- every door is ours (stage 3) ----------
  if (maze) {
    const K = 9; plan = new Plan(K * 2, K * 2); plan.rect('M', 0, 0, K * 2, K * 2); T.srand(4242);
    const open = new Set(), seen = new Set(['0,0']), st = [[0, 0]], ek = (a, c) => [a, c].map(String).sort().join('|'); const nb = (x, z) => [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]].filter(([a, c]) => a >= 0 && c >= 0 && a < K && c < K);
    while (st.length) { const c = st[st.length - 1], o = nb(...c).filter(p => !seen.has(p + '')); if (!o.length) { st.pop(); continue; } const q = o[rnd() * o.length | 0]; seen.add(q + ''); open.add(ek(c, q)); st.push(q); }
    for (let z = 0; z < K; z++) for (let x = 0; x < K; x++) for (const q of [[x + 1, z], [x, z + 1]]) if (q[0] < K && q[1] < K && rnd() < .28) open.add(ek([x, z], q));
    const dist = new Map([['0,0', 0]]), qq = [[0, 0]]; let far = [0, 0]; while (qq.length) { const c = qq.shift(); far = c; for (const q of nb(...c)) if (open.has(ek(c, q)) && !dist.has(q + '')) { dist.set(q + '', dist.get(c + '') + 1); qq.push(q); } }
    const walls = []; for (let z = 0; z < K; z++) for (let x = 0; x < K; x++) { if (x + 1 < K && !open.has(ek([x, z], [x + 1, z]))) walls.push(['v', x * 2 + 2, z * 2], ['v', x * 2 + 2, z * 2 + 1]); if (z + 1 < K && !open.has(ek([x, z], [x, z + 1]))) walls.push(['h', x * 2, z * 2 + 2], ['h', x * 2 + 1, z * 2 + 2]); }
    for (const [o, x, z] of walls) { if (rnd() < .24) plan.set(o, x, z, 3, 9); else plan.set(o, x, z, 1); } for (let i = 0; i < K * 2; i++) for (const [o, x, z] of [['h', i, 0], ['h', i, K * 2], ['v', 0, i], ['v', K * 2, i]]) if (rnd() < .2) plan.set(o, x, z, 3, 9);
    for (let z = 0; z < K; z++) for (let x = 0; x < K; x++) { const g = String([x, z]) === String(far); if (g || (rnd() < .66 && x + z > 0) || x + z === 0) plan.lamp(x * 2 + 1, z * 2 + 1, g ? 0 : [0, 1, 1, 2, 3][rnd() * 5 | 0], g ? 1.3 : 1); }
    plan.finish(); const mid = c => [(c[0] * 2 + 1) * CS, (c[1] * 2 + 1) * CS]; S.goal = mid(far); S.start = [1.2, 1.2]; S.mazeDist = dist.get(far + '');
    // people parked in dead ends, facing the wall
    let k = 0; for (let z = 0; z < K; z++) for (let x = 0; x < K; x++) { const o = nb(x, z).filter(q => open.has(ek([x, z], q))); if (o.length !== 1 || String([x, z]) === String(far) || x + z === 0) continue; const [cx, cz] = mid([x, z]), dx = x - o[0][0], dz = z - o[0][1]; sit(cx + dx * .55, cz + dz * .55, Math.atan2(dx, dz), { i: k, plate: 1 + k % 4 }); k++; }
    for (const [cx, cz, r] of [[3, 1, .4], [1, 5, 2], [6, 3, 1], [5, 6, 2.8], [7, 7, .2]]) if (String([cx, cz]) !== String(far)) { const [x, z] = mid([cx, cz]); b.push([x + .75, 0, z + .7], [0, r, 0]); (cx % 2 ? P.wheelchair : P.armchair)(b, 0x6d5230); b.pop(); box(x + .75, z + .7, .6, .6); }
    b.push([S.goal[0], 0, S.goal[1]]); P.table(b, .5, .5, .6); b.pop(); box(S.goal[0], S.goal[1], .5, .5); for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = .5 + rnd() * 1.0; b.add('pic', P.plate(1 + i % 4, .13), [S.goal[0] + Math.cos(a) * Math.min(r, 1), .015 + i * .001, S.goal[1] + Math.sin(a) * Math.min(r, 1)], [-Math.PI / 2, 0, a]); }
  }
  // ---------- the long room (stage 4) ----------
  if (n === 4) {
    plan = new Plan(5, 22); plan.rect('N', 0, 0, 5, 22); const bz = 22 * CS - 1.35; for (let z = 3; z < 20; z += 3) plan.lamp(2.5, z, z % 2 ? 2 : 3, .95); plan.lamp(1.4, 20, 0, 1.5); plan.set('h', 2, 0, 3, 9); plan.finish(); nanaRoom({ bz, lump: 1, long: true });
    for (let i = 0; i < 9; i++) { const z = 3.4 + i * 2.2; sit(.75, z, Math.PI / 2, { i, plate: 1 + i % 4 }); sit(5.25, z + .5, -Math.PI / 2, { i: i + 2, plate: 1 + (i + 2) % 4 }); }
    for (let i = 0; i < 14; i++) { const z = 2 + i * 1.55, s = i % 2; b.push([s ? .075 : 5.925, 1.75 + rnd() * .5, z], [rnd() * .1, s ? Math.PI / 2 : -Math.PI / 2, (rnd() - .5) * .5]); P.photo(b, [5, 7, 1, 8, 7, 5, 2][i % 7], i % 7 === 2 ? .34 : .48); b.pop(); }
  }

  if (n >= 10) furnish(n, { S, b, L, group, mats, sit, box, plates, nanaRoom, T, P, Q, AT, rnd, setPlan: p => plan = p });
  if (!S.noArch) architecture(b, plan, style); S.plan = plan;
  for (const k in b.lists) { const g = b.merged(k); plan.bake(g); const m = new THREE.Mesh(g, mats(k)); m.castShadow = !['blob', 'out', 'out2', 'floor', 'gore', 'glass'].includes(k); m.receiveShadow = k !== 'out' && k !== 'out2'; if (k === 'blob') m.renderOrder = 1; if (k === 'gore') m.renderOrder = 2; if (k === 'glass') m.renderOrder = 4; group.add(m); }
  for (const h of heads) { var bd = P.residentBody(h.o); if (bd) { bd.position.set(h.cx, 0, h.cz); bd.rotation.y = h.ry; light(plan, h.cx, h.cz, bd.userData.u, L.sun); group.add(bd); }
    const g = P.residentHead(mats, h.o); g.position.set(h.x, 1.12, h.z); g.rotation.y = h.ry; light(plan, h.x, h.z, g.userData.u, L.sun); g.traverse(m => m.receiveShadow = true); group.add(g); S.residents.push({ g, x: h.x, z: h.z, base: h.ry, yaw: 0, body: bd }); }

  // ---------- light through the windows ----------
  if (L.sun) {
    const [c, i, d] = L.sun, dir = new THREE.Vector3(...d).normalize(), s = new THREE.DirectionalLight(c, i), C = new THREE.Vector3(14, 0, 8); s.position.copy(C).addScaledVector(dir, -30); s.target.position.copy(C); s.castShadow = true; s.shadow.mapSize.set(4096, 4096); const q = s.shadow.camera; q.left = -22; q.right = 17; q.top = first && !arrive ? 40 : 14; q.bottom = -14; q.near = 5; q.far = first && !arrive ? 90 : 60; s.shadow.bias = -.0006; s.shadow.normalBias = .02; s.shadow.radius = 3; s.shadow.autoUpdate = false; s.shadow.needsUpdate = true; group.add(s, s.target); S.sun = s;
    const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) }, uT: U.uT }, vertexShader: 'varying vec2 v; varying float d; void main(){v=uv; vec4 m=modelViewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c; uniform float uT; varying vec2 v; varying float d; void main(){float a=smoothstep(0.,.18,v.x)*smoothstep(1.,.82,v.x)*pow(max(1.-v.y,0.),1.3)*(.75+.25*sin(v.x*19.+uT*.13)); gl_FragColor=vec4(c*a*.11*smoothstep(.3,1.6,d),1.);}' });
    const pos = [], uv = []; for (const w of plan.wins) if (w.nz > 0) for (let k = 0; k < 5; k++) { const y = 1.0 + k * .33, t = Math.min((y) / -dir.y, 4.2), a = [w.x - .5, y, w.z], e = [w.x + .5, y, w.z], f = v => [v[0] + dir.x * t, v[1] + dir.y * t, v[2] + dir.z * t], A = f(a), E = f(e); pos.push(...a, ...e, ...A, ...e, ...E, ...A); uv.push(0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, bm); m.frustumCulled = false; m.renderOrder = 5; group.add(m);
  }
  { const N = 700, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set([rnd() * 9 - 4.5, rnd() * 2.7, rnd() * 9 - 4.5], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const dust = L.sun ? [.9, .75, .5, .5] : [.5, .5, .42, .16];
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, o: { value: new THREE.Vector3() }, c: { value: new THREE.Vector4(...dust) } }, vertexShader: 'uniform float uT; uniform vec3 o; varying float a; void main(){vec3 p=position+vec3(sin(uT*.07+position.y*9.),sin(uT*.05+position.x*7.)*.4,cos(uT*.06+position.z*5.))*.5; p.xz=mod(p.xz-o.xz+4.5,9.)-4.5+o.xz; vec4 m=viewMatrix*vec4(p,1.); a=smoothstep(4.5,1.,-m.z)*(.4+.6*sin(uT*.8+position.x*30.)); gl_Position=projectionMatrix*m; gl_PointSize=min(4.,3.2/-m.z+1.);}', fragmentShader: 'uniform vec4 c; varying float a; void main(){float d=length(gl_PointCoord-.5); if(d>.5)discard; gl_FragColor=vec4(c.rgb*c.a*max(a,0.)*(1.-d*2.),1.);}' })); m.frustumCulled = false; m.renderOrder = 6; group.add(m); S.dust = m; }

  // ---------- television ----------
  if (n <= 2) { const w = 48, h = 36, dt = new Uint8Array(w * h * 4), t = new THREE.DataTexture(dt, w, h); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(P.quad(.46, .36), new THREE.MeshBasicMaterial({ map: t })); m.position.set(13.62 + .272, .29, 9.2 + .06); m.rotation.y = Math.PI / 2; group.add(m); S.tv = { t, dt, w, h, x: 13.9, z: 9.2 }; }

  // ---------- doors, things to find, things the child thinks ----------
  const thing = (fill, p, r = [0, 0, 0], s = 1) => { const g = P.dyn(mats, fill); g.position.set(...p); g.rotation.set(r[0], r[1], r[2], 'YXZ'); g.scale.setScalar(s); plan.sample(p[0], p[1] + .15, p[2], g.userData.u); group.add(g); return g; };
  S.make = { glasses: b => P.glasses(b), teeth: b => P.teeth(b), hair: b => P.wig(b), plate: b => b.add('pic', P.plate(0, .125)) }; S.thing = thing;
  // where each part goes on the pillow (you are laying out a face, looking up)
  for (let i = 1; i < 5; i++) S.make['p' + i] = b => b.add('pic', P.plate(i, .125));
  S.lay = { plate: [[0, .755, .0], [-1.35, Math.PI, 0]], glasses: [[0, .79, .022], [-1.35, Math.PI, 0]], teeth: [[0, .775, -.082], [-1.3, Math.PI, 0]], hair: [[0, .745, .06], [-1.45, Math.PI, 0]] };
  S.place = k => { const [p, r] = S.lay[k]; return thing(S.make[k], [S.bed.x + p[0], p[1], S.bed.pz + p[2]], r, k === 'hair' ? 1.25 : k === 'glasses' ? 1.4 : 1.15); };
  if (n <= 2 || n === 5) S.roomDoor = door('v', 5, 3, 9, { flip: true });
  if (n <= 2 || n === 5) { S.bathDoor = door('v', 21, 13, -1, { flip: true }); [S.exitL, S.exitR] = pair('h', 21, 18, n === 2 ? .55 : .60); [S.eL, S.eR] = pair('v', 23, 2); for (const d of [S.eL, S.eR]) { d.locked = true; d.msg = 'It\'s locked.'; } if (first && !arrive) { [S.outL, S.outR] = pair('h', 21, 42); S.outR.slave = true; S.outL.cx = 26.4; } }
  if (n <= 1) { S.four = door('v', 21, 6, 4, { flip: true }); S.whiteDoor = door('v', 21, 9, -1, { col: 0xe9ecee, turn: -1 }); S.whiteDoor.locked = true; S.whiteDoor.msg = 'It\'s locked.'; }
  if (n === 2) S.whiteDoor = door('v', 21, 9, -1, { col: 0xe9ecee, turn: -1 });
  if (n <= 2 && !arrive || n === 5) { S.vestDoor = door('v', 23, 11, n === 2 ? 9 : 1); S.vestDoor.g.traverse(o => { o.receiveShadow = true; }); if (n === 5) { S.vestDoor.locked = true; } }
  if (n === 2) S.wetDoor = door('v', 21, 6, 9, { flip: true });
  if (n === 2) { S.hairDoor = door('h', 7, 4, 4); }
  S.door = door; S.dyn = fill => P.dyn(mats, fill); if (n <= 2) tub(S, n ? 'tubold' : 'tubnice', 19.78, 17.55, -1); S.doorsFn?.(door);
  if (n === 2 || maze || L.nurse || n === 31 || first && !arrive) { S.nurse = P.nurse(mats); group.add(S.nurse); if (first || again || n === 31) S.nurse.visible = false; }
  if (n === 4) { S.nana = P.nana(mats, {}); S.nana.visible = false; S.nana.position.set(1.5, 0, S.bed.z); group.add(S.nana); for (const u of S.nana.userData.us) plan.sample(S.nana.position.x, 1.2, S.nana.position.z, u); }
  S.start ||= n === 5 ? [2.35, 4.4] : n === 4 ? [3.0, 1.0] : [4.25, 1.8]; S.look ||= n === 0 ? [1.5, .6, 4.6] : n === 5 ? [3.5, 1.05, 1.2] : n === 4 ? [2.2, .9, 24] : maze ? [6, 1.1, 2.4] : [1.5, .7, 5.2];
  S.word = word; S.dispose = () => { group.traverse(o => { o.geometry?.dispose(); o.skeleton?.dispose(); for (const M of [].concat(o.material || [])) { for (const k in M) { const t = M[k]; if (t && (t.isCanvasTexture || t.isDataTexture)) t.dispose(); } M.dispose?.(); } }); /* drawn pictures and bones too, or every restart leaves some behind. One that is shared is only sent to the graphics card again when it is needed */ mats.dispose(); S.gridTex.dispose(); S.sun?.shadow.map?.dispose(); }; S.gridTex = plan.gridTex(); return S;
}
