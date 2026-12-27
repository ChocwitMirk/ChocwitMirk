# Above level 20, and the strongest creatures

Single player, on top of PR 1214. A script played a Knight, Ranger, Sorcerer and Druid at levels 30, 60 and 100. Level, skills, gear, potions and
arrows were given. The creatures were called up one at a time.

## Mended

- The Quara Hydromancer Scout's ice blast did nothing: its number was written as "--130". It does 130 to 165 now, as in its file.
  `server/test/monster-numbers.test.mjs` checks the numbers of every creature.

## Played, nothing else found

- 96 fights on land: Dragon Lord, Giant Spider, Wyrm, Hydra, Demon, Necromancer, Ancient Scarab, Nightstalker.
- 13 fights under the sea at level 60: Quara Predator, Hydromancer, Mantassin and Hydromancer Scout. Only the Druid lost, to the Predator.
- Every spell on each class's wheel at level 100: all take their mana, and the attack spells reach what is in their range (Berserk and
  Groundshaker weren't seen to hit: the dummy stood too far off; Berserk was used in the fights).
- No errors in the page.

## Damage a second (balance, not changed)

Plain attacks on the crash test dummy for 20 seconds, close by, no attack points spent, mana refilled. The Ranger has a plain bow with plain arrows,
fully drawn every time (1 second). Skill, or magic level for the mages, in brackets. One run each.

| Level | Ranger | Sorcerer | Knight | Druid |
|---|---|---|---|---|
| 40 | 394 (60) | 177 (45) | 160 (60) | 94 (45) |
| 60 | 677 (85) | 313 (65) | 178 (85) | 155 (65) |
| 100 | 1,050 (105) | 512 (90) | 400 (105) | 221 (90) |

- **The Ranger does about twice the Sorcerer's damage**, at every level measured. CM's order is Sorcerer, Ranger, Knight, Druid
  ([F32](F32.md)). A level 60 Ranger kills a Dragon Lord in 2 or 3 seconds. The skills given are guesses at what players have, so the gap moves with
  them.
- **The Demon** (8,200 health): at level 30 nobody lasts 15 seconds. At level 60 only the Ranger won, almost dead. At level 100 the Knight, Ranger and
  Druid won. The Sorcerer died in seconds.
- **The Druid** at level 30 lost seven of eight fights, and the Sorcerer four of eight. The Knight and the Ranger lost only to the Demon.

The script stands close, never dodges or blocks, so a player does better.
