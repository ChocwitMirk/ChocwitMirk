# A creature looks at the player it is after

Found while two players hunted together on v0.7.515 (creature behaviour, PR 1152, and dragons, PR 1156).

- Every page turned a creature's head to its own player. When an orc bit your friend, on your screen it looked away from them, at you (up to about 57 degrees), and a dragon did so all the time.
- The page now remembers whom a creature bit or shot at last (`ServerNet._after`, from `hit` and `thrown`), for 5 seconds, and its head turns to them (`Creatures._afterWhom`). This also holds for the dragon's eyes and the bonelord's middle eye. After nobody, it glances at you now and then, as before.
- A creature your friend strikes rocks away from your friend (it rocked away from you).
- Looks only: nothing on the server changed, no new messages.

Tried with two players: an orc, a minotaur and a dragon after one of them look at that player on both screens. The bonelord's eye and the rocking were not looked at with two players. Test: `test/looks-at.test.mjs`.
