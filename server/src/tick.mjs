// The world's heartbeat: calls every piece's tick(ctx) 20 times a second.
export const TICKS_PER_SECOND = 20;
const STEP = 1000 / TICKS_PER_SECOND;
const FIRST = ['players', 'creatures', 'combat'];

/** The order pieces tick in: players, creatures, combat, then the rest alphabetically. */
export function tickOrder(names) {
  const rank = (n) => (FIRST.includes(n) ? FIRST.indexOf(n) : FIRST.length);
  return [...names].sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0));
}

/** pieces: Map name -> module. Returns { stop() }. */
export function startTick(ctx, pieces) {
  const run = tickOrder([...pieces.keys()].filter((n) => typeof pieces.get(n).tick === 'function')).map((n) => [n, pieces.get(n)]);
  const lastError = new Map(); // so a piece that fails every tick doesn't write 20 log lines a second
  let timer = null, stopped = false, last = performance.now(), due = last + STEP, lastSlow = -Infinity;

  const failed = (name, e) => {
    const at = performance.now();
    if (at - (lastError.get(name) ?? -Infinity) < 10000) return;
    lastError.set(name, at);
    ctx.log.error(`${name} failed during a tick`, e);
  };
  const step = () => {
    const start = performance.now();
    ctx.tick.now = Date.now();
    ctx.tick.dt = Math.min((start - last) / 1000, 0.25); // after a freeze, don't let anything jump
    ctx.tick.n++;
    last = start;
    for (const [name, piece] of run) {
      try {
        const r = piece.tick(ctx);
        if (typeof r?.then === 'function') r.then(null, (e) => failed(name, e));
      } catch (e) { failed(name, e); }
    }
    const end = performance.now();
    if (end - start > STEP && end - lastSlow > 10000) {
      lastSlow = end;
      ctx.log.warn(`Slow tick: ${Math.round(end - start)} ms (should be under ${STEP})`);
    }
    if (stopped) return;
    due += STEP;
    if (due < end - STEP * 5) due = end; // too far behind to catch up: carry on from here
    timer = setTimeout(step, Math.max(0, due - end));
  };
  timer = setTimeout(step, STEP);
  return { stop() { stopped = true; clearTimeout(timer); } };
}
