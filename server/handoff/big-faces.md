# Castle and house walls are lighter to draw

- **Status:** waits for Tim
- **Who:** Freddy (built by Claude)
- **Last update:** December 27, 2026
- **Branch:** `claude/flat-walls`, on top of `claude/lighter-caves-and-towns` (merge PR 1181, then PR 1202, then PR 1216, then this)

Not a job from TASKS.md: Freddy asked that speed comes before new looks. The walls of the building kit were a fine grid of small triangles, made for paint. Today the stone or brick texture covers that paint, so the grid costs time and shows nothing. Now each flat stretch of wall is a few large faces, with the same outline, texture and light.

![Before and after](big-faces.jpg)

## Numbers

Triangles in one piece:

| Piece | Before | After |
| --- | ---: | ---: |
| Castle wall | 15,000 | 176 |
| Square castle tower | 80,172 | 588 |
| Round tower with a roof | 6,824 | 4,416 |
| House wall (sandstone, brick, stone) | 3,012 | 40 |
| Wall with a window | 2,664 | 184 |
| Wall with a door | 2,148 | 116 |

Triangles in a whole picture, at 35 spots in play, compared with PR 1216:

| Place | Fewer |
| --- | ---: |
| Kyra's city (3 spots) | 25 to 34% |
| Kyra's desert (3 spots) | 11 to 13% |
| Dwarven city (3 spots) | 8 to 12% |
| Darashia (3 spots) | 0 to 7% |
| Carlin, Svargrond, Venore | 0 to 1% |
| Caves | about the same; two went up by 0.02 to 0.07 million, which I didn't look into |

## What changed

- `bigFaces` in `app/view/lite-models.js` works out the large faces. It keeps the old points and only makes a new list of triangles. Where the texture or the light doesn't run evenly, it keeps the old triangles.
- `simplify` in `app/view/editor-objects.js` swaps the walls once their textures are there. It works about 3 ms at a time, so nothing should stop. The longest single step I measured was 12 ms, once, for the square tower.
- **A fault mended on the way:** at the corners of the square castle towers two walls lay in the same place and flickered through each other. The hidden one is left out now.
- What you bump into, the server and the map files are the same as before.

## Tests

- `npm test`: 1,102 of 1,102 pass. A new one shoots rays at five pieces from all sides, and checks that old and new are hit at the same place. For the four wall pieces it also compares texture and light.
- `npm run saves`: 41 ok.
- Pictures of the old and new walls at the same moment match closely, apart from the corners of the square towers, where the flicker is gone. The largest other difference is about 1% of the points, beside a castle wall.

## Not checked

- The frame rate on a real graphics card, and a phone.
- The World Editor still draws the fine walls.
