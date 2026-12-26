# Blueberry bushes together, and people and leaves far away

- **Status:** waits for Tim
- **Who:** Freddy (built by Claude)
- **Last update:** 2026-12-26
- **Branch:** `claude/berry-bushes-cheaper`, on top of PR 1103 (`far-shapes.md`): merge that one first

Not a job from TASKS.md: Freddy asked that speed comes before new looks. Kyra draws up to 36% fewer triangles than with PR 1103 alone, and 451 things instead of 1,197 where many bushes stand. Lootalulu draws up to 26% fewer.

![Before and after](far-bodies-and-bushes.jpg)

## Numbers

Triangles in one picture with its shadows, 1280 x 720:

| Map and spot (x, z) | v0.7.510 | With PR 1103 | With this too | Less than PR 1103 | Things to draw, PR 1103 and now |
| --- | --- | --- | --- | --- | --- |
| Kyra -180, 240 | 7.56 M | 5.99 M | 3.81 M | 36% | 1,197 and 451 |
| Kyra 0, 180 | 5.30 M | 4.25 M | 2.97 M | 30% | 658 and 662 |
| Lootalulu 100, -150 | 13.00 M | 11.17 M | 8.23 M | 26% | 1,412 and 1,410 |
| Lootalulu 0, 120 | 5.34 M | 4.37 M | 3.68 M | 16% | 429 and 431 |
| Lootalulu 435, 302 | 0.91 M | 0.86 M | 0.85 M | 0% | 245 and 238 |
| Old Mainland 0, 0 | 9.96 M | 6.00 M | 5.22 M | 13% | 1,120 and 1,138 |
| Old Mainland -59, -168 | 10.36 M | 6.44 M | 5.61 M | 13% | 1,238 and 1,227 |
| Old Mainland 60, 40 | 10.34 M | 6.06 M | 5.23 M | 14% | 1,228 and 1,232 |

## What changed

- **Blueberry bushes** (`layBushes` in view/resource-props.js): a map's bushes are drawn together, one drawing for each kind of part. Each bush stays in its place unseen, so picking and growing back work as before. The 14 bushes of the first island are still drawn one by one.
- **People** (`_body` in `ViewCull`): a body is 115,322 triangles, drawn again for its dark lining and its shadow, even 100 m away. Far away it now has a 9th or a 27th of them. The lighter shape is only there while the picture is drawn and is taken out right after (`back`), so everything else always finds the whole body. All townspeople share the same two bodies, so it is worked out once for each.
- **Leaves** (`leafLists` in view/lite-models.js): far away each leaf of a round tree, birch, willow or bush becomes two triangles that cover as much as it did.

## Does it look the same?

- The same moment drawn both ways: at most 0.3% of the pixels differ by more than 16 of 255, on leaves against the sky.
- A townsman from in front at 16, 27 and 46 m, and a bush full, picked and grown back from close by: the same to the eye.
- Tried and left out: every other leaf gone and the rest bigger (visible), and flat leaves for pines (too thin from the side).

## What still costs a lot

The land itself, and the leaves of tall jungle trees and pines, which are too big on the screen to change unseen.

## Tests

- The start is as quick as on main: full speed 6.5 to 6.9 s after opening the page, main 6.7 to 7.2 s (5 runs each, nothing drawn).
- Three new tests in `smooth.test.mjs`: leaves cover as much, bushes stand where they stood and picked ones are bare, and a body is whole again after the picture.
- All 999 tests pass, no unknown names, and all 41 saved games open.

## Two players picking

On a local server with two pages, after each step both pages were asked what they hold and draw for the bush. Both always showed the same:

- both pick the same bush at the same moment: one gets the 3 berries, and it is bare for both
- each picks their own bush at the same moment, bushes 2.5 m apart: both bare for both, the others untouched
- one watches from 63 m away, then walks up: bare for them too
- one goes to another map and back, or logs in again: still bare
- berries back on the server (the 5 minutes were cut short): only on that bush, for both, near by and from 60 m away. The server looks every 5 seconds

## Not checked

- Pictures a second on a real graphics card or a phone.
- Other players far away: they go the same way as townspeople, but only townspeople were pictured.

Scripts are in Freddy's project files, `far-shapes/src/`.
