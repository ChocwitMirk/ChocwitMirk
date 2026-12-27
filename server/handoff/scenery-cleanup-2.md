# Scenery clean-up, part 2

- **Status:** waits for Tim
- **Who:** Freddy (built by Claude)
- **Last update:** December 27, 2026
- **Branch:** `claude/scenery-cleanup-2`, on top of `claude/scenery-cleanup` (merge that one, PR 1135, first)

Freddy asked to go on cleaning things up. Again only things that looked broken, with no new looks. It isn't a job in TASKS.md.

| What was wrong | Where | Now |
|---|---|---|
| A gap of about 80 cm after every piece of the city wall, and open corners | Kyra's desert city, 120 pieces | One closed wall |
| Gaps in the floor of three landing stages | Kyra (two), Lootalulu (one) | A closed floor |
| The city wall stopped 2 m short of the gate, on both sides | Carlin | It reaches the gate |
| Grass stuck out of the water | The river round Carlin | No grass in rivers and ponds |

![Before and after](scenery-cleanup-2.jpg)

## What changed

- **Walls and landing stages** (`closeGaps` in `sim/cmworld.js`): the pieces are made longer while the map is read, so the page and the server agree on what stops you. The map files are not changed, and the World Editor still shows the gaps. Kyra's wall pieces also sit 10 cm lower, so the longer ones reach the ground on a slope.
- **Grass** (`underRivers` in `view/grass-clear.js`): the grass skips a spot when a river or pond lies over it.

**What players will notice:** nobody can squeeze through the gaps in these walls any more. The real gates stay open.

## Speed

Nothing new is drawn: the same pieces, only longer, and a little less grass.

## How it was searched

Pictures from random spots on the Mainland, Home Island, Settler's Isle, Lootalulu and Kyra, and a search of all walls, fences and floors for gaps in a row. Nothing broken was seen on Home Island and Settler's Isle.

## Tests

- `npm test`: 1,022 of 1,023, with 2 new ones in `test/scenery.test.mjs`. The one that failed found two longer wall pieces 5 cm too high at one end. After lowering the wall, that test and all others that use Kyra's map pass. The whole set was not run again.
- `npm run saves`: 41 ok.

## Not checked

- A phone, a real graphics card, or creatures walking round the closed wall.
- Small things left alone: stretched floor tiles in the dwarven halls, plain grey blocks and stalls on the old Mainland.
