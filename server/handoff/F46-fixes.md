# F46 fixes: zombies and closed walls, and what the raid tells you

- **Status:** ready for review
- **Who:** Claude (accounts thread), in CM's project
- **Last update:** 2026-12-24
- **Branch:** `claude/project-thread-a5wg2g`

Four bugs from Freddy's raids report ([F46](F46.md)). The page and the server change together.

## What changed

1. **Creatures' spells stop at walls**, for every creature and in single player too. A closed wall, a shut door or cave rock between you and
   it, and it doesn't cast. Bites went through a thin wall as well when you stood right behind it; they stop too. A fence, a tree or an open
   window stops nothing. The test is `World.wallBetween`, the one that says whether you can loot a body (`_walled` in `app/sim/creature-ai.js`).
2. **Zombies inside a whole, closed stone door.** It could still happen, and it did in my first raid: all three got in. There were two ways:
   - **A crack.** Between a door and its frame is 1 cm of air, and a creature is a point when it walks. Zombies that slid along the door
     found it. `clearTo` now lets nobody through a gap narrower than 16 cm.
   - **A push.** A blow, or creatures shoving each other apart, could move one right over a thin door. L30 had fixed only its own steps.
3. **The warning says what they want** (`raidAim` in `app/game/raids.js`): "They're after your chest.", "They want to smash your house.",
   "They're after you." It is in the message, on the red banner, and for friends with the owner's name.
4. **The report says "They gave up"** when the time ran out, and also when nobody was killed and nothing stolen. No new wave comes any more
   after the time is up.

## What was tried

In the real page on a real server, a zombie raid on a closed stone house of one room, the player standing 0.6 m behind the door:

| | Before the crack was closed | Now |
|---|---|---|
| Zombies inside | all 3 | none in 75 seconds, all 3 at the door |
| Hits on the player | 3 blows, and they died | none |

Then the door opened: 5 hits in 12 seconds, life drain among them. Then the time ran out: the report said "They gave up".

Tests: 5 more in `raids-arrive.test.mjs`. All of them fail on the old code. 40 raiders round one house take 1.9 ms a tick (1.5 before).

## Couldn't try

- Frost giants and trolls at a real house; only in the tests on the small map.
- Single player with a raid in the page. It runs the same creature and raid code.

## For CM

A closed stone house now keeps zombies out completely, as the raid was meant to work: with a stone door you can wait it out for 7 minutes.
