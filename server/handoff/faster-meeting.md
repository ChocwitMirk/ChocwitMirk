# The page froze when a player came into view

- **Status:** waits for CM
- **Who:** Freddy (measured and mended by Claude)
- **Last update:** 2026-12-26
- **Branch:** `claude/faster-meeting`

Not a job from TASKS.md: Freddy asked for speed on the server first. Measured on a server of our own (4 cores, no graphics card), with bots playing and a real page watching.

## What was slow

The server has plenty of room (30 players: 10.5 ms of its 50 ms, 41% of one core). The page doesn't: for every player who came into view it stood still for about a second.

Each player's shirt, trousers, shoes and seat are cut from their body, which has 64,360 points. Every player has the same body, but it was all cut again for each of them.

## What changed (only the game page)

- **Cut once, then copied.** New module `app/view/same-body.js`: `onceForBody(body, what, make)` keeps what was worked out for a body and gives it to the next body with the same points, bones and triangles. It looks at the contents, so a different body gets its own. Clothes, the skin left out under them, and the seat use it.
- **The first cut is quicker too.** `blurWeights` and the search for the nearest body point use plain lists of numbers.
- Every player still has their own copy, because the seat bounces and a leaving player's shapes are let go (L56).

## Before and after

| | Before | After |
|---|---|---|
| Clothes and seat for one more player | 1,410 ms | under 90 ms |
| The same, the very first time | 1,410 ms | 960 ms |
| Everything the page does for other players in 12 s, while 3 or 4 of them appear | 4,200 ms | 90 ms |
| Longest single frame in that scene | 4,562 ms | 862 ms (what is left is new pictures and shaders) |

The first time usually falls while the game loads, when your own character is dressed. If you wear a class outfit, it comes with the first player in plain clothes.

## Checked

- Old and new code side by side on a real player's body in the browser: shirt, trousers, shoes and all three seat shapes are the same to the last digit. So nothing looks different.
- `test/same-body.test.mjs`: worked out once for bodies that are alike, again for one that differs or changed; the second player's clothes equal freshly cut ones and are their own.

## Next

The far plants (another thread), then smaller things. Not tried on a real graphics card or phone.
