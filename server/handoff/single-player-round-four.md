# Single player, fourth round

- **Status:** ready for review
- **Who:** Freddy's Claude
- **Last update:** 2026-12-27
- **Branch:** `claude/single-player-round-four` (builds on `claude/last-standstills`, F148 and F149)

## Mended

- **Coins lost at the banker.** Changing all your coins of one kind (say 2 crystal coins into platinum) with no room for the new ones said "You have no room", and the coins were gone. They stay now. The server uses the same code, so online too.
- **The keeper's old chest was missing from the lighthouse cave** right after you lit the lighthouse. It came only once you had left the island and come back.
- **The house chest stood in your doorway** when you had built your house by the campfire, where Old Hester puts it. It now looks for the nearest place clear of what's built, up to 16 m away, each time you arrive
  (`hqHouseSpot`). On the server your depot opens anywhere within that distance of its usual place (`homeChest` in hq.mjs).

## Tested without finding more

- The Settler's Isle chapters 4 and 5 from the cleared camps to the last quest points, and the lighthouse cave with its guards.
- The bank: 4,000 random things said to a banker and 3,000 payments with a nearly full backpack. No gold lost or made after the fix.
- Everything the shopkeepers sell (with 0, 1, 3 and many free places) and buy (with a full backpack), 427 rows in all. Nothing sells for more than it costs.
- All 27 ladders, holes, stairs and rope spots on Kyra, Lootalulu and Settler's Isle, down and up.
- The settings, backpack, map, skills, ability tree, quest log and outfit windows at three phone sizes (a pretend phone).
