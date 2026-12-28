# Home raids only on Settler's Isle (Q3)

- **Status:** ready for review
- **Who:** Freddy's Claude
- **Last update:** 2026-12-28
- **Branch:** `claude/raids-settlers-isle-again` (replaces pull request 317, which is too old to merge)

CM, 2026-12-27: "yes the raids should only happen once youre to the mainland and youre over lvl 20".

## The rule now, in single player and online

- Raiders only come to your home on Settler's Isle, never to the Home Island.
- Only when all three are true: you sailed for the Mainland, your class finished A Home of Your Own (`homeQuest.step` 6, when the house chest stands), and it is level 20 or more. Level 20 itself counts, as before (`RAID_CONFIG.minLevel`).
- The quest belongs to each class, so a class without its home there has no raids. Switching to one calls off a warning, and ends a raid that is going on.
- Goblins and trolls go for the house chest, where they went for the chest by the campfire.
- Level 9's note, the banner, the warnings and the developer window name Settler's Isle. Who may be raided hears it once (`raidsOn520`, also for those who had heard about the Home Island).
- A warning for the Home Island in an old save is dropped, and old reports don't open again.

What raiders do, how many come and how often is unchanged.

## Also mended: a raid that was due when you opened the game

The title screen stands on the Home Island and you begin as a human for a moment. With the new rule, a raid due at your house would have been called off then, or counted as missed. Single player raids now wait until you are back where you were, as the class you were. Seven of the test saves caught it.

## Where

- `games/looting-legends-playtest/index.html`: `RAID_CONFIG`, `Raids.over`, `Raids.newHome`, `new Raids({ stash })`, `levelNotices`, `raidBanner`
- `server/src/raids.mjs`: `HOME`, `stashOf`; `ctx.raids.chest(session)` says where the house chest stands
- `server/test/settled.mjs`: gives a test character a home there

## Checked

- All tests that raids touch (236) and all 42 test saves pass. The full suite wasn't run on this change.
- In the page: a goblin and a troll raid on Settler's Isle in single player. They came ashore, took from the house chest, and the report came. The developer window refuses one anywhere else.
- Not tried with real players online, and nothing was measured on CM's server.

## For CM

- Friends in one party still hear of each other's raids, but only once they have sailed themselves.
- Nothing wears down on Settler's Isle, and the whole island may be built on, so walls there last until raiders break them.
