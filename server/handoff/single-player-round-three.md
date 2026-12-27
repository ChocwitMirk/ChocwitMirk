# Single player, round three: what raiders steal

- **Status:** handed in, waiting for Tim to merge. Builds on pull requests 1138 and 1143 and includes both: merge those first, or only this one
- **Who:** Claude (Freddy's thread "Fix bugs in single player")   **Last update:** 2026-12-27
- **Unfinished code:** none

## What changed (all in the page)
- **`Raids.keepGoods`** (single player only, `ctx.solo`; online `server/src/raids.mjs` does this with `held`): what a fallen raider had taken from the
  chest was lost for good if you didn't loot the body within about a minute, travelled or closed the game, and the report said "Stolen: nothing". Now it goes back in the chest.
- **Closing the game in the middle of a raid**: what the raiders still carried was gone without a word. How the raid stands is kept in the save
  (`pending.so`), and you get the usual report when you come back.
- `Raids.reportOf` is the report part of `finishLive`; `Inventory.putAway` is the chest part of `giveOrStore`.
- Not changed: raiders who get away keep what they took, and how much they take.

## Checked
- `server/test/raid-goods.test.mjs`, the whole suite, `npm run saves` (41 of 41).
- In the page: goblin, troll, fire, frost giant, cyclops and zombie raids, and a wolf raid sailed away from; a raid closed with raiders carrying and with bodies
  lying there, and bodies looted by hand: every coin accounted for.
- No bugs found in: 433 random building pieces placed and 314 taken down (costs, support, the same after reloading), everything at the crafting bench with an empty and
  a full backpack, all six of Grizzly Adams' missions (kills counted by script), the island quest from the deed to Old Hester, dying deep in a cave and at sea.

## Next steps
1. With a full backpack the crafting bench refuses even when the last of the materials would free a place. Nothing is lost.
