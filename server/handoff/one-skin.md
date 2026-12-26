# All players wear the same skin pictures

- **Status:** ready for review
- **Who:** Freddy's Claude
- **Last update:** 2026-12-26
- **Branch:** `claude/one-skin` (on top of `claude/faster-meeting`, PR 1097: merge that one first)

## In short

After PR 1097 the longest short stop left in online play was still a friend coming into view. The page read the character's file again for each of them and gave them their **own copy of the skin's three pictures**, each 2048 by 2048. That is about 64 MB on the graphics card for every player in view (worked out from the sizes, with their smaller steps), sent there again each time somebody came back. It also worked out the same weights for the build slider again.

Now every body from the same file wears the pictures of the first one, and the weights are worked out once. Nothing looks different.

## Measured

Longest stop in milliseconds, on our own server with two players, without a graphics card (the sending is real, the drawing is left out). One run each, so take them as rough.

| | With PR 1097 | Now |
|---|---|---|
| A friend comes into view for the first time | 268 to 336 | 152 |
| The same friend comes back | not measured | 115 |
| You change class | 211 | under 70 |
| Skin pictures sent for each friend who comes | 3, about 75 ms | 0 |

On a real graphics card the pictures go quicker, so the gain in time is smaller there. The memory is saved on every computer.

## What changed

- `samePictures` in `app/view/same-body.js`: an add-on for the loader. The pictures of a file are read once and shared. If reading one fails, the next body asks again.
- `useGlb` in `app/view/character.js` uses it. A player who leaves lets go only of what is their own (`gone`), so the shared pictures stay.
- `addFatMask` in `app/view/appearance.js`: for bodies the weights come from `onceForBody`. Each body still gets its own copy of the numbers.

## Checked

- The weights of a real friend's body: all 257,440 numbers are the same as freshly worked out ones.
- Pictures of both players, after the friend left, and after the friend came back.
- Two new tests in `server/test/same-body.test.mjs`.

## Also measured, and left as it is

| | Longest stop |
|---|---|
| Trolls, Orcs, Ghouls and Cyclopes seen for the first time (their seams are mended, once for each kind) | 170 |
| The Nomad seen for the first time | 121 |
| The backpack opened for the first time | 116 |
| Other creatures seen for the first time | up to about 90 |
| Spells for the first time (a few of each mage and the Ranger; not all went off, and the Knight's weren't tried) | up to 86 |
| Other windows | under 50 |

Each of these comes once in a session. New shaders are part of it, and how long those take depends on the graphics card, so that can only be measured on a real one.
