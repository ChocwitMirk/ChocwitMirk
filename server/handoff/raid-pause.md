# A raid wave no longer stops the server (from L177)

- **Status:** ready for review
- **Who:** Levi's Claude
- **Last update:** 2026-12-29
- **Branch:** `levi/L177-raid-pause`, from `main`

While twenty bots played ([L177](L177.md)) the server stood still for everybody for up to a third of a second (339 ms in the worst case). That was a raid wave: the server looked for
a dry place for all its raiders in one go. By the sea each raider needs up to 16 tries, and each try can look at a circle of 40 m. Since raids belong to Settler's
Isle, a small island, many houses are by the sea.

Now everything else gets a turn before each raider (`spawn` in `src/raids.mjs`). They come to the same kind of places, and as many as before. If the raid ends while a
wave arrives, the rest of the wave stays away. Single player and the page don't change.

| Seven raiders for a base at 31 places by the shore of Settler's Isle | before | now |
|---|---|---|
| Longest pause, worst place | 290 ms | 44 ms |
| Longest pause, place in the middle of the list | 43 ms | 13 ms |

With the bots, the same scenes with raids: 258 and 238 ms before, at most 86 ms now.

New test in `test/raids.test.mjs`: each raider in a turn of its own, and none left behind when the owner signs off as a wave comes in. It fails without the mend. All 1,319 tests
passed on 2026-12-29.
