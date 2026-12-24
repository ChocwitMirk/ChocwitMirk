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

{ id: 'ram', snout: .3, name: 'Warlord Ramhorn', kind: 'Giant stuffed ram', title: 'Conqueror of every toy box', voice: ['roar', 48, 'ram', .82], stance: 'heavy', hp: 118, pow: .84, spd: .86, jump: .9, boss: true, giant: true, weapon: true,
  body: { torso: .84, tw: .46, td: .39, leg: .6, head: .37, arm: .7, ar: .165, lr: .19, hand: .19, foot: .21, sh: .47, hip: .23, fur: .06, scale: 1.3 },
  col: { main: 0x37303c, belly: 0x4a4250, limb: 0x37303c, paw: 0x241d28, pad: 0x120d14, face: 0xd8cbb4, horn: 0xc9a86a },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H, steel = 0x6d7482, gold = 0xe0a92e;
    H.skull(v => v.z > hr * .1 && v.y < hc + hr * .3 ? col.face : col.main); H.muzzle({ c: col.face, s: [.5, .4, .58], y: -.3, z: .66, nose: 0x1a1014, ns: [.16, .09, .08] });
    for (const x of [1, -1]) for (let i = 0; i < 18; i++) { const a = i * 20 * D2R - .3, R = hr * (.66 - i * .021); b.add('shine', G3.sph(14, 10), 'head', { p: [x * (hr * .74 + i * .0165), hc + hr * .34 + Math.cos(a) * R, -hr * .12 - Math.sin(a) * R], s: .108 * (1 - i * .043), c: i % 2 ? col.horn : shade(col.horn, .72) }); }
    H.eyes({ iris: 0xff2a10, white: 0x2a0606, r: .17, yaw: 25, pitch: 10, tilt: 34, k: 1.02 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add('fur', G3.sph(16, 12), 'chest', { p: [Math.sin(a) * .27, S.torso * .55 + (i % 2) * .03, Math.cos(a) * .22 - .03], s: .125, c: i % 2 ? col.main : 0x4d4555, f: F * 1.8 }); } // wool ruff
    if (H.plain) return warHammer(H, steel, gold);
    b.add('shine', G3.cap(), 'head', { p: [0, hc + hr * .12, -.01], s: [hr * 1.1, hr * 1.02, hr * 1.06], c: steel }); b.add('shine', G3.tor(.09), 'head', { p: [0, hc + hr * .14, -.01], r: [90, 0, 0], s: [hr * 1.11, hr * 1.07, hr * .8], c: gold }); b.add('shine', G3.box(), 'head', { p: [0, hc + hr * .02, hr * 1.12], r: [-12, 0, 0], s: [.06, hr * .62, .035], c: steel });
    for (let i = 0; i < 5; i++) b.add('shine', G3.cone(10, 3), 'head', { p: [0, hc + hr * (1.24 - Math.abs(i - 1.3) * .12), hr * (.62 - i * .36)], r: [48 - i * 32, 0, 0], s: [.042, .22, .042], c: i % 2 ? gold : 0xd8dee8 });
    shirt(H, v => Math.abs(v.x) < .02 ? 0x3a3f4a : Math.sin(v.y * 30) > .93 ? gold : steel, { y0: .3, y1: .92, d: .03, shine: 1 }); skullBadge(H, S.torso * .3);
    bigPads(H, steel, 0xe6ebf2, 1.25); cape(H, A, AD); belt(H, 0x2a1a14, gold, 1); tabard(H, A, gold); for (const n of ['L', 'R']) { b.add('shine', G3.limb(S.arm * .34, S.ar + F + .03, S.ar + F + .015), 'fore' + n, { p: [0, -.04, 0], c: steel }); for (let i = 0; i < 3; i++) b.add('shine', G3.cone(8, 2), 'fore' + n, { p: [(n === 'L' ? 1 : -1) * (S.ar + F + .07), -.07 - i * .09, 0], r: [0, 0, n === 'L' ? -78 : 78], s: [.03, .13, .03], c: 0xe6ebf2 }); }
    boots(H, steel, { shine: 1, cuff: gold }); warHammer(H, steel, gold);
  },
  combos: [['Tribute', '1:backfist:M:6 2:hammer:O:9:kd'], ['Conquest', 'f2:hammerswing:M:8 1:headbutt:H:7:st'], ['Kneel', 'b3:stomp:M:7 2:hammerswing:M:10:pop'], ['Iron rule', '2:hammerswing:M:7 2:hammerswing:M:7 2:hammer:O:9:kd']],
  sp: [{ n: 'Hammer toss', t: 'proj', k: 'mallet', v: .15, d: 10, fx: 'kd' }, { n: 'Warpath', t: 'rush', a: 'headbutt', armor: 2, d: 13, fx: 'kd' }, { n: 'Ground breaker', t: 'wave', k: 'crack', a: 'hammer', d: 13 }],
  vars: [{ n: 'Emperor', d: 'Hits 10% harder', c: 0x9c1420, perk: { dmg: 1.1 }, sp: { n: 'War laugh', t: 'buff', armor: 3 } },
    { n: 'Stormbringer', d: 'Specials hit 15% harder', c: 0x3a3a9c, perk: { special: 1.15 }, sp: { n: 'Falling sky', t: 'drop', k: 'meteor', cnt: 2, d: 15 } },
    { n: 'Undefeated', d: 'Heals a little on every landed special', c: 0x2f6a3a, perk: { leech: 2.5 }, sp: { n: 'Throne breaker', t: 'stomp', d: 13 } }],
  xray: ['Crushing defeat', [['hammerswing', 'chest'], ['hammer', 'head'], ['headbutt', 'chest']]], fin: ['Nailed it', 'flatten'],
  taunt: ['Your toy box belongs to me.', 'Kneel, cushion.'], end: 'Ramhorn conquered every toy box in the house. Now he has to tidy them.' }
);
function bangles(H, c) { const { b, S, F } = H; for (const n of ['L', 'R']) for (const f of H.b.bones['fore2' + n] ? ['fore', 'fore2'] : ['fore']) b.add('shine', G3.tor(.16), f + n, { p: [0, -S.arm * .2, 0], r: [90, 0, 0], s: [S.ar + F * .55, S.ar + F * .55, .34], c }); }
function bigPads(H, c, spike, k = 1) { const { b, S } = H; for (const x of [1, -1]) { for (let j = 0; j < 2; j++) b.add('shine', G3.cap(), 'chest', { p: [x * (S.sh + .02 + j * .07), S.torso * .44 - j * .09, 0], r: [0, 0, -x * (24 + j * 18)], s: [.2 * k, .13 * k, .21 * k], c: j ? shade(c, .75) : c }); for (let i = 0; i < 5; i++) { const q = (i - 2) * .5; b.add('shine', G3.cone(9, 2), 'chest', { p: [x * (S.sh + .07 + Math.cos(q) * .05), S.torso * .44 + .15 * k - Math.abs(i - 2) * .03, Math.sin(q) * .19 * k], r: [q * 40, 0, -x * 26], s: [.036, .22 * k - Math.abs(i - 2) * .03, .036], c: spike }); } } }
function skullBadge(H, y) { const { b, S, F } = H, z = H.skinAt(0, y)[2] + F + .05, yy = y - S.torso * .36; b.add('felt', G3.sph(18, 12), 'chest', { p: [0, yy, z], s: [.1, .09, .045], c: 0xf4ead8 }); b.add('felt', G3.box(), 'chest', { p: [0, yy - .09, z], s: [.1, .06, .05], c: 0xf4ead8 }); for (const x of [-1, 1]) b.add('felt', G3.sph(10, 8), 'chest', { p: [x * .042, yy - .005, z + .036], s: [.027, .03, .016], c: 0x1a0c10 }); for (const x of [-1, 0, 1]) b.add('felt', G3.box(), 'chest', { p: [x * .028, yy - .09, z + .026], s: [.006, .05, .006], c: 0x1a0c10 }); }
function warHammer(H, steel, gold) {
  const g = outfitGroup(H, 'weapon', [0, 0, 0], [-46, 0, 0], 1); g('felt', G3.cyl(1, 1, 12), { p: [0, -.3, 0], s: [.034, 1.1, .034], c: 0x5a3420 }); for (let i = 0; i < 5; i++) g('felt', G3.tor(.3), { p: [0, .08 - i * .05, 0], r: [90, 0, 0], s: [.038, .038, .06], c: 0x2a1610 }); g('shine', G3.sph(12, 10), { p: [0, .27, 0], s: .055, c: gold });
  g('shine', G3.cyl(1, 1, 26), { p: [0, -.84, 0], r: [90, 0, 0], s: [.17, .46, .17], c: steel }); for (const z of [-1, 1]) { g('shine', G3.cyl(1, 1, 26), { p: [0, -.84, z * .25], r: [90, 0, 0], s: [.2, .09, .2], c: gold }); g('shine', G3.cone(12, 2), { p: [0, -.84, z * .35], r: [z * 90, 0, 0], s: [.1, .13, .1], c: 0xe6ebf2 }); } g('shine', G3.cone(12, 2), { p: [0, -1.06, 0], r: [180, 0, 0], s: [.06, .16, .06], c: 0xe6ebf2 }); g('shine', G3.sph(12, 8), { p: [.165, -.84, 0], s: [.03, .06, .06], c: 0xd21a2e }); g('shine', G3.sph(12, 8), { p: [-.165, -.84, 0], s: [.03, .06, .06], c: 0xd21a2e });
}
