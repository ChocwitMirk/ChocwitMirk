# Single player vs online: what's still different

A running list (newest state at the top of each section). Each line says where it's handled. Server tasks are in TASKS.md and
handoff/S<id>.md; the game page's online mode is the "online mode" thread's work (`if (ONLINE)` blocks in index.html).

## Done on the server (the page may still need hooking up)
- Quest and treasure chests (S53, `chest`), drawbridge toll (S54, `bridge`), phoenix chests and supply drops (S55,
  `airdrop`/`airdrops`), disguises (S56, `dis`), swamp/tar slowdown (S57), Beacon of the Fallen (S58), gathering plants,
  stones and blueberries by hand (S59, `pluck`/`plants`), the last runes: Antidote, Stealth, Destroy Field, Destroy Magic
  Wall, Disintegrate (S60, `cleared`), the milk pail, Lootalulu's graves and the ore and gem veins (S61, `farm` ops), snow piles (S62, `pluck`), digging in sand with a shovel
  (S62, `farm {op: 'grave'}` when no grave is in front of you), fire on buildings (S63: `pieces` rows say `fire`, `burnt`;
  the bucket is `douse`). The extra wildlife is done too (server 0.0.82, the exe thread).
  Poison on players (S64: `buff {kind: 'poison'}`, bites as `hit` with kind `poison`).

## In progress
- (none)

## Still open (most noticeable first)
1. Giving mounts from the developer menu (dev only).

Nothing a player meets outside the testing menu is left on this list.

## Single player bugs found on the way (sent to the bug list thread)
- build.js updateFire rounded each frame's fire damage to 0, so in single player burning pieces never lost health. Fixed in
  the page (PR 465, game v0.7.397); the server runs it once a second, so both match.

## Left out on purpose
- Farm animals (app/game/farm.js: hens, eggs, breeding): the Home Island starts with none (main.js starterIsland), and the
  only way to get any in single player is the testing menu ("Add a hen and a rooster here"). Only the home campfire is
  real, and it's scenery online.
- The grinder: single player only places it from the testing menu ("testing: it unlocks much later"), so players can't
  reach it there either.

## How this list was made
In index.html: the `notYet(...)` calls and NOT_YET in the online blocks, the rune kinds outside SERVER_KINDS, and every
`inv.give` / `inv.addGold` call in main.js checked against what the online blocks replace.

## Known test flake
- `test/burning.test.mjs` ("the damage and the kill are the burner's") failed twice in about ten full `npm test` runs on
  2026-12-22 and passed every time alone. Not looked into yet. A place to start: it waits 4 s for a burning rat to lose
  health, and the rat may have wandered or been hit by something else in that time.
