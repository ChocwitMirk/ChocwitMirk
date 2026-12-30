# Playing v0.7.526 with two test players (December 29)

Not a job from the table: no row for Freddy was open, so this is a check of [1365](https://github.com/ChocwitMirk/ChocwitMirk/pull/1365) before it goes out. **No bug found that needs mending. Only this report, nothing in the game changes.**

Played on a local server, in two browser pages driven by scripts, on v0.7.526 (0dd1a0c2) with [1369](https://github.com/ChocwitMirk/ChocwitMirk/pull/1369) (lighter fights) merged on top. The two merge without a clash and work together. The two commits that came to the branch later (the changelog text and main) were not played.

**What was tried**

- **Lights:** Light (20 m, 6 minutes) and Great Light (34 m, 11 minutes) by key. A friend sees your orb, but it lights nothing on the friend's screen (known, Q72). Changing class ends the light, and the friend sees that too. Street lamps in Carlin are lit.
- **Class switching** in the inventory window, Knight, Druid, human, Sorcerer, Knight: backpack, piles, worn gear and level were the same on page and server each time.
- **A big fight:** a party of a level 30 Sorcerer and Ranger against up to 12 wolves, orcs, minotaurs and trolls at once, 75 seconds, three times. Half of the pictures took 17 ms or less, and 99 of 100 took 23 ms or less, on a computer without a graphics card and in a small window. The longest was 115 ms.
- **A death:** the Sorcerer died, went back as a Knight and picked the backpack up again, with a message that 2 things didn't fit. The game refused the class change for a while after the battle, and said how long.
- **Attacking a player:** one arrow at somebody innocent turns the eyes white, with the message about safe houses and temples. This was a short try; [1356](https://github.com/ChocwitMirk/ChocwitMirk/pull/1356) and [1364](https://github.com/ChocwitMirk/ChocwitMirk/pull/1364) tested the rules properly.
- **Checks:** all 1,367 tests pass, and all 42 test saves load.

No errors on the pages or the server.

**Not tried:** real players, a real phone, a graphics card, a controller, more than two players in the fight, the way back into a temple with white eyes, campfires at night.
