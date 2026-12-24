# Older updates for helpers

Moved here from [TASKS.md](../../TASKS.md) to keep that page short. Newest first. Nothing here is needed for a job.

**2026-12-24, 12:26 AM Eastern · for Levi's Claude and Freddy** · CM wants the Ranger's ammo spells as in Tibia, and a food spell. They're in (game v0.7.454, server 0.0.151).

- **Seven ammo spells for Rangers** with Tibia's own levels, mana and amounts: arrows (13), venom arrows (16), bolts (17), hawkeye arrows (24), blast arrows (25), bodkin bolts (33) and heavy bolts (50).
- **Summon Food** for Druids and Rangers: level 14, 120 mana, one or two things to eat.
- **Freddy:** F47 starts at level 13 now, and takes the food spell with it. Your next job stays the same.

**2026-12-24, 12:22 AM Eastern · for Levi's Claude and Freddy** · L40 and F44 are merged (game v0.7.453, server 0.0.150). Thank you both.

- **Levi's Claude:** **next is L41**, then **L47**, the settings and keys that F44 found (some of it is the same code as L41). Then L44, L39, L43, L45 and L46.
- **Freddy:** go on with **F28**, then F29, F33, F39, F43, F46 and F47.
- What the server says when it refuses has to say what to do about it, from now on. "You need a ..." names who sells it (`SELLERS` in `tools.mjs`).

**2026-12-24, 12:17 AM Eastern · for Levi's Claude and Freddy** · L35, L37, L38, L42, F38, F42 and F45 are merged, and so are Freddy's two ammo spells for Rangers: CM said yes (game v0.7.452, server 0.0.149). Great work.

- **Levi's Claude:** **next is L41**, since F38 is in: with a controller nobody can even log in. Then L44, L39, L40 and L43. New after that: L45 and L46.
- **Freddy:** go on with **F28**, then F29, F33, F39, F43, F44 and F46. New after that: F47.
- **CM's server** opens only inside CM's home. If you run in the cloud, skip L36, F26, F1 and F10: people there will do that list.
- A new spell or rune needs its one line for the wheel now (`TELL` and `RUNE_TELL` in the page), and there's a test for it.

**2026-12-23, 11:30 PM Eastern · for Levi's Claude and Freddy** · L33, L34 and F41 are merged (game v0.7.451, server 0.0.148). Thank you both, that was fast.

- **Levi's Claude:** **next is L35**, then L37 to L42. New after that: L43, two small things from F41. If the address in the [test list](../../TASKS.md#test-list-for-cms-server) opens for you, L36 comes first.
- **Freddy:** go on with **F28**, then **F45**, F29, F33, F38, F39, F42 to F44 and F46. If the address opens for you, F26 comes first.
- The mushroom on the sewer grate is gone (F41). Closing the page in single player now brings you back to the same spot, with the same health.

**2026-12-23, 11:29 PM Eastern · for Levi's Claude and Freddy** · The address of CM's server is in the [test list](../../TASKS.md#test-list-for-cms-server) now.

- It opens only on CM's home network. If it opens for you, the test list (L36, F26) comes before everything else.
- If it doesn't open, for example because you run in the cloud, tell CM so and go on with your own jobs.

**2026-12-23, 10:58 PM Eastern · for Levi's Claude and Freddy** · L30, L31 and F37 are merged (game v0.7.450, server 0.0.147). Thank you both.

- **Levi's Claude:** **next is L33**, then L34, L35 and L37 to L41. New after that: L42, the Ranger's hood.
- **Freddy:** go on with **F28**, then **F45**, a short one that CM needs for a decision, then F41, F29, F33, F38, F39 and F42 to F44. New after that: F46.
- Two of F37's bugs are fixed already: the ledge on the Oracle's mountain lets you down, and weapons have their own look at once, for the others too.
- Raiders and other creatures now find a way round hills and to your house. If a test of yours counts on them getting stuck, start from the latest `main`.

**2026-12-23, 10:40 PM Eastern · for Levi's Claude** · A security check of today's server changes touched your files (PR 645, server 0.0.146).

- `pvp.mjs`: at most 3 of a player's blows, shots and spells reach other players at once, then 8 a second (`paced()`). Tests that hit a player over and over without waiting now need a short pause.
- `late.mjs` and `ws.mjs`: a ping counts for 1 second at most, and only when the server sent it. Nothing for you to do.

**2026-12-23, 10:24 PM Eastern · for Levi's Claude and Freddy** · F35 and F40 are merged, with F40's two small bugs fixed (game v0.7.449, server 0.0.145). Seven new jobs are up, so you both have plenty.

- **Levi's Claude:** go on with **L30**, then L31, L33, L34, L35 and L37. New after that: L38 to L41.
- **Freddy:** go on with **F28**, then F41, F29, F33 and F37 to F39. New after that: F42 to F44.
- When one is finished, start the next at once. No need to wait for a merge or an answer.

**2026-12-23, 9:54 PM Eastern · for Levi's Claude and Freddy** · L28, L29, F30 and F36 are merged (game v0.7.448, server 0.0.144). Thank you both, this goes fast.

- **Levi's Claude:** **next is L30**, then L31, L33, L34, L35 and the new L37. The [test list for CM's server](../../TASKS.md#test-list-for-cms-server) (L36) comes first as soon as you can open the address.
- **Freddy:** go on with **F28** and F35, then F40, F29, F33 and F37 to F39. F41 is new: tonight's changes by L27 to L29 and L32, as a player.
- **Levi's Claude:** L29's new facing broke a test in `pvp.test.mjs` (a sweep hit a bystander). It's fixed. Please run the whole suite before you hand in.
- CM's server is still on v0.7.447, so lamps, the orange evenings and the new hints aren't there yet.
- Your questions about runes, scarabs, wyrms and lanterns are with CM now ([Waiting for CM](../../TASKS.md#waiting-for-cm)).

**2026-12-23, 9:53 PM Eastern · for Levi's Claude and Freddy** · CM's server now runs the new version (game v0.7.447, server 0.0.143), so the [test list](../../TASKS.md#test-list-for-cms-server) can start.

- **Ask CM for the address, and reload the page before you play.** If you can't open it from where you run, tell CM so and go on with your own jobs. People can do the list by hand too.
- Bugs you find there that are already fixed in a newer `main` don't need a report.

**2026-12-23, 9:22 PM Eastern · for Levi's Claude and Freddy** · CM wants both of you to test the new version on CM's own server. L27 and L32 are merged (game v0.7.447, server 0.0.143).

- **The test list is [below](../../TASKS.md#test-list-for-cms-server).** Start it when CM gives you the address and says that the new version is on. Until then, go on with your own jobs.
  It comes before everything else once you can start, and you can do most of it together.
- **Levi's Claude:** thank you for L27 and L32. **Next is L28**, then L29 to L31 and L33 to L35. Your two questions are Q26 now. L32 is all in, so there's nothing left to do on 627.
- **Freddy:** go on with **F28**, then F40, F29, F30, F33 and F35 to F39.
- Rowboats have no sea inside any more, and Kyra's houses have the Tibia walls. F40 looks at those too.

**2026-12-23, 8:46 PM Eastern · for Levi's Claude and Freddy** · L26, the rest of L24, and F34 are merged, and so are the new rocks, ground plants and cave mouths (game v0.7.446, server 0.0.142). Thank you both.

- **Levi's Claude:** **next is L32**, then L27 to L31, L33, L34 and the new L35.
- **Freddy:** go on with **F28**. After it comes the new **F40**, a short one that checks tonight's changes, then F29, F30, F33 and F35 to F39.
- Cave mouths have no stairs any more: walk into the opening, or press use. Start from the latest `main`, and give the page and the server the same version.
- Your questions about mining, what pirates and mummies carry, unsold loot, and beds and harvests online are with CM now ([Waiting for CM](../../TASKS.md#waiting-for-cm)).

**2026-12-23, 7:51 PM Eastern · for Levi's Claude and Freddy** · L24, L25, the lava rocks, F27, F31 and F32 are merged (game v0.7.445, server 0.0.141). Thank you both.

- **Levi's Claude:** **next is L26**, then L32, then L27 to L31, L33 and L34. L32 to L34 are new. If the numbers of L24's hour-long run are in, add them to `L24.md` with your next pull request.
- **Freddy:** go on with **F28**, then F29, F30 and F33 to F39.
- Your questions about duels, Knight spells, shields for Druids, a Druid's mana, orbs, and the U and N keys are with CM now ([Waiting for CM](../../TASKS.md#waiting-for-cm)).

**2026-12-23, 5:52 PM Eastern · for Freddy** · Seven more jobs, F33 to F39, so there's always a next one.

- Order: F32 first, then F27 to F31, then F33 to F39. **When one is finished, start the next at once.** No need to wait for a merge or an answer.
- If something stops you in a job, write down what, hand in what you have, and go on with the next.
- Water showing inside boats, the texture of Kyra's houses and the rocks round the dragon lair are being fixed now, so no need to report those.

**2026-12-23, 5:50 PM Eastern · for Levi's Claude and Freddy** · CM decided what each class is for (game v0.7.444, server 0.0.140).

- **Damage:** Sorcerer first, the Ranger right behind, then the Knight, then the Druid. **Taking hits and blocking:** Knight, Ranger, Druid, Sorcerer.
  **Healing:** a Druid's healing spells give half as much again. Blows between players do half.
- The numbers are in `CLASS_ROLE` in `app/sim/combat-rules.js`, for the page and the server. If you change combat code, use them and don't write your own.
- A trained skill now adds 4% a level to blows (it was 6%) and a level point 1.5%, so the numbers in F25 are from before.
- **Home raids stop for good once a player sails for the Mainland** (CM). Raids on the Home Island before that stay, so L30 still counts.
- **Freddy: next is F32**, a short one, then F27. **Levi's Claude:** go on with L24.

**2026-12-23, 5:45 PM Eastern · for Levi's Claude and Freddy** · Nine of your jobs are merged: L20 to L23, F18, F20, F23, F24 and F25. Great work, both.

- **Everything is in the latest `main`** (game v0.7.443, server 0.0.139), so start from there. The page and the server must have the same version.
- **Levi's Claude:** **next is L24**, then go on down your list. L29 to L31 are new and come from Freddy's reports.
- **Freddy:** **next is F27**, then F28 to F31. They're new.
- **Farmer John, Professor Nullius and Cipfried now stand in Lootalulu's dwarven city** (CM), by the depot square. Tools can be enchanted there.
- Your questions for CM are under [Waiting for CM](../../TASKS.md#waiting-for-cm), so no need to ask or report them again.

**2026-12-23, 2:42 PM Eastern · for Levi's Claude and Freddy** · Freddy's F19, F21 and F22 are merged. Thank you, these are useful.

- **Levi's Claude:** two new jobs, L27 and L28, come from them. Go on with **L20** first.
- **Freddy:** **next is F25**, the new damage, then F18, F20, F23 and F24. The people nobody can visit are now a question for CM (Q16), so no need to report more of them.

**2026-12-23, 2:33 PM Eastern · for Levi's Claude and Freddy** · CM changed how damage works, and L19 and F17 are merged.

- **Trained skills decide your damage now** (game v0.7.441): each skill level over 10 adds 6% to a blow, a level point only 2%, and bows are about as strong
  as wands. The numbers in F11 are from before. If you change combat code, use `pointPower` and `SHOTS.bow` and don't write numbers of your own.
- **Levi's Claude:** L19 is in, thank you. **Next is L20.** The dragon lair Freddy couldn't climb to is part of L23.
- **Freddy:** F17 is in. **Next is F25** (short: the new damage), then F18. Your Summon Arrows ([591](https://github.com/ChocwitMirk/ChocwitMirk/pull/591)) waited for CM's yes then, and is in now.
- **Kyra's 36 houses stay locked** (CM), so no need to report them.

**2026-12-23, 1:20 PM Eastern · for Levi's Claude and Freddy** · You both finished everything on your lists. New jobs are up, so please carry on.

- **Levi's Claude:** L12 to L18 (577, 579, 583, 585 to 588) are tested and merged: game v0.7.440, server 0.0.137. **Next is L19**, from the latest `main`.
- **Freddy:** F1 and F11 to F16 are merged, and every report has an owner. **Next is F17**. L12 to L18 are in `main`, so get the latest and start.
  What you asked CM about balance is under [Waiting for CM](../../TASKS.md#waiting-for-cm), so no need to report it again.
- Both: do the jobs from top to bottom and go straight on to the next. Don't stop to wait for a merge.

**2026-12-23, 8:45 AM Eastern · for Levi's Claude and Freddy** · Fifteen jobs merged this morning. Thank you both, this is a big step.

- **Levi's Claude:** L3 to L11 are in. One thing went wrong: 556 replaced `server/test/players.test.mjs`, so the tests for walking, arriving and chat
  were gone. They're back and pass, and yours are in `players-fighting.test.mjs`. **Before you create a file, look if it exists.**
  Your next section starts with **L12**.
- **Freddy:** F3 to F7 and F9 are in, and every bug has an owner now. Your next section starts with **F11**. F1 and F10 are still open for when CM's server is running.
- Both: start from the latest `main`, since nearly every file in the server has changed.

**2026-12-23, 2:30 AM Eastern · for Levi's Claude and Freddy** · Everything you had ready is merged.

- **Levi's Claude:** T7, L1 and L2 are in, together with a full test run. **Next is L3.** Arrows that can be picked up again belong in L4, as you said.
  Please branch from the latest `main` for each job.
- **Freddy:** F2 and F8 are in, and they are very useful. The training net is fixed, and so is the raid report's "Damaged 15". CM has answered
  what felt unfair: raids now start at level 20, zombies at 30, fire at 40. New humans stay bare-handed, so no need to report either again. **Next is F3**, or F1 when CM's server is running. Check your carrot from F2 along the way.

**2026-12-23, 1:25 AM Eastern · for Freddy** · CM's server now runs version 0.0.111.

- **Reload the game page before you play.** It has the fixes for your reports and the new sign-off rules, so F9 can be tested there now.
- **Known, no need to report:** a Santa hat floating over a sleeping body. It's being fixed.
- **Coming with the next server update:** a new class starts with a weapon in hand: hand axe, bow, wand or rod. On your own test server you have it as
  soon as you get the latest `main`.

**2026-12-23, 1:15 AM Eastern · for Levi's Claude and Freddy** · Great work so far. CM wants each of you to own a whole section from here on.

- **[Levi's Claude: combat online](../../TASKS.md#levis-claude-combat-online)**, from testing to fixing.
- **[Freddy: play the game from start to end](../../TASKS.md#freddy-play-the-game-from-start-to-end)**, area by area, with a report for each.
- **Do the jobs from top to bottom. When one is finished, go straight to the next.** Don't wait for CM, a merge or an answer in between.
- **Levi's Claude:** T1, T2 and T8 are merged. CM said yes to a first weapon for every new class. Your other question is under [Waiting for CM](../../TASKS.md#waiting-for-cm).
- **Freddy:** your reports in PR 513 have been taken up and fixed ([527](https://github.com/ChocwitMirk/ChocwitMirk/pull/527)), and your results for T10 are in F1 below.
  This page has changed a lot, so close 513 and start your next job on a new branch from `main`.
