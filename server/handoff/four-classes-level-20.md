# All four classes side by side, level 20 and 30

- **Status:** done, ready to merge. A report only, nothing in the game is changed
- **Who:** Freddy's Claude
- **Last update:** December 29
- **Branch:** `claude/four-classes-level-20`

It goes on from [F214](F214.md): the same script, now with the Knight and the Sorcerer too. Everybody went round the Minotaur camps, the Cyclops Hollows and the desert on Lootalulu.

## In short

- **At level 20 the classes are far apart.** Ranger and Sorcerer earn two to four times as much as Knight and Druid.
- **The reason is waiting.** Knight and Druid spend about two thirds of their time sitting still, the Knight for health, the Druid for mana.
- **At level 30 they are close together,** 20,000 to 27,000 experience an hour. Only the Druid still waits.

## Level 20, the first half hour

| | Experience | An hour | Waiting | Gold then | Deaths |
|---|---|---|---|---|---|
| Ranger | 11,640 | 23,500 | 2% | 411, and arrows running out | 0 |
| Sorcerer | 10,740 | 21,800 | 14% | 400 | 0 |
| Knight | 5,290 | 10,400 | 62% | 752 | 0 |
| Druid, heal as the game sets it | 3,320 | 6,700 | 70% | 218 | 0 |
| Druid, Light Healing | 9,385 | 20,900 | 11% | 229 | 1, not taken off here |

## Level 20, the whole hour

| | Minutes hunting | Experience | An hour | Waiting | Gold at the end | Deaths |
|---|---|---|---|---|---|---|
| Ranger | 52 | 18,325 | 21,100 | 3% | 90 | 0 |
| Sorcerer | 57 | 15,300 | 16,100 | 41% | 500 | 0 |
| Knight, one trip to town | 57 | 7,245 | 7,700 | 66% | 798 before dying | 1 |
| Knight, to town every 15 minutes | 48 | 9,565 | 12,000 | 65% | 1,091 | 0 |

- The Druid didn't play a whole hour.
- **The Knight's death** cost 9,769 experience, more than the hour brought. That loss isn't in the table. It happened in the desert among Scorpions and Minotaurs.
- **The Sorcerer's second half hour is much worse** than the first: the 15 mana potions are gone, and then the waiting begins, as with the Druid.

## Level 30, half an hour

| | Minutes hunting | Experience | An hour | Waiting | Gold at the end | Deaths |
|---|---|---|---|---|---|---|
| Sorcerer | 27 | 12,100 | 26,900 | 0 | 413 | 0 |
| Ranger | 27 | 11,030 | 24,500 | 0 | 369 | 0 |
| Knight | 27 | 10,155 | 22,600 | 0 | 1,004 | 0 |
| Druid, heal as the game sets it | 14 | 4,585 | 19,600 | 42% | 289 | 0 |
| Druid, Intense Healing | 13 | 5,120 | 22,900 | 29% | 328 | 0 |

Everybody started with 300 gold. The mages spent 250 of it on mana potions at once, the Knight kept it. Gold is what they carried, with nothing sold at the end. Levels 20 to 30 take 269,500 experience.

## For CM, not changed

1. **What should a Druid's heal button cast before anybody picks a spell?** From level 19 to 21 it casts Ultimate Healing by itself, 160 of about 430 mana. I would take Light Healing, as the Sorcerer has. More in [F214](F214.md).
2. **Should a Knight at 20 get healthy faster?** The Knight has gold to spare, so the simplest help is a word that potions are worth buying. Faster healing out of a fight would be a change of the rules.

## How far to trust it

- A script, one run for each line, single player. It runs and hits, but doesn't block or dodge. That hurts the Knight most.
- **The waiting depends on my script:** it rests below 60% health until 90%, and drinks a health potion only below 35%. A Knight who drinks earlier waits less and spends more. At 30 the Knight never fell below 66%, so there was nothing to wait for.
- The Knight at 20 had a battle axe and no shield, as in F212; at 30 a sword and a dwarven shield.
- The Ranger's hour at level 20 also went through the Minotaur Labyrinth, where many arrows hit walls.
- All of it was played on v0.7.524. Not tried: online, a phone, a controller, a real person.
- Tests and old saves weren't run, because only this file is new.

Scripts and raw results: project files `f214/four-classes/`.
