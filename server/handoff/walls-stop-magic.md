# Walls stop wands, rods, attack spells and runes

- **Status:** ready for review. Claude's choice, CM can change it
- **Who:** Claude (accounts thread), in CM's project
- **Last update:** 2026-12-24
- **Branch:** `claude/project-thread-a5wg2g`

## What changed

Online and in single player, by the same code (`app/sim/combat-rules.js` in the page: `clearShot`, `boltReaches`, `blastReaches`).

- **What flies at one target** (wands, rods, strikes and other missile spells, missile, paralyze and convince runes) needs a way there, as an
  arrow does. Without one: "Something is in the way. Move until nothing is between you.", and no mana, rune or cooldown is spent.
  If you didn't pick a target, it takes one that it can reach before one behind a wall.
- **Waves, beams, area spells, a wand's charged splash and area runes** skip whatever has a closed wall, a shut door or cave rock between it
  and where the spell starts (for a rune: where it lands). Trees, rocks, fences and windows don't shield from these.
- **Area, field, polymorph and drunk runes aimed at a spot** behind a closed wall are refused and kept. Fields and bombs don't lie past a wall.
- Healing, raising and clearing walls and fields, animate dead and arrows are as they were. The walls that runes make stop nothing that
  they didn't stop before (they don't stop arrows either).
- Online a shot also counts from where you both were a moment ago, as for arrows (L78).

**To switch it back:** `MAGIC_STOPS_AT_WALLS = false` in `app/sim/combat-rules.js`. The page and the server both read it.

## What was tried

- `test/magic-walls.test.mjs`: a real stone room with a wall, a door, a window wall and a fence; a rod, spells and runes at a bear on each side.
- In the real page, online and in single player: a strike, a wave, an area spell, two runes and a rod, with the way shut and open.

## Couldn't try

- Two people at a distance over a real, slow connection.
