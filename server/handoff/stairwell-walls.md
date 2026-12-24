# The walls upstairs around the stairwell stood 25 cm lower (bug list)

- **Status:** ready for review
- **Who:** Levi's Claude
- **Last update:** 2026-12-24
- **Branch:** `levi/stairwell-walls`

## Done

| What was wrong | What it does now |
|---|---|
| A wall, doorframe or window wall over the stairwell stood straight on the wall below, 25 cm lower than the rest, with a step in the wall and a gap under the roof | It stands as high as the walls that stand on the floor. A strip of the same material, 25 cm high, fills the place where the ceiling's edge would be |
| A pillar on a pillar, with no ceiling between them, was 25 cm short in the same way. With the walls right it would no longer have reached the roof | The same height and the same strip |
| Taking out the ceiling under a wall upstairs brought that wall down, even with a wall below it | It stays, and gets the strip. Put the ceiling back and the strip goes |

`stairwell-walls-before-after.jpg`: the same house, before on the left and after on the right. The stairwell is in the corner.

How: walls and pillars go a `STOREY` (3.25 m) above the ones below, with or without a floor there. `Build.sill(p)` says whether a piece needs
the strip, and `Build.sills(p)` updates the pieces that `p` touches when it's added or removed, in the game and on the server. The strip is solid. It's worked
out from what stands there, so nothing new is saved or sent.

## What was tried

| What | How it went |
|---|---|
| Single player: a house of 4 by 3 squares on Settler's Isle, a staircase in the corner, a flat roof, in the game before and after the change | Before: the two walls over the stairwell at 3.00 m, the other twelve at 3.25. After: all fourteen at 3.25, and the gap under the roof is gone |
| A ceiling put into the stairwell and taken out again | Both strips go and come back, nothing falls |
| Online on a test server, built through the game's own build mode: two squares, one ceiling, four walls upstairs; then a ceiling added and taken out | The page and the server have the same pieces, heights and strips after each step |
| A base of 1,315 pieces put down at once in single player | 91 ms, was 81 |
| New tests in `server/test/build.test.mjs` | Pass |
| The whole suite | 619 of 619 pass on v0.7.473. In an earlier run beside other work one raid test (`raids-friends`) failed once; it passed 3 of 3 alone and in the full run after that |

## Good to know

- **Walls that already stand low stay low** until their owner takes them down and builds them again. They stay up, and nothing is built into them. Lifting them by
  itself could push them into a roof that was built at the lower height.
- A tower that was half built without floors before this gets a step where new walls meet old ones, for the same reason.
- A fence over a stairwell still goes straight on the wall below, as before: it has no strip, so it would float.
