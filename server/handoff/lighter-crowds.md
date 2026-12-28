# Crowds of creatures are lighter to draw

Freddy wants speed work when the job list is empty. I measured what a crowd of creatures costs in the page and made the two worst things lighter. It isn't a job in TASKS.md. Nothing is meant to look or move differently.

## What I found

- A Minotaur Archer was drawn in 36 pieces, a Guard in 37 and a Mage in 19, and all of them again for the shadow. Bow, quiver, shoulder plates and plume were made for each creature alone, so the joining from L100 left them out.
- Dragons, Demons, Cyclopes, Quaras, Bears and others kept their 10,000 triangles however far away they were.
- The crossbow model is shared by everyone who holds one, but each time a creature with one was removed, it was thrown off the graphics card and had to be sent again.
- Shadows under the feet, fitting steps, looking at you and standing on hills (everything since v0.7.513) cost about 0.4 ms of 11 ms a picture with 24 creatures. That isn't worth changing.

## What changed

- The gear of every creature is joined into as few pieces as its materials allow, and the joined shape is kept for the next of its kind.
- 15 more models use the simpler shapes further away that pirates and rats already have (`heavy` next to `LITE`). Pieces of fewer than 1,500 triangles keep all of theirs.
- The crossbow stays on the graphics card.

## In numbers

Things to draw in one picture, shadows included, on Settler's Isle with the creatures 4 to 16 m in front of you. Without creatures it is 553.

| | before | after |
|---|---|---|
| 16 Minotaurs of four kinds | 1,268 | 668 |
| 12 Dwarves | 721 | about 660 |
| 5 Dragons | 569 | 567 |

The page's own work for a picture with 14 armed Minotaurs hunting you: 17 to 20 ms before, 13 ms after, on this computer without a graphics card.

For the triangles the gain is small, at most about 5 percent of the whole picture, because the land has by far the most.

## How it was tested

- All 1,099 server tests pass, `unknown-names.mjs` is clean, all 41 test saves load.
- Pictures of each model, whole and simpler, from the distance where it changes, at the size of a 1080 pixel high screen. I left out the Pig, the Dwarf, the Dwarf Miner, the Dwarf Geomancer and the Dwarf Guard, because small dark spots or a missing nostril could be seen.
- Six armed creatures before and after, from the front, three of them from behind too. A Guard that died and was removed, with another one beside it that kept its gear.

## Not checked

- A real graphics card and a real phone, so I can't say how many frames a second it gives there.
- Two players online. Nothing that is sent changed.
- A zoom into a far creature: the shapes go by the zoom, as they did for pirates.

## For whoever merges

Built on PR 1212, which is built on 1209 and 1181. Merge those first.
