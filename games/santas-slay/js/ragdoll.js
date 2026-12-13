// Ragdoll: knocked-flying and knocked-down enemies go limp. Every joint is a loose, springy hinge driven by the hit
// (whiplash, flailing limbs), by gravity while they tumble, and by the slap of hitting the snow, so bodies bounce,
// flop and sprawl a little differently every time instead of snapping into one canned "lying down" pose.
(() => {
  const J = G.J, S = G.Poses, N = G.P.N;
  const LIMB_SW = ['shL', 'shR', 'thL', 'thR'], LIMB_BEND = ['elL', 'elR', 'knL', 'knR'];
  const lim = (q, j, ax, lo, hi) => { const i = J[j] * 3 + ax; if (q[i] < lo) q[i] = lo; else if (q[i] > hi) q[i] = hi; };

  G.Rag = {
    get(e) { return e.rag || (e.rag = { q: new Float32Array(N), v: new Float32Array(N), sprawl: new Float32Array(N), fl: new Float32Array(N), on: false, t: 0, seed: 0 }); },
    start(e, power = 1) {
      const r = this.get(e), q = r.q, v = r.v; if (!r.on) { q.set(e.anim.cur); v.fill(0); }
      r.on = true; r.t = 0; r.seed = Math.random() * 100; const s = G.clamp(power, 0.4, 1.8);
      // whiplash: the head and spine snap back, the limbs fling out
      v[J.spine * 3] -= 5 * s; v[J.chest * 3] -= 3 * s; v[J.neck * 3] -= 8 * s; v[J.head * 3] -= 6 * s;
      for (const j of LIMB_SW) { const i = J[j] * 3; v[i] += G.rand(-7, 4) * s; v[i + 2] += (j.endsWith('L') ? 1 : -1) * G.rand(2, 8) * s; }
      for (const j of LIMB_BEND) v[J[j] * 3] += G.rand(-5, 5) * s;
      // a sprawl to settle into: arms and legs splayed every which way
      const sp = r.sprawl; sp.set(S.LIE);
      sp[J.shL * 3] = G.rand(-1.4, 0.4); sp[J.shL * 3 + 2] = G.rand(0.6, 2.2); sp[J.elL * 3] = G.rand(-1.4, -0.1);
      sp[J.shR * 3] = G.rand(-1.4, 0.4); sp[J.shR * 3 + 2] = -G.rand(0.6, 2.2); sp[J.elR * 3] = G.rand(-1.4, -0.1);
      sp[J.thL * 3] = G.rand(-0.6, 0.2); sp[J.thL * 3 + 2] = G.rand(0.1, 0.6); sp[J.knL * 3] = G.rand(0, 1.2);
      sp[J.thR * 3] = G.rand(-0.6, 0.2); sp[J.thR * 3 + 2] = -G.rand(0.1, 0.6); sp[J.knR * 3] = G.rand(0, 1.2);
      sp[J.head * 3 + 1] = G.rand(-0.9, 0.9); sp[J.neck * 3] = G.rand(-0.1, 0.4); sp[J.spine * 3 + 2] = G.rand(-0.25, 0.25);
      sp[51] = sp[52] = sp[53] = 0;
    },
    kick(e, power = 0.6) { // another hit while they're already floppy (air juggles)
      const r = this.get(e); if (!r.on) return this.start(e, power); const v = r.v;
      v[J.neck * 3] -= 6 * power; v[J.head * 3] -= 4 * power;
      for (const j of LIMB_SW) { const i = J[j] * 3; v[i] += G.rand(-5, 5) * power; v[i + 2] += G.rand(-4, 4) * power; }
      for (const j of LIMB_BEND) v[J[j] * 3] += G.rand(-4, 4) * power;
    },
    impact(e, imp) { // slamming into the snow: everything slaps down and bounces
      const r = this.get(e); if (!r.on) this.start(e, 0.6); const v = r.v, s = G.clamp(imp / 12, 0.3, 1.8);
      v[J.neck * 3] += G.rand(4, 9) * s; v[J.head * 3] += G.rand(2, 6) * s; v[J.spine * 3] += G.rand(-3, 3) * s;
      for (const j of LIMB_SW) { const i = J[j] * 3; v[i] += G.rand(-6, 6) * s; v[i + 2] += (j.endsWith('L') ? 1 : -1) * G.rand(1, 6) * s; }
      for (const j of LIMB_BEND) v[J[j] * 3] += G.rand(-6, 6) * s;
    },
    stop(e) { if (e.rag) e.rag.on = false; },
    // run after the animator: overrides its pose with the floppy one
    step(e, dt, lying) {
      const r = this.get(e); if (!r.on) this.start(e, 0.7);
      const q = r.q, v = r.v, tg = r.fl; r.t += dt;
      if (lying) tg.set(r.sprawl);
      else { // tumbling through the air: loose limbs trailing and windmilling
        tg.set(S.FALL); const t = r.t * 7 + r.seed;
        tg[J.shL * 3] += Math.sin(t) * 0.9; tg[J.shR * 3] += Math.sin(t + 2.1) * 0.9; tg[J.thL * 3] += Math.sin(t + 1) * 0.6; tg[J.thR * 3] += Math.sin(t + 3) * 0.6;
        tg[J.elL * 3] -= 0.5 + Math.sin(t * 1.3) * 0.4; tg[J.elR * 3] -= 0.5 + Math.sin(t * 1.3 + 1) * 0.4; tg[J.knL * 3] += 0.5; tg[J.knR * 3] += 0.6;
        tg[J.neck * 3] -= 0.35; tg[J.head * 3] -= 0.2;
      }
      const k = lying ? 30 : 12, c = lying ? 6 : 2.6, n = dt > 0.025 ? 2 : 1, h = dt / n; // floppy, underdamped springs
      for (let s = 0; s < n; s++) for (let i = 0; i < N; i++) { v[i] += ((tg[i] - q[i]) * k - v[i] * c) * h; q[i] += v[i] * h; }
      // joints only bend the way joints bend
      lim(q, 'elL', 0, -2.6, 0.05); lim(q, 'elR', 0, -2.6, 0.05); lim(q, 'knL', 0, -0.05, 2.5); lim(q, 'knR', 0, -0.05, 2.5);
      lim(q, 'neck', 0, -1.0, 0.9); lim(q, 'head', 0, -0.8, 0.8); lim(q, 'spine', 0, -0.9, 0.9);
      if (lying) q[51] = q[52] = q[53] = 0;
      e.anim.cur.set(q); e.anim.tgt.set(q); e.rig.setPose(q);
    },
  };
})();
