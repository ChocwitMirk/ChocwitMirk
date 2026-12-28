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

- The level 8 note and the Quest Log now say "Build stairs up to her (B)" (question Q64). A level 8 character got up in the browser with the game's own
  building, aiming and walking: three thatch staircases, 9 wood, 12 thatch and 9 fiber in all, on the west side (x 15.2, 18 and 21.3 at z -330). The
  materials were given, not gathered. The first must touch the foot of the hill: two metres too far out and the next one is refused ("Nothing to
  hold it up") or you slide off between them. You have to jump on to a staircase. Only tried in single player. The hill and the Oracle stay as they were.
- The Oracle only gives a class from level 8. Nobody has to reach her: you can sail at level 10 as a Human and choose in a Mainland town.

Tests: `server/test/next-step.test.mjs`, `server/test/level-notes.test.mjs`.

## Not changed

- Supply drops are announced to players who are too low to open them (it does say which level they need).
