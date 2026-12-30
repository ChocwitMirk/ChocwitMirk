# Level 50: back to the scarabs' tomb (Anhur the Sentinel)

- **Status:** review
- **Who:** Freddy's Claude
- **Branch:** `claude/F217-anhur-druid`, on top of `claude/F217-wyrms` (1381)

This is the extra quest CM asked for: something at level 50 that a Druid can do alone. It is the hunt [the plan](F174.md) suggests for that, 100 Scarabs in the tomb on Kyra. No Ancient Scarabs are needed.

- **Reward:** 40,000 experience and 4,000 gold, the same as the plan's other quest at level 50. The plan names no reward for this one, so **that number is mine. Tim, CM: is it right?**
- **When:** from level 50, after his first hunt is paid. Say "scarabs" to him, as before. Below 50 he says when to come back.
- **It leads there:** the Quest Log, the corner box and Anhur tell the same way as for the first hunt. When both level 50 quests are open, the corner box names this one before the graveyard, because it is easier.
- **Code:** one more entry, `kings`, in `app/game/town-hunts.js`. New there: `after`, the hunt that has to be paid first, and `huntNow`, which finds the hunt a giver is at.

## Tried

Played alone by a script at level 50, with gear for the level, 15 strong health potions and 60 mana potions for a trip, and no runes.

| Class | Result | Lowest health | Minutes |
|---|---|---|---|
| Druid, strong mana potions | finished, 2 of 2 | 32%, 50% | 9, 9 |
| Druid, plain mana potions | **died, 4 of 4**, after 79 to 95 scarabs, once the mana potions were gone | | 10 to 15 |
| Sorcerer, plain mana potions | finished, 2 of 2 | 46%, 43% | 8, 8 |
| Ranger | finished, 2 of 2 | 58%, 58% | 7, 8 |
| Knight | finished, 1 of 1 | 53% | 21 |

So Anhur now tells everybody who fights with magic to bring strong mana potions and to come out for more before they run out. The count stays.

**Online:** two test players talked to him. One took the hunt, and one was told to wait for level 50. The count, the Quest Log, the corner box and the reward were right, and it pays once. The kills there were set off by a script, not fought.

**Not tried:** a Druid who goes out for more potions and comes back, two players in the tomb together, real players online, a real phone.
