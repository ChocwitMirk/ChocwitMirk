# The corner map is painted quicker

- **Status:** waits for CM
- **Who:** Freddy (measured and mended by Claude)
- **Last update:** 2026-12-26
- **Branch:** `claude/lighter-corner-map`

Not a job from TASKS.md: Freddy asked for speed first.

The map in the corner is painted when you arrive somewhere, and again when something is built there, 3 ms in every frame until it's done. Now it takes less work, so those frames are over sooner and arriving waits less.

- Looking up the map colour of the ground is skipped when the metre before had the same paint.
- Counting the 25 metres round each metre is skipped when they are all alike, which is nearly everywhere.

| Painting the whole map | Before | After |
|---|---|---|
| Lootalulu | 257 ms | 80 ms |
| Kyra | 118 ms | 67 ms |
| Home Island | 93 ms | 74 ms |
| Old Mainland | 76 ms | 73 ms |

Old and new code side by side gave the same picture, dot for dot, for five maps with and without ground paint (Lootalulu, Kyra, the Home Island, Settler's Isle and the old Mainland). `test/automap.test.mjs` has a new test for the edges between two kinds of ground.
