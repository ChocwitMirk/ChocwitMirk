# Kyra and Settler's Isle: fewer things to draw

Page only, no server, no rules, no map files. On v0.7.524 with PR 1347 (brighter lights) on top: **merge 1347 first**.

Every separate thing in a picture costs the computer time, however small it is. Many models were still drawn part by part, because their parts have different colors.

| Place | Things drawn before | after |
| --- | --- | --- |
| Kyra, by the start | 283 | 221 |
| Kyra, a street | 391 | 326 |
| Kyra, the bazaar | 301 | 216 |
| Kyra, the desert | 345 | 298 |
| Kyra, the wild (three places) | 498, 384, 299 | 334, 284, 220 |
| Settler's Isle, empty (three places) | 353, 390, 342 | 213, 223, 207 |
| Big house (390 pieces, 90 decorations), outside | 658 | 338 |
| Big house, inside | 638 | 331 |
| Lootalulu (two places), a bonus | 637, 603 | 507, 502 |

Triangles are about the same, except in the big house: 1.25 to 1.07 million outside, 1.08 to 0.89 inside. After building and taking down the big house and three rounds between the maps, the page holds about a third fewer shapes and nearly half the textures. The old page kept 30 textures more each time a house with trophies was built; now it keeps almost none.

## What was done
- `mergeParts` (view/cull.js) joins parts that differ in nothing but their color; the color goes into the shape. Pictures, glass, glowing things, brick walls and what may change by itself stay apart as before. This helps map objects, library objects and what players build.
- Trophies hang still, so they are drawn without bones, all of a kind together (`stillTrophy`).
- Wild mushrooms, supply crates, training dummies, the lens and the bottled ship: in few pieces.
- The stones of all cave mouths together, and single planks of piers together.

## Checked
- 115 pairs of pictures at noon of everything that is joined: 84 on the three maps and 31 decorations. They look the same; what differs is water, moving creatures and light beams.
- Dummies still swing and wobble, and burnt trophies still darken.
- All 1,322 tests were run. One fault was found and mended (plain parts of brick houses). Three tests expected the old number of pieces and now expect the smaller one. After that mend only the six test files about drawing were run again, all passing.

## Left alone
The land itself (about 70 squares a picture; joining them would draw more triangles), light beams, shields at safe houses, drawbridges.

## Not checked
A real graphics card, a phone, two players. The time per picture was not measured, only what is drawn.
