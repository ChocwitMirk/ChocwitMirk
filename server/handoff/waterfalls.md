# Waterfalls cleaned up

- **Status:** waits for CM
- **Who:** Freddy asked for it (made by Claude); it isn't a job in TASKS.md
- **Last update:** 2026-12-25
- **Branch:** `claude/waterfalls-cleanup`

| What | Before | Now |
|---|---|---|
| The water itself | The longer the page was open, the more the streaks were squeezed together. After a few minutes they lay across the fall like ripples on a lake | It streaks down, and looks the same after 15 minutes. The foam on rivers had the same fault |
| Where it begins | Cut off square at the edge | It flows to the edge and rounds over it. The four that come straight out of a rock wall have a rounded top |
| Pools down the mountain | Flat discs that stuck out into the air | They end where the ground drops away, and spill over that edge |
| Mist | Hard straight edges where it met rock or water, and big clouds at small steps | Softer edges, and less of it at small steps |
| River at Carlin's wall | Ended in a small waterfall that hung over flat sand | The waterfall is left out, because there is nothing to fall down. The river lies on the sand and fades out |

![Before and now](waterfalls.jpg)

It is all in how the page draws the water (`WF`, `RV` and the new `seatWater`). No map is changed.

## Tested

- Pictures of the mainland's waterfalls and the home island's one, before and after, also with the clock 15 minutes further on.
- The server's 878 tests pass, `unknown-names.mjs` finds nothing, and `npm run saves` opens all 41.
- Filmed frame by frame, 15 a second, half a minute, 15 minutes and 3 hours into the game: the streaks move down at the same speed each time. The page load was tried again after the last small change (the water's clock starts over every half hour), the full test runs were before it.

## Good to know

- The World Editor has its own copy of this drawing code and still shows the old water.
- The highest waterfall on the mountain still starts a little above the rock. That is where it stands on the map.
- Here and there a puff of mist still ends in a straight line at a rock corner.
- From some sides you still see a narrow rim of the mountain pools beside the water.

## Not checked

- A real graphics card and a phone.
