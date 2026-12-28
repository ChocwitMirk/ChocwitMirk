# Shadows of people, and people in the distance, are lighter to draw

- **Status:** waits for Tim
- **Who:** Freddy (built by Claude)
- **Last update:** December 27, 2026
- **Branch:** `claude/lighter-shadows`, on top of `claude/flat-walls` (merge PR 1181, 1202, 1216, 1219, then this)

Not a job from TASKS.md: Freddy asked that speed comes before new looks. Everyone near you, and you yourself, threw a shadow in full detail: 115,000 triangles for a bare body and up to 24,000 for each piece of an outfit. Yet a point of the shadow picture is 2 cm wide. Shadows now use a simpler shape. Outfits in the distance get simpler shapes as well, which until now only bodies had.

![Before and after](lighter-shadows.jpg)

## Numbers

Triangles in a whole picture, at 35 spots in play, compared with PR 1219:

| Place | Fewer |
| --- | ---: |
| Carlin | 8 to 12% |
| Svargrond | 9 to 16% |
| Venore | 15 to 21% |
| Darashia | 7 to 35% |
| Dwarven city | 7 to 10% |
| Kyra's city | 17 to 18% |
| Kyra's desert | 9 to 15% |
| Caves | 8 to 31% |

Compared with v0.7.516 and PR 1202, all three speed changes (1216, 1219 and this) save 13 to 46% in towns and the desert, and 44 to 76% in caves.

## What changed

All of it is in the game page:

- `ViewCull._shade` in `app/view/cull.js` swaps the list of triangles only while the shadow picture is drawn, and puts the whole one back right after. The shape has at least 2,500 triangles (`SHADE_LEAST`).
- `BODY_SHARES` has a finer first step, a sixth. Several outfits lost part of their outline at a ninth, so `liteGood` turned that down and they were drawn whole at any distance.
- `BODY_LEAST` is 11,000 instead of 20,000, so capes count too. Statues that heavy are treated the same way.
- `liteLists` keeps its shapes by the steps asked for. A creature and its shadow can ask for different ones.
- The shapes are worked out as before, in the background, a while after you arrive. Until then everything is whole.

## Tests

- `npm test`: 1,104 of 1,104 pass, two of them new.
- `npm run saves`: 41 ok.
- Ten pairs of pictures of the same moment, with whole and with simple shadows: at most 0.3% of the points differ by more than 4 of 255, along the edge of the shadow.
- One dressed person seen from 5 to 40 m, whole and light: the same at 5 m, and from 8 m on single points in the pattern of the clothes differ. At 12 m the tip of the hat has a few darker points.

## Not checked

- The frame rate on a real graphics card, and a phone.
- Other outfits than the Sorcerer's from every distance.
