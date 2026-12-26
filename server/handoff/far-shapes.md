# Simpler shapes far away

- **Status:** waits for CM
- **Who:** Freddy (built by Claude)
- **Last update:** 2026-12-26
- **Branch:** `claude/far-plants-cheaper`

Not a job from TASKS.md: Freddy asked that speed comes before new looks. The old Mainland drew up to 10 million triangles a picture. Now it draws about 6 million, and it looks the same.

![Before and after](far-shapes.jpg)

## What it was

The costly "plant" was the small stones on the roads (`Tibia_RoadStones`): 1,440 triangles for a stone of 28 cm, about 5,000 of them, all drawn whole however far away. Walls, boulders, mushrooms and loose stones were alike.

## Numbers

Triangles in one picture with its shadows, 1280 x 720, main (v0.7.510) against the same with this change:

| Map and spot (x, z) | Before | After | Less | Things to draw, before and after |
| --- | --- | --- | --- | --- |
| Old Mainland 0, 0 | 9.96 M | 6.00 M | 40% | 1,107 and 1,120 |
| Old Mainland -59, -168 | 10.36 M | 6.44 M | 38% | 1,208 and 1,238 |
| Old Mainland 60, 40 | 10.34 M | 6.06 M | 41% | 1,207 and 1,228 |
| Lootalulu 100, -150 | 13.00 M | 11.17 M | 14% | 1,428 and 1,412 |
| Lootalulu 0, 120 | 5.34 M | 4.37 M | 18% | 411 and 429 |
| Lootalulu 435, 302 | 0.91 M | 0.86 M | 6% | 237 and 245 |
| Kyra 0, 180 | 5.30 M | 4.25 M | 20% | 639 and 658 |
| Kyra -180, 240 | 7.56 M | 5.99 M | 21% | 1,203 and 1,197 |

## What changed

- `ViewCull` (view/cull.js) draws each copy of a repeated thing with a third, a ninth or a twenty-seventh of its triangles when it is small enough on the screen (`liteStep`). It changes back a little nearer than it changed, so it doesn't flicker on the line.
- The lighter shapes come from the page's own `liteLists` (made for the creatures), one after the other in the background. After you arrive that took about 10 s on the old Mainland and 20 s on Lootalulu on a computer without a graphics card. Until then everything is drawn whole, as before.
- That work waits until the pictures have come smoothly for 4 seconds in a new place (or 15 seconds, on a computer where they never do). Done right away it slowed the first seconds after entering by one to two seconds (found by "Playtest online server for bugs").
- `liteLists` can now also read the old Mainland's shapes, which are stored in small whole numbers. Creatures are unchanged.
- A lighter shape is only used when it covers the same from 14 sides (`liteGood`). Trees, bushes, grass and ferns got thin and some of Kyra's town houses lost part of the roof, so those stay whole.
- A lighter shape is left out when it saves less than one more thing to draw costs (`liteJoin`, a guess of 6,000 triangles).

## Does it look the same?

- The same moment drawn both ways at the eight spots: at most 0.08% of the pixels differ by more than 16 of 255.
- Every lighter shape alone, at the distance where it takes over, from three sides (95 of them): 80 show no difference you could see. The largest differences are on a clay pot and one landmark (`tibia.landmark.2229`), both about 30 pixels wide there, with up to 7.5% of their picture changed.

## What still costs a lot

- A character's body is 115,000 triangles, drawn again for its shadow. Not touched here: "Playtest online server for bugs" works on how players are dressed.
- Trees and grass, which stay whole. They would need their own far shapes.
- Kyra's blueberry bushes are drawn one by one: about 750 of the 1,200 things to draw at -180, 240.

## Tests

- Three new tests in `smooth.test.mjs`: the steps, a shape that lost a side is refused, and with lighter shapes every copy in view is drawn once with its shadow and color.
- All 995 tests pass on v0.7.511, no unknown names, and all 41 saved games open.

## Not checked

- Pictures a second on a real graphics card or a phone. The numbers are triangles, not time.
- A real walk online with other players. The walking pictures were made before the last, stricter check.

Scripts are in Freddy's project files, `far-shapes/src/`.
