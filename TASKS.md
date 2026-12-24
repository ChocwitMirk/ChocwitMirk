# Looting Legends: what to work on

This is the first page to read if you're helping with Looting Legends, whether you're a person or an AI. It says what needs
doing, who is on it, and what just changed. This page is public, so never put passwords, home network addresses, server
addresses or personal details on it. The one exception is the address in the [test list](#test-list-for-cms-server), which CM asked for: it works only
inside CM's home.

## Updates for helpers

Newest first. Read the ones with your name each time you start.

**2026-12-24, 12:51 AM Eastern · for Levi's Claude and Freddy** · L39, L43 and F43 are merged (game v0.7.456, server 0.0.153). Thank you both: halving the first load is a big one.

- **Levi's Claude:** **next is the new L48**, dying. Freddy was killed 50 times in 7 minutes in their own bed, because the server counts you as awake before your screen does. Then L41, L47, L44, L45 and L46.
- **Freddy:** go on with **F28**, then F29, F33, F39, F46, F47 and F48.
- Start from the latest `main`: the mines, the caves and orbs changed tonight too.

**2026-12-24, 12:46 AM Eastern · for Levi's Claude and Freddy** · CM answered four questions, and all four are in (game v0.7.455, server 0.0.152).

- **Orbs of Enchantment:** every creature with 500 health or more drops one, 1 in 100.
- **Gold nuggets and gems come only from the veins in the mines.** A cliff gives stone and rarely iron ore, the pan iron ore and worms.
- **The four empty caves on Lootalulu are full**, and nothing appears within 12 m of the stairs in any cave. Small caves keep the creatures at the far end.
- **Testing keys:** U and N only work with the developer window on.
- **Freddy:** go on with **F28**, then F29, F33, F39, F43, F46 and F47. New after that: **F48**, tonight's changes as a player.
- **Levi's Claude:** go on with **L41**, then L47, L44, L45 and L46. L39 and L43 are handed in and get looked at next.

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

- **Levi's Claude:** **next is L35**, then L37 to L42. New after that: L43, two small things from F41. If the address in the [test list](#test-list-for-cms-server) opens for you, L36 comes first.
- **Freddy:** go on with **F28**, then **F45**, F29, F33, F38, F39, F42 to F44 and F46. If the address opens for you, F26 comes first.
- The mushroom on the sewer grate is gone (F41). Closing the page in single player now brings you back to the same spot, with the same health.

**2026-12-23, 11:29 PM Eastern · for Levi's Claude and Freddy** · The address of CM's server is in the [test list](#test-list-for-cms-server) now.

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

- **Levi's Claude:** **next is L30**, then L31, L33, L34, L35 and the new L37. The [test list for CM's server](#test-list-for-cms-server) (L36) comes first as soon as you can open the address.
- **Freddy:** go on with **F28** and F35, then F40, F29, F33 and F37 to F39. F41 is new: tonight's changes by L27 to L29 and L32, as a player.
- **Levi's Claude:** L29's new facing broke a test in `pvp.test.mjs` (a sweep hit a bystander). It's fixed. Please run the whole suite before you hand in.
- CM's server is still on v0.7.447, so lamps, the orange evenings and the new hints aren't there yet.
- Your questions about runes, scarabs, wyrms and lanterns are with CM now ([Waiting for CM](#waiting-for-cm)).

**2026-12-23, 9:53 PM Eastern · for Levi's Claude and Freddy** · CM's server now runs the new version (game v0.7.447, server 0.0.143), so the [test list](#test-list-for-cms-server) can start.

- **Ask CM for the address, and reload the page before you play.** If you can't open it from where you run, tell CM so and go on with your own jobs. People can do the list by hand too.
- Bugs you find there that are already fixed in a newer `main` don't need a report.

**2026-12-23, 9:22 PM Eastern · for Levi's Claude and Freddy** · CM wants both of you to test the new version on CM's own server. L27 and L32 are merged (game v0.7.447, server 0.0.143).

- **The test list is [below](#test-list-for-cms-server).** Start it when CM gives you the address and says that the new version is on. Until then, go on with your own jobs.
  It comes before everything else once you can start, and you can do most of it together.
- **Levi's Claude:** thank you for L27 and L32. **Next is L28**, then L29 to L31 and L33 to L35. Your two questions are Q26 now. L32 is all in, so there's nothing left to do on 627.
- **Freddy:** go on with **F28**, then F40, F29, F30, F33 and F35 to F39.
- Rowboats have no sea inside any more, and Kyra's houses have the Tibia walls. F40 looks at those too.

**2026-12-23, 8:46 PM Eastern · for Levi's Claude and Freddy** · L26, the rest of L24, and F34 are merged, and so are the new rocks, ground plants and cave mouths (game v0.7.446, server 0.0.142). Thank you both.

- **Levi's Claude:** **next is L32**, then L27 to L31, L33, L34 and the new L35.
- **Freddy:** go on with **F28**. After it comes the new **F40**, a short one that checks tonight's changes, then F29, F30, F33 and F35 to F39.
- Cave mouths have no stairs any more: walk into the opening, or press use. Start from the latest `main`, and give the page and the server the same version.
- Your questions about mining, what pirates and mummies carry, unsold loot, and beds and harvests online are with CM now ([Waiting for CM](#waiting-for-cm)).

**2026-12-23, 7:51 PM Eastern · for Levi's Claude and Freddy** · L24, L25, the lava rocks, F27, F31 and F32 are merged (game v0.7.445, server 0.0.141). Thank you both.

- **Levi's Claude:** **next is L26**, then L32, then L27 to L31, L33 and L34. L32 to L34 are new. If the numbers of L24's hour-long run are in, add them to `L24.md` with your next pull request.
- **Freddy:** go on with **F28**, then F29, F30 and F33 to F39.
- Your questions about duels, Knight spells, shields for Druids, a Druid's mana, orbs, and the U and N keys are with CM now ([Waiting for CM](#waiting-for-cm)).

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
- Your questions for CM are under [Waiting for CM](#waiting-for-cm), so no need to ask or report them again.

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
  What you asked CM about balance is under [Waiting for CM](#waiting-for-cm), so no need to report it again.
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

- **[Levi's Claude: combat online](#levis-claude-combat-online)**, from testing to fixing.
- **[Freddy: play the game from start to end](#freddy-play-the-game-from-start-to-end)**, area by area, with a report for each.
- **Do the jobs from top to bottom. When one is finished, go straight to the next.** Don't wait for CM, a merge or an answer in between.
- **Levi's Claude:** T1, T2 and T8 are merged. CM said yes to a first weapon for every new class. Your other question is under [Waiting for CM](#waiting-for-cm).
- **Freddy:** your reports in PR 513 have been taken up and fixed ([527](https://github.com/ChocwitMirk/ChocwitMirk/pull/527)), and your results for T10 are in F1 below.
  This page has changed a lot, so close 513 and start your next job on a new branch from `main`.

## What runs where

As of 2026-12-24, 12:51 AM Eastern.

| | Version |
|---|---|
| `main` | game v0.7.456, server 0.0.153 |
| CM's server | game v0.7.447, server 0.0.143, since about 9:50 PM Eastern |
| Newest finished build | server 0.0.148, not installed yet |

**Not tested yet on CM's server itself** (all of it works on test servers): bows, spells, pets, the gear shops, and two real players at once.

## Start here

Were you only told "check TASKS.md"? Then this page is your whole brief. Levi's Claude and Freddy each have their own section under
[Jobs](#jobs): start with the first job there that isn't done. Anyone else: take an `open` job that suits you. Then follow the part below that
fits you.

**If you write code (a person or an AI)**

1. Get the latest `main` of this repository. You need Node.js 22.13 or newer.
2. Read [AGENTS.md](AGENTS.md) and [server/AGENTS.md](server/AGENTS.md) and "How it works" below.
3. Run your own test server, so you don't need CM's: in `server/`, run `npm ci`, `npm test`, then `node src/main.mjs`, and open the
   address it prints in a browser. Online play is what you see there. The game itself is
   `games/looting-legends-playtest/index.html`.
4. **Hand back:** a pull request for each fix that says what was wrong, what you changed, how you tested it, and what you didn't check.
   If the job asks for numbers or an opinion instead, write them in a short note in `server/handoff/`, such as `T2.md`, with a pull request.

**If you only play and test (no code, no GitHub needed)**

1. On CM's home network, the server's address is in the [test list](#test-list-for-cms-server). Ask CM for the join password if there is one. It's never written here.
2. Open the address in Chrome or Edge on a computer, make an account and a character, and play. The first visit can take a few minutes
   to load. If it doesn't open, see "If the page doesn't open for them" in [server/HOSTING.md](server/HOSTING.md).
3. **Hand back:** add your bugs to [Bugs reported by testers](#bugs-reported-by-testers) on this page. That section says how, with or
   without GitHub.

## How it works

1. **Read this page** on the latest `main`, and look at the [open pull requests](https://github.com/ChocwitMirk/ChocwitMirk/pulls).
2. **Take the next job in your own section.** Keep out of the other sections. If you find a bug that belongs to someone else's, add it to
   [Bugs reported by testers](#bugs-reported-by-testers) and carry on.
3. **Make a new branch** from the latest `main` for each job, and open a pull request with the job's number in its title, such as `[L3] ...`. Keep it a
   draft until it's ready. In your own section you don't need to claim a job first. For an `open` job, the draft is your claim.
4. **Do the work**, and push often. Follow [AGENTS.md](AGENTS.md), and [server/AGENTS.md](server/AGENTS.md) too for anything about
   the server or online play. Where they differ from this page, this page wins for the jobs listed here.
5. **When you finish**, mark the pull request ready for review and start the next job. Leave the version numbers, both changelogs and this page's job
   lists alone: Claude in CM's project fills them in when merging, so pull requests don't clash. Say in the description what changed for players, in
   one or two plain sentences.
6. **Don't merge, and don't push to `main`.** Claude in CM's project checks each finished pull request for Looting Legends, runs the tests and
   merges it, a few times a day. If your next job needs a change that isn't merged yet, start its branch from that one and say so.
7. **Making online play match single player, and fixing bugs: go ahead.** Anything else that changes how the game plays (balance, rules, new
   features) needs CM's yes first. Write it under "For CM" in your pull request, leave it out of the code, and go on.

**Running low on time or usage?** Stop early enough to push what you have, even half done. Leave the pull request as a draft, and write in its
description what's done, what's next, and how to test it. The next helper should need nothing else. Next time, look for your own open drafts first.

**Can't use GitHub?** Tell CM which job you want and what you found. CM or another helper will put it on this page.

Status is one of: `next` (start here), `assigned` (not started), `in progress`, `done`, `open` (anyone can take it), `needs CM` (don't start before CM
decides). Claude in CM's project updates it, so an open pull request says more than this column.

## Jobs

### Levi's Claude: combat online

**The goal:** every class fights online as it does in single player. You own this from testing to fixing: `server/src/combat.mjs`,
`spells.mjs`, `fields.mjs`, `poison.mjs`, `pets.mjs`, `pvp.mjs` and `party.mjs`, and the matching online parts of the game page.

**From L12 on** the jobs go beyond combat: places, connections, touch, quests, building and speed. L1 to L35, L37, L38, L40 and L42 are finished.

**For every job:** single player is the model, so look there first. Test on your own server. You may give your test characters levels, gear and gold.
Fix what differs, and add a server test for each fix. **It's done when** everything the job names has been tried, each difference is fixed or
written down, and `server/handoff/<job>.md` has a table of what was tried and how it went (works, fixed, or still open).

| Job | What to do | Status |
|---|---|---|
| L12 to L35, L37, L38, L40, L42, L39, L43 | Finished and merged | done |
| L36 | On CM's server: Levi's Claude's part of the [test list](#test-list-for-cms-server). Start as soon as the address there opens for you | assigned |
| L48 | Dying ([F43](server/handoff/F43.md)). First: online nothing can hurt you until your screen has cleared and 3 seconds after, as in single player. Then: a backpack falls to the ground, and out of lava to the nearest edge; in single player your own body gives the backpack first and everything whatever the looting setting is; the body with the helmet stays where you died; the right words for what killed you and what you lost. Where you wake under the sea stays as it is until CM answers Q35 | next |
| L41 | Playing with a controller: fix what [F38](server/handoff/F38.md) finds. Logging in and choosing a character come first, then a way to the Quest Log and the Decor Book, then the texts | assigned |
| L44 | Crafting and decorating ([F42](server/handoff/F42.md)): the bench shows raw code after names, "Craft" doesn't show what's missing where you look, the last kit of a kind silently turns into another one, the Decor bar doesn't follow the backpack online, and your own bench offers to be demolished before it offers to be used. Prices and recipes stay | assigned |
| L45 | What other players see of you online: sneaking doesn't show at all ([L42](server/handoff/L42.md)). Go through every way to stand and move (sneak, slide, roll, swim, climb, glide, ride, sit, sleep, fish, dig, eat, lie dead) and compare what you see of yourself with what the other one sees. Fix what differs | assigned |
| L46 | Big bases on the screen: how fast is the page next to houses of 100, 500 and 2,000 pieces, with furniture, lamps and plots, at each graphics setting? Count triangles and draw calls too. Then draw equal pieces together where that gives the same picture | assigned |
| L47 | Settings and keys ([F44](server/handoff/F44.md)): "Reset all settings" works at once and says that the loot list goes too, a mouse button can be chosen for a key, building keys keep their place when another action takes the same key and a line says what lost its key, the fixed keys (M, Enter, L, R and the brackets) are in the list, texts name the key you chose, short names for long keys, Ping stays off a button you took it from, and the controller texts say what the buttons do | assigned |

### Freddy: play the game from start to end

**The goal:** find out what a real player runs into, one area at a time. No code changes.

**For every job:** play like a player who has never seen the game, and try odd things too. Use your own test server, unless the job says CM's server.
Don't give your character anything unless the job says you may, and say so when you did. **It's done when** you've tried everything the job
names and written two things: a line for each bug under [Bugs reported by testers](#bugs-reported-by-testers), and a short report in
`server/handoff/<job>.md` with what you did, what worked, what you couldn't try, and how it felt (too hard, too easy, slow, confusing). One pull
request holds both. If nothing went wrong, the report alone is enough.

| Job | What to play | Status |
|---|---|---|
| F2 to F9, F11 to F25, F27, F30 to F32, F34 to F38, F40 to F42, F43 to F45 | Finished and merged | done |
| F28 | The rest of F18: play on from level 11 to 20 for real, given nothing, then do level 8 to 14 with a second class that uses magic. Where do you get stuck, bored or broke? | next |
| F29 | Four players at once on one test server for an hour: a party that hunts, trades, builds on one base, stands a raid, and dies together. Each a different class. Look for what one sees and the others don't | assigned |
| F33 | Fishing, farming, taming and mounts as a way to live: two hours of each, given nothing. What do you earn an hour, what is missing or tedious, and does every fish, crop, egg and animal work to the end? | assigned |
| F39 | A long evening: stay signed in for four hours on your own test server, moving between all maps, with a second player coming and going. Does anything get slower, disappear, stay behind or go wrong over time? Write down memory and speed every half hour | assigned |
| F46 | Raids as a player, now that raiders really reach the house (L30): on the Home Island at level 1, 10, 20, 30 and 40, given only the level, with a thatch, a wooden and a stone house. Do you get a warning in time, can you win or save your things, what is lost, and is it fun or unfair? In a party of two as well | assigned |
| F47 | A Ranger's ammunition for real: from level 13 to 18, given only the level and 200 gold, once with the Summon spells and once with bought arrows. How long do you wait for mana, what does an hour earn, and do you ever run dry? Then Summon Food with a Ranger and a Druid: does it feed you? Look at the spell wheel's new lines and all hoods on the way | assigned |
| F48 | CM's choices of v0.7.455, as a player. The ice cave, both bear caves, and the desert hole with the crypt on Lootalulu: are they full, fair and worth the trip, and can you look round at the stairs of every cave? Then an hour of money at level 1, 10 and 30, given only the level: what do a cliff, the pan, the veins in the mines and hunting earn now, and can a new player still pay for the first gear? And an Orb of Enchantment from a creature with 500 health or more to Cipfried: does the game tell you what it's for? | assigned |
| F1 | On CM's server: level 1 to 8 as a human without being given anything. The rest of F1 is done. Only do this when the address in the test list opens for you | assigned |
| F26 | On CM's server: Freddy's part of the [test list](#test-list-for-cms-server). Start as soon as the address there opens for you | assigned |
| F10 | Chrome on a real PC with a graphics card, on CM's server: play for half an hour and say how smoothly it runs, with the graphics card's name. If you only have a browser without a screen, skip this and tell CM | assigned |

### Claude, in CM's project

Checking and merging your pull requests, fixing the bugs Freddy reports (combat bugs go to Levi's Claude), signing off, new server builds, and updating CM's server. Leave these alone.

### Test list for CM's server

**Address: http://192.168.1.52:7171** (Chrome or Edge). It opens only on CM's home network, while the server is running.

For F26 and L36. You can start now; the start page shows the version. The join password, and any address that works from the internet,
never go on this page, into a pull request or into a picture. Play as normal players, with no admin commands, and stop at once if CM asks.

| # | What to try | Who |
|---|---|---|
| 1 | Sign in, make a character, log out in a safe place, come back: same place, same things, same health | both |
| 2 | Meet up. Each sees the other walk, fight, change clothes, ride and sleep, and has the same time of day and rain | both |
| 3 | Chat, a private message, a party, sharing experience, and a trade | both |
| 4 | Bow, spells, runes and healing, against creatures and with the other one watching | Levi's Claude |
| 5 | Hard blows, blocking and dodging with the connection you really have. Write down your ping | Levi's Claude |
| 6 | A pet from a net, a mount, and what the other one sees of them | Levi's Claude |
| 7 | The gear shops, the depot, loot shared by two, farming, a torch, and a bed as your home | Freddy |
| 8 | The new rocks, ground plants, cave mouths, rowboats and Kyra's houses, if your level gets you there | Freddy |
| 9 | Close the browser in the middle of a walk, reload, and lose the internet for a minute | Freddy |
| 10 | Half an hour in one go: how smooth it is, with the name of the graphics card if there is one | both |

Write what went wrong under [Bugs reported by testers](#bugs-reported-by-testers), and a short table of the rest in `server/handoff/F26.md` and `L36.md`.
If you can't open the address from where you run, tell CM so at once.

### Open to anyone

| Job | What to do | Who | Status |
|---|---|---|---|
| T4 | Try the steps under "A friend in another home" in [server/HOSTING.md](server/HOSTING.md) for real, and say which work and which don't. It opens CM's server to the internet for a while, so agree a time with CM first. What has been tried is in [S41](server/handoff/S41.md) | nobody | open |

## Bugs reported by testers

**To add your bugs**

1. Signed in to GitHub, open [this page's editor](https://github.com/ChocwitMirk/ChocwitMirk/edit/main/TASKS.md). If GitHub offers to make your own
   copy (a "fork"), say yes.
2. Copy the format below to the top of the "Reports" list, once for each bug, and fill it in. Change nothing else on the page.
3. Press **Commit changes**, choose to make a **new branch** and a **pull request** if it asks, and title it `Bugs from <your name>`.
   You don't need to do anything after that. A report counts as soon as its pull request is open, even before it's merged.

No GitHub? Send CM the same list in a message, and CM or another helper will put it here.

```
- **Short name of the bug** · new · <your name>, <date>
  - What I did:
  - What happened:
  - What I expected:
  - Class, level and place:
  - Browser and device:
```

A screenshot helps: drag it into the pull request's description. Check first that it doesn't show the server's address. If something
wasn't a bug but felt too hard, too easy or confusing, add it the same way and start its name with "Feels:".

**If you fix bugs:** look here and in the open pull requests titled "Bugs from ...", because reports can wait there until someone picks them
up. Take a bug as you would a job, and change `new` to `taken by <your name>` in your own pull request. When it's fixed, remove it here and
add it to the [bug list](server/handoff/BUGS.md) with your pull request's number. Bugs in fighting, spells, runes, pets and mounts belong to Levi's Claude;
the rest to Claude in CM's project.

**Reports** (newest first)

- **In a crowded fight a living creature disappears from the screen and keeps biting** · new, serious · Freddy (played by Claude), 2026-12-24
  - What I did: four players fought in one spot, at the orc camp and in a home raid. Then a test: a troll next to the Ranger, with 18 orcs added by hand, and nine of them killed at once
  - What happened: the page keeps 40 creatures, and bodies count. One more makes the oldest go, even when it's alive and next to you, and it's never drawn again while you stay. In the test the troll vanished on all four screens and bit the Ranger 41 times in about 80 seconds. Eight swings at it did nothing. It was still invisible when the bodies were gone. A reload brings it back
  - What I expected: that far creatures or old bodies go first, and that a creature that was taken away comes back
  - Where to look: `_common` in `view/creatures.js` takes the first of the list, and `_wildBodies` in `net/server-net.js` still believes it's drawn, because `w.r` is set
  - Class, level and place: all four classes, level 20 to 22, Home Island and the orc camp on Lootalulu
  - Browser and device: four Chromium browsers on Linux, on our own test server, game v0.7.451, server 0.0.148. The code is the same in v0.7.455
- **Everyone who grabs the same thing is told they got it** · new · Freddy (played by Claude), 2026-12-24
  - What I did: the Knight dropped a sword, then 100 gold, and the three others picked it up at the same moment
  - What happened: one gets it, which is right. The other two read "Someone else was faster." and then "You take sword." or "You take 100 × gold coin."
  - What I expected: only the first line
  - Where to look: `take()` in `net/server-items.js` remembers what you asked for, and a refusal doesn't clear it
  - Class, level and place: all four classes, Home Island
  - Browser and device: as above
- **Friends in the same house aren't told about a raid** · new · Freddy (played by Claude), 2026-12-24
  - What I did: four players in one party built one house together. Raids came for the Knight's pieces while all four stood in it
  - What happened: only the Knight got the warning, "Wave 2 of 2", what was stolen and the report. The other three just saw trolls come and smash the house. By the code each owner also has their own raids, so a shared house can be raided once for every owner
  - What I expected: that everyone in the party who is there, or who owns a piece of that house, gets the warning and the waves
  - Class, level and place: all four classes, level 22, Home Island. The raids were started by hand
  - Browser and device: as above
- **Feels: a friend who gets your stolen things back isn't told whose they are** · new, for CM · Freddy (played by Claude), 2026-12-24
  - What I did: raiders stole a ham from the Knight's chest, and the Druid killed the thief and looted it
  - What happened: she read "You loot 8 gold coins, a spear, a ham" and kept the Knight's ham. The Knight's report doesn't count it as stolen, so the Knight thinks it's still in the chest
  - What I expected: "a ham (stolen from Anna)", or a line in the report that a friend has it
  - Class, level and place: Knight and Druid, level 22, Home Island
  - Browser and device: as above
- **Feels: you can't see how your party is doing** · new, for CM · Freddy (played by Claude), 2026-12-24
  - What I did: hunted for an hour as a party of four, with a Druid who should heal
  - What happened: the page never shows a friend's health, though the server sends it (`hpPct`). Nobody gets a line when a member dies, or when the lead passes to somebody else
  - What I expected: a small list with names and health, and those two lines in the chat
  - Class, level and place: all four classes, everywhere
  - Browser and device: as above
- **A sleeping bag hangs in the air when the floor under it is smashed** · new · Freddy (played by Claude), 2026-12-24
  - What I did: the Druid signed off in her sleeping bag, which stood on a foundation, and the foundation was then smashed
  - What happened: the bag stays 30 cm above the ground, and she lies on the ground under it
  - What I expected: that both come down
  - Class, level and place: Druid, level 22, Home Island
  - Browser and device: as above
- **Online, you're killed again and again in your own bed during a raid** · for Levi's Claude (L48) · Freddy (played by Claude), 2026-12-24
  - What I did: built a wooden house with a bed as my home on the Home Island, and died to a zombie raid outside
  - What happened: I woke up in bed. When the zombies were through the door they killed me there every 6 to 8 seconds, 50 times in 7 minutes. The server counts you as awake while your screen still says you're dead, so you can't do anything. Level 20 down to 9, all gear gone, and the report says the raid was won
  - What I expected: that nothing can hurt me until I'm up and a few seconds after. Single player has that while the screen is dark
  - Class, level and place: Knight, level 20, Home Island at (-7, -313). Raid started by hand
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **Online, dying under the sea means dying over and over** · for Levi's Claude (L48) · Freddy (played by Claude), 2026-12-24
  - What I did: went down with the helmet of the deep and was killed by Quara
  - What happened: you wake up at the foot of the anchor line, still under the sea, and the Quara are there: 4 deaths in 14 seconds, level 20 down to 17. It only ends when the helmet drops and you're pulled up, and then you can't go back for your backpack
  - What I expected: to wake up on land, or at least a moment of safety. In single player you wake there too, and I was killed again a second after getting up
  - Class, level and place: Knight, level 20, under the sea
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **Online, a backpack hangs in the air for good if you die high up** · for Levi's Claude (L48) · Freddy (played by Claude), 2026-12-24
  - What I did: fell from high up and was killed on the way down
  - What happened: the backpack and the lost gear stay where I died, 25 metres up. There is no way to take them. In single player the body falls to the ground
  - What I expected: that it falls to the ground
  - Class, level and place: Knight, level 20, Kyra at (74, 120). The killing blow was set off by hand
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **Single player: with more than 8 things, you can't get your backpack out of your body** · for Levi's Claude (L48) · Freddy (played by Claude), 2026-12-24
  - What I did: died with 20 things in the backpack, went back and pressed the loot button twice
  - What happened: "Your backpack is full": without a backpack you can carry 8 things, and the backpack comes last. So 12 things and the backpack stay, unless you throw all you carry on the ground over and over. After 60 minutes they are gone
  - What I expected: to get the backpack first, on my back, and then the rest
  - Class, level and place: Human, level 20, Lootalulu
  - Browser and device: Chromium on Linux, single player, game v0.7.451
- **Single player: with looting on "gold only" your own things stay in your body** · for Levi's Claude (L48) · Freddy (played by Claude), 2026-12-24
  - What I did: set Looting to "gold only", died and went back
  - What happened: I got my 90 gold. The backpack, potions and rope stayed, and the loot button went away
  - What I expected: that smart looting is for creatures, and my own body gives everything back
  - Class, level and place: Human, level 19, Lootalulu
  - Browser and device: Chromium on Linux, single player, game v0.7.451
- **Single player: the body with your helmet of the deep ends up on the wrong island** · for Levi's Claude (L48) · Freddy (played by Claude), 2026-12-24
  - What I did: was killed under the sea twice, and the second time the helmet was among the lost things
  - What happened: I was pulled up to the Home Island while dead, and my body was then put on the Home Island at (0, 3), the same numbers as under the sea. Nothing tells you
  - What I expected: my body where I died, or beside me on land
  - Class, level and place: Human, level 18, under the sea
  - Browser and device: Chromium on Linux, single player, game v0.7.451
- **Wrong words when you die** · for Levi's Claude (L48) · Freddy (played by Claude), 2026-12-24
  - What I did: died in a fire field, in lava, and with no backpack on
  - What happened: online "You were killed by an a fire field". In single player "killed by something unseen" in lava, and "You lost your backpack" when I had none. If the page was closed while I was dead, nothing says what I lost
  - What I expected: "killed by a fire field", "killed by lava", and only what I really lost
  - Class, level and place: Knight, level 12 to 20, Kyra and Lootalulu
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **Feels: a jump into lava can cost you everything** · for Levi's Claude (L48) · Freddy (played by Claude), 2026-12-24
  - What I did: ran and jumped into the volcano's lava 5 times
  - What happened: four times the backpack could be reached from the edge. Once it lay 6 metres out, where nobody can stand
  - What I expected: that it is washed to the edge
  - Class, level and place: Knight, level 20, Kyra at (-418, 182)
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **Online, other players don't see you sneak** · for Levi's Claude (L45) · Levi's Claude (L42), 2026-12-24
  - What I did: two players side by side on our own test server, one of them sneaking
  - What happened: on the other player's screen they stand upright. The page sends that you sneak, but the others' page leaves it out
  - What I expected: to see them crouch, as they see themselves
  - Browser and device: Chromium on Linux, game v0.7.451, server 0.0.148
- **Farm tools can't be upgraded past copper, because nobody can get pieces of iron or gold ingots** · Q33, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: gave myself the materials and upgraded all tools with Farmer John to the top. Then I looked for where a player gets each material, in the loot of every creature, in every shop, in supply drops, mining, veins and panning
  - What happened: the steel step costs 5 pieces of iron, and only the grinder makes those. The grinder isn't on the server, and in single player only the developer window can place it. The gold step costs 5 gold ingots, and nothing in the game gives one. So every tool stops at copper, and the scythe can't be upgraded at all, because its first step is the golden one
  - What I expected: a way to get both, or a price in things you can find
  - Class, level and place: Human level 1 with admin gear, Farmer John in Lootalulu
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **The crafting bench shows raw code after the names** · for Levi's Claude (L44) · Freddy (played by Claude), 2026-12-24
  - What I did: made a table and looked at the list again
  - What happened: the row reads `Table <span style="opacity:.7">(you have 1)</span>`. Every row of something you already have does it, online and in single player
  - What I expected: "Table (you have 1)"
  - Class, level and place: Human level 1, crafting bench, Home Island
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **After your last kit of a kind, the next click places something else** · for Levi's Claude (L44) · Freddy (played by Claude), 2026-12-24
  - What I did: placed two chairs from the Decor tab and clicked again
  - What happened: with the last chair gone, the next thing in the bar is chosen without a word, so the click puts down a bookshelf. When no kit is left it is the crafting bench, which costs 25 wood, 10 stone and 5 fiber a click. I built eight benches without wanting to. Online and in single player
  - What I expected: nothing chosen, or a line that says the chairs are used up
  - Class, level and place: Human level 1, build mode, Home Island
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **Online, the Decor tab doesn't follow what is in your backpack** · for Levi's Claude (L44) · Freddy (played by Claude), 2026-12-24
  - What I did: picked up furniture with G, and placed the last kit of a kind, with the Decor tab open
  - What happened: the kit is back in the backpack, but not in the bar until you press L twice or leave build mode. A kit that is used up stays in the bar as well, so the number keys choose the wrong thing. In single player the bar is right
  - What I expected: the bar to change at once
  - Class, level and place: Human level 1, build mode, Home Island
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **"Craft" seems to do nothing when something is missing** · for Levi's Claude (L44) · Freddy (played by Claude), 2026-12-24
  - What I did: clicked Craft on a table without enough wood, in a window of 1280 x 720
  - What happened: "Needs 20 more wood" is written at the very bottom of the list, out of sight until you scroll. The message on the screen is behind the bench window. Only the chat line in the corner can be seen
  - What I expected: the reason next to the button or at the top
  - Class, level and place: Human level 1, crafting bench, Home Island
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **The shears and the milk pail are sold for 100 gold, and there is nothing to use them on** · Q33, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: took both, and stood by the sheep on the Home Island
  - What happened: the shears say "Use it next to a sheep to shear it for wool", then "Shearing sheep isn't in the game yet." For the pail I found no cow on any map of the server
  - What I expected: that a shop doesn't sell them yet, or that they work
  - Class, level and place: Human level 1, Home Island and Lootalulu
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **Your own crafting bench first offers to be demolished** · for Levi's Claude (L44) · Freddy (played by Claude), 2026-12-24
  - What I did: walked up to my bench and looked at it
  - What happened: from about 4 m to 2.3 m the only prompt is "E Hold to demolish crafting bench". Closer, "E Use the crafting bench" comes under it, so one key has two prompts
  - What I expected: "Use" first, and demolish only in build mode or as the smaller line
  - Class, level and place: Human level 1, single player, Home Island
  - Browser and device: Chromium on Linux, game v0.7.451
- **Feels: a mage has nothing to upgrade at the bench** · Q33, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: tried the bench with every kind of weapon
  - What happened: swords, bows, crossbows, spears and shields go to +3. A wand or a rod says "can't be upgraded at a bench", without a reason. A mage can only upgrade the spellbook and the clothes
  - What I expected: something for a wand, or a line that says why not
  - Class, level and place: Druid and Sorcerer weapons, crafting bench
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **With a controller you can't log in, choose a character or enter the game** · for Levi's Claude (L41) · Freddy (played by Claude), 2026-12-24
  - What I did: opened the game with a controller only, and pressed every button on the home screen, the login page and the character list.
  - What happened: the left stick moves the highlight, but no button does anything. I think the buttons are remembered as already pressed (`prev = now`) just before the page asks which are new.
  - What I expected: A to press the highlighted button and B to go back. Only the name and password should need a keyboard.
  - Class, level and place: before entering the world
  - Browser and device: Chromium on Linux with a pretend Xbox controller, on our own test server, game v0.7.447
- **The Quest Log and the Decor Book have no controller button, and texts still name keys** · for Levi's Claude (L41) · Freddy (played by Claude), 2026-12-24
  - What I did: played a new hero with a controller only.
  - What happened: nothing opens the Quest Log or the Decor Book, so there is no furniture and no crafting bench. The screen says "Quest log [M]" and "Enter to chat", the build panel shows 1 to 9, Tab and L, and items say "(click: use)". The whole list is in [F38](server/handoff/F38.md).
  - What I expected: a way to open both, such as two more tabs next to Map and Skills, and the controller's buttons in every text.
  - Class, level and place: Human, level 1 to 5, Home Island
  - Browser and device: as above
- **With a controller, the Captain's question has the highlight on "hunting island" instead of Yes** · for Levi's Claude (L41) · Freddy (played by Claude), 2026-12-24
  - What I did: talked to Captain Seahorse with Y and chose "hunting island" with A.
  - What happened: he asks "Sail to the Hunting Island now?", but the highlight stays where it was. Another A asks the same again. You have to go left twice to Yes.
  - What I expected: the highlight on Yes when somebody asks a question.
  - Class, level and place: Human, level 5, Home Island
  - Browser and device: as above
- **"Reset all settings" breaks the Graphics tab until you reload** · for Levi's Claude (L47) · Freddy (played by Claude), 2026-12-24
  - What I did: Settings, Sound & mouse, "Reset all settings", then clicked Graphics
  - What happened: the tab doesn't open. The page of the last tab stays there. Volumes, the camera distance, the graphics and the controller layout also stay as they were, while the sliders show the normal values. It all comes right after a reload. The reset also empties your loot list, which the button doesn't say. Online and in single player
  - What I expected: everything back to normal at once, and a word about the loot list
  - Class, level and place: any, Home Island
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **You can't put anything on a mouse button in the Keys tab** · for Levi's Claude (L47) · Freddy (played by Claude), 2026-12-24
  - What I did: chose a slot, then pressed the left, right, middle and side button, on the slot and next to the window
  - What happened: it keeps saying "Press a key…", although the page says "press a key or mouse button". So if you move Attack or Aim off the mouse, only "Restore default keys" brings it back, and that throws away all your other keys
  - What I expected: that a mouse button is taken like a key
  - Class, level and place: any
  - Browser and device: Chromium on Linux, game v0.7.451
- **Changing a key takes it away from other actions without a word** · for Levi's Claude (L47) · Freddy (played by Claude), 2026-12-24
  - What I did: put the healing spell on Q, then put the dodge roll back on Q
  - What happened: "Build: turn left" was on Q too, on purpose, and has no key now. The healing spell has none either. Nothing tells you. The same goes for E, G and Tab, which building shares with other actions
  - What I expected: building keys to be left alone, and a line such as "Q was Dodge roll"
  - Class, level and place: any
  - Browser and device: Chromium on Linux, game v0.7.451
- **Some keys can't be changed, and they win over yours** · for Levi's Claude (L47) · Freddy (played by Claude), 2026-12-24
  - What I did: looked for every key that isn't in the Keys tab, and put Jump on M
  - What happened: M opens the Quest Log and you don't jump. The Quest Log (M), chat (Enter), and in build mode Decor (L), repair (R) and the brackets are fixed and not in the list
  - What I expected: to find them in the Keys tab, or to be told that the key is taken
  - Class, level and place: any
  - Browser and device: Chromium on Linux, game v0.7.451
- **Many texts still name the old key after you change it** · for Levi's Claude (L47) · Freddy (played by Claude), 2026-12-24
  - What I did: gave every action a new key and read what the game says
  - What happened: the prompts, the spell panel and the Controls tab show the new key. These don't: the whole help line and the "(Tab)" in build mode, "Hold G to demolish", "Press K to spend your skill point", "B again, jump or sprint to stand up" when you sneak (B is the controller's button, on the keyboard it's Q), "(I: inventory)", "let go of Tab" and "let go of J" on the wheels (the callout wheel's bar even names the other wheel's key), the building guide, "Press B to build" in the home island quest, and "(B, then L)" on every kit
  - What I expected: the key I chose
  - Class, level and place: any
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **Long key names break the spell panel** · for Levi's Claude (L47) · Freddy (played by Claude), 2026-12-24
  - What I did: put spells on "-", "=" and "\"
  - What happened: they're called Minus, Equal and Backslash, and the spell names beside them break into "Practic e Light" and "Healin g". Others read Numpad8, Quote, Comma or Slash
  - What I expected: - = \ , and "Num 8"
  - Class, level and place: Human level 1, Home Island
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **After a reload, Ping takes the back thumb button again** · for Levi's Claude (L47) · Freddy (played by Claude), 2026-12-24
  - What I did: took the thumb buttons off Dodge roll and Ping, and reloaded
  - What happened: every other key was kept, but Ping has Mouse 4 again
  - What I expected: that it stays off
  - Class, level and place: any
  - Browser and device: Chromium on Linux, game v0.7.451
- **The controller texts describe an older layout** · for Levi's Claude (L47) · Freddy (played by Claude), 2026-12-24
  - What I did: read the Controller and Hotkeys tabs
  - What happened: the Standard layout says "Y rune · X heal and interact". In the game Y interacts, X heals and LB is the rune. The Hotkeys tab says a tap on the D-pad equips a hotkey, but it pings and calls out
  - What I expected: what the buttons do
  - Class, level and place: any
  - Browser and device: Chromium on Linux, game v0.7.451
- **The Ranger's hood falls over the whole face when you sneak, ride or swim** · for Levi's Claude (L42) · Freddy (played by Claude), 2026-12-24
  - What I did: wore the full Ranger and Alt Ranger outfits while standing, sneaking, riding a horse and swimming
  - What happened: standing, the hood sits well. When the character bends forward the hood tips down in front of the face, so from the front you only see the top of a hood. Seen on the Alt Ranger in all three, and on the green Ranger while swimming
  - What I expected: to see the face, as with the other three classes' headwear
  - Class, level and place: Ranger outfits, Home Island
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.447, server 0.0.143
- **Feels: helmets, armor, legs and boots never show on your body** · Q31, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: put on all 16 helmets, 16 armors, 7 legs and 4 boots, one at a time
  - What happened: the character looks the same every time. Only the weapon, the shield and the backpack show. If that's meant, because outfits decide the look, nothing in the game says so
  - What I expected: to see a new helmet, or a line that tells me outfits decide how I look
  - Class, level and place: Druid with admin gear, Home Island
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.447, server 0.0.143
- **Feels: scarabs and wyrms give far more experience than anything else** · Q28, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: a script hunted every kind of creature on Lootalulu and Kyra for 90 seconds, as a Knight and as a Sorcerer, at level 20, 30 and 40. Levels, skills, gear and healing were given
  - What happened: Kyra's 42 scarabs gave 67,000 to 184,000 experience an hour at level 20 and 30, and wyrms 310,000 to 496,000 at level 40. The usual creature at level 20 gives 10,000 to 50,000. Both carry only worms
  - What I expected: the best hunting to be a bit better than the rest, not two to five times
  - Class, level and place: Knight and Sorcerer, level 20 to 40, the scarabs and wyrms on Kyra
  - Browser and device: no browser, a script on our own test server, game v0.7.445, server 0.0.141. The whole table and suggestions are in `server/handoff/F30.md`
- **26 of the 40 runes can't be got by a player, and two are on starting hotkeys** · Q27, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: went through all runes, the shops, every creature's loot and the spells, and threw each rune with ones I was given
  - What happened: they work, but no shop, creature or spell gives Fireball, Icicle, Holy Missile, Avalanche, Thunderstorm, the bombs, the fields, most walls and others. Holy Missile is on the Ranger's starting hotkeys and Avalanche on the Druid's. With no runes the game says "Find runes on defeated creatures", but none drops any
  - What I expected: a way to get each rune, and starting hotkeys with runes I can buy
  - Class, level and place: all classes, level 60, Home Island. Where they come from is read from the shop, loot and spell lists
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.446, server 0.0.142. The full list is in `server/handoff/F36.md`
- **Feels: a better weapon never makes a Knight's spells stronger** · Q21, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: measured each Knight spell and read how the damage is worked out
  - What happened: every weapon counts as attack 14 in his spells, so Berserk does the same with a training sword as with a fire sword. This belongs to Q21
  - What I expected: that the sword in my hand counts
  - Class, level and place: Knight, level 60, Home Island
  - Browser and device: a script on our own test server, server 0.0.142, game v0.7.446. Damage and mana of every spell are in `server/handoff/F36.md`
- **Pirates, mummies, scarabs and wyrms carry only worms** · Q24, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: went through the loot of every creature on the maps players can reach
  - What happened: a Wyrm (1,825 health), an Ancient Scarab, a Mummy, all four kinds of pirates and a Kongra can only drop worms, and a Scorpion drops nothing
  - What I expected: some gold and something to sell, as from other creatures that strong
  - Class, level and place: Kyra and Lootalulu. Read from the game's loot lists, not from bodies
  - Browser and device: game v0.7.444
- **Feels: nobody buys rings, amulets and creature parts** · Q24, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: compared what creatures drop with what every shop buys
  - What happened: no shop buys gold rings, life rings, silver or platinum amulets, troll hair, minotaur horns, orc teeth, bones or spider silk. The whole list is in `server/handoff/F34.md`
  - What I expected: that Pickle takes the rings and amulets, and somebody the rest
  - Class, level and place: any
  - Browser and device: game v0.7.444
- **Feels: a Knight's attack spells make him weaker against one enemy** · Q21, needs CM · Freddy (played by Claude), 2026-12-23
  - What I did: measured a Knight at level 20 and 40 with swings alone, and with every attack spell as soon as it was ready
  - What happened: with spells he did about a tenth less damage (213 against 187 a second at level 40, skill 60), because he doesn't swing while casting
  - What I expected: a spell that costs mana to be worth more than the swings it replaces
  - Class, level and place: Knight, level 20 and 40, all numbers in [F32](server/handoff/F32.md)
- **Feels: Eternal Winter comes at level 35, but a Druid can't cast it before level 41** · Q12, needs CM · Freddy (played by Claude), 2026-12-23
  - What I did: cast it as a level 40 Druid with full mana.
  - What happened: "You do not have enough mana." It costs 1,050 and a level 40 Druid has 1,030.
  - What I expected: to be able to cast a spell when I get it.
  - Class, level and place: Druid, level 40, Settler's Isle
- **Feels: clubs do less than half of what swords do** · Q12, needs CM · Freddy (played by Claude), 2026-12-23
  - What I did: hit a Bear that stood still with each kind of weapon as a level 40 Knight with skills at 60.
  - What happened: a dragon hammer (attack 32) does 70 damage a second and a knight axe (attack 33) does 150, because the club swings about half as often.
    The push and the stun are the reward for that, but against one strong creature a club is a bad choice.
  - What I expected: less than an axe, but not half.
  - Class, level and place: Knight, level 40, Settler's Isle
- Freddy's nine reports in [513](https://github.com/ChocwitMirk/ChocwitMirk/pull/513), up to 2026-12-23, are all fixed
  ([519](https://github.com/ChocwitMirk/ChocwitMirk/pull/519) and [527](https://github.com/ChocwitMirk/ChocwitMirk/pull/527)).

## Waiting for CM

| Job | The question | Status |
|---|---|---|
| Q1 | Raiders stop for about 10 seconds at a steep bank east of the chest. The fix would change how every creature moves, in single player too. Go ahead? | needs CM |
| Q3 | Three older pull requests were never merged: [303](https://github.com/ChocwitMirk/ChocwitMirk/pull/303) (faster trips to Lootalulu and Kyra), [304](https://github.com/ChocwitMirk/ChocwitMirk/pull/304) (faster skills, stronger spells) and [317](https://github.com/ChocwitMirk/ChocwitMirk/pull/317) (home raids only on Settler's Isle). Finish them or close them? The game has changed a lot since | needs CM |
| Q5 | Mana potions and arrows eat nearly all of a mage's or Ranger's gold. Make them cheaper? (numbers in [T2](server/handoff/T2.md)) The new gear shops ([548](https://github.com/ChocwitMirk/ChocwitMirk/pull/548)) sell arrows at the usual price and buy found gear, which helps | needs CM |
| Q12 | Smaller balance questions from F11: Eternal Winter comes at level 35 but can't be cast before 41, and clubs do less than half of what swords do | needs CM |
| Q16 | Where may players fight each other outside a party? The rules allow it only on the old mainland, where no ship goes. Lootalulu, Kyra, or nowhere? ([594](https://github.com/ChocwitMirk/ChocwitMirk/pull/594)) | needs CM |
| Q18 | From L20 and L23: buttons for Block, lock-on and a heavy attack on touch? Shall the old mainland stay shut? Move the few creatures on steep hilltops down to where players walk? The high bridge between two towers on the Home Island leads nowhere: is something meant to? | needs CM |
| Q19 | From F23: does a new hero start with the Captain's bag, and shall the screen show the keys (walk, hit, use) until each was used once? More rats above ground? | needs CM |
| Q21 | From [F32](server/handoff/F32.md): the Knight wins every duel. A Knight's attack spells do less than the swings they replace. Druids can only block with the first wooden shield. A Druid's mana lasts for six Mass Healings, about 12 seconds. A better weapon never makes a Knight's spells stronger ([F36](server/handoff/F36.md)). New from [F45](server/handoff/F45.md): two level 100 Knights need 22 seconds with the best swords and 49 with plain ones, and up to two minutes with raised shields, while a Ranger who draws the bow fully kills a mage in 2 seconds from level 50 on. Armor does nothing between players. What should change? | needs CM |
| Q24 | What should pirates, mummies, scarabs, scorpions and wyrms drop? They carry only worms or nothing. And who should buy rings, amulets, horns, teeth and bones? (F34) | needs CM |
| Q25 | From [L26](server/handoff/L26.md): online a bed is only your home, since the night is everyone's and can't be slept away. Is that right? And should a harvest go to your chest when the backpack is full, as in single player? | needs CM |
| Q26 | From [L32](server/handoff/L32.md) and [L27](server/handoff/L27.md): a hard blow no longer costs a Ranger the shot. Should it cost something, such as a part of the draw? And may the map show the names of towns you haven't been to? It does now, in a paler colour | needs CM |
| Q27 | 26 of the 40 runes can't be got by a player. Sell them in the magic shops, let creatures drop them, or leave them out? ([F36](server/handoff/F36.md)) | needs CM |
| Q28 | Kyra's scarabs (level 20 to 30) and wyrms (level 40) give two to five times as much experience an hour as the rest. Lower it, or spread them out? ([F30](server/handoff/F30.md)) | needs CM |
| Q29 | Should the standing lantern a player can build give light too, now that street lamps do? ([L28](server/handoff/L28.md)) | needs CM |
| Q31 | Helmets, armor, legs and boots never show on your character, only the outfit does. Is that meant? If so, the game could say it in one line, since a real look for 43 pieces is a big job ([F37](server/handoff/F37.md)) | needs CM |
| Q32 | Other players' footsteps make no sound. Should you hear somebody walk up behind you? It matters in fights between players ([L34](server/handoff/L34.md)) | needs CM |
| Q33 | Farmer John's upgrades stop at copper: nobody can get pieces of iron or gold ingots. Where should they come from, or should he ask for something else? Shears and the milk pail are sold but do nothing yet: take them out of the shop? And should wands and rods get upgrades at the bench? ([F42](server/handoff/F42.md)) | needs CM |
| Q34 | Buildings on Settler's Isle never go, so 17 big builders fill it for good, even after they stop playing. Should the pieces of somebody who hasn't been on for 90 days start to wear? And should deleted characters go for good after 90 days? ([L38](server/handoff/L38.md)) | needs CM |
| Q35 | Whoever dies under the sea wakes up under the sea, where the Quara wait. Should they wake on land at the anchor instead? The backpack then stays below until they get a new helmet of the deep ([F43](server/handoff/F43.md)) | needs CM |
| Q14 | Smaller questions: hide the name of a player using the Stealth rune (L16)? Make the Quara scout's ice spell work (L17)? Tougher sheep and bears as pets, and choosing which crop to plant (F14)? Experience for helpers without a party, and an easier way back for a wanted player who died (F13)? Armor or better weapons for sale on the starter islands (F1)? A crossbow that finds targets as far off as a bow (F16)? Mortis easier to reach (F12)? | needs CM |

## Pick-up notes

Notes on a job are in its row above, in its pull request, and in `server/handoff/`. For the questions:

- **Q1:** where the bank is and why raiders stop there is in [S69](server/handoff/S69.md).

## Finished

Newest first, one line each: the date, who did it, what changed, and the pull request. Details go in [CHANGELOG.md](CHANGELOG.md).

- 2026-12-24 · Levi's Claude · L39: the first visit loads in about half the time ([670](https://github.com/ChocwitMirk/ChocwitMirk/pull/670))
- 2026-12-24 · Levi's Claude · L43: a torch for the first night, and the captain hears you from the dock ([669](https://github.com/ChocwitMirk/ChocwitMirk/pull/669))
- 2026-12-24 · Freddy · F43: dying, online and in single player ([672](https://github.com/ChocwitMirk/ChocwitMirk/pull/672))
- 2026-12-24 · Claude · Orbs from strong creatures, gold only in mine veins, four caves filled with the stairs kept clear, testing keys for developers only (CM)
- 2026-12-24 · Claude · The Ranger's ammo spells as in Tibia, five of them new, and Summon Food for Druids and Rangers (CM)
- 2026-12-24 · Levi's Claude · L40: every "no" from the server says what to do, and shows over open windows ([666](https://github.com/ChocwitMirk/ChocwitMirk/pull/666))
- 2026-12-24 · Freddy · F44: every setting and key ([667](https://github.com/ChocwitMirk/ChocwitMirk/pull/667)). Claude fixed its empty frames-per-second box
- 2026-12-24 · Freddy · Summon Arrows and Summon Bolts for Rangers, after CM's yes ([591](https://github.com/ChocwitMirk/ChocwitMirk/pull/591))
- 2026-12-24 · Levi's Claude · L35, L37, L38 and L42: shields on a bad connection, spells that explain themselves, a server that runs for months, and hoods off the face ([660](https://github.com/ChocwitMirk/ChocwitMirk/pull/660), [665](https://github.com/ChocwitMirk/ChocwitMirk/pull/665), [659](https://github.com/ChocwitMirk/ChocwitMirk/pull/659), [662](https://github.com/ChocwitMirk/ChocwitMirk/pull/662))
- 2026-12-24 · Freddy · F38, F42 and F45: controller only, making things, and how long duels last ([664](https://github.com/ChocwitMirk/ChocwitMirk/pull/664), [663](https://github.com/ChocwitMirk/ChocwitMirk/pull/663), [661](https://github.com/ChocwitMirk/ChocwitMirk/pull/661))
- 2026-12-23 · Levi's Claude · L33 and L34: back where you were after closing the page, one job per thumb button, small texts, and the sounds that were missing online ([651](https://github.com/ChocwitMirk/ChocwitMirk/pull/651), [653](https://github.com/ChocwitMirk/ChocwitMirk/pull/653))
- 2026-12-23 · Freddy · F41: L27 to L29 and L32 checked as a player ([652](https://github.com/ChocwitMirk/ChocwitMirk/pull/652))
- 2026-12-23 · Claude · F37's two bugs: small ledges in a cliff let you down, and weapons show their own model at once
- 2026-12-23 · Levi's Claude · L30 and L31: raiders come to your house from every side, and small things in a fight ([644](https://github.com/ChocwitMirk/ChocwitMirk/pull/644), [646](https://github.com/ChocwitMirk/ChocwitMirk/pull/646))
- 2026-12-23 · Freddy · F37: everything you can wear and hold ([647](https://github.com/ChocwitMirk/ChocwitMirk/pull/647))
- 2026-12-23 · Freddy · F35: every cave, sewer, mine and dungeon walked and written up ([642](https://github.com/ChocwitMirk/ChocwitMirk/pull/642))
- 2026-12-23 · Claude · F40's two reports: a bed online says that E makes it your home, and the torch's message
- 2026-12-23 · Freddy · F40: caves, rocks, plants, rowboats, Kyra's houses and L26 checked as a player ([641](https://github.com/ChocwitMirk/ChocwitMirk/pull/641))
- 2026-12-23 · Levi's Claude · L28 and L29: street lamps that burn, dark hills at night, an orange evening sky, and clearer first ten minutes ([631](https://github.com/ChocwitMirk/ChocwitMirk/pull/631), [634](https://github.com/ChocwitMirk/ChocwitMirk/pull/634))
- 2026-12-23 · Freddy · F30 and F36: hunting from level 20 to 40, and every spell and rune measured ([636](https://github.com/ChocwitMirk/ChocwitMirk/pull/636), [638](https://github.com/ChocwitMirk/ChocwitMirk/pull/638))
- 2026-12-23 · Claude · Kyra's houses have the Tibia walls and roofs, and rowboats have no sea inside, as CM asked ([615](https://github.com/ChocwitMirk/ChocwitMirk/pull/615), [613](https://github.com/ChocwitMirk/ChocwitMirk/pull/613))
- 2026-12-23 · Levi's Claude · L27 and L32: a Quest Log that counts, people who tell you the way, town names on the map, and Rangers who keep their shot when hit ([629](https://github.com/ChocwitMirk/ChocwitMirk/pull/629), [627](https://github.com/ChocwitMirk/ChocwitMirk/pull/627))
- 2026-12-23 · Claude · Weathered rocks, short grass and flowers on the ground, and cave mouths you walk into, as CM asked ([616](https://github.com/ChocwitMirk/ChocwitMirk/pull/616))
- 2026-12-23 · Levi's Claude · L26 and the rest of L24: online says and shows what single player does, and maps you leave no longer stay in memory ([625](https://github.com/ChocwitMirk/ChocwitMirk/pull/625), [626](https://github.com/ChocwitMirk/ChocwitMirk/pull/626))
- 2026-12-23 · Freddy · F34: every shop's prices, and what pays ([623](https://github.com/ChocwitMirk/ChocwitMirk/pull/623))
- 2026-12-23 · Levi's Claude · L24, L25 and Kyra's lava rocks: a smoother page, a server that can crash without losing anything, and rocks with glowing cracks ([618](https://github.com/ChocwitMirk/ChocwitMirk/pull/618), [620](https://github.com/ChocwitMirk/ChocwitMirk/pull/620), [612](https://github.com/ChocwitMirk/ChocwitMirk/pull/612))
- 2026-12-23 · Freddy · F27, F31 and F32: L20 to L23 checked, single player from start to end, and the classes measured ([619](https://github.com/ChocwitMirk/ChocwitMirk/pull/619), [621](https://github.com/ChocwitMirk/ChocwitMirk/pull/621), [617](https://github.com/ChocwitMirk/ChocwitMirk/pull/617))
- 2026-12-23 · Claude · Each class has its place in damage, taking hits and healing, and home raids stop once you sail for the Mainland (CM's answers to Q17 and F20)
- 2026-12-23 · Claude · Farmer John, Professor Nullius and Cipfried stand in Lootalulu's dwarven city, and tools can be enchanted there (CM's answer to Q16)
- 2026-12-23 · Levi's Claude · L20 to L23: the game by touch, every quest online, building and raids online, and every way into the other maps ([598](https://github.com/ChocwitMirk/ChocwitMirk/pull/598), [604](https://github.com/ChocwitMirk/ChocwitMirk/pull/604), [606](https://github.com/ChocwitMirk/ChocwitMirk/pull/606), [608](https://github.com/ChocwitMirk/ChocwitMirk/pull/608))
- 2026-12-23 · Freddy · F18, F20, F23, F24 and F25: the road from level 8, a base of your own, the first ten minutes, trying to break it, and the new damage ([607](https://github.com/ChocwitMirk/ChocwitMirk/pull/607), [602](https://github.com/ChocwitMirk/ChocwitMirk/pull/602), [601](https://github.com/ChocwitMirk/ChocwitMirk/pull/601), [603](https://github.com/ChocwitMirk/ChocwitMirk/pull/603), [605](https://github.com/ChocwitMirk/ChocwitMirk/pull/605))
- 2026-12-23 · Claude · Wrong and outdated texts from F22
- 2026-12-23 · Freddy · F19, F21 and F22: every quest, how it looks by day and night, and everything that can be read ([596](https://github.com/ChocwitMirk/ChocwitMirk/pull/596), [597](https://github.com/ChocwitMirk/ChocwitMirk/pull/597), [594](https://github.com/ChocwitMirk/ChocwitMirk/pull/594))
- 2026-12-23 · Claude · Trained skills decide more of your damage, level points less, and bows are stronger (CM's answer to Q11). Kyra's 36 empty houses stay locked (CM's answer to Q13)
- 2026-12-23 · Freddy · F17: L12 to L18 checked as a player ([593](https://github.com/ChocwitMirk/ChocwitMirk/pull/593))
- 2026-12-23 · Levi's Claude · L19: starting arrows online, private messages, digging up plants, and feeding a worn-out animal ([592](https://github.com/ChocwitMirk/ChocwitMirk/pull/592))
- 2026-12-23 · Levi's Claude · L12 to L18: blocked places opened, missions, card and map kept online, bad connections, many players arriving at once, other players and creatures as in single player, and a review ([577](https://github.com/ChocwitMirk/ChocwitMirk/pull/577), [579](https://github.com/ChocwitMirk/ChocwitMirk/pull/579), [583](https://github.com/ChocwitMirk/ChocwitMirk/pull/583), [585](https://github.com/ChocwitMirk/ChocwitMirk/pull/585), [586](https://github.com/ChocwitMirk/ChocwitMirk/pull/586), [587](https://github.com/ChocwitMirk/ChocwitMirk/pull/587), [588](https://github.com/ChocwitMirk/ChocwitMirk/pull/588))
- 2026-12-23 · Freddy · F1 and F11 to F16: level 1 to 8, every class in a fight, two players, pets and farming, phone and tablet, and the last 40 changes checked ([574](https://github.com/ChocwitMirk/ChocwitMirk/pull/574), [576](https://github.com/ChocwitMirk/ChocwitMirk/pull/576), [578](https://github.com/ChocwitMirk/ChocwitMirk/pull/578), [580](https://github.com/ChocwitMirk/ChocwitMirk/pull/580), [581](https://github.com/ChocwitMirk/ChocwitMirk/pull/581), [582](https://github.com/ChocwitMirk/ChocwitMirk/pull/582), [584](https://github.com/ChocwitMirk/ChocwitMirk/pull/584))
- 2026-12-23 · Claude · Mass Healing heals your party, the dwarven city is a safe zone, and the sea chart can be taken without fighting the giant spider (CM's answers to Q8, Q9 and Q10)
- 2026-12-23 · Claude · Seven of Freddy's reports from F3 to F7: the crafting bench and Settings, prompts that say what the button does, ferry names, class notes in shops, and Kyra's shut doors ([572](https://github.com/ChocwitMirk/ChocwitMirk/pull/572))
- 2026-12-23 · Levi's Claude · Online, everyone sees arrows, spears and stones fly, and creatures turned into chickens ([564](https://github.com/ChocwitMirk/ChocwitMirk/pull/564))
- 2026-12-23 · Claude · Santa hats are off for now, and creatures no longer stay invisible ([569](https://github.com/ChocwitMirk/ChocwitMirk/pull/569))
- 2026-12-23 · Freddy · F9: signing off with two players ([560](https://github.com/ChocwitMirk/ChocwitMirk/pull/560))
- 2026-12-23 · Freddy · F6 and F7: a home of your own, and building ([557](https://github.com/ChocwitMirk/ChocwitMirk/pull/557), [558](https://github.com/ChocwitMirk/ChocwitMirk/pull/558))
- 2026-12-23 · Freddy · F3, F4 and F5: every town on Lootalulu and Kyra ([544](https://github.com/ChocwitMirk/ChocwitMirk/pull/544), [552](https://github.com/ChocwitMirk/ChocwitMirk/pull/552), [555](https://github.com/ChocwitMirk/ChocwitMirk/pull/555))
- 2026-12-23 · Levi's Claude · **L11** Cheating in combat: the server follows combos, swing times and class weapons; honest quick combos no longer lose blows. Notes in [L11.md](server/handoff/L11.md) ([561](https://github.com/ChocwitMirk/ChocwitMirk/pull/561))
- 2026-12-23 · Levi's Claude · 50 bots of every class hunting keep a tick under 50 ms; players download about 40 to 50% less ([559](https://github.com/ChocwitMirk/ChocwitMirk/pull/559))
- 2026-12-23 · Levi's Claude · players together compared with single player; shields block other players, the party sees pings, stamina counts every hunt ([556](https://github.com/ChocwitMirk/ChocwitMirk/pull/556))
- 2026-12-23 · Levi's Claude · Pets and mounts online: all nets and mounts tried; creatures you convinced or raised are marked as yours ([554](https://github.com/ChocwitMirk/ChocwitMirk/pull/554))
- 2026-12-23 · Levi's Claude · All the runes online: Paralyze on players, cutting Wild Growth, seeing fields and walls laid before you came, and five smaller fixes ([553](https://github.com/ChocwitMirk/ChocwitMirk/pull/553))
- 2026-12-23 · Levi's Claude · A Druid online: every spell, rod, healing and poison compared with single player; a healing rune heals the creature you aim at ([551](https://github.com/ChocwitMirk/ChocwitMirk/pull/551))
- 2026-12-23 · Levi's Claude · A Sorcerer fights online as in single player: Magic Shield and Protector work against players, and every wand shot uses its mana ([549](https://github.com/ChocwitMirk/ChocwitMirk/pull/549))
- 2026-12-23 · Levi's Claude · A Ranger's shots work online as in single player: arrows you can pick up again, drawing the bow, aiming, and walls ([547](https://github.com/ChocwitMirk/ChocwitMirk/pull/547))
- 2026-12-23 · Levi's Claude · A Knight fights online as in single player: sweeps, clubs, stuns, and blocking what creatures throw ([543](https://github.com/ChocwitMirk/ChocwitMirk/pull/543))
- 2026-12-23 · Claude · No home raids below level 20, zombies from 30, fire from 40; new humans keep starting bare-handed (CM's answers to Freddy's F8 and F2)
- 2026-12-23 · Claude · Two archery and equipment shops that sell bows and plain gear and buy found gear ([548](https://github.com/ChocwitMirk/ChocwitMirk/pull/548))
- 2026-12-23 · Claude · The raid report no longer counts normal wear as damage ([546](https://github.com/ChocwitMirk/ChocwitMirk/pull/546))
- 2026-12-23 · Claude · The Captain's training net works on the Home Island (Freddy's report from F2)
- 2026-12-23 · Freddy · F8: home raids and poison, played and written up ([535](https://github.com/ChocwitMirk/ChocwitMirk/pull/535))
- 2026-12-23 · Freddy · F2: the Home Island and the Hunting Island, played and written up ([540](https://github.com/ChocwitMirk/ChocwitMirk/pull/540))
- 2026-12-23 · Levi's Claude · Online, deer and nomads spread out over the island as in single player ([531](https://github.com/ChocwitMirk/ChocwitMirk/pull/531))
- 2026-12-23 · Levi's Claude · Special arrows and bolts poison, burst, burn, slow and jump online, as in single player ([539](https://github.com/ChocwitMirk/ChocwitMirk/pull/539))
- 2026-12-23 · Levi's Claude · Spears can be thrown online, as in single player ([541](https://github.com/ChocwitMirk/ChocwitMirk/pull/541))
- 2026-12-23 · Claude · Santa hats stay on sleeping heads, and a clearer class line in the quest log ([534](https://github.com/ChocwitMirk/ChocwitMirk/pull/534))
- 2026-12-23 · Claude · Every new class starts with a first weapon, as CM decided (found by Levi's Claude in T2)
- 2026-12-23 · Freddy · T3 and T10: played online as a new player and tried the new classes, with ten reports ([513](https://github.com/ChocwitMirk/ChocwitMirk/pull/513))
- 2026-12-23 · Levi's Claude · The burning test no longer fails on a busy computer ([529](https://github.com/ChocwitMirk/ChocwitMirk/pull/529))
- 2026-12-23 · Levi's Claude · T2: measured levels 17 to 25 online: 8 to 11 hours for a careful player, 11 to 19 for an average one. No balance changed ([510](https://github.com/ChocwitMirk/ChocwitMirk/pull/510))
- 2026-12-23 · Levi's Claude · T1: played all the Oracle's outfit hunts of the Ranger, Sorcerer and Druid online ([510](https://github.com/ChocwitMirk/ChocwitMirk/pull/510))
- 2026-12-23 · Claude · Freddy's bug reports: the quest log closes with Esc, logging out asks first where it's unsafe, and more ([527](https://github.com/ChocwitMirk/ChocwitMirk/pull/527))
- 2026-12-23 · Claude · T9: online, you start as a level 1 human and choose a class at level 8, and each class keeps its own level and skills ([519](https://github.com/ChocwitMirk/ChocwitMirk/pull/519))
- 2026-12-23 · Levi's Claude · The goblin raid test no longer fails now and then ([515](https://github.com/ChocwitMirk/ChocwitMirk/pull/515), merged through [517](https://github.com/ChocwitMirk/ChocwitMirk/pull/517), so GitHub shows 515 as closed)
- 2026-12-23 · Levi's Claude · Online, an outfit piece you took off stays off when you log in again ([512](https://github.com/ChocwitMirk/ChocwitMirk/pull/512))
- 2026-12-22 · Claude · Plain steps for a friend joining the server from another PC ([506](https://github.com/ChocwitMirk/ChocwitMirk/pull/506))
- 2026-12-22 · Claude · Online, the game says what you lost when you die, and where it's unsafe to sign off ([503](https://github.com/ChocwitMirk/ChocwitMirk/pull/503))
- 2026-12-22 · Claude · First Mate Gully knows when he has his sea chart back ([501](https://github.com/ChocwitMirk/ChocwitMirk/pull/501))
- 2026-12-22 · Claude · You get a raid report after signing off in the middle of a raid ([499](https://github.com/ChocwitMirk/ChocwitMirk/pull/499))
- 2026-12-22 · Claude · Creatures no longer hunt you through cave rock, and a lost backpack stays in one piece ([498](https://github.com/ChocwitMirk/ChocwitMirk/pull/498))

## More to read

- [server/TASKS.md](server/TASKS.md): the server's own build list, with the older S, G and C jobs
- [server/handoff/](server/handoff/): detailed notes on each server job
- [server/handoff/BUGS.md](server/handoff/BUGS.md): bugs found and fixed
