# Every item dropped and picked up by a friend (two-player session on v0.7.513)

Two players side by side: one drops each item in the game, the other picks it up. All 1,032 items were worn or dropped without an
error on either screen. In a second, slower round the friend got the very same items; about 20 weren't dropped or picked up in time by
the test script and weren't tried again. Spears go straight into an empty hand, as meant.

## Mended

- **The Destroy Magic Wall rune couldn't be dropped, moved to the chest or put away online**: nothing happened, without a word.
  It is item number 0, and the server's message check only let numbers from 1 through. Tried with two players: it drops, lies on
  the ground and can be picked up, with its number of charges. No shop sells it today, so only the dev menu or an admin gives it.

## Also tried, nothing wrong

- Two players open the same supply drop at the same moment: one gets what's inside, the other reads that there is nothing to open.
- Mass Healing heals a friend in the party (100 to 615 health, full).
