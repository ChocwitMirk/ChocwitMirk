// Procedural skeletal rig (placeholder art) + pose library + blending animator + GLB/GLTF driver.
// Every character is a joint hierarchy; swapping in a skinned GLB replaces the visuals, not the controllers.
(function () {
  const J = G.J = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, shL: 5, elL: 6, haL: 7, shR: 8, elR: 9, haR: 10, thL: 11, knL: 12, ftL: 13, thR: 14, knR: 15, ftR: 16 };
  const ARMJ = new Set([5, 6, 7, 8, 9, 10]); // shoulders, elbows, hands
  const NJ = 17, PN = NJ * 3 + 3; // + hips translation
  const PAIRS = [[5, 8], [6, 9], [7, 10], [11, 14], [12, 15], [13, 16]];

  const P = G.P = {
    N: PN,
    make(o, base) {
      const a = base ? Float32Array.from(base) : new Float32Array(PN);
      for (const k in o) {
        const v = o[k];
        if (k === 'root') { a[51] = v[0]; a[52] = v[1]; a[53] = v[2]; continue; }
        const i = J[k] * 3; a[i] = v[0] || 0; a[i + 1] = v[1] || 0; a[i + 2] = v[2] || 0;
      }
      return a;
    },
    blend(out, a, b, t) { for (let i = 0; i < PN; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; },
    mirror(a) {
      const o = new Float32Array(PN);
      for (let i = 0; i < 5; i++) { o[i * 3] = a[i * 3]; o[i * 3 + 1] = -a[i * 3 + 1]; o[i * 3 + 2] = -a[i * 3 + 2]; }
      for (const [l, r] of PAIRS) for (const [x, y] of [[l, r], [r, l]]) { o[x * 3] = a[y * 3]; o[x * 3 + 1] = -a[y * 3 + 1]; o[x * 3 + 2] = -a[y * 3 + 2]; }
      o[51] = -a[51]; o[52] = a[52]; o[53] = a[53]; return o;
    },
  };

  // ---------------- pose library ----------------
  const S = G.Poses = {};
  S.IDLE = P.make({ spine: [0.02], shL: [0.05, 0, 0.14], elL: [-0.18], shR: [0.05, 0, -0.14], elR: [-0.18], thL: [0, 0, 0.03], thR: [0, 0, -0.03], knL: [0.04], knR: [0.04] });
  S.GUARD = P.make({ root: [0, -0.1, 0], hips: [0, 0.25, 0], spine: [0.12], chest: [0, -0.25, 0], neck: [0, 0.15, 0], head: [0.05, 0.1, 0],
    shL: [-0.75, 0, 0.42], elL: [-2.0], shR: [-0.55, 0, -0.5], elR: [-2.1],
    thL: [-0.35, 0.2, 0.12], knL: [0.55], ftL: [-0.15], thR: [0.25, 0.2, -0.12], knR: [0.45], ftR: [-0.1] });
  S.HOVER = P.make({ spine: [0.05], head: [0.05], shL: [0.1, 0, 0.38], elL: [-0.35], shR: [0.1, 0, -0.38], elR: [-0.35],
    thL: [-0.12, 0, 0.06], knL: [0.25], ftL: [0.5], thR: [-0.45, 0, -0.05], knR: [0.95], ftR: [0.6] });
  S.FLY = P.make({ neck: [-0.55], head: [-0.45], shL: [0.2, 0, 0.18], elL: [-0.2], shR: [0.2, 0, -0.18], elR: [-0.2],
    thL: [0.05, 0, 0.04], knL: [0.25], ftL: [0.7], thR: [0.12, 0, -0.04], knR: [0.4], ftR: [0.7] });
  S.FLYFAST = P.make({ neck: [-0.6], head: [-0.5], chest: [0, 0.1, 0], shR: [-3.05, 0, -0.12], elR: [-0.05], shL: [0.15, 0, 0.08], elL: [-0.1],
    thL: [0.02, 0, 0.02], knL: [0.08], ftL: [0.8], thR: [0.05, 0, -0.02], knR: [0.22], ftR: [0.8] });
  S.FLYSUPER = P.make({ neck: [-0.62], head: [-0.5], chest: [0, 0.12, 0], shR: [-3.1, 0, -0.06], elR: [0], shL: [0.05, 0, 0.03], elL: [-0.05],
    thL: [0, 0, 0.01], knL: [0.02], ftL: [0.9], thR: [0, 0, -0.01], knR: [0.05], ftR: [0.9] });
  S.JUMP = P.make({ spine: [0.1], thL: [-0.9, 0, 0.05], knL: [1.4], thR: [-0.3, 0, -0.05], knR: [0.8], shL: [-0.6, 0, 0.3], shR: [-0.6, 0, -0.3], elL: [-0.9], elR: [-0.9] });
  S.FALL = P.make({ spine: [-0.05], shL: [-0.4, 0, 1.1], elL: [-0.4], shR: [-0.4, 0, -1.1], elR: [-0.4], thL: [-0.4, 0, 0.1], knL: [0.7], thR: [0.1, 0, -0.1], knR: [0.3] });
  S.LAND = P.make({ root: [0, -0.3, 0], spine: [0.35], thL: [-0.8, 0, 0.1], knL: [1.3], thR: [-0.6, 0, -0.1], knR: [1.2], shL: [-0.3, 0, 0.4], shR: [-0.3, 0, -0.4], elL: [-0.5], elR: [-0.5] });
  S.SUPERLAND = P.make({ root: [0, -0.62, 0], spine: [0.55], neck: [-0.35], head: [-0.2], thL: [-1.35, 0, 0.15], knL: [1.55], ftL: [-0.2],
    thR: [0.25, 0, -0.12], knR: [1.9], ftR: [0.8], shR: [-0.75, 0, -0.25], elR: [-0.15], shL: [0.45, 0, 0.75], elL: [-0.3] });
  S.DODGE_L = P.make({ root: [0, -0.25, 0], spine: [0.2, 0, 0.25], thL: [-0.2, 0, 0.6], knL: [0.6], thR: [-0.3, 0, 0.1], knR: [1.1], shL: [-0.3, 0, 0.6], shR: [-0.8, 0, -0.6], elL: [-1.2], elR: [-1.6] });
  S.DODGE_R = P.mirror(S.DODGE_L);
  S.DODGE_B = P.make({ root: [0, -0.2, 0], spine: [-0.25], thL: [-0.6, 0, 0.1], knL: [0.9], thR: [0.3, 0, -0.1], knR: [0.6], shL: [-0.7, 0, 0.5], shR: [-0.7, 0, -0.5], elL: [-1.8], elR: [-1.8] });
  S.ROLL = P.make({ root: [0, -0.45, 0], spine: [0.9], neck: [0.5], thL: [-1.9, 0, 0.1], knL: [2.3], thR: [-1.9, 0, -0.1], knR: [2.3], shL: [-1.2, 0, 0.2], shR: [-1.2, 0, -0.2], elL: [-1.5], elR: [-1.5] });
  S.HIT = P.make({ root: [0, -0.05, -0.1], spine: [-0.35], chest: [0, 0.2, 0], neck: [-0.3], head: [-0.3], shL: [-0.2, 0, 0.8], shR: [0.3, 0, -0.6], elL: [-0.8], elR: [-0.5], thL: [-0.3, 0, 0.1], knL: [0.4] });
  S.STUN = P.make({ root: [0, -0.08, 0], spine: [0.25, 0, 0.1], neck: [0.4], head: [0.3, 0.3, 0], shL: [0.15, 0, 0.15], shR: [0.15, 0, -0.15], elL: [-0.3], elR: [-0.3], thL: [-0.2, 0, 0.08], knL: [0.4], knR: [0.3] });
  S.LIE = P.make({ neck: [0.2], head: [0, 0.5, 0], shL: [-0.3, 0, 1.3], elL: [-0.5], shR: [-0.3, 0, -1.2], elR: [-0.2], thL: [-0.15, 0, 0.25], knL: [0.4], thR: [0.1, 0, -0.2], knR: [0.1] });
  S.BLOCK = P.make({ root: [0, -0.12, 0], spine: [0.15], shL: [-1.3, 0, 0.4], elL: [-1.9], shR: [-1.3, 0, -0.4], elR: [-1.9] }, S.GUARD);
  S.PREP = P.make({ chest: [0, -0.6, 0], hips: [0, -0.2, 0], spine: [-0.1], shR: [0.6, 0, -0.6], elR: [-2.0] }, S.GUARD);
  S.TAUNT = P.make({ spine: [-0.1], head: [-0.2], shL: [-0.6, 0, 1.0], shR: [-0.6, 0, -1.0], elL: [-1.6], elR: [-1.6] }, S.GUARD);
  S.SCOOP = P.make({ root: [0, -0.48, 0], spine: [0.75], neck: [-0.3], shR: [-0.95, 0, -0.2], elR: [-0.25], shL: [-0.4, 0, 0.5], elL: [-0.6], thL: [-1.0, 0, 0.12], knL: [1.45], thR: [-0.45, 0, -0.1], knR: [1.35] });
  S.AIM = P.make({ chest: [0, -0.3, 0], shR: [-1.5, 0.25, -0.1], elR: [-0.1], shL: [-1.2, 0, 0.3], elL: [-1.2] }, S.GUARD);

  const A = (o) => P.make(o, S.GUARD);
  // Attack keyframes: wind-up (anticipation) and strike (impact). Timing lives in combat.js.
  S.ATK = {
    jabL: [A({ chest: [0, -0.45, 0], shL: [-0.9, 0, 0.35], elL: [-2.2] }),
      A({ hips: [0, -0.1, 0], chest: [0, -0.75, 0], spine: [0.2], shL: [-1.55, 0, 0.1], elL: [-0.08], thL: [-0.5, 0.2, 0.12], knL: [0.4] })],
    crossR: [A({ chest: [0, 0.15, 0], shR: [-0.4, 0, -0.45], elR: [-2.3] }),
      A({ root: [0, -0.13, 0.12], hips: [0, 0.45, 0], chest: [0, 0.7, 0], spine: [0.25], shR: [-1.6, 0, -0.08], elR: [-0.05], shL: [-0.6, 0, 0.5], elL: [-2.2], thR: [0.45, 0.2, -0.1], knR: [0.2] })],
    hookL: [A({ chest: [0, -0.7, 0], shL: [-0.8, 0, 1.2], elL: [-1.6] }),
      A({ chest: [0, 0.6, 0], hips: [0, 0.4, 0], spine: [0.15], shL: [-1.5, 0.6, 0.5], elL: [-1.4] })],
    uppercutR: [A({ root: [0, -0.25, 0], spine: [0.35], chest: [0, 0.4, 0], shR: [0.3, 0, -0.3], elR: [-1.9], thL: [-0.6, 0.2, 0.12], knL: [0.9], thR: [0.1, 0.2, -0.12], knR: [0.8] }),
      A({ root: [0, 0.05, 0], spine: [-0.25], chest: [0, -0.35, 0], shR: [-2.7, 0, -0.2], elR: [-0.9], thL: [-0.2, 0.2, 0.1], knL: [0.2], thR: [0.15, 0.2, -0.1], knR: [0.2] })],
    kickR: [A({ spine: [-0.05], thR: [-1.3, 0, -0.05], knR: [1.9] }),
      A({ root: [0, 0.03, 0], spine: [-0.25], thR: [-1.65, 0, -0.05], knR: [0.05], ftR: [0.5], shL: [-0.5, 0, 0.7], shR: [-0.3, 0, -0.7] })],
    roundL: [A({ hips: [0, 1.1, 0], chest: [0, -0.4, 0], thL: [-0.8, 0, 0.6], knL: [1.6] }),
      A({ hips: [0, -0.6, 0], chest: [0, 0.4, 0], spine: [0, 0, -0.3], thL: [-0.6, 0, 1.45], knL: [0.15], ftL: [0.6], thR: [0, 0, -0.05], knR: [0.1], shL: [-0.3, 0, 1.0], shR: [-0.6, 0, -0.9] })],
    elbowR: [A({ chest: [0, -0.3, 0], shR: [-1.1, 0, -0.9], elR: [-2.5] }), A({ chest: [0, 0.85, 0], hips: [0, 0.4, 0], shR: [-1.4, 0.2, -0.2], elR: [-2.6] })],
    kneeL: [A({ shL: [-1.4, 0, 0.3], shR: [-1.4, 0, -0.3], elL: [-0.8], elR: [-0.8] }),
      A({ root: [0, 0.08, 0], spine: [0.25], thL: [-1.75, 0, 0.05], knL: [2.1], ftL: [0.4], shL: [-0.9, 0, 0.15], shR: [-0.9, 0, -0.15], elL: [-1.5], elR: [-1.5] })],
    heavyR: [A({ root: [0, -0.12, -0.1], chest: [0, -0.8, 0], hips: [0, -0.3, 0], spine: [-0.05], shR: [0.7, 0, -0.5], elR: [-1.8] }),
      A({ root: [0, -0.2, 0.25], chest: [0, 0.9, 0], hips: [0, 0.5, 0], spine: [0.35], shR: [-1.6, 0, -0.05], elR: [-0.02], thR: [0.6, 0.2, -0.1], knR: [0.15], thL: [-0.7, 0.2, 0.12], knL: [0.7] })],
    lungeR: [A({ root: [0, -0.15, 0], spine: [0.3], shR: [-0.2, 0, -0.4], elR: [-2.2] }),
      A({ root: [0, -0.22, 0.2], hips: [0, 0.4, 0], chest: [0, 0.6, 0], spine: [0.35], shR: [-1.6, 0, -0.05], elR: [0], thL: [-0.95, 0.2, 0.1], knL: [0.7], thR: [0.65, 0.2, -0.1], knR: [0.1] })],
    stun: [A({ chest: [0, 0, 0], shL: [-0.4, 0, 0.9], elL: [-1.5], shR: [-0.4, 0, -0.9], elR: [-1.5] }),
      A({ hips: [0, 0, 0], chest: [0, 0, 0], spine: [0.2], shL: [-1.55, 0, 0.15], elL: [-0.15], haL: [-1.2], shR: [-1.55, 0, -0.15], elR: [-0.15], haR: [-1.2] })],
    catchL: [A({ chest: [0, -0.4, 0], shL: [-1.2, 0, 0.3], elL: [-1.2] }), A({ chest: [0, -0.5, 0], shL: [-1.45, 0, 0.15], elL: [-0.5] })],
  };
  S.ATK.throwR = [P.make({ hips: [0, -0.35, 0], chest: [0, -0.75, 0], spine: [-0.1], shR: [0.9, 0, -0.7], elR: [-1.7], shL: [-1.3, 0, 0.6], elL: [-0.4], thL: [-0.6, 0.2, 0.12], knL: [0.5] }, S.GUARD),
    P.make({ hips: [0, 0.45, 0], chest: [0, 0.8, 0], spine: [0.35], shR: [-1.75, 0, -0.1], elR: [-0.1], shL: [0.35, 0, 0.45], elL: [-0.5], thR: [0.5, 0.2, -0.1], knR: [0.2], thL: [-0.8, 0.2, 0.12], knL: [0.6] }, S.GUARD)];
  S.ATK.spinR = [P.mirror(S.ATK.roundL[0]), P.mirror(S.ATK.roundL[1])];
  // Candy-cane (two-handed bat) keyframes: hands solved onto the grip, dir = bat direction in body space (+x left, +z forward)
  S.CANE = {
    hold: { pose: P.make({ hips: [0, 0, 0], chest: [0, 0.05, 0], spine: [0], shR: [-0.6, 0.338, 0.367], elR: [-2.34], shL: [-0.242, 0, -1.175], elL: [-1.018] }, S.GUARD), dir: [-0.25, 0.85, -0.45] },
    wind: { pose: P.make({ hips: [0, -0.3, 0], chest: [0, -0.55, 0], spine: [-0.05], shR: [-0.508, -0.3, 1.783], elR: [-2.112], shL: [-2.383, -1.163, -0.8], elL: [-1.528] }, S.GUARD), dir: [-0.55, 0.45, -0.7] },
    mid: { pose: P.make({ hips: [0, -0.05, 0], chest: [0, -0.15, 0], spine: [0.1], shR: [0, -0.525, 1.4], elR: [-1.69], shL: [-0.733, -0.3, -0.8], elL: [-1.354] }, S.GUARD), dir: [-0.95, 0.12, 0.3] },
    contact: { pose: P.make({ hips: [0, 0.15, 0], chest: [0, 0.25, 0], spine: [0.15], shR: [-0.767, 0.638, -0.25], elR: [-1.408], shL: [-1.258, -0.55, -0.85], elL: [-0.975] }, S.GUARD), dir: [0.1, 0.02, 1] },
    follow: { pose: P.make({ hips: [0, 0.4, 0], chest: [0, 0.75, 0], spine: [0.05], shR: [-1.442, 0.775, 0.383], elR: [-1.657], shL: [-1.642, -0.675, -0.95], elL: [-1.343] }, S.GUARD), dir: [0.75, 0.35, -0.55] },
    back: { pose: P.make({ hips: [0, -0.35, 0], chest: [0, -0.7, 0], spine: [0.1], shR: [-0.375, 0, 1.1], elR: [-1.571], shL: [-0.05, 0, -1.125], elL: [-2.08] }, S.GUARD), dir: [-0.8, 0.25, -0.5] },
    over: { pose: P.make({ hips: [0, 0, 0], chest: [0, 0, 0], spine: [-0.25], shR: [-2.3, -0.7, 0.675], elR: [-0.022], shL: [-2.45, -0.65, -0.408], elL: [-0.758] }, S.GUARD), dir: [0, 0.55, -0.83] },
    smash: { pose: P.make({ hips: [0, 0, 0], chest: [0, 0, 0], spine: [0.45], shR: [-0.958, 0.05, 0.592], elR: [-0.91], shL: [-0.183, 0.038, -1.233], elL: [-1.571] }, S.GUARD), dir: [0, -0.5, 0.86] },
  };
  // Impact poses solved so each fist/elbow lands on the target's centreline (checked against the joint layout)
  const FIT = {"jabL": {"hips": -0.05, "chest": -0.38, "sh": [-1.75, 0, 0.05], "el": -0.08}, "crossR": {"hips": 0.22, "chest": 0.35, "sh": [-1.95, 0, -0.15], "el": -0.05}, "hookL": {"hips": -0.25, "chest": -0.4, "sh": [-0.55, -0.7, 1.2], "el": -1.6}, "uppercutR": {"hips": 0.2, "chest": 0.3, "sh": [-1.3, 0, 0.05], "el": -0.9}, "elbowR": {"hips": 0.2, "chest": 0.43, "sh": [-1.9, 0, 0.2], "el": -2.6}, "heavyR": {"hips": 0.25, "chest": 0.45, "sh": [-2.25, 0, -0.1], "el": -0.02}, "lungeR": {"hips": 0.2, "chest": 0.3, "sh": [-1.95, 0, 0], "el": 0}};
  for (const k in FIT) {
    const f = FIT[k], X = S.ATK[k][1], L = /L$/.test(k), sh = (L ? J.shL : J.shR) * 3, el = (L ? J.elL : J.elR) * 3;
    X[J.hips * 3 + 1] = f.hips; X[J.chest * 3 + 1] = f.chest; X[sh] = f.sh[0]; X[sh + 1] = f.sh[1]; X[sh + 2] = f.sh[2]; X[el] = f.el;
  }
  S.ATK.hookL[0][J.chest * 3 + 1] = 0.4; S.ATK.uppercutR[0][J.chest * 3 + 1] = -0.3; // wind-ups twist away from the strike
  S.ATK.flyPunch = [P.make({ neck: [-0.55], head: [-0.4], shR: [-2.0, 0, -0.4], elR: [-1.9], shL: [0.2, 0, 0.3], thL: [0.05], knL: [0.3], thR: [0.1], knR: [0.5], ftL: [0.6], ftR: [0.6] }),
    P.make({ neck: [-0.6], head: [-0.5], chest: [0, 0.3, 0], shR: [-3.1, 0, -0.05], elR: [0], shL: [0.3, 0, 0.2], thL: [0], knL: [0.1], thR: [0.1], knR: [0.2], ftL: [0.8], ftR: [0.8] })];
  S.ATK.airL = [P.make({ chest: [0, -0.4, 0], shL: [-0.9, 0, 0.35], elL: [-2.1], shR: [-0.6, 0, -0.4], elR: [-2] }, S.HOVER), P.make({ chest: [0, -0.7, 0], shL: [-1.6, 0, 0.1], elL: [0], shR: [-0.6, 0, -0.4], elR: [-2] }, S.HOVER)];
  S.ATK.airR = [P.mirror(S.ATK.airL[0]), P.mirror(S.ATK.airL[1])];
  // Frost Shout: drawing in the air, then roaring it out
  S.INHALE = P.make({ root: [0, 0.06, 0], spine: [-0.38], chest: [0, 0, 0], neck: [0.5], head: [0.15], shL: [0.45, 0, 1.0], elL: [-0.6], shR: [0.45, 0, -1.0], elR: [-0.6], thL: [-0.25, 0.15, 0.12], knL: [0.35], thR: [0.2, 0.15, -0.12], knR: [0.3] }, S.GUARD);
  S.SHOUT = P.make({ root: [0, -0.2, 0], spine: [0.38], neck: [-0.3], head: [-0.15], shL: [-1.25, 0, 1.35], elL: [-0.1], haL: [-0.6], shR: [-1.25, 0, -1.35], elR: [-0.1], haR: [-0.6], thL: [-0.85, 0.25, 0.22], knL: [1.05], thR: [0.45, 0.25, -0.22], knR: [0.75] }, S.GUARD);
  // Grapple poses
  S.GRAB = P.make({ spine: [0.12], chest: [0, 0, 0], shL: [-1.35, 0, 0.3], elL: [-1.0], shR: [-1.35, 0, -0.3], elR: [-1.0], root: [0, -0.08, 0], thL: [-0.45, 0.15, 0.1], knL: [0.55], thR: [0.1, 0.15, -0.1], knR: [0.35] }, S.GUARD);
  S.GRABKNEE = P.make({ root: [0, 0.06, 0], spine: [0.3], shL: [-1.2, 0, 0.25], elL: [-1.4], shR: [-1.2, 0, -0.25], elR: [-1.4], thL: [-1.8, 0, 0.05], knL: [2.1], ftL: [0.4], thR: [0.1], knR: [0.15] }, S.GUARD);
  S.LIFT = P.make({ spine: [-0.3], neck: [0.3], shL: [-2.85, 0, 0.35], elL: [-0.45], shR: [-2.85, 0, -0.35], elR: [-0.45], root: [0, -0.05, 0], thL: [-0.35, 0, 0.15], knL: [0.45], thR: [0.25, 0, -0.1], knR: [0.3] });
  S.SLAMD = P.make({ root: [0, -0.4, 0.15], spine: [0.85], neck: [-0.35], shL: [-1.1, 0, 0.25], elL: [-0.2], shR: [-1.1, 0, -0.25], elR: [-0.2], thL: [-1.2, 0, 0.15], knL: [1.6], thR: [0.25, 0, -0.1], knR: [1.3], ftR: [0.6] });
  S.TOSSW = P.make({ hips: [0, -0.5, 0], chest: [0, -0.9, 0], spine: [-0.1], shL: [-0.9, 0, 0.8], elL: [-0.6], shR: [-0.5, 0, -0.9], elR: [-0.9], thL: [-0.5, 0.2, 0.12], knL: [0.6], thR: [0.2], knR: [0.4] }, S.GUARD);
  S.CHOKE = P.make({ root: [0, -0.14, 0], spine: [-0.12], neck: [0.15], shL: [-1.45, 0, -0.55], elL: [-1.9], shR: [-1.45, 0, 0.55], elR: [-1.9], thL: [-0.5, 0.15, 0.12], knL: [0.7], thR: [0.3, 0.15, -0.1], knR: [0.5] }, S.GUARD);
  // held enemies kick and flail; Santa's one-handed throat lift
  S.FLAIL1 = P.make({ spine: [-0.2], neck: [0.3], shL: [-1.9, 0, 0.3], elL: [-1.6], shR: [-1.6, 0, -0.5], elR: [-1.2], thL: [-0.9, 0, 0.1], knL: [1.4], thR: [0.3, 0, -0.1], knR: [0.4], ftL: [0.5], ftR: [0.6] });
  S.FLAIL2 = P.make({ spine: [-0.1], neck: [0.2], shL: [-1.6, 0, 0.5], elL: [-1.2], shR: [-1.9, 0, -0.3], elR: [-1.6], thL: [0.3, 0, 0.1], knL: [0.4], thR: [-0.9, 0, -0.1], knR: [1.4], ftL: [0.6], ftR: [0.5] });
  S.LIMP = P.make({ spine: [0.25], neck: [0.6], shL: [0.15, 0, 0.15], elL: [-0.2], shR: [0.15, 0, -0.15], elR: [-0.2], thL: [-0.1], knL: [0.2], thR: [0.05], knR: [0.15], ftL: [0.6], ftR: [0.6] });
  S.THROATLIFT = P.make({ root: [0, -0.05, 0], spine: [-0.12], chest: [0, 0.25, 0], neck: [0.15], shR: [-2.35, 0, -0.12], elR: [-0.15], haR: [0.3], shL: [-0.3, 0, 0.45], elL: [-1.5], thL: [-0.35, 0.1, 0.12], knL: [0.45], thR: [0.3, 0.1, -0.1], knR: [0.3] }, S.GUARD);
  // Aerial kicks: a chambered snap kick, a spinning roundhouse, and the finishing axe kick that spikes them into the snow
  S.ATK.airKickR = [P.make({ spine: [-0.15], chest: [0, 0.25, 0], thR: [-1.45, 0, -0.05], knR: [2.1], ftR: [0.3], thL: [0.15], knL: [0.6], shL: [-0.8, 0, 0.5], elL: [-1.9], shR: [-0.4, 0, -0.5], elR: [-1.9] }, S.HOVER),
    P.make({ root: [0, 0.05, 0], spine: [-0.35], chest: [0, 0.35, 0], neck: [0.2], thR: [-1.75, 0, -0.05], knR: [0.04], ftR: [0.55], thL: [0.3], knL: [0.5], shL: [-0.4, 0, 1.0], elL: [-1.2], shR: [0.3, 0, -0.9], elR: [-0.6] }, S.HOVER)];
  S.ATK.airSpinL = [P.make({ hips: [0, 1.2, 0], chest: [0, -0.5, 0], thL: [-1.0, 0, 0.6], knL: [1.8], thR: [-0.4], knR: [1.4], shL: [-0.6, 0, 0.9], elL: [-1.6], shR: [-0.6, 0, -0.9], elR: [-1.6] }, S.HOVER),
    P.make({ hips: [0, -0.8, 0], chest: [0, 0.5, 0], spine: [0, 0, -0.45], thL: [-0.55, 0, 1.6], knL: [0.08], ftL: [0.6], thR: [-0.2, 0, -0.15], knR: [0.9], shL: [-0.2, 0, 1.2], elL: [-0.4], shR: [-0.5, 0, -1.1], elR: [-0.8] }, S.HOVER)];
  S.ATK.spike = [P.make({ spine: [-0.45], neck: [0.2], thR: [-2.5, 0, -0.1], knR: [0.15], ftR: [0.2], thL: [0.25], knL: [0.7], shL: [-0.6, 0, 1.1], elL: [-0.9], shR: [-0.3, 0, -1.1], elR: [-0.9] }),
    P.make({ spine: [0.55], neck: [-0.3], thR: [-0.45, 0, -0.1], knR: [0.05], ftR: [0.7], thL: [-1.1], knL: [1.6], shL: [-1.3, 0, 0.6], elL: [-1.2], shR: [-1.3, 0, -0.6], elR: [-1.2] })];
  S.ATK.groundPunch = [P.make({ root: [0, 0.25, 0], spine: [-0.2], shR: [-2.6, 0, -0.3], elR: [-1.2], thL: [-0.9, 0, 0.1], knL: [1.2], thR: [-0.2], knR: [0.6] }),
    P.make({ root: [0, -0.55, 0.15], spine: [0.85], neck: [-0.3], shR: [-0.9, 0, -0.2], elR: [-0.1], shL: [0.4, 0, 0.7], thL: [-1.3, 0, 0.15], knL: [1.6], thR: [0.3, 0, -0.1], knR: [1.9], ftR: [0.8] })];
  S.ATK.slam = [P.make({ spine: [-0.2], shL: [-2.8, 0, 0.5], shR: [-2.8, 0, -0.5], elL: [-0.4], elR: [-0.4], thL: [-0.8, 0, 0.1], knL: [1.2], thR: [-0.4], knR: [0.9] }), S.SUPERLAND];

  // Locomotion cycle: k = 0 idle, 1 walk, 2 run, 3 sprint
  const tmpLoco = new Float32Array(PN);
  G.Anim = {
    loco(out, phase, k, base) {
      const c1 = G.clamp(k - 1, 0, 1), c2 = G.clamp(k - 2, 0, 1);
      const legA = 0.45 + 0.4 * c1 + 0.25 * c2, armA = 0.35 + 0.5 * c1 + 0.35 * c2, elb = -0.25 - 0.9 * c1 - 0.35 * c2, kn = 0.35 + 0.65 * c1 + 0.35 * c2;
      const s = Math.sin(phase), c = Math.cos(phase), t = tmpLoco; t.fill(0);
      t[J.thL * 3] = -s * legA; t[J.thR * 3] = s * legA;
      t[J.knL * 3] = kn * Math.max(0, c) + 0.08; t[J.knR * 3] = kn * Math.max(0, -c) + 0.08;
      t[J.ftL * 3] = -0.2 * Math.max(0, c); t[J.ftR * 3] = -0.2 * Math.max(0, -c);
      t[J.thL * 3 + 2] = 0.04; t[J.thR * 3 + 2] = -0.04;
      t[J.shL * 3] = s * armA; t[J.shR * 3] = -s * armA; t[J.shL * 3 + 2] = 0.12; t[J.shR * 3 + 2] = -0.12;
      t[J.elL * 3] = elb; t[J.elR * 3] = elb;
      t[J.spine * 3] = 0.05 + 0.13 * c1 + 0.2 * c2; t[J.neck * 3] = -0.05 - 0.1 * c2;
      t[J.chest * 3 + 1] = s * 0.12 * (0.5 + c1); t[J.hips * 3 + 1] = -s * 0.1;
      t[52] = -Math.abs(s) * (0.04 + 0.04 * c1) + 0.02 * c1 - 0.05 * c2;
      return P.blend(out, base || S.IDLE, t, G.clamp(k, 0, 1));
    },
    tumble(out, t) {
      out.set(S.FALL);
      out[J.shL * 3] = Math.sin(t * 11) * 1.2; out[J.shR * 3] = Math.cos(t * 9) * 1.2; out[J.shL * 3 + 2] = 1 + Math.sin(t * 7) * 0.5; out[J.shR * 3 + 2] = -1 - Math.cos(t * 8) * 0.5;
      out[J.thL * 3] = Math.sin(t * 8) * 0.8; out[J.thR * 3] = Math.cos(t * 10) * 0.8; out[J.knL * 3] = 0.8 + Math.sin(t * 6) * 0.5; out[J.knR * 3] = 0.8 + Math.cos(t * 7) * 0.5;
      return out;
    },
  };

  // Simple per-joint exponential blend = crossfade between whatever target pose the controller asks for
  G.Animator = class {
    constructor(rig) { this.rig = rig; this.cur = Float32Array.from(S.IDLE); this.tgt = Float32Array.from(S.IDLE); }
    update(dt, rate) { const k = 1 - Math.exp(-rate * dt), c = this.cur, t = this.tgt; for (let i = 0; i < PN; i++) c[i] += (t[i] - c[i]) * k; this.rig.setPose(c); }
    snap() { this.cur.set(this.tgt); this.rig.setPose(this.cur); }
  };

  // ---------------- procedural rig builder ----------------
  const geoCache = {};
  const cyl = (r0, r1, len) => { const k = `c${r0}_${r1}_${len}`; if (!geoCache[k]) { const g = new THREE.CylinderGeometry(r0, r1, len, 12); g.translate(0, -len / 2, 0); geoCache[k] = g; } return geoCache[k]; };
  const sph = () => geoCache.s || (geoCache.s = new THREE.SphereGeometry(1, 18, 12));
  const bx = () => geoCache.b || (geoCache.b = new THREE.BoxGeometry(1, 1, 1));

  G.STYLE = {
    hero: { suit: 0x23282f, suit2: 0x1a1e24, armor: 0xc89b4a, accent: 0xffb347, eye: 0xffc061, head: 'helmet', bulk: 1.08, metal: 0.85 },
    basic: { suit: 0x7a4626, suit2: 0x5a321b, armor: 0x2b2b2d, accent: 0x70ff9a, eye: 0x9cffb0, head: 'mask', bulk: 1 },
    heavy: { suit: 0x6e6a2c, suit2: 0x3d3a18, armor: 0x1f1f22, accent: 0xff5a3c, eye: 0xff7a4d, head: 'mask', bulk: 1.35 },
    defensive: { suit: 0x3a4b59, suit2: 0x26323c, armor: 0x8c8f94, accent: 0x7fd3ff, eye: 0xaee6ff, head: 'mask', bulk: 1.05, shield: true },
    ranged: { suit: 0x4d3b5c, suit2: 0x33273e, armor: 0x2a2a2c, accent: 0xb6ff5a, eye: 0xd2ff8a, head: 'mask', bulk: 0.95, tank: true },
  };

  G.buildRig = function (styleName, scale = 1) {
    const st = G.STYLE[styleName]; const b = st.bulk;
    const M = (c, r = 0.55, m = 0.15, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e ? c : 0x000000, emissiveIntensity: e });
    const suit = M(st.suit, 0.62, 0.2), suit2 = M(st.suit2, 0.7, 0.1), armor = M(st.armor, 0.32, st.metal || 0.6), accent = M(st.accent, 0.3, 0, 2.2), eye = M(st.eye, 0.2, 0, 2.6);
    const root = new THREE.Group(); root.scale.setScalar(scale);
    const joints = []; const meshes = [];
    const joint = (name, parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); (parent || root).add(o); joints[J[name]] = o; return o; };
    const mesh = (parent, geo, mat, px, py, pz, sx, sy, sz, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.scale.set(sx, sy, sz); m.rotation.x = rx; m.castShadow = true; parent.add(m); meshes.push(m); return m; };
    const hips = joint('hips', null, 0, 0, 0), spine = joint('spine', hips, 0, 0.1, 0), chest = joint('chest', spine, 0, 0.2, 0);
    const neck = joint('neck', chest, 0, 0.32, 0), head = joint('head', neck, 0, 0.09, 0);
    mesh(hips, sph(), suit2, 0, -0.02, 0, 0.17 * b, 0.12, 0.125 * b);
    mesh(hips, cyl(0.168 * b, 0.168 * b, 0.05), armor, 0, 0.08, 0, 1, 1, 0.82);
    mesh(spine, sph(), suit, 0, 0.08, 0.005, 0.15 * b, 0.135, 0.115 * b);
    mesh(chest, sph(), suit, 0, 0.14, 0, 0.235 * b, 0.175, 0.155 * b);
    mesh(chest, sph(), suit, 0, 0.18, -0.02, 0.255 * b, 0.15, 0.13 * b);
    mesh(chest, sph(), armor, 0.088 * b, 0.17, 0.085 * b, 0.105 * b, 0.08, 0.06);
    mesh(chest, sph(), armor, -0.088 * b, 0.17, 0.085 * b, 0.105 * b, 0.08, 0.06);
    if (styleName === 'hero') mesh(chest, new THREE.CylinderGeometry(0.05, 0.05, 0.02, 6), accent, 0, 0.12, 0.145 * b, 1, 1, 1, Math.PI / 2);
    else mesh(chest, bx(), armor, 0, 0.05, 0.13 * b, 0.2 * b, 0.05, 0.04);
    mesh(neck, cyl(0.055 * b, 0.06 * b, 0.11), suit, 0, 0.02, 0, 1, 1, 1);
    if (st.head === 'helmet') {
      mesh(head, sph(), suit2, 0, 0.11, 0, 0.115, 0.13, 0.12);
      mesh(head, bx(), eye, 0, 0.13, 0.1, 0.17, 0.032, 0.06);
      mesh(head, bx(), armor, 0, 0.235, -0.01, 0.026, 0.05, 0.19);
      mesh(head, sph(), armor, 0, 0.06, 0.08, 0.07, 0.05, 0.05);
    } else {
      mesh(head, sph(), suit2, 0, 0.11, 0, 0.12, 0.13, 0.125);
      mesh(head, sph(), M(0x161616, 0.5, 0.1), 0, 0.08, 0.075, 0.085, 0.075, 0.07);
      mesh(head, bx(), eye, 0, 0.14, 0.1, 0.15, 0.03, 0.04);
      const f = new THREE.CylinderGeometry(0.035, 0.04, 0.06, 10);
      mesh(head, f, M(st.accent, 0.4, 0.2, 0.25), 0.06, 0.05, 0.13, 1, 1, 1, Math.PI / 2); mesh(head, f, M(st.accent, 0.4, 0.2, 0.25), -0.06, 0.05, 0.13, 1, 1, 1, Math.PI / 2);
    }
    if (st.tank) mesh(chest, cyl(0.07, 0.07, 0.36), accent, 0, 0.32, -0.17, 1, 1, 1);
    for (const sd of [1, -1]) {
      const L = sd > 0 ? 'L' : 'R';
      const sh = joint('sh' + L, chest, 0.25 * sd * b, 0.25, 0), el = joint('el' + L, sh, 0, -0.3, 0), ha = joint('ha' + L, el, 0, -0.27, 0);
      mesh(sh, sph(), armor, 0.015 * sd, 0.01, 0, 0.105 * b, 0.085 * b, 0.1 * b);
      mesh(sh, cyl(0.068 * b, 0.056 * b, 0.3), suit, 0, 0, 0, 1, 1, 1);
      mesh(el, sph(), suit, 0, 0, 0, 0.054 * b, 0.054 * b, 0.054 * b);
      mesh(el, cyl(0.055 * b, 0.046 * b, 0.27), suit, 0, 0, 0, 1, 1, 1);
      mesh(el, cyl(0.06 * b, 0.052 * b, 0.14), armor, 0, -0.12, 0, 1, 1, 1);
      mesh(ha, bx(), armor, 0, -0.04, 0.005, 0.085 * b, 0.095, 0.095 * b);
      if (st.shield && sd > 0) mesh(el, bx(), armor, 0.07, -0.15, 0, 0.04, 0.55, 0.42);
      const th = joint('th' + L, hips, 0.105 * sd * b, -0.06, 0), kn = joint('kn' + L, th, 0, -0.46, 0), ft = joint('ft' + L, kn, 0, -0.44, 0);
      mesh(th, cyl(0.095 * b, 0.068 * b, 0.46), suit, 0, 0, 0, 1, 1, 1);
      mesh(kn, sph(), armor, 0, 0, 0.02, 0.066 * b, 0.066 * b, 0.066 * b);
      mesh(kn, cyl(0.066 * b, 0.05 * b, 0.44), suit, 0, 0, 0, 1, 1, 1);
      mesh(kn, cyl(0.071 * b, 0.066 * b, 0.26), armor, 0, -0.18, 0, 1, 1, 1);
      mesh(ft, bx(), armor, 0, -0.035, 0.06, 0.1 * b, 0.07, 0.235);
    }
    const tv = new THREE.Vector3();
    const rig = {
      root, joints, meshes, hipH: 1.0 * scale, scale, mats: [suit, suit2, armor, accent, eye], accent,
      setPose(a) { for (let i = 0; i < NJ; i++) joints[i].rotation.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]); joints[0].position.set(a[51], a[52], a[53]); },
      handWorld(i, out) { return joints[i ? J.haR : J.haL].getWorldPosition(out); },
      footWorld(out) { return joints[J.ftL].getWorldPosition(out); },
      chestWorld(out) { return joints[J.chest].getWorldPosition(out || tv); },
      setOpacity(o) { for (const m of rig.mats) { m.transparent = o < 1; m.opacity = o; } },
      setVisible(v) { for (const m of meshes) m.visible = v; },
    };
    rig.setPose(S.IDLE);
    return rig;
  };

  // ---------------- GLB/GLTF character swap ----------------
  // The procedural rig keeps running underneath; its pose is retargeted onto the model's skeleton every frame
  // (world-space rotation deltas, rest-pose corrected), so flight, combat and landings all work without clips.
  // Locomotion clips the model brings (walk/run) are blended in on the ground. Works with Rigify and Mixamo names.
  const nm = (s) => (s || '').replace(/[\[\]\.:\/\s_-]/g, '').toLowerCase().replace(/^mixamorig\d*/, '');
  // [my joint, bone name] for the two common humanoid rigs; directions are my rig's rest direction for that segment
  const DIRS = { hips: [0, 1, 0], spine: [0, 1, 0], chest: [0, 1, 0], neck: [0, 1, 0], head: [0, 1, 0], shL: [0, -1, 0], elL: [0, -1, 0], haL: [0, -1, 0], shR: [0, -1, 0], elR: [0, -1, 0], haR: [0, -1, 0],
    thL: [0, -1, 0], knL: [0, -1, 0], ftL: [0, -0.35, 1], thR: [0, -1, 0], knR: [0, -1, 0], ftR: [0, -0.35, 1] };
  const RIGIFY = [['hips', 'spine'], ['spine', 'spine001'], ['spine', 'spine002'], ['chest', 'spine003'], ['neck', 'spine004'], ['head', 'spine005'],
    ['shL', 'upperarml'], ['elL', 'forearml'], ['haL', 'handl'], ['shR', 'upperarmr'], ['elR', 'forearmr'], ['haR', 'handr'],
    ['thL', 'thighl'], ['knL', 'shinl'], ['ftL', 'footl'], ['thR', 'thighr'], ['knR', 'shinr'], ['ftR', 'footr']];
  const MIXAMO = [['hips', 'hips'], ['spine', 'spine'], ['spine', 'spine1'], ['chest', 'spine2'], ['neck', 'neck'], ['head', 'head'],
    ['shL', 'leftarm'], ['elL', 'leftforearm'], ['haL', 'lefthand'], ['shR', 'rightarm'], ['elR', 'rightforearm'], ['haR', 'righthand'],
    ['thL', 'leftupleg'], ['knL', 'leftleg'], ['ftL', 'leftfoot'], ['thR', 'rightupleg'], ['knR', 'rightleg'], ['ftR', 'rightfoot']];
  const CLIPS = { walk: ['walk'], run: ['run', 'jog', 'sprint'] };
  const LOOPS = ['idle', 'guard', 'walk', 'run', 'sprint'];
  const Q = () => new THREE.Quaternion(), qA = Q(), qB = Q(), qInv = Q(), vY = new THREE.Vector3();

  G.GltfHero = class {
    constructor(gltf, rig) {
      this.rig = rig; const obj = (this.obj = gltf.scene);
      if (obj.parent) obj.parent.remove(obj);
      obj.scale.set(1, 1, 1); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0);
      obj.traverse((o) => { if (!o.isBone) return; if (o.userData.bindLocal && o.userData.bindLocal.isQuaternion) { o.quaternion.copy(o.userData.bindLocal); o.position.copy(o.userData.bindPos); } else delete o.userData.bindLocal; });
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj), h = box.max.y - box.min.y || 1, s = 1.95 / h;
      obj.scale.setScalar(s); obj.position.set(0, -box.min.y * s - rig.hipH / rig.scale, 0);
      obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
      rig.root.add(obj);
      const byName = {}; obj.traverse((o) => { if (o.isBone) byName[nm(o.name)] = byName[nm(o.name)] || o; });
      this.map = [];
      const table = byName.hips && byName.leftarm ? MIXAMO : RIGIFY; this.rigType = table === MIXAMO ? 'Mixamo' : 'Rigify';
      for (const [j, name] of table) { const b = byName[name]; if (b && b.isBone && !this.map.some((m) => m.bone === b)) this.map.push({ j: G.J[j], bone: b, dir: new THREE.Vector3(...DIRS[j]).normalize() }); }
      this.ok = this.map.length >= 10;
      const hips = this.map.find((m) => m.j === G.J.hips);
      // face the same way as the procedural rig (its left side is +X)
      const armL = this.map.find((m) => m.j === G.J.shL);
      if (armL) { rig.root.updateMatrixWorld(true); const p = armL.bone.getWorldPosition(new THREE.Vector3()); rig.root.worldToLocal(p); if (p.x < 0) obj.rotation.y = Math.PI; }
      // calibrate against the procedural rest pose
      const zero = new Float32Array(G.P.N); rig.setPose(zero); rig.root.updateMatrixWorld(true);
      rig.root.getWorldQuaternion(qInv).invert();
      this.order = []; const mapped = new Map(this.map.map((m) => [m.bone, m]));
      const top = [];
      obj.traverse((o) => { if (o.isBone && !(o.parent && o.parent.isBone)) top.push(o); });
      const walk = (b) => { this.order.push(b); b.children.forEach((c) => c.isBone && walk(c)); };
      top.forEach(walk);
      for (const b of this.order) {
        if (!b.userData.bindLocal) { b.userData.bindLocal = b.quaternion.clone(); b.userData.bindPos = b.position.clone(); }
        b.userData.rel = Q().copy(qInv).multiply(b.getWorldQuaternion(Q()));
        const m = mapped.get(b);
        if (m) { const d = vY.set(0, 1, 0).applyQuaternion(b.userData.rel).normalize(); m.base = Q().setFromUnitVectors(d, m.dir).multiply(b.userData.rel); }
      }
      for (const b of top) { b.userData.parentRel = Q().copy(qInv).multiply(b.parent.getWorldQuaternion(Q())); const ws = new THREE.Vector3(); b.parent.getWorldScale(ws); b.userData.parentScale = ws.x / rig.root.scale.x; }
      this.mapped = mapped; this.hips = hips && hips.bone;
      // clips: in-place locomotion only (root drift stripped just in case)
      this.mixer = new THREE.AnimationMixer(obj); this.clips = {}; this.clipNames = (gltf.animations || []).map((c) => c.name);
      const rootN = this.hips ? nm(this.hips.name) : '';
      for (const k in CLIPS) {
        const c = (gltf.animations || []).find((a) => !a.name.startsWith('g_') && CLIPS[k].some((w) => a.name.toLowerCase().includes(w)) && !/flip|jump|backflip/i.test(a.name));
        if (!c) continue;
        for (const tr of c.tracks) if (tr.name.endsWith('.position') && nm(tr.name.slice(0, -9)) === rootN) { const v = tr.values; for (let i = 3; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } }
        const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); this.clips[k] = { a, dur: c.duration };
      }
      this.w = {}; for (const k in this.clips) this.w[k] = 0;
      // Mocap library (Santa): clips named g_<role>, with impact times measured offline (assets/santa.js meta)
      this.lib = {}; const meta = (window.G_GLB_META || {})[gltf.metaKey] || {};
      for (const c of gltf.animations || []) if (c.name.startsWith('g_')) {
        const role = c.name.slice(2), a = this.mixer.clipAction(c);
        this.lib[role] = { a, dur: c.duration, impact: meta[role] ? meta[role].impact : c.duration * 0.4 };
        if (LOOPS.includes(role)) { a.setLoop(THREE.LoopRepeat); a.play(); a.setEffectiveWeight(0); }
        else if (c.clone) this.lib[role].b = this.mixer.clipAction(c.clone()); // a twin, so the same move can crossfade into itself (jab → jab)
      }
      this.libMode = Object.keys(this.lib).length > 0; this.lw = {}; LOOPS.forEach((r) => (this.lw[r] = 0)); this.ow = 0; this.shot = null; this.lastAct = null;
      this.clipQ = new Map(); this.clipP = new THREE.Vector3();
    }
    // Which mocap clip (if any) plays for the current combat action, and how far away its impact frame is.
    planFor(act, p) {
      const L = this.lib;
      if (p.mode === 'flight' && act.kind !== 'hit') return null; // airborne moves stay procedural
      switch (act.kind) {
        case 'attack': case 'special': {
          if (act.def.aerial || act.def.homing) return null;
          const key = act.name === 'beatL' ? 'jabL' : act.name === 'beatR' ? 'crossR' : act.name;
          return L[key] ? { key, hitIn: (act.def.hit - act.t) / act.mul } : null;
        }
        case 'counter': { const i = act.idx(); return { key: ['crossR', 'heavyR', 'kickR'][i % 3], hitIn: act.times[i] - act.t }; }
        case 'dodge': return act.type === 'air' ? null : { key: act.type === 'roll' ? 'roll' : 'dodge', fit: act.dur };
        case 'hit': return { key: 'hit', fit: act.dur };
        case 'stun': return { key: 'stun', hitIn: 0.15 - act.t };
        case 'takedown': return { key: 'takedown', hitIn: 0.47 - act.t };
        case 'shock': return { key: 'stomp', hitIn: 0.13 - act.t };
        case 'whiff': return { key: 'crossR', hitIn: 0.12 };
        case 'scoop': return { key: 'scoop', hitIn: 0.24 - act.t };
        case 'throw': return { key: 'throw', hitIn: 0.17 - act.t };
        case 'charge': return { key: 'charge', loop: true };
        case 'qtewin': return { key: 'heavyR', hitIn: 0.12 - act.t };
        case 'grab': { // grapple moves use the mocap library; the hold itself is a procedural pose
          if (act.move === 'slam') return L.gslam ? { key: 'gslam', start: G.GRAB.slamFrom, speed: G.GRAB.slamSpeed } : null;
          if (act.move === 'toss') return L.gtoss ? { key: 'gtoss', start: G.GRAB.tossFrom, speed: G.GRAB.tossSpeed } : null;
          if (!act.move && act.kneeT < 0.3) return act.knees >= 3 ? { key: 'kickR', hitIn: 0.16 - act.kneeT } : { key: 'kneeL', hitIn: 0.12 - act.kneeT };
          return null;
        }
      }
      return null;
    }
    startShot(key, hitIn, fit, act, loop, from, speed) {
      const c = this.lib[key]; if (!c) return;
      let k, start = 0;
      if (from != null) { start = from; k = speed || 1; }
      else if (loop) k = 1;
      else if (fit) k = G.clamp((c.dur * 0.85) / fit, 1, 4);
      else { // squeeze the wind-up so the clip's impact frame lands exactly when the game deals damage
        hitIn = Math.max(0.04, hitIn); k = c.impact / hitIn;
        if (k > 2.2) { k = 2.2; start = c.impact - hitIn * 2.2; } else if (k < 1) { k = 1; start = Math.max(0, c.impact - hitIn); }
      }
      // crossfade: the outgoing shot keeps its pose and fades over ~0.12 s while the new one fades in
      let a = c.a;
      if (this.shot) {
        if (this.prev) this.prev.a.stop();
        if (this.ow > 0.02) { this.prev = { a: this.shot.a, w: this.ow }; if (this.shot.a === c.a && c.b) a = c.b; } else { this.shot.a.stop(); this.prev = null; }
        this.ow = 0;
      }
      a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1); a.clampWhenFinished = !loop; a.time = start; a.timeScale = k; a.play(); a.setEffectiveWeight(0);
      this.shot = { a, act, age: 0, len: loop ? Infinity : (c.dur - start) / k };
    }
    cheer() { if (this.libMode && this.lib.victory && !this.shot) this.startShot('victory', 0.4, null, null); }
    updateLib(dt, p) {
      const act = p.combat.action, idx = act && act.kind === 'counter' ? act.idx() : act && act.phase != null ? act.phase : -1;
      if (act !== this.lastAct || idx !== this.lastIdx) {
        this.lastAct = act; this.lastIdx = idx;
        const plan = act ? this.planFor(act, p) : null;
        if (plan) this.startShot(plan.key, plan.hitIn, plan.fit, act, plan.loop, plan.start, plan.speed);
        else if (this.shot && this.shot.act) this.shot.ending = true;
      }
      if (this.shot) {
        const sh = this.shot; sh.age += dt;
        if (sh.act && act !== sh.act) sh.ending = true;
        if (!sh.act && (p.mode !== 'ground' || Math.hypot(p.vel.x, p.vel.z) > 0.5)) sh.ending = true; // a cheer gives way to movement
        const live = !sh.ending && sh.age < sh.len + (sh.act ? 0.3 : 0);
        this.ow = live ? Math.min(1, this.ow + dt / 0.09) : Math.max(0, this.ow - dt / 0.16);
        if (!live && this.ow <= 0) { sh.a.stop(); this.shot = null; this.ow = 0; }
      }
      if (this.prev) { this.prev.w -= dt / 0.12; if (this.prev.w <= 0) { this.prev.a.stop(); this.prev = null; } }
      const hs = Math.hypot(p.vel.x, p.vel.z), st = p.animState, grounded = p.mode === 'ground' && !p.lock && !act;
      const want = !grounded ? null : st === 'idle' ? (p.combat.inCombat ? 'guard' : 'idle') : st === 'walk' || st === 'run' || st === 'sprint' ? st : null;
      let total = this.ow + (this.prev ? this.prev.w : 0);
      for (const r of LOOPS) { if (!this.lib[r]) continue; this.lw[r] = G.damp(this.lw[r], r === want ? 1 : 0, 8, dt); total += this.lw[r]; }
      const L = this.lib;
      if (L.walk) L.walk.a.timeScale = G.clamp(hs / 1.35, 0.5, 1.8);
      if (L.run) L.run.a.timeScale = G.clamp(hs / 4.2, 0.7, 2.2);
      if (L.sprint) L.sprint.a.timeScale = G.clamp(hs / 9.5, 0.7, 1.6);
      const norm = total > 1e-4 ? 1 / total : 0; // the mixer blends toward bind pose below weight 1, so normalise
      for (const r of LOOPS) if (L[r]) L[r].a.setEffectiveWeight(this.lw[r] * norm);
      if (this.shot) this.shot.a.setEffectiveWeight(this.ow * norm);
      if (this.prev) this.prev.a.setEffectiveWeight(this.prev.w * norm);
      return Math.min(1, total);
    }
    update(dt, p) {
      if (!this.ok) return;
      const rig = this.rig, st = p.animState, hs = Math.hypot(p.vel.x, p.vel.z);
      let any = 0;
      if (this.libMode) any = this.updateLib(dt, p);
      else {
        const ground = p.mode === 'ground' && !p.combat.action && !p.lock;
        const want = { walk: ground && st === 'walk' ? 1 : 0, run: ground && (st === 'run' || st === 'sprint') ? 1 : 0 };
        for (const k in this.clips) {
          this.w[k] = G.damp(this.w[k], want[k] || 0, 10, dt); any = Math.max(any, this.w[k]);
          const c = this.clips[k]; c.a.setEffectiveWeight(this.w[k]);
          c.a.setEffectiveTimeScale(k === 'walk' ? G.clamp(hs / 1.35, 0.5, 1.8) : G.clamp(hs / 4.2, 0.7, 2.4));
        }
      }
      if (any > 0.01) {
        this.mixer.update(dt);
        for (const b of this.order) { let q = this.clipQ.get(b); if (!q) this.clipQ.set(b, (q = Q())); q.copy(b.quaternion); }
        if (this.hips) this.clipP.copy(this.hips.position);
      }
      // retarget the procedural pose
      rig.root.updateMatrixWorld(true); rig.root.getWorldQuaternion(qInv).invert();
      const J = rig.joints, rels = this._rels || (this._rels = new Map());
      for (const b of this.order) {
        const parentRel = b.parent && b.parent.isBone ? rels.get(b.parent) : b.userData.parentRel;
        let rel = rels.get(b); if (!rel) rels.set(b, (rel = Q()));
        const m = this.mapped.get(b);
        if (m) {
          rel.copy(qInv).multiply(J[m.j].getWorldQuaternion(qA)).multiply(m.base);
          b.quaternion.copy(qB.copy(parentRel).invert().multiply(rel));
        } else { b.quaternion.copy(b.userData.bindLocal); rel.copy(parentRel).multiply(b.quaternion); }
        if (any > 0.01) { const cq = this.clipQ.get(b); if (cq && !(p.armHold && m && ARMJ.has(m.j))) b.quaternion.slerp(cq, any); } // arms stay on the cane grip
      }
      if (this.hips) {
        const off = vY.set(rig.joints[0].position.x, rig.joints[0].position.y, rig.joints[0].position.z);
        off.applyQuaternion(qB.copy(this.hips.userData.parentRel).invert()).divideScalar(this.hips.userData.parentScale || 1);
        this.hips.position.copy(this.hips.userData.bindPos).add(off);
        if (any > 0.01) this.hips.position.lerp(this.clipP, any);
      }
    }
  };
})();
