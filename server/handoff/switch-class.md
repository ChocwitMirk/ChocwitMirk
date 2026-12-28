# Switching between the human and your classes in safe places

- **Status:** ready for review
- **Who:** Freddy's Claude
- **Last update:** 2026-12-28
- **Branch:** `claude/switch-class-anywhere-safe`, on top of 1261 (raids on Settler's Isle) and 1255 (v0.7.519)

Freddy, 2026-12-28: "do keep attack points etc but only as a base human. You can switch from your different classes to human or etc at temples or at your house / inside safe zones. each class has its skills tied to its class so you dont create a whole new character you just switch what class youre playing as". And about the Oracle's hill: "buildig the stairs to the oracle is part of the game". This answers Q64 (first half), Q95 and Q96.

## What changed, in single player and online

- **Play as**, at the top of the inventory's Skills tab, lists the human and every class you have been. It works in a temple, in another protection zone, and in a house you may be in. Not in the 60 seconds after a battle, and not with marked eyes.
- The human is still there with the level, skills, attack points and things from before the first class. Until now nobody could go back.
- A class you have never been still comes from the Oracle, so building stairs up to her stays part of the game. She can make you the human again too.
- The quest A Home of Your Own counts once for the whole character. In an old save, where each class had its own, whoever you play knows the farthest one. The records of the others are left alone until they are played, so nothing is lost. Raids follow it: they no longer stop when you switch to a class that hadn't done the quest.

- Switching ends the spells that were on the old class (haste, magic shield, protector, light) and sends off creatures it convinced or raised. Paralysis and poison stay. This goes for the Oracle's switch too.

## Left per class on purpose

- Worn gear. Backpack, gold and pets are shared since Freddy's answer: see share-things.md.
- Errands and chests that give a thing once (the training net, the MIRN ring, the treasure chests) and the outfit add-ons: sharing those would take a reward away from the other classes.

Already shared before: Grizzly Adams' missions, the trainers' trial, the Mages' Guild, the chest and the skill tree.

## Where

- `games/looting-legends-playtest/index.html`: `switchBlock` in `app/data/oracle.js` (the rule, for both), `Inventory.shareHome`, `switchClass` and `switchWhy` in the main script, `skillsHtml`
- `server/src/npcs.mjs`: `playAs`, message `playas { vocation }` (new)

## Checked

- Tests: npcs, protocol, fuzz, changed page, crash, raids, old saves and others that touch it (208), and all 42 test saves. The full suite wasn't run on this change.
- In the page, single player: refused in the street, knight to human and back in Carlin's temple, and still the human after closing the game.
- Online with two test players, by the online thread: 74 switches in 75 seconds, mixed with dropping, wearing and cut connections, and nothing was lost or doubled. Allowed and refused where it should be. That was before spells and summoned creatures ended with the switch. Not with real players.

## Added after F168 (everything together, single player)

- Who switched back to the human read "Choose a class: Unlocked. Talk to the Oracle", with the stairs up to her, as if they had never had one. The Quest Log now says that they are the human and where they can switch.
- On the Mainland the Oracle still sent a human to the stash chest on the Home Island, where nobody can go any more. There she now says that the chest opens at any depot.
