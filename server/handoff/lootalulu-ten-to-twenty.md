# Levels 10 to 20 on Lootalulu, going by what the game says

Single player, by script, on the branch of F158 (v0.7.517). A new Knight sailed to Lootalulu at level 10. Every direction the quests and people give was
read there and searched for on foot on the map. Nobody hunted: [F18](F18.md), [F54](F54.md) and [F56](F56.md) did that for these levels.

## Mended

- **Svargrond can't be walked to, and nothing said so.** The trainers' trial, which the home quest needs, sends you to its training yard. Registrar Quill said
  "350 west and a bit north", which is open sea. A boat goes there from the shore 55 metres north-east of Venore. He and the Quest Log say so now.
- **Grizzly Adams sent you to cyclopes nobody can reach.** The three south-west of Darashia stand on a hill with sides of 75 degrees (`APART` in
  `reach.test.mjs`). He and the Quest Log now name the two you can walk to: 140 metres west of the harbour, and 120 metres south of Venore.
- **At the harbour nobody knew the way to Registrar Quill**, the first thing the corner box asks for. Harbourmaster Tobias has the new word "dwarven city", and the
  Quest Log says 350 metres north of the harbour, and where the ship to Kyra lies.
- **The corner box** says "choose a class" to somebody who came without one, and counts the gold for the deed ("Gold for the deed · 800/5,000", the bank included)
  where it said "buy the deed" to somebody who couldn't pay. The Quest Log says what you carry and what is in the bank.
- Below level 10 on the Mainland (a new class starts at 8) the Quest Log said nothing about the home quest or Grizzly Adams. Now it does.

Tests: `missions.test.mjs` measures the new directions on the maps, `chart-way.test.mjs` has the corner box.

## Checked, nothing wrong

On foot: harbour to Quill (393 metres, no creatures near the way), Carlin, Venore, Darashia, the boat to Svargrond and the walk from its pier, the poison spiders
by Carlin, the orcs, the trolls, the minotaurs by Darashia.

## Reported, not changed

- The three cyclopes on the hill by Darashia still stand where nobody gets to them. A way up would make a good hunting place for level 20: that is for whoever does the maps.
