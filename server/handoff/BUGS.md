# Bug fix list: pick-up point

CM asked for every bug found along the way to be fixed and kept in one list to look through once everything is put together.
This file is the copy to work from. CM's copy is a Claude Doc, https://claude.ai/artifact/BPmbsPemqgPmbnkiZreWvs (private to
CM, so you may not be able to open or edit it; then just keep this file up to date).

- **Status:** in progress (stays open while the server and online work goes on)
- **Who:** Claude (thread "Fix game bugs and list them")   **Last update:** 2026-12-23
- **Unfinished code:** none. Everything below is merged.

## Next steps
1. Add a line under "Fixed" for each bug a pull request fixes, in words a player would use, with the pull request number.
2. A bug found but not fixed goes under "Open" with where it is and how to see it. Move it to "Fixed" when it merges.
3. Not tested on their own yet (PR 452): dying, being killed asleep, and the test gear button with small stones in hand.

## Open (found, not fixed)
- 6 Cat and Bat spots in Rookgaard are empty, in single player too: those creatures don't exist in the game yet.

## Fixed: single player
- Some creatures stayed invisible but could still attack you, because of the Santa hats. The hats are off for now (`SANTA_HATS` in `app/game/holidays.js`), and the cause is fixed, online too (569)
- The crafting bench opened Settings behind it, and you couldn't move after closing the bench, online too (found by Freddy, PR_NUM)
- The button said "Talk to" when E picked something up or started training, so Kyra's archery target seemed blocked by Scarlet Anne, online too (found by Freddy, PR_NUM)
- The turtles and the small boats named the place you came from, online too (found by Freddy, PR_NUM)
- The shops didn't say when a weapon isn't for your class, and items said "paladin" for the Ranger, online too (found by Freddy, PR_NUM)
- Kyra's shut houses gave no sign that they're locked, online too (found by Freddy, PR_NUM)
- The raid report said every wooden piece was damaged when it had only worn down by itself, online too (found by Freddy, 546)
- The quest log still said "Choose a class" after you had one; it says the Oracle can change it now, online too (534)
- Esc and M didn't close the quest log, and Esc opened Settings behind it, online too (found by Freddy, 527)
- The building panel covered the key hints and your health and mana, online too (found by Freddy, 527)
- Gold and tokens were cut off in the inventory in a small window, online too (found by Freddy, 527)
- "You loot 2 gold coin" and "a antidote potion", online too (found by Freddy, 527)
- Spell buttons and shops didn't show the level you need, online too (found by Freddy, 527)
- A new character's backpack was full and nothing said that Captain Seahorse has a bag for you, online too (found by Freddy, 527)
- The Oracle didn't say that a human's things stay behind when they take a class, online too (found by Freddy, 527)
- Creatures in a cave far below or above you could notice and hunt you through the rock, online too (498)
- A charged wand shot splashed onto creatures on the cave floor below its target, online too (498)
- On the Mainland the quest box still showed the starter island's Voyage Supplies and Hunting Island, online too (498)
- A raid report said no buildings were destroyed when its fires had burnt the whole base down, online too (496)
- A wolf pack's wave message said "3 wolfs", online too (496)
- Bites of ten poisonous creatures, such as spiders, snakes and scorpions, never poisoned; half of those that hurt you do now, online too (494)
- With two raid reports at the same moment, only one was shown; closing the first shows the second now, online too (489)
- Raiders could start in the sea and never arrive, which stalled the raid, online too (488)
- A raider carrying loot could get stuck on rocks by its exit and hold up the next wave, online too (488)
- Leaving the island mid-raid lost the report of what was taken before you left, online too (488)
- The wave message said "3 cyclopss", online too (488)
- Raiders taking coins from the stash could leave phantom coins in the chest, online too (484)
- The raid report said "Driven off" even when nobody was killed and the raiders got away with your things, online too (484)
- Creatures on mountains higher than 50 m were deep inside the mountain: frost trolls on the Mainland, some goblins and wyrms on
  Kyra, online too (480)
- Things dropped on those mountains fell inside them, online too (480)
- The Santa hat could be missing from your character for a whole session, online too (478)
- Beside the stash chest or a depot, "Gather the stone" could take the E button; the closer one gets it now, online too (478)
- The title screen's date was a day behind the browser tab's (478)
- Three of Grizzly Adams' six missions couldn't be finished on the Mainland, because no orcs or demons live there, online too (474)
- Ordinary spiders and tarantulas didn't count for Grizzly Adams' spider mission, online too (474)
- Arriving in a big area such as Kyra or the Mainland froze the game for up to half a minute, online too (471)
- Chopping with the axe also swung your weapon at the tree, so each chop hit twice, online too (469)
- The shovel refused to dig sand on much of the Home Island's beach, because there is a cave below it, online too (464)
- Burning walls and roofs never lost health, so fire couldn't burn a building down (465)
- Rats in the sewer under your feet could keep the golden falcon from coming (online too) and stop you from sleeping (460)
- If the browser refused to lock the mouse once, left click couldn't attack until a reload, online too (456)
- After a reload the game could say it had frozen last time when it hadn't, online too (456)
- The Chameleon rune could stop with an error when a glow or name tag was in view, online too (454)
- Supply drops said "25 thatchs", online too (454)
- Small stones in hand: equipping another weapon added a free stone (452)
- Small stones in hand: dying or being killed asleep could drop one stone too many, online too (452)
- A stack in the safe pocket came back as 1; online the pocket refused stacks (452)
- Taking small stones in hand while holding a spear put the spear in a second backpack slot (452)

## Fixed: online play
- Online, a creature you turned into a chicken stayed one on your screen for good, and other players never saw it change, or your arrows, spears and stones fly (564)
- Online, quick sword and fist combos lost some of their blows (561)
- L10: every creature within 90 m was sent to every player 10 times a second, also when it stood still. (559)
- L9: a raised shield did nothing against players, pings stayed with their maker, and spells used no stamina online. (556)
- Your own raised or convinced creatures were drawn as enemies, and your attacks and spells aimed at them (554)
- Runes: fields and walls were invisible to whoever came later, wild growth couldn't be cut, bombs hurt twice, missiles aimed at nothing hit the nearest creature (553)
- A healing rune aimed at a pet healed you instead (551)
- Magic Shield and Protector did nothing against players, a wand shot that hit nobody cost no mana, and a bolt in the air was lost when you cast a spell (549)
- Arrows, bolts and stones were gone after a shot, a bow's draw didn't count, aimed crossbow bolts did nothing past 8 m, and arrows in the air were lost when you cast a spell (547)
- Sweeping blows hurt only one creature, clubs didn't push or stun, and shields didn't stop thrown stones or arrows (543)
- The Captain's training net was refused on the Home Island, the only place it should work (Freddy, F2)
- Online, deer stood bunched up instead of spreading out over the whole island (531)
- Special arrows and bolts did only their plain damage, and a storm arrow used up two (539)
- Spears couldn't be thrown at all (541)
- Santa hats floated in the air above people lying asleep (534)
- Third security review (533): levitating went through walls; pressing the training button again and again trained faster; the Oracle
  changed your class in the middle of a fight between players or while your eyes glowed; dead players could open supply drops
- A supply drop you had opened came back after a server restart (562)
- Giving an account a new password left whoever was playing on it in the game (562)
- A supply drop could be used up without giving you anything if saving failed (533)
- Log out gave no warning where your body can be killed; it asks first now (found by Freddy, 527)
- An outfit add-on you had taken off was back on after logging in again (512)
- **The goblin raid test failed about one run in eight** (T1). Two chances the test didn't allow for: a wave of three goblins, and a goblin that had bumped into the base. Test only, nothing changed in the game.
- After signing off mid-raid, nothing ever told you what the raiders had stolen (499)
- The dwarven halls' people and Pickle and Fickle said they couldn't help you (498)
- Other players were drawn bare for a moment while their class outfit loaded (498)
- Things on the ground right beside a person couldn't be picked up, single player too (498)
- A backpack lost by dying fell apart into up to 20 loose things, which you couldn't pick up again without a backpack (498)
- First Mate Gully said his sea chart was still lost after you had brought it to him, until level 25 (501)
- Online, anybody could press N for god mode and fly until the server pulled them back (found by Freddy, 519)
- Online, a new character had to choose a class before starting, and started at level 8. It starts as a level 1 human now, and the Oracle gives a class at level 8, as in single player (519)
- Online, dying didn't say that you lost your backpack or gear (503)
- Online, the corner said only "No PvP" where a signed-off player's body can still be killed and robbed. It says "No PvP, but unsafe to sign off" there now (503)
- Online, the quest log said "Choose a class: Unlocked at level 8", though you picked the class when you made the character (503; since 519 you pick it at level 8, so the line is back)
- The browser tab had no icon, single player too (503)
- The Oracle never offered her outfit hunts, so nobody could earn a helmet, hood, hat or cape (492)
- Other players were drawn wearing every helmet and cape, earned or not (489)
- Other players' alternate outfit style, hat and outfit colours never showed, and your own were forgotten at log-out (489)
- Other players didn't wear the Santa hat (489)
- Sleeping players' bodies wore the full set instead of the plain class outfit (489)
- Being far away on the Home Island during a raid counted as beating the raiders (484)
- The raid report left out what raiders got away with, and a raid you missed was never reported when you got home (484)
- Every bow shot had two chances to miss (478)
- Each blow by a convinced or raised creature made the area's other creatures stop for a moment (478)
- Snowballs couldn't be thrown: the server always looked for small stones (476, 478)
- Throwing a stone or snowball, or shooting an arrow, at nothing didn't use it up (476, 478)
- Blueberry bushes on the Home Island and wild mushrooms couldn't be picked (469)
- The Home Island's stash chest opened but refused to take anything (469)
- The Farmer's Catalog on the Home Island refused to talk or sell (464)
- The Oracle refused to talk (464; since 519 she also gives and changes classes online)
- Creatures could appear on top of players' foundations (464)
- Milking cows, digging up graves, making snowballs and digging in sand put nothing in your backpack (457, 461, 464)
- The maps had far fewer creatures than in single player: wildlife, sewer rats, sheep and the sand island's minotaurs were missing (460)
- The "Online · 1 player here" label covered the Settings title, the inventory tabs and the messages at the top (456)
- Small stones, plants and blueberries couldn't be picked by hand (450, 456)
- The Stealth, Antidote, Destroy Field, Destroy Magic Wall and Disintegrate runes said they weren't available yet (451, 456)
- 13 War Wolf and Orc Spearman spots in Rookgaard were empty; they get Wolves and Orcs, as in single player (454)
- Kills gave no training time, so the trainers' trial and home island quest could not be finished (449)
- Training kept rebuilding your backpack, weapon and shield until the game ran out of memory (449)
- After a lost connection you could still look like you were training (449)
- Lava could knock you out on your own screen while the server still had you alive (447)
- Swamp water and tar didn't slow you on the server (445)
- Lava couldn't hurt you (439)
- A fire rune's burn did no damage after the first hit (436)
- Captain Seahorse's boat trip was refused: the server had him about 40 m from his boat (435)
- The voyage supplies quest counted as already done (435)
- Captain Seahorse's bag and rat job weren't saved (435)
- You could walk through training stations (434)
- Fire, energy and poison fields could hurt players you may not fight (430)
- Prison and wall runes could lock in protected players or block a town (430)
- Fish and conjured runes sent to the chest didn't stack (430)
- Tree stumps always said they grow back in about 1 minute (416)
- Creatures that start inside a town got a broken position (398)
- Doing something the server didn't support yet could throw you out (389)

## Reported, but not a bug
- "Lootalulu's swamps slow nobody": all the visible swamp water slows you, checked in the real page. The spots in the report are
  dry ground above the water. Leave the markers' level at 0; raising it would flood the dry ground.
- "There are no cows to milk", "fire creatures are rare" and "standing in a field with a shield trains shielding": the same in
  single player. No map has cows, only two Dragon Lords are on a map, and Emberfang only comes in home raids.
- "Can't move part of a stack into the stash": the game only moves whole stacks, in single player too.
