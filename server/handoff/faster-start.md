# Into the game faster on the website

- **Status:** waits for Tim
- **Who:** Freddy (built by Claude)
- **Last update:** December 27, 2026
- **Branch:** `claude/faster-start`, on top of `claude/F143-faster-maps` (merge that one, PR 1139, first)

Freddy asked for speed first. It isn't a job in TASKS.md. Measured was the time from opening the page to standing on your island, and whether the page's memory keeps growing.

## What was slow

Since L107 a page from our server loads what you need first: your character and the map, then the rest. The website did not: about 70 sounds, the title's music and the ground's pictures came at the same time, and on a slow line they held up your character and the island. You could already walk, but without a body, on a stand-in island.

## What changed

- **The website loads in the same order as the server's page.** Only from a folder (`file:`) nothing changes.
- **The title screen's rock and floor pictures** (1.4 MB) come after your character. On a slow line the cave is plain for the first seconds. When they are in, it looks the same as before.
- **The menu's stone pattern** is a small copy (`assets/tex/stone_small.jpg`, 82 KB instead of 614 KB).
- While models are still coming, the website now says so too: "Still loading: 6 models to come".

## Numbers

Seconds from opening the page until your character stands on its real island. The player presses Enter Game and Play at once.

| | 5 Mbit/s before | now | 25 Mbit/s before | now |
|---|---|---|---|---|
| New player | 25 | 17 | 12 | 8 |
| Level 20 on Lootalulu, nothing kept in the browser | 61 | 32 | 19 | 14 |
| New player, opens it again | 11 | 8 | 9 | 10 |
| Level 20 on Lootalulu, opens it again | 12 | 12 | 14 | 11 |

"Before" already has the packed maps of PR 1139. One run each, so one or two seconds mean little. Coming back needs almost no loading. What is left there is the computer building the island, and this one has no graphics card, so a real one should be quicker.

**Memory** (after clearing out what isn't used any more):

| | Start | | | End |
|---|---|---|---|---|
| 15 trips between Settler's Isle, Kyra and Lootalulu, each time on Lootalulu | 132 MB | 153 (round 1) | 156 (round 3) | 154 (round 5) |
| 8 minutes all over Lootalulu | 134 MB | 167 (2:40) | 181 (5:20) | 188 |

Besides this, 390 to 490 MB of map and model data stay about level, growing by 2 MB for each round of three trips. Nothing here is worth mending.

## Tests

- `npm test`: 1,021 of 1,022, with one new. The one that failed is the blueberry test that fails now and then. It passed 4 of 6 times here, and 6 of 6 with the mended test of PR 1134.
- `npm run saves`: 41 ok.
- The title screen was compared in pictures: the same.

## Not checked

- The real website, a phone, Firefox, Safari, a real graphics card.
- Memory over more than 8 minutes in one go.
