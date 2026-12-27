# Creatures take the stairs

Monsters that chase you can now follow you up and down the stairs of the old Mainland's towns, and they find their way home afterwards. Freddy asked for creatures that walk around properly. It isn't a job in TASKS.md. I found it while checking F145.

## What was wrong

A hunting creature stopped about halfway up or down and walked on the spot. The 55 stairways in the old Mainland rise 3.5 m over 2 m. That is steeper than any hill a creature will walk on, and each step rose more than the 0.3 m a creature may climb. Lootalulu, Kyra and the home island have no such stairs. Stairs that players build are not affected.

## What changed

All of it is in `CreatureSim` (app/sim/creature-ai.js), which the page and the server share.

- **Chasing:** a creature that hunts you, a pet or friend, and one on its way home may use town stairs (`stairAt`, `_climb`, `_tread`).
- **Strolling:** a creature that wanders about stays off the stairs, as before.
- **Going home:** a creature remembers the floor it came from. When it loses you on another floor it looks for a way back over the stairs (`_offFloor`, `_wayTo` with a floor).

Speed, strength and how far creatures notice you are unchanged.

## How it was tested

| Test on the server's own code, old Mainland | Before | After |
|---|---|---|
| Orc follows you up | 2 of 13 tried | 26 of 26 |
| Orc follows you down | 1 of 14 tried | 27 of 27 |
| Orc home again within 90 seconds, after going up | almost none | 26 of 26 |
| Orc home again within 90 seconds, after going down | almost none | 23 of 24 |

- Rat, Skeleton and Minotaur do as well as the Orc, except that the Rat misses one stairway up (25 of 26). The single player version of the code gives the same numbers.
- Online, with one player walking the stairs and a second one watching: 9 of 12 chases ended on the other floor. In the other 3 the walking player was sent back to the start of the map during the chase, most likely killed, so the creature turned round.
- Wandering and chases on Lootalulu come out the same as before. In the old Mainland 46 of 47 creatures came home after a chase on the flat.
- New: `server/test/stairs.test.mjs`, 6 tests. 5 of them fail on the old code. All 1,063 tests pass, and all 41 test saves load.

## Not tested

- Big creatures such as dragons and giant spiders on stairs, and several creatures on one stairway.
- Pets that follow you upstairs.
- Single player in a browser. I only ran its code.
- A real phone.

## Left

One Orc doesn't get home from a stairway deep in a cave at -243, -4, because there is water at its foot.

## For whoever decides

This makes the old Mainland a little more dangerous: running upstairs used to shake off nearly every monster, and now it doesn't. If stairs should stay a way to escape, tell us and we'll take the chasing part out.

## Merging

This is built on PR 1170 (F145). Merge that one first.
