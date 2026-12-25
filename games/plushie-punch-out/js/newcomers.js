'use strict';
/* Fighters added after the first release. Same format as roster.js.
   They sit after the bosses because saved games and online play remember fighters by their number.
   gas: this special runs on gas. clack: this special snaps the claws. claws: hands are pincers, with a bone "pincL" and "pincR" that applyPose opens and shuts. */
const GAS = [0x9fce3a, 0xb9d850, 0x7fae2c, 0xd2dc7a];
ROSTER.push(
{ id: 'skunk', snout: .45, name: 'Lord Stinkerton', kind: 'Stuffed skunk', title: 'Duke of the downwind', voice: ['toot', 120, 'skunk'], stance: 'kungfu', hp: 99, spd: 1.06, jump: 1.06,
  body: { torso: .64, tw: .33, td: .3, leg: .52, head: .37, arm: .56, ar: .105, lr: .13, foot: .165, sh: .3, fur: .06 },
  col: { main: 0x2b2733, belly: 0x5a5366, paw: 0x1f1c26, white: 0xf7f3ec, pad: 0xd98a96, inn: 0xd98a96 }, headShape: [1, .93, .98],
  paint(v, part, c) { return part !== 'body' ? c.main : v.z < 0 && Math.abs(v.x) < .13 ? c.white : v.z > 0 && (v.x / .2) ** 2 + ((v.y - .25) / .27) ** 2 < 1 ? c.belly : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H, gold = 0xe0b23a;
    H.skull(v => Math.abs(v.x) < hr * (v.z > 0 ? .13 + .16 * sstep(hc, hc + hr, v.y) : .32) && v.y > hc - (v.z > 0 ? -hr * .02 : hr) ? col.white : col.main);
    H.muzzle({ c: 0x4a4456, s: [.36, .3, .5], y: -.24, z: .8, nose: 0xe07a8c, ns: [.12, .09, .09] });
    for (const x of [-1, 1]) b.add('fur', G3.sph(14, 10), 'head', { p: [x * hr * .72, hc - hr * .42, hr * .42], s: [.1, .085, .1], c: col.white, f: F * 1.3 });
    H.eyes({ iris: 0x8fc22e, r: .2, yaw: 27, pitch: 9 });
    H.ears({ yaw: 46, pitch: 52, len: .2, w: .24, inn: col.inn, rot: 30, th: .5, sp: { k: .4, d: .6 } });
    for (let i = 0; i < 4; i++) b.add('fur', G3.leaf(), 'head', { p: [(i - 1.5) * .035, hc + hr * .84, hr * (.3 - i * .12)], r: [-24 - i * 8, 0, (1.5 - i) * 12], s: [.1, .22, .3], c: col.white, f: F });
    // the tail: a wide plume that stands up behind and curls over at the top
    let par = 'hips', p = [0, .1, -S.td * .75]; [[-.62, .28], [.2, .3], [.8, .3], [.72, .26]].forEach(([y, L], i) => {
      const n = 'tail' + i, d = V3(0, y, i === 3 ? .5 : -1 + i * .42).normalize(); b.bone(n, par, p, { dir: d, len: .3, k: .16, d: .82, g: .001 }); const e = V3().copy(d).multiplyScalar(L), a = Math.atan2(d.z, d.y) / D2R, w = [.15, .24, .31, .28][i];
      b.add('fur', G3.sph(26, 18), n, { p: [e.x * .55, e.y * .55, e.z * .55], r: [a, 0, 0], s: [w, L * .78, w * .74], c: v => Math.abs(v.x) < w * .42 ? col.white : col.main, f: F * 1.9 });
      if (i > 1) for (const x of [-1, 1]) b.add('fur', G3.leaf(), n, { p: [x * w * .5, e.y * .5, e.z * .5], r: [a, 0, -x * 34], s: [.24, .4, .4], c: i === 3 ? col.white : col.main, f: F * 1.7 });
      p = [0, e.y * .92, e.z * .92]; par = n; });
    if (H.plain) return;
    shirt(H, A, { y0: .02, y1: .86, d: .024, open: t => t > .45 ? (t - .45) * 56 : 0 }); buttons(H, gold, 3, 0, .4, .13); bow(H, 0xf4efe6); belt(H, AD, gold); for (const n of ['L', 'R']) b.add('felt', G3.tor(.3, 360, 20), 'fore' + n, { p: [0, -S.arm * .34, 0], r: [90, 0, 0], s: [S.ar + F, S.ar + F, .3], c: 0xf4efe6 });
    const m = H.at(27, 9, 1.13); b.add('shine', G3.tor(.12, 360, 26), 'head', { p: m, r: [0, 20, 0], s: hr * .3, c: gold }); for (let i = 0; i < 7; i++) b.add('shine', G3.sph(6, 5), 'head', { p: [m[0] + .1 + Math.sin(i * .5) * .02, m[1] - .06 - i * .032, m[2] - .06 - i * .018], s: .012, c: gold });
  },
  combos: [['Whiff of danger', '1:jab:H:3 1:cross:H:3 2:backfist:M:6:st'], ['Hold your nose', 'f2:headbutt:M:5 1:jab:H:3 2:uppercut:M:8:pop'], ['Stripe search', 'b3:lowkick:L:4 3:sidekick:M:5 4:tailwhip:M:8:kd'], ['Pungent paws', '2:backfist:M:5 2:cross:M:4 4:roundhouse:H:7:kd']],
  sp: [{ n: 'Stink bomb', t: 'proj', k: 'stink', v: .1, d: 7, fx: 'slow', gas: 1 }, { n: 'Tail wind', t: 'rush', a: 'headbutt', d: 9, fx: 'kd', fly: 1, gas: 1 }, { n: 'Rear guard', t: 'gust', d: 10, gas: 1 }],
  vars: [{ n: 'Slow burn', d: 'Specials hit 15% harder', c: 0x7a3fa0, perk: { special: 1.15 }, sp: { n: 'Left a note', t: 'trap', k: 'leak', d: 8, fx: 'slow', gas: 1 } },
    { n: 'Beans for lunch', d: 'Every hit builds 40% more meter', c: 0xb03a2a, perk: { meter: 1.4 }, sp: { n: 'Lift-off', t: 'upper', a: 'uppercut', d: 10, gas: 1 } },
    { n: 'Air freshener', d: 'Heals a little on every landed special', c: 0x2f8f78, perk: { leech: 2.5 }, sp: { n: 'Pine fresh', t: 'buff', heal: 12 } }],
  xray: ['Clear the room', [['headbutt', 'chest'], ['backfist', 'head'], ['tailwhip', 'chest']]], fin: ['Silent but deadly', 'gas'],
  taunt: ['Pardon me. No, really. Pardon me.', 'I would stand upwind, were I you.'], end: 'Lord Stinkerton was given the throne, the hall and the entire east wing. No one else would go in.' },

{ id: 'crab', snout: .1, name: 'Clawdius', kind: 'Stuffed crab', title: 'Emperor of the tide pool', voice: ['click', 900, 'crab'], stance: 'heavy', hp: 108, spd: .96, jump: .94, claws: true,
  body: { torso: .58, tw: .42, td: .33, leg: .46, head: .36, arm: .6, ar: .1, lr: .12, hand: .17, foot: .16, sh: .4, hip: .19, fur: .035 },
  col: { main: 0xd8432a, belly: 0xffd9b0, limb: 0xc93a24, paw: 0xb82f1c, spot: 0xf08a4a, pad: 0xffb488 }, headShape: [1.42, .76, 1.04],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H, gold = 0xe8b83a;
    H.skull(v => v.y < hc - hr * .2 && v.z > -hr * .4 ? col.belly : col.main);
    for (const [x, y, z, s] of [[.5, .58, .05, .1], [-.55, .56, -.1, .085], [0, .72, -.25, .12], [.9, .3, .1, .075], [-.92, .28, .2, .07], [.3, .66, -.45, .07], [-.28, .7, .2, .06]]) b.add('fur', G3.sph(14, 8), 'head', { p: [x * hr, hc + y * hr, z * hr], s: [s, s * .5, s], c: col.spot, f: F * .7 }); // bumps on the shell
    for (const x of [1, -1]) { for (let i = 0; i < 4; i++) b.add('felt', G3.cone(8, 2), 'head', { p: [x * hr * (1.36 - i * .1), hc + hr * (.02 + i * .16), hr * (.12 + i * .1)], r: [0, 0, -x * (84 - i * 18)], s: [.04, .12, .04], c: col.spot }); // spiny edge
      b.add('fur', G3.limb(.22, .062, .058), 'head', { p: [x * hr * .46, hc + hr * 1.06, hr * .46], r: [6, 0, -x * 6], c: col.main, f: F * .7 }); b.add('felt', G3.sph(12, 6), 'head', { p: [x * hr * .74, hc - hr * .2, hr * .84], s: [.065, .035, .02], c: 0xff9a8a });
      b.add('felt', G3.cone(8, 3), 'head', { p: [x * hr * .16, hc - hr * .44, hr * .94], r: [200, 0, x * 16], s: [.035, .13, .035], c: col.spot }); }
    for (const x of [1, -1]) { const p = [x * hr * .48, hc + hr * 1.2, hr * .5], R = hr * .3, d = V3(x * .12, .04, 1).normalize(), at = k => [p[0] + d.x * R * k, p[1] + d.y * R * k, p[2] + d.z * R * k]; b.add('shine', G3.sph(22, 16), 'head', { p, s: R, c: 0xfff8ea }); b.add('shine', G3.sph(18, 12), 'head', { p: at(.52), s: [R * .62, R * .66, R * .56], c: 0x1f8a9a }); b.add('shine', G3.sph(14, 10), 'head', { p: at(.82), s: [R * .33, R * .38, R * .34], c: 0x080508 }); b.add('shine', G3.sph(8, 6), 'head', { p: [at(1.08)[0] + R * .16, at(1.08)[1] + R * .2, at(1.08)[2]], s: R * .11, c: 0xffffff }); b.add('felt', G3.cap(), 'head', { p, r: [4, 0, x * 20], s: R * 1.1, c: shade(col.main, .72) }); } H.mouth(-.14, .9, .42, [0, 0, 0, 1.42, .76, 1.04]);
    // three little walking legs on each side
    for (const x of [1, -1]) for (let i = 0; i < 3; i++) { const z = (i - 1) * .15, L = .24, a = 62 + i * 8, px = x * S.tw * .84, py = .1 - i * .015; b.add('fur', G3.limb(L, .046, .036), 'hips', { p: [px, py, z], r: [0, -x * (i - 1) * 24, x * a], c: col.main, f: F * .6 }); const ex = px + x * Math.sin(a * D2R) * L * Math.cos((i - 1) * 24 * D2R), ez = z + Math.sin((i - 1) * 24 * D2R) * L; b.add('felt', G3.cone(10, 4), 'hips', { p: [ex + x * .03, py - Math.cos(a * D2R) * L - .12, ez], r: [180, 0, -x * 12], s: [.05, .3, .05], c: shade(col.main, .82) }); }
    // the claws: one finger is fixed, the other swings on its own bone
    for (const n of ['L', 'R']) { const y = -S.arm * .5 - S.hand * .3, bend = k => v => { v.z += k * (.25 - v.y * v.y) * .9; }; b.add('fur', G3.sph(26, 18), 'fore' + n, { p: [0, y - .05, 0], s: [.13, .17, .19], c: col.main, f: F });
      b.add('fur', G3.cone(18, 8), 'fore' + n, { p: [0, y - .31, .1], r: [176, 0, 0], s: [.1, .5, .125], warp: bend(-1), c: v => v.y < y - .44 ? col.belly : col.main, f: F * .5 }); b.bone('pinc' + n, 'fore' + n, [0, y - .1, -.07]);
      b.add('fur', G3.cone(18, 8), 'pinc' + n, { p: [0, -.2, -.05], r: [184, 0, 0], s: [.085, .45, .11], warp: bend(1), c: v => v.y < -.32 ? col.belly : col.main, f: F * .5 });
      for (let i = 0; i < 3; i++) { b.add('felt', G3.cone(6, 1), 'fore' + n, { p: [0, y - .22 - i * .08, .03 + i * .004], r: [-90, 0, 0], s: [.026, .055, .026], c: 0xfff4e0 }); b.add('felt', G3.cone(6, 1), 'pinc' + n, { p: [0, -.14 - i * .075, .016 - i * .004], r: [90, 0, 0], s: [.024, .05, .024], c: 0xfff4e0 }); } }
    if (H.plain) return;
    for (let i = 0; i < 26; i++) { const a = (i / 25 - .5) * 300 + 180, q = a * D2R, u = i % 2; b.add('shine', G3.leaf(), 'head', { p: [Math.sin(q) * hr * 1.3, hc + hr * (.36 + u * .06), Math.cos(q) * hr * .95], r: [0, a, (i < 13 ? -1 : 1) * (u ? 28 : 74)], s: [.075, .15, .09], c: u ? gold : shade(gold, .8) }); } // laurel wreath
    strap(H, A); belt(H, AD, gold, 1); tabard(H, 0xf6efe2, gold); bangles(H, gold); const z = H.skinAt(.62, S.torso * .78)[2] + F + .05; b.add('shine', G3.cyl(1, 1, 5), 'chest', { p: [.19, S.torso * .42, z], r: [84, 0, 0], s: [.085, .035, .085], c: 0xffd9a0 });
  },
  combos: [['Pinch me', '1:hook:M:4 1:cross:H:4 2:doublepunch:M:7:kd'], ['Shell game', 'f2:headbutt:M:6 2:uppercut:M:8:pop'], ['Side order', 'b3:lowkick:L:5 1:backfist:M:5 2:overhand:O:8:st'], ['Et tu, brute', '2:overhand:O:6 1:jab:H:3 1:cross:H:4 4:stomp:O:7:kd']],
  sp: [{ n: 'Snap shot', t: 'proj', k: 'shell', v: .15, d: 8, clack: 1 }, { n: 'Sidewinder', t: 'rush', a: 'doublepunch', armor: 1, d: 10, fx: 'kd', clack: 1 }, { n: 'Death pinch', t: 'grab', d: 14, clack: 1 }],
  vars: [{ n: 'High tide', d: 'Specials hit 15% harder', c: 0x2277b8, perk: { special: 1.15 }, sp: { n: 'Riptide', t: 'wave', k: 'splash', d: 10 } },
    { n: 'Hard shell', d: 'Takes 12% less damage', c: 0x7a2f8a, perk: { def: .88 }, sp: { n: 'Shell up', t: 'buff', armor: 3 } },
    { n: 'Snip artist', d: 'Hits 10% harder', c: 0x2f8a4a, perk: { dmg: 1.1 }, sp: { n: 'Twenty-three snips', t: 'flurry', a: 'cross', hits: 6, d: 12, clack: 1 } }],
  xray: ['Crab trap', [['doublepunch', 'chest'], ['hook', 'head'], ['overhand', 'head']]], fin: ['Snap decision', 'snip23'],
  taunt: ['I came, I saw, I pinched.', 'You may approach. Sideways.'], end: 'Clawdius ruled the tide pool for a thousand years, or until bath time, whichever came first.' }
);
// Round eyes that sit on top of the head. at: [x, y, z] in head sizes. look tips the gaze sideways.
function popEyes(H, at, r, iris, o = {}) { const { b, hr, hc, col } = H, { tilt = 18, lid = col.main, pupil = [.33, .38], white = 0xfff8ea, look = .12, low = 4 } = o; for (const x of [1, -1]) { const p = [x * hr * at[0], hc + hr * at[1], hr * at[2]], R = hr * r, d = V3(x * look, .04, 1).normalize(), q = k => [p[0] + d.x * R * k, p[1] + d.y * R * k, p[2] + d.z * R * k], g = q(1.08); b.add('shine', G3.sph(22, 16), 'head', { p, s: R, c: white }); b.add('shine', G3.sph(18, 12), 'head', { p: q(.52), s: [R * .66, R * .7, R * .56], c: iris }); b.add('shine', G3.sph(14, 10), 'head', { p: q(.82), s: [R * pupil[0], R * pupil[1], R * .34], c: 0x080508 }); b.add('shine', G3.sph(8, 6), 'head', { p: [g[0] + R * .16, g[1] + R * .2, g[2]], s: R * .11, c: 0xffffff }); b.add('felt', G3.cap(), 'head', { p, r: [low, 0, x * tilt], s: R * 1.1, c: shade(lid, .72) }); } }
ROSTER.push(
{ id: 'frog', snout: .2, name: 'Croakley', kind: 'Stuffed frog', title: 'Master of the lily pad', voice: ['cluck', 210, 'frog'], stance: 'kungfu', hp: 98, spd: 1.04, jump: 1.3,
  body: { torso: .6, tw: .36, td: .32, leg: .58, head: .38, arm: .58, ar: .09, lr: .13, hand: .13, foot: .19, sh: .32, hip: .2, fur: .03 },
  col: { main: 0x4fae3a, belly: 0xf2efb4, paw: 0x3f9430, spot: 0x2f7a2a, pad: 0xc8d878, web: 0xe8a83a }, headShape: [1.24, .76, 1.02],
  paint(v, part, c) { return part !== 'body' ? (Math.sin(v.y * 17 + v.x * 6) > .82 ? c.spot : c.main) : v.z > 0 && (v.x / .27) ** 2 + ((v.y - .24) / .3) ** 2 < 1 ? c.belly : Math.sin(v.x * 15) * Math.sin(v.y * 14 + 1) > .62 ? c.spot : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => v.y < hc - hr * .12 ? (v.z > -hr * .3 ? col.belly : col.main) : Math.sin(v.x * 17) * Math.sin(v.z * 15 + 1) > .6 && v.y > hc + hr * .3 ? col.spot : col.main);
    for (const x of [1, -1]) { b.add('fur', G3.sph(20, 14), 'head', { p: [x * hr * .62, hc + hr * .58, hr * .3], s: [hr * .36, hr * .34, hr * .34], c: col.main, f: F }); b.add('felt', G3.sph(8, 6), 'head', { p: [x * hr * .12, hc + hr * .12, hr * 1.04], s: [.014, .01, .012], c: col.spot }); b.add('felt', G3.sph(12, 6), 'head', { p: [x * hr * .86, hc - hr * .12, hr * .72], s: [.05, .035, .02], c: 0xff9aa0 }); }
    popEyes(H, [.62, .7, .46], .28, 0xf0b81e, { pupil: [.5, .24], tilt: 14 }); H.mouth(-.1, .9, .56, [0, 0, 0, 1.24, .76, 1.02]);
    b.add('fur', G3.sph(20, 12), 'head', { p: [0, hc - hr * .62, hr * .46], s: [hr * .58, hr * .3, hr * .42], c: col.belly, f: F }); // throat
    for (const n of ['L', 'R']) { for (let i = -1; i < 2; i++) { b.add('fur', G3.sph(10, 8), 'fore' + n, { p: [i * .075, -S.arm * .5 - S.hand * 1.35, .05], s: [.045, .07, .045], c: shade(col.main, 1.2), f: F * .5 }); b.add('felt', G3.sph(12, 8), 'shin' + n, { p: [i * .13, -S.leg * .5 - .04, S.foot * 1.95 - Math.abs(i) * .05], r: [0, i * 24, 0], s: [.07, .035, .14], c: col.web }); } }
    if (H.plain) return;
    b.add('felt', G3.sph(30, 8), 'head', { p: [0, hc + hr * .98, -hr * .1], r: [-8, 0, 0], s: [hr * 1.12, .035, hr * 1.05], warp: v => { v.y += (v.x * v.x + v.z * v.z) * .9; }, c: v => Math.sin(Math.atan2(v.x, v.z + hr * .1) * 9) > .8 ? 0x3a8a4a : 0x2a7040 }); // a lily pad for a hat, with its flower
    for (let i = 0; i < 9; i++) b.add('felt', G3.leaf(), 'head', { p: [.17, hc + hr * 1.06, .02], r: [i < 6 ? 52 : 22, i * (i < 6 ? 60 : 120), 0], s: [.11, i < 6 ? .19 : .15, .2], c: i < 6 ? 0xff9ac8 : 0xffd0e4 }); b.add('shine', G3.sph(10, 8), 'head', { p: [.17, hc + hr * 1.13, .02], s: .035, c: 0xffd84a });
    belt(H, A, AD); tabard(H, A, AD); wraps(H, AD); strap(H, A);
  },
  combos: [['Hop to it', '3:frontkick:M:4 3:sidekick:M:4 4:axekick:O:7:kd'], ['Warts and all', '1:jab:H:3 1:cross:H:3 2:doublepunch:M:6:st'], ['Pond skipper', 'b3:lowkick:L:4 3:lowkick:L:4 4:sweep:L:6:kd'], ['Toad in the hole', 'f2:backfist:M:5 4:kneestrike:M:5 2:uppercut:M:7:pop']],
  sp: [{ n: 'Tongue lash', t: 'pull', k: 'tongue', d: 6 }, { n: 'Swamp slime', t: 'proj', k: 'slime', v: .11, arc: 1, d: 7, fx: 'slow' }, { n: 'Leapfrog', t: 'stomp', d: 10, squish: 1 }],
  vars: [{ n: 'Bullfrog', d: 'Hits 10% harder', c: 0x9a5a1e, perk: { dmg: 1.1 }, sp: { n: 'Mega croak', t: 'beam', k: 'roar', d: 9 } },
    { n: 'Tree frog', d: 'Walks and dashes 15% faster', c: 0x2a8ad0, perk: { spd: 1.15 }, sp: { n: 'Slip and slime', t: 'slide', d: 9, squish: 1 } },
    { n: 'Poison dart', d: 'Specials hit 15% harder', c: 0xd8281e, perk: { special: 1.15 }, sp: { n: 'Toxic puddle', t: 'trap', k: 'leak', d: 8, fx: 'slow', squish: 1 } }],
  xray: ['Frog march', [['kneestrike', 'chest'], ['axekick', 'head'], ['spinkick', 'head']]], fin: ['Something in my throat', 'gulp'],
  taunt: ['Time is fun when you are having flies.', 'I am going to need you to hop along.'], end: 'Croakley won the crown, sat on it, and called it a lily pad.' },

{ id: 'owl', snout: .2, name: 'Hoodini', kind: 'Stuffed owl', title: 'Grand illusionist of the midnight oak', voice: ['honk', 380, 'owl'], stance: 'float', hp: 95, spd: 1.04, jump: 1.2,
  body: { torso: .72, tw: .34, td: .29, leg: .46, head: .4, arm: .58, ar: .1, lr: .06, foot: .15, sh: .33, hip: .15, fur: .055 },
  col: { main: 0x7a5636, belly: 0xe8d2a8, limb: 0x6a4a2e, paw: 0x4a3220, disc: 0xf4e6c8 }, wing: 'feather', bareLegs: 0xd8982a, headShape: [1.1, .9, .94],
  paint(v, part, c) { return part !== 'body' ? c.limb : v.z > 0 && (v.x / .26) ** 2 + ((v.y - .27) / .36) ** 2 < 1 ? (Math.sin(v.y * 44 + Math.abs(Math.sin(v.x * 22)) * 2.2) > .62 ? 0xa8784a : c.belly) : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H, gold = 0xe8c050, k = 0x1c1826;
    H.skull(v => Math.sin(v.y * 40 + v.x * 14) > .86 ? col.paw : col.main);
    for (const x of [1, -1]) { b.add('fur', G3.sph(26, 14), 'head', { p: [x * hr * .42, hc + hr * .04, hr * .74], r: [0, x * 24, 0], s: [hr * .5, hr * .56, hr * .22], c: v => Math.hypot(v.x - x * hr * .42, v.y - hc - hr * .04) > hr * .4 ? col.paw : col.disc, f: F * .7 });
      for (let i = 0; i < 3; i++) b.add('fur', G3.leaf(), 'head', { p: [x * hr * (.5 + i * .13), hc + hr * (.72 - i * .08), hr * .3], r: [-14, 0, -x * (30 + i * 16)], s: [.12, .27 - i * .05, .3], c: i ? col.main : col.paw, f: F }); }
    H.eyes({ iris: 0xffa81e, r: .27, yaw: 27, pitch: 4, k: 1.08, tilt: 16 }); b.add('shine', G3.cone(12, 5), 'head', { p: [0, hc - hr * .2, hr * 1.04], r: [152, 0, 0], s: [.075, .23, .08], c: 0xe0921e });
    for (let i = -2; i < 3; i++) b.add('fur', G3.leaf(), 'hips', { p: [i * .05, .1, -S.td * .8], r: [208, 0, i * 10], s: [.16, .42, .4], c: i % 2 ? col.paw : col.main, f: F * .6 });
    for (const n of ['L', 'R']) for (let i = -1; i < 2; i++) b.add('shine', G3.cone(8, 2), 'shin' + n, { p: [i * .08, -S.leg * .5 - .05, .32], r: [96, i * 18, 0], s: [.032, .15, .032], c: 0x2a2028 });
    if (H.plain) return;
    shirt(H, k, { y0: .06, y1: .9, d: .024, open: t => 34 + t * 10 }); cape(H, k, A); bow(H, A); neckRing(H, A, .96); belt(H, k, gold, 1); hat(H, 'top', k, A, { p: [.1, .88, -.02], k: .56, r: [-8, 0, -10] });
  },
  combos: [['Pick a card', '1:jab:H:3 1:cross:H:3 4:spinkick:M:6:kd'], ['Sleight of wing', 'f1:backfist:H:4 1:backfist:H:4 2:uppercut:M:7:pop'], ['Night shift', 'b3:lowkick:L:4 4:roundhouse:M:6:st'], ['Whooo is next', '2:doublepunch:M:6 3:sidekick:M:5 4:axekick:O:7:kd']],
  sp: [{ n: 'Loose feathers', t: 'proj', k: 'feather', v: .17, cnt: 3, d: 8 }, { n: 'Silent swoop', t: 'rush', a: 'sidekick', d: 9, fx: 'kd', fly: 1 }, { n: 'Vanishing act', t: 'tele', d: 9, a: 'backfist' }],
  vars: [{ n: 'Night terror', d: 'Specials hit 15% harder', c: 0x7a2ad0, perk: { special: 1.15 }, sp: { n: 'Hoot of doom', t: 'nova', d: 9, call: 1 } },
    { n: 'Mind reader', d: 'Every hit builds 40% more meter', c: 0xc02a4a, perk: { meter: 1.4 }, sp: { n: 'Smoke and mirrors', t: 'parry', d: 10 } },
    { n: 'Moulting', d: 'Walks and dashes 15% faster', c: 0x1f8a9a, perk: { spd: 1.15 }, sp: { n: 'Feather fall', t: 'drop', k: 'feather', cnt: 5, d: 11 } }],
  xray: ['Behind the curtain', [['backfist', 'head'], ['sidekick', 'chest'], ['axekick', 'head']]], fin: ['Nothing up my sleeve', 'hattrick'],
  taunt: ['Watch closely. You will miss it anyway.', 'Whooo? You.'], end: 'For the final trick, Hoodini made the entire tournament disappear. The prize money too.' },

{ id: 'monkey', snout: .35, name: 'Bongo', kind: 'Stuffed monkey', title: 'Wind-up king of the junk drawer', voice: ['squeak', 620, 'monkey'], stance: 'boxer', hp: 97, spd: 1.12, jump: 1.18,
  body: { torso: .6, tw: .3, td: .26, leg: .5, head: .38, arm: .66, ar: .095, lr: .115, hand: .15, foot: .17, sh: .3, fur: .05 },
  col: { main: 0x8a5428, belly: 0xf0cc9c, paw: 0xe8bc8c, limb: 0x8a5428, face: 0xf4d0a4, pad: 0xc88a5a }, headShape: [1.04, .94, .96],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H, brass = 0xf0c040;
    H.skull(v => { const e = Math.abs(v.x) - hr * .28; return v.z > hr * .25 && ((e / (hr * .38)) ** 2 + ((v.y - hc - hr * .1) / (hr * .44)) ** 2 < 1 || v.y < hc - hr * .1) ? col.face : col.main; });
    H.muzzle({ c: col.face, s: [.56, .38, .44], y: -.34, z: .7, nose: null }); for (const x of [-1, 1]) b.add('felt', G3.sph(8, 6), 'head', { p: [x * hr * .1, hc - hr * .06, hr * 1.06], s: [.02, .014, .014], c: 0x6a3a20 });
    H.eyes({ iris: 0x7a3a10, r: .2, yaw: 22, pitch: 10, tilt: 12 });
    for (const x of [-1, 1]) { b.add('fur', G3.sph(20, 14), 'head', { p: [x * hr * 1.14, hc + hr * .06, 0], s: [hr * .32, hr * .4, hr * .16], c: col.main, f: F * .7 }); b.add('felt', G3.sph(18, 12), 'head', { p: [x * hr * 1.17, hc + hr * .04, hr * .16], r: [0, x * 12, 0], s: [hr * .22, hr * .29, hr * .07], c: col.face }); }
    for (let i = 0; i < 3; i++) b.add('fur', G3.leaf(), 'head', { p: [(i - 1) * .03, hc + hr * .84, hr * .34], r: [22, 0, (1 - i) * 26], s: [.09, .16, .3], c: col.main, f: F });
    let par = 'hips', p = [0, .1, -S.td * .85]; [[-.3, -1], [.35, -.95], [1, -.3], [.8, .55]].forEach(([y, z], i) => { const n = 'tail' + i, d = V3(0, y, z).normalize(), L = .2; b.bone(n, par, p, { dir: d, len: .25, k: .14, d: .84, g: .001 }); b.add('fur', G3.limb(L, .042 - i * .003, .04 - i * .003), n, { r: [-Math.atan2(d.z, -d.y) / D2R, 0, 0], c: i % 2 ? shade(col.main, .75) : col.main, f: F * .7 }); p = [0, d.y * L, d.z * L]; par = n; });
    for (const [n, x] of [['L', 1], ['R', -1]]) { const y = -S.arm * .5 - S.hand * .3, X = -x * (S.hand + .035); b.add('shine', G3.cyl(1, 1, 30), 'fore' + n, { p: [X, y, .02], r: [0, 0, 90], s: [.2, .022, .2], c: brass }); b.add('shine', G3.sph(16, 10), 'fore' + n, { p: [X - x * .012, y, .02], s: [.045, .075, .075], c: shade(brass, .85) }); b.add('shine', G3.tor(.05, 360, 30), 'fore' + n, { p: [X - x * .01, y, .02], r: [0, 90, 0], s: .185, c: shade(brass, 1.3) }); } // a cymbal on each palm
    if (H.plain) return;
    const v = hoop(0xfff4e0, A, 42); shirt(H, v, { y0: .04, y1: .9, d: .022, open: t => 20 + t * 16 }); for (const x of [1, -1]) b.add('felt', G3.sph(18, 12), 'chest', { p: [x * S.sh * .98, S.torso * .42, 0], s: [.14, .12, .15], c: A }); belt(H, 0x2a2024, brass, 1); neckRing(H, brass, .92);
    b.add('felt', G3.cyl(.78, 1, 26), 'head', { p: [.02, hc + hr * 1.08, -.02], r: [-6, 0, -8], s: [hr * .46, hr * .5, hr * .46], c: A }); b.add('felt', G3.tor(.07, 360, 26), 'head', { p: [.0, hc + hr * .87, 0], r: [84, 8, 0], s: hr * .47, c: brass }); b.add('felt', G3.cyl(1, 1, 6), 'head', { p: [.14, hc + hr * 1.2, .04], r: [0, 0, 20], s: [.008, .17, .008], c: brass }); b.add('felt', G3.cone(8, 2), 'head', { p: [.17, hc + hr * .98, .04], s: [.028, .08, .028], c: brass });
    b.add('shine', G3.cyl(1, 1, 10), 'chest', { p: [0, S.torso * .16, -S.td - .09], r: [90, 0, 0], s: [.022, .16, .022], c: 0xc8d0dc }); for (const x of [-1, 1]) b.add('shine', G3.tor(.26), 'chest', { p: [x * .075, S.torso * .16, -S.td - .18], s: [.075, .06, .08], c: 0xc8d0dc }); // the wind-up key
  },
  combos: [['Monkey business', '1:jab:H:3 1:cross:H:3 1:jab:H:3 2:doublepunch:M:6:kd'], ['Top banana', 'f2:hook:M:5 2:uppercut:M:8:pop'], ['Swing dance', '3:kneestrike:M:4 4:roundhouse:H:5 4:spinkick:M:7:kd'], ['Barrel of laughs', 'b1:backfist:M:5 3:lowkick:L:4 2:overhand:O:7:st']],
  sp: [{ n: 'Banana split', t: 'proj', k: 'banana', v: .15, d: 7 }, { n: 'Going ape', t: 'flurry', a: 'doublepunch', hits: 6, d: 11, clang: 1 }, { n: 'Slip-up', t: 'trap', k: 'peel', d: 8, fx: 'kd' }],
  vars: [{ n: 'Cymbalist', d: 'Specials hit 15% harder', c: 0xc8202c, perk: { special: 1.15 }, sp: { n: 'Cymbal crash', t: 'nova', d: 9, clang: 1 } },
    { n: 'Overwound', d: 'Walks and dashes 15% faster', c: 0x2a7ad0, perk: { spd: 1.15 }, sp: { n: 'Vine swing', t: 'rush', a: 'frontkick', d: 10, fx: 'kd', fly: 1 } },
    { n: 'Ripe', d: 'Every hit builds 40% more meter', c: 0x3f9a3a, perk: { meter: 1.4 }, sp: { n: 'Banana rain', t: 'drop', k: 'banana', cnt: 4, d: 11 } }],
  xray: ['Percussion solo', [['doublepunch', 'head'], ['kneestrike', 'chest'], ['doublepunch', 'chest']]], fin: ['Big finish', 'cymbals'],
  taunt: ['Somebody wound me up. That was a mistake.', 'Want to hear my solo?'], end: 'Bongo played one long cymbal solo in the winner’s circle. It is still going.' },

{ id: 'spider', snout: .15, name: 'Madame Webster', kind: 'Stuffed spider', title: 'Landlady of the attic', voice: ['yip', 240, 'spider'], stance: 'heavy', hp: 101, spd: 1.02, jump: 1.1, arms4: true,
  body: { torso: .56, tw: .28, td: .25, leg: .58, head: .37, arm: .62, ar: .075, lr: .1, hand: .12, foot: .15, sh: .29, hip: .15, fur: .055 },
  col: { main: 0x4c3a68, belly: 0x8a6aa8, limb: 0x44345e, paw: 0x2c2240, pad: 0x8a6aa8, mark: 0xe0304a }, headShape: [1.08, .92, .98],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => v.z > hr * .3 && v.y < hc - hr * .3 ? col.belly : col.main);
    H.eyes({ iris: 0xc8283a, r: .21, yaw: 20, pitch: 2, tilt: 16 }); for (const x of [1, -1]) for (const [yw, pt, r] of [[17, 36, .085], [43, 24, .1], [51, 2, .075]]) { const p = H.at(x * yw, pt, 1.04); b.add('shine', G3.sph(14, 10), 'head', { p, s: hr * r * 1.15, c: 0x120a18 }); b.add('shine', G3.sph(6, 5), 'head', { p: [p[0] + .008, p[1] + .014, p[2] + hr * r], s: .009, c: 0xffffff }); }
    H.mouth(-.42, .8, .2); for (const x of [1, -1]) { b.add('fur', G3.sph(14, 10), 'head', { p: [x * hr * .2, hc - hr * .5, hr * .82], s: [.05, .065, .05], c: col.paw, f: F * .5 }); b.add('shine', G3.cone(10, 4), 'head', { p: [x * hr * .19, hc - hr * .74, hr * .88], r: [186, 0, 0], s: [.025, .1, .025], c: 0xfff4e4 }); }
    b.bone('abd', 'hips', [0, .1, -S.td * .6], { dir: V3(0, .25, -1).normalize(), len: .4, k: .2, d: .74, g: .001 }); b.add('fur', G3.sph(34, 24), 'abd', { p: [0, .09, -.3], r: [16, 0, 0], s: [.3, .27, .36], c: v => { const y = Math.abs(v.y - .12), z = v.z + .34; return z < .02 && Math.abs(v.x) < .03 + y * .6 && y < .17 ? col.mark : Math.sin(v.z * 34) > .8 ? col.belly : col.main; }, f: F * 1.2 });
    for (const x of [1, -1]) for (let i = 0; i < 2; i++) { const a = i ? 118 : 146, L = .36, px = x * S.tw * .6, py = S.torso * (.26 - i * .14), z = -S.td * .7, ex = px + x * Math.sin(a * D2R) * L, ey = py - Math.cos(a * D2R) * L; b.add('fur', G3.limb(L, .045, .038), 'chest', { p: [px, py, z], r: [0, 0, x * a], c: col.limb, f: F * .7 }); b.add('fur', G3.sph(12, 8), 'chest', { p: [ex, ey, z], s: .05, c: A, f: F * .6 }); b.add('fur', G3.cone(12, 6), 'chest', { p: [ex + x * .1, ey - .2, z + .03], r: [176, 0, -x * 26], s: [.038, .48, .038], c: v => Math.sin(v.y * 34) > .3 ? col.belly : col.paw, f: F * .5 }); } // four more legs, folded up behind
    if (H.plain) return;
    const g = 0xb8b4c8; b.add('fur', G3.sph(24, 16), 'head', { p: [0, hc + hr * .98, -hr * .34], s: [hr * .42, hr * .36, hr * .4], c: g, f: F * 1.2 }); b.add('fur', G3.sph(30, 20), 'head', { p: [0, hc + hr * .26, -hr * .2], s: [hr * 1.03, hr * .82, hr * .88], c: v => Math.sin(Math.atan2(v.x, v.z + hr * .3) * 22) > .5 ? shade(g, .82) : g, f: F }); // her hair, up in a bun
    for (const x of [1, -1]) { b.add('shine', G3.cyl(1, 1, 8), 'head', { p: [x * .02, hc + hr * 1.06, -hr * .34], r: [0, 0, x * 62], s: [.012, .52, .012], c: 0xd8dee8 }); b.add('shine', G3.sph(10, 8), 'head', { p: [x * .25, hc + hr * 1.06 + .13, -hr * .34], s: .032, c: A }); }
    for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; b.add('shine', G3.sph(12, 8), 'chest', { p: [Math.sin(a) * .205, S.torso * .5 - Math.cos(a) * .035, Math.cos(a) * .2], s: .03, c: 0xfff6ea }); } // pearls
    shirt(H, v => Math.sin(v.x * 40) * Math.sin(v.y * 40) > .5 ? shade(A, 1.35) : A, { y0: -.04, y1: .78, d: .022 }); belt(H, AD, 0xe8c050); tabard(H, 0xf6f0e6, A);
  },
  combos: [['Late fee', '1:jab:H:3 2:hook:M:4 1:quad:M:6:kd'], ['Eviction notice', 'f2:doublepunch:M:5 2:quad:M:7:pop'], ['Loose floorboard', 'b3:lowkick:L:4 4:sweep:L:6:kd'], ['Spring cleaning', '2:quad:M:5 2:quad:M:5 4:axekick:O:7:st']],
  sp: [{ n: 'Web shot', t: 'proj', k: 'web', v: .15, d: 6, fx: 'st' }, { n: 'Reel them in', t: 'pull', k: 'web', d: 6 }, { n: 'Ceiling drop', t: 'stomp', d: 10, line: 1 }],
  vars: [{ n: 'Black widow', d: 'Heals a little on every landed special', c: 0xc02038, perk: { leech: 2.5 }, sp: { n: 'Fang kiss', t: 'grab', a: 'bite', d: 14 } },
    { n: 'Web designer', d: 'Specials hit 15% harder', c: 0x2f8a6a, perk: { special: 1.15 }, sp: { n: 'Welcome mat', t: 'trap', k: 'webtrap', d: 7, fx: 'st' } },
    { n: 'Many hands', d: 'Hits 10% harder', c: 0xd07a1e, perk: { dmg: 1.1 }, sp: { n: 'Light work', t: 'flurry', a: 'quad', hits: 6, d: 12 } }],
  xray: ['House rules', [['quad', 'chest'], ['bite', 'head'], ['quad', 'head']]], fin: ['Gift wrapped', 'cocoon'],
  taunt: ['Rent is due, dear.', 'Wipe your feet. All of them.'], end: 'Madame Webster moved into the champion’s suite and has not had to dust it once.' },

{ id: 'goose', snout: .5, name: 'Goosifer', kind: 'Stuffed goose', title: 'Menace of the duck pond', voice: ['honk', 330, 'goose'], stance: 'beast', hp: 102, spd: 1.08, jump: 1.16,
  body: { torso: .66, tw: .36, td: .36, leg: .42, head: .27, neck: .34, arm: .62, ar: .105, lr: .055, foot: .16, sh: .35, hip: .15, fur: .045 },
  col: { main: 0xf8f6f0, belly: 0xffffff, limb: 0xeceae2, paw: 0xd8d6ce, beak: 0xf08a1e }, wing: 'feather', bareLegs: 0xf08a1e, headShape: [.92, .9, 1.02],
  parts(H) { const { b, S, col, A, AD, hr, F } = H, up = S.neck; b.add('fur', G3.limb(up + H.hc, hr * .52, hr * .72), 'head', { p: [0, up + H.hc, 0], c: col.main, f: F }); b.add('fur', G3.sph(20, 14), 'chest', { p: [0, S.torso * .5, 0], s: [.2, .16, .2], c: col.main, f: F });
    H.hc += up; const hc = H.hc; H.skull(col.main, { p: [0, hc, .02] }); // everything above the neck sits higher, hats included
    b.add('felt', G3.sph(22, 12), 'head', { p: [0, hc - hr * .06, hr * 1.24], r: [8, 0, 0], s: [hr * .36, hr * .2, hr * .66], c: col.beak }); b.bone('jaw', 'head', [0, hc - hr * .22, hr * .72]); b.add('felt', G3.sph(20, 10), 'jaw', { p: [0, -.012, hr * .5], r: [8, 0, 0], s: [hr * .3, hr * .1, hr * .56], c: shade(col.beak, .82) }); for (let i = 0; i < 5; i++) for (const x of [1, -1]) b.add('felt', G3.cone(5, 1), 'jaw', { p: [x * hr * (.27 - i * .03), .018, hr * (.3 + i * .15)], s: [.012, .035, .012], c: 0xfff8ea });
    for (const x of [1, -1]) b.add('felt', G3.sph(6, 5), 'head', { p: [x * hr * .12, hc + hr * .1, hr * 1.42], s: [.012, .008, .014], c: 0x8a3a0c }); popEyes(H, [.68, .24, .72], .29, 0x2a7ac8, { tilt: 34, lid: 0xb8b2a6, look: .5 });
    b.bone('tail', 'hips', [0, .16, -S.td * .9], { dir: V3(0, .6, -.8), len: .34, k: .25, d: .75 }); for (let i = -2; i < 3; i++) b.add('fur', G3.leaf(), 'tail', { r: [-54, i * 22, 0], s: [.2, .36 - Math.abs(i) * .05, .5], c: i % 2 ? col.paw : col.main, f: F * .6 });
    for (const n of ['L', 'R']) b.add('felt', G3.sph(18, 6), 'shin' + n, { p: [0, -S.leg * .5 - .05, .26], s: [.17, .028, .2], warp: v => { v.x *= .55 + (v.z - .1) * 1.6; }, c: 0xf08a1e });
    if (H.plain) return;
    for (const x of [1, -1]) for (let i = 0; i < 12; i++) b.add('shine', G3.sph(12, 9), 'head', { p: [x * hr * (.4 + Math.sin(i * .22) * .3), hc + hr * (.8 + i * .062), -hr * .05], s: .054 - i * .0036, c: i > 7 ? 0x2a1014 : 0xb01c28 }); // little horns
    collar(H, 0x1a1218, 0xe0e6ee); spikes(H, AD, 1); belt(H, 0x1a1218, 0xe8b83a, 1); strap(H, AD);
  },
  combos: [['What’s good for you', '2:bite:M:5 2:bite:M:4 1:hook:M:5:st'], ['Fowl play', 'f1:backfist:M:5 1:hook:M:4 2:uppercut:M:7:pop'], ['Down and out', 'b3:lowkick:L:5 4:sweep:L:6:kd'], ['Golden egg-it', '3:frontkick:M:4 2:bite:M:5 4:stomp:O:8:kd']],
  sp: [{ n: 'HONK', t: 'beam', k: 'roar', d: 8, fx: 'push' }, { n: 'Chase you home', t: 'rush', a: 'bite', d: 10, fx: 'kd', armor: 1 }, { n: 'Water landing', t: 'stomp', d: 11, splash: 1 }],
  vars: [{ n: 'Flock leader', d: 'Specials hit 15% harder', c: 0xb01c28, perk: { special: 1.15 }, sp: { n: 'Dive bombers', t: 'drop', k: 'goose', cnt: 3, d: 11 } },
    { n: 'Bread thief', d: 'Heals a little on every landed special', c: 0x2f5ab0, perk: { leech: 2.5 }, sp: { n: 'Bite and hold', t: 'grab', a: 'bite', d: 14 } },
    { n: 'Down pillow', d: 'Takes 12% less damage', c: 0x3a7a3a, perk: { def: .88 }, sp: { n: 'Wing beat', t: 'flurry', a: 'backfist', hits: 6, d: 11 } }],
  xray: ['Goose bumps', [['bite', 'chest'], ['backfist', 'head'], ['bite', 'head']]], fin: ['Migration season', 'flock'],
  taunt: ['HONK. That was your warning.', 'This is my pond now.'], end: 'Goosifer took the trophy, the podium, and one judge’s sandwich. Nobody said anything.' }
);
const CAST = ROSTER.map((r, i) => r.boss ? -1 : i).filter(i => i >= 0), BILL = [...CAST, ...ROSTER.map((r, i) => r.boss ? i : -1).filter(i => i >= 0)]; // everyone but the bosses, and the order on the select screen
const anyOne = (...not) => { const L = CAST.filter(i => !not.includes(i)); return L[Math.random() * L.length | 0]; };
