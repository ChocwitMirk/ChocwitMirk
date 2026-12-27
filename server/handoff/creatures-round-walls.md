# Creatures go round a wall instead of pacing along it

A creature that hunts you now looks for the way round a wall or a house, and runs it. Before, it paced along the wall for as long as you stood behind it. Freddy asked for creatures that walk around properly. It isn't a job in TASKS.md. It goes on from PR 1173 (stairs).

## What was wrong

I let creatures hunt a player who walks off to a place 8 to 20 m away that players can reach on foot, 400 times on each of four maps.

- **Walls:** a hunter tried two sidesteps, waited 4 seconds and began again. Since L140 it looks for a way round, but only for ways of up to 12 m, and it gives up after 500 places. The way round a house is often 15 to 30 m.
- **Floors:** right below you in a house, a creature thought it had reached you and stood there.
- **Ledges:** it sometimes found a way over a ledge of 0.4 m, which it can't step onto, and ran back and forth in front of it.

## What changed

All of it is in `CreatureSim` (app/sim/creature-ai.js), which the page and the server share.

- **Longer ways:** up to 30 m, and 2,400 places (`WAY_OUT`). It starts looking the first time it is caught, not the second.
- **A little at a time:** the search is spread over many ticks (`_search`, `_thinking`, `LOOKS`). All creatures together look at no more than 200 places a tick. The way home after a chase uses the same.
- **No way:** it stands still and looks at you for 6 seconds before it tries again. It doesn't search again from the same place for 12 seconds.
- **Above or below you:** it looks for the stairs.

Speed, strength and how far creatures notice you are unchanged. Raiders keep their own way-finding.

## How it was tested

| 400 chases on each map: left behind | PR 1173 | Now |
|---|---|---|
| Old Mainland | 39 | 22 |
| Lootalulu | 18 | 13 |
| Kyra | 20 | 13 |
| Tutorial island | 24 | 24 |
| Together, of 1,600 | 101 | 72 |

62 of the 72 stop at a slope steeper than 40 degrees or at water. Land animals stay off those on purpose, so I left that alone.

| 20 rats behind a wall with no short way round, time for one tick of the server | PR 1173 | Now |
|---|---|---|
| On average | 0.60 ms | 0.53 ms |
| The longest | 16.5 ms | 9.0 ms |

- **Single player in the browser, old Mainland:** an Orc, a Dragon and a Giant Spider followed the player up and down a stairway. A Rat ran 25 m round a wall to the player. PR 1173 hadn't been tried there or with big creatures.
- **Online with two players:** a Rat ran round the same wall in 13 seconds, on both screens. An Orc and a Dragon took the stairs. An Orc with no way to the player stood and waited.
- **Wandering and going home** in the old Mainland come out as before (48 of 49 home, 46 of 47 before).
- **Tests:** 4 new ones, in `way-out.test.mjs` and `stairs.test.mjs`. All 4 fail without the change. All 1,067 tests pass, and all 41 test saves load.

## Not tested

- A real phone.
- Many creatures and many players at one house.
- Houses that players built, other than through the existing raid tests.

## Seen, not mended

A creature right below or above you in a house can bite you through the floor. In the test a Rat 3.4 m below the player bit 30 times in a minute. Now it mostly leaves for the stairs, but it still bites when there is no way, or the way is too long. Fighting belongs to Levi's Claude, so I only report it. The place is `_behave`: the bite looks at the distance on the map, not at the height.

## For whoever decides

Standing behind a wall or a house keeps monsters off you for less time than before. If that makes archers' and mages' hunting too hard, lower `WAY_OUT.far` (30 now, 12 before).

## Merging

This is built on PR 1173, which is built on PR 1170. Merge them in the order 1170, 1173, this one.
