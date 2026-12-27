# New players start with nothing on again

- **Status:** ready for review
- **Who:** Freddy's Claude
- **Last update:** 2026-12-27
- **Branch:** `claude/new-players-start-naked`

## In short

Online, every new character came with a shirt, trousers and shoes. `cleanLook` in `characters.mjs` gave the default colour for each piece somebody did **not** have, so nobody was ever bare and there was nothing to sew. Single player was right all along.

Sewing online never reached the server either: the page only took the fiber on its own screen. Now it is a request, `sew { part }`.

## What changed

- A new character has `data.inv.sewn = {}`. A look can only wear what is in it, whatever the page says.
- `sew` in `decor.mjs`: on the Home Island, 10, 10 and 6 fiber as in single player, taken and saved in one go.
- The page asks the server to sew and puts the piece on when `invset` says it's there. The "No clothes yet!" hint no longer shows to somebody who has clothes.
- **Characters made before this keep their clothes.** They have no `sewn`, and nobody can tell who would have sewed them.

## Goes together

The page and the server have to go out at the same time. With an old page on the new server, sewing does nothing.

## Tested

New `test/sewing.test.mjs` and one more test in `characters.test.mjs`. In the running page, online and in single player: bare at the start, no sewing without fiber, a shirt and trousers sewn, fiber gone, both still on after a reload.

Not tried: a phone, and a second player looking on.
