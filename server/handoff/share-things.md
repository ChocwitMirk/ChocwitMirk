# One backpack, one purse and the same pets for all your classes

- **Status:** ready for review
- **Who:** Freddy's Claude
- **Last update:** 2026-12-28
- **Branch:** `claude/share-things-between-classes`, on top of 1268 ("Play as")

Freddy was asked on 2026-12-28 whether the classes should share backpack, gold and pets, and chose "Share them, worn gear stays per class". It follows from their rule for 1268: "you dont create a whole new character you just switch what class youre playing as".

## The rule, in single player and online

- Shared: the backpack and what is in it, the two safe pockets, coins, the bank account, pets (also in soul shards, and fallen ones), and what belongs to the things themselves: upgrades of an item, farm tools, how worn spears and the net are. Also where you fell last (online), because the backpack lies there: the beacon finds it whoever you play.
- Per class: worn gear, level, skills, attack points, blessings, outfit add-ons, quests and gifts that come once.
- The size of the backpack goes by your highest level, or it would shrink each time you play a low human.
- With two packs the bigger one goes on your back and the other into the backpack.

## Old saves

The first time a save is opened (or somebody comes online), everything the classes had is put together. The class you play keeps its own things first in the backpack. What doesn't fit goes to the chest, and a message says how many things. With more than three pets altogether, the small ones wait in filled soul shards; big ones, which fit no shard, wait on a list (`petsRest`) and join you as soon as there is room. **Somebody who goes back to an older version finds everything on the class they played last.**

## How

`Inventory.shareThings` in the page, called by `setLegend`, so the server does the same: the class being played holds the shared things, and every other class's record has none. Things are moved, never copied. Online only the server does it (`inv.apart` in the page); the page empties the records it left (`handedOver`), as the server did.

## For CM

- Gifts that come once per class (the training net, the MIRN ring, the treasure chests) now all land in the one backpack. I left that as it was.
- A new class can put on what the others carry, if its level allows.

## Checked

- `test/shared-things.test.mjs`: 400 made-up saves with up to five classes, switched four times each: every item, coin and bank account adds up before and after. Pets, pockets and packs too.
- `test/old-saves.test.mjs` now asks that everything the classes had together is still there.
- `tools/lost-line.mjs` (cut connections and failed saves, also while changing class): nothing lost or doubled.
- In the page, single player: an old save with a human and a Knight joined, switched in a temple, with the wolf coming along.
- Online with two test players, by the online thread: an old character with four classes, 358 rounds of quick switches with things put down and picked up, 25 cut connections, a failed save. Nothing lost or doubled. They found that the beacon forgot your body after a switch; that is mended here.
- Not with real players online.
