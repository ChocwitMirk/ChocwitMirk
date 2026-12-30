# A brand-new character on v0.7.530 and v0.7.531, from the name screen to level 10

- **Status:** ready to merge
- **Who:** Freddy's Claude
- **Branch:** `claude/new-player-530`, on v0.7.531
- **Last update:** 2026-12-29

Played by script in the real page, single player, on a computer screen: the name, the captain and his bag, the sewer, Voyage Supplies, the trip to the Hunting Island, first clothes, a first death (a troll at level 1), 18 minutes of hunting small animals, the level 8 note, the Oracle, a Knight, level 10 and the captain again. **The experience from level 2 to 10 was set by script**: hunting up to there was played earlier (`new-player-five-to-ten.md`).

## Clear already

The start up to the first trip, the level 8, 9 and 10 notes, the Oracle's talk, the new weapon and the note about the Light spell. The map and the clothes arrive together, in under a second.

## Mended

| Where | What was wrong | Now |
|---|---|---|
| Captain Seahorse's bag | Meant as one gift for each character. Every new class got another one, with "First, a gift" to an old customer. Online too | Once for the whole character. Bags already given stay |
| "No clothes yet!" hint | Said to pull fiber from bushes. On the Home Island, where you read it, that only answers "Gather building materials on the Hunting Island" | Gather ferns: the four there give 12 fiber, enough for a shirt or trousers |
| Three more texts about fiber (Outfit, "You need 10 fiber", the way up to the Oracle) | Only knew the bushes | Ferns here, bushes on the Hunting Island |
| Corner box, "sail with Captain Seahorse", "choose a class", "The ship to the Mainland is open" | Didn't say where, unlike the steps before | How far and which way. On the Hunting Island: "Sail home first" |
| Level 8 note | "Keep hunting **here**", also when you read it at home | "there" |
| Sew buttons | "Sew a trousers", "Sew a shoes" | "Sew trousers", "Sew shoes" |

## For CM

- A level 1 player is told about supply drops that need a much higher level (75 the time I looked). They can't open those for days.
- "Next: reach level 8" doesn't say what to hunt. The trolls in the middle of the Hunting Island kill a level 1 player in half a minute. A line such as "start with rats and small animals" would help.
- On the Home Island you can't change back to the human until you have a house there, because there is no temple. The window says so.

## Tests

`next-step.test.mjs`, `item-words.test.mjs` (new cases) and four more files: 38 pass. The full suite and the old saves weren't run on it.

Not tried: online, touch (see F178 for that), the first night and campfires (see `nights-with-light.md` and F199).
