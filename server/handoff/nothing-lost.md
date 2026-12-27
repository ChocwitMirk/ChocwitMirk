# Nothing lost when the backpack is full, and other single player finds

- **Status:** handed in, waiting for Tim to merge
- **Who:** Claude (Freddy's thread "Fix bugs in single player")   **Last update:** 2026-12-27
- **Unfinished code:** none

## What changed (all in the page)
- `Inventory.giveOrStore(id, n)`: to the backpack, or all n of it to the chest at home, joining its stack there. It returns false if it
  went to the chest. About 25 places each had their own version of this, and most of them lost or doubled part of a stack. **Use it for anything the
  player has earned or paid for.** `give` alone is for what can stay where it is when the backpack is full (loot, a shop that gives the gold back).
- `mergeStacks` also puts doubled stacks in the chest of an old save together.
- `highest(what, before, after)`: the highest level, magic level and skills a class ever had are kept in `L.best`, so a level lost by dying and won back
  doesn't give its points again. An old save starts counting from the level it has now.
- `gatherPlant` gives all of a plant or nothing.
- `Farm.waiting`: animals and eggs whose model is still loading. They are saved with the rest, and don't appear in the next area.
- `inv.L.petBodies`: your fallen pets' bodies, with the time they have left. Single player only; online the server keeps them.

## Checked
- `server/test/nothing-lost.test.mjs`, the whole test suite, and `npm run saves` (41 of 41).
- In the page: 24,000 random moves between backpack, chest and gear; all 54 spells with every class; every item used once; the shops of 46 characters;
  the conversations on Home Island, Lootalulu, Kyra and Settler's Isle; the island quest's camps; a pet's body after a reload and after a trip.

## Next steps
1. The server has its own copies of the same thing (`giveOrChest` in `server/src/pets.mjs`, two places in `server/src/quests.mjs`). Those give one item at a
   time, so little can be lost, but they could use `inv.giveOrStore` too.
2. A wild creature whose model is still loading when you change area can appear in the next one (`creatures.spawn`). Seen, not mended.
