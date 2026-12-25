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
    for (const x of [1, -1]) for (let i = 0; i < 3; i++) { const z = (i - 1) * .15, L = .24, a = 62 + i * 8, px = x * S.tw * .84, py = .1 - i * .015; b.add('fur', G3.limb(L, .046, .036), 'hips', { p: [px, py, z], r: [0, -x * (i - 1) * 24, x * a], c: col.main, f: F * .6 }); const ex = px + x * Math.sin(a * D2R) * L * Math.cos((i - 1) * 24 * D2R), ez = z + Math.sin((i - 1) * 24 * D2R) * L; b.add('felt', G3.cone(10, 4), 'hips', { p: [ex + x * .03, py - Math.cos(a * D2R) * L - .12, ez], r: [180, 0, x * 12], s: [.05, .3, .05], c: shade(col.main, .82) }); }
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
const CAST = ROSTER.map((r, i) => r.boss ? -1 : i).filter(i => i >= 0), BILL = [...CAST, ...ROSTER.map((r, i) => r.boss ? i : -1).filter(i => i >= 0)]; // everyone but the bosses, and the order on the select screen
const anyOne = (...not) => { const L = CAST.filter(i => !not.includes(i)); return L[Math.random() * L.length | 0]; };
