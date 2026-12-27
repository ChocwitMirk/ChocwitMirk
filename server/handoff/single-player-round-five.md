# Single player, fifth round

- **Status:** ready for review
- **Who:** Freddy's Claude
- **Last update:** 2026-12-27
- **Branch:** `claude/single-player-round-five` (builds on `claude/single-player-round-four`, PR 1207)

## Mended

- **Several of a thing that doesn't stack came as one.** Of a Demon's five assassin stars you got one, and the other four were gone. The same went for a Quara Predator's two stars and a Stalker's two throwing
  knives. Now each takes a place in the backpack. With no room for all of them they stay in the body (`Inventory.give` and `roomFor`, which the server uses too).
- **Your armour stayed in your body when you came back for it with a full backpack.** What you wore when you died now goes back on at your own body, wherever you wear nothing by then. What you put on since stays on
  (`worn` in the body's list, `lootAll`). Single player only.

## Tested without finding more

- Switching class and back, chest and safe pockets: 1,500 runs of up to 120 random moves. Nothing lost or doubled.
- Dying with a full backpack: looting everything, looting gold only, and closing the game before getting up.
- The farm and pets: closed for three days, then two days on another island. All animals, plots and pets were there, and crops grew only while wet.
- The seven training yards, all four stations each, and the trial to its reward.
- A new player: the first rats, the bag, the first shirt, the Hunting Island, the Oracle, and the ship to the Mainland (also closed in the middle of the voyage). Rats were hunted to level 5; the levels after that were given.

## Question

- Attack points earned before you choose a class stay behind with the human you were: a new Knight starts at level 8 with none. Is that intended? Nothing was changed.
