# Raiders who stole a Destroy Magic Wall rune kept it for good

Found on 2026-12-28 while testing everything together (L164): after the server was killed in the middle of play, one rune was gone.

The Destroy Magic Wall rune is item number 0. Raiders who give up are marked as carrying "item 0, count 0", so four places asked whether the item's number was there. For this rune the answer was always no:

- on the server, killing the raider didn't give the rune back, and it wasn't written down for when the server dies (`server/src/raids.mjs`)
- in single player, it didn't go back into the chest when nobody took it from the body (`Raids.keepGoods`)
- the report didn't list it as stolen

All four now ask how many there are.

**Tests:** goblins steal two of these runes on the server, and one in single player. Both tests fail without the mend. The 18 tests in the two files pass; the full run is in `L164.md`.

**Not checked:** by hand on a page.

## For Tim

Built on #1261, which changes the raids: merge after it. It fits with everything else that waits.
