# How fast the game runs where the new quests send players

- **Status:** done, report only. Nothing in the game is changed
- **Who:** Freddy's Claude
- **Last update:** December 29, 2026
- **Version:** v0.7.529, single player

**Nothing needs mending.** The pirate ship, the graveyard, the scarabs' tomb, the wyrms and the dragons all cost no more than Lootalulu's two big towns. The longest stop on arriving there was under a tenth of a second.

## What a picture costs

Things drawn for each picture and the time the game's own code takes for it, on average over four directions (the dragons: one direction only). The graphics card's part is left out, because this computer has none.

| Place | Things drawn | Time, ms |
|---|---|---|
| Town: dwarven city | 390 | 9 |
| Town: Carlin | 330 | 11 |
| Town: Darashia | 240 | 9 |
| Town: Kyra's coastal city | 270 | 7 |
| Town: Kyra's bazaar | 230 | 8 |
| Graveyard | 200 | 9 |
| Pirate ship | 190 | 8 |
| Wyrms' mountain | 190 | 9 |
| Dragons, on the hill | 170 | 6 to 7 |
| Dragons' cave | 110 | 6 to 7 |
| Scarabs' tomb | 80 | 8 |

At 60 pictures a second there are 16 ms for each.

## Arriving, waking and dying

| Moment | Longest stop, two rounds |
|---|---|
| Arriving at the ship | 70 and 59 ms |
| Arriving at the wyrms | under 50 and 78 ms |
| Arriving at the tomb, the dragons | under 50 ms |
| Everything within 45 metres is hit at once (up to 24 creatures) | 80 ms once, at the wyrms; otherwise under 50 ms |
| Everything there dies at once (14 in the tomb, 13 in the graveyard) | under 50 ms |

With creatures awake or lying dead a picture took at most 1.5 ms longer than before.

## How far to trust this

- The player was put at each place by script and stood still. Most creatures that were hit didn't reach the player: a tomb wall or a ledge was in the way. A crowd right around the player was measured in [1369](https://github.com/ChocwitMirk/ChocwitMirk/pull/1369).
- No spells or runes were cast.
- **Not measured:** a real graphics card, a phone, and online. Fire and glow cost a graphics card more than they show here, so the dragons' cave is the place to look at first on a real one (F10).
- No tests were run, because only this page is new.
