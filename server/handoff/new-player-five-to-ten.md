# A new player from level 5 to 10

Single player. A script hunted with a new character on the Hunting Island, with no levels, items or dev menu given: rats, trolls, snakes, spiders,
sheep, pigs and wolves. Level 4 to 8 took 31 minutes of play, 8 to 10 as a Knight about half an hour, with the experience bonus from stamina.
Then the ship to the Mainland. This branch holds PRs 1200, 1207, 1211, 1213, 1214 and 1218, and the newest main.

## Mended

- The note "LEVEL 8: CLASSES UNLOCKED" opened in the middle of the fight that brought the level and took the mouse away. In single player the notes
  now wait for a quiet moment and come one at a time, as they do online (`levelNotices()`). Somebody who has a class is no longer told to choose one.
- After the first voyage the corner box said "Voyage Supplies completed" for good. It now names the next thing: sail with Captain Seahorse, reach
  level 8, choose a class, reach level 10, the ship to the Mainland is open (`nextStep()`).
- Quest Log: with all supplies in hand it says to go and sail. New row "The Mainland": level 10, from the Home Island, one way. The Oracle's rows say
  that she stands on top of the hill, and on the Mainland they no longer send you to the Home Island, where you can't go back.

Tests: `server/test/next-step.test.mjs`, `server/test/level-notes.test.mjs`.

## Not changed

- The Oracle's hill is too steep to walk up (60 to 76 degrees, you can walk 50), and nothing says that you have to build your way up. That text is
  question Q64 in TASKS.md. The script was put on top of the hill; building up by hand (H13) was not tried.
- Supply drops are announced to players who are too low to open them (it does say which level they need).
