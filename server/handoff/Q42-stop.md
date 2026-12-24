# Q42: a normal server stop leaves nobody lying outside

- **Status:** ready for review
- **Who:** Claude (accounts thread), in CM's project
- **Last update:** 2026-12-24
- **Branch:** `claude/project-thread-a5wg2g`

**This is the coordinator's pick, not CM's answer.** It was recommended to CM, who hasn't answered yet. To change it back, take
`&& (bed || !ctx.stopping)` out of `fallAsleep` in `server/src/sleepers.mjs`.

## What changed

- Whoever is outside, without a bed, when you stop the server on purpose leaves no sleeping body, as after a crash. They come back where
  they stood with all their things, and get the same rest as with a body (a quarter of a bed's).
- As before: somebody who signs off outside by themselves, or whose connection is lost while the server runs, leaves a body, and it is
  still there after a stop. Whoever is in a bed lies in it, safe, with the full rest. A battle isn't ended by a stop.
- Only the server changed.

## What was tried

`sleepers.test.mjs` asked for a body after a stop. It now asks for none, and for one when she signed off herself before the stop. The new
part fails on the old code. Not tried with two real game windows.
