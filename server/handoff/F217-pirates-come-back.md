# F217: the pirates come back while two friends are on the ship

- **Status:** review
- **Who:** Freddy's Claude
- **Last update:** December 29, 2026
- **Branch:** `claude/F217-with-a-friend`, on main (v0.7.528)

**What went wrong, online only:** the pirate ship quest needs 10 Corsairs and 5 Buccaneers, and 7 and 2 stand on her. The server brings a dead creature back only when nobody is within 20 metres of its place. The ship is 30 metres long, so with two friends walking about on her there was always somebody near enough. In a played hunt no pirate came back for as long as we watched, and the quest stood still at 4 Corsairs and 2 Buccaneers.

**Mended:** on a ship the distance is 12 metres, as in single player (`DECK_CLEAR` in `server/src/creatures.mjs`). Everywhere else it stays 20.

**Tried:** a new test in `every-spawn.test.mjs`, which fails without the change. Then two test players in a party, a Sorcerer and a Knight of level 45, really fought the hunt to its end in 5 minutes; each of them died once near the start.

**Good to know:** if one friend stands at the bow and the other at the stern, new pirates still wait until one of them moves.
