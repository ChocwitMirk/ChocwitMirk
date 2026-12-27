# Creatures that sit in the world

Freddy asked for this on December 27: the creatures look odd in the world, and Freddy couldn't say what it was. It isn't a job in TASKS.md.

## What was odd

I put 20 common creatures next to the player on grass and sand, at the distance you play at. Two things were wrong with nearly all of them.

- **Nothing dark lay right under them.** The sun's shadow falls away to one side, so the ground under the feet was as bright as everywhere else, and a creature seemed to hover over it.
- **Their shaded side went nearly black** next to bright grass and sand. Some models are painted very dark, and the bear's fur was marked as metal in its file, so it only showed what it mirrored. It stood there as a black shape.

## What changed

- A soft dark patch lies under every creature. It follows its feet, turns with it, leans with the ground, fades when it jumps and goes away when it dies. All patches are one draw, for at most 48 creatures within 30 m (`app/view/foot-shade.js`).
- Creatures get more of the light that comes from all around (`envMapIntensity` 1.05, was 0.6). This light goes away at night and in caves as before.
- The textures of 23 dark models are drawn brighter, from 1.15 to 1.7 times (`BRIGHTER` in creature-models). Kinds with colors of their own (F87, F93, F140) keep them.
- The bear's fur isn't metal anymore.

Size, speed, strikes and models are the same.

![Before on the left, after on the right](creatures-in-world-pairs.jpg)

## How it was tested

- 47 kinds of creature before and after, at the same spot in daylight. A few of them also by torchlight, at night (as dark as before), beside a steep rock and when they die.
- All 1,016 server tests pass, `unknown-names.mjs` is clean, and all 41 test saves load.
- Two players on one server: a Bear, a Minotaur and a Ghoul walk, run and strike on both screens, and both pages draw the patches.
- Time: 0.01 ms a frame with 33 creatures standing, 0.13 ms if all of them moved to a new spot in every frame. One more draw. Measured on a computer without a graphics card.

## Not checked

- A real phone and a real graphics card.
- The other 44 creatures one by one. They get the patch, and most get the light, but none of them a brighter texture.

## For CM

- The player and other people have no such patch yet. It would suit them too, but it's a look of the player, so I left it.
- `BRIGHTER` is one number for each model, if one of them should be darker again.
