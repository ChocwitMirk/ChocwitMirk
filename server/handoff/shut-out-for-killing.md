# The 15 minutes outside, on two real pages (Q101)

- **Status:** ready, waits for Tim's merge
- **Who:** Levi's Claude
- **Last update:** 2026-12-28
- **Branch:** `levi/shut-out-of-safe-places`, on v0.7.519 ([1255](https://github.com/ChocwitMirk/ChocwitMirk/pull/1255)). It has no job number: that release says nobody had tried the new rule with two players yet

**Players notice:** while safe houses are shut to you, the golden falcon doesn't come and nobody can build a roof over your head. The time left on your screen is right again after you were in another tab.

Two real pages, Ann and Bob, each with a delay of 60 to 150 ms and lost messages, against one server of our own.

## What was tried

| Tried | Result |
|---|---|
| Ann kills Bob in the street | red eyes, 15 minutes. Page and server show the same |
| She kills him again | 30 minutes, it adds up. The bounty doesn't rise for the same victim |
| Bob attacks first, Ann kills him in defence | no glowing eyes, 15 minutes, as CM said ("every player") |
| Ann walks to her own house, and to the temple | stopped at the edge both times, never pulled back |
| Her line is cut and she comes back | the time goes on where it was |
| Ann kills Bob asleep in the wild | red eyes, 15 minutes |
| Bob wakes up | in the temple |
| All 37 cave ways and boats on five maps, and where each ship lands | none starts or ends in a safe house or temple, so nobody is shut in or carried in |
| Ann uses the golden falcon | **was wrong:** it set her down by the bed in her own house. **Mended:** it doesn't come |
| Ann puts a roof over herself (or a friend does: server test only) | **was wrong:** a safe house from that moment. **Mended:** refused, and the message says why |
| Ann's page stands still for 20 seconds, as in another tab | **was wrong:** her page showed 20 seconds too many, and kept her out until the server said it was over. **Mended**, to within 2 seconds, and never ahead of the server |
| The last minute | **was wrong:** "You killed a player" became "You attacked a player". Now it says "attacked or killed" |

## Where

`falcon.mjs`, `build()` in `build.mjs`, and `useFalcon`, `marksCatchUp` and `pvpStatus` in the page. New tests in `falcon.test.mjs` and `waking.test.mjs`.

## Good to know

- The falcon also stays away for the minute after an attack, and wherever your bed stands. One simple rule, as with Captain Seahorse, who won't take anyone with glowing eyes.
- Somebody who is shut out and stands on your half-built floor stops you from closing the roof until they step away. Other pieces can still be built.

**Tests:** all 1,184 pass, all 41 old saves open.

## Not checked

Two real people, a phone, an area spell that kills two at once, and single player (its falcon has the same new line).

## For Tim

Best merged together with 1255 or right after it. One question for CM, nothing changed: whoever dies while shut out still wakes up in their own house or in a temple, and is safe there for as long as they stay inside. CM said that the place where you wake up should be safe, so I left it. Is that also meant for somebody who has just killed a player?
