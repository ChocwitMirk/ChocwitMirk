# The freeze finder takes less of every frame

- **Status:** waits for CM
- **Who:** Freddy (measured and mended by Claude)
- **Last update:** 2026-12-26
- **Branch:** `claude/lighter-freeze-finder`

Not a job from TASKS.md: Freddy asked for speed first.

The freeze finder (v0.7.20) tells a background worker about every step the game takes, and about every creature: 70 messages for each picture on a quiet beach, more with many creatures. That was 2 to 5% of the page's work.

**Now the short steps are told eight at a time.** A freeze in one of them reads, for example, `clock.tick (or one of the 7 steps after it)`. These are still told one by one: network, creatures, the start of drawing, drawing itself, loading and preparing models, and everything between frames.

**Nothing is lost for good.** Once the game has frozen on a computer, every step is told again there from then on (`ll-froze` in the browser's storage), so a second freeze is named to the step.

On the same quiet beach it's now 18 messages for each picture instead of 70.

`test/freeze-marks.test.mjs` stops the game at every step of a frame and checks that the name given is that step, or at most seven before it.
