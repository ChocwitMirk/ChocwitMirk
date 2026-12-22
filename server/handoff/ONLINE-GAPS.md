# Single player vs online: what's still different

A running list (newest state at the top of each section). Each line says where it's handled. Server tasks are in TASKS.md and
handoff/S<id>.md; the game page's online mode is the "online mode" thread's work (`if (ONLINE)` blocks in index.html).

## Done on the server (the page may still need hooking up)
- Quest and treasure chests (S53, `chest`), drawbridge toll (S54, `bridge`), phoenix chests and supply drops (S55,
  `airdrop`/`airdrops`), disguises (S56, `dis`), swamp/tar slowdown (S57), Beacon of the Fallen (S58), gathering plants,
  stones and blueberries by hand (S59, `pluck`/`plants`), the last runes: Antidote, Stealth, Destroy Field, Destroy Magic
  Wall, Disintegrate (S60, `cleared`), the milk pail, Lootalulu's graves and the ore and gem veins (S61, `farm` ops), snow piles (S62, `pluck`) and digging in sand with a shovel
  (S62, `farm {op: 'grave'}` when no grave is in front of you).

## In progress
- (none; S62 snow piles and sand is merged when its PR is)

## Still open (most noticeable first)
1. Farm animals (app/game/farm.js: chickens, rabbits, pigs, cows that eat, breed, lay eggs, hatch, grow): runs only in the
   page; online the animals and eggs aren't the server's. Big task: the server would run farm.js's records.
2. Fire on buildings (build.js ignite/updateFire, main.js updateCreatureStructures `igniter`, the water bucket's `douse`):
   fire creatures (Emberfang, Dragon Lord, Demon) set wooden and thatch pieces alight in single player; the server's
   build.mjs `chew` only smashes. Needs a fire flag in `pieces` for the page and a `douse` message.
3. Online has fewer creatures (the extra wildlife: denser, wildlifeSpawns, fixed spots). Taken by the exe thread (S41).
4. Poison on players: the server has none, so poison and Antidote are only the page's.
5. Giving mounts from the developer menu (dev only).

## Left out on purpose
- The grinder: single player only places it from the testing menu ("testing: it unlocks much later"), so players can't
  reach it there either.

## How this list was made
In index.html: the `notYet(...)` calls and NOT_YET in the online blocks, the rune kinds outside SERVER_KINDS, and every
`inv.give` / `inv.addGold` call in main.js checked against what the online blocks replace.

## Known test flake
- `test/burning.test.mjs` ("the damage and the kill are the burner's") failed twice in about ten full `npm test` runs on
  2026-12-22 and passed every time alone. Not looked into yet. A place to start: it waits 4 s for a burning rat to lose
  health, and the rat may have wandered or been hit by something else in that time.
