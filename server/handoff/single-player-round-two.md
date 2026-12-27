# Single player, second round

- **Status:** handed in, waiting for Tim to merge. Builds on pull request 1138 (nothing-lost.md) and includes it: merge that one first, or only this one
- **Who:** Claude (Freddy's thread "Fix bugs in single player")   **Last update:** 2026-12-27
- **Unfinished code:** none

## What changed (all in the page)
- **Two tabs.** The page writes a name of its own to `ll-tab` as it opens (the script right after the online one, before anything reads the save). Only the page
  whose name stands there writes to localStorage. An older one goes on without saving and shows a line with a "Play here" button, which loads the page again. Not online.
- **`Creatures.spawn`**: if you're in another place by the time the model has loaded, the creature is taken away again. The caller still gets it, so nothing that
  writes on it breaks.
- **`Farm.addAnimal`** saves a newborn before its model loads (`waiting`, from 1138).
- **`homeArea` / `saveSpot`** know Settler's Isle, but not when you came by the developer window's teleport.
- **`hqOnArea`** runs again when your class comes on (`hqFor`: whose quest the place was made ready for). On opening the game inv.L isn't your class's yet, so
  the chart's chest, the camps, the lighthouse's light and the house chest were missing. The same trap as in F69.
- **Lighthouse cave**: the chest stays shut while its guards are still loading.
- **`Build.gather`**: a blow counts when any of what it gave fitted.

## Checked
- `server/test/round-two.test.mjs`, the whole suite (1023 of 1023), `npm run saves` (41 of 41).
- In the page, before and after: a Cyclops, a Dragon and a Minotaur loading while you sail; closing the game on Kyra (quest step 3) and Settler's Isle (steps 4 and 6);
  dying on both, with and without closing the game, and getting everything back from the body; two tabs, with 500 gold earned in the second.
- Seven trips between Lootalulu, Kyra and Settler's Isle: no errors, nothing piles up, the pet comes along.

## Next steps
1. If you sail, die within 5 seconds of arriving and close the game before you get up, you wake up on the island before. Your body and message are right.
