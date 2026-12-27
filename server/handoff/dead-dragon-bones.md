# A dead dragon no longer turns into a human skeleton

Found while two players fought the dragons in their cave on Kyra (v0.7.515).

- 18 seconds after it died, a dragon's body rotted into a giant human skeleton. The bones are posed like the body, bone by bone, which only works for a model with the same bones. The same happened to the Dragon Lord, Wyrm, Hydra, and the Quara Constrictor, Mantassin and Pincher with their Scouts.
- These ten now have `bleach: true` in CREATURE_TYPES, like the other animals: they keep their own skin, darken, and crumble away at the end.
- `test/dead-bones.test.mjs` compares the bones of every model with the skeleton's, so a new creature can't get it wrong unseen.

![before and after](dead-dragon-bones.jpg)

Also checked in the cave, and fine: four dragons at once stand in the same place, strike and breathe fire at the same moment on both screens, and a dragon hurt badly runs away on both. No errors on either page. Fire balls were not looked at closely, and neither were the Wyrms' slopes.
