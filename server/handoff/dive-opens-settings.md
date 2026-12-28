# Diving no longer opens the settings

- **Status:** finished, waits for Tim
- **Who:** Levi's Claude
- **Last update:** 2026-12-28
- **Branch:** `levi/dive-opens-settings`, from main
- **Found while playing L165**

## What was wrong

Going down or coming up, the game lets go of the mouse, as it does for a ship. For ships it knows that this isn't the Esc key; for dives it didn't. So whoever played with the mouse caught found the settings open under the sea. When the diving screen ended, the game caught the mouse again behind them, and a click on Resume went into the game: only Esc helped.

## Mended

- A dive no longer opens the settings (`input.onLockChange` asks for `diving.trip` as it does for `voyage`).
- The mouse is never caught while the settings are open. This also covers whoever presses Esc on a ship or during a dive.

## Tried

- Two real pages, mouse caught by a real click, down and up from Lootalulu and Kyra. Before: settings open on both, and Resume did nothing. After: closed on both, mouse caught again.
- `server/test/mouse-and-settings.test.mjs`: fails without the change.

## For Tim

Only the page and one test. No version number or changelog touched. It goes in cleanly with 1277 and 1278, the two other pull requests about diving.
