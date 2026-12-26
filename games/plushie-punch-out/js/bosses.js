'use strict';
/* The two giants. Same format as roster.js, with a few extras:
   giant: heavier to launch, and shrugs off one hit every few seconds.
   arms4: a second pair of arms (arm2L, fore2L, arm2R, fore2R) that follows the first.
   pow: how hard its hits land (1 is normal), since long reach already gives a giant plenty of them.
   weapon: a bone called "weapon" that is always in the hand further from the camera's far side, so it swings on both facings. */
ROSTER.push(
{ id: 'hug', snout: .3, name: 'The Huggernaut', kind: 'Four-armed stuffed ape', title: 'Prince of the bottomless bin', voice: ['roar', 62, 'hug', .92], stance: 'heavy', hp: 114, pow: .84, spd: .84, jump: .9, boss: true, giant: true, arms4: true,
  body: { torso: .84, tw: .47, td: .41, leg: .44, head: .37, arm: .7, ar: .155, lr: .19, hand: .2, foot: .22, sh: .47, hip: .24, fur: .07, scale: 1.32 },
  col: { main: 0x6b2f4e, belly: 0xd9a58c, paw: 0x3d1a30, claw: 0xe8dcc0, pad: 0xb87a68, face: 0xd9a58c }, headShape: [1, .98, .92],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => { const e = Math.abs(v.x) - hr * .36; return v.z > hr * .2 && (e * e + (v.y - hc - hr * .12) ** 2 < (hr * .42) ** 2) ? col.face : col.main; });
    H.muzzle({ c: col.face, s: [.62, .42, .5], y: -.34, z: .66, nose: null }); for (const x of [-1, 1]) b.add('felt', G3.sph(8, 6), 'head', { p: [x * hr * .13, hc - hr * .08, hr * 1.1], s: [.03, .024, .02], c: 0x2a0f18 });
    b.add('fur', G3.sph(26, 12), 'head', { p: [0, hc + hr * .36, hr * .7], s: [hr * .72, hr * .17, hr * .34], c: col.main, f: F }); // heavy brow
    H.eyes({ iris: 0xffb31a, r: .16, yaw: 23, pitch: 7, tilt: 28, k: 1 });
    H.ears({ yaw: 80, pitch: 8, len: .2, w: .22, c: col.main, inn: col.face, rot: 78, th: .4, sp: { k: .4, d: .6 } });
    for (const x of [-1, 1]) b.add('shine', G3.cone(10, 4), 'head', { p: [x * hr * .34, hc - hr * .34, hr * 1.1], r: [-8, 0, -x * 8], s: [.034, .13, .034], c: 0xfff4dc }); // tusks point up
    for (let i = 0; i < 7; i++) b.add('fur', G3.sph(12, 9), 'head', { p: [0, hc + hr * (1.02 - (i / 7) ** 2 * .7), hr * (.5 - i * .24)], s: [.065, .12, .1], c: i % 2 ? A : col.main, f: F * 1.7 });
    if (H.plain) return;
    band(H, a => S.torso * (.5 + .36 * Math.sin(a)), .1, 0x4a2a18, 0xe0b23a); band(H, a => S.torso * (.5 - .36 * Math.sin(a)), .1, 0x4a2a18, 0xe0b23a); b.add('shine', G3.cyl(1, 1, 20), 'chest', { p: [0, S.torso * .14, S.td + F + .05], r: [86, 0, 0], s: [.11, .05, .11], c: 0xe0b23a }); b.add('shine', G3.sph(14, 10), 'chest', { p: [0, S.torso * .14, S.td + F + .075], s: [.055, .055, .03], c: A });
    belt(H, 0x4a2a18, 0xe0b23a, 1); tabard(H, A, 0xe0b23a); bangles(H, 0xe0b23a);
  },
  combos: [['All hands', '1:quad:M:7 1:quad:M:7:kd'], ['Clap back', 'f2:doublepunch:M:7 2:quad:M:9:pop'], ['Knuckle down', '2:hook:M:6 2:overhand:O:9:kd'], ['Big foot', '3:stomp:M:6 4:bellybump:M:9:kd']],
  sp: [{ n: 'Cannonball', t: 'proj', k: 'ball', v: .13, d: 9, fx: 'kd' }, { n: 'Four-fist fury', t: 'flurry', a: 'quad', hits: 5, d: 14 }, { n: 'Belly flop', t: 'stomp', d: 13 }],
  vars: [{ n: 'Crusher', d: 'Hits 10% harder', c: 0xd8481c, perk: { dmg: 1.1 }, sp: { n: 'Squeeze', t: 'grab', d: 18 } },
    { n: 'Tremor', d: 'Specials hit 15% harder', c: 0x2a8f7a, perk: { special: 1.15 }, sp: { n: 'Quake clap', t: 'wave', k: 'crack', a: 'quad', d: 12 } },
    { n: 'Old hide', d: 'Takes 12% less damage', c: 0x3a4fa8, perk: { def: .88 }, sp: { n: 'Chest drum', t: 'buff', armor: 3 } }],
  xray: ['Handful', [['quad', 'chest'], ['doublepunch', 'chest'], ['headbutt', 'head']]], fin: ['Group discount', 'four'],
  taunt: ['I can hug you and hit you at the same time.', 'Four arms. No mercy. Very soft.'], end: 'The Huggernaut finally found someone big enough to hug him back. It was a sofa.' },

{ id: 'ram', snout: .3, name: 'Warlord Ramhorn', kind: 'Giant cyborg ram', title: 'Half ram, half machine', voice: ['roar', 48, 'ram', .82], stance: 'heavy', hp: 118, pow: .84, spd: .86, jump: .9, boss: true, giant: true, weapon: true,
  body: { torso: .84, tw: .46, td: .39, leg: .6, head: .37, arm: .7, ar: .165, lr: .19, hand: .19, foot: .21, sh: .47, hip: .23, fur: .06, scale: 1.3 },
  col: { main: 0x37303c, belly: 0x4a4250, limb: 0x37303c, paw: 0xdde2ea, pad: 0x343843, face: 0xd8cbb4, horn: 0xc9a86a },
  parts(H) { const { b, S, col, A, hr, hc, F } = H, C = CYB, red = hot(0xff2412, 2.2), seam = v => v.x < .035; // the machine half is his left side, the one you see when he is the opponent
    H.skull(v => v.z > hr * .1 && v.y < hc + hr * .3 ? col.face : col.main); H.muzzle({ c: col.face, s: [.5, .4, .58], y: -.3, z: .66, nose: 0x1a1014, ns: [.16, .09, .08] });
    const horn = (i, k = 1) => { const a = i * 20 * D2R - .3, R = hr * (.66 - i * .021); return [k * (hr * .74 + i * .0165), hc + hr * .34 + Math.cos(a) * R, -hr * .12 - Math.sin(a) * R]; };
    for (let i = 0; i < 18; i++) { const s = .108 * (1 - i * .043); b.add('shine', G3.sph(14, 10), 'head', { p: horn(i, -1), s, c: i % 2 ? col.horn : shade(col.horn, .72) }); // one horn he grew, one that was bolted on
      b.add('shine', G3.sph(16, 12), 'head', { p: horn(i), s: i % 3 === 1 ? s * .92 : s * 1.04, c: i % 3 === 1 ? hot(0x3f9dff, 1.7) : i % 3 ? C.grey : C.white }); }
    H.eyes({ iris: 0xd88a1e, r: .17, yaw: 25, pitch: 10, tilt: 34, k: 1.02 });
    const half = (p, s, c) => { const g = new THREE.SphereGeometry(1, 40, 44, Math.PI / 2, Math.PI); b.add('shine', g, 'head', { p, s, c }); }, rim = (p, s, t = .05) => b.add('shine', G3.tor(t, 360, 44), 'head', { p, r: [0, 90, 0], s, c: C.dark }), he = H.he, K = hr + F * .95;
    half([0, hc, 0], [K * he[0], K * he[1], K * he[2]], v => seam(v) ? C.dark : v.y > hc + hr * .42 ? circuit(v) : v.y > hc + hr * .34 ? C.grey : v.z > hr * .45 || v.y > hc - hr * .3 ? C.white : C.grey); rim([.004, hc, 0], [K * he[2] * 1.005, K * he[1] * 1.005, .3], .022);
    half([0, hc - hr * .3, hr * .66], [hr * .5 + F * .75, hr * .4 + F * .75, hr * .58 + F * .75], v => seam(v) ? C.dark : v.y > hc - hr * .52 ? 0xc3cad6 : C.grey); for (const y of [-.2, -.34]) b.add('shine', G3.box(), 'head', { p: [(hr * .5 + F * .75) * .9, hc + hr * y, hr * .8], r: [0, -14, 0], s: [.03, .014, hr * .5], c: C.dark });
    { const p = H.at(26, 11, 1), n = V3(p[0], p[1] - hc, p[2] * 1.5).normalize(), at = d => [p[0] + n.x * d, p[1] + n.y * d, p[2] + n.z * d], r = [-5, 22, 0], R = hr * .2; b.add('shine', G3.sph(20, 14), 'head', { p: at(F * .9), r, s: [R * 1.45, R * 1.3, R * .7], c: C.grey }); b.add('shine', G3.tor(.16, 360, 26), 'head', { p: at(F * .9 + R * .55), r, s: [R * 1.05, R * 1.05, R * .9], c: C.dark }); b.add('shine', G3.sph(18, 12), 'head', { p: at(F * .9 + R * .55), r, s: [R * .92, R * .92, R * .42], c: red }); b.add('shine', G3.sph(12, 8), 'head', { p: at(F * .9 + R * .93), r, s: [R * .34, R * .34, R * .12], c: hot(0xffc8a0, 1.8) }); b.add('shine', G3.box(), 'head', { p: at(F * .9 + R * .75).map((q, i) => q + (i === 1 ? R * .82 : 0)), r: [-5, 22, 24], s: [R * 2.3, R * .42, R * .8], c: C.white }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add('fur', G3.sph(16, 12), 'chest', { p: [Math.sin(a) * .27, S.torso * .55 + (i % 2) * .03, Math.cos(a) * .22 - .03], s: .125, c: i % 2 ? col.main : shade(col.main, 1.12), f: F * 1.8 }); } // wool ruff
    robotArm(H, 'L', 1); if (H.plain) return warHammer(H); robotArm(H, 'R', -1);
    const T = S.torso; shirt(H, v => { const y = v.y / T, e = y; return e > .6 ? C.white : e > .57 ? C.dark : e > .4 ? C.grey : e > .38 ? C.dark : Math.abs(v.x) < .015 || Math.sin(v.y * 46) > .9 ? 0x2c2f39 : C.black; }, { y0: -.12, y1: .93, d: .03, shine: 1 }); // chest plate over a black under-suit
    { const y = T * .6, z = H.skinAt(0, y)[2] + F, yy = y - T * .36, g = outfitGroup(H, 'chest', [0, yy, z], [-8, 0, 0], 1); g('shine', G3.cyl(1, .8, 6), { p: [0, 0, .02], r: [90, 0, 0], s: [.155, .09, .155], c: C.grey }); g('shine', G3.cyl(1, 1, 26), { p: [0, 0, .06], r: [90, 0, 0], s: [.105, .05, .105], c: C.dark }); g('shine', G3.sph(20, 12), { p: [0, 0, .08], s: [.085, .085, .035], c: hot(A, 2) }); for (let i = 0; i < 3; i++) g('shine', G3.box(), { p: [Math.sin(i * 2.094) * .094, Math.cos(i * 2.094) * .094, .092], r: [0, 0, -i * 120], s: [.03, .036, .03], c: C.white }); }
    belt(H, C.grey, C.white, 1); for (const x of [1, -1]) { b.add('shine', G3.sph(24, 16), 'hips', { p: [x * (S.tw * .92 + F), T * .06, 0], s: [.07, .14, .17], c: C.grey }); bolt(H, 'hips', [x * (S.tw * .92 + F + .06), T * .06, 0], [0, x * 90, 0], .055); }
    pants(H, C.black, { len: .5, top: .06 });
    for (const [n, x] of [['L', 1], ['R', -1]]) { const r = S.lr + F, q = 'shin' + n, u = 'leg' + n; b.add('shine', G3.cyl(1, .94, 44), u, { p: [0, -S.leg * .3, 0], s: [r + .035, S.leg * .24, r + .035], c: circuit }); for (const y of [-.18, -.42]) b.add('shine', G3.tor(.12, 360, 30), u, { p: [0, -S.leg * (y === -.18 ? .185 : .415), 0], r: [90, 0, 0], s: [r + .035, r + .035, .16], c: C.white });
      bolt(H, u, [x * (r + .03), -S.leg * .3, .03], [0, x * 78, 0], .05); b.add('shine', G3.limb(S.leg * .34, r + .05, r + .075), q, { p: [0, -S.leg * .06, 0], c: v => v.y < -S.leg * .33 ? C.grey : C.white }); b.add('shine', G3.box(), q, { p: [0, -S.leg * .03, r + .04], r: [-8, 0, 0], s: [.15, .16, .13], c: C.grey }); b.add('shine', G3.box(), q, { p: [0, -S.leg * .03, r + .105], r: [-8, 0, 0], s: [.08, .02, .02], c: hot(A, 1.5) }); bolt(H, q, [x * (r + .085), -S.leg * .3, 0], [0, x * 90, 0], .05); }
    boots(H, v => v.z > S.foot * 1.5 || v.y < -S.leg * .5 - S.foot * .35 ? C.grey : C.white, { shine: 1 }); for (const n of ['L', 'R']) b.add('shine', G3.cyl(1, 1, 36), 'shin' + n, { p: [0, -S.leg * .5 - S.foot * .52, S.foot * .55], s: [S.foot * .92 + F + .03, .085, S.foot * 1.45 + F + .035], c: C.dark });
    { const g = outfitGroup(H, 'chest', [0, T * .24, -S.td - F - .02], [6, 0, 0], 1); g('shine', G3.box(), { s: [.34, .34, .12], c: C.grey }); g('shine', G3.box(), { p: [0, .02, -.05], s: [.26, .2, .06], c: C.white }); for (const x of [-1, 1]) { g('shine', G3.cyl(1, .8, 16), { p: [x * .13, -.18, -.02], s: [.06, .12, .06], c: C.dark }); g('shine', G3.sph(12, 8), { p: [x * .13, -.24, -.02], s: [.045, .03, .045], c: hot(A, 2) }); } } // power pack
    warHammer(H);
  },
  combos: [['Tribute', '1:backfist:M:6 2:hammer:O:9:kd'], ['Conquest', 'f2:hammerswing:M:8 1:headbutt:H:7:st'], ['Kneel', 'b3:stomp:M:7 2:hammerswing:M:10:pop'], ['Iron rule', '2:hammerswing:M:7 2:hammerswing:M:7 2:hammer:O:9:kd']],
  sp: [{ n: 'Hammer toss', t: 'proj', k: 'mallet', v: .15, d: 10, fx: 'kd' }, { n: 'Warpath', t: 'rush', a: 'headbutt', armor: 2, d: 13, fx: 'kd' }, { n: 'Ground breaker', t: 'wave', k: 'crack', a: 'hammer', d: 13 }],
  vars: [{ n: 'Emperor', d: 'Hits 10% harder', c: 0x9c1420, perk: { dmg: 1.1 }, sp: { n: 'War laugh', t: 'buff', armor: 3 } },
    { n: 'Stormbringer', d: 'Specials hit 15% harder', c: 0x3a3a9c, perk: { special: 1.15 }, sp: { n: 'Falling sky', t: 'drop', k: 'meteor', cnt: 2, d: 15 } },
    { n: 'Undefeated', d: 'Heals a little on every landed special', c: 0x2f6a3a, perk: { leech: 2.5 }, sp: { n: 'Throne breaker', t: 'stomp', d: 13 } }],
  xray: ['Crushing defeat', [['hammerswing', 'chest'], ['hammer', 'head'], ['headbutt', 'chest']]], fin: ['Nailed it', 'flatten'],
  taunt: ['Half wool. Half steel. All yours to lose to.', 'Kneel, cushion. My batteries are full.'], end: 'Ramhorn conquered every toy box in the house. Then he needed four new batteries.' }
);
function bangles(H, c) { const { b, S, F } = H; for (const n of ['L', 'R']) for (const f of H.b.bones['fore2' + n] ? ['fore', 'fore2'] : ['fore']) b.add('shine', G3.tor(.16), f + n, { p: [0, -S.arm * .2, 0], r: [90, 0, 0], s: [S.ar + F * .55, S.ar + F * .55, .34], c }); }
function bigPads(H, c, spike, k = 1) { const { b, S } = H; for (const x of [1, -1]) { for (let j = 0; j < 2; j++) b.add('shine', G3.cap(), 'chest', { p: [x * (S.sh + .02 + j * .07), S.torso * .44 - j * .09, 0], r: [0, 0, -x * (24 + j * 18)], s: [.2 * k, .13 * k, .21 * k], c: j ? shade(c, .75) : c }); for (let i = 0; i < 5; i++) { const q = (i - 2) * .5; b.add('shine', G3.cone(9, 2), 'chest', { p: [x * (S.sh + .07 + Math.cos(q) * .05), S.torso * .44 + .15 * k - Math.abs(i - 2) * .03, Math.sin(q) * .19 * k], r: [q * 40, 0, -x * 26], s: [.036, .22 * k - Math.abs(i - 2) * .03, .036], c: spike }); } } }
function skullBadge(H, y) { const { b, S, F } = H, z = H.skinAt(0, y)[2] + F + .05, yy = y - S.torso * .36; b.add('felt', G3.sph(18, 12), 'chest', { p: [0, yy, z], s: [.1, .09, .045], c: 0xf4ead8 }); b.add('felt', G3.box(), 'chest', { p: [0, yy - .09, z], s: [.1, .06, .05], c: 0xf4ead8 }); for (const x of [-1, 1]) b.add('felt', G3.sph(10, 8), 'chest', { p: [x * .042, yy - .005, z + .036], s: [.027, .03, .016], c: 0x1a0c10 }); for (const x of [-1, 0, 1]) b.add('felt', G3.box(), 'chest', { p: [x * .028, yy - .09, z + .026], s: [.006, .05, .006], c: 0x1a0c10 }); }
// ---- machine parts ----
const CYB = { white: 0xeef2f8, grey: 0x868c9a, dark: 0x343843, black: 0x15161c };
const hot = (c, k) => new THREE.Color(c).multiplyScalar(k); // brighter than the lights, so it seems lit from inside
function circuit(v) { const a = Math.sin(v.x * 52 + Math.sin(v.y * 38) * 1.7 + v.z * 21), c = Math.sin(v.y * 47 + Math.sin(v.x * 33 + v.z * 40) * 1.9); return a * c > .16 ? 0x8cc2ff : 0x2458c4; }
function bolt(H, bone, p, r, k) { const g = outfitGroup(H, bone, p, r, k); g('shine', G3.cyl(1, 1.1, 20), { r: [90, 0, 0], s: [1, .5, 1], c: CYB.grey }); g('shine', G3.tor(.2, 360, 20), { p: [0, 0, .28], s: [.82, .82, .8], c: CYB.dark }); g('shine', G3.sph(14, 8), { p: [0, 0, .24], s: [.62, .62, .2], c: hot(0x3f9dff, 1.5) }); }
function robotArm(H, n, x) { // round shoulder, bare wool at the biceps, plated forearm and a square fist
  const { b, S, F } = H, C = CYB, r = S.ar + F, L = S.arm, u = 'arm' + n, f = 'fore' + n, y0 = -L * .5 - S.hand * .3, h = S.hand + F * .8;
  b.add('shine', G3.sph(56, 40), u, { p: [x * .035, .01, 0], s: [r * 1.32, r * 1.22, r * 1.34], c: v => v.y < -r * .62 ? C.grey : v.y < -r * .48 ? C.white : circuit(v) }); for (const z of [-1, 1]) bolt(H, u, [x * (.035 + r * .95), -r * .1, z * r * .66], [0, x * (90 - z * 42), 0], .055);
  b.add('shine', G3.cyl(1, 1, 24), u, { p: [0, -L * .46, 0], s: [r + .035, L * .16, r + .035], c: C.black }); b.add('shine', G3.limb(L * .27, r + .02, r + .055), f, { p: [0, -.035, 0], c: v => v.y < -L * .27 ? C.grey : Math.sin(Math.atan2(v.z, v.x * x)) > -.55 && v.y < -.05 ? circuit(v) : C.white }); b.add('shine', G3.tor(.16, 360, 28), f, { p: [0, -L * .32, 0], r: [90, 0, 0], s: [r + .055, r + .055, .2], c: C.grey }); bolt(H, f, [x * (r + .045), -L * .13, 0], [0, x * 90, 0], .055);
  b.add('shine', G3.sph(26, 18), f, { p: [0, y0, .01], s: [h * 1.13, h * 1.13, h * 1.17], c: C.white }); for (let i = 0; i < 4; i++) b.add('shine', G3.sph(12, 10), f, { p: [(i - 1.5) * h * .5, y0 - h * .62, h * .62], s: [h * .3, h * .52, h * .52], c: C.grey }); b.add('shine', G3.sph(14, 10), f, { p: [-x * h * .72, y0 + h * .2, h * .72], r: [30, 0, 0], s: [h * .34, h * .56, h * .36], c: C.grey });
}
function warHammer(H) {
  const g = outfitGroup(H, 'weapon', [0, 0, 0], [-26, 0, 0], 1), C = CYB, lit = hot(H.A, 1.8); g('shine', G3.cyl(1, 1, 14), { p: [0, -.3, 0], s: [.036, 1.1, .036], c: C.dark }); for (let i = 0; i < 5; i++) g('felt', G3.tor(.3), { p: [0, .08 - i * .05, 0], r: [90, 0, 0], s: [.04, .04, .06], c: C.black }); g('shine', G3.sph(12, 10), { p: [0, .27, 0], s: .055, c: lit }); for (const y of [-.36, -.5]) g('shine', G3.tor(.3), { p: [0, y, 0], r: [90, 0, 0], s: [.045, .045, .08], c: lit });
  g('shine', G3.cyl(1, 1, 44), { p: [0, -.84, 0], r: [90, 0, 0], s: [.17, .46, .17], c: circuit }); for (const z of [-1, 1]) { g('shine', G3.cyl(1, 1, 8), { p: [0, -.84, z * .25], r: [90, 0, 0], s: [.215, .12, .215], c: C.white }); g('shine', G3.cyl(1, 1, 8), { p: [0, -.84, z * .32], r: [90, 0, 0], s: [.18, .05, .18], c: C.grey }); g('shine', G3.sph(18, 10), { p: [0, -.84, z * .34], s: [.1, .1, .05], c: lit }); } g('shine', G3.box(), { p: [0, -1.0, 0], s: [.12, .07, .3], c: C.grey }); g('shine', G3.box(), { p: [0, -.68, 0], s: [.14, .08, .2], c: C.white });
}
