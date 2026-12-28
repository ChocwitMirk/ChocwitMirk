# Progress: what is lost, stuck or counted twice

Single player, on top of PR 1213. Every quest, mission, outfit hunt, training round, stamina and level reward was read for closing the
game, dying and travelling at an awkward moment.

## Mended

- **Rest while the page stands still.** With the phone locked or the laptop shut for the night and the game still open, no hunting stamina
  came back: on waking up the page wrote down that you had been there all along. Closing the game for the same night did give it. Now both
  do, by the same rule (`thawed`, `restFor`). Online the server counts, so nothing changes there.
- **Stamina on phones.** Up to 20 seconds of it could be lost on closing, because phones don't send `beforeunload`. It is saved on
  `pagehide` too.
- **Zombie Survival** (only in the developer window): leaving in the break after a round didn't count that round.

Tests: `server/test/frozen-page.test.mjs`.

## Played in the browser, no more found

- One creature hit by five blows at the same moment and then burning counts once, for the missions, the rat job, training and experience.
- A kill is saved at once: read back from the browser's storage right after it, for the missions, the rat job, an outfit hunt and experience.
- The camps on Settler's Isle: killing in each, dying, one falling while you lie dead, travelling away and back. The right number is left.

## Only read

The trainers' trial, Professor Nullius' ring, the deed, the sea chart, the lighthouse, Old Hester, the chests, Voyage Supplies and the
level notes. Each changes and saves in one go. (Most were played in the earlier rounds, see the other notes.)

## A question, not changed

The home island quest belongs to each class, here and online. Finish it as a Knight and become a Druid, and nobody sails the Druid to
the house until they have done the quest again.
