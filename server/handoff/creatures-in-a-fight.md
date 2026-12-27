# Creatures step when they are pushed

Freddy asked on December 27 that creatures walk around properly. It isn't a job in TASKS.md. In a fight they often slid: you walked into a Wolf, or round a group, and they moved back or sideways with their legs standing still. The legs only counted movement straight ahead.

## What changed

- A creature that is pushed back or aside, by you or by the others round you, now steps that way. Pushed backwards, its walk runs backwards.
- It steps at most as fast as it walks, so a hard shove doesn't make its legs whirl. In the air, lying down or dead it doesn't step.
- Looks only. Where creatures stand, how fast they are and when they hit is the same. The change is in `_inStep` in the page, so it works alone and online.

## In numbers

How much of the time that a creature moved, its legs stood still:

| | before | after |
|---|---|---|
| Wolf, you walk into it and away | 55% | 0% |
| Troll, the same | 55% | 1% |
| Giant Spider, the same | 45% | 0% |
| 5 Wolves, you walk round them | 23% | 0% |
| 6 Orcs, the same | 15% | 0% |
| 2 Dragons, the same | 19% | 0% |

## How it was tested

- All 1,099 server tests pass, `unknown-names.mjs` is clean, and all 41 test saves load.
- Filmed in the page before and after with a Wolf and a Troll.
- Online with two players and a few Wolves: on the page of the player they hunted, their legs stood still in 3 of 309 moments of moving. The friend's page showed too little movement (19 moments, none still) to say more.

## Not checked

- A real phone and a real graphics card.
- Stepping sideways uses the ordinary walk, because the models have no sidestep. The feet still slip a little then.

## For whoever merges

Built on PR 1209 (F151), which is built on PR 1181. Merge those first.
