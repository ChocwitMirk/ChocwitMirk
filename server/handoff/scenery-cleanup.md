# Scenery clean-up

- **Status:** waits for Tim
- **Who:** Freddy (built by Claude)
- **Last update:** December 27, 2026
- **Branch:** `claude/scenery-cleanup`

Freddy asked to go on cleaning things up. This part is the scenery: what looked broken on the maps is mended, with no new looks. It isn't a job in TASKS.md.

| What was wrong | Where | Now |
|---|---|---|
| Small holes in the cave walls, with the bright sky in them | Lootalulu (846 pieces of wall), Kyra (134), Home Island (9) | Closed |
| The light, shallow sea stopped at the dark sea in one straight line | Old Mainland, Mainland, Home Island | It gets deeper slowly over 100 m |
| Lava rocks hung off the steep side of the volcano | Kyra, about 20 rocks | They lie in the slope |
| Water lilies lay under the water | Old Mainland | They float |
| Ferns hung about 5 cm above the ground | Lootalulu | They stand on it |

![Before and after](scenery-cleanup.jpg)

## What changed

- **Caves** (`sim/cave-volume.js`, the same in the World Editor): which way a piece of wall faces was guessed from its corners. On a sharp edge the guess could be wrong, and a piece seen from behind isn't drawn. Now the side with air decides. The corners and the number of triangles are the same.
- **Sea** (`seaShelf` in `view/scene.js`, `SHELF` in `view/water.js`): a map that ends in shallow water gets a sloping sea floor past its edge, and the water is coloured to match. Kyra and Lootalulu end in deep water and get none. The map files are not changed.
- **Lava rocks** (`sunk` in `sim/cmworld.js`): moved down while the map is read, so the page and the server agree on where you bump into them. The three steepest still stand out by 1.6 to 2.5 m on the low side. The World Editor still shows them at their saved height.
- **Lilies** (`addRookDetail`): only those in water are lifted. Those on wet ground stay.
- **Ferns:** 15 cm lower, in the game and in the World Editor.

## Speed

It costs as much to draw as before. The sea floor is one more thing to draw, of 904 to 1,088 triangles, on a picture of 0.5 to 1.6 million.

## How it was searched

About 140 pictures from spots all over Kyra, Lootalulu and the old Mainland, a check of the height of every plant, rock and thing on these maps, and about 100 views drawn three times to find surfaces that flicker (none of these showed a clear case).

## Tests

- `npm test`: 999 of 999, with 5 new ones in `test/scenery.test.mjs`.
- `npm run saves`: 41 ok.
- Both on v0.7.511. After merging v0.7.513 (with PR 1103 and PR 1107) the tests about maps, caves and drawing were run again and pass.

## Not checked

- A real graphics card, a phone, or two players on a server.
- Every corner of every map: the pictures are samples, and the Mainland and Home Island were only looked at for the sea.
