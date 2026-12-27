'use strict';
/* Poses are written for a fighter facing right, angles in degrees.
   l = lead side (away from camera), r = rear side. a = shoulder, e = elbow, t = thigh, k = knee.
   sa/sb stretch the lead/rear arm, sl/sr the lead/rear leg. free = skip ground snapping.        */
const PK = {}; let PN = 0;
for (const [k, n] of [['lean', 1], ['yaw', 1], ['roll', 1], ['y', 1], ['free', 1], ['hip', 3], ['tor', 3], ['hed', 3], ['la', 3], ['le', 1], ['ra', 3], ['re', 1], ['lt', 3], ['lk', 1], ['rt', 3], ['rk', 1], ['sa', 1], ['sb', 1], ['sl', 1], ['sr', 1], ['jaw', 1], ['sq', 1]]) { PK[k] = [PN, n]; PN += n; }
function mkPose(o, base) {
  const v = base ? base.slice() : new Float32Array(PN); if (!base) for (const k of ['sa', 'sb', 'sl', 'sr', 'sq']) v[PK[k][0]] = 1;
  for (const k in o) { const [i, n] = PK[k]; if (n === 1) v[i] = o[k]; else for (let j = 0; j < 3; j++) v[i + j] = o[k][j] || 0; } return v;
}
const STANCES = {
  boxer: { yaw: 4, tor: [6, 8, 0], hed: [-4, 12, 0], la: [-62, 0, 20], le: -92, ra: [-46, 0, -16], re: -112, lt: [-24, 0, 7], lk: 26, rt: [20, 0, -7], rk: 26 },
  kungfu: { yaw: 10, tor: [4, 0, 0], hed: [-2, 14, 0], la: [-82, 0, 26], le: -46, ra: [-24, 0, -34], re: -118, lt: [-34, 0, 10], lk: 42, rt: [26, 0, -10], rk: 22 },
  heavy: { yaw: 0, tor: [12, 4, 0], hed: [-10, 14, 0], la: [-44, 0, 34], le: -76, ra: [-36, 0, -34], re: -84, lt: [-20, 0, 12], lk: 24, rt: [18, 0, -12], rk: 28 },
  beast: { yaw: 12, tor: [20, 6, 0], hed: [-18, 8, 0], la: [-52, 0, 26], le: -84, ra: [-44, 0, -24], re: -92, lt: [-32, 0, 10], lk: 46, rt: [10, 0, -10], rk: 40 },
  float: { yaw: 6, tor: [0, 6, 0], hed: [4, 10, 0], la: [-40, 0, 38], le: -66, ra: [-20, 0, -44], re: -74, lt: [-16, 0, 5], lk: 20, rt: [14, 0, -5], rk: 34 }
};
for (const k in STANCES) STANCES[k] = mkPose(STANCES[k]);
const B0 = STANCES.boxer;
const pz = o => mkPose(o, B0);
const POSE = {
  crouch: pz({ tor: [24, 8, 0], hed: [-16, 12, 0], la: [-80, 0, 16], le: -100, ra: [-66, 0, -14], re: -110, lt: [-92, 0, 18], lk: 126, rt: [-40, 0, -14], rk: 122 }),
  block: pz({ yaw: -8, tor: [12, 0, 0], hed: [14, 10, 0], la: [-104, 0, -6], le: -104, ra: [-100, 0, 10], re: -106, lt: [-22, 0, 9], lk: 34, rt: [18, 0, -9], rk: 36 }),
  cblock: pz({ yaw: -8, tor: [28, 0, 0], hed: [8, 10, 0], la: [-112, 0, -6], le: -100, ra: [-108, 0, 10], re: -104, lt: [-92, 0, 18], lk: 126, rt: [-40, 0, -14], rk: 122 }),
  jumpUp: pz({ tor: [4, 6, 0], la: [-100, 0, 30], le: -60, ra: [-80, 0, -30], re: -70, lt: [-70, 0, 8], lk: 96, rt: [-24, 0, -8], rk: 84 }),
  jumpDn: pz({ tor: [12, 6, 0], la: [-60, 0, 60], le: -40, ra: [-50, 0, -60], re: -40, lt: [-40, 0, 8], lk: 50, rt: [6, 0, -8], rk: 40 }),
  dash: pz({ yaw: 10, tor: [32, 6, 0], hed: [-26, 10, 0], la: [-30, 0, 20], le: -100, ra: [40, 0, -20], re: -80, lt: [-70, 0, 4], lk: 50, rt: [46, 0, -4], rk: 30 }),
  back: pz({ tor: [-10, 4, 0], hed: [8, 10, 0], la: [-80, 0, 24], le: -70, ra: [-60, 0, -24], re: -80, lt: [-50, 0, 6], lk: 30, rt: [10, 0, -6], rk: 60 }),
  hitHi: pz({ yaw: -8, lean: -8, tor: [-26, -18, 0], hed: [-36, -26, 10], la: [-20, 0, 46], le: -50, ra: [-10, 0, -50], re: -46, lt: [-24, 0, 7], lk: 18, rt: [14, 0, -7], rk: 40 }),
  hitMid: pz({ yaw: -4, lean: -14, tor: [26, 0, 0], hed: [20, 6, 0], la: [-70, 0, 30], le: -40, ra: [-64, 0, -34], re: -40, lt: [-34, 0, 9], lk: 40, rt: [6, 0, -9], rk: 46 }),
  hitLo: pz({ lean: -6, tor: [16, 0, 8], hed: [10, 0, 10], la: [-30, 0, 50], le: -30, ra: [-30, 0, -40], re: -40, lt: [10, 0, 14], lk: 66, rt: [16, 0, -9], rk: 30 }),
  air: pz({ lean: -62, free: 1, y: .1, tor: [-16, 0, 0], hed: [-20, 0, 0], la: [-120, 0, 50], le: -20, ra: [-100, 0, -56], re: -20, lt: [-50, 0, 16], lk: 40, rt: [-24, 0, -16], rk: 50 }),
  lie: pz({ lean: -90, free: 1, y: .27, tor: [-4, 0, 0], hed: [-8, 14, 0], la: [-20, 0, 74], le: -16, ra: [-10, 0, -80], re: -20, lt: [-14, 0, 14], lk: 20, rt: [-4, 0, -16], rk: 12 }),
  face: pz({ lean: 88, free: 1, y: .28, tor: [4, 0, 0], hed: [-10, 24, 0], la: [-150, 0, 30], le: -20, ra: [-140, 0, -40], re: -30, lt: [6, 0, 10], lk: 10, rt: [2, 0, -14], rk: 20 }),
  getup: pz({ lean: -20, tor: [46, 0, 0], hed: [-10, 0, 0], la: [-30, 0, 40], le: -10, ra: [20, 0, -40], re: -10, lt: [-100, 0, 14], lk: 120, rt: [-60, 0, -10], rk: 130 }),
  dizzy: pz({ yaw: -10, tor: [16, 0, 0], hed: [26, 0, 0], la: [-6, 0, 16], le: -12, ra: [-2, 0, -16], re: -14, lt: [-14, 0, 8], lk: 30, rt: [8, 0, -8], rk: 34 }),
  win: pz({ yaw: -36, tor: [-10, 0, 0], hed: [-8, 0, 0], la: [-168, 0, 22], le: -14, ra: [-20, 0, -44], re: -110, lt: [-6, 0, 10], lk: 4, rt: [6, 0, -12], rk: 4 }),
  flex: pz({ yaw: -30, tor: [-6, 0, 0], hed: [0, 0, 0], la: [-6, 0, 94], le: -124, ra: [-6, 0, -94], re: -124, lt: [-6, 0, 14], lk: 6, rt: [6, 0, -14], rk: 6 }),
  held: pz({ tor: [-10, 0, 0], hed: [-30, 0, 0], la: [-30, 0, 70], le: -20, ra: [-30, 0, -70], re: -20, lt: [-30, 0, 16], lk: 50, rt: [-10, 0, -16], rk: 50 }),
  cast: pz({ yaw: 26, tor: [10, 0, 0], hed: [-6, 6, 0], la: [-94, 0, 12], le: -4, ra: [-94, 0, -2], re: -6, lt: [-44, 0, 7], lk: 44, rt: [34, 0, -7], rk: 10, sa: 1.15, sb: 1.15 }),
  trunkUp: pz({ yaw: 10, tor: [-12, 0, 0], hed: [-22, -6, 0], la: [16, 0, 40], le: -60, ra: [16, 0, -40], re: -60, lt: [-34, 0, 9], lk: 40, rt: [22, 0, -9], rk: 40 }),
  trunkOut: pz({ yaw: 10, tor: [12, 0, 0], hed: [-12, -6, 0], la: [34, 0, 34], le: -46, ra: [34, 0, -34], re: -46, lt: [-42, 0, 9], lk: 42, rt: [34, 0, -9], rk: 12 }),
  rear: pz({ yaw: -168, tor: [52, 0, 0], hed: [-34, 48, 0], la: [-70, 0, 26], le: -30, ra: [-70, 0, -26], re: -30, lt: [-34, 0, 14], lk: 44, rt: [-26, 0, -14], rk: 44 }),
  charge: pz({ yaw: -20, tor: [-6, -30, 0], hed: [0, 40, 0], la: [-40, 0, -20], le: -100, ra: [30, 0, -30], re: -110, lt: [-30, 0, 8], lk: 44, rt: [20, 0, -8], rk: 50 }),
  power: pz({ yaw: -20, tor: [-14, 0, 0], hed: [-26, 0, 0], jaw: 30, la: [-20, 0, 66], le: -96, ra: [-20, 0, -66], re: -96, lt: [-22, 0, 18], lk: 30, rt: [10, 0, -18], rk: 30 }),
  tug: pz({ yaw: 20, lean: -6, tor: [-24, 0, 0], hed: [14, 0, 0], jaw: 16, rt: [-84, 0, 2], rk: 52, sr: 1.1, lt: [16, 0, 8], lk: 20 }),
  tugged: pz({ yaw: 10, lean: 6, tor: [20, 10, 0], hed: [-34, 0, 12], jaw: 26, la: [-20, 0, 80], le: -40, ra: [-90, 0, 0], re: 0, lt: [-44, 0, 12], lk: 26, rt: [24, 0, -10], rk: 14 }),
  lift: pz({ tor: [-14, 0, 0], la: [-172, 0, 10], le: -6, ra: [-172, 0, -10], re: -6, lt: [-10, 0, 14], lk: 14, rt: [10, 0, -14], rk: 14 })
};
// Attack animations: s startup, a active, r recovery (frames), w wind-up pose, h hit pose, m step forward, R reach.
const ATK = {
  jab: { s: 7, a: 3, r: 10, R: 1.12, m: .012, part: 'foreL', w: pz({ la: [-40, 0, 24], le: -128, tor: [6, -8, 0] }), h: pz({ yaw: 16, tor: [8, 4, 0], la: [-92, 0, 14], le: -2, sa: 1.56, ra: [-40, 0, -18], re: -122 }) },
  cross: { s: 9, a: 3, r: 13, R: 1.2, m: .02, part: 'foreR', w: pz({ yaw: -10, tor: [6, -26, 0], ra: [-20, 0, -20], re: -130 }), h: pz({ yaw: 22, tor: [12, 40, 0], hed: [-6, -34, 0], ra: [-94, 0, 14], re: -2, sb: 1.58, la: [-40, 0, 20], le: -120, rt: [38, 0, -7], rk: 8, lt: [-40, 0, 7], lk: 42 }) },
  hook: { s: 11, a: 4, r: 15, R: 1.12, m: .022, part: 'foreR', w: pz({ yaw: -28, tor: [0, -34, 8], ra: [-60, 0, -80], re: -60 }), h: pz({ yaw: 34, tor: [14, 54, -8], hed: [-6, -44, 0], ra: [-88, 0, -8], re: -48, sb: 1.57, la: [-30, 0, 30], le: -110, rt: [34, 0, -7], rk: 14 }) },
  overhand: { s: 18, a: 4, r: 18, R: 1.18, m: .03, part: 'foreR', w: pz({ yaw: -20, tor: [-18, -20, 0], hed: [10, 20, 0], ra: [-190, 0, -20], re: -50, la: [-70, 0, 20] }), h: pz({ yaw: 24, tor: [44, 26, 0], hed: [-34, -14, 0], ra: [-84, 0, 12], re: -4, sb: 1.62, la: [10, 0, 30], le: -60, lt: [-58, 0, 7], lk: 66, rt: [40, 0, -7], rk: 12 }) },
  uppercut: { s: 10, a: 5, r: 24, R: 1.05, m: .02, part: 'foreR', w: pz({ yaw: -10, tor: [36, -30, 0], ra: [10, 0, -24], re: -70, lt: [-80, 0, 12], lk: 106, rt: [-20, 0, -12], rk: 96 }), h: pz({ yaw: 30, tor: [-18, 30, 0], hed: [-28, -20, 0], ra: [-160, 0, 8], re: -20, sb: 1.57, la: [0, 0, 26], le: -90, lt: [-16, 0, 8], lk: 6, rt: [24, 0, -8], rk: 20 }) },
  backfist: { s: 13, a: 4, r: 15, R: 1.2, m: .02, part: 'foreL', spin: -360, w: pz({ tor: [4, -40, 0], la: [-80, 0, -40], le: -100 }), h: pz({ yaw: 6, tor: [4, 10, 0], la: [-88, 0, 34], le: -6, sa: 1.62, ra: [-20, 0, -50], re: -80 }) },
  headbutt: { s: 10, a: 4, r: 14, R: 1.0, m: .034, part: 'head', w: pz({ yaw: 14, tor: [-22, 0, 0], hed: [-28, 6, 0], la: [10, 0, 34], le: -70, ra: [16, 0, -34], re: -70 }), h: pz({ yaw: 26, tor: [44, 0, 0], hed: [24, 0, 0], la: [40, 0, 30], le: -50, ra: [44, 0, -30], re: -50, lt: [-54, 0, 7], lk: 48, rt: [40, 0, -7], rk: 10 }) },
  bite: { s: 12, a: 4, r: 15, R: 1.1, m: .036, part: 'head', w: pz({ yaw: 16, tor: [-10, 0, 0], hed: [-20, 0, 0], jaw: 46, la: [-60, 0, 50], le: -60, ra: [-60, 0, -50], re: -60 }), h: pz({ yaw: 26, tor: [44, 0, 0], hed: [-34, 0, 0], jaw: -2, la: [-70, 0, 40], le: -50, ra: [-70, 0, -40], re: -50, lt: [-60, 0, 7], lk: 56, rt: [44, 0, -7], rk: 10 }) },
  doublepunch: { s: 14, a: 4, r: 18, R: 1.18, m: .03, part: 'foreL', w: pz({ yaw: 16, tor: [-12, 0, 0], la: [10, 0, 26], le: -130, ra: [10, 0, -26], re: -130 }), h: pz({ yaw: 28, tor: [22, 0, 0], hed: [-14, 0, 0], la: [-96, 0, 4], le: -2, ra: [-96, 0, 4], re: -2, sa: 1.57, sb: 1.57, lt: [-56, 0, 7], lk: 54, rt: [42, 0, -7], rk: 8 }) },
  bellybump: { s: 14, a: 6, r: 18, R: .98, m: .05, part: 'chest', w: pz({ yaw: 20, tor: [20, 0, 0], la: [30, 0, 40], ra: [30, 0, -40] }), h: pz({ yaw: 26, tor: [-30, 0, 0], hed: [22, 0, 0], sq: .92, la: [40, 0, 60], le: -40, ra: [40, 0, -60], re: -40, lt: [-40, 0, 12], lk: 20, rt: [36, 0, -12], rk: 14 }) },
  trunkwhip: { s: 13, a: 4, r: 15, R: 1.3, m: .024, part: 'head', w: pz({ yaw: -10, tor: [-10, -30, 0], hed: [-20, -40, 0] }), h: pz({ yaw: 30, tor: [20, 20, 0], hed: [-20, 14, 0], la: [-10, 0, 40], ra: [-10, 0, -40] }) },
  frontkick: { s: 11, a: 4, r: 15, R: 1.24, m: .02, part: 'shinR', w: pz({ yaw: 20, tor: [-6, 0, 0], rt: [-90, 0, -4], rk: 110 }), h: pz({ yaw: 30, tor: [-24, 0, 0], hed: [16, 0, 0], rt: [-98, 0, 4], rk: 4, sr: 1.52, lt: [4, 0, 6], lk: 12, la: [-30, 0, 44], ra: [-10, 0, -50] }) },
  sidekick: { s: 13, a: 4, r: 17, R: 1.34, m: .026, part: 'shinL', w: pz({ yaw: 6, tor: [0, 0, -14], lt: [-90, 0, 20], lk: 120 }), h: pz({ yaw: -34, roll: 0, tor: [-8, 0, -30], hed: [0, 40, 16], lt: [-24, 0, 92], lk: 2, sl: 1.54, rt: [4, 0, -8], rk: 10, la: [-30, 0, 50], ra: [-50, 0, -20] }) },
  roundhouse: { s: 13, a: 4, r: 18, R: 1.28, m: .022, part: 'shinR', w: pz({ yaw: -16, tor: [0, -24, 0], rt: [-30, 0, -50], rk: 100 }), h: pz({ yaw: 78, tor: [-12, 0, 26], hed: [0, -40, 0], rt: [-26, 0, -112], rk: 6, sr: 1.54, lt: [0, 0, 4], lk: 10, la: [-40, 0, 30], ra: [30, 0, -30] }) },
  spinkick: { s: 17, a: 4, r: 20, R: 1.34, m: .03, part: 'shinL', spin: -360, w: pz({ tor: [0, -30, 0], lt: [-70, 0, 12], lk: 100 }), h: pz({ yaw: -30, tor: [-6, 0, -34], hed: [0, 36, 16], lt: [-20, 0, 108], lk: 2, sl: 1.58, rt: [2, 0, -6], rk: 10, la: [-20, 0, 60], ra: [-20, 0, -40] }) },
  kneestrike: { s: 9, a: 4, r: 14, R: .98, m: .034, part: 'shinR', w: pz({ yaw: 10, la: [-110, 0, 10], le: -30, ra: [-110, 0, -10], re: -30, rt: [30, 0, -7], rk: 60 }), h: pz({ yaw: 34, tor: [-10, 0, 0], la: [-40, 0, 20], le: -90, ra: [-40, 0, -20], re: -90, rt: [-116, 0, 2], rk: 122, sr: 1.37, lt: [6, 0, 6], lk: 4 }) },
  axekick: { s: 20, a: 4, r: 18, R: 1.2, m: .03, part: 'shinR', w: pz({ yaw: 26, tor: [-24, 0, 0], rt: [-168, 0, 0], rk: 6, sr: 1.42, lt: [4, 0, 6], lk: 10, la: [-20, 0, 60], ra: [-20, 0, -60] }), h: pz({ yaw: 28, tor: [18, 0, 0], rt: [-66, 0, 2], rk: 2, sr: 1.56, lt: [12, 0, 6], lk: 40, la: [-20, 0, 50], ra: [10, 0, -50] }) },
  lowkick: { s: 9, a: 3, r: 13, R: 1.16, m: .012, part: 'shinR', w: pz({ yaw: -6, rt: [10, 0, -30], rk: 60 }), h: pz({ yaw: 56, tor: [6, -20, 10], rt: [-34, 0, -34], rk: 2, sr: 1.47, lt: [-10, 0, 6], lk: 34 }) },
  sweep: { s: 13, a: 5, r: 21, R: 1.36, m: .012, part: 'shinR', spin: 360, w: pz({ tor: [30, 0, 0], lt: [-92, 0, 18], lk: 126, rt: [-40, 0, -30], rk: 100 }), h: pz({ yaw: 40, tor: [36, -20, 0], hed: [-20, 0, 0], lt: [-88, 0, 18], lk: 128, rt: [-74, 0, -14], rk: 2, sr: 1.57, la: [-20, 0, 60], le: -10, ra: [20, 0, -30] }) },
  stomp: { s: 17, a: 4, r: 19, R: 1.06, m: .03, part: 'shinR', w: pz({ yaw: 20, tor: [-14, 0, 0], rt: [-120, 0, -6], rk: 100, la: [-120, 0, 40], ra: [-120, 0, -40] }), h: pz({ yaw: 26, tor: [30, 0, 0], hed: [-14, 0, 0], rt: [-46, 0, -4], rk: 40, sr: 1.12, lt: [10, 0, 8], lk: 50, la: [-20, 0, 60], ra: [-20, 0, -60] }) },
  hammer: { s: 20, a: 4, r: 21, R: 1.4, m: .03, part: 'foreR', ext: .42, w: pz({ yaw: -14, tor: [-24, -14, 0], hed: [10, 14, 0], ra: [-196, 0, -8], re: -40, la: [-184, 0, 4], le: -56, lt: [-30, 0, 8], lk: 30 }), h: pz({ yaw: 26, tor: [46, 20, 0], hed: [-36, -10, 0], ra: [-98, 0, 10], re: -4, sb: 1.4, la: [-102, 0, -10], le: -24, sa: 1.2, lt: [-62, 0, 7], lk: 68, rt: [42, 0, -7], rk: 12 }) },
  hammerswing: { s: 15, a: 4, r: 18, R: 1.4, m: .026, part: 'foreR', ext: .36, w: pz({ yaw: -36, tor: [4, -44, 6], hed: [0, 40, 0], ra: [-70, 0, -84], re: -40, la: [-60, 0, 0], le: -90 }), h: pz({ yaw: 40, tor: [18, 56, -6], hed: [-8, -46, 0], ra: [-92, 0, -4], re: -14, sb: 1.42, la: [-20, 0, 40], le: -100, lt: [-46, 0, 8], lk: 50, rt: [38, 0, -8], rk: 12 }) },
  quad: { s: 15, a: 4, r: 17, R: 1.2, m: .03, part: 'foreL', w: pz({ yaw: 14, tor: [-20, 0, 0], hed: [8, 0, 0], la: [-150, 0, 40], le: -60, ra: [-150, 0, -40], re: -60 }), h: pz({ yaw: 28, tor: [30, 0, 0], hed: [-20, 0, 0], jaw: 30, la: [-116, 0, 6], le: -4, ra: [-116, 0, 0], re: -4, sa: 1.5, sb: 1.5, lt: [-56, 0, 8], lk: 56, rt: [42, 0, -8], rk: 8 }) },
  tailwhip: { s: 15, a: 5, r: 19, R: 1.36, m: .02, part: 'hips', w: pz({ yaw: 60, tor: [20, 30, 0] }), h: pz({ yaw: -160, tor: [40, 20, 0], hed: [-30, 50, 0], la: [-40, 0, 60], ra: [-40, 0, -60], lt: [-40, 0, 12], lk: 60, rt: [-10, 0, -12], rk: 50 }) },
  cjab: { s: 7, a: 3, r: 10, R: 1.1, m: 0, part: 'foreL', w: mkPose({ la: [-40, 0, 20], le: -130 }, POSE.crouch), h: mkPose({ yaw: 18, la: [-104, 0, 12], le: -2, sa: 1.57 }, POSE.crouch) },
  ckick: { s: 9, a: 3, r: 12, R: 1.2, m: 0, part: 'shinR', w: mkPose({ rt: [-60, 0, -14], rk: 130 }, POSE.crouch), h: mkPose({ yaw: 34, rt: [-78, 0, 2], rk: 2, sr: 1.47, tor: [10, 0, 0] }, POSE.crouch) },
  jpunch: { s: 6, a: 18, r: 6, R: 1.0, m: 0, part: 'foreR', w: mkPose({ ra: [-170, 0, -20], re: -40 }, POSE.jumpUp), h: mkPose({ yaw: 24, tor: [30, 20, 0], ra: [-80, 0, 8], re: -4, sb: 1.57 }, POSE.jumpUp) },
  jkick: { s: 7, a: 20, r: 6, R: 1.14, m: 0, part: 'shinR', w: mkPose({ rt: [-90, 0, 0], rk: 120 }, POSE.jumpUp), h: mkPose({ yaw: 30, tor: [-10, 0, 0], rt: [-66, 0, 2], rk: 4, sr: 1.52, lt: [-60, 0, 8], lk: 120 }, POSE.jumpUp) }
};
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = V3(), _v2 = V3();
// Apply a pose vector to the skeleton. dir is 1 facing right, -1 facing left (mirrored).
function applyPose(M, v, dir, off) {
  const B = M.bones, S = M.S, m = dir, g = k => v[PK[k][0]], lead = m > 0 ? 'L' : 'R', rear = m > 0 ? 'R' : 'L';
  const set = (bn, k, extra = 0) => { const b = B[bn]; if (b.loose) return; const i = PK[k][0]; b.rotation.set((v[i] + extra) * D2R, v[i + 1] * D2R * m, v[i + 2] * D2R * m); };
  B.root.rotation.set(0, 0, 0);
  set('hips', 'hip'); set('chest', 'tor'); set('head', 'hed');
  set('arm' + lead, 'la'); set('arm' + rear, 'ra'); set('leg' + lead, 'lt'); set('leg' + rear, 'rt');
  const one = (bn, a) => { if (!B[bn].loose && !B[bn].parent.loose) B[bn].rotation.set(a * D2R, 0, 0); };
  one('fore' + lead, g('le')); one('fore' + rear, g('re')); one('shin' + lead, g('lk')); one('shin' + rear, g('rk'));
  if (B.jaw) B.jaw.rotation.x = Math.max(-.05, g('jaw') * D2R);
  if (B.pinL) { const a = Math.max(0, g('jaw')) * D2R; B.pinL.rotation.x = B.pinR.rotation.x = -.16 - a; } // a crab's claws open and shut with the jaw
  if (S.shy && !B.head.loose) { const k = clamp((g('sl') - .2) / .6, 0, 1); B.head.scale.setScalar(.3 + .7 * k); B.head.position.set(0, B.head.rest.y - (1 - k) * S.torso * .34, 0); } // short legs mean a turtle has pulled everything in
  if (!B['arm' + lead].loose) B['arm' + lead].scale.set(1, g('sa'), 1); if (!B['arm' + rear].loose) B['arm' + rear].scale.set(1, g('sb'), 1); B['leg' + lead].scale.y = g('sl'); B['leg' + rear].scale.y = g('sr');
  if (B.arm2L) for (const [n, a, e, s] of [[lead, 'la', 'le', 'sa'], [rear, 'ra', 're', 'sb']]) { // the lower arms copy the upper pair, held lower and wider
    const i = PK[a][0], x = n === 'L' ? 1 : -1, k = .55 + .35 * clamp((g(s) - 1) / .5, 0, 1), A = B['arm2' + n]; A.rotation.set(lerp(-34, v[i], k) * D2R, v[i + 1] * D2R * m * k, (lerp(20, v[i + 2] * m * x, k) + 6) * x * D2R); B['fore2' + n].rotation.set(lerp(-74, g(e), k) * D2R, 0, 0); A.scale.set(1, 1 + (g(s) - 1) * .8, 1);
  }
  if (B.weapon) { const h = B['fore' + (B['arm' + rear].loose ? lead : rear)]; if (B.weapon.parent !== h) h.add(B.weapon); B.weapon.rotation.x = clamp((g('sb') - 1) / .4, 0, 1) * 62 * D2R; B.weapon.scale.setScalar(off.toss > 0 ? .001 : 1); if (off.toss > 0) off.toss--; }
  if (B.pincL) for (const [n, e, s] of [[lead, 'le', 'sa'], [rear, 're', 'sb']]) B['pinc' + n].rotation.x = (4 + 40 * clamp((-g(e) - 30) / 60, 0, 1) * (1 - clamp((g(s) - 1) / .3, 0, 1)) + g('jaw') * .5) * D2R; // claws open as the arm draws back and shut as it strikes
  const sq = g('sq') * (off.squash || 1); B.root.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  // plant the lowest foot on the floor
  let hy = S.leg + .06; const free = g('free');
  if (free < .99) {
    let low = 0; _q2.setFromEuler(B.hips.rotation);
    for (const n of ['L', 'R']) { const l = B['leg' + n], s = B['shin' + n]; _q.setFromEuler(l.rotation).premultiply(_q2); _v.set(0, -S.leg / 2 * l.scale.y, 0).applyQuaternion(_q); let y = _v.y; _q.multiply(new THREE.Quaternion().setFromEuler(s.rotation)); _v.set(0, -S.leg / 2 * l.scale.y - S.foot * .55, 0).applyQuaternion(_q); low = Math.min(low, y + _v.y); }
    hy = lerp(-low, hy, free);
  }
  B.hips.position.y = hy;
  const face = 64 * D2R * m;
  M.group.rotation.set(0, 0, 0);
  _e.set(g('lean') * D2R, 0, 0); _q.setFromEuler(_e); M.group.quaternion.setFromEuler(new THREE.Euler(0, face + (g('yaw') + (off.spin || 0)) * D2R * m, 0)).multiply(_q);
  if (g('roll')) M.group.quaternion.multiply(_q.setFromEuler(new THREE.Euler(0, 0, g('roll') * D2R * m)));
  M.group.position.set(off.x, off.y + g('y') * S.scale, off.z || 0); M.group.scale.setScalar(S.scale * (off.scale || 1));
  if (off.tl || off.tr) { // somersaults and rolls turn around the middle of the body: tl head over heels, tr sideways
    const c = _v.set(0, S.leg * .8 + S.torso * .45, 0).multiplyScalar(S.scale * (off.scale || 1)).applyQuaternion(M.group.quaternion), p = M.group.position.add(c); M.group.quaternion.multiply(_q.setFromEuler(_e.set((off.tl || 0) * D2R, 0, (off.tr || 0) * D2R * m))); p.sub(_v.set(0, S.leg * .8 + S.torso * .45, 0).multiplyScalar(S.scale * (off.scale || 1)).applyQuaternion(M.group.quaternion));
  }
  if (off.sx) M.group.scale.multiply(_v.set(...off.sx)); M.U?.uSq.value.set(...(off.sx || [1, 1, 1])).max(_v.set(.03, .03, .03));
  // Guard: both forearms go up in front of the face, whatever the head shape. ikL and ikR reach for a point in the world.
  if (off.guard > .01) {
    const hr = S.head, sn = S.snout || 0, alone = B.armL.loose || B.armR.loose;
    for (const [n, x] of [['L', 1], ['R', -1]]) { const fr = x * m > 0; _t.set(alone ? 0 : x * hr * .36, hr * (.86 + (sn > .5 ? .6 : .26) + (fr ? .06 : -.06)) + (S.neck || 0) * .85, hr * (sn > .5 ? .8 : .86) + S.hand * (fr ? 1.1 : .9)).applyQuaternion(B.head.quaternion).add(B.head.position); armIK(M, n, _t, off.guard, x); }
  }
  if (off.ikL || off.ikR) { M.group.updateMatrixWorld(true); for (const [n, x] of [['L', 1], ['R', -1]]) if (off['ik' + n]) { _t.copy(off['ik' + n]); B.chest.worldToLocal(_t); armIK(M, n, _t, 1, x, 2.4); } }
}
const _t = V3(), _ma = new THREE.Matrix4(), _mb = new THREE.Matrix4(), _ax = [V3(), V3(), V3()];
// Two-bone reach: put the paw of arm n on point t (chest space), elbow low, stretching the arm if it is too short.
function armIK(M, n, t, w, x, max = 1.55) {
  const S = M.S, A = M.bones['arm' + n], E = M.bones['fore' + n]; if (A.loose) return; const l1 = S.arm / 2, l2 = S.arm / 2 + S.hand * .3;
  const d = _v.copy(t).sub(A.position), L = d.length(), k = clamp(L / ((l1 + l2) * .94), 1, max), r = Math.min(L / k, (l1 + l2) * .999), c = clamp((r * r - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1), th = Math.acos(c);
  const basis = (m, h, p) => { const [a, b, q] = _ax; a.copy(h).normalize(); b.copy(p).addScaledVector(a, -p.dot(a)).normalize(); q.crossVectors(a, b); return m.makeBasis(a, b, q); };
  basis(_ma, V3(0, -l1 - l2 * c, l2 * Math.sin(th) + 1e-5), V3(0, -l1, -.001)); _ma.transpose(); basis(_mb, d, V3(x * .3, -1, .5)); _q.setFromRotationMatrix(_mb.multiply(_ma));
  A.quaternion.slerp(_q, w); _q2.setFromEuler(_e.set(-th, 0, 0)); E.quaternion.slerp(_q2, w); const s = lerp(1, k, w); if (max > 2) A.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); else A.scale.set(s, lerp(A.scale.y, k, w), s);
}
// The same pose thrown with the other arm, for fighters who have lost one.
function otherArm(v) { const o = v.slice(); for (const [a, b, n] of [['la', 'ra', 3], ['le', 're', 1], ['sa', 'sb', 1]]) for (let j = 0; j < n; j++) { const s = n === 3 && j ? -1 : 1; o[PK[a][0] + j] = v[PK[b][0] + j] * s; o[PK[b][0] + j] = v[PK[a][0] + j] * s; } return o; }
// Trunkston's trunk under his own control: it runs from his face to T.x ahead of him and T.y up, stretching as far as it must.
// T.k blends from hanging loose to that line, T.w wraps the last piece around whatever is there, or, below zero,
// arches the trunk over so that it comes down from above. T.b sends lumps along it: below zero towards his face, above zero out. Returns the tip.
const TK = { a: [0, 1, 2, 3].map(i => V3(0, -Math.cos((20 + i * 7) * D2R), Math.sin((20 + i * 7) * D2R))), p: Array.from({ length: 5 }, () => V3()), q: Array.from({ length: 5 }, () => V3()), m: new THREE.Matrix4(), l: new THREE.Matrix4(), s: V3(), d: V3(), c: V3(), z: V3() };
function trunkTo(M, T, X, Y, F, time) {
  const B = [0, 1, 2, 3].map(i => M.bones['trunk' + i]), { p, q, m, l, s, d, c, z } = TK, u = B[0].getWorldScale(z).y, n = .195 * u; B.forEach((b, i) => p[i].setFromMatrixPosition(b.matrixWorld)); B[3].localToWorld(p[4].copy(TK.a[3]).multiplyScalar(.2));
  const E = V3(X + F * T.x, Y + T.y, .16), W = Math.max(0, T.w || 0), A = Math.max(0, -(T.w || 0)), lump = T.b || 0; E.z *= 1 - A; d.copy(E).sub(p[0]); const D = d.length(); d.normalize(); q[0].copy(p[0]); q[4].copy(E); const rem = Math.max(.02, D - n), a = Math.min(rem * .34, n * 5); q[1].copy(p[0]).addScaledVector(d, a); q[2].copy(p[0]).addScaledVector(d, a + (rem - a) * .5); q[3].copy(p[0]).addScaledVector(d, rem);
  if (W) { q[3].lerp(c.set(E.x - F * .1, E.y + .04, .42), W); q[4].lerp(c.set(E.x + F * .34, E.y - .1, .4), W); } { const up = Math.max(0, d.y - .4) * u * (1 - A); q[1].x += F * .34 * up; q[2].x += F * .26 * up; } if (A) { q[3].lerp(c.set(E.x - F * .03, E.y + .5 * u, 0), A); q[2].lerp(c.set(lerp(p[0].x, E.x, .72), E.y + .82 * u, .03), A); q[1].lerp(c.set(lerp(p[0].x, E.x, .3), Math.max(p[0].y + .3 * u, lerp(p[0].y, E.y + .8 * u, .72)), .06), A); } const am = Math.min(.05, D * .016) * (1 - W); q[1].y += Math.sin(time * 26) * am; q[2].y += Math.sin(time * 26 - 1.7) * am;
  for (let i = 1; i < 5; i++) p[i].lerp(q[i], T.k);
  B.forEach((b, i) => {
    d.copy(p[i + 1]).sub(p[i]); const L = Math.max(.02, d.length()); d.divideScalar(L); s.setFromMatrixColumn(b.parent.matrixWorld, 0); s.addScaledVector(d, -s.dot(d)); if (s.lengthSq() < 1e-6) s.set(0, 0, 1); s.normalize(); c.crossVectors(s, d);
    const e = TK.a[i], x = z.set(1, 0, 0), g = u * (1 + .5 * Math.abs(lump) * Math.max(0, Math.sin(time * 15 + (lump < 0 ? i : -i) * 1.6))); l.makeBasis(x, e, V3().crossVectors(x, e)).transpose(); m.makeBasis(s.multiplyScalar(g), d.multiplyScalar(L / .195), c.multiplyScalar(g)).multiply(l).setPosition(p[i]);
    b.matrixAutoUpdate = false; b.matrix.copy(b.parent.matrixWorld).invert().multiply(m); b.matrixWorld.copy(m); for (const k of b.children) if (!k.name.startsWith('trunk')) k.updateMatrixWorld(true);
  }); return p[4];
}
// Ears, tails, trunks, capes and scarves lag behind the body.
function stepSprings(M, gustX) {
  for (const s of M.springs) {
    const b = s.bone, par = b.parent; if (!par) continue; par.updateWorldMatrix(false, false);
    const org = _v.copy(b.rest).applyMatrix4(par.matrixWorld), pq = par.getWorldQuaternion(_q), tgt = _v2.copy(s.dir).applyQuaternion(pq).multiplyScalar(s.len).add(org);
    if (!s.pos || s.pos.distanceTo(tgt) > 2) s.pos = tgt.clone();
    s.vel.add(tgt.sub(s.pos).multiplyScalar(s.k)); s.vel.y -= s.g; s.vel.x += gustX; s.vel.multiplyScalar(s.d); s.pos.add(s.vel);
    const d = s.pos.clone().sub(org).normalize(); s.pos.copy(org).addScaledVector(d, s.len);
    d.applyQuaternion(pq.invert()); b.quaternion.setFromUnitVectors(s.dir, d); b.updateMatrixWorld(true);
  }
}
