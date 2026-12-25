'use strict';
// Stances, attacks and ways of moving for the ten fighters in roster2.js. Poses are written as in anim.js.
Object.assign(STANCES, Object.fromEntries(Object.entries({
  ape: { yaw: 14, tor: [28, 6, 0], hed: [-24, 10, 0], la: [-34, 0, 44], le: -44, ra: [-24, 0, -44], re: -50, lt: [-54, 0, 24], lk: 66, rt: [2, 0, -24], rk: 58 },
  tent: { yaw: 6, tor: [2, 4, 0], hed: [0, 12, 0], la: [-66, 0, 52], le: 34, ra: [-46, 0, -62], re: 40, lt: [-26, 0, 24], lk: 18, rt: [18, 0, -26], rk: 20 },
  don: { yaw: 2, tor: [-4, 6, 0], hed: [4, 14, 0], la: [-26, 0, 30], le: -70, ra: [-14, 0, -30], re: -100, lt: [-14, 0, 10], lk: 14, rt: [14, 0, -10], rk: 16 },
  frog: { yaw: 8, tor: [34, 4, 0], hed: [-34, 8, 0], la: [-46, 0, 16], le: -34, ra: [-36, 0, -16], re: -40, lt: [-92, 0, 38], lk: 112, rt: [-62, 0, -38], rk: 116 },
  shell: { yaw: 8, tor: [16, 2, 0], hed: [-14, 12, 0], la: [-62, 0, 26], le: -84, ra: [-52, 0, -26], re: -92, lt: [-32, 0, 16], lk: 40, rt: [14, 0, -16], rk: 42 },
  spider: { yaw: 10, tor: [18, 4, 0], hed: [-16, 10, 0], la: [-104, 0, 40], le: -62, ra: [-92, 0, -46], re: -70, lt: [-46, 0, 30], lk: 62, rt: [4, 0, -32], rk: 62 },
  crab: { yaw: -46, tor: [6, 8, 0], hed: [0, 26, 0], la: [-58, 0, 66], le: -74, ra: [-52, 0, -66], re: -84, lt: [-34, 0, 34], lk: 48, rt: [-14, 0, -34], rk: 46, jaw: 14 },
  skunk: { yaw: 22, tor: [6, 10, 4], hed: [-4, 10, -6], la: [-70, 0, 20], le: -70, ra: [-6, 0, -52], re: -104, lt: [-30, 0, 4], lk: 28, rt: [16, 0, -8], rk: 20 },
  owl: { yaw: 8, tor: [10, 6, 0], hed: [-8, 12, 0], la: [-30, 0, 48], le: -36, ra: [-22, 0, -50], re: -40, lt: [-30, 0, 10], lk: 34, rt: [8, 0, -10], rk: 38 },
  dust: { yaw: 10, tor: [6, 6, 0], hed: [-4, 10, 0], la: [-74, 0, 26], le: -50, ra: [-60, 0, -26], re: -60, lt: [-22, 0, 14], lk: 18, rt: [18, 0, -14], rk: 18 }
}).map(([k, v]) => [k, mkPose(v)])));

Object.assign(POSE, {
  shell: pz({ yaw: 0, tor: [0, 0, 0], hed: [0, 0, 0], la: [-80, 0, 0], le: -120, ra: [-80, 0, 0], re: -120, lt: [-90, 0, 0], lk: 110, rt: [-90, 0, 0], rk: 110, sa: .3, sb: .3, sl: .2, sr: .2 }),
  ball: pz({ yaw: 10, tor: [62, 0, 0], hed: [44, 0, 0], la: [-100, 0, -14], le: -110, ra: [-100, 0, 14], re: -110, lt: [-120, 0, 8], lk: 130, rt: [-118, 0, -8], rk: 130 }),
  guard: pz({ yaw: 20, tor: [30, 0, 0], hed: [24, 0, 0], la: [-120, 0, -18], le: -86, ra: [-120, 0, 18], re: -86, lt: [-70, 0, 20], lk: 100, rt: [-40, 0, -20], rk: 100 }),
  dive: pz({ lean: 40, free: 1, y: .1, tor: [6, 0, 0], hed: [-34, 0, 0], la: [-20, 0, 100], le: -10, ra: [-20, 0, -100], re: -10, lt: [-70, 0, 8], lk: 30, rt: [-64, 0, -8], rk: 30 }),
  tailup: pz({ yaw: 120, tor: [-6, 0, 0], hed: [0, -64, 0], la: [-10, 0, 54], le: -110, ra: [-10, 0, -54], re: -110, lt: [-16, 0, 6], lk: 20, rt: [6, 0, -6], rk: 4 }),
  hang: pz({ tor: [-6, 0, 0], hed: [-10, 6, 0], la: [-172, 0, 4], le: -6, ra: [-172, 0, -4], re: -6, lt: [-70, 0, 8], lk: 60, rt: [-40, 0, -8], rk: 70, sa: 1.2, sb: 1.2 })
});
// Each one's own victory and taunt pose; everyone else flexes.
const SIG = Object.fromEntries(Object.entries({
  ape: { yaw: -30, roll: 6, tor: [6, 0, 10], hed: [-8, 0, -14], la: [-176, 0, -10], le: -70, ra: [-20, 0, -40], re: -130, lt: [-70, 0, 34], lk: 80, rt: [4, 0, -14], rk: 10, jaw: 20 },
  tent: { yaw: -26, tor: [-8, 0, 0], hed: [-6, 0, 0], la: [-150, 0, 60], le: 44, ra: [-10, 0, -60], re: -110, lt: [-10, 0, 26], lk: 10, rt: [10, 0, -26], rk: 10 },
  don: { yaw: -28, tor: [-10, 0, 0], hed: [6, -8, 0], la: [-70, 0, -14], le: -96, ra: [-66, 0, 14], re: -100, lt: [-8, 0, 12], lk: 4, rt: [8, 0, -12], rk: 4 },
  frog: { yaw: -30, tor: [-16, 0, 0], hed: [-20, 0, 0], jaw: 46, la: [-40, 0, 40], le: -90, ra: [-170, 0, -20], re: -10, lt: [-40, 0, 30], lk: 60, rt: [0, 0, -26], rk: 40 },
  shell: { yaw: -24, tor: [4, 0, 0], hed: [-6, 0, 8], la: [-14, 0, 56], le: -112, ra: [-60, 0, -40], re: -110, lt: [-6, 0, 14], lk: 4, rt: [6, 0, -14], rk: 4 },
  spider: { yaw: -28, tor: [-6, 0, 0], hed: [6, 0, 6], la: [-96, 0, 6], le: -104, ra: [-30, 0, -80], re: -70, lt: [-10, 0, 20], lk: 12, rt: [10, 0, -20], rk: 12 },
  crab: { yaw: -58, tor: [-6, 0, 0], hed: [0, 0, 0], jaw: 44, la: [-120, 0, 66], le: -70, ra: [-120, 0, -66], re: -70, lt: [-30, 0, 36], lk: 40, rt: [-30, 0, -36], rk: 40 },
  skunk: { yaw: -36, roll: -5, tor: [-6, 0, -6], hed: [-4, 0, 12], la: [-10, 0, 54], le: -110, ra: [-128, 0, -10], re: -96, lt: [-16, 0, 6], lk: 20, rt: [6, 0, -6], rk: 4 },
  owl: { yaw: -26, tor: [-8, 0, 0], hed: [-4, 0, 0], la: [-10, 0, 124], le: -14, ra: [-160, 0, -8], re: -96, lt: [-4, 0, 8], lk: 4, rt: [4, 0, -8], rk: 4 },
  dust: { yaw: -30, tor: [-8, 0, 6], hed: [-10, 0, 14], la: [-150, 0, 30], le: -20, ra: [-150, 0, -30], re: -20, lt: [-10, 0, 14], lk: 10, rt: [8, 0, -14], rk: 10 }
}).map(([k, v]) => [k, pz(v)]));
const sig = f => SIG[f.def.stance] || POSE.flex;

// flip: the whole body turns over once, [which way, how far]
Object.assign(ATK, {
  swipe: { s: 11, a: 4, r: 15, R: 1.3, m: .024, part: 'foreR', w: pz({ yaw: -24, tor: [-10, -30, 0], ra: [-176, 0, -50], re: -10, la: [-40, 0, 40], le: -60 }), h: pz({ yaw: 30, tor: [30, 44, 0], hed: [-20, -34, 0], ra: [-84, 0, 4], re: -2, sb: 1.66, la: [30, 0, 40], le: -30, lt: [-56, 0, 14], lk: 60, rt: [38, 0, -14], rk: 14 }) },
  cartwheel: { s: 13, a: 6, r: 14, R: 1.3, m: .036, part: 'shinR', flip: ['roll', 360], w: pz({ yaw: 10, tor: [6, 0, 20], la: [-170, 0, 40], le: -4, ra: [-170, 0, -40], re: -4, lt: [-10, 0, 50], lk: 6, rt: [-10, 0, -50], rk: 6 }), h: pz({ yaw: 40, tor: [-6, 0, 10], la: [-150, 0, 50], le: -10, ra: [-120, 0, -60], re: -10, rt: [-86, 0, -6], rk: 2, sr: 1.5, lt: [10, 0, 14], lk: 14 }) },
  dropkick: { s: 14, a: 6, r: 20, R: 1.35, m: .05, part: 'shinL', w: POSE.crouch, h: pz({ yaw: 14, lean: -52, free: 1, y: .5, tor: [-6, 0, 0], hed: [26, 0, 0], la: [-20, 0, 80], le: -20, ra: [-20, 0, -80], re: -20, lt: [-52, 0, 4], lk: 2, sl: 1.5, rt: [-52, 0, -4], rk: 2, sr: 1.5 }) },
  frogkick: { s: 12, a: 6, r: 18, R: 1.4, m: .055, part: 'shinL', w: mkPose({ tor: [44, 0, 0] }, STANCES.frog), h: pz({ yaw: 10, lean: -40, free: 1, y: .55, tor: [-4, 0, 0], hed: [20, 0, 0], jaw: 24, la: [30, 0, 40], le: -10, ra: [30, 0, -40], re: -10, lt: [-62, 0, 12], lk: 0, sl: 1.42, rt: [-62, 0, -12], rk: 0, sr: 1.42 }) },
  talon: { s: 13, a: 6, r: 18, R: 1.3, m: .045, part: 'shinL', w: mkPose({ la: [-10, 0, 130], le: -10, ra: [-10, 0, -130], re: -10 }, POSE.crouch), h: pz({ yaw: 12, lean: -34, free: 1, y: .6, tor: [10, 0, 0], hed: [10, 0, 0], la: [10, 0, 70], le: -10, ra: [10, 0, -70], re: -10, lt: [-70, 0, 8], lk: 2, sl: 1.75, rt: [-64, 0, -8], rk: 6, sr: 1.75 }) },
  tentwhip: { s: 9, a: 4, r: 12, R: 1.5, m: .01, part: 'foreL', w: pz({ yaw: -10, tor: [-4, -20, 0], la: [-10, 0, 70], le: 60, ra: [-40, 0, -60], re: 40 }), h: pz({ yaw: 18, tor: [10, 10, 0], hed: [-6, 0, 0], la: [-94, 0, 8], le: 2, sa: 1.7, ra: [-30, 0, -70], re: 40, lt: [-34, 0, 20], lk: 30, rt: [28, 0, -20], rk: 10 }) },
  tentslam: { s: 17, a: 4, r: 19, R: 1.5, m: .022, part: 'foreR', w: pz({ yaw: 10, tor: [-22, 0, 0], hed: [6, 0, 0], la: [-196, 0, 16], le: 30, ra: [-196, 0, -16], re: 30, sa: 1.25, sb: 1.25 }), h: pz({ yaw: 22, tor: [42, 0, 0], hed: [-30, 0, 0], la: [-86, 0, 8], le: 6, ra: [-86, 0, -4], re: 6, sa: 1.72, sb: 1.72, lt: [-54, 0, 20], lk: 56, rt: [36, 0, -20], rk: 14 }) },
  tentlow: { s: 11, a: 5, r: 17, R: 1.6, m: .012, part: 'shinR', spin: 360, w: mkPose({ rt: [-20, 0, -50], rk: 40 }, POSE.crouch), h: pz({ yaw: 40, tor: [26, -16, 0], hed: [-16, 0, 0], lt: [-80, 0, 24], lk: 116, rt: [-76, 0, -8], rk: 0, sr: 1.95, la: [-30, 0, 80], le: 40, ra: [10, 0, -60], re: 40 }) },
  peck: { s: 7, a: 4, r: 11, R: 1.2, m: .03, part: 'head', w: pz({ yaw: 14, tor: [-20, 0, 0], hed: [-26, 4, 0], jaw: 34, la: [10, 0, 60], le: -30, ra: [10, 0, -60], re: -30 }), h: pz({ yaw: 26, tor: [50, 0, 0], hed: [16, 0, 0], jaw: 0, la: [34, 0, 60], le: -20, ra: [34, 0, -60], re: -20, lt: [-52, 0, 8], lk: 50, rt: [38, 0, -8], rk: 10 }) },
  wingslap: { s: 9, a: 4, r: 13, R: 1.25, m: .024, part: 'foreL', w: pz({ yaw: -20, tor: [0, -40, 0], hed: [0, 40, 0], la: [-50, 0, 110], le: -10, ra: [-20, 0, -40], re: -80 }), h: pz({ yaw: 34, tor: [12, 34, 0], hed: [-6, -30, 0], la: [-94, 0, -14], le: -2, sa: 1.62, ra: [10, 0, -60], re: -40, lt: [-44, 0, 8], lk: 44, rt: [36, 0, -8], rk: 10 }) },
  lick: { s: 10, a: 5, r: 15, R: 2, m: .008, part: 'head', ext: .8, w: pz({ yaw: 10, tor: [-14, 0, 0], hed: [-20, 0, 0], jaw: 20, la: [-20, 0, 40], ra: [-20, 0, -40] }), h: pz({ yaw: 26, tor: [30, 0, 0], hed: [-22, 0, 0], jaw: 40, la: [20, 0, 40], le: -40, ra: [20, 0, -40], re: -40, lt: [-60, 0, 20], lk: 70, rt: [20, 0, -20], rk: 40 }) },
  shellbash: { s: 13, a: 5, r: 17, R: 1.1, m: .044, part: 'hips', ext: -.42, w: pz({ yaw: 50, tor: [20, 20, 0], la: [-80, 0, 10], ra: [-80, 0, -10] }), h: pz({ yaw: 176, tor: [22, 0, 0], hed: [20, 0, 0], la: [-96, 0, -10], le: -100, ra: [-96, 0, 10], re: -100, lt: [-40, 0, 14], lk: 50, rt: [26, 0, -14], rk: 10 }) },
  spiderjab: { s: 6, a: 3, r: 10, R: 1.2, m: .016, part: 'foreL', w: pz({ yaw: 4, tor: [6, -10, 0], la: [-150, 0, 30], le: -90, ra: [-80, 0, -40], re: -80 }), h: pz({ yaw: 18, tor: [20, 6, 0], hed: [-14, 0, 0], la: [-98, 0, 10], le: -4, sa: 1.5, ra: [-120, 0, -30], re: -60, lt: [-50, 0, 26], lk: 60, rt: [20, 0, -26], rk: 36 }) },
  pinch: { s: 8, a: 4, r: 12, R: 1.2, m: .02, part: 'foreR', w: pz({ yaw: -30, tor: [0, -24, 0], hed: [0, 30, 0], ra: [-60, 0, -60], re: -100, la: [-50, 0, 60], le: -80, jaw: 48 }), h: pz({ yaw: 24, tor: [10, 34, 0], hed: [0, -30, 0], ra: [-92, 0, 8], re: -4, sb: 1.45, la: [-40, 0, 60], le: -90, jaw: 0, lt: [-34, 0, 28], lk: 44, rt: [16, 0, -28], rk: 30 }) },
  clawclap: { s: 14, a: 4, r: 17, R: 1.2, m: .034, part: 'foreL', w: pz({ yaw: 14, tor: [-12, 0, 0], la: [-86, 0, 86], le: -10, ra: [-86, 0, -86], re: -10, jaw: 50 }), h: pz({ yaw: 26, tor: [20, 0, 0], hed: [-12, 0, 0], la: [-94, 0, -14], le: -6, ra: [-94, 0, 14], re: -6, sa: 1.45, sb: 1.45, jaw: 0, lt: [-50, 0, 24], lk: 54, rt: [30, 0, -24], rk: 20 }) },
  mulekick: { s: 11, a: 4, r: 15, R: 1.3, m: .024, part: 'shinR', w: pz({ yaw: 120, tor: [40, 0, 0], hed: [-10, 40, 0], la: [-90, 0, 14], le: -10, ra: [-90, 0, -14], re: -10, rt: [-60, 0, -4], rk: 110 }), h: pz({ yaw: 176, tor: [72, 0, 0], hed: [-10, 40, 0], la: [-90, 0, 14], le: -4, ra: [-90, 0, -14], re: -4, rt: [84, 0, 0], rk: 4, sr: 1.6, lt: [-14, 0, 6], lk: 24 }) },
  bodybop: { s: 11, a: 6, r: 15, R: 1.05, m: .055, part: 'chest', flip: ['lean', 360], w: POSE.crouch, h: pz({ yaw: 20, free: 1, y: .3, tor: [-10, 0, 0], hed: [-6, 0, 0], la: [-150, 0, 50], le: -10, ra: [-150, 0, -50], re: -10, lt: [-40, 0, 30], lk: 20, rt: [-40, 0, -30], rk: 20 }) }
});

// ---- how each one walks and stands: t is the pose to change, p the step phase, dir 1 forward and -1 back ----
const GAIT = {
  ape(t, p, dir) { const s = Math.sin(p); t[PK.tor[0]] = 34; t[PK.la[0]] = -30 + s * 40; t[PK.ra[0]] = -30 - s * 40; t[PK.la[0] + 2] = 30; t[PK.ra[0] + 2] = -30; t[PK.le[0]] = t[PK.re[0]] = -10; t[PK.roll[0]] = s * 9; t[PK.y[0]] = Math.abs(Math.cos(p)) * .07; },
  tent(t, p) { for (const [k, o] of [['lt', 0], ['rt', 2]]) { t[PK[k][0]] = Math.sin(p + o) * 22; t[PK[k][0] + 2] = (o ? -1 : 1) * (24 + Math.cos(p + o) * 12); } t[PK.lk[0]] = 14 + Math.sin(p + 1) * 14; t[PK.rk[0]] = 14 + Math.sin(p + 3) * 14; t[PK.y[0]] = .05 + Math.sin(p * 2) * .025; t[PK.roll[0]] = Math.sin(p) * 3; },
  don(t, p) { t[PK.roll[0]] = Math.sin(p) * 11; t[PK.hed[0]] = -4 + Math.sin(p * 2) * 12; t[PK.tor[0]] = -6; t[PK.lk[0]] *= .6; t[PK.rk[0]] *= .6; },
  frog(t, p, dir, f) { const h = f.hopY || 0; t.set(h > .02 ? POSE.jumpUp : STANCES.frog); t[PK.y[0]] = h; t[PK.tor[0]] += dir * 10; },
  shell(t, p) { t[PK.roll[0]] = Math.sin(p) * 8; t[PK.tor[0]] = 20; t[PK.hed[0]] = -20 + Math.sin(p * 2) * 6; },
  spider(t, p) { const q = p * 1.7; t[PK.tor[0]] = 34; t[PK.hed[0]] = -34; t[PK.lt[0]] = -50 + Math.sin(q) * 26; t[PK.rt[0]] = -10 - Math.sin(q) * 26; t[PK.la[0]] = -100 + Math.cos(q) * 20; t[PK.ra[0]] = -90 - Math.cos(q) * 20; t[PK.y[0]] = Math.abs(Math.sin(q)) * .03; },
  crab(t, p) { const q = p * 1.8; t[PK.yaw[0]] = -60; t[PK.lt[0]] = -20; t[PK.rt[0]] = -20; t[PK.lt[0] + 2] = 26 + Math.sin(q) * 24; t[PK.rt[0] + 2] = -26 + Math.sin(q) * 24; t[PK.lk[0]] = 34 + Math.max(0, Math.cos(q)) * 30; t[PK.rk[0]] = 34 + Math.max(0, -Math.cos(q)) * 30; t[PK.la[0]] = -96; t[PK.ra[0]] = -96; t[PK.jaw[0]] = 20 + Math.sin(q * 2) * 18; t[PK.roll[0]] = Math.sin(q) * 5; },
  skunk(t, p) { t[PK.hip[0] + 1] = Math.sin(p) * 16; t[PK.tor[0] + 1] = -Math.sin(p) * 14; t[PK.roll[0]] = Math.sin(p) * 5; t[PK.tor[0]] = 0; },
  owl(t, p) { const w = Math.sin(p * 2.4); t[PK.la[0] + 2] = 84 + w * 34; t[PK.ra[0] + 2] = -84 - w * 34; t[PK.la[0]] = t[PK.ra[0]] = 0; t[PK.le[0]] = t[PK.re[0]] = -16; t[PK.lt[0]] = -30; t[PK.rt[0]] = -14; t[PK.lk[0]] = 50; t[PK.rk[0]] = 60; t[PK.y[0]] = .16 + Math.cos(p * 2.4) * .05; t[PK.tor[0]] = 22; }, // she would rather fly
  dust(t, p) { t[PK.y[0]] = Math.abs(Math.sin(p * 1.2)) * .24; t[PK.lt[0]] = t[PK.rt[0]] = -20 - Math.abs(Math.sin(p * 1.2)) * 30; t[PK.la[0] + 2] = 60; t[PK.ra[0] + 2] = -60; }
};
const IDLE = {
  ape(t, T) { const b = Math.sin(T * 5); t[PK.la[0] + 2] += b * 14; t[PK.ra[0] + 2] += b * 14; t[PK.roll[0]] = Math.sin(T * 2.5) * 6; t[PK.hed[0] + 2] = Math.sin(T * 2.5) * -10; if (T % 7 < 1.1) { t[PK.ra[0]] = -150; t[PK.ra[0] + 2] = 6; t[PK.re[0]] = -120 + Math.sin(T * 26) * 12; } }, // scratches his head
  tent(t, T) { t[PK.la[0]] += Math.sin(T * 2.2) * 16; t[PK.le[0]] += Math.sin(T * 2.2 - 1) * 26; t[PK.ra[0]] += Math.cos(T * 1.9) * 16; t[PK.re[0]] += Math.cos(T * 1.9 - 1) * 26; t[PK.lk[0]] += Math.sin(T * 2.6) * 10; t[PK.y[0]] = .03 + Math.sin(T * 2.4) * .02; },
  don(t, T) { t[PK.hed[0]] += Math.sin(T * 2) * 5; if (T % 6 < 1.3) { t[PK.hed[0] + 2] = Math.sin(T * 9) * 9; t[PK.ra[0]] = -58; t[PK.ra[0] + 2] = 16; t[PK.re[0]] = -108; } }, // straightens the tie
  frog(t, T) { t[PK.jaw[0]] = Math.max(0, Math.sin(T * 3)) * 10; t[PK.tor[0]] += Math.sin(T * 6) * 3; t[PK.y[0]] = Math.max(0, Math.sin(T * 6)) * .035; },
  shell(t, T) { t[PK.hed[0]] += Math.sin(T * 1.4) * 6; t[PK.hed[0] + 1] += Math.sin(T * .8) * 14; },
  spider(t, T) { t[PK.la[0]] += Math.sin(T * 7) * 9; t[PK.ra[0]] += Math.sin(T * 7 + 2) * 9; t[PK.hed[0] + 2] = Math.sin(T * 1.3) * 12; },
  crab(t, T) { const s = Math.max(0, Math.sin(T * 5)) ** 4; t[PK.jaw[0]] = 8 + s * 40; t[PK.lt[0] + 2] += Math.sin(T * 4) * 6; t[PK.rt[0] + 2] += Math.sin(T * 4) * 6; t[PK.la[0]] += Math.sin(T * 2.5) * 9; t[PK.ra[0]] += Math.cos(T * 2.5) * 9; },
  skunk(t, T) { t[PK.hip[0] + 1] = Math.sin(T * 2.4) * 8; t[PK.hed[0] + 2] += Math.sin(T * 1.7) * 7; },
  owl(t, T) { t[PK.hed[0] + 1] += 60 * sstep(.6, 1, Math.sin(T * .9)) - 50 * sstep(.6, 1, Math.sin(T * .9 + 3)); t[PK.la[0] + 2] += Math.sin(T * 3) * 6; t[PK.ra[0] + 2] -= Math.sin(T * 3) * 6; }, // the head turns much too far
  dust(t, T) { t[PK.y[0]] = Math.abs(Math.sin(T * 4.4)) * .07; t[PK.hed[0] + 2] = Math.sin(T * 2.2) * 10; }
};
// Spare legs (the spider's and the crab's) keep moving on their own.
function moveExtras(f, T) {
  const go = Math.abs(f.x - (f.xl ?? f.x)); f.xl = f.x; f.xg = lerp(f.xg || 0, Math.min(1, go * 26), .2); f.xp = (f.xp || 0) + .05 + f.xg * .5; for (const e of f.M.extra) { const s = Math.sin(f.xp + (e.i || 0) * 2.1 + (e.x > 0 ? 0 : 3.1)), k = .09 + f.xg * .34; if (e.crab) { e.a.rotation.set(0, s * k * e.x * .8, Math.max(0, Math.cos(f.xp + (e.i || 0) * 2.1)) * k * e.x); e.b.rotation.z = -s * k * .6 * e.x; } else { e.a.rotation.set(s * k, s * k * .5, e.x * (.08 + s * k * .4)); e.b.rotation.set(-s * k * .8, 0, e.x * (-.1 + Math.cos(f.xp) * k * .5)); } }
}
