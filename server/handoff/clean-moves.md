# Clean-up: how creatures move

Freddy asked to go on cleaning things up. This part is how creatures move. Every one of the 91 was measured standing, walking, running and changing from one to the other. Only looks change: speeds, strikes and damage are as before.

![before and after, the red line is the ground](clean-moves-feet.jpg)

## What was wrong, and is mended

- **A jerk when a creature sets off.** Nearly all of them pass from standing through walking to running within a fraction of a second, and each cross-fade started from the whole clip, even if the one before was only half done. The Ghoul's limbs jumped at 23 m/s for a moment, now 7. The Quara Hydromancer went from 53 to 20, the pirates from 35 to 15.
- **Feet that hung in the air:** Bear and Polar Bear (up to 13 cm), the Minotaurs, Quara Predators and Pinchers, Emberfang, the Deer, the big spiders and scarabs.
- **Feet in the ground:** the tortoises, and the Pig when it runs.
- **The rat's tail** went into the ground as it leapt.
- **Chicken and Turkey** snapped upright when they set off in the middle of a peck, the **Fawn** when it had its head down, and the **Seagull's and Parrot's** wings jumped as they flew off.

## How

- `_play` in `app/view/creatures.js` fades every clip that still shows from as much as it shows now.
- `FLOOR`, next to `BOUND` in `app/view/creature-moves.js`: how far each model's feet miss the ground, at 16 moments of a clip. A toe or a claw that dips in as it pushes off is left alone: lifting the body for it made the Dragon float.

## Tested

- `npm test` 994 of 994, `unknown-names` clean. `npm run saves`: 39 of 41 the first time, with another program of mine still running; the other two load when run again alone.
- Two players online with a Bear, a Minotaur and a Ghoul: both see them walk, run and strike.
- Mounts: how far the rider sits from the saddle is as before. Creatures that die in the middle of a step lie as before.
- Time for each creature and picture: no difference that can be measured.

## Not checked

- A real phone.

## For CM

- The Minotaur Guard's axe goes up to 16 cm into the ground at one moment of its walk (it was 9). It needs a different way to hold it.
