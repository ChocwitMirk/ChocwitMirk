# What the ground hides is no longer drawn

- **Status:** waits for Tim
- **Who:** Freddy (built by Claude)
- **Last update:** December 27, 2026
- **Branch:** `claude/lighter-caves-and-towns`, on top of `claude/F153-floors-and-towns` (merge PR 1181, then PR 1202, then this)

Not a job from TASKS.md: Freddy asked that speed comes before new looks. In towns the page also drew the caves below them, with all their glowing plants. In caves it also drew the land, the grass and the people above. Nobody could see any of it. Now caves take 35 to 71% fewer triangles, and towns on top of caves up to 31% fewer.

![Before and after](other-side-of-the-ground.jpg)

## Numbers

Triangles in one picture with its shadows, 1280 x 720, creatures left out, 35 spots:

| Where | Before | Now | Less | Things to draw |
|---|---|---|---|---|
| Dwarven city (three spots) | 4.9 to 7.8 M | 4.5 to 6.0 M | 7 to 25% | 980 to 1,438, now 821 to 1,153 |
| Svargrond (three) | 5.5 to 6.5 M | 4.0 to 4.5 M | 27 to 31% | 1,283 to 1,394, now 1,101 to 1,204 |
| Carlin (three) | 3.9 to 7.0 M | 3.6 to 5.2 M | 0 to 25% | 798 to 1,242, now 689 to 1,002 |
| Darashia (three) | 1.1 to 4.9 M | 1.1 to 3.5 M | 0 to 28% | 396 to 864, now 398 to 676 |
| Venore (three) | 1.2 to 1.8 M | the same | 0% | the same |
| Kyra's towns (six) | 1.7 to 5.1 M | 1.5 to 4.6 M | 0 to 14% | 289 to 869, now 238 to 845 |
| Caves on Lootalulu (seven) | 1.7 to 2.6 M | 0.7 to 1.3 M | 38 to 65% | 306 to 445, now 213 to 364 |
| Caves on Kyra (seven) | 1.1 to 2.4 M | 0.5 to 0.7 M | 35 to 71% | 200 to 317, now 88 to 149 |

The pictures above are the same moments with and without the change. They were counted without the lighter far shapes of PR 1103, so their numbers are higher.

## What changed

All in `ViewCull` in `view/cull.js`:

- `_side` says whether the camera is above the ground or in it. A cave made in the World Editor never opens the land: a roof of rock always stays over it, and you go in and out through stairs, holes and ropes that move you. So what is on the other side can't be seen from anywhere, and nothing can pop into view.
- `_apart` hides whole groups at once: the caves with what stands in them (`userData.deep`) from above, the land (`userData.land`) and its grass from below. People and small things go one by one.
- Everything is drawn for the first 5 seconds in a place, so what comes into view then is already on the graphics card.
- It is off where a cave does have an opening, on maps with the old cellars (the old Mainland), and while the camera is just at the ground.

## Does it look the same?

- 35 spots, the same moment both ways: no difference.
- 98 views in caves with the light turned up: 90 the same to the last pixel. In the other 8 the brightness is off by 1 of 255 in under 0.4% of the picture, and by more than 4 in one single dot.
- 32 jumps between caves and towns, comparing the very first picture after each: nothing missing. In a few of them the camera was still above the ground for that one picture.
- On all maps with caves, every corner of every cave wall was checked: all lie at least a metre under the land.

## What still costs a lot

Leaves of tall pines and jungle trees, townspeople close by, and castle walls (15,000 triangles for each piece, a square tower 80,000).

## Tests

- `npm test`: all 1,101 pass, with one new in `smooth.test.mjs`.
- `npm run saves`: the first run had 40 ok and 1 dead, the second 41 ok with nothing changed in between.
- The rule itself takes no measurable time: about 2.0 ms for each picture in the dwarven city and 0.5 ms in a cave, with and without it.

## Not checked

- Pictures a second on a real graphics card or a phone.
- Two players online. Other players are handled like townspeople.

Scripts are in Freddy's project files, `other-side/src/`.
