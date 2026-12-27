# Creatures that hop, slither, crawl, fly or float

Freddy asked for creatures that move believably. The walking ones were done before, so I looked at the rest. It isn't a job in TASKS.md. Speed, strength and looks are unchanged.

## What I found

I drove all 102 kinds through standing, setting off, a turn of 90 degrees and a stop, and measured how far they tip, rise and sink from one picture to the next. There are no bats, slimes, ghosts or creatures that swim; the Quaras walk on legs.

**Already right, not touched:** Wasp, Bonelord, Beholder, Seagull, Parrot, Energy Elemental and the Hornwing move smoothly and never touch the ground. Five that fly or float (not the Beholder or Parrot) also chased a player over a shore on Lootalulu and never went under water. The Rotworms sink into their hole on purpose.

**Mended:**

| | Before | Now |
|---|---|---|
| Frog, Toad: how fast the nose tips at a landing, running | 36 rad/s, up to 0.6 rad in one picture | 9 to 13 rad/s |
| Frog, Toad: the same, wandering | 21 rad/s | under 2 rad/s |
| Snake: how fast its wave runs back when it moves at 2.5 m/s | 0.80 m/s | 2.10 m/s |
| Centipede: how fast a foot on the ground slides at 2.5 m/s | 2.48 m/s | 1.29 m/s |

- **Frog and Toad** use the leaps the Rabbit has (`BOUND`), so they go further with each hop when they are faster, instead of about nine tiny hops a second.
- **Snake:** the wave now runs as fast as the snake moves (`slitherRate`), so its bends stay about where they are on the ground. A creature disguise as a snake does the same.
- **Centipede:** a leg is up while it reaches forward and down while it pushes back. Before, it went up and down three times for one step.

## How it was tested

- The same measurements on the old and the new page, and a film of both side by side.
- Online with two players, wandering and hunting: the four move the same on both screens, and the hops, waves and legs go by the speed there too.
- `npm test`: 1,098 of 1,099 passed. The one that failed is "killed in the middle of everything, again and again" in crash.test.mjs (round 2: item 2456, the bow, was there once more than expected). It passed in five runs on its own afterwards. This change only touches how the page draws creatures, so I don't think it comes from here, but I didn't find out why it failed. Whoever has the server's saving may want to look.
- `npm run saves`: 41 of 41 ok.

## Not checked

- On a phone or a real graphics card.
- The Centipede's feet still slide by about half its speed: its legs are stiff, so they can't keep still on the ground.

## For whoever merges

Built on 1224. Order: 1181, then 1197 and 1209, then 1212, 1215, 1224, then this.
