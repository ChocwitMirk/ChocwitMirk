# Single player vs online: what's still different

A running list (newest state at the top of each section). Each line says where it's handled. Server tasks are in TASKS.md and
handoff/S<id>.md; the game page's online mode is the "online mode" thread's work (`if (ONLINE)` blocks in index.html).

## Done on the server (the page may still need hooking up)
- Quest and treasure chests (S53, `chest`), drawbridge toll (S54, `bridge`), phoenix chests and supply drops (S55,
  `airdrop`/`airdrops`), disguises (S56, `dis`), swamp/tar slowdown (S57), Beacon of the Fallen (S58), gathering plants,
  stones and blueberries by hand (S59, `pluck`/`plants`), the last runes: Antidote, Stealth, Destroy Field, Destroy Magic
  Wall, Disintegrate (S60, `cleared`), the milk pail, Lootalulu's graves and the ore and gem veins (S61, `farm` ops).

## In progress
- (none)

## Still open (most noticeable first)
1. Farm animals (app/game/farm.js: chickens, rabbits, pigs, cows that eat, breed, lay eggs, hatch, grow): runs only in the
   page; online the animals and eggs aren't the server's. Big task: the server would run farm.js's records.
2. The grinder (main.js openGrindPicker, GRINDER_CONFIG): online it says "isn't on this server yet".
3. Snow piles (main.js scatterSnowPiles): need the painted ground's snow (groundMixAt), which the server can't build yet.
4. Fire (campfires and the like: PROTOCOL.md "Fire isn't online yet").
5. Digging in sand with a shovel (sandFind), very rare finds.
6. Poison on players: the server has none, so poison and Antidote are only the page's.
7. Giving mounts from the developer menu (dev only).

## How this list was made
In index.html: the `notYet(...)` calls and NOT_YET in the online blocks, the rune kinds outside SERVER_KINDS, and every
`inv.give` / `inv.addGold` call in main.js checked against what the online blocks replace.

## Known test flake
- `test/burning.test.mjs` ("the damage and the kill are the burner's") failed twice in about ten full `npm test` runs on
  2026-12-22 and passed every time alone. Not looked into yet. A place to start: it waits 4 s for a burning rat to lose
  health, and the rat may have wandered or been hit by something else in that time.
