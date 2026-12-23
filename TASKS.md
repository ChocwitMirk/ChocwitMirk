# Looting Legends: what to work on

This is the first page to read if you're helping with Looting Legends, whether you're a person or an AI. It says what needs
doing, who is on it, and what just changed. This page is public, so never put passwords, home network addresses, server
addresses or personal details on it.

## Updates for helpers

Newest first. Read the ones with your name each time you start.

**2026-12-23, 12:30 AM Eastern · for Freddy** · Thank you, your bug reports have been really useful.

- **CM's server now runs version 0.0.108.** Reload the game page before you play. The address is the same as before, and your character Fred
  kept everything.
- **Do this first: job T10**, the new way classes work online. The steps are under [Pick-up notes](#pick-up-notes). After that, go on with
  T3, T6 and T5.
- **Your god mode bug is fixed.** Pressing N online should do nothing now. Please try it and say whether that's true.
- **No need to report these:**
  - Esc not closing the quest log. It's being fixed.
  - Signing off. The rules are changing, but aren't on the server yet: you'll be safe in a bed, you'll vanish in smoke in a safe zone, and
    anywhere else your body stays behind.

## Start here

Were you only told "check TASKS.md"? Then this page is your whole brief. Find your name in [Jobs](#jobs) and start with the first job that
has it. If your name isn't there, take the first `open` job that suits you. Read that job's [pick-up notes](#pick-up-notes), then follow
the part below that fits you.

**If you write code (a person or an AI)**

1. Get the latest `main` of this repository. You need Node.js 22.13 or newer.
2. Read [AGENTS.md](AGENTS.md) and [server/AGENTS.md](server/AGENTS.md), and claim your job as described in "How it works" below.
3. Run your own test server, so you don't need CM's: in `server/`, run `npm ci`, `npm test`, then `node src/main.mjs`, and open the
   address it prints in a browser. Online play is what you see there. The game itself is
   `games/looting-legends-playtest/index.html`.
4. **Hand back:** a pull request for each fix that says what was wrong, what you changed, how you tested it, and what you didn't check.
   If the job asks for numbers or an opinion instead, write them in a short note in `server/handoff/`, such as `T2.md`, with a pull request.

**If you only play and test (no code, no GitHub needed)**

1. Ask CM for the server's address, and the join password if there is one. They are never written here.
2. Open the address in Chrome or Edge on a computer, make an account and a character, and play. The first visit can take a few minutes
   to load. If it doesn't open, see "If the page doesn't open for them" in [server/HOSTING.md](server/HOSTING.md).
3. **Hand back:** add your bugs to [Bugs reported by testers](#bugs-reported-by-testers) on this page. That section says how, with or
   without GitHub.

## How it works

1. **Read this page** on the latest `main`, and look at the [open pull requests](https://github.com/ChocwitMirk/ChocwitMirk/pulls).
2. **Take one job:** one with your name on it, or one that says `open`. Don't take a job that someone else has, unless it says
   `paused`.
3. **Put your name on it.** Make your own branch from `main`, change the job's Who and Status here, push, and open a **draft** pull
   request with the job's number in its title, such as `[T3] ...`. That draft is your claim, even before it's merged.
4. **Do the work**, and push often. Follow [AGENTS.md](AGENTS.md), and [server/AGENTS.md](server/AGENTS.md) too for anything about
   the server or online play.
5. **When you finish**, in the same pull request: move the job to "Finished" below, add an entry at the top of
   [CHANGELOG.md](CHANGELOG.md), and mark the pull request ready for review. Server changes also get a line in
   [server/CHANGELOG.md](server/CHANGELOG.md), and bugs go in the [bug list](server/handoff/BUGS.md).
6. **Don't merge, and don't push to `main`.** Claude in CM's project checks each finished pull request for Looting Legends, runs the tests and
   merges it. Keep it a draft until it's ready, and keep fixes small. Anything that changes how the game plays (balance, rules, new
   features) waits for CM's yes, so say so at the top of the pull request.

**Running low on time or usage?** Stop early enough to push what you have, even half done. Set the job to `paused` and write under
"Pick-up notes" what's done, what's next, your branch, and how to test it. The next helper should need nothing else.

**Can't use GitHub?** Tell CM which job you want and what you found. CM or another helper will put it on this page.

Status is one of: `open` (anyone can take it), `assigned` (has a name, not started), `in progress`, `paused` (anyone can continue it),
`in review` (waiting to be checked and merged), `needs CM` (don't start before CM decides).

## Jobs

| Job | What to do | Who | Status |
|---|---|---|---|
| T1 | Play the Oracle's outfit hunts online with every class except Knight, and fix the bugs you find. One pull request per fix | Levi's Claude | assigned |
| T2 | After T1: find out how long levels 17 to 25 take online for a character that isn't given anything, and whether the gold and gear are enough. Report the numbers; don't change the balance | Levi's Claude | assigned |
| T3 | Join the server from another PC as a normal player, play, and add your bugs to [Bugs reported by testers](#bugs-reported-by-testers). No code changes | Freddy, with Claude | in progress |
| T4 | Try the steps under "A friend in another home" in [server/HOSTING.md](server/HOSTING.md) for real, and fix any that are wrong or unclear. Agree a time with CM, who runs the server | nobody | open |
| T5 | Play online in Chrome on a real PC with a graphics card, and list what breaks or runs badly. Only Edge has been tried on a real PC | Freddy, after T6 | assigned |
| T6 | Play some home raids, and get bitten by Scorpions and Giant Spiders. Say whether the raids or the poison are too harsh. Don't change the balance | Freddy, after T3 | assigned |
| T7 | Online, deer stay bunched up instead of spreading over the whole island as in single player. Make the server match | Levi's Claude, after T8 | assigned |
| T8 | One server test, `server/test/burning.test.mjs`, sometimes fails for no clear reason. Find out why and fix it | Levi's Claude, after T1 and T2 | assigned |
| T10 | Test the new classes online: start as a level 1 human, choose a class at level 8, and switch between classes. Report what goes wrong. No code changes | Freddy, with Claude | in progress |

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
add it to the [bug list](server/handoff/BUGS.md) with your pull request's number.

**Reports** (newest first)

- **Feels: the Oracle doesn't say your human's things stay behind** · new · Freddy (played by Claude), 2026-12-23
  - What I did: reached level 8 as a human and asked the Oracle to make me a Knight.
  - What happened: the Oracle only asks "Do you wish to become a Knight?" My bag, food and coins stayed with the human, who I can't go back to.
    What I had put in the chest was safe. The Oracle's "you may come back and change whenever you like" makes it sound as if nothing is lost.
  - What I expected: a line before you say yes, such as "What you carry stays behind. Put it in your chest first."
  - Class, level and place: Human, level 8, Home Island
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.414
- **Feels: a new character can't pick anything up and isn't told why** · new · Freddy (played by Claude), 2026-12-23
  - What I did: made a new character and killed rats before talking to anyone.
  - What happened: "Your backpack is full." A level 1 human has one backpack slot, and the golden falcon is in it. Captain Seahorse gives you a
    bag with 8 more slots, but nothing tells you to go there first.
  - What I expected: a hint to see Captain Seahorse, or room for the first loot.
  - Class, level and place: Human, level 1, Home Island
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.413
- **The building panel covers the key hints and your health and mana** · new · Freddy (played by Claude), 2026-12-23
  - What I did: pressed B to build, in a 1280x720 window.
  - What happened: the panel with the pieces lies on top of the "Building" key hints, which show through it, so both are hard to read. The
    health and mana bars are behind it too.
  - What I expected: one panel at a time, and my health still visible.
  - Class, level and place: Sorcerer, level 20, Home Island
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.411
- **Gold and tokens are cut off in the inventory when the window is small** · new · Freddy (played by Claude), 2026-12-23
  - What I did: opened the inventory in a 1000x700 window.
  - What happened: in the box with your gold, the word "Gold" is cut off at the top and the number of tokens at the bottom. At 1600x900 it's fine.
  - What I expected: all four lines readable.
  - Class, level and place: Ranger, level 20, Mainland
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.411
- **Small text mistakes when you loot and buy** · new · Freddy (played by Claude), 2026-12-23
  - What I did: looted a troll, and bought an antidote potion from Emberly Cinderwick.
  - What happened: "You loot 2 gold coin." and "Here you are: a antidote potion."
  - What I expected: "2 gold coins" and "an antidote potion".
  - Class, level and place: Ranger, level 8 in the old mainland and level 20 on the Mainland
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.411
- **Feels: Log out gives no warning where your body can be killed** · new · Freddy (played by Claude), 2026-12-23
  - What I did: pressed Log out in the wild on the Mainland. Another player then killed my sleeping body.
  - What happened: I was logged out at once. The only warning was the small line in the corner, "No PvP, but unsafe to sign off". I lost everything
    I carried and 9,890 experience.
  - What I expected: a question first, such as "Your body can be killed and robbed here. Log out anyway?"
  - Class, level and place: Druid, level 20, Mainland
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.411
- **Feels: the level you need isn't shown until it's too late** · new · Freddy (played by Claude), 2026-12-23
  - What I did: pressed R as a new Ranger, and bought a strong mana potion at level 20.
  - What happened: a new Ranger's R button shows Ethereal Spear, and pressing it says "needs level 16". The shop sold me the potion without
    a word, and drinking it says it's only from level 50.
  - What I expected: the level on the spell button and in the shop.
  - Class, level and place: Ranger, level 8 on the Home Island and level 20 on the Mainland
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.411
- **Esc doesn't close the quest log, and opens Settings behind it** · new · Freddy (played by Claude), 2026-12-22
  - What I did: pressed M for the quest log, then Esc.
  - What happened: the quest log stayed open and Settings opened behind it. Pressing M again doesn't close the log either, only its OK button.
  - What I expected: Esc or M closes the quest log.
  - Class, level and place: Druid, level 8, Home Island
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.411

## Waiting for CM

| Job | The question | Status |
|---|---|---|
| Q1 | Raiders stop for about 10 seconds at a steep bank east of the chest. The fix would change how every creature moves, in single player too. Go ahead? | needs CM |
| Q2 | Should a signed-off player's sleeping body be safe in towns, or when PvP is turned off? Today it can be killed and robbed there | needs CM |
| Q3 | Three older pull requests were never merged: [303](https://github.com/ChocwitMirk/ChocwitMirk/pull/303) (faster trips to Lootalulu and Kyra), [304](https://github.com/ChocwitMirk/ChocwitMirk/pull/304) (faster skills, stronger spells) and [317](https://github.com/ChocwitMirk/ChocwitMirk/pull/317) (home raids only on Settler's Isle). Finish them or close them? The game has changed a lot since | needs CM |

## Pick-up notes

- **Order:** Levi's Claude does T1, T2, T8, then T7. Freddy does T10, T3, T6, then T5. T4 stays open until CM agrees a time.
  T1 to T3 have started: [510](https://github.com/ChocwitMirk/ChocwitMirk/pull/510) and
  [513](https://github.com/ChocwitMirk/ChocwitMirk/pull/513) are their claims.
- **T1 and T2, changed:** new online characters now start as a level 1 human and get their class from the Oracle at level 8
  ([PR 519](https://github.com/ChocwitMirk/ChocwitMirk/pull/519)). One character can play every class. Get the latest `main` before you go on.
  How it works is at the end of the notes in [C31](server/handoff/C31.md).
- **T1:** the hunts' rules are in `app/data/addon-hunts.js`, inside the game page. On the server, `server/src/npcs.mjs` does the talking and
  `server/src/quests.mjs` counts the kills. The Knight's hunt for 10 orcs was played online and works
  ([PR 492](https://github.com/ChocwitMirk/ChocwitMirk/pull/492)). More in [C31](server/handoff/C31.md).
- **T2:** the home island quest was played to its end, but that character was given levels, gold and gear on the way
  ([C31](server/handoff/C31.md)).
- **T3:** follow "If you only play and test" above. Try whatever a new player would: quests, fighting, shops, building, dying, signing off and
  coming back. Your reports go in [Bugs reported by testers](#bugs-reported-by-testers). Bugs already known are in the [bug list](server/handoff/BUGS.md) under "Open".
  So far (2026-12-23): played on our own copy of the server only, as a Ranger, a Druid and a Sorcerer. The level 20 characters were given their
  level and gold, and admin teleports saved walking. Worked: accounts, chat, parties, hunting, looting, dying, being killed asleep, taking
  a lost backpack back, shops, potions, runes, chopping, and getting back in after the server stopped. Then, on game v0.7.413
  and v0.7.414, with a new level 1 human: Voyage Supplies, placing a floor, walls, a doorframe, a door and a bed, and opening and closing the door all
  worked, and N says "There is no god mode online." Next: play on CM's server from another PC, and do more quests. Branch `claude/t3-playtest-online`, [PR 513](https://github.com/ChocwitMirk/ChocwitMirk/pull/513).
- **T4:** ask CM first, because it opens the server to the internet for a while. Hand back which steps worked and which didn't.
- **T5:** report bugs the same way as T3, and add the PC's graphics card and how smoothly it ran.
- **T4, T5:** what has and hasn't been tried with the server program is in [S41](server/handoff/S41.md).
- **T6:** raids are in [S66](server/handoff/S66.md) and [S68](server/handoff/S68.md). Hand back what attacked you, your
  level and gear, how it ended, and whether it felt fair. About half of the bites that hurt you now poison you
  ([PR 494](https://github.com/ChocwitMirk/ChocwitMirk/pull/494)).
- **T7:** single player does it with `spreadSpot` in `updateMapSpawns`; the server doesn't yet. See "Creatures online" in
  [S41](server/handoff/S41.md).
- **T8:** what's known is under "Known test flake" in [ONLINE-GAPS](server/handoff/ONLINE-GAPS.md).
- **T10:** on CM's server, version 0.0.108 or later.
  1. Make a new character. It should start as a level 1 human, and nothing should ask you for a class.
  2. Play to level 8. Before you choose a class, put the human's items in the chest, because you can't go back to being the human.
  3. Get a class from the Oracle, play a little, then switch to another class and back again, a few times.
  4. Check that each class keeps its own level, skills, gear and gold. A new class starts without the old class's items, and they come back
     when you switch back. That's intended.
  5. Report bugs the same way as T3. If all of it works, say so too, with the classes you tried.
  - So far (2026-12-23, our own copy of the server, version 0.0.108): it works. A new character starts as a level 1 human with no class question.
    At level 8 the Oracle offered Knight, Ranger, Sorcerer and Druid, and we took all four and switched back and forth, 10 changes in all. Each kept its
    own level, gear, bag, coins and spells, a new one starts at level 8 with only a golden falcon, and it was still right after logging in again. The chest is shared.
    The experience up to level 8, the extra levels and the gear were given, not earned. Only one skill was raised (the Knight's sword, set to 25). It stayed the Knight's alone, but skills being
    kept apart through real training is not tested. Next: the same on CM's server.
- **Q1:** where the bank is and why raiders stop there is in [S69](server/handoff/S69.md).

## Finished

Newest first, one line each: the date, who did it, what changed, and the pull request. Details go in [CHANGELOG.md](CHANGELOG.md).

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
