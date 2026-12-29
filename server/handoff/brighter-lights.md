# Brighter lamps and fires, and two light spells

Freddy's wish, 2026-12-29: "torches and lamps in town should just be brighter as well as fireplaces. The light spells besides practice light should also light up things around you. i like the dark because it helps make the light spell more usefull". It answers number 17 on CM's list (dark nights, PR 1325) from Freddy's side: the night stays as dark as it is.

## What changed

- **Street lamps, pier lamps and campfires** reach about 30 m instead of 14 to 17, and fade more slowly on the way. Right under a lamp it is about as bright as before.
- **Braziers, mine lanterns and forges** reach 18 to 20 m instead of 11 to 12.
- The game has no fireplaces inside houses; the fires it has are campfires, braziers and forges.
- **A lamp in the street no longer shines into a cave under it.** That happened before too, in the two caves on Lootalulu that lie under lamps.

Average brightness of a picture at midnight (0 to 255):

| Place | before | now |
|---|---|---|
| Kyra, street | 10.6 | 43.2 |
| Kyra, bazaar | 10.0 | 41.8 |
| Carlin | 9.4 | 38.9 |
| Venore | 8.9 | 51.2 |
| Dwarven hall | 28.3 | 82.5 |
| Dwarven forge | 8.9 | 25.1 |
| Kyra, 12 m from a campfire | 0.7 | 3.1 |
| A field with no light | 0.3 | 0.3 |

## Two new spells: CM, please look at the numbers

The game had only Practice Light. Freddy chose on a card to add these two, for every class:

| | Level | Mana | Lasts | Reaches |
|---|---|---|---|---|
| Practice Light (unchanged) | any | as before | 3 minutes | 6 m |
| Light (utevo lux) | 8 | 20 | 6 minutes | 20 m |
| Great Light (utevo gran lux) | 13 | 60 | 11 minutes | 34 m |

A message tells you at level 8 and 13 that you have a new spell. The hints in the dark name the best light spell you know. A carried torch is unchanged.

## Checked

- The page has as many lights as before (14 on Kyra) and about as many draw calls (308 against 311), so nothing should be slower. Time on a real graphics card is not measured.
- Walking along a street in Kyra, Carlin and Venore: lamps still fade in and out, and the step is smaller for its brightness than before.
- Noon looks the same.
- The server takes both spells: mana, minutes and name (`spells.test.mjs`). `brighter-lights.test.mjs` checks levels, classes and how far everything reaches.

## Not checked, or left alone

- Phone, real graphics card, and two real players online. Other players see the orb over you but not your light (Q72, CM's question).
- The wall torches in the caves of the old Mainland, and torches you carry, are as before: Freddy asked for towns.
- The standing lantern you can build still gives no light (Q29, CM's question).

Pictures and scripts: project files `brighter-lights/`.
