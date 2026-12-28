# Two tests that failed on a busy computer

- **Status:** finished, waits for Tim
- **Who:** Levi's Claude
- **Last update:** 2026-12-28
- **Branch:** `levi/dying-test-steady`, from main. Tests only, the game isn't touched

Both failed once while L165 ran the full tests beside other work.

- `dying.test.mjs`, "you wake up at home on another island": it looked at the first save after arriving on Kyra. A save from before the death could come first. It now looks at the first save from the death on.
- `old-world.test.mjs`: the server's "Slow tick" warning counted as a problem with the old world. It no longer does; every other warning still does.

## For Tim

Nothing to put in a changelog.
