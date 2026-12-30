# Speed of v0.7.530 against v0.7.523

- **Status:** done, ready to merge. A report only, nothing in the game is changed
- **Who:** Freddy's Claude, December 29, 2026

**Did the new lights, lamps, quests and the new loading order make the game slower? No, it got lighter everywhere.** So there was nothing to mend.

## One picture, 13 places

The average of the places. "Things drawn" are draw calls. "Page's work" is the time the page needs before the graphics card starts.

| | Things drawn | Page's work, ms |
|---|---|---|
| **Lootalulu**, 6 places, day | 690 to 520 | 13.6 to 11.4 |
| midnight | 598 to 455 | 12.3 to 11.1 |
| midnight, light spell | 600 to 457 | 12.5 to 11.2 |
| **Kyra**, 5 places, day | 333 to 248 | 8.5 to 7.3 |
| midnight | 327 to 243 | 8.4 to 7.2 |
| midnight, light spell | 330 to 246 | 8.5 to 7.3 |
| **Settler's Isle**, empty shore, day | 339 to 193 | 6.3 to 4.5 |
| midnight | 353 to 194 | 5.6 to 5.0 |
| midnight, light spell | 352 to 198 | 6.3 to 4.8 |
| **Settler's Isle**, big furnished house, day | 663 to 351 | 14.8 to 8.4 |
| midnight | 644 to 344 | 13.8 to 6.8 |
| midnight, light spell | 642 to 348 | 14.4 to 7.5 |

- **Most of the gain** is what [lighter-kyra.md](lighter-kyra.md) did. No place draws more things than before.
- **Triangles** are the same, 2.5 million on average, and a little less at the house.
- **The brighter lamps cost nothing extra.** There are 12 point lights in both versions: the lamps near you share them.
- **Great Light costs nothing I could measure.** The light spell above is Practice Light in v0.7.523 and Great Light in v0.7.530. In v0.7.530 alone, switched on and off eight times at four places, the times were the same within their usual swing.
- **Drawing itself,** done here by the processor because there is no graphics card, took the same time in both (within 3%).

## Time to load

| | v0.7.523 | v0.7.530 |
|---|---|---|
| Coming back to Lootalulu, 10 Mbit/s: the real island is there | 26.9, 30.2 and 34.6 s | **22.4, 21.1 and 20.8 s** |
| The same: you can walk | 4.4 to 4.7 s | 4.4 s |
| New player, first visit, 20 Mbit/s: you can walk | 3.8 to 5.1 s | 3.6 to 6.9 s |
| The same: the real island is there, middle of six runs | 13.4 s | 14.3 s |

- **Lootalulu is there about 9 seconds sooner.** That fits [map-before-outfit.md](map-before-outfit.md).
- **For a new player nothing clear changed.** The runs swing from 10 to 28 seconds in both versions on this computer, and the page fetches the same files in the same order.

## Stalls

Walking at eight places all over Lootalulu, 80 seconds, twice round: **3 short stalls in both versions,** the longest 64 and 66 thousandths of a second, all in the first round. None in the second.

## Not tried

- A real graphics card, a phone, two players, crowds of creatures.
- Stalls and loading on Kyra and Settler's Isle.
- The very first cast of Great Light on a real graphics card. The number of lights stays the same when it is cast, so nothing should have to be built again.

Scripts and raw numbers: project files `speed-530/src/` (`s530.js` the places, `gl.js` Great Light on and off, `walk.mjs` the stalls).
