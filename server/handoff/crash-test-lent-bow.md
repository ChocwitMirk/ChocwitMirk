# The crash test that found one bow too many

**Done.** `crash.test.mjs`, "killed in the middle of everything", failed now and then with one bow (2456) more than at the start. It was the test, not the server's saving.

- For a shot with arrows the test lends the player a bow and takes it back in the next change. When the server was killed between the two, the bow stayed in the player's hand. A later round could put it in a backpack, and there it was counted.
- Now a player who starts a round with the lent bow in hand gives it back first.
- Checked: with the server killed on purpose in just that moment, the old test failed in 3 of 3 runs. The mended one passed 3 of 3, with 65 such kills.

Nothing in the game or the server changed. Nothing is left to do.
