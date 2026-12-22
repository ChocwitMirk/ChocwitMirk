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
  Poison on players (S64: `buff {kind: 'poison'}`, bites as `hit` with kind `poison`). Throwing snowballs, and throwing or
  shooting at nothing (S65: `shoot {move}`).

## In progress
- (none)

## Still open (most noticeable first)
1. Home raids (app/game/raids.js: goblins, trolls, wolves, cyclops, giants, Emberfang fire-raiders, zombies) come for your
   Home Island base from level 10 in single player. Online the page turns them off (`raids.update = ... => {}`), and the
   server has none. This is why fire creatures are rare online: Emberfang only comes in a raid. Found in the Windows test of
   0.0.89. A big task: the server would run raids.js for each base owner.
2. Giving mounts from the developer menu (dev only).

## Single player bugs found on the way (sent to the bug list thread)
- build.js updateFire rounded each frame's fire damage to 0, so in single player burning pieces never lost health. Fixed in
  the page (PR 465, game v0.7.397); the server runs it once a second, so both match.

## Checked against single player after the Windows test of 0.0.89 (the same online)
- No cows anywhere: no map spawns one, in single player either. Cows only come from the farm, which is testing-menu only, so
  the milk pail has nothing to milk in both.
- Fire creatures on the maps: only the two Dragon Lords deep under Kyra, the same in single player. Emberfang comes only in
  home raids (still open above), and Demons aren't on any map.
- A field trains shielding every 2 s while you stand in it with a shield on, in single player too (main.js `hurt()` with
  no `noShield`). Not an online-only exploit, so left as it is. Say so if it should change in both.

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
