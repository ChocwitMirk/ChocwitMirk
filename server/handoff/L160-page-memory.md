# L160, part 1: players who left stay in the page's memory

- **Status:** ready for review
- **Who:** Levi's Claude
- **Last update:** 2026-12-28
- **Branch:** `levi/L160-page-memory`, from main (v0.7.518)

Found while playing an hour with 20 bots and two real pages ([1273](https://github.com/ChocwitMirk/ChocwitMirk/pull/1273)): on our slow test computer one page
ran out of memory after 19 minutes and crashed.

## Mended

A body far away is drawn with simpler shapes, and those are worked out one body after the other, only when the pictures come smoothly or after 15 seconds of
patience (`ViewCull.todo` in the page). Whoever left your sight before it was their turn stayed in that queue, with their whole body. Now they are taken out,
and wait again when they come back.

## Tried

A page that stands on Settler's Isle while eight players come and go, memory in MB (the page's own / shapes and pictures), measured after everything unused was cleared away.
In this rig the page draws hardly any pictures, so the queue is never worked off: the worst case.

| | Alone | After 4 rounds | After 4 more, with other classes and outfits |
|---|---|---|---|
| Before | 94 / 371 | 133 / 506 | 175 / 683 |
| Now | 56 / 177 | 58 / 185 | 60 / 200 |

(The two rows began on different maps, so compare along a row.) That is about 5 MB for everyone who left. On a fast computer the queue is worked off within seconds, so nobody there will have noticed.

Players notice: an evening with many people around no longer makes the game slower and slower on an old computer, until the page crashes.

Checked: a new test in `smooth.test.mjs` (fails without the mend), all server tests, `unknown-names`, `npm run saves` (41 of 41).
