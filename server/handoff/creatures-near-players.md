# Lighter fights: creatures that die and creatures that appear (speed work, December 29)

Not a job from the table: Freddy asked for speed work when the list is empty. Built on `claude/looting-legends-v0.7.525`.

**What it costs when many creatures are near several players**

- **Server:** nothing worth mending. It has 50 ms for each step. Eight players among 60 extra creatures took it 1.7 to 2.5 ms on average, 30 players spread over Lootalulu with 417 creatures awake 5.2 ms (99 of 100 steps under 8.2 ms).
- **The player's page:** creatures that are alive are cheap, about 2 ms a picture for 24 of them with 7 other players. Creatures that die or appear cost the most in a big fight.

**What was mended**

1. **Falling bodies.** For four seconds a dead creature measures 260 points of its own shape every picture, to lie on the ground properly. For each point it worked out up to four bones again, and for each loose joint every bone above it. Now each bone is worked out once. (`restPoints`, `restLift`, `looseJoints`, `fallPlan` in `app/view/creatures.js`)
2. **Creatures that appear.** Every new copy of a model was measured from scratch, 5 to 10 ms each time. Now only the first one of each model is measured and the others take its size. (`measureOnce` in `app/view/creature-models.js`)

**Before and after**

| | before | after |
|---|---|---|
| dead creatures in a fight with 7 others, 24 creatures at a time, ms a picture | 4.7 | 1.8 |
| one falling Minotaur, ms a picture | about 0.2 to 0.4 | about 0.1 |
| the moment it dies, ms | about 2.5 to 3 | about 1.3 to 1.5 |
| making new creatures in that fight, ms in 8 seconds | 153 | 63 |

These are times of the game's own code on a computer without a graphics card, and they swing by about a third between runs. The pictures a second in that fight didn't change measurably here, because drawing takes most of the time on this computer.

**How it was checked**

- 103 kinds of creature died on the old and the new page from the same pose with the same blow, and every bone was compared at four moments. 94 fell the same way to within half a millimetre. The other nine (the Dragons, the Wyrm, the Hydra, the Wasp, the Beholder, the Bonelord and two Minotaurs) differed. Eight of them don't fall the same way twice on the old page either; the Minotaur Mage differed in one run and was the same in nine others. For six of those, and for the Demon, the Giant Spider and the Orc, the measured points were compared directly: no difference.
- 89 kinds were made twice on both pages: same height, place and boxes. Only the Cyclops stands one millimetre further forward.
- All 1,346 tests pass and all 42 test saves open. The fight above was played on the new page through a real test server with seven bots.

**Not checked:** a computer with a graphics card, a phone, and real players.

Scripts: project files `creatures-near-players/src/`.
