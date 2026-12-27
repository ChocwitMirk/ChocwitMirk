# No standstill when you arrive without a ship

- **Status:** ready for review
- **Who:** Freddy's Claude
- **Last update:** 2026-12-27
- **Branch:** `claude/no-more-stops`, on top of `claude/smooth-arrival` (F144, PR 1169). Merge that one first, or only this one: it includes it.

## What was wrong

F144 builds an island while you sail there. The golden falcon, a teleport (Lab) and the way up from a dive have no voyage, so the island was still built in one go and the picture stood still. Single player only.

The longest time the page stood still. One run each, on a slow computer with no graphics card and the drawing switched off, so a stop of a few tenths of a second can differ from run to run.

| | F144 | Now |
|---|---|---|
| Teleport to Lootalulu | 3.5 s | 0.6 s |
| Golden falcon to Lootalulu | 3.1 s | 0.5 s |
| Up from a dive, to Lootalulu | 1.4 s | 0.3 s |
| Up from a dive, to the Home Island | 0.8 s | 0.3 s |
| Out of Zombie Survival, to the Home Island | 0.55 s | 0.09 s |
| Teleport to the Home Island, first time | 1.6 s | 0.3 s |

You arrive about 1 second later than before (up from a dive, about 1 second sooner), but the picture goes on meanwhile.

## What changed (in the page)

- `switchArea` waits for `prepareTrip` first when the island isn't built yet. You stay where you are until it is ready. Not online: there the server has moved you already.
- `prepareTrip` is shared: whoever asks for the same place while it goes on waits for the same work. Coming up from a dive starts it at once (`diving.ready`).
- Behind the falcon's veil or the diving screen (`covered`) the work gets longer turns, and nothing can hurt you until a second after you arrive (`shelter`). A teleport in plain sight gives no such shelter.
- The Home Island is built in steps too (`homeSteps`, was `buildHomeView`), so `buildAhead` can do it (`canAhead`). Compared with the old version: the same height at 4,000 points, 3,237 collision boxes and things to gather. The drawn meshes differ only as much as two visits to the old one do (the treasure chests).
- If you die while you wait, you stay on that island and wake up there.

## Measured, and left as it is

- Appearing for the first time: 102 kinds of creature, mostly under 0.15 s, the slowest about 0.25 s, once a session each. Spells of the Sorcerer and Ranger, windows, walking about Lootalulu, going up a level, dying and waking up: up to about 0.2 s. The Knight's and Druid's spells weren't cast in this round.
- When the game opens, the Home Island is still built in one go on top of its stand-in.
- The Tibia Mainland, which only the Lab's teleport reaches, stops for about 9 s: that needs both files made to work in steps, too much for a place players don't get to. 3 s are the World Editor's own `rebuild` in `assets/map/tibia-map.js`, and 2.4 s the grass measuring every building (`Footprints`).
- Not tried: a real graphics card.
