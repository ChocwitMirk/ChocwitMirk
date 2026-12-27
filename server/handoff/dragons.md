# Dragons that walk, bite and breathe fire

Freddy asked for this on December 27: dragon fire should look good, dragons should move around without looking terrible, and steps should match the speed. It isn't a job in TASKS.md. It covers everything that uses the dragon's model: Dragon, Dragon Lord, Wyrm and Hydra.

## What was wrong

- The fire wave was a small puff of flames on the player. The fire ball was a small spark that left the dragon's chest.
- The clips in the model took tiny steps with stiff wings and tail. The bite was a small nod, and the mouth never opened.

## What changed

- **Movement** (`app/view/dragon-moves.js`): the dragon is posed every frame instead of playing its clips. Its stride follows its speed and its feet stay where they are put down. It bites, claws, flinches, beats its wings when it runs, looks at you, and now and then stretches or snorts smoke. The clips keep their names and lengths, because the game times its blows by them, but they move nothing.
- **A jaw**: the model had none. `addJaw` adds a bone, a dark red mouth and teeth when the model loads. The model file is the same.
- **Fire** (`app/view/dragon-fire.js`): the wave is a stream out of the open mouth that rolls over the ground. The ball leaves the mouth, lights what it flies over and bursts. Both leave scorch marks. Flames right in front of your eyes are thinner. If the dragon turns away while breathing, it stops.
- In `creatures.onSpell`, `const thrown` moved up a few lines, because the hit can now land before the old place was reached.

Speed, damage, range, timing and spell chances are the same.

![Before on the left, after on the right](dragons.jpg)

## How it was tested

- A dragon hunting a player at 3.7 m/s: a foot on the ground drifts 0.15 m/s (median).
- Dragon: standing, walking, running, biting, clawing, dying, breath and ball, from the side, in first and third person, and at night. Dragon Lord: both spells. Wyrm and Hydra: standing, walking, biting and a spell.
- Two players on one server: both pages draw the same balls and waves from a real fight. For the waves I raised the chance on the test server only.
- All 1,041 server tests pass after merging main, and `unknown-names.mjs` is clean. All 41 test saves loaded, but that was before main was merged in.
- Time without a graphics card: 0.025 ms a frame for one dragon's pose, 0.1 ms on average for a breath (at most 1 ms), about 170 particles.
- Merges cleanly with PR 1152 as it was at 07:35 UTC, and a hunt with both looks the same.

## Not checked

- A real phone and a real graphics card.
- A dragon in a real cave, on a steep slope, or as a disguise.
- Several dragons breathing at once.

## For whoever merges

- The dragon's line in `GAIT` no longer does anything to what you see. I left it so that PR 1152 merges.
- The Dragon Lord's fire fields are in its data but never cast, and the wave is only cast within 1.5 m. Both are balance, so I left them.
