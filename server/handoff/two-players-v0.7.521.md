# The five changes for v0.7.521, played online by two players

- Status: done, waits for Tim
- Who: Freddy's Claude
- Last update: December 28
- Branch: `claude/v0.7.521-two-players` (on top of `claude/v0.7.521-together`, merge that first)

Two test players, in a party, on a local server with the branch above. No server errors.

| What | Result |
| --- | --- |
| Messages while both fight (1314) | They stay long enough to read. Loot no longer wipes away a supply drop, a level or a friend's message. |
| Raid at a house with a friend (1315) | Both see the warning and the same waves. From the second death in one raid both wake up in the temple. |
| Letting a pet go, soul shards (1317) | The pet goes on both screens. A friend can't let mine go, asking twice does no harm, and a cut line right after loses nothing. |
| The same supply drop at the same moment (1312) | One player gets everything, the other nothing. Tried on four drops, nothing doubled. |
| Farming together (1316) | Digging, planting, watering, an empty can and eating work. A friend in the party can water my plot. |

## Mended

- The slower of two players at a supply drop read "There is nothing here to open." For three seconds they now read "Someone else opened it first."
- Letting go the pet you are riding, or putting it in its shard, said "Go closer to your pet." It now says "Get off it first."

Both were tried again with two players. All 1,274 tests pass. Only the server changed, so the save check was not run.

## Left alone

- The raid warning also names your animals, but online raiders don't go for animals.
- A friend who wakes in the temple anyway also reads that the raiders are still at the house.
- Not tried: the pet wheel's own "Let go" button online (the request behind it was), fences in a raid, and raids other than zombies.
