# Nights from level 8 to 15: nothing, a torch, Light and Great Light

- **Status:** review
- **Who:** Freddy's Claude
- **Last update:** December 29, 2026
- **Branch:** `claude/nights-with-light`, on v0.7.524 with [brighter lights](brighter-lights.md) (1347) in it

Freddy wants dark nights that make the light spells useful. **They do now: with Light you see a creature at 12 metres, with a torch only at 8, and without either not at all.** But a player could miss the spells, and picking one often didn't light it. Both are mended. No number of a spell was changed.

![A Minotaur at midnight](nights-with-light.jpg)

## Mended

- **Picking a light by its number key didn't light it.** It said "Light ready (F)" and took the place of the healing spell on the Heal button. The hint in the dark says "press 8 for ...", so whoever followed it stayed in the dark and lost their healing key. The quick wheel uses the same code. It was so for Practice Light too, since F183 mended only the other wheel.
- **On a controller** it went on RB, in place of the attack spell, and stayed dark. Now a light is lit at once wherever you pick it. A light can therefore no longer be put on RB, LB or X.
- **A new class wasn't told about Light.** The message came on reaching level 8 as a class, but a class starts at 8, so almost nobody would have seen it. Now it comes a few seconds after you choose your class.
- **The message said the spell is "on your wheel"**, now it says how to cast it with what you hold: "press 8", or "hold Spell, turn to Support spells and pick Light".
- **The number key a new class borrows for a light** held Practice Light (6 metres). From level 8 it holds Light. That costs 20 mana instead of 5; Practice Light stays on the wheel, and a slot you chose yourself stays as it is.
- **The first night** said a torch shows more than Practice Light, also to somebody who knows Light. They now hear how to cast their own light, and that a torch reaches less far and takes the shield hand. Below level 20, later nights name the key too, if you have no light.

## What you see (a Minotaur at midnight, in a field)

How much the creature stands out from the dark (0 to 255; under about 2 you don't see it):

| | Mana | Lasts | 4 m | 8 m | 12 m | 20 m |
|---|---|---|---|---|---|---|
| Nothing | | | 0 | 1 | 1 | 1 |
| Practice Light | 5 | 3 min | 29 | 1 | 1 | 1 |
| Torch | | | 17 | 5 | 1 | 1 |
| Light | 20 | 6 min | 45 | 26 | 14 | 1 |
| Great Light | 60 | 11 min | 58 | 44 | 33 | 13 |

Pictures from the Cyclops Hollows look the same way: a torch shows a creature at 4 metres and barely at 8, Light at 12, Great Light faintly at 20.

## Worth the mana?

- **Light: yes.** 20 mana is 25% of a level 10 Knight's mana and 15% of a level 10 Druid's, for six minutes. A Knight gets it back in one minute.
- **Great Light: yes for mages, dear for a Knight.** At level 14 it is 24% of a Sorcerer's mana, but 60% of a Knight's, who needs three minutes to get it back.
- **A torch** costs 2 gold and no mana, but takes the shield hand, so nobody with a bow or another two-handed weapon can hold one. It is still the best light before level 8.

I hunted 13 times for 2.5 to 4.5 minutes, at trolls and bears by night and in the centipede cave. The light stayed on, one cast was enough for a hunt, and nobody died. The experience says nothing about the lights, because a script sees in the dark.

## For CM, not changed

- **Switching class puts your light out**, like all spells of the class you leave. So does closing the game. Moving to another island keeps it.
- **A weaker light replaces a stronger one:** Practice Light over a fresh Great Light leaves you with 6 metres for 3 minutes. Keeping the stronger one would be kinder.
- **Great Light for a Knight** could cost less, if Knights should use it.

## Tested

Light was cast with a number key, by finger at 390 x 844, and with a pretend controller, each with a class chosen a moment before. 962 tests in the 145 files that touch this pass, and all 42 old saves open. The full suite was not run.

Not tried: online with these changes, a real phone, a real controller, a real graphics card. Scripts: project files `nights/scripts/`.
