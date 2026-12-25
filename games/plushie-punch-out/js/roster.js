'use strict';
/* The cast. To change a fighter, edit its entry here.
   combos: "button:animation:height:damage[:effect]" steps. Height H high, M mid, L low, O overhead.
           Effect kd knockdown, pop launcher, st stagger. A first button can carry f or b (hold forward or back).
   sp:     the three base specials, in order: Special, forward+Special, down+Special.
   vars:   the three variations, each with a perk and its own back+Special.                       */
const ROSTER = [
{ id: 'rabbit', snout: 0.15, name: 'Hopscotch', kind: 'Stuffed rabbit', title: 'Last of the burrow monks', voice: ['squeak', 720, 'rabbit'], stance: 'kungfu', hp: 96, spd: 1.16, jump: 1.14,
  body: { torso: .62, tw: .28, td: .25, leg: .6, head: .36, arm: .58, ar: .1, lr: .12, foot: .17, sh: .27 },
  col: { main: 0xd9cfc4, belly: 0xfbf3e8, paw: 0xf3e9dd, inn: 0xe59a9d, pad: 0xe59a9d },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => v.z > hr * .45 && v.y < hc + hr * .1 ? col.belly : col.main); H.muzzle({ s: [.42, .28, .3], y: -.24, z: .74, nose: 0xd96a78, ns: [.1, .07, .07] });
    for (const x of [-1, 1]) b.add('shine', G3.box(), 'head', { p: [x * .024, hc - hr * .5, hr * 1.02], s: [.042, .085, .02], c: 0xfffdf5 });
    H.eyes({ iris: 0xb3202c, r: .2 });
    H.ears({ yaw: 26, pitch: 66, len: .62, w: .2, inn: col.inn, rot: 14, th: .35, sp: { k: .1, d: .86, g: .004 } });
    b.add('fur', G3.sph(14, 10), 'hips', { p: [0, .06, -S.td - .06], s: .11, c: 0xffffff, f: F * 1.6 });
    scarf(H, A); wraps(H, A); belt(H, AD, A);
  },
  combos: [['Thumper', '1:jab:H:3 1:cross:H:3 2:hook:M:5:st'], ['Warren rush', 'f3:frontkick:M:5 4:roundhouse:H:5 3:spinkick:M:7:kd'], ['Carrot top', 'b2:backfist:M:5 1:jab:H:3 4:axekick:O:8:pop'], ['Quick like a bunny', '3:lowkick:L:4 3:lowkick:L:3 4:sidekick:M:6 4:spinkick:H:7:kd']],
  sp: [{ n: 'Carrot kunai', t: 'proj', k: 'carrot', v: .15, d: 7 }, { n: 'Moonsault stomp', t: 'stomp', d: 9 }, { n: 'Burrow', t: 'tele', dig: 1, d: 8, a: 'uppercut' }],
  vars: [{ n: 'Lucky foot', d: 'Every hit builds 40% more meter', c: 0xb3202c, perk: { meter: 1.4 }, sp: { n: 'Hundred hops', t: 'flurry', a: 'sidekick', hits: 6, d: 11 } },
    { n: 'Carrot cache', d: 'Specials hit 15% harder', c: 0xd9691e, perk: { special: 1.15 }, sp: { n: 'Carrot storm', t: 'drop', k: 'carrot', cnt: 4, d: 10 } },
    { n: 'Dust bunny', d: 'Walks and dashes 15% faster', c: 0x4a5f8c, perk: { spd: 1.15 }, sp: { n: 'Dust decoy', t: 'parry', d: 10 } }],
  xray: ['Hare trigger', [['sidekick', 'chest'], ['axekick', 'head'], ['spinkick', 'head']]], fin: ['Harebreaker', 'headkick'],
  taunt: ['I have buried better toys than you.', 'My feet are lucky. Yours are not.'], end: 'Hopscotch hung the champion’s ribbon in the burrow, then hid it from himself so he could win it again.' },

{ id: 'bear', snout: 0.2, name: 'Grizzle', kind: 'Stuffed bear', title: 'Warlord of the toy chest', voice: ['roar', 95, 'bear'], stance: 'heavy', hp: 112, spd: .86, jump: .92,
  body: { torso: .74, tw: .42, td: .38, leg: .5, head: .42, arm: .6, ar: .15, lr: .18, hand: .19, foot: .2, sh: .38, hip: .2, fur: .065, scale: 1.08 },
  col: { main: 0x7a4824, belly: 0xc08a52, paw: 0x643818, claw: 0x2a1a12, pad: 0xd9a878 },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(); H.muzzle({ c: 0xcf9d66, s: [.44, .34, .42] }); H.eyes({ iris: 0x8a4b0c, r: .17 });
    H.ears({ yaw: 48, pitch: 48, len: .24, w: .3, inn: 0xcf9d66, rot: 34, th: .5, sp: { k: .4, d: .6 } });
    H.teeth(2, hc - hr * .36, hr * 1.12, .07, .07);
    for (let i = 0; i < 5; i++) b.add('felt', G3.sph(6, 5), 'head', { p: H.at(-20 - i * 3, 38 - i * 9, 1.07), s: [.045, .009, .02], r: [0, -20, 30], c: 0xd8b08a });
    spikes(H, A); belt(H, AD, 0xb9bec7, 1); strap(H, AD);
    b.add('fur', G3.sph(12, 8), 'hips', { p: [0, .1, -S.td - .03], s: .09, c: col.main, f: F });
  },
  combos: [['Paw patrolman', '1:hook:M:5 2:overhand:O:7:st'], ['Den closer', 'f2:doublepunch:M:7 1:headbutt:H:5 2:uppercut:M:8:pop'], ['Rug maker', 'b3:kneestrike:M:6 4:stomp:O:8:kd'], ['Hibernation', '2:cross:H:5 1:hook:H:4 2:doublepunch:M:7 4:bellybump:M:8:kd']],
  sp: [{ n: 'Honey glob', t: 'proj', k: 'honey', v: .1, arc: 1, d: 6, fx: 'slow' }, { n: 'Bear charge', t: 'rush', a: 'bellybump', armor: 2, d: 11, fx: 'kd' }, { n: 'Bear hug', t: 'grab', d: 14 }],
  vars: [{ n: 'Iron stitched', d: 'Takes 12% less damage', c: 0x6b7078, perk: { def: .88 }, sp: { n: 'Den quake', t: 'wave', k: 'crack', d: 9 } },
    { n: 'Honey drunk', d: 'Heals a little on every landed special', c: 0xd99a1c, perk: { leech: 2.5 }, sp: { n: 'Honey pot', t: 'buff', heal: 12 } },
    { n: 'Rabid', d: 'Hits 12% harder, takes 6% more', c: 0xa01820, perk: { dmg: 1.12, def: 1.06 }, sp: { n: 'Mauling', t: 'flurry', a: 'hook', hits: 4, d: 13 } }],
  xray: ['Unbearable', [['headbutt', 'head'], ['doublepunch', 'chest'], ['overhand', 'head']]], fin: ['Group hug', 'hug'],
  taunt: ['Come here. You look like you need a hug.', 'I hibernated through scarier fights.'], end: 'Grizzle retired to the top shelf. No one has asked for it back.' },

{ id: 'chicken', snout: 0.4, name: 'General Cluck', kind: 'Stuffed chicken', title: 'Supreme commander, coop 7', voice: ['cluck', 520, 'chicken'], stance: 'boxer', hp: 97, spd: 1.06, jump: 1.22,
  body: { torso: .7, tw: .37, td: .37, leg: .5, head: .29, arm: .54, ar: .1, lr: .055, foot: .14, sh: .35, hip: .14, fur: .055 },
  col: { main: 0xf6efe0, belly: 0xfffaf0, limb: 0xeadfc8, paw: 0xe2d3b4 }, wing: 'feather', bareLegs: 0xe58a1a,
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(); b.add('fur', G3.sph(20, 14), 'chest', { p: [0, S.torso * .55, 0], s: [.2, .16, .19], c: col.main, f: F });
    b.add('felt', G3.cone(14, 3), 'head', { p: [0, hc - hr * .02, hr * 1.3], r: [90, 0, 0], s: [.1, .26, .08], c: 0xf0a020 });
    b.bone('jaw', 'head', [0, hc - hr * .2, hr * .8]); b.add('felt', G3.cone(12, 2), 'jaw', { p: [0, -.02, .1], r: [98, 0, 0], s: [.075, .18, .04], c: 0xd07a10 });
    H.eyes({ iris: 0xe0a010, r: .24, yaw: 36, pitch: 16 });
    for (const x of [-1, 1]) b.add('felt', G3.sph(12, 10), 'head', { p: [x * .045, hc - hr * .75, hr * .88], s: [.045, .1, .04], c: 0xc8182a });
    for (let i = 0; i < 4; i++) b.add('felt', G3.sph(14, 10), 'head', { p: [0, hc + hr * (1.02 - Math.abs(i - 1.4) * .1), hr * (.55 - i * .4)], s: [.04, .12, .085], c: 0xd21a2e });
    if (!H.plain) { for (const x of [1, -1]) { b.add('shine', G3.cap(), 'chest', { p: [x * S.sh, S.torso * .43, 0], r: [0, 0, -x * 18], s: [.17, .08, .16], c: 0xd8b04a }); for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI; b.add('felt', G3.cyl(1, .8, 6), 'chest', { p: [x * (S.sh + Math.sin(a) * .15), S.torso * .39, Math.cos(a) * .15], s: [.014, .1, .014], c: 0xe6c665 }); } } }
    b.bone('tail', 'hips', [0, .16, -S.td * .9], { dir: V3(0, .75, -.66), len: .4, k: .25, d: .75 });
    for (let i = -2; i < 3; i++) b.add('fur', G3.leaf(), 'tail', { r: [-42, i * 24, 0], s: [.2, .46 - Math.abs(i) * .06, .5], c: i % 2 ? A : col.main, f: F * .6 });
    for (const n of ['L', 'R']) for (let i = -1; i < 2; i++) b.add('felt', G3.cone(8, 2), 'shin' + n, { p: [i * .09, -S.leg * .5 - .04, .33], r: [90, i * 18, 0], s: [.035, .2, .035], c: 0xe58a1a });
    strap(H, AD); belt(H, AD, 0xd8b04a, 1); if (!H.plain) { for (let i = 0; i < 3; i++) b.add('shine', G3.cyl(1, 1, 12), 'chest', { p: [.13 + (i % 2) * .05, S.torso * (.36 - i * .11), S.td * .92 + F], r: [90, 0, 0], s: [.032, .02, .032], c: [0xd8b04a, 0xd9dee6, 0xc8182a][i] }); }
  },
  combos: [['Peck order', '1:headbutt:H:3 1:headbutt:H:3 1:headbutt:H:3 2:backfist:M:6:kd'], ['Coop coup', 'f4:sidekick:M:5 3:roundhouse:H:4 4:spinkick:M:7:kd'], ['Fowl play', 'b1:hook:M:4 2:uppercut:M:8:pop'], ['Drumsticks', '3:kneestrike:M:4 4:frontkick:M:4 3:lowkick:L:4 4:axekick:O:8:kd']],
  sp: [{ n: 'Egg grenade', t: 'proj', k: 'egg', v: .13, arc: 1, d: 9, fx: 'boom' }, { n: 'Talon rake', t: 'stomp', d: 9, multi: 1 }, { n: 'Nest egg', t: 'trap', k: 'egg', d: 10 }],
  vars: [{ n: 'Free range', d: 'Jumps 15% higher, moves 8% faster', c: 0x2f6a3a, perk: { jump: 1.15, spd: 1.08 }, sp: { n: 'Featherstorm', t: 'beam', k: 'feather', d: 9 } },
    { n: 'Cage fighter', d: 'Hits 10% harder up close', c: 0x9a1c2a, perk: { dmg: 1.1 }, sp: { n: 'Drill peck', t: 'flurry', a: 'headbutt', hits: 7, d: 12 } },
    { n: 'Air strike', d: 'Specials hit 15% harder', c: 0x3b4a6b, perk: { special: 1.15 }, sp: { n: 'Egg barrage', t: 'drop', k: 'egg', cnt: 5, d: 12, fx: 'boom' } }],
  xray: ['Pecking order', [['headbutt', 'head'], ['kneestrike', 'chest'], ['spinkick', 'head']]], fin: ['Over easy', 'egg'],
  taunt: ['Why did I cross the road? To get to you.', 'Fall in line or fall apart.'], end: 'General Cluck declared the coop a sovereign nation. The fox was not invited.' },

{ id: 'dino', snout: 0.8, name: 'Stitchasaurus', kind: 'Stuffed dinosaur', title: 'Tyrant of the bottom bunk', voice: ['roar', 70, 'dino'], stance: 'beast', hp: 110, spd: .92, jump: .95,
  body: { torso: .74, tw: .36, td: .37, leg: .58, head: .38, arm: .5, ar: .105, lr: .185, hand: .14, foot: .21, sh: .32, hip: .2, fur: .035, scale: 1.06 },
  col: { main: 0x3f8f4c, belly: 0xd9d98a, paw: 0x357a41, claw: 0xf5efdc, spike: 0xe2622a, pad: 0x9ac26a },
  paint(v, part, c) { const n = Math.sin(v.y * 21 + Math.sin(v.x * 9) * 1.6 + part.length); return part === 'body' && v.z > .05 && Math.abs(v.x) < .2 ? (Math.sin(v.y * 42) > .75 ? 0xb9b965 : c.belly) : n > .62 && v.z < .12 ? shade(c.main, .5) : c.main; },
  headShape: [.9, .9, .95],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => v.z < 0 && Math.sin(v.y * 24) > .55 ? shade(col.main, .5) : col.main);
    b.add('fur', G3.sph(28, 18), 'head', { p: [0, hc - hr * .02, hr * .95], s: [hr * .68, hr * .4, hr * .85], c: col.main, f: F });
    for (const x of [-1, 1]) b.add('felt', G3.sph(8, 6), 'head', { p: [x * .06, hc + hr * .25, hr * 1.62], s: .022, c: 0x14210f });
    b.bone('jaw', 'head', [0, hc - hr * .3, hr * .3]); b.add('fur', G3.sph(24, 14), 'jaw', { p: [0, -hr * .08, hr * .55], s: [hr * .6, hr * .2, hr * .78], c: col.belly, f: F * .7 });
    b.add('felt', G3.sph(14, 8), 'jaw', { p: [0, hr * .02, hr * .55], s: [hr * .5, hr * .13, hr * .66], c: 0xa3283c });
    H.teeth(7, hc - hr * .33, hr * 1.62, .19, .085); H.teeth(6, hr * .13, hr * 1.18, .17, .075, 1, 'jaw');
    H.eyes({ pos: [.56, .46, .58], r: .2, iris: 0xf0b010, tilt: 24 });
    for (let i = 0; i < 4; i++) b.add('felt', G3.leaf(), 'head', { p: [0, hc + hr * (.86 - i * .34), -hr * (.3 + i * .2)], r: [-30 - i * 25, 90, 0], s: [.2, .22, .5], c: col.spike });
    for (let i = 0; i < 4; i++) b.add('felt', G3.leaf(), i < 2 ? 'chest' : 'hips', { p: [0, i < 2 ? .3 - i * .17 : .16 - (i - 2) * .12, -S.td * (.72 + i * .08)], r: [0, 90, 0], s: [.26, .3, .5], c: col.spike, warp: v => { v.applyAxisAngle(V3(0, 0, 1), 1.2); } });
    bigTail(H, col.main, [.2, .14, .08], { spike: col.spike, stripe: 1 });
    collar(H, AD, A); belt(H, AD, A, 1);
  },
  combos: [['Extinction event', '1:headbutt:H:4 2:hook:M:5 4:tailwhip:M:8:kd'], ['Fossil fuel', 'f1:bite:M:6 1:bite:M:5 2:uppercut:M:8:pop'], ['Tail end', 'b4:tailwhip:L:6 4:tailwhip:M:7:kd'], ['Big footprint', '3:stomp:M:5 3:stomp:O:6 4:kneestrike:M:6:st']],
  sp: [{ n: 'Prehistoric roar', t: 'beam', k: 'roar', d: 8, fx: 'st' }, { n: 'Raptor rush', t: 'rush', a: 'bite', d: 10, fx: 'kd' }, { n: 'Tremor step', t: 'wave', k: 'crack', d: 9 }],
  vars: [{ n: 'Apex', d: 'Hits 10% harder', c: 0xc23a1e, perk: { dmg: 1.1 }, sp: { n: 'Death roll', t: 'grab', a: 'bite', d: 15 } },
    { n: 'Fossilised', d: 'Takes 12% less damage', c: 0x8a7a5c, perk: { def: .88 }, sp: { n: 'Stone hide', t: 'buff', armor: 3 } },
    { n: 'Meteor child', d: 'Specials hit 15% harder', c: 0x6a3ab0, perk: { special: 1.15 }, sp: { n: 'Meteor shower', t: 'drop', k: 'meteor', cnt: 3, d: 13, fx: 'boom' } }],
  xray: ['Jaw dropper', [['bite', 'chest'], ['tailwhip', 'head'], ['stomp', 'head']]], fin: ['Late lunch', 'bite'],
  taunt: ['Sixty five million years of naps. Now I am cranky.', 'My arms are short. Your fight will be shorter.'], end: 'Stitchasaurus ate the trophy, the podium and most of the judge’s table.' },

{ id: 'cow', snout: 0.25, name: 'Mad Moo', kind: 'Stuffed cow', title: 'The unherdable', voice: ['moo', 150, 'cow'], stance: 'heavy', hp: 107, spd: .94, jump: .97,
  body: { torso: .7, tw: .37, td: .33, leg: .56, head: .38, arm: .58, ar: .13, lr: .15, hand: .14, foot: .17, sh: .35, fur: .045, scale: 1.03 },
  col: { main: 0xf8f4ec, belly: 0xf8f4ec, spot: 0x1d191b, paw: 0x2a2022, muz: 0xf0a8a8, pad: 0x3c2e30 },
  paint(v, part, c) { const o = part.length * 3 + part.charCodeAt(part.length - 1); return Math.sin(v.x * 9 + o) + Math.sin(v.y * 8.5 + o * 2.1) + Math.sin(v.z * 9 + o * .7) > .95 ? c.spot : c.main; },
  headShape: [.95, 1, .95],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => v.x > hr * .12 && v.y > hc - hr * .05 || (v.x < -hr * .5 && v.y < hc) ? col.spot : col.main);
    H.muzzle({ c: col.muz, s: [.58, .36, .42], y: -.3, z: .74, nose: null });
    for (const x of [-1, 1]) b.add('felt', G3.sph(10, 8), 'head', { p: [x * hr * .24, hc - hr * .16, hr * 1.17], s: [.032, .042, .02], c: 0x5a2630 });
    b.add('shine', G3.tor(.2), 'head', { p: [0, hc - hr * .36, hr * 1.24], r: [12, 0, 0], s: .062, c: 0xe0b23a });
    H.eyes({ iris: 0x3a7ac8, r: .19, pitch: 16 });
    H.ears({ yaw: 78, pitch: 22, len: .32, w: .2, c: col.spot, inn: col.muz, rot: 98, th: .4 });
    for (const x of [-1, 1]) { b.add('shine', G3.cone(12, 6), 'head', { p: [x * hr * .66, hc + hr * .95, 0], r: [0, 0, -x * 34], s: [.062, .26, .062], c: 0xeadfc6, warp: v => { v.x -= x * (v.y + .5) ** 2 * .9; } }); }
    b.add('fur', G3.sph(14, 10), 'head', { p: [0, hc + hr * .98, hr * .2], s: [.13, .08, .12], c: col.spot, f: F * 2 });
    if (!H.plain) { b.add('felt', G3.tor(.16), 'chest', { p: [0, S.torso * .52, .02], r: [96, 0, 0], s: [.22, .21, .3], c: A }); }
    if (!H.plain) { b.add('shine', G3.cyl(.6, 1, 14), 'chest', { p: [0, S.torso * .37, S.td * .86 + F], s: [.075, .12, .06], c: 0xd8a83a }); b.add('shine', G3.sph(8, 6), 'chest', { p: [0, S.torso * .37 - .07, S.td * .86 + F], s: .026, c: 0x7a5a1a }); }
    b.bone('tail', 'hips', [0, .14, -S.td * .95], { dir: V3(0, -.8, -.6), len: .5, k: .06, d: .9 }); b.add('fur', G3.limb(.48, .03, .024), 'tail', { r: [36, 0, 0], c: col.main, f: F * .4 }); b.add('fur', G3.sph(12, 8), 'tail', { p: [0, -.42, -.3], s: [.06, .1, .06], c: col.spot, f: F * 1.5 });
    belt(H, 0x4a2a18, 0xe0b23a, 1); wraps(H, A);
  },
  combos: [['Cattle prod', '1:jab:H:3 2:cross:H:4 1:hook:M:5:st'], ['Beef with you', 'f2:headbutt:M:6 2:uppercut:M:8:pop'], ['Tip over', 'b3:lowkick:L:5 4:sweep:L:7:kd'], ['Prime cut', '4:roundhouse:H:5 3:kneestrike:M:5 2:overhand:O:7 1:doublepunch:M:7:kd']],
  sp: [{ n: 'Milk jet', t: 'beam', k: 'milk', d: 8, fx: 'push' }, { n: 'Stampede', t: 'rush', a: 'headbutt', armor: 1, d: 11, fx: 'kd' }, { n: 'Cowbell toss', t: 'proj', k: 'bell', v: .13, d: 8, low: 1, fx: 'st' }],
  vars: [{ n: 'Grass fed', d: 'Heals a little on every landed special', c: 0x3a8a3a, perk: { leech: 2.5 }, sp: { n: 'Cud chew', t: 'buff', heal: 12 } },
    { n: 'Bull headed', d: 'Hits 12% harder, 5% slower', c: 0xc01f2a, perk: { dmg: 1.12, spd: .95 }, sp: { n: 'Horn toss', t: 'upper', a: 'headbutt', d: 12 } },
    { n: 'Spilt milk', d: 'Every hit builds 40% more meter', c: 0x4a7ac8, perk: { meter: 1.4 }, sp: { n: 'Milk puddle', t: 'trap', k: 'puddle', d: 8, fx: 'slow' } }],
  xray: ['Steak out', [['headbutt', 'chest'], ['kneestrike', 'head'], ['overhand', 'head']]], fin: ['Rush hour', 'herd'],
  taunt: ['You have herd of me. Good.', 'I was calm once. It was a Tuesday.'], end: 'Mad Moo jumped over the moon, landed on it, and claimed it for the herd.' },

{ id: 'alien', name: 'Zorp', kind: 'Stuffed alien', title: 'Specimen collector, sector 9', voice: ['alien', 380, 'alien'], stance: 'float', hp: 95, spd: 1.02, jump: 1.12,
  body: { torso: .58, tw: .24, td: .22, leg: .58, head: .47, arm: .64, ar: .075, lr: .095, hand: .13, foot: .15, sh: .23, hip: .13, fur: .022 },
  col: { main: 0x7fd34a, belly: 0xa9ec72, limb: 0x7fd34a, paw: 0x6cc03a, pad: 0x4a8f2a }, headShape: [1.02, .92, .92],
  paint(v, part, c) { return part === 'body' ? (Math.abs(v.x) < .02 ? 0x3a3f58 : 0x8b93b8) : part.startsWith('leg') ? 0x8b93b8 : c.main; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => v.y > hc + hr * .62 ? shade(col.main, .72) : col.main);
    for (const x of [-1, 1]) { const p = H.at(x * 29, 0, .92); b.add('shine', G3.sph(24, 18), 'head', { p, r: [0, x * 24, x * 28], s: [hr * .26, hr * .4, hr * .2], c: 0x0b0714 }); b.add('shine', G3.sph(8, 6), 'head', { p: [p[0] + .02, p[1] + hr * .2, p[2] + hr * .19], s: [.03, .038, .02], c: 0xffffff }); b.add('felt', G3.tor(.12), 'head', { p, r: [0, x * 24, x * 28], s: [hr * .28, hr * .42, hr * .3], c: 0x4d9429 }); }
    H.mouth(-.52, .82, .12);
    for (const [n, x] of [['L', 1], ['R', -1]]) { b.bone('ant' + n, 'head', H.at(x * 40, 68, .95), { dir: V3(x * .3, .95, 0).normalize(), len: .42, k: .12, d: .88 }); b.add('felt', G3.cyl(.8, 1, 8), 'ant' + n, { p: [x * .055, .16, 0], r: [0, 0, -x * 18], s: [.016, .34, .016], c: 0x4d9429 }); b.add('shine', G3.sph(14, 10), 'ant' + n, { p: [x * .11, .35, 0], s: .066, c: A }); }
    if (!H.plain) { b.add('shine', G3.tor(.14), 'chest', { p: [0, S.torso * .5, 0], r: [90, 0, 0], s: [.19, .18, .3], c: 0xd5dcf0 }); b.add('shine', G3.sph(18, 12), 'chest', { p: [0, S.torso * .24, S.td * .86], s: [.07, .07, .04], c: A }); b.add('shine', G3.tor(.18), 'chest', { p: [0, S.torso * .24, S.td * .88], s: .085, c: 0xd5dcf0 }); }
    belt(H, 0x2c3048, A, 1); if (!H.plain) { for (const n of ['L', 'R']) b.add('shine', G3.tor(.25), 'fore' + n, { p: [0, -.12, 0], r: [90, 0, 0], s: [.095, .095, .2], c: 0xd5dcf0 }); }
  },
  combos: [['First contact', '1:jab:H:3 2:cross:H:3 3:sidekick:M:6:kd'], ['Probe and prod', 'f1:doublepunch:M:5 1:backfist:H:4 4:spinkick:M:7:kd'], ['Crop circle', '3:lowkick:L:4 4:sweep:L:5:st'], ['Zero gravity', 'b2:overhand:O:6 4:frontkick:M:4 2:uppercut:M:7:pop']],
  sp: [{ n: 'Ray gun', t: 'proj', k: 'laser', v: .2, d: 7 }, { n: 'Warp strike', t: 'tele', d: 8, a: 'backfist' }, { n: 'Tractor beam', t: 'pull', k: 'ufo', d: 6 }],
  vars: [{ n: 'Abductor', d: 'Specials hit 15% harder', c: 0x35e0c0, perk: { special: 1.15 }, sp: { n: 'Saucer slam', t: 'drop', k: 'saucer', cnt: 1, d: 13 } },
    { n: 'Biologist', d: 'Heals a little on every landed special', c: 0xf05ac8, perk: { leech: 2.5 }, sp: { n: 'Goo sample', t: 'proj', k: 'goo', v: .11, arc: 1, d: 6, fx: 'slow' } },
    { n: 'Overclocked', d: 'Every hit builds 40% more meter', c: 0xf0d030, perk: { meter: 1.4 }, sp: { n: 'Pulse nova', t: 'nova', d: 10 } }],
  xray: ['Exploratory surgery', [['jab', 'chest'], ['doublepunch', 'chest'], ['spinkick', 'head']]], fin: ['Abduction', 'ufo'],
  taunt: ['Your insides are... fluffy. Fascinating.', 'I come in pieces. Yours.'], end: 'Zorp filed a report: planet Bedroom, population fluffy, do not approach the cow.' },

{ id: 'fox', snout: 0.7, name: 'Ember', kind: 'Stuffed fox', title: 'Assassin of the yarn clan', voice: ['yip', 460, 'fox'], stance: 'kungfu', hp: 98, spd: 1.1, jump: 1.08,
  body: { torso: .64, tw: .28, td: .25, leg: .6, head: .36, arm: .58, ar: .1, lr: .125, sh: .28, fur: .05 },
  col: { main: 0xe0661c, belly: 0xfff3e2, paw: 0x33201c, limb: 0xd55c18, pad: 0x6a4a40, claw: 0x181012 }, headShape: [1.02, .88, .9],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => v.y < hc - hr * .12 && Math.abs(v.x) > hr * .1 ? col.belly : col.main);
    b.add('fur', G3.cone(24, 10), 'head', { p: [0, hc - hr * .2, hr * 1.02], r: [90, 0, 0], s: [hr * .46, hr * 1.1, hr * .38], c: v => v.y > hc - hr * .1 ? col.main : col.belly, f: F * .5 });
    b.add('shine', G3.sph(12, 8), 'head', { p: [0, hc - hr * .16, hr * 1.6], s: [.05, .04, .04], c: 0x120a0c });
    if (!H.plain) { b.add('felt', G3.sph(30, 16), 'head', { p: [0, hc - hr * .34, hr * .3], s: [hr * .88, hr * .42, hr * 1.0], c: A }); b.add('felt', G3.cone(20, 6), 'head', { p: [0, hc - hr * .32, hr * 1.0], r: [90, 0, 0], s: [hr * .52, hr * 1.0, hr * .36], c: A }); }
    H.eyes({ iris: 0xf2c418, r: .19, pitch: 16, tilt: 26 });
    H.ears({ yaw: 40, pitch: 54, len: .36, w: .3, inn: 0x3a2320, rot: 20, th: .35, pt: 1, sp: { k: .3, d: .7 } });
    bigTail(H, col.main, [.12, .19, .13], { tip: 0xfff3e2, up: 1, f: F * 1.7 });
    belt(H, A, AD); tabard(H, A, AD); wraps(H, AD); strap(H, AD);
    if (!H.plain) { b.add('shine', G3.cyl(1, 1, 12), 'hips', { p: [S.tw * .95, .08, .06], r: [0, 0, 90], s: [.08, .06, .08], c: 0xd8323a }); }
  },
  combos: [['Spitfire', '1:jab:H:3 2:hook:H:4 4:roundhouse:M:6:kd'], ['Loose thread', 'f3:sidekick:M:5 3:sidekick:H:4 2:uppercut:M:7:pop'], ['Den mother', 'b1:backfist:H:4 1:cross:M:4 4:sweep:L:6:kd'], ['Fox trot', '3:lowkick:L:4 4:axekick:O:6 4:spinkick:M:7:kd']],
  sp: [{ n: 'Yarn hook', t: 'pull', k: 'yarn', d: 6, say: 'Get knitted!' }, { n: 'Flame dash', t: 'rush', a: 'sidekick', d: 9, fx: 'burn', fire: 1 }, { n: 'Smoke step', t: 'tele', d: 8, a: 'cross' }],
  vars: [{ n: 'Wildfire', d: 'Specials hit 15% harder', c: 0xe8a01a, perk: { special: 1.15 }, sp: { n: 'Hearth pillar', t: 'drop', k: 'fire', cnt: 1, rise: 1, d: 11, fx: 'burn' } },
    { n: 'Weaver', d: 'Every hit builds 40% more meter', c: 0xc2203a, perk: { meter: 1.4 }, sp: { n: 'Yarn snare', t: 'trap', k: 'yarnball', d: 7, fx: 'st' } },
    { n: 'Nine tails', d: 'Hits 10% harder', c: 0x7a2ab0, perk: { dmg: 1.1 }, sp: { n: 'Nine cuts', t: 'flurry', a: 'hook', hits: 9, d: 12 } }],
  xray: ['Hot stitch', [['uppercut', 'head'], ['sidekick', 'chest'], ['axekick', 'head']]], fin: ['Unravelled', 'unravel'],
  taunt: ['Every toy has one loose thread.', 'Hold still. This will only itch.'], end: 'Ember found the thread that holds the world together, and very politely left it alone.' },

{ id: 'penguin', snout: 0.3, name: 'Frostwaddle', kind: 'Stuffed penguin', title: 'Grandmaster of the ice box', voice: ['honk', 300, 'penguin'], stance: 'boxer', hp: 102, spd: 1, jump: .98,
  body: { torso: .78, tw: .38, td: .34, leg: .36, head: .35, arm: .58, ar: .1, lr: .12, foot: .17, sh: .34, hip: .18, fur: .035 },
  col: { main: 0x1e2636, belly: 0xf8fbff, limb: 0x1e2636, paw: 0x1e2636 }, wing: 'flipper', bareLegs: 0xf09a20,
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => { const s = Math.abs(v.x) - hr * .42; return v.z > hr * .15 && (s ** 2 + (v.y - hc + hr * .05) ** 2 < (hr * .46) ** 2) ? col.belly : col.main; });
    b.add('felt', G3.cone(16, 3), 'head', { p: [0, hc - hr * .12, hr * 1.18], r: [92, 0, 0], s: [.09, .24, .06], c: 0xf0a020 }); b.bone('jaw', 'head', [0, hc - hr * .24, hr * .8]); b.add('felt', G3.cone(12, 2), 'jaw', { p: [0, 0, .09], r: [96, 0, 0], s: [.07, .17, .035], c: 0xd07a10 });
    H.eyes({ iris: 0x3ab8f0, r: .19, pitch: 14 });
    for (let i = 0; i < 5; i++) b.add('shine', G3.cone(5, 1), 'head', { p: [(i - 2) * .06, hc + hr * (1.02 - Math.abs(i - 2) * .07), .02], r: [0, 0, (2 - i) * 14], s: [.04, .2 - Math.abs(i - 2) * .035, .04], c: 0xaee6ff });
    scarf(H, A); belt(H, AD, A); tabard(H, A, AD);
    if (!H.plain) { for (const x of [1, -1]) for (let i = 0; i < 3; i++) b.add('shine', G3.cone(5, 1), 'chest', { p: [x * (S.sh + .03 + i * .015), S.torso * .46 + .03, (i - 1) * .09], r: [0, 0, -x * (30 + i * 8)], s: [.045, .2 - Math.abs(i - 1) * .04, .045], c: 0xaee6ff }); }
    for (const n of ['L', 'R']) for (let i = -1; i < 2; i++) b.add('felt', G3.sph(10, 6), 'shin' + n, { p: [i * .08, -S.leg * .5 - .04, .3], s: [.05, .035, .1], c: 0xf09a20 });
  },
  combos: [['Cold snap', '1:jab:H:3 1:cross:H:3 2:doublepunch:M:6:kd'], ['Black ice', 'b3:lowkick:L:5 4:sweep:L:6:kd'], ['Brain freeze', 'f1:headbutt:H:5 2:uppercut:M:8:pop'], ['Slap shot', '2:backfist:H:4 2:backfist:H:4 1:hook:M:4 2:overhand:O:8:kd']],
  sp: [{ n: 'Ice ball', t: 'proj', k: 'ice', v: .13, d: 4, fx: 'freeze' }, { n: 'Belly slide', t: 'slide', d: 9 }, { n: 'Icicle pop', t: 'wave', k: 'icicle', d: 9 }],
  vars: [{ n: 'Deep freeze', d: 'Specials hit 15% harder', c: 0x2f8fe0, perk: { special: 1.15 }, sp: { n: 'Cold front', t: 'nova', d: 8, fx: 'freeze', ice: 1 } },
    { n: 'Formal wear', d: 'Takes 12% less damage', c: 0xd8dbe4, perk: { def: .88 }, sp: { n: 'Ice sculpture', t: 'parry', d: 9, fx: 'freeze' } },
    { n: 'Waddle king', d: 'Walks and dashes 15% faster', c: 0xe0a828, perk: { spd: 1.15 }, sp: { n: 'Flipper frenzy', t: 'flurry', a: 'backfist', hits: 6, d: 11 } }],
  xray: ['Chill factor', [['doublepunch', 'chest'], ['headbutt', 'head'], ['uppercut', 'head']]], fin: ['Ice cream headache', 'freeze'],
  taunt: ['You will want a jacket.', 'I walk funny. You will not walk.'], end: 'Frostwaddle froze the finals in place and slid home before the applause started.' },

{ id: 'shark', snout: 1.1, name: 'Chompers', kind: 'Stuffed shark', title: 'Terror of the bathtub', voice: ['roar', 120, 'shark'], stance: 'beast', hp: 106, spd: .98, jump: 1,
  body: { torso: .72, tw: .35, td: .34, leg: .5, head: .4, arm: .56, ar: .12, lr: .15, hand: .15, foot: .18, sh: .33, fur: .025 },
  col: { main: 0x5f7f9a, belly: 0xf1f5f7, paw: 0x4f6d86, claw: 0xf5efe0, pad: 0x9ab4c6 }, headShape: [.95, .92, 1],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => v.y < hc - hr * .15 && v.z > -hr * .3 ? col.belly : col.main);
    b.add('fur', G3.cone(28, 10), 'head', { p: [0, hc + hr * .12, hr * 1.02], r: [94, 0, 0], s: [hr * .74, hr * 1.25, hr * .5], c: v => v.y < hc + hr * .04 ? col.belly : col.main, f: F });
    b.bone('jaw', 'head', [0, hc - hr * .32, hr * .3]); b.add('fur', G3.sph(24, 14), 'jaw', { p: [0, -hr * .1, hr * .5], s: [hr * .62, hr * .22, hr * .62], c: col.belly, f: F });
    b.add('felt', G3.sph(16, 8), 'jaw', { p: [0, hr * .03, hr * .48], s: [hr * .53, hr * .14, hr * .52], c: 0xb02840 });
    H.teeth(9, hc - hr * .24, hr * 1.12, .24, .1); H.teeth(8, hr * .12, hr * 1.0, .2, .09, 1, 'jaw'); H.teeth(7, hc - hr * .24, hr * .98, .2, .08);
    H.eyes({ pos: [.7, .3, .55], r: .17, iris: 0x1c2a38, white: 0xe8eef2, tilt: 28 });
    for (const x of [-1, 1]) for (let i = 0; i < 3; i++) b.add('felt', G3.box(), 'head', { p: [x * hr * .93, hc - hr * .05, -hr * (.05 + i * .17)], r: [0, 0, x * 8], s: [.02, .15, .018], c: 0x33485a });
    b.add('fur', G3.leaf(), 'chest', { p: [0, S.torso * .1, -S.td * .5], r: [-38, 90, 0], s: [.5, .62, .8], c: col.main, f: F });
    b.add('fur', G3.leaf(), 'head', { p: [0, hc + hr * .7, -hr * .1], r: [0, 90, 0], s: [.34, .36, .7], c: col.main, f: F, warp: v => { v.x -= v.y * .35; } });
    b.bone('tail', 'hips', [0, .05, -S.td * .8], { dir: V3(0, -.15, -1).normalize(), len: .5, k: .14, d: .85 }); b.add('fur', G3.cone(18, 6), 'tail', { p: [0, 0, -.24], r: [-90, 0, 0], s: [.16, .56, .14], c: col.main, f: F });
    for (const y of [1, -1]) b.add('fur', G3.leaf(), 'tail', { p: [0, 0, -.44], r: [y > 0 ? -35 : -140, 90, 0], s: [.2, y > 0 ? .4 : .28, .5], c: col.main, f: F });
    belt(H, 0x3a2416, 0xd8b04a, 1); strap(H, A); collar(H, 0x3a2416, A);
  },
  combos: [['Chum bucket', '1:hook:H:4 2:hook:H:4 1:bite:M:7:st'], ['Undertow', 'b4:sweep:L:5 2:uppercut:M:8:pop'], ['Feeding frenzy', 'f1:bite:M:5 1:bite:M:4 1:bite:M:4 2:doublepunch:M:7:kd'], ['Fin and done', '3:frontkick:M:4 4:tailwhip:M:7:kd']],
  sp: [{ n: 'Bubble burst', t: 'proj', k: 'bubble', v: .09, d: 8 }, { n: 'Torpedo', t: 'rush', a: 'bite', d: 10, fx: 'kd', fly: 1 }, { n: 'Carpet shark', t: 'tele', dig: 1, fin: 1, d: 10, a: 'bite' }],
  vars: [{ n: 'Great white', d: 'Hits 10% harder', c: 0xc8202c, perk: { dmg: 1.1 }, sp: { n: 'Shake and tear', t: 'grab', a: 'bite', d: 15 } },
    { n: 'Loan shark', d: 'Heals a little on every landed special', c: 0x2f8a5a, perk: { leech: 2.5 }, sp: { n: 'Collect interest', t: 'flurry', a: 'hook', hits: 5, d: 11 } },
    { n: 'Bath bomb', d: 'Specials hit 15% harder', c: 0xe05ab0, perk: { special: 1.15 }, sp: { n: 'Tidal toss', t: 'wave', k: 'splash', d: 10 } }],
  xray: ['Bite radius', [['bite', 'chest'], ['headbutt', 'head'], ['tailwhip', 'head']]], fin: ['Low tide', 'shark'],
  taunt: ['The bath is full. So was the last guy.', 'Dun dun. Dun dun.'], end: 'Chompers got a bigger boat, then ate the boat.' },

{ id: 'unicorn', snout: 0.3, name: 'Sparklehoof', kind: 'Stuffed unicorn', title: 'Princess of pain', voice: ['neigh', 420, 'unicorn'], stance: 'kungfu', hp: 98, spd: 1.08, jump: 1.12,
  body: { torso: .64, tw: .3, td: .27, leg: .62, head: .36, arm: .58, ar: .1, lr: .125, hand: .13, foot: .16, sh: .29, fur: .04 },
  col: { main: 0xfbeef6, belly: 0xffffff, paw: 0xc58ad8, pad: 0x8a52a8 }, headShape: [.9, 1, .95],
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H, R = [0xff4f7d, 0xff9a3c, 0xffe14d, 0x57d96a, 0x3fb4f5, 0x9a62f0];
    H.skull(); H.muzzle({ c: 0xf7c9de, s: [.46, .38, .56], y: -.26, z: .72, nose: null }); for (const x of [-1, 1]) b.add('felt', G3.sph(8, 6), 'head', { p: [x * hr * .18, hc - hr * .12, hr * 1.24], s: .022, c: 0x9a4a72 });
    for (let i = 0; i < 8; i++) b.add('shine', G3.cyl(.82, 1, 14), 'head', { p: [0, hc + hr * (.95 + i * .115), hr * (.42 + i * .045)], r: [21, i * 40, i % 2 ? 4 : -4], s: [.062 * (1 - i * .115), .05, .062 * (1 - i * .115)], c: i % 2 ? 0xffd35a : 0xf0a838 });
    H.eyes({ iris: 0xb03af0, r: .21, pitch: 12, tilt: 18 });
    H.ears({ yaw: 46, pitch: 58, len: .27, w: .2, inn: 0xf7a8c8, rot: 22, pt: 1, sp: { k: .3, d: .7 } });
    for (let i = 0; i < 9; i++) { const a = 58 + i * 17, p = a * D2R; b.add('fur', G3.sph(14, 10), 'head', { p: [Math.sin(i * 2) * .025, hc + Math.sin(p) * hr * 1.03, Math.cos(p) * hr * 1.0], s: [.085, .1, .1], c: R[i % 6], f: F * 2 }); }
    b.bone('tail', 'hips', [0, .16, -S.td * .9], { dir: V3(0, -.6, -.8).normalize(), len: .55, k: .07, d: .9 }); for (let i = 0; i < 6; i++) b.add('fur', G3.limb(.5, .05, .025, .035), 'tail', { p: [(i - 2.5) * .034, 0, 0], r: [48 + (i % 3) * 5, 0, (i - 2.5) * 5], c: R[i], f: F });
    spikes(H, A, 1); belt(H, 0x2a1a30, 0xffd35a, 1); wraps(H, 0x2a1a30); collar(H, 0x2a1a30, 0xffd35a);
  },
  combos: [['Friendship is over', '1:jab:H:3 1:jab:H:3 4:spinkick:H:6:kd'], ['Dressage', 'f4:frontkick:M:4 3:sidekick:M:4 4:axekick:O:7:kd'], ['Point taken', 'b1:headbutt:M:6 2:uppercut:M:8:pop'], ['Pony up', '3:lowkick:L:4 3:roundhouse:H:4 2:backfist:M:6:st']],
  sp: [{ n: 'Rainbow bolt', t: 'proj', k: 'star', v: .16, d: 7 }, { n: 'Horn drill', t: 'rush', a: 'headbutt', d: 10, fx: 'kd', fly: 1 }, { n: 'Shooting star', t: 'upper', a: 'uppercut', d: 10 }],
  vars: [{ n: 'Glitter bomb', d: 'Specials hit 15% harder', c: 0xff4f9a, perk: { special: 1.15 }, sp: { n: 'Glitter mine', t: 'trap', k: 'star', d: 10 } },
    { n: 'Nightmare', d: 'Hits 10% harder', c: 0x5a1a8a, perk: { dmg: 1.1 }, sp: { n: 'Double rainbow', t: 'beam', k: 'rainbow', d: 11 } },
    { n: 'Pure heart', d: 'Heals a little on every landed special', c: 0x3fb4f5, perk: { leech: 2.5 }, sp: { n: 'Wish', t: 'buff', heal: 12 } }],
  xray: ['Point made', [['kneestrike', 'chest'], ['headbutt', 'chest'], ['axekick', 'head']]], fin: ['Taste it', 'rainbow'],
  taunt: ['I believe in magic. And uppercuts.', 'This horn is not for hugging.'], end: 'Sparklehoof granted herself one wish. It was another tournament.' },

{ id: 'elephant', snout: 0.45, name: 'Trunkston', kind: 'Stuffed elephant', title: 'The maharajah of maul', voice: ['trumpet', 240, 'elephant'], stance: 'heavy', hp: 116, spd: .82, jump: .88,
  body: { torso: .74, tw: .43, td: .38, leg: .48, head: .42, arm: .58, ar: .15, lr: .19, hand: .17, foot: .2, sh: .39, hip: .21, fur: .03, scale: 1.09 },
  col: { main: 0x8d93a3, belly: 0xb4b9c6, paw: 0x7f8595, pad: 0xc8a8b0, claw: 0xf0e8da },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(); H.eyes({ iris: 0x7a4a1a, r: .15, yaw: 32, pitch: 8 });
    let par = 'head', p = [0, hc - hr * .15, hr * .86]; for (let i = 0; i < 4; i++) { const n = 'trunk' + i; b.bone(n, par, p, { dir: V3(0, -.93 + i * .1, .36 + i * .1).normalize(), len: .22, k: .22, d: .76 }); b.add('fur', G3.limb(.2, .125 - i * .02, .108 - i * .02), n, { r: [-(20 + i * 7), 0, 0], c: v => Math.sin(v.y * 80) > .6 ? shade(col.main, .6) : col.main, f: v => { const q = (20 + i * 7) * D2R, h = v.y * Math.cos(q) - v.z * Math.sin(q); return h > -.012 || (i < 3 && h < -.19) ? F * .15 : F; }, warp: v => { if (v.y > 0) v.y *= .25; else if (i < 3 && v.y < -.2) v.y = -.2 + (v.y + .2) * .25; } }); p = [0, -.18, .075 + i * .02]; par = n; }
    for (const x of [-1, 1]) b.add('shine', G3.cone(12, 5), 'head', { p: [x * hr * .42, hc - hr * .5, hr * 1.1], r: [122, x * 8, 0], s: [.05, .36, .05], c: 0xf8f0dc, warp: v => { v.z += (v.y + .5) ** 2 * .9; } });
    for (const [n, x] of [['L', 1], ['R', -1]]) { b.bone('ear' + n, 'head', [x * hr * .82, hc + hr * .15, -.02], { dir: V3(x, -.1, -.1).normalize(), len: .4, k: .09, d: .86 }); b.add('fur', G3.sph(22, 14), 'ear' + n, { p: [x * .22, -.03, -.02], r: [0, x * -14, 0], s: [.27, .32, .045], c: col.main, f: F }); b.add('felt', G3.sph(18, 12), 'ear' + n, { p: [x * .22, -.04, .025 + F * .5], r: [0, x * -14, 0], s: [.2, .25, .03], c: 0xd9a0ac }); }
    if (!H.plain) { b.add('felt', G3.sph(24, 12), 'head', { p: [0, hc + hr * .72, -.03], s: [hr * .72, hr * .42, hr * .72], c: A }); b.add('felt', G3.tor(.2), 'head', { p: [0, hc + hr * .62, -.02], r: [84, 0, 0], s: [hr * .74, hr * .74, hr * .6], c: shade(A, 1.35) }); b.add('shine', G3.sph(12, 10), 'head', { p: [0, hc + hr * .72, hr * .74], s: [.055, .07, .035], c: 0xff2f4a }); b.add('shine', G3.leaf(), 'head', { p: [0, hc + hr * .8, hr * .6], s: [.1, .26, .3], c: 0xffd35a }); }
    if (!H.plain) { for (const x of [1, -1]) b.add('shine', G3.cap(), 'chest', { p: [x * S.sh, S.torso * .42, 0], r: [0, 0, -x * 22], s: [.2, .11, .2], c: 0xe0b23a }); }
    belt(H, A, 0xffd35a, 1); tabard(H, A, 0xffd35a); if (!H.plain) { for (const n of ['L', 'R']) b.add('shine', G3.tor(.2), 'fore' + n, { p: [0, -.13, 0], r: [90, 0, 0], s: [.17, .17, .22], c: 0xe0b23a }); }
    b.bone('tail', 'hips', [0, .1, -S.td * .95], { dir: V3(0, -.8, -.6), len: .35, k: .08, d: .88 }); b.add('fur', G3.limb(.32, .028, .02), 'tail', { r: [36, 0, 0], c: col.main, f: F });
  },
  combos: [['Never forget', '1:hook:M:5 1:hook:M:5 2:overhand:O:7:kd'], ['Circus act', 'f2:doublepunch:M:6 2:uppercut:M:9:pop'], ['Trunk show', 'b1:trunkwhip:M:6 1:trunkwhip:M:6:st'], ['Heavy step', '3:stomp:M:5 4:stomp:O:7 3:bellybump:M:7:kd']],
  sp: [{ n: 'Trunk hose', t: 'beam', k: 'water', d: 8, fx: 'push' }, { n: 'Tusk charge', t: 'rush', a: 'headbutt', armor: 2, d: 11, fx: 'kd' }, { n: 'Trunk grab', t: 'pull', k: 'trunk', d: 6, say: 'Come closer!' }],
  vars: [{ n: 'Peanut gallery', d: 'Every hit builds 40% more meter', c: 0xb0301c, perk: { meter: 1.4 }, sp: { n: 'Peanut gun', t: 'proj', k: 'peanut', v: .17, cnt: 3, d: 9 } },
    { n: 'War mount', d: 'Takes 12% less damage', c: 0x2a5aa8, perk: { def: .88 }, sp: { n: 'Thick skin', t: 'buff', armor: 3 } },
    { n: 'Ringmaster', d: 'Hits 10% harder', c: 0x8a2a8a, perk: { dmg: 1.1 }, sp: { n: 'Royal stomp', t: 'wave', k: 'crack', d: 10 } }],
  xray: ['Total recall', [['trunkwhip', 'head'], ['headbutt', 'chest'], ['stomp', 'head']]], fin: ['Stuffing fountain', 'deflate'],
  taunt: ['I remember every toy that owed me a fight.', 'Bow. It saves time.'], end: 'Trunkston never forgot a single opponent, and sends each one a birthday card.' },

{ id: 'boss', snout: 0.2, name: 'The Seamripper', kind: 'Patchwork of the fallen', title: 'Made from everyone who lost', voice: ['roar', 55, 'boss', .95], stance: 'heavy', hp: 125, spd: .96, jump: 1, boss: true,
  body: { torso: .78, tw: .4, td: .35, leg: .62, head: .43, arm: .66, ar: .135, lr: .17, hand: .18, foot: .2, sh: .39, hip: .2, fur: .05, scale: 1.16 },
  col: { main: 0x4a3f55, belly: 0x77506a, paw: 0x2d2634, claw: 0xc9d0d8, pad: 0x1a141e },
  paint(v, part, c) { const P = [0x5b4a6b, 0x7a3e3a, 0x3f5a4a, 0x8a7a5a, 0x39465f, 0x6b5a3a], k = Math.floor(v.x * 4.2 + 9) * 3 + Math.floor(v.y * 4.2 + 9) * 5 + part.charCodeAt(part.length - 1) + (v.z > 0 ? 1 : 0); return Math.abs((v.x * 4.2 + 9) % 1 - .5) > .465 || Math.abs((v.y * 4.2 + 9) % 1 - .5) > .465 ? 0x120c12 : P[k % 6]; },
  parts(H) { const { b, S, col, A, AD, hr, hc, F } = H;
    H.skull(v => Math.abs(v.x + .02) < .015 ? 0x120c12 : v.x > 0 ? (v.y > hc + .1 ? 0x7a3e3a : 0x5b4a6b) : (v.y > hc - .06 ? 0x3f5a4a : 0x8a7a5a));
    H.muzzle({ c: 0x8a7a5a, nose: 0x160c10, s: [.46, .32, .36] });
    const e = H.at(-26, 10, 1.02); b.add('shine', G3.sph(18, 12), 'head', { p: e, s: [.085, .085, .06], c: 0xff1a1a }); b.add('shine', G3.sph(12, 8), 'head', { p: [e[0], e[1], e[2] + .05], s: [.03, .045, .025], c: 0xfff0a0 }); b.add('felt', G3.cap(), 'head', { p: e, r: [24, -18, -24], s: [.11, .1, .09], c: 0x20301f });
    const q = H.at(26, 10, 1.05); b.add('shine', G3.cyl(1, 1, 20), 'head', { p: q, r: [82, 24, 0], s: [.1, .03, .1], c: 0x0c0a10 }); for (const r of [45, -45]) b.add('felt', G3.box(), 'head', { p: [q[0] + .012, q[1], q[2] + .024], r: [-8, 24, r], s: [.15, .018, .014], c: 0xd8c8a8 });
    for (let i = 0; i < 7; i++) b.add('felt', G3.box(), 'head', { p: [(i - 3) * .05, hc - hr * .34 + Math.abs(i - 3) * .008, hr * (1.08 - Math.abs(i - 3) * .03) + F * .6], s: [.01, .07, .012], c: 0xd8c8a8 });
    b.bone('earL', 'head', H.at(30, 64, .95), { dir: V3(.3, .95, 0), len: .6, k: .08, d: .88, g: .005 }); b.add('fur', G3.leaf(), 'earL', { r: [0, 0, -18], s: [.2, .6, .18], c: 0xd9cfc4, f: F }); b.add('fur', G3.sph(16, 12), 'head', { p: H.at(-48, 48, 1.05), s: [.13, .13, .06], c: 0x7a4824, f: F });
    if (!H.plain) { for (let i = 0; i < 4; i++) { b.add('shine', G3.cyl(1, 1, 6), 'chest', { p: [-S.sh - .02 + i * .035, S.torso * .52 + .08, -.08 + i * .05], r: [i * 9 - 14, 0, 24 - i * 9], s: [.008, .34, .008], c: 0xe0e6ee }); b.add('shine', G3.sph(10, 8), 'chest', { p: [-S.sh - .085 + i * .06, S.torso * .52 + .245, -.05 + i * .035], s: .035, c: pickAt(i, [0xff3a4a, 0x46a8ff, 0xffd84a, 0x7ae05a]) }); } }
    for (const y of [1, -1]) b.add('shine', G3.cone(4, 2), 'foreR', { p: [0, -S.arm * .5 - .42, .1 + y * .03], r: [180 - y * 8, 0, 0], s: [.02, .62, .055], c: 0xd5dde8 }); for (const y of [1, -1]) b.add('shine', G3.tor(.22), 'foreR', { p: [0, -S.arm * .5 + .02, .1 + y * .09], r: [0, 90, 0], s: .075, c: 0xb0202c });
    cape(H, A, AD); belt(H, 0x1a1218, 0xc9d0d8, 1); collar(H, 0x1a1218, 0xc9d0d8);
  },
  combos: [['Cutting remarks', '1:backfist:M:5 2:overhand:O:8:st'], ['Hem and haw', 'f1:doublepunch:M:7 2:uppercut:M:9:pop'], ['Selvage', 'b3:lowkick:L:6 2:hook:M:6 4:spinkick:M:9:kd'], ['Snip snip', '2:cross:M:5 2:cross:M:5 1:headbutt:H:6 2:overhand:O:8:kd']],
  sp: [{ n: 'Button barrage', t: 'proj', k: 'button', v: .16, cnt: 3, d: 10 }, { n: 'Shear rush', t: 'rush', a: 'cross', armor: 2, d: 12, fx: 'kd' }, { n: 'Pin cushion', t: 'wave', k: 'needle', d: 11 }],
  vars: [{ n: 'Collector', d: 'Heals a little on every landed special', c: 0x5a1430, perk: { leech: 2.5 }, sp: { n: 'Needle rain', t: 'drop', k: 'needle', cnt: 5, d: 13 } },
    { n: 'Tailor of doom', d: 'Hits 10% harder', c: 0x1c3a4a, perk: { dmg: 1.1 }, sp: { n: 'Thread hook', t: 'pull', k: 'yarn', d: 8 } },
    { n: 'Double stitched', d: 'Takes 12% less damage', c: 0x4a4a1c, perk: { def: .88 }, sp: { n: 'Restitch', t: 'buff', heal: 14 } }],
  xray: ['Cut from the same cloth', [['cross', 'chest'], ['overhand', 'chest'], ['headbutt', 'head']]], fin: ['Spare parts', 'snip'],
  taunt: ['I have a gap where your face would fit.', 'You are not a toy. You are material.'], end: 'The Seamripper sewed the whole roster onto one enormous quilt. It is, sadly, very warm.' }
];
function pickAt(i, a) { return a[i % a.length]; }

// ---- outfit pieces ----
// A flat strip of felt that follows the body, with a stitched line along each edge.
function band(H, yOf, w, c, thread, lift = .9) {
  const { b, S, F, skinAt } = H, N = 72, wt = v => ['chest', sstep(S.torso * .12, S.torso * .5, v.y)];
  const strip = (sec, keep) => { const P = [], I = [], n = sec.length; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, y = yOf(a); for (const [dy, d] of sec) P.push(...skinAt(a, y + dy, F * lift + d)); if (i < N && keep(i)) for (let j = 0; j < n - 1; j++) { const q = i * n + j; I.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  b.add('felt', strip([[-w / 2, -F * .6], [-w / 2, .01], [-w / 4, .018], [w / 4, .018], [w / 2, .01], [w / 2, -F * .6]], () => true), 'hips', { c, w: wt });
  for (const e of [-1, 1]) b.add('felt', strip([[e * w * .33 - .005, .019], [e * w * .33, .023], [e * w * .33 + .005, .019]], i => i % 2), 'hips', { c: thread ?? shade(c, 1.55), w: wt });
}
function belt(H, c, buckle, big) { if (H.plain) return; const { b, S, F } = H; band(H, () => S.torso * .1, .095, c); const zb = H.skinAt(0, S.torso * .1)[2] + F * .9 + .035; b.add(big ? 'shine' : 'felt', big ? G3.cyl(1, 1, 18) : G3.box(), 'hips', { p: [0, S.torso * .1, zb], r: big ? [90, 0, 0] : [0, 0, 0], s: big ? [.085, .04, .085] : [.1, .09, .05], c: buckle }); if (big) b.add('shine', G3.sph(12, 8), 'hips', { p: [0, S.torso * .1, zb + .022], s: [.045, .045, .02], c: shade(buckle, .5) }); }
function scarf(H, c) { if (H.plain) return; const { b, S, F } = H; b.add('felt', G3.tor(.3, 360, 26), 'chest', { p: [0, S.torso * .53, 0], r: [94, 0, 0], s: [.21, .2, .2], c });
  for (const [n, x] of [['A', .5], ['B', -.35]]) { b.bone('scarf' + n, 'chest', [x * .16, S.torso * .52, -.2], { dir: V3(x * .3, -.55, -.8).normalize(), len: .6, k: .035, d: .92, g: .003 }); b.add('felt', G3.box(), 'scarf' + n, { p: [x * .1, -.17, -.24], r: [55, x * 20, 0], s: [.11, .58, .02], c: shade(c, n === 'A' ? 1 : .75) }); } }
function wraps(H, c) { if (H.plain) return; const { b, S, F } = H; for (const n of ['L', 'R']) for (let i = 0; i < 4; i++) b.add('felt', G3.tor(.22, 360, 18), 'fore' + n, { p: [0, -S.arm * .26 - i * .042, 0], r: [90 + (i % 2 ? 5 : -4), 0, 0], s: [S.ar + F * .5, S.ar + F * .5, .17], c: shade(c, i % 2 ? .75 : 1) }); }
function strap(H, c) { if (H.plain) return; const { S } = H; band(H, a => S.torso * (.5 + .34 * Math.sin(a)), .085, c); }
function spikes(H, c, small) { if (H.plain) return; const { b, S } = H; for (const x of [1, -1]) { b.add('felt', G3.cap(), 'chest', { p: [x * S.sh, S.torso * .42, 0], r: [0, 0, -x * 26], s: [.18, .1, .18], c: shade(c, .7) }); for (let i = 0; i < (small ? 3 : 5); i++) { const a = i * 2.4; b.add('shine', G3.cone(8, 2), 'chest', { p: [x * (S.sh + .06 + Math.cos(a) * .06), S.torso * .42 + .1, Math.sin(a) * .09], r: [Math.sin(a) * 30, 0, -x * (24 + Math.cos(a) * 24)], s: [.028, .13, .028], c: 0xd0d6de }); } } }
function collar(H, c, sp) { if (H.plain) return; const { b, S } = H; b.add('felt', G3.tor(.2, 360, 28), 'chest', { p: [0, S.torso * .53, 0], r: [92, 0, 0], s: [.215, .205, .22], c }); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; b.add('shine', G3.cone(7, 2), 'chest', { p: [Math.sin(a) * .28, S.torso * .53, Math.cos(a) * .27], r: [90, a / D2R, 0], s: [.024, .09, .024], c: sp }); } }
function tabard(H, c, trim) { if (H.plain) return; const { b, S, F } = H; for (const [n, z] of [['F', 1], ['K', -1]]) { b.bone('flap' + n, 'hips', [0, S.torso * .08, z * (S.td * .95 + F)], { dir: V3(0, -1, z * .12).normalize(), len: .4, k: .1, d: .84, g: .004 }); b.add('felt', G3.box(), 'flap' + n, { p: [0, -.19, z * .03], s: [.21, .38, .02], c }); b.add('felt', G3.box(), 'flap' + n, { p: [0, -.36, z * .032], s: [.225, .05, .026], c: trim }); } }
function cape(H, c, trim) { if (H.plain) return; const { b, S } = H; let par = 'chest', p = [0, S.torso * .5, -S.td * .75]; for (let i = 0; i < 3; i++) { const n = 'cape' + i; b.bone(n, par, p, { dir: V3(0, -1, -.25).normalize(), len: .4, k: .05, d: .9, g: .004 }); b.add('felt', G3.box(), n, { p: [0, -.16, -.04], r: [14, 0, 0], s: [.6 + i * .12, .4, .02], c: i === 2 ? trim : c }); p = [0, -.32, -.08]; par = n; } }
function bigTail(H, c, r, o = {}) { const { b, S, F } = H; let par = 'hips', p = [0, .08, -S.td * .7]; const up = o.up; for (let i = 0; i < 3; i++) { const n = 'tail' + i, d = up ? V3(0, .15 + i * .35, -1).normalize() : V3(0, -.5 + i * .25, -1).normalize(), L = .3; b.bone(n, par, p, { dir: d, len: .3, k: .15, d: .83 }); const e = V3().copy(d).multiplyScalar(L); b.add('fur', G3.limb(L, r[i], r[i + 1] ?? r[i] * .3), n, { r: [Math.acos(-d.y) / D2R, 0, 0], c: o.tip && i === 2 ? o.tip : o.stripe ? v => Math.sin(v.z * 30) > .6 ? shade(c, .5) : c : c, f: o.f || F }); if (o.spike) b.add('felt', G3.leaf(), n, { p: [0, r[i] * .7 - .02, -.12], r: [-10, 90, 0], s: [.2, .22 - i * .04, .5], c: o.spike }); p = [e.x, e.y * .92, e.z * .92]; par = n; } }
