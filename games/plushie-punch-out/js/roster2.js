'use strict';
/* Ten more fighters, in the same format as roster.js. Extra switches used here:
   tent: arms and legs are tentacles.   noHands: parts() draws its own hands.   secret: hidden until unlocked (see LINT in main.js).
   body.lift: raises the head.   body.shy: the head and limbs can be pulled in (the turtle).
   fly: a second jump, and holding Up glides.   hop, scuttle: ways of walking (GAIT in moves2.js).                          */
// Loose fluff: n thin curling strands standing out of an egg shape at p with radii s. Two-sided by drawing each strand both ways round, so the light falls on it as if on one soft ball.
function wisps(b, bone, n, p, s, len, tint, o = {}) {
  const P = [], N = [], I = [], C = [], T = [], d = V3(), a = V3(), q = V3(), g = V3(), x = V3(), col = new THREE.Color(); let seed = 7; const R = (l = 0, h = 1) => { seed = (seed * 16807) % 2147483647; return l + (h - l) * seed / 2147483647; };
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), t = i * 2.39996; d.set(Math.cos(t) * r, y, Math.sin(t) * r); if (o.skip?.(d)) continue;
    a.set(d.x * s[0], d.y * s[1], d.z * s[2]); q.set(d.x / s[0], d.y / s[1], d.z / s[2]).normalize(); g.copy(q).add(x.set(R(-.75, .75), R(-.6, .75), R(-.75, .75))).normalize();
    const L = len * (R() < .07 ? R(1.1, 1.35) : R(.55, 1)), w = R(.0035, .007), k = R(-1, 1), side = V3().crossVectors(g, x.set(R(-1, 1), R(-1, 1), R(-1, 1))).normalize(), v0 = P.length / 3, base = tint[R(0, tint.length) | 0];
    for (let j = 0; j < 5; j++) { const f = j / 4, c = a.clone().addScaledVector(g, L * f).addScaledVector(side, Math.sin(f * 2.6) * L * .3 * k); c.y -= f * f * L * .22; const W = w * (1 - f * .85); for (const e of [-1, 1]) { P.push(p[0] + c.x + side.x * W * e, p[1] + c.y + side.y * W * e, p[2] + c.z + side.z * W * e); N.push(q.x, q.y + .25, q.z); C.push(col.set(base).multiplyScalar(.5 + .62 * f).getHex()); T.push(.001 + f * f * L); } if (j) { const z = v0 + j * 2; I.push(z - 2, z - 1, z, z - 1, z + 1, z, z, z - 1, z - 2, z, z + 1, z - 1); } }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setIndex(I); let ci = 0, ti = 0; b.add('wisp', geo, bone, { c: () => C[ci++], f: () => T[ti++], w: o.w });
}
ROSTER.push(
{ id: 'ragz', snout: .3, name: 'Ragz', kind: 'Stuffed sock monkey', title: 'Escape artist of the sock drawer', voice: ['ook', 420], stance: 'ape', power: 64, hp: 102, spd: 1.14, jump: 1.2,
  body: { torso: .62, tw: .27, td: .25, leg: .56, head: .36, arm: .7, ar: .088, lr: .108, hand: .125, foot: .165, sh: .27, hip: .15, fur: .026 },
  col: { main: 0x8c7566, belly: 0x9a8474, paw: 0xf4ead8, pad: 0xc8202c, sock: 0xf4ead8, red: 0xc8202c },
  paint(v, part, c) { // ragg-wool knit with cream cuffs
    if (part !== 'body' && v.y < -.44) return c.sock; const k = Math.sin(v.y * 150 + Math.sin(v.x * 70) * 1.2) * Math.sin(Math.atan2(v.x, v.z) * 22 + v.y * 60); return k > .42 ? 0xd8c8b4 : k < -.55 ? 0x5e4c42 : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H, knit = v => { const k = Math.sin(v.y * 140) * Math.sin(Math.atan2(v.x, v.z) * 20 + v.y * 50); return k > .45 ? 0xd8c8b4 : k < -.55 ? 0x5e4c42 : col.main; };
    H.skull(knit);
    b.add('fur', G3.sph(30, 20), 'head', { p: [0, hc - hr * .26, hr * .62], s: [hr * .66, hr * .44, hr * .56], c: v => v.z > hr * .72 && Math.abs(v.y - hc + hr * .28) < hr * .24 - Math.abs(v.x) * .3 ? col.red : col.sock, f: F }); // the red heel of the sock is the mouth
    for (let i = -4; i <= 4; i++) b.add('felt', G3.sph(6, 5), 'head', { p: [i * hr * .1, hc - hr * .29 + i * i * hr * .006, hr * 1.18 - i * i * hr * .017 + F * .6], s: [.018, .007, .01], c: 0x3a0a10 });
    for (const x of [-1, 1]) { const p = H.at(x * 25, 18, 1.0); b.add('felt', G3.cyl(1, 1, 20), 'head', { p, r: [74, x * 20, 0], s: [hr * .2, .02, hr * .2], c: 0xfff6e6 }); b.add('shine', G3.cyl(1, 1, 20), 'head', { p: [p[0], p[1], p[2] + .022], r: [74, x * 20, 0], s: [hr * .14, .03, hr * .14], c: 0x17110f }); for (const q of [-1, 1]) b.add('shine', G3.sph(6, 5), 'head', { p: [p[0] + q * .013, p[1], p[2] + .042], s: .008, c: 0xf4ead8 }); b.add('felt', G3.box(), 'head', { p: [p[0], p[1] + hr * .27, p[2] - .005], r: [-20, x * 18, -x * 20], s: [hr * .34, .02, .02], c: 0x3a2a22 }); }
    for (const [n, x] of [['L', 1], ['R', -1]]) { b.bone('ear' + n, 'head', [x * hr * .9, hc + hr * .02, -.02], { dir: V3(x, .2, 0).normalize(), len: .2, k: .3, d: .7 }); b.add('fur', G3.sph(18, 12), 'ear' + n, { p: [x * .06, 0, 0], s: [.11, .12, .05], c: knit, f: F }); b.add('felt', G3.sph(14, 10), 'ear' + n, { p: [x * .07, 0, .035], s: [.07, .08, .03], c: col.sock }); }
    if (!H.plain) hat(H, 'beanie', A, col.sock, { p: [0, .62, -.08], k: .72, r: [-16, 0, 5] });
    let par = 'hips', p = [0, .1, -S.td * .8]; for (let i = 0; i < 4; i++) { const n = 'tail' + i, d = V3(0, -.3 + i * .55, -1 + i * .2).normalize(); b.bone(n, par, p, { dir: d, len: .22, k: .11, d: .87 }); b.add('fur', G3.limb(.22, .045, .042), n, { r: [Math.acos(-d.y) / D2R, 0, 0], c: i === 3 ? col.sock : i === 2 ? col.red : knit, f: F }); p = [0, d.y * .21, d.z * .21]; par = n; }
    if (!H.plain) { shirt(H, A, { y0: .16, y1: .93, d: .02, open: t => 26 + t * 14 }); buttons(H, 0xf2c84a, 2, .15, .6, .2); bow(H, 0xc8202c, .5); } belt(H, AD, 0xf2c84a);
  },
  combos: [['Monkey see', '1:jab:H:3 1:jab:H:3 2:swipe:M:7:st'], ['Monkey do', 'f3:cartwheel:M:6 4:dropkick:H:8:kd'], ['Odd sock', 'b1:backfist:H:5 2:uppercut:M:8:pop'], ['Barrel roll', '3:sidekick:M:4 3:cartwheel:M:6 4:axekick:O:8:kd']],
  sp: [{ n: 'Banana boomerang', t: 'proj', k: 'boomerang', v: .15, d: 7, back: 1 }, { n: 'Vine swing', t: 'leapgrab', d: 13, rope: 1 }, { n: 'Barrel of laughs', t: 'shellspin', p: 'ball', d: 10 }],
  vars: [{ n: 'Acrobat', d: 'Jumps 15% higher, moves 8% faster', c: 0xc8202c, perk: { jump: 1.15, spd: 1.08 }, sp: { n: 'Flying trapeze', t: 'swoop', d: 11, a: 'dropkick', say: 'Ta-da!' } },
    { n: 'Wrestler', d: 'Hits 10% harder up close', c: 0x2a5aa8, perk: { dmg: 1.1 }, sp: { n: 'Sock suplex', t: 'grab', d: 15 } },
    { n: 'Mischief', d: 'Every hit builds 40% more meter', c: 0xe0a01c, perk: { meter: 1.4 }, sp: { n: 'Slippery peel', t: 'trap', k: 'boomerang', d: 8, fx: 'kd' } }],
  xray: ['Monkey wrench', [['swipe', 'head'], ['cartwheel', 'chest'], ['dropkick', 'head']]], fin: ['Put a sock in it', 'sock'],
  taunt: ['Catch me! No? Then catch this!', 'I was a pair once. We do not talk about it.'], end: 'Ragz finally found his missing sock. It had been winning tournaments without him.' },

{ id: 'octopus', snout: .1, name: 'Captain Squish', kind: 'Stuffed octopus', title: 'Dread pirate of the bath mat', voice: ['gurgle', 190], stance: 'tent', power: 74, hp: 107, spd: .92, jump: .94, arms4: true, tent: true,
  body: { torso: .52, tw: .3, td: .28, leg: .5, head: .47, arm: .72, ar: .1, lr: .125, hand: .1, foot: .17, sh: .25, hip: .16, fur: .028 },
  col: { main: 0xc9506e, belly: 0xf6b8b4, paw: 0xc9506e, spot: 0xa83656 }, headShape: [1, 1.08, 1],
  paint(v, part, c) { return part === 'body' && v.z > .04 && Math.abs(v.x) < .17 ? c.belly : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => { const q = Math.sin(v.x * 17 + 2) + Math.sin(v.y * 15) + Math.sin(v.z * 16 + 1); return v.y > hc + hr * .15 && q > 1.55 ? col.spot : col.main; });
    H.eyes({ iris: 0x2f9a8a, r: .19, yaw: 24, pitch: 2, tilt: 18 }); H.mouth(-.42, .9, .26);
    for (const x of [-1, 1]) b.add('felt', G3.sph(12, 8), 'head', { p: H.at(x * 42, -20, 1.02), s: [.05, .035, .02], r: [0, x * 40, 0], c: 0xf08a96 });
    for (const [n, x] of [['L', 1], ['R', -1]]) { let par = 'hips', p = [x * S.tw * .7, .02, -S.td * .55]; for (let i = 0; i < 3; i++) { const q = 'back' + n + i, d = V3(x * (.75 - i * .1), -.75 + i * .42, -.5).normalize(), L = .24, r = [.1, .078, .055, .03]; b.bone(q, par, p, { dir: d, len: L, k: .1, d: .86 }); const e = d.clone().multiplyScalar(L); for (let k = 0; k < 6; k++) b.add('fur', G3.sph(12, 9), q, { p: [e.x * k / 6, e.y * k / 6, e.z * k / 6], s: lerp(r[i], r[i + 1], k / 6), c: col.main, f: F }); p = [e.x, e.y, e.z]; par = q; } } // tentacles seven and eight
    if (H.plain) return;
    hat(H, 'pirate', 0x1d1a2a, A, { p: [0, .8, .02], k: .98 }); const q = H.at(-24, 2, 1.06); b.add('felt', G3.sph(18, 10), 'head', { p: q, r: [0, -24, 0], s: [hr * .27, hr * .25, hr * .1], c: 0x141019 }); b.add('felt', G3.tor(.035, 360, 40), 'head', { p: [0, hc + hr * .12, 0], r: [84, 0, 14], s: [hr * 1.03, hr * 1.03, hr * 1.1], c: 0x141019 });
    b.add('shine', G3.tor(.2, 360, 18), 'head', { p: [hr * 1.0, hc - hr * .28, .02], r: [0, 70, 0], s: .055, c: 0xf0c040 });
    shirt(H, A, { y0: .02, y1: .9, d: .026, open: t => 30 + t * 14 }); buttons(H, 0xf0c040, 3, .17, .66, .19); for (const x of [1, -1]) { b.add('felt', G3.cap(), 'chest', { p: [x * S.sh, S.torso * .4, 0], r: [0, 0, -x * 24], s: [.16, .06, .15], c: 0xf0c040 }); for (let i = 0; i < 6; i++) { const a = i / 5 * Math.PI; b.add('felt', G3.cyl(1, .7, 6), 'chest', { p: [x * (S.sh + Math.sin(a) * .14), S.torso * .34, Math.cos(a) * .13], s: [.014, .08, .014], c: 0xf6d468 }); } } belt(H, 0x2a1a14, 0xf0c040, 1);
  },
  combos: [['Deck swab', '1:tentwhip:H:3 1:tentwhip:M:4 2:tentslam:O:7:kd'], ['All hands on deck', 'f1:quad:M:6 1:quad:M:5 2:uppercut:M:7:pop'], ['Keelhaul', 'b3:tentlow:L:5 4:tentlow:L:6:kd'], ['Eight bells', '2:tentslam:O:5 1:tentwhip:M:4 1:quad:M:5 4:spinkick:M:7:kd']],
  sp: [{ n: 'Ink blot', t: 'proj', k: 'ink', v: .12, arc: 1, d: 6, fx: 'slow' }, { n: 'Tentacle tangle', t: 'pull', k: 'tentacle', d: 7 }, { n: 'Depth charge', t: 'erupt', k: 'tentacle', cnt: 1, d: 10 }],
  vars: [{ n: 'Buccaneer', d: 'Specials hit 15% harder', c: 0x2a4f8f, perk: { special: 1.15 }, sp: { n: 'Broadside', t: 'proj', k: 'cannon', v: .19, cnt: 2, d: 11, fx: 'boom' } },
    { n: 'Kraken blood', d: 'Hits 10% harder', c: 0x5a2a8f, perk: { dmg: 1.1 }, sp: { n: 'Eight-arm hug', t: 'grab', d: 16 } },
    { n: 'Barnacled', d: 'Takes 12% less damage', c: 0x2f7a5a, perk: { def: .88 }, sp: { n: 'Man overboard', t: 'erupt', k: 'tentacle', cnt: 3, d: 13 } }],
  xray: ['Sucker punch', [['tentwhip', 'head'], ['quad', 'chest'], ['tentslam', 'head']]], fin: ['Release the kraken', 'kraken'],
  taunt: ['Eight arms, and every one of them cheats.', 'Prepare to be boarded, bedsheet!'], end: 'Captain Squish buried the trophy at sea. The sea was a bucket. It was found by lunch.' },

{ id: 'honkfather', snout: .55, name: 'The Honkfather', kind: 'Stuffed goose', title: 'Boss of the duck pond', voice: ['goose', 330], stance: 'don', power: 82, hp: 108, spd: .94, jump: 1,
  body: { torso: .72, tw: .36, td: .35, leg: .42, head: .28, arm: .58, ar: .1, lr: .055, foot: .16, sh: .34, hip: .14, fur: .045, lift: .2 },
  col: { main: 0xf8f5ee, belly: 0xffffff, limb: 0xf1ece2, paw: 0xe4ddd0 }, wing: 'feather', bareLegs: 0xe8821c, headShape: [.92, .95, 1],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(); b.add('fur', G3.limb(.34, .14, .19), 'chest', { p: [0, S.torso * .56 + .26, .01], c: col.main, f: F, w: v => ['head', sstep(S.torso * .5, S.torso * .56 + .24, v.y)] });
    b.add('fur', G3.sph(20, 14), 'head', { p: [0, hc - hr * .28, hr * .72], s: [hr * .5, hr * .42, hr * .5], c: col.main, f: F * .6 });
    b.add('felt', G3.sph(24, 14), 'head', { p: [0, hc - hr * .16, hr * 1.42], r: [6, 0, 0], s: [hr * .36, hr * .17, hr * .78], c: 0xf08a1e, warp: v => { if (v.z < 0) v.y += -v.z * .7; } }); // broad bill
    b.bone('jaw', 'head', [0, hc - hr * .3, hr * .85]); b.add('felt', G3.sph(20, 10), 'jaw', { p: [0, -.012, hr * .5], s: [hr * .31, hr * .09, hr * .62], c: 0xd4700e }); b.add('felt', G3.sph(14, 8), 'jaw', { p: [0, .012, hr * .46], s: [hr * .2, hr * .05, hr * .46], c: 0xd84a5a });
    for (const x of [-1, 1]) b.add('felt', G3.sph(7, 5), 'head', { p: [x * hr * .12, hc + hr * .02, hr * 1.36], s: [.013, .009, .022], c: 0x6a3206 });
    H.eyes({ iris: 0x3a4a5a, r: .23, yaw: 40, pitch: 14, tilt: 30 });
    b.bone('tail', 'hips', [0, .16, -S.td * .9], { dir: V3(0, .5, -.86).normalize(), len: .32, k: .3, d: .7 }); for (let i = -1; i < 2; i++) b.add('fur', G3.leaf(), 'tail', { r: [-58, i * 20, 0], s: [.2, .34, .5], c: i ? 0xe4ddd0 : col.main, f: F * .6 });
    for (const n of ['L', 'R']) b.add('felt', G3.sph(20, 8), 'shin' + n, { p: [0, -S.leg * .5 - .055, .17], s: [.17, .028, .22], warp: v => { v.x *= .55 + .45 * clamp(v.z + .6, 0, 1.3); if (v.z > .55) v.z -= .16 * Math.abs(Math.sin(v.x * 7)); }, c: 0xe8821c });
    if (H.plain) return; // the family business: pinstripes, a tie and a hat
    const pin = () => 0x2a2936; shirt(H, 0xf4f2ee, { y0: .3, y1: .96, d: .012 }); shirt(H, v => v.z > 0 && Math.abs(Math.abs(v.x) - .045 - (v.y - .2) * .3) < .03 && v.y > .22 ? 0x34333f : pin(v), { y0: -.13, y1: .94, d: .03, open: t => t > .34 ? (t - .34) * 50 : 0 }); tie(H, A); buttons(H, 0x8a8698, 2, 0, .3, .15);
    for (let i = 0; i < 12; i++) { const a = .62 + i * .46; for (let k = 0; k < 9; k++) { const y = S.torso * (-.06 + k * .105), q = H.skinAt(a, y, F + .036), up = y > S.torso * .36; b.add('felt', G3.box(), up ? 'chest' : 'hips', { p: [q[0], y - (up ? S.torso * .36 : 0), q[2]], r: [0, a / D2R, 0], s: [.009, S.torso * .112, .01], c: 0xb8b4c4 }); } } // pinstripes
    for (const n of ['L', 'R']) b.add('felt', G3.limb(S.arm * .42, S.ar * 1.28 + F, S.ar * 1.1 + F, .05), 'arm' + n, { s: [.8, 1, 1.35], c: 0x24232e });
    hat(H, 'fedora', 0x24232e, A, { p: [0, .72, -.05], k: 1.02, r: [-2, 0, 7] }); const z = H.skinAt(.5, S.torso * .7, F + .06); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.add('felt', G3.sph(8, 6), 'chest', { p: [z[0] + Math.cos(a) * .027, S.torso * .34 + Math.sin(a) * .027, z[2]], s: [.026, .026, .016], c: A }); } b.add('felt', G3.sph(8, 6), 'chest', { p: [z[0], S.torso * .34, z[2] + .012], s: .017, c: 0xfff0c0 });
    b.add('felt', G3.cyl(1, .85, 10), 'head', { p: [hr * .3, hc - hr * .28, hr * 1.95], r: [78, 28, 0], s: [.022, .26, .022], c: v => Math.sin(v.z * 60) > .5 ? 0xb8762c : 0xdca050 }); // a breadstick, never lit
  },
  combos: [['Made goose', '1:peck:H:3 1:peck:H:3 2:wingslap:M:6:kd'], ['Protection money', 'f2:wingslap:M:5 2:wingslap:H:5 4:bellybump:M:7:kd'], ['Broken eggs', 'b1:peck:M:4 2:uppercut:M:8:pop'], ['Family dinner', '3:kneestrike:M:4 1:peck:H:3 1:peck:H:3 4:stomp:O:8:kd']],
  sp: [{ n: 'The big honk', t: 'beam', k: 'honk', d: 9, fx: 'push' }, { n: 'Hostile takeover', t: 'rush', a: 'peck', armor: 2, d: 11, fx: 'kd' }, { n: 'Send the boys', t: 'proj', k: 'gosling', v: .105, cnt: 3, low: 1, run: 1, d: 11 }],
  vars: [{ n: 'Godfather', d: 'Hits 10% harder', c: 0x9a1420, perk: { dmg: 1.1 }, sp: { n: 'Slap some sense', t: 'flurry', a: 'wingslap', hits: 5, d: 13 } },
    { n: 'Loan goose', d: 'Heals a little on every landed special', c: 0x2f7a3f, perk: { leech: 2.5 }, sp: { n: 'Kiss the ring', t: 'grab', d: 15 } },
    { n: 'Untouchable', d: 'Takes 12% less damage', c: 0x5a3a8a, perk: { def: .88 }, sp: { n: 'You saw nothing', t: 'parry', d: 11 } }],
  xray: ['An offer', [['wingslap', 'head'], ['peck', 'chest'], ['peck', 'head']]], fin: ['Sleeps with the goslings', 'mob'],
  taunt: ['You come to my pond, and you do not bring bread.', 'It is not personal. It is honking.'], end: 'The Honkfather runs the whole park now. The benches pay rent. The ducks say thank you.' },

{ id: 'ribbit', snout: .3, name: 'Ribbit Riot', kind: 'Stuffed frog', title: 'Front frog of the Lily Pads', voice: ['ribbit', 150], stance: 'frog', power: 66, hp: 97, spd: 1.08, jump: 1.42, hop: 1,
  body: { torso: .56, tw: .31, td: .3, leg: .72, head: .4, arm: .52, ar: .082, lr: .115, hand: .12, foot: .19, sh: .28, hip: .19, fur: .022 },
  col: { main: 0x5cb83a, belly: 0xe8f0a0, paw: 0x7ad04c, pad: 0xe8b83a, spot: 0x3f8a28 }, headShape: [1.2, .78, .98],
  paint(v, part, c) { const q = Math.sin(v.x * 21 + part.length) + Math.sin(v.y * 19 + 1) + Math.sin(v.z * 20); return part === 'body' && v.z > .02 && Math.abs(v.x) < .23 ? c.belly : q > 1.75 && v.z < .1 ? c.spot : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => v.y < hc - hr * .16 && v.z > -hr * .2 ? col.belly : Math.sin(v.x * 20) + Math.sin(v.z * 18 + 1) > 1.6 && v.y > hc ? col.spot : col.main);
    b.bone('jaw', 'head', [0, hc - hr * .26, hr * .1]); b.add('fur', G3.sph(28, 14), 'jaw', { p: [0, -hr * .06, hr * .36], s: [hr * 1.02, hr * .24, hr * .6], c: col.belly, f: F }); b.add('felt', G3.sph(22, 10), 'jaw', { p: [0, hr * .06, hr * .36], s: [hr * .9, hr * .13, hr * .54], c: 0xc83a5a });
    for (let i = -6; i <= 6; i++) { const a = i * 11 * D2R; b.add('felt', G3.sph(6, 5), 'head', { p: [Math.sin(a) * hr * 1.2, hc - hr * .16 + Math.abs(i) * hr * .025, Math.cos(a) * hr * .97 + F * .6], r: [0, a / D2R, 0], s: [.03, .008, .012], c: 0x1f4a14 }); }
    for (const x of [-1, 1]) { b.add('fur', G3.sph(20, 14), 'head', { p: [x * hr * .56, hc + hr * .66, hr * .22], s: hr * .36, c: col.main, f: F }); b.add('felt', G3.sph(7, 5), 'head', { p: [x * hr * .13, hc + hr * .1, hr * .97], s: [.014, .018, .01], c: 0x1f4a14 }); }
    H.eyes({ pos: [.6, .72, .55], r: .25, iris: 0xf0a818, tilt: 24, k: 1 });
    for (const n of ['L', 'R']) for (let i = -1; i < 2; i++) { b.add('felt', G3.sph(12, 8), 'shin' + n, { p: [i * .13, -S.leg * .5 - .05, .4 - Math.abs(i) * .04], s: [.055, .04, .08], c: col.pad }); b.add('felt', G3.sph(10, 7), 'fore' + n, { p: [i * .075, -S.arm * .5 - .145, .05], s: .034, c: col.pad }); }
    if (H.plain) return;
    const j = 0x1a1820; shirt(H, v => Math.abs(v.y - .06) < .012 ? A : j, { y0: .06, y1: .9, d: .024, open: t => 26 + t * 14 }); spikes(H, A, 1); collar(H, j, 0xd8dee8); belt(H, j, 0xd8dee8, 1); wraps(H, j);
    for (let i = 0; i < 7; i++) { const a = (58 + i * 19) * D2R; b.add('fur', G3.leaf(), 'head', { p: [0, hc + Math.sin(a) * hr * .72, Math.cos(a) * hr * .92], r: [90 - a / D2R, 0, 0], s: [.1, .3 - Math.abs(i - 3) * .025, .6], c: i % 2 ? shade(A, 1.35) : A, f: F * 1.6 }); } // mohawk
  },
  combos: [['Mosh pit', '1:jab:H:3 2:cross:H:4 4:frogkick:H:7:kd'], ['Fly paper', 'f2:lick:M:5 1:headbutt:H:4 2:uppercut:M:8:pop'], ['Leap year', '3:frontkick:M:4 3:frontkick:M:4 4:axekick:O:7:kd'], ['Croak note', 'b3:lowkick:L:4 4:sweep:L:6:kd']],
  sp: [{ n: 'Tongue twister', t: 'pull', k: 'lash', d: 6 }, { n: 'Stage dive', t: 'stomp', d: 10 }, { n: 'Leap frog', t: 'swoop', a: 'frogkick', d: 10 }],
  vars: [{ n: 'Headliner', d: 'Specials hit 15% harder', c: 0xe0307a, perk: { special: 1.15 }, sp: { n: 'Power croak', t: 'beam', k: 'croak', d: 10, fx: 'st' } },
    { n: 'Pond hopper', d: 'Jumps 15% higher, moves 8% faster', c: 0x3a7ae0, perk: { jump: 1.15, spd: 1.08 }, sp: { n: 'Pogo', t: 'upper', a: 'frogkick', d: 11 } },
    { n: 'Toadally gross', d: 'Heals a little on every landed special', c: 0xf08a1c, perk: { leech: 2.5 }, sp: { n: 'Bug buffet', t: 'proj', k: 'fly', v: .13, cnt: 4, d: 9 } }],
  xray: ['Croaked', [['lick', 'head'], ['frogkick', 'chest'], ['axekick', 'head']]], fin: ['Fly by night', 'swallow'],
  taunt: ['One, two, three, CROAK!', 'You are the opening act.'], end: 'Ribbit Riot threw the trophy into the crowd. The crowd was a pond. Encore!' },

{ id: 'turtle', snout: .25, name: 'Shellshock', kind: 'Stuffed turtle', title: 'Slow and steady, then sudden', voice: ['sigh', 130], stance: 'shell', power: 76, hp: 120, spd: .78, jump: .86,
  body: { torso: .7, tw: .37, td: .33, leg: .44, head: .33, arm: .54, ar: .115, lr: .15, hand: .14, foot: .18, sh: .34, hip: .19, fur: .03, shy: 1 },
  col: { main: 0x7a9a4a, belly: 0xf0dfa8, paw: 0x6a8a3e, claw: 0xf4ead0, pad: 0xc8d090, shell: 0x8a5a2c, plate: 0xc8893c }, headShape: [.96, .92, 1.02],
  paint(v, part, c) { if (part === 'body') return v.z > .02 && Math.abs(v.x) < .27 ? (Math.abs(v.x) < .012 || Math.sin(v.y * 34) > .95 ? 0xc8a868 : c.belly) : c.main; return Math.sin(v.y * 40 + v.x * 20) * Math.sin(v.x * 40 + v.z * 30) > .6 ? 0x5a7a34 : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => v.y > hc + hr * .45 && Math.sin(v.x * 26) * Math.sin(v.z * 26) > .4 ? 0x5a7a34 : col.main); H.muzzle({ c: 0xa8c070, s: [.5, .36, .42], y: -.22, z: .66, nose: null }); for (const x of [-1, 1]) b.add('felt', G3.sph(7, 5), 'head', { p: [x * .035, hc - hr * .08, hr * 1.06], s: [.012, .016, .01], c: 0x2c3a18 });
    H.eyes({ iris: 0x8a5a1c, r: .2, tilt: 8, lid: 0x9ab860 });
    b.add('fur', G3.limb(.26, .13, .15), 'chest', { p: [0, S.torso * .58 + .1, 0], c: col.main, f: F });
    // the shell: a quilted dome of felt plates with a stuffed rim
    const P = [0, S.torso * .1, -S.td * .5], D = [S.tw * 1.5, S.torso * .74, S.td * 1.35], on = (a, e, k = 1) => [P[0] + Math.sin(a) * Math.cos(e) * D[0] * k, P[1] + Math.sin(e) * D[1] * k, P[2] - Math.cos(a) * Math.cos(e) * D[2] * k];
    b.add('fur', G3.sph(40, 28), 'chest', { p: P, s: D, warp: v => { if (v.z > .12) v.z = .12 + (v.z - .12) * .2; }, c: col.shell, f: F * .8 });
    b.add('fur', G3.tor(.12, 360, 44), 'chest', { p: [P[0], P[1], P[2] + .05], s: [D[0] * 1.0, D[1] * 1.0, .6], c: v => Math.sin(Math.atan2(v.x, v.y) * 14) > .6 ? col.shell : col.plate, f: F });
    for (const [a, e, k] of [[0, 0, .2], [0, .82, .17], [0, -.82, .17], [.86, .42, .17], [-.86, .42, .17], [.86, -.42, .17], [-.86, -.42, .17], [1.25, 0, .1], [-1.25, 0, .1]]) { const p = on(a, e, 1.0), n = V3((p[0] - P[0]) / D[0] ** 2, (p[1] - P[1]) / D[1] ** 2, (p[2] - P[2]) / D[2] ** 2).normalize(), rx = Math.asin(-n.y) / D2R, ry = Math.atan2(n.x, n.z) / D2R; b.add('felt', G3.sph(6, 8), 'chest', { p, r: [rx, ry, 0], s: [k * 1.12, k, .06], c: col.plate }); b.add('felt', G3.sph(6, 8), 'chest', { p: [p[0] + n.x * .035, p[1] + n.y * .035, p[2] + n.z * .035], r: [rx, ry, 0], s: [k * .66, k * .58, .045], c: shade(col.plate, 1.3) }); }
    b.bone('tail', 'hips', [0, -.02, -S.td * .9], { dir: V3(0, -.5, -.86).normalize(), len: .2, k: .2, d: .8 }); b.add('fur', G3.cone(12, 4), 'tail', { p: [0, -.05, -.08], r: [-120, 0, 0], s: [.06, .2, .06], c: col.main, f: F });
    if (H.plain) return; // tin hat with a chin strap, elbow pads and a belt
    b.add('felt', G3.sph(30, 16), 'head', { p: [0, hc + hr * .42, -.01], s: [hr * 1.06, hr * .74, hr * 1.06], warp: v => { if (v.y < 0) v.y *= .08; }, c: 0x5e6a3a }); b.add('felt', G3.sph(30, 8), 'head', { p: [0, hc + hr * .43, .01], r: [4, 0, 0], s: [hr * 1.42, hr * .1, hr * 1.42], c: 0x4c5630 }); b.add('felt', G3.tor(.045, 360, 40), 'head', { p: [0, hc + hr * .56, 0], r: [90, 0, 0], s: [hr * 1.08, hr * 1.08, hr], c: A }); b.add('felt', G3.tor(.045, 360, 36), 'head', { p: [0, hc - hr * .16, .02], r: [0, 90, 0], s: [hr * .7, hr * .86, hr * 1.1], c: 0x3a2a1c });
    for (const n of ['L', 'R']) { b.add('felt', G3.cyl(1, 1, 18, true), 'fore' + n, { p: [0, -S.arm * .12, 0], s: [S.ar + F + .012, .13, S.ar + F + .012], c: A }); b.add('felt', G3.sph(14, 10), 'fore' + n, { p: [0, -S.arm * .06, -S.ar - F * .7], s: [.075, .085, .04], c: AD }); } belt(H, AD, 0xe0b23a, 1);
  },
  combos: [['Steady', '1:jab:H:3 2:cross:H:4 2:shellbash:M:7:kd'], ['Half shell', 'f2:shellbash:M:6 1:hook:M:4 2:uppercut:M:8:pop'], ['Snapping', '1:hook:M:4 1:headbutt:H:4 4:stomp:O:8:kd'], ['Undertow', 'b3:lowkick:L:4 4:sweep:L:6:kd']],
  sp: [{ n: 'Shell spin', t: 'shellspin', p: 'shell', d: 11 }, { n: 'Shell ram', t: 'rush', a: 'shellbash', armor: 3, d: 11, fx: 'kd' }, { n: 'Nobody home', t: 'shell', d: 10 }],
  vars: [{ n: 'Fortress', d: 'Takes 12% less damage', c: 0x3a5aa8, perk: { def: .88 }, sp: { n: 'Dig in', t: 'buff', armor: 4 } },
    { n: 'Snapper', d: 'Hits 12% harder, 5% slower', c: 0xc83a24, perk: { dmg: 1.12, spd: .95 }, sp: { n: 'Snap decision', t: 'grab', a: 'bite', d: 15 } },
    { n: 'Old wisdom', d: 'Specials hit 15% harder', c: 0xe0a01c, perk: { special: 1.15 }, sp: { n: 'Shell drop', t: 'stomp', p: 'shell', d: 12 } }],
  xray: ['Cracked', [['shellbash', 'chest'], ['headbutt', 'head'], ['shellbash', 'head']]], fin: ['Ricochet', 'ricochet'],
  taunt: ['Take your time. I am going to.', 'I have a roof over my head. You have me.'], end: 'Shellshock accepted the trophy three weeks later. He had set off right away.' },

{ id: 'webster', snout: .15, name: 'Webster', kind: 'Stuffed spider', title: 'Definition of trouble', voice: ['chitter', 760], stance: 'spider', power: 64, hp: 99, spd: 1.06, jump: 1.1, arms4: true, crawl: 1,
  body: { torso: .54, tw: .24, td: .22, leg: .64, head: .37, arm: .72, ar: .06, lr: .075, hand: .095, foot: .12, sh: .23, hip: .15, fur: .05 },
  col: { main: 0x3d3a5c, belly: 0x5a5580, paw: 0xe8a33a, stripe: 0xe8a33a, pad: 0x2a2842 }, headShape: [1.04, .92, .96],
  paint(v, part, c) { return part === 'body' ? c.main : Math.sin(v.y * 27 + 1) > .45 ? c.stripe : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(); H.eyes({ iris: 0x3ab88a, r: .21, yaw: 21, pitch: 2, tilt: 12 });
    for (const [y, p, r] of [[14, 36, .085], [-14, 36, .085], [48, 28, .075], [-48, 28, .075]]) { const q = H.at(y, p, 1.0); b.add('shine', G3.sph(12, 9), 'head', { p: q, s: hr * r * 1.3, c: 0x0c0a14 }); b.add('shine', G3.sph(6, 5), 'head', { p: [q[0] + .01, q[1] + .014, q[2] + hr * r], s: hr * r * .32, c: 0xffffff }); }
    H.mouth(-.4, .86, .16); for (const x of [-1, 1]) b.add('felt', G3.cone(8, 3), 'head', { p: [x * hr * .13, hc - hr * .56, hr * .84], r: [168, 0, x * 6], s: [.024, .085, .024], c: 0xfff6e6 });
    // round reading glasses
    for (const x of [-1, 1]) { const q = H.at(x * 21, 2, 1.2); b.add('shine', G3.tor(.1, 360, 26), 'head', { p: [q[0], q[1], q[2] + F * .4], r: [0, x * 14, 0], s: hr * .3, c: 0xe8c45a }); b.add('shine', G3.box(), 'head', { p: [x * hr * .92, q[1] + .01, hr * .5], r: [0, x * 14, 0], s: [.014, .014, hr * .95], c: 0xe8c45a }); } b.add('shine', G3.box(), 'head', { p: [0, hc + hr * .05, hr * 1.17 + F * .4], s: [hr * .22, .014, .014], c: 0xe8c45a });
    // abdomen on a spring, with a cross-stitched web
    b.bone('abd', 'hips', [0, .1, -S.td * .7], { dir: V3(0, .28, -.96).normalize(), len: .45, k: .2, d: .74 }); b.add('fur', G3.sph(34, 24), 'abd', { p: [0, .1, -.3], r: [-14, 0, 0], s: [.33, .31, .37], c: col.main, f: F });
    for (let i = 1; i < 4; i++) { const a = i * .27; b.add('felt', G3.tor(.045, 360, 28), 'abd', { p: [0, .1 + .13 * Math.cos(a), -.3 - (.37 + F) * Math.cos(a) * .97], r: [20, 0, 0], s: [(.33 + F) * Math.sin(a), (.31 + F) * Math.sin(a), .3], c: 0xf4eee4 }); } b.add('felt', G3.cone(10, 2), 'abd', { p: [0, .06, -.68], r: [-90, 0, 0], s: [.05, .09, .05], c: col.stripe });
    b.extra = []; for (const [n, x] of [['L', 1], ['R', -1]]) { // legs seven and eight arch over the shoulders
      const up = b.bone('xa' + n, 'chest', [x * S.sh * .7, S.torso * .12, -.12]), lo = b.bone('xb' + n, 'xa' + n, [x * .36, .3, -.1]); const seg = (bone, e, r0, r1) => { for (let k = 0; k <= 9; k++) b.add('fur', G3.sph(10, 8), bone, { p: [e[0] * k / 9, e[1] * k / 9, e[2] * k / 9], s: lerp(r0, r1, k / 9), c: k % 4 > 1 ? col.stripe : col.main, f: F }); }; seg('xa' + n, [x * .36, .3, -.1], .06, .056); seg('xb' + n, [x * .24, -.52, .12], .058, .04); b.extra.push({ a: up, b: lo, x }); }
    if (H.plain) return; shirt(H, v => Math.sin(v.x * 40) * Math.sin(v.y * 40) > .72 ? shade(A, 1.4) : A, { y0: .04, y1: .86, d: .02, open: t => t > .5 ? (t - .5) * 60 : 0 }); bow(H, col.stripe, .52); buttons(H, 0xe8c45a, 3, 0, .56, .15);
  },
  combos: [['Run-on sentence', '1:spiderjab:H:3 1:spiderjab:H:3 1:spiderjab:M:3 2:quad:M:7:kd'], ['Footnote', 'f3:sidekick:M:5 3:lowkick:L:4 2:uppercut:M:7:pop'], ['Exclamation', 'b2:quad:M:6 4:spinkick:H:7:kd'], ['Fine print', '3:lowkick:L:4 4:sweep:L:6:kd']],
  sp: [{ n: 'Silk shot', t: 'proj', k: 'cobweb', v: .13, d: 5, fx: 'st' }, { n: 'Reel them in', t: 'pull', k: 'silk', d: 6 }, { n: 'Sticky trap', t: 'trap', k: 'cobtrap', d: 8, fx: 'st' }],
  vars: [{ n: 'Lexicon', d: 'Specials hit 15% harder', c: 0x2f6a5a, perk: { special: 1.15 }, sp: { n: 'Ceiling drop', t: 'stomp', silk: 1, d: 12 } },
    { n: 'Black widow', d: 'Hits 10% harder', c: 0xb01c2c, perk: { dmg: 1.1 }, sp: { n: 'Eight-leg essay', t: 'flurry', a: 'spiderjab', hits: 8, d: 13 } },
    { n: 'Speed reader', d: 'Walks and dashes 15% faster', c: 0x6a4ab8, perk: { spd: 1.15 }, sp: { n: 'Spider step', t: 'scuttle', a: 'quad', d: 10 } }],
  xray: ['Spelling it out', [['spiderjab', 'chest'], ['quad', 'chest'], ['spinkick', 'head']]], fin: ['Wrap it up', 'mummy'],
  taunt: ['Ouch. Noun. What you will say shortly.', 'I have read about toys like you. Short book.'], end: 'Webster added a new word to the dictionary: undefeated. See also: Webster.' },

{ id: 'pinchy', snout: .15, name: 'Pinchy', kind: 'Stuffed crab', title: 'Off-duty lifeguard', voice: ['clack', 1100], stance: 'crab', power: 78, hp: 110, spd: 1, jump: .92, noHands: true, scuttle: 1,
  body: { torso: .54, tw: .46, td: .32, leg: .4, head: .33, arm: .58, ar: .09, lr: .09, hand: .2, foot: .13, sh: .42, hip: .24, fur: .024 },
  col: { main: 0xe0452c, belly: 0xffc89a, limb: 0xd03a24, paw: 0xc03220, pad: 0xffb080 }, headShape: [1.16, .8, .92],
  paint(v, part, c) { return part === 'body' ? (v.z > .03 && Math.abs(v.x) < .33 && v.y < .42 ? (Math.sin(v.y * 44) > .9 ? 0xe89a6a : c.belly) : c.main) : c.limb; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => Math.sin(v.x * 25) + Math.sin(v.z * 23 + v.y * 20) > 1.55 && v.y > hc ? 0xf07a5a : col.main); H.mouth(-.3, .86, .3);
    for (const [n, x] of [['L', 1], ['R', -1]]) { // eyes on springy stalks
      b.bone('eye' + n, 'head', [x * hr * .42, hc + hr * .6, hr * .3], { dir: V3(x * .16, .98, .1).normalize(), len: .24, k: .3, d: .7 }); b.add('fur', G3.limb(.2, .04, .05), 'eye' + n, { p: [x * .03, .17, .01], c: col.main, f: F * .7 }); const e = [x * .036, .22, .02]; b.add('shine', G3.sph(18, 12), 'eye' + n, { p: e, s: .098, c: 0xfff8ea }); b.add('shine', G3.sph(14, 10), 'eye' + n, { p: [e[0], e[1], e[2] + .046], s: [.062, .066, .058], c: 0x2a6ab0 }); b.add('shine', G3.sph(10, 8), 'eye' + n, { p: [e[0], e[1], e[2] + .078], s: .034, c: 0x080508 }); b.add('shine', G3.sph(6, 5), 'eye' + n, { p: [e[0] + .022, e[1] + .026, e[2] + .1], s: .012, c: 0xffffff }); b.add('felt', G3.cap(), 'eye' + n, { p: e, r: [-10, 0, x * 26], s: [.106, .104, .108], c: 0xa82c1a });
      // claws: a big fixed half and a smaller one that snaps
      const y = -S.arm * .5; b.add('fur', G3.sph(26, 18), 'fore' + n, { p: [0, y - .1, 0], s: [.15, .19, .21], c: col.main, f: F }); b.add('fur', G3.cone(20, 8), 'fore' + n, { p: [0, y - .32, -.08], r: [186, 0, 0], s: [.1, .36, .13], warp: v => { v.z -= (v.y + .5) ** 2 * .75 - .2; }, c: col.main, f: F }); b.bone('pin' + n, 'fore' + n, [0, y - .13, .1]); b.add('fur', G3.cone(18, 8), 'pin' + n, { p: [0, -.16, .05], r: [176, 0, 0], s: [.08, .32, .09], warp: v => { v.z += (v.y + .5) ** 2 * .8 - .15; }, c: 0xf05a3a, f: F }); for (let i = 0; i < 4; i++) b.add('felt', G3.sph(8, 6), 'fore' + n, { p: [0, y - .22 - i * .07, .015 - i * .01], s: [.03, .024, .03], c: 0xffe4c4 });
    }
    b.extra = []; for (const [n, x] of [['L', 1], ['R', -1]]) for (let i = 0; i < 2; i++) { const q = b.bone('xa' + n + i, 'hips', [x * S.tw * .82, .1 + i * .13, -.08 - i * .1]), r = b.bone('xb' + n + i, 'xa' + n + i, [x * .26, .06, 0]); b.add('fur', G3.limb(.28, .055, .05), 'xa' + n + i, { r: [0, 0, x * 102], c: col.limb, f: F }); b.add('fur', G3.limb(.36, .052, .022), 'xb' + n + i, { r: [0, 0, x * 14], c: col.limb, f: F }); b.extra.push({ a: q, b: r, x, i, crab: 1 }); }
    if (H.plain) return; hat(H, 'cap', 0xfff6ea, A, { p: [0, .54, -.1], k: 1.02, r: [-14, 0, 0] }); band(H, () => S.torso * .5, .12, A, 0xffffff); b.add('felt', G3.tor(.05, 360, 36), 'chest', { p: [0, S.torso * .42, .03], r: [104, 0, 0], s: [.28, .24, .3], c: 0xffffff }); const z = H.skinAt(0, S.torso * .56)[2] + F + .05; b.add('shine', G3.cyl(1, 1, 16), 'chest', { p: [0, S.torso * .16, z], r: [0, 0, 90], s: [.04, .07, .04], c: 0xf0c040 }); b.add('shine', G3.box(), 'chest', { p: [.05, S.torso * .16 + .02, z + .01], s: [.07, .03, .03], c: 0xf0c040 });
  },
  combos: [['Low tide', '1:pinch:M:3 1:pinch:M:3 2:clawclap:M:7:kd'], ['Snap to it', 'f1:pinch:H:4 2:uppercut:M:8:pop'], ['Side order', 'b3:sidekick:M:5 3:lowkick:L:4 4:sweep:L:6:kd'], ['Surf and turf', '2:clawclap:M:5 1:headbutt:H:4 2:overhand:O:7:kd']],
  sp: [{ n: 'Beach ball', t: 'proj', k: 'ball', v: .13, d: 7 }, { n: 'Sidewinder', t: 'scuttle', a: 'clawclap', d: 10 }, { n: 'Claw machine', t: 'grab', a: 'pinch', d: 14 }],
  vars: [{ n: 'Riptide', d: 'Specials hit 15% harder', c: 0x1f7ad0, perk: { special: 1.15 }, sp: { n: 'Wipe out', t: 'wave', k: 'splash', d: 11 } },
    { n: 'Hard shell', d: 'Takes 12% less damage', c: 0x3a8a4a, perk: { def: .88 }, sp: { n: 'No running', t: 'shell', d: 11, p: 'guard' } },
    { n: 'Crabby', d: 'Hits 12% harder, takes 6% more', c: 0xf0b01c, perk: { dmg: 1.12, def: 1.06 }, sp: { n: 'Pinch, pinch, pinch', t: 'flurry', a: 'pinch', hits: 6, d: 13 } }],
  xray: ['In a pinch', [['pinch', 'chest'], ['clawclap', 'chest'], ['clawclap', 'head']]], fin: ['Snip and tidy', 'crab'],
  taunt: ['No running. No diving. No mercy.', 'I only move sideways. Out of my way.'], end: 'Pinchy closed the beach, declared himself king of it, then blew the whistle at the sea.' },

{ id: 'stinkbomb', snout: .55, name: 'Stinkbomb', kind: 'Stuffed skunk', title: 'Mad perfumer', voice: ['snicker', 620], stance: 'skunk', power: 62, hp: 100, spd: 1.12, jump: 1.06,
  body: { torso: .62, tw: .29, td: .26, leg: .54, head: .36, arm: .56, ar: .095, lr: .12, hand: .13, foot: .165, sh: .28, fur: .06 },
  col: { main: 0x34303c, belly: 0x4a4554, paw: 0x2a2732, white: 0xf8f4ee, pad: 0xc89aa8, claw: 0xe8e0d4 }, headShape: [1, .9, .94],
  paint(v, part, c) { return part === 'body' && v.z < -.05 && Math.abs(v.x) < .1 ? c.white : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => Math.abs(v.x) < hr * (.1 + .16 * clamp((v.y - hc) / hr, 0, 1)) && (v.z < hr * .2 || v.y > hc - hr * .05) ? col.white : col.main); b.add('fur', G3.cone(22, 9), 'head', { p: [0, hc - hr * .2, hr * .98], r: [92, 0, 0], s: [hr * .38, hr * .84, hr * .32], c: v => Math.abs(v.x) < hr * .07 && v.y > hc - hr * .2 ? col.white : col.main, f: F * .5 }); b.add('shine', G3.sph(12, 8), 'head', { p: [0, hc - hr * .15, hr * 1.44], s: [.05, .04, .04], c: 0xe07a94 }); H.mouth(-.4, .96, .2);
    H.eyes({ iris: 0x7ad03a, r: .2, pitch: 14, tilt: 26 }); H.ears({ yaw: 46, pitch: 48, len: .2, w: .24, inn: 0xc89aa8, rot: 28, th: .45, sp: { k: .4, d: .6 } });
    for (let i = 0; i < 4; i++) b.add('fur', G3.leaf(), 'head', { p: [(i - 1.5) * .03, hc + hr * .84, hr * (.25 - i * .12)], r: [30 - i * 24, 0, (1.5 - i) * 14], s: [.12, .2, .5], c: col.white, f: F * 1.4 });
    let par = 'hips', p = [0, .1, -S.td * .7]; const R = [.13, .2, .25, .26, .17]; for (let i = 0; i < 4; i++) { const n = 'tail' + i, d = [V3(0, .1, -1), V3(0, .82, -.58), V3(0, 1, .02), V3(0, .8, .6)][i].normalize(), L = .3; b.bone(n, par, p, { dir: d, len: .3, k: .16, d: .82 }); const e = d.clone().multiplyScalar(L); for (let k = 0; k < 4; k++) { const r = lerp(R[i], R[i + 1], k / 4); b.add('fur', G3.sph(20, 14), n, { p: [0, e.y * k / 4, e.z * k / 4], s: [r, r, r], c: v => Math.abs(v.x) < r * .42 ? col.white : col.main, f: F * 1.8 }); } p = [0, e.y, e.z]; par = n; }
    if (H.plain) return; belt(H, AD, 0xd8dee8, 1); band(H, a => S.torso * (.5 + .34 * Math.sin(a)), .085, 0x5a3a20); for (let i = 0; i < 4; i++) { const a = -.75 + i * .5, y = S.torso * (.5 + .34 * Math.sin(a)), q = H.skinAt(a, y, F + .055), up = y > S.torso * .36, yy = y - (up ? S.torso * .36 : 0), B = up ? 'chest' : 'hips'; b.add('shine', G3.cyl(1, 1, 12), B, { p: [q[0], yy, q[2]], s: [.034, .1, .034], c: i % 2 ? shade(A, 1.3) : 0xa8e04a }); b.add('felt', G3.cyl(.8, 1, 10), B, { p: [q[0], yy + .062, q[2]], s: [.022, .036, .022], c: 0xc89a6a }); }
    scarf(H, A); wraps(H, A);
  },
  combos: [['Top note', '1:jab:H:3 2:backfist:H:4 4:tailwhip:M:7:kd'], ['Heart note', 'f3:mulekick:M:5 3:mulekick:M:4 2:uppercut:M:7:pop'], ['Base note', 'b3:lowkick:L:4 4:sweep:L:6:kd'], ['Eau dear', '1:jab:H:3 1:cross:H:3 3:mulekick:M:5 4:spinkick:H:7:kd']],
  sp: [{ n: 'Perfume bomb', t: 'cloud', k: 'perfume', d: 9 }, { n: 'Tail spin', t: 'rush', a: 'tailwhip', d: 9, fx: 'kd' }, { n: 'Gas and go', t: 'evade', k: 'perfume', d: 7 }],
  vars: [{ n: 'Signature scent', d: 'Specials hit 15% harder', c: 0x7a9a1c, perk: { special: 1.15 }, sp: { n: 'Full bouquet', t: 'nova', gas: 1, d: 11 } },
    { n: 'Hit and run', d: 'Walks and dashes 15% faster', c: 0xd04a8a, perk: { spd: 1.15 }, sp: { n: 'Smoke screen', t: 'tele', d: 9, a: 'mulekick' } },
    { n: 'Slow release', d: 'Every hit builds 40% more meter', c: 0xe0801c, perk: { meter: 1.4 }, sp: { n: 'Corked', t: 'trap', k: 'perfume', d: 10 } }],
  xray: ['Common scents', [['mulekick', 'chest'], ['backfist', 'head'], ['tailwhip', 'head']]], fin: ['Gone with the wind', 'musk'],
  taunt: ['Breathe in. I dare you.', 'It is called musk. Look it up.'], end: 'Stinkbomb bottled the smell of victory. It has been banned in nine bedrooms.' },

{ id: 'hoots', snout: .3, name: 'Hoots', kind: 'Stuffed owl', title: 'Ace of the midnight squadron', voice: ['hoot', 300], stance: 'owl', power: 66, hp: 106, spd: 1.02, jump: 1.16, fly: 1,
  body: { torso: .68, tw: .34, td: .32, leg: .36, head: .4, arm: .62, ar: .095, lr: .07, foot: .14, sh: .32, hip: .14, fur: .055 },
  col: { main: 0x8a5e3c, belly: 0xf0dcb8, limb: 0x7a5030, paw: 0x5e3c24, disc: 0xf4e6cc }, wing: 'feather', bareLegs: 0xe8a83a, headShape: [1.1, .92, .94],
  paint(v, part, c) { return part === 'body' && v.z > .02 && Math.abs(v.x) < .25 ? (Math.sin(v.y * 40) > .2 && Math.sin(v.x * 34 + (Math.floor(v.y * 40 / 6.283) % 2) * 3.14) > .45 ? 0xb07a4c : c.belly) : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => { for (const x of [-1, 1]) { const d = Math.hypot(v.x - x * hr * .38, (v.y - hc - hr * .04) * 1.02); if (v.z > hr * .1 && d < hr * .46) return d > hr * .39 ? 0x5e3c24 : col.disc; } return col.main; });
    H.eyes({ iris: 0xf6a81c, r: .28, yaw: 23, pitch: 3, tilt: 16, k: .95 });
    b.add('felt', G3.cone(12, 4), 'head', { p: [0, hc - hr * .2, hr * 1.04], r: [140, 0, 0], s: [.05, .16, .055], c: 0xe8a030 }); b.bone('jaw', 'head', [0, hc - hr * .26, hr * .84]); b.add('felt', G3.cone(10, 2), 'jaw', { p: [0, -.01, .05], r: [120, 0, 0], s: [.034, .08, .025], c: 0xc07a14 });
    H.ears({ yaw: 46, pitch: 52, len: .26, w: .17, inn: 0x5e3c24, rot: 32, th: .5, pt: 1, sp: { k: .35, d: .66 } });
    b.bone('tail', 'hips', [0, .06, -S.td * .9], { dir: V3(0, -.5, -.86).normalize(), len: .36, k: .25, d: .75 }); for (let i = -2; i < 3; i++) b.add('fur', G3.leaf(), 'tail', { r: [-122, i * 14, 0], s: [.15, .38 - Math.abs(i) * .04, .5], c: i % 2 ? 0x5e3c24 : col.main, f: F * .5 });
    for (const n of ['L', 'R']) { for (let i = -1; i < 2; i++) b.add('felt', G3.cone(8, 2), 'shin' + n, { p: [i * .08, -S.leg * .5 - .04, .28], r: [96, i * 16, 0], s: [.034, .17, .034], c: 0x3a2a20 }); b.add('fur', G3.sph(16, 12), 'leg' + n, { p: [0, -.04, 0], s: [.13, .16, .13], c: col.main, f: F }); }
    if (H.plain) return; b.add('felt', G3.sph(34, 18), 'head', { p: [0, hc + hr * .1, -hr * .06], s: [hr * 1.24, hr * 1.08, hr * 1.08], c: 0x6e4228, warp: v => { if (v.y < 0) v.y *= .1; if (v.z > .55) v.z = .55; } }); // flying cap, goggles pushed up
    b.add('felt', G3.tor(.07, 360, 40), 'head', { p: [0, hc + hr * .6, 0], r: [72, 0, 0], s: [hr * .98, hr * .96, hr], c: 0x2a1a12 }); for (const x of [-1, 1]) { const q = [x * hr * .34, hc + hr * .78, hr * .66]; b.add('shine', G3.cyl(1, 1, 22), 'head', { p: q, r: [54, x * 16, 0], s: [hr * .27, .05, hr * .25], c: 0xd8a83a }); b.add('shine', G3.sph(16, 8), 'head', { p: [q[0], q[1] + .02, q[2] + .025], r: [-36, x * 16, 0], s: [hr * .22, hr * .2, .03], c: 0x9ae4f0 }); }
    scarf(H, A); strap(H, 0x5a3420); belt(H, 0x5a3420, 0xd8a83a, 1); const z = H.skinAt(.62, S.torso * .72, F + .05); for (const x of [-1, 1]) b.add('shine', G3.leaf(), 'chest', { p: [z[0], S.torso * .36, z[2]], r: [0, 34, x * 90], s: [.05, .1, .2], c: 0xf0c850 });
  },
  combos: [['Night flight', '1:wingslap:H:3 1:wingslap:H:3 4:talon:H:7:kd'], ['Pellet', 'f1:headbutt:H:4 2:overhand:O:6 2:uppercut:M:7:pop'], ['Wise guy', 'b2:wingslap:M:5 3:frontkick:M:4 4:talon:M:7:kd'], ['Wing and a prayer', '3:frontkick:M:4 1:wingslap:M:3 2:doublepunch:M:7:kd']],
  sp: [{ n: 'Quill volley', t: 'proj', k: 'quill', v: .18, cnt: 3, d: 8 }, { n: 'Silent swoop', t: 'swoop', a: 'talon', d: 11 }, { n: 'Wing gust', t: 'beam', k: 'gust', d: 7, fx: 'push' }],
  vars: [{ n: 'Wing commander', d: 'Hits 10% harder', c: 0xb0282c, perk: { dmg: 1.1 }, sp: { n: 'Barrel roll', t: 'rush', a: 'headbutt', d: 11, fx: 'kd', fly: 1 } },
    { n: 'Night owl', d: 'Specials hit 15% harder', c: 0x34468a, perk: { special: 1.15 }, sp: { n: 'Moonlight raid', t: 'drop', k: 'quill', cnt: 6, d: 13 } },
    { n: 'Updraft', d: 'Jumps 15% higher, moves 8% faster', c: 0x2f8a6a, perk: { jump: 1.15, spd: 1.08 }, sp: { n: 'Thermal', t: 'upper', a: 'talon', d: 12 } }],
  xray: ['Whooo is next', [['wingslap', 'head'], ['talon', 'chest'], ['headbutt', 'head']]], fin: ['Return to sender', 'airlift'],
  taunt: ['You will not hear me coming.', 'Who? You. That is who.'], end: 'Hoots flew one lap of honour, fell asleep on the curtain rail, and is still up there.' },

{ id: 'lint', snout: .1, name: 'Lint', kind: 'Dust bunny', title: 'He lives under there', voice: ['poof', 900], stance: 'dust', power: 52, hp: 96, spd: 1.24, jump: 1.22, secret: true,
  body: { torso: .5, tw: .3, td: .29, leg: .3, head: .4, arm: .4, ar: .075, lr: .1, hand: .12, foot: .14, sh: .25, hip: .14, fur: .13, scale: .84 },
  col: { main: 0xa8a2ac, belly: 0xc4bec6, paw: 0xb8b2bc, pad: 0x8a848e }, headShape: [1.06, .96, 1],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    const fluff = v => { const q = Math.sin(v.x * 14 + v.y * 9) + Math.sin(v.y * 16 + v.z * 11); return q > 1.1 ? 0xccc6d0 : q < -1.2 ? 0x8a8490 : col.main; }; H.skull(fluff);
    // long loose fluff all over, so he is a ball of dust first and a rabbit second; it parts around the face
    const he = H.he, tint = [col.main, 0xccc6d0, 0x948e9c, 0xb8b0c0, 0xdcd6e0], face = d => d.z > 0 && Math.abs(d.x) < .84 && d.y < .46 && d.y > -.52, W = (bone, n, p, s, len, o) => wisps(b, bone, n, p, s, len, tint, o);
    W('head', 2600, [0, hc, 0], [hr * he[0], hr * he[1], hr * he[2]], .25, { skip: face }); W('hips', 2000, [0, S.torso * .43, 0], [S.tw, S.torso * .56, S.td], .23, { w: v => ['chest', sstep(S.torso * .12, S.torso * .5, v.y)], skip: d => d.y > .8 });
    for (const n of ['L', 'R']) { W('arm' + n, 260, [0, -S.arm * .2, 0], [S.ar, S.arm * .3, S.ar], .17); W('fore' + n, 330, [0, -S.arm * .5 - S.hand * .25, .01], [S.hand, S.hand * 1.15, S.hand], .15); W('leg' + n, 240, [0, -S.leg * .25, 0], [S.lr, S.leg * .4, S.lr], .16); W('shin' + n, 380, [0, -S.leg * .5 + S.foot * .1, S.foot * .5], [S.foot * .9, S.foot * .62, S.foot * 1.4], .14, { skip: d => d.y < -.45 }); }
    for (const x of [-1, 1]) { const p = H.at(x * 25, 2, 1.24); b.add('shine', G3.sph(22, 16), 'head', { p, r: [0, x * 18, 0], s: [hr * .28, hr * .35, hr * .2], c: 0x17121c }); b.add('shine', G3.sph(10, 8), 'head', { p: [p[0] + .026, p[1] + hr * .13, p[2] + hr * .17], s: [.04, .046, .02], c: 0xffffff }); b.add('shine', G3.sph(8, 6), 'head', { p: [p[0] - .03, p[1] - hr * .13, p[2] + hr * .17], s: .019, c: 0xd8c8f0 }); b.add('felt', G3.sph(10, 8), 'head', { p: H.at(x * 46, -22, 1.34), s: [.045, .03, .02], r: [0, x * 40, 0], c: 0xf0a0b0 }); }
    b.add('felt', G3.sph(12, 8), 'head', { p: [0, hc - hr * .22, hr * 1.36], s: [.046, .034, .03], c: 0xf08aa0 }); H.mouth(-.42, 1.27, .12);
    for (const [n, x] of [['L', 1], ['R', -1]]) { const p = H.at(x * 24, 62, .95); b.bone('ear' + n, 'head', p, { dir: V3(x * .26, .97, -.05).normalize(), len: .44, k: .12, d: .84, g: x > 0 ? .012 : .002 }); for (let i = 0; i < 6; i++) b.add('fur', G3.sph(14, 10), 'ear' + n, { p: [x * i * .021, i * .075, 0], s: [.075 + Math.sin(i / 5 * 3.14) * .025, .07, .05], c: fluff, f: F * .8 }); W('ear' + n, 700, [x * .055, .2, 0], [.085, .27, .055], .11, { skip: d => d.z > .3 && Math.abs(d.x) < .75 && d.y < .8 }); b.add('felt', G3.leaf(), 'ear' + n, { p: [x * .01, .05, .1], r: [0, 0, -x * 15], s: [.1, .36, .2], c: 0xe8b0bc }); }
    b.add('fur', G3.sph(14, 10), 'hips', { p: [0, .08, -S.td - .05], s: .1, c: 0xccc6d0, f: F * 1.2 });
    // everything he has picked up under there
    b.add('shine', G3.cyl(1, 1, 18), 'chest', { p: [-.2, S.torso * .3, S.td * .92 + .07], r: [80, -24, 0], s: [.062, .02, .062], c: A }); for (const q of [-1, 1]) b.add('shine', G3.sph(6, 5), 'chest', { p: [-.2 + q * .016, S.torso * .3, S.td * .92 + .092], s: .009, c: 0x2a1a20 });
    b.add('shine', G3.cyl(1, 1, 20), 'hips', { p: [.2, .1, S.td * .86 + .07], r: [78, 26, 0], s: [.055, .014, .055], c: 0xd8a03a }); b.add('felt', G3.tor(.07, 250, 22), 'head', { p: [hr * .5, hc + hr * .72, hr * .5], r: [40, 30, 20], s: .09, c: A }); b.add('felt', G3.tor(.08, 300, 22), 'chest', { p: [.16, S.torso * .36, S.td * .7 + .12], r: [10, 20, 60], s: .07, c: 0x3a7ac8 });
    if (!H.plain) { b.add('felt', G3.tor(.24, 360, 26), 'chest', { p: [0, S.torso * .52, 0], r: [92, 0, 0], s: [.26, .25, .2], c: A }); b.bone('scarfA', 'chest', [.1, S.torso * .5, -.24], { dir: V3(.15, -.55, -.8).normalize(), len: .5, k: .035, d: .92, g: .002 }); b.add('felt', G3.box(), 'scarfA', { p: [.05, -.14, -.2], r: [55, 10, 0], s: [.1, .44, .02], c: A }); }
  },
  combos: [['Fluff and nonsense', '1:jab:H:2 1:jab:H:2 1:cross:H:3 4:bodybop:M:7:kd'], ['Static cling', 'f2:headbutt:M:4 2:uppercut:M:7:pop'], ['Under the rug', 'b3:lowkick:L:4 3:lowkick:L:3 4:sweep:L:6:kd'], ['Spring cleaning', '3:sidekick:M:4 4:bodybop:M:5 4:bodybop:M:7:kd']],
  sp: [{ n: 'Hairball', t: 'proj', k: 'dustball', v: .14, d: 6, fx: 'slow' }, { n: 'Tumble dry', t: 'shellspin', p: 'ball', d: 10 }, { n: 'Poof', t: 'tele', d: 8, a: 'bodybop', dust: 1 }],
  vars: [{ n: 'Static', d: 'Specials hit 15% harder', c: 0x4aa8f0, perk: { special: 1.15 }, sp: { n: 'Static shock', t: 'nova', zap: 1, d: 11 } },
    { n: 'Under the bed', d: 'Walks and dashes 15% faster', c: 0xb04ad0, perk: { spd: 1.15 }, sp: { n: 'Here come the cousins', t: 'proj', k: 'dustbun', v: .12, cnt: 3, low: 1, run: 1, d: 10 } },
    { n: 'Allergen', d: 'Heals a little on every landed special', c: 0xf0a030, perk: { leech: 2.5 }, sp: { n: 'Big sneeze', t: 'beam', k: 'sneeze', d: 9 } }],
  xray: ['Lint trap', [['bodybop', 'chest'], ['headbutt', 'head'], ['bodybop', 'head']]], fin: ['Swept away', 'dust'],
  taunt: ['...boo.', 'You dropped a coin in 1998. I kept it.'], end: 'Lint took the trophy home, under the bed, next to eleven socks and a very old biscuit.' }
);
