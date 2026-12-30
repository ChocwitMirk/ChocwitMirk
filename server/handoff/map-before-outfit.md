# The map comes before your outfit, and what else loading and memory look like

Not a job in TASKS.md: speed work, because every open row left needs a person, a graphics card, a Windows PC, CM's server or the loot lists. Page only. Measured on `claude/looting-legends-v0.7.526`, handed in on `main`; no graphics card here.

## What changed
Somebody who opens the game on Lootalulu, Kyra or Settler's Isle with nothing kept in the browser waits on a stand-in island until the map is in. A Knight's outfit (3.5 MB) came at the same time and slowed the map (5.9 MB) down. Now outfits wait for the map you're waiting for. A map that is fetched ahead while you play holds nothing up.

| First visit, level 20 Knight on Lootalulu | before | now |
| --- | --- | --- |
| 5 Mbit/s: the map is in after | 24.3 s | 18.6 s |
| 5 Mbit/s: the outfit is in after | 19.5 s | 25.6 s |
| 10 Mbit/s: the map is in after | 12.9 s | 10.3 s |
| 10 Mbit/s: the outfit is in after | 10.8 s | 13.8 s |
| 5 Mbit/s: you stand on the real island (middle of three runs each) | 45 s | 38 s |
| 10 Mbit/s: the same (middle of seven runs each) | 27 s | 23 s |

**The price:** on a slow line you stand there without your outfit 3 to 6 seconds longer. The times to stand on the real island swing by several seconds from run to run (in two of the seven pairs at 10 Mbit/s the new page was slower: 31.3 against 36.6 and 25.0 against 28.4), the times for the files do not.

## Measured, nothing to mend
- **Memory:** 21 trips between Settler's Isle, Kyra and Lootalulu. On Lootalulu 149 MB after the first round and 151 after the seventh, map and model data 481 and 484 MB, pictures 215 and 215.
- **Loading against v0.7.519:** two runs of each, no slower.
- **New player:** walking after 6 to 7 seconds.

## Tried and taken out
The caves are the longest single piece of work after the map is in (1.8 s on Lootalulu). Keeping the noise for a whole column and skipping solid rock gave exactly the same shape, but Lootalulu took 1.88 s instead of 1.77, Kyra 1.15 instead of 1.47. Not worth more code in two places.

## Tests
All pass (339 and 988); one new in page.test.mjs for the order.

## Online, two test players
Tried with v0.7.527 merged in: a Druid stands in Carlin while a Knight comes in with an empty browser, on a slow line.

- **The Knight always has the outfit on** when the game lets them in: online you wait at the title until both the map and the outfit are there.
- **You get in after about the same time:** 41.7 s before and 41.7 s now at 5 Mbit/s, 25.0 and 23.4 s at 10 (one run each; the test page itself came unpacked, so a real one is quicker).
- **The friend** sees the Knight standing there from the moment they sign in. Creatures leave them alone until they are in, as before.
- **The Knight** sees the friend at once, but without an outfit until its files are in, about 7 to 9 s after getting in at 10 Mbit/s. That was so before too.

Tried and left out: building the island while the outfit is still loading. It saved 2 to 3 s at 5 Mbit/s and nothing at 10.

## Not checked
A real graphics card, a phone, the real website.
