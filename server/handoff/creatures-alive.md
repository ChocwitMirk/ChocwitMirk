# Creatures that walk and behave like living things

Freddy asked for this on December 27: some creatures' steps don't fit their speed, and creatures and monsters should walk around properly. It isn't a job in TASKS.md.

![Before and after: heads turn to the player](creatures-alive-look.jpg)

## What was odd

- **Steps and speed.** I measured the feet of all 84 creatures that walk, at five speeds each. 59 were more than a fifth off somewhere. Dwarves stepped too slowly and slid. Sheep, chickens, tortoises and bears stepped too fast.
- **Online** a creature's body rushed and slowed ten times a second, once for each message, and its legs went by a guess of its speed.
- **Wandering.** They paced in short hops, nine to eleven walks a minute, and snapped round like a compass needle. After a chase some stayed stuck behind a wall.
- **Turning and blows.** They turned with still feet, never looked at anything, and only trembled when hit.

## What changed

- The `GAIT` table has a measured value for every model with clips, and the hand-made walks and the animals made in code go by the ground too. A slow rabbit makes small hops.
- The legs go by how far a creature really came, not by how fast it means to go (`_inStep`). One that is held up by a tree no longer walks on the spot.
- Online, `mirrorStep` plays the places back on an even clock. In a simulation with uneven messages the body's speed swings by 10% instead of 43%. It is shown about 20 ms later than before.
- Wandering (`_behave`, also on the server): they pick a place ahead of them and a little way off, rest longer, and ease into a turn. After a chase, one that is stuck looks for a way round, at most once in 20 seconds.
- They are drawn turning with a little weight and step round as they do. Heads turn to you within 8 m: always when a creature is after you, now and then when it isn't. A blow rocks a creature away from where it came from.

How strong and fast creatures are, how far they notice you, and when a blow lands stay the same.

## How it was tested

- Steps, all 84 kinds: 23 are still more than a fifth off somewhere. They are the leaping ones (rabbits, rats, frogs, small spiders at a run), which have their feet in the air, the ones without legs, the Centipede, the quara Constrictors at a crawl, and the dragon family, which another job has. The Fawn is one stiff piece without leg bones, so it still hops.
- Wandering on three maps, about 210 creatures each: 4 to 5 walks a minute, standing 40 to 48% of the time (it was about 30%). Home again after a chase: 146 of 151 (it was 145 of 156).
- Two players on a real server: a Bear, a Minotaur and a Rabbit moved at 3.08, 3.23 and 0.47 m/s, and their legs went at 3.05, 3.20 and 0.47, the same on both pages.
- Riding: the seat is within 2 cm of where it was on the Wolf, Bear, Sheep and Horse, also in a jump.
- Cost: about 1 to 3 thousandths of a millisecond more for each creature near you in each picture. The server needs as long as before (4.1 to 4.3 seconds for 212 creatures over 90 seconds, before 4.4 to 4.6).
- On top of v0.7.514: all 1041 tests pass and all 41 saves load. The other measurements were made just before v0.7.514 was merged in.

## Not checked

- A real phone or a real graphics card.
- Heads turning online were not seen in the two-player test, because the creatures came straight at the player.
- Raids and adventurers were only covered by the tests.

The scripts are in Freddy's project files, `creatures-alive/src/`.
