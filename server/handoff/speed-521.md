# Speed of v0.7.521, and a fifth fewer draw calls

Freddy's speed work. Question: did anything since v0.7.519 (on the website) make the game slower? **No.** Measured without a graphics card, so milliseconds are script time only.

## v0.7.519 against v0.7.521

| | v0.7.519 | v0.7.521 |
|---|---|---|
| Triangles, 35 places in towns and caves together | 65.3 million | 65.4 million |
| Draw calls, the same places | 17,578 | 17,647 |
| Script per picture, average of 10 places (two crowds of 20 creatures, the bazaar at night) | 21.6 ms | 20.7 ms |
| New player, real island, 20 Mbit/s, first visit (two runs) | 14.5 and 13.5 s | 15.2 and 13.9 s |
| The same, coming back (average) | 10.7 s | 10.2 s |

These differences are no bigger than between two runs of one version. Two small costs were new:

- With raw food in the bag, the page looked through all the map's models for campfires in every picture (0.1 ms). Mended here.
- Lootalulu's two campfires had a light of their own: 14 point lights instead of 12, and each costs every surface in sight on the graphics card. PR 1322 already took them away, so its glow makes the game lighter, not heavier.

## What was mended

The biggest cost left is the number of separate draw calls.

| Place | Draw calls before | after |
|---|---|---|
| 35 places together | 17,647 | 13,986 (21% fewer) |
| Svargrond, three spots | 1,111 / 1,115 / 1,215 | 738 / 632 / 764 |
| Carlin, three spots | 711 / 1,027 / 946 | 590 / 785 / 698 |
| Caves | 122 to 365 | about the same |

Script per picture (with PR 1322): Svargrond 26.8 to 19.4 and 28.5 to 21.9 ms, Carlin 24.0 to 19.9, forest 26.2 to 20.9. On Kyra there is no clear difference: the bazaar at night came out 2 ms higher in one run and 1.5 to 2 ms lower in two others.

- **Drawn in one go:** street lamps, barrels and anvils on the maps (`attachMapItems`, with L46's `Together`), the 80 icicles on Svargrond's longhouse (`mergeParts` now also joins see-through parts of one material that hide nothing behind them), swimming ropes, and Lootalulu's 62 swamps.
- **Left out when you can't see them:** the mist and splash of all 24 waterfalls were drawn wherever you looked. And falls and rivers that lie wholly in the fog are skipped (`ViewCull._veil`): there they have the fog's own colour on ground of the same colour.
- The Chameleon Rune still copies a barrel or lamp.

## How it was checked

- The same moment with and without the hidden falls, from 7 places: no pixel differs by more than 7 of 255.
- Lamps, barrels, anvils, the longhouse, ropes and swamps, before and after: alike, apart from waves, light beams and glows that move by themselves.
- Mist at the edge of the picture: 16 random views near four falls, no difference.
- Three trips between Kyra and Lootalulu: the number of shapes and textures in memory stays level.
- All 1,295 tests pass, before 1322 was merged in; the ones that touch it were run again after. 41 of 42 old saves were right while the tests ran beside them; the last one (bodies) was right when run again alone.

Not tried: a real graphics card, a phone, two players.

Test: `server/test/drawn-in-one-go.test.mjs`. The World Editor has the same change for the mist.

What is left: about 45 flames in a town are one draw call each, and the land is 60 to 75 squares.
