# Every place that gives, takes or moves things

- **Status:** ready for review
- **Who:** Freddy's Claude
- **Last update:** 2026-12-27
- **Branch:** `claude/nothing-lost-everywhere` (builds on `claude/single-player-round-five`, PR 1211)

All places in the page and on the server that put things in a backpack or a chest, or take them out, were read for two faults: a full backpack, and things that come in stacks.

## Mended (single player)

- **Thrown spears were lost** when you travelled or closed the game while they flew or were stuck in a creature, and when that creature went away alive. How many are out is now in the save
  (`inv.data.spearsOut`, `spearOut`, `spearsBack`). They come back to your backpack, or to the chest when it is full. When the creature goes, they lie where it stood. A spear that breaks is still gone.
- **A pet could be lost while it came out of its soul shard.** It was only yours once its model had loaded, so closing the game or travelling before that lost it. It is yours at once now (`useShard`).

## Read without finding more

Quest rewards, quest chests, supply drops and the phoenix chest, the crafting bench, building and taking down, shops and bankers, the chest and safe pockets, fishing, mining, digging, milking, harvesting, dropping and
taking things and whole backpacks, catching pets and the necromancer. On the server: loot, farm, plants, pets, quests, tools, building, ground items.

## Left as it is

- A display stand that falls because the floor under it is taken down is lost with what is on show. The game warns before that ("will be lost").
- The grinder loses what is still inside it when you leave. It stands nowhere yet (only the test menu places it), so mend that when it is unlocked.
