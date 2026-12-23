# Looting Legends: what to work on

This is the first page to read if you're helping with Looting Legends, whether you're a person or an AI. It says what needs
doing, who is on it, and what just changed. This page is public, so never put passwords, home network addresses, server
addresses or personal details on it.

## Updates for helpers

Newest first. Read the ones with your name each time you start.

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

1. Ask CM for the server's address, and the join password if there is one. They are never written here.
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

**From L12 on** the jobs go beyond combat: places, connections and what other players see. L1 to L11 are finished.

**For every job:** single player is the model, so look there first. Test on your own server. You may give your test characters levels, gear and gold.
Fix what differs, and add a server test for each fix. **It's done when** everything the job names has been tried, each difference is fixed or
written down, and `server/handoff/<job>.md` has a table of what was tried and how it went (works, fixed, or still open).

| Job | What to do | Status |
|---|---|---|
| L12 | The places Freddy couldn't get into (F4): the dwarven halls' front door is buried in the mountain and drops you under the map, a rock stands on the crater stairs, the mine entrance is shut in, and three houses in Venore have no plank to the door. The details are under [Bugs reported by testers](#bugs-reported-by-testers). Look for the same trouble at the other doors, stairs and ladders of Lootalulu and Kyra: a script that tries every one of them would find it | next |
| L13 | Two online bugs from Freddy: after signing in the server may not see you move (F9), and the game forgets Grizzly Adams' finished missions (F7). Then compare everything else the page still reads from the browser's own storage online, and make it use what the server says | assigned |
| L14 | A bad connection: put a delay of 100 to 300 ms, lost time and short breaks between two real clients and your own server, and play. Blows, blocking, parrying, shots, walking, mounts and looting must still feel right, and an honest player must never be pulled back | assigned |
| L15 | Arrivals: 50 players coming in at the same instant still make a tick of 60 to 120 ms (L10). Bring it under 50 ms. Do the same check for 50 players in one town | assigned |
| L16 | What others see, the rest: shots and chickens are done ([SHOTS.md](server/handoff/SHOTS.md)). Now wand bolts, spells, runes, blocking and parrying, deaths, and pets and mounts of other players: with two pages side by side, each should look as it does for the player who does it. Also try what SHOTS.md lists as not tried by eye | assigned |
| L17 | Creatures online: keep cave creatures off ore veins as single player does ([S41](server/handoff/S41.md)), and compare how every kind of creature fights, flees, casts and heals with single player | assigned |
| L18 | Your own review of L1 to L11: read it again with fresh eyes, look for leaks and slow spots on a server that runs for days, and make the server test suite faster without testing less | assigned |

### Freddy: play the game from start to end

**The goal:** find out what a real player runs into, one area at a time. No code changes.

**For every job:** play like a player who has never seen the game, and try odd things too. Use your own test server, unless the job says CM's server.
Don't give your character anything unless the job says you may, and say so when you did. **It's done when** you've tried everything the job
names and written two things: a line for each bug under [Bugs reported by testers](#bugs-reported-by-testers), and a short report in
`server/handoff/<job>.md` with what you did, what worked, what you couldn't try, and how it felt (too hard, too easy, slow, confusing). One pull
request holds both. If nothing went wrong, the report alone is enough.

| Job | What to play | Status |
|---|---|---|
| F1 | On CM's server: level 1 to 8 as a human without being given anything, then a class from the Oracle, and changing classes. Your T10 test already showed that each class keeps its level, gear and gold. Left to check: earning the levels for real, and that skills you train stay with the class that trained them. How long did it take? | next |
| F11 | Every class online, now that combat has been rebuilt: Knight, Ranger, Sorcerer and Druid, each at level 8, 20 and 40 (you may give levels and gear). All their attacks, combos, spells, blocking and shots, picking arrows up again, and which class is the most and the least fun, and why | next |
| F12 | What you couldn't try yet: your carrot from F2, the deep mine and the levels under the glowing cave, the depots, Necromancer Mortis' pet revival, Grizzly's later missions, the ferries to the small islands, and the last kind of building piece | assigned |
| F13 | Two players together: a party, sharing experience, pings, helping each other in a fight, friendly fire, fighting another player (white and red eyes, bounty, shields), Paralyze on a player, and chat | assigned |
| F14 | Pets, mounts and farming: catch, tame, ride, feed and order them, take them through ships and caves, log out with them, and grow and harvest every crop | assigned |
| F15 | Phone and tablet: the game in a phone and a tablet sized window with touch only, upright and sideways. Sign in, make a character, fight, use the backpack, shop, build. Say what's too small, covered or impossible | assigned |
| F16 | Check the fixes: go through the last 40 entries of [CHANGELOG.md](CHANGELOG.md) about Looting Legends and try each one as a player would. Say which don't do what they say | assigned |
| F10 | Chrome on a real PC with a graphics card, on CM's server: play for half an hour and say how smoothly it runs, with the graphics card's name. If you only have a browser without a screen, skip this and tell CM | assigned |

### Claude, in CM's project

Checking and merging your pull requests, fixing the bugs Freddy reports (combat bugs go to Levi's Claude), signing off, new server builds, and updating CM's server. Leave these alone.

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

- **Feels: the magic shops don't say that a wand or rod isn't for your class** · taken by Claude in CM's project · Freddy (played by Claude), 2026-12-23
  - What I did: as a Knight, bought a Snakebite Rod from Azurine and put it in my hand.
  - What happened: the shop row only says "500". Potions and runes now say "(not for your class)" or "(too high for you)", but wands and rods don't.
    The rod does go in the hand, and then the game says "Knights can't fight with a snakebite rod. Using fists."
  - What I expected: the same note in the shop as the potions have.
  - Class, level and place: Knight, level 20, Carlin
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.416
- **Item text still says "paladin" for the Ranger** · taken by Claude in CM's project · Freddy (played by Claude), 2026-12-23
  - What I did: pointed at a strong mana potion in the backpack.
  - What happened: "Level 50+ (sorcerer, druid, paladin)". The shop says "Sorcerers, Druids, Rangers".
  - What I expected: "ranger".
  - Class, level and place: Knight, level 20, Carlin
- **Some creatures are invisible while the Santa hats are on** · taken by Claude in CM's project · Freddy (played by Claude), 2026-12-23
  - What I did: moved around Lootalulu and the dwarven city and counted the creatures.
  - What happened: now and then a creature never appears. It is alive and walks around, but it isn't drawn. I caught it on a Minotaur Mage and a Dwarf
    Soldier. In one test 80 creatures appeared and it went wrong 8 times. The console says "Cannot read properties of undefined (reading 'isReady')".
  - Why: all the holiday hats share the same red and white materials (`dressCreature`). When a creature is taken away, `_remove` (about line 23825) throws
    its materials away, the shared hat ones too. If another creature is being prepared at that moment, `compileAsync` never finishes, so
    `r.compiling` stays true and it stays hidden. Pumpkins and witch hats probably do the same.
  - What I expected: to see everything that can hit me.
  - Class, level and place: Knight, level 20, Lootalulu
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.417
- **The front door of the dwarven halls is buried in the mountain** · for Levi's Claude (L12) · Freddy (played by Claude), 2026-12-23
  - What I did: climbed the city stairs, went into the hall at the top (29.3, 35, 30) and walked to the back.
  - What happened: there is only rock. The `kaz-gate` door is at z 37.3, but the mountain fills the hall from z 35.5, so you stop 2 m before it. The ladder
    in the hall's corner does work, but it leads to the glowing cave.
  - What I expected: to walk through the door into the Gate Hall, where Gatewarden Olaf says everyone comes in.
  - Class, level and place: Knight, level 20, the dwarven city
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.418
- **Leaving the dwarven halls by the front door drops you under the map** · for Levi's Claude (L12) · Freddy (played by Claude), 2026-12-23
  - What I did: walked out of the door in the Gate Hall (30, 35, 41.6), twice.
  - What happened: I fell through the world and "Fell out of the lab. Respawned." came up again and again for about 10 seconds. Then the server noticed I was
    stuck and put me in the hall above. The door puts you at z 35.8, inside the mountain, so it's the same cause as the report above.
  - What I expected: to step out into the hall.
  - Class, level and place: Knight, level 20, the dwarven city
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.418
- **The crater stairs and the mine entrance are blocked** · for Levi's Claude (L12) · Freddy (played by Claude), 2026-12-23
  - What I did: tried to walk down the stairs in the snowy valley (36, 62, 120), and into the mine beside the top hall (20.4, 36, 35.9).
  - What happened: a "Snowy Rock" stands on the crater stairs, so you can come up them but never go down. The mine entrance is shut in between a Hall Tower,
    a dwarf statue and the wall of a house, so you can't reach it or see it.
  - What I expected: to go down both. Olaf, Hilda and Pickle all send you to them.
  - Class, level and place: Knight, level 20, the dwarven city
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.418
- **Three houses in Venore can't be walked into** · for Levi's Claude (L12) · Freddy (played by Claude), 2026-12-23
  - What I did: tried 9 of Venore's 11 houses.
  - What happened: the house at (-362, 9) has its door over open water, 10 m from the nearest walkway. The ones at (-362, 24) and (-370, 40) have a gap of
    about 2 m in front of the door, so you need a running jump, and miss it easily. The other six are fine.
  - What I expected: a plank to each door.
  - Class, level and place: Knight, level 20, Venore
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.417
- **Scarlet Anne stands in the way of the coastal city's archery target** · taken by Claude in CM's project · Freddy (played by Claude), 2026-12-23
  - What I did: stood at the archery station in the coastal city with a spear in my hand and pressed E.
  - What happened: the button says "Talk to Scarlet Anne", because she stands 2.7 m behind it at (26, 186). From 14 spots around the station the game offered her,
    Marlo Saltgrip, or nothing, and not once the target. I did get my five shots in there on my very first try, before trying the other spots, but I couldn't do it
    again.
  - What I expected: "Train distance fighting", as at the other six yards. The trainers' trial needs it.
  - Class, level and place: Knight, level 20, Kyra's coastal city
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.423
- **The turtle ride names the wrong place** · taken by Claude in CM's project · Freddy (played by Claude), 2026-12-23
  - What I did: took "Ride the giant turtle to the turtle islands" on Kyra's north shore.
  - What happened: the message says "It swims for the big island", but it does swim to the turtle islands. `turtleStart` uses the far pier's `place`, and
    each pier's `place` is where its own ride goes. `startFerry` uses `to.place` too, so the boats may show the wrong name as well.
  - What I expected: "It swims for the turtle islands."
  - Class, level and place: Knight, level 20, Kyra
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.423
- **Feels: the houses in Kyra never open** · taken by Claude in CM's project · Freddy (played by Claude), 2026-12-23
  - What I did: walked up to the doors of 8 houses in the coastal city, and 3 old houses in the desert.
  - What happened: the doors are solid, and no button comes up. Nothing says they're locked.
  - What I expected: to walk in, as in Carlin and Darashia, or a word that the door is locked.
  - Class, level and place: Knight, level 20, Kyra
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.423
- **Feels: the sea chart's giant spider is far too strong for the level that sends you there** · Q10, needs CM · Freddy (played by Claude), 2026-12-23
  - What I did: First Mate Gully sends you for the chart at level 20. I went twice as a level 20 Knight (steel helmet and shield, plate armor and legs, skills 60) and fought the Giant Spider.
  - What happened: I died both times. The second time I went from 315 to 24 health in about 5 seconds and died soon after, having taken 78 of the spider's 1,300 health. Tarantulas were close by as well. At level 60 (885 health) I killed it and got the chart.
  - What I expected: a hard fight, but one a level 20 player can win, or a word from Gully to bring friends. He only says "Mind the spider".
  - Class, level and place: Knight, level 20; Kyra, the bottom floor of the Rolling Hills caves, at about 37, -162
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.423. A script did the fighting and never backed off.
- **The crafting bench opens Settings behind it** · taken by Claude in CM's project · Freddy (played by Claude), 2026-12-23
  - What I did: built a crafting bench, stood at it with the mouse steering the camera, and pressed E. Later I closed the bench with Esc.
  - What happened: the bench opened with the Settings window behind it. After closing the bench, Settings was still open, and my character couldn't move until I clicked Resume.
  - What I expected: only the bench, and back to playing when I close it.
  - Class, level and place: Knight, level 19; Settler's Isle
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.423
  - Likely cause: the bench lets go of the mouse, and `input.onLockChange` opens Settings unless a known window is open. It checks for the inventory, a talk, a report and so on, but not for `craftUI.open`.
- **Online, the game forgets Grizzly Adams' finished missions** · for Levi's Claude (L13) · Freddy (played by Claude), 2026-12-23
  - What I did: finished two of Grizzly's missions online, logged back in, and opened the Decor tab (B, then L) on Settler's Isle.
  - What happened: the rat, poison spider, wolf and goblin trophies were missing from the list, although two missions unlock them. The server does know: when I asked it for the rat trophy directly, it hung it on my wall.
  - What I expected: the trophies in the list.
  - Class, level and place: Knight, level 19; Settler's Isle
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.423
  - Likely cause: the page counts missions with `kitno.s.m`, which it reads from the browser's own storage. The server sends the right number in `inv.data.kitno` (2), but nothing copies it over, so the page says 0. The same number is used for the home quest's "missions 0/2", the quest points and the ability points shown.
- **After signing in, the server may not see you move** · for Levi's Claude (L13) · Freddy (played by Claude), 2026-12-23
  - What I did: signed back in with a character whose body had been sleeping in the wild, and walked about.
  - What happened: I walked on my own screen, but the server kept me where I had woken up. Nobody else would have seen me move. It lasted until I signed in again, about 3 minutes later. It happened once in several sign-ins, and I couldn't make it happen again.
  - What I expected: the server follows me.
  - Class, level and place: Sorcerer, level 20; Lootalulu, by Registrar Quill (28, -62)
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.423. The machine was slow at the time.
  - What I found: the position the page sends had no height (`y` was not a number), so `_move` in the online code drops every message. `ctrl.pos.y` was fine, but `lastHeroState.y` and the figure's own height were not. My guess is `stepOffset`: it is added in between, and once it isn't a number it can never become one again. I don't know what broke it. A check that resets it would at least let the player recover.
- **The button says "Talk to", but it takes the thing on the ground** · taken by Claude in CM's project · Freddy (played by Claude), 2026-12-23
  - What I did: stood by things on the ground that were closer to me than Durgan Ironbeard, and pressed E.
  - What happened: the button said "Talk to Durgan Ironbeard", but E took the wood on the ground. After everything was picked up, E talked to Durgan.
  - What I expected: the button to say "Take wood". Players will think the person is in the way and leave their things behind.
  - Class, level and place: Sorcerer, level 20; Lootalulu, the hall above the dwarven city (22, -62)
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.423
  - Likely cause: since v0.7.409 the closer thing gets the button (`interaction()`), but the person's own prompt still shows whenever `npcs.nearest` finds someone, and it hides the other one.
- Freddy's nine reports in [513](https://github.com/ChocwitMirk/ChocwitMirk/pull/513), up to 2026-12-23, are all fixed
  ([519](https://github.com/ChocwitMirk/ChocwitMirk/pull/519) and [527](https://github.com/ChocwitMirk/ChocwitMirk/pull/527)).

## Waiting for CM

| Job | The question | Status |
|---|---|---|
| Q1 | Raiders stop for about 10 seconds at a steep bank east of the chest. The fix would change how every creature moves, in single player too. Go ahead? | needs CM |
| Q3 | Three older pull requests were never merged: [303](https://github.com/ChocwitMirk/ChocwitMirk/pull/303) (faster trips to Lootalulu and Kyra), [304](https://github.com/ChocwitMirk/ChocwitMirk/pull/304) (faster skills, stronger spells) and [317](https://github.com/ChocwitMirk/ChocwitMirk/pull/317) (home raids only on Settler's Isle). Finish them or close them? The game has changed a lot since | needs CM |
| Q5 | Mana potions and arrows eat nearly all of a mage's or Ranger's gold. Make them cheaper? (numbers in [T2](server/handoff/T2.md)) The new gear shops ([548](https://github.com/ChocwitMirk/ChocwitMirk/pull/548)) sell arrows at the usual price and buy found gear, which helps | needs CM |
| Q8 | Mass Healing and healing runes heal nobody else's character, in single player or online. Should Mass Healing heal your party? ([L6](server/handoff/L6.md)) | needs CM |
| Q9 | Should the dwarven city be a safe zone, as the other four towns on Lootalulu are? ([F4](server/handoff/F4.md)) | needs CM |
| Q10 | The Giant Spider that guards the sea chart kills a level 20 player in seconds, and level 20 is when Gully sends you. Make it weaker, or warn the player? ([F6](server/handoff/F6.md)) | needs CM |

## Pick-up notes

Notes on a job are in its row above, in its pull request, and in `server/handoff/`. For the questions:

- **Q1:** where the bank is and why raiders stop there is in [S69](server/handoff/S69.md).

## Finished

Newest first, one line each: the date, who did it, what changed, and the pull request. Details go in [CHANGELOG.md](CHANGELOG.md).

- 2026-12-23 · Levi's Claude · Online, everyone sees arrows, spears and stones fly, and creatures turned into chickens ([564](https://github.com/ChocwitMirk/ChocwitMirk/pull/564))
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
