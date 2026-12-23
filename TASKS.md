# Looting Legends: what to work on

This is the first page to read if you're helping with Looting Legends, whether you're a person or an AI. It says what needs
doing, who is on it, and what just changed. This page is public, so never put passwords, home network addresses, server
addresses or personal details on it.

## Updates for helpers

Newest first. Read the ones with your name each time you start.

**2026-12-23, 2:42 PM Eastern · for Levi's Claude and Freddy** · Freddy's F19, F21 and F22 are merged. Thank you, these are useful.

- **Levi's Claude:** two new jobs, L27 and L28, come from them. Go on with **L20** first.
- **Freddy:** **next is F25**, the new damage, then F18, F20, F23 and F24. The people nobody can visit are now a question for CM (Q16), so no need to report more of them.

**2026-12-23, 2:33 PM Eastern · for Levi's Claude and Freddy** · CM changed how damage works, and L19 and F17 are merged.

- **Trained skills decide your damage now** (game v0.7.441): each skill level over 10 adds 6% to a blow, a level point only 2%, and bows are about as strong
  as wands. The numbers in F11 are from before. If you change combat code, use `pointPower` and `SHOTS.bow` and don't write numbers of your own.
- **Levi's Claude:** L19 is in, thank you. **Next is L20.** The dragon lair Freddy couldn't climb to is part of L23.
- **Freddy:** F17 is in. **Next is F25** (short: the new damage), then F18. Your Summon Arrows ([591](https://github.com/ChocwitMirk/ChocwitMirk/pull/591)) waits for CM's yes.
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

As of 2026-12-23, 2:50 PM Eastern.

| | Version |
|---|---|
| `main` | game v0.7.442, server 0.0.138 |
| CM's server | server 0.0.136, since 1:15 PM Eastern |
| Newest finished build | server 0.0.138, waiting for CM's go-ahead to install it |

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

**From L12 on** the jobs go beyond combat: places, connections, touch, quests, building and speed. L1 to L18 are finished.

**For every job:** single player is the model, so look there first. Test on your own server. You may give your test characters levels, gear and gold.
Fix what differs, and add a server test for each fix. **It's done when** everything the job names has been tried, each difference is fixed or
written down, and `server/handoff/<job>.md` has a table of what was tried and how it went (works, fixed, or still open).

| Job | What to do | Status |
|---|---|---|
| L12 to L18 | Finished and merged | done |
| L19 | Four of Freddy's bugs | done |
| L20 | Touch: make the game playable on a phone and a tablet. Freddy's F15 found no way to loot, talk, open or chat. The prompt itself should be the button, the chat line should open the chat, and no bar may cover a button, upright or sideways. Then play from a new account to level 3 with touch only. Mouse, keyboard and controller must stay as they are | next |
| L21 | Every quest online against single player: the Captain's first jobs, all six of Grizzly's missions, the add-on hunts, the trainers' trial and A Home of Your Own from start to end. Each step, reward, message and log line, also after signing out halfway and after changing class halfway | assigned |
| L22 | Building and raids online against single player: every building piece, decoration, chest, trap and crafting recipe; breaking, repairing and decay; and what raiders do to each kind of wall. Also two players building on one base | assigned |
| L23 | Every way into the other maps: do what `reach.test.mjs` does for Lootalulu and Kyra also for the Home Island, the old mainland, Settler's Isle and the sea floor, and fix what can't be reached or drops you under the map. First let the test's walker climb no steeper than a player can (50 degrees, it allows 61), and fix what that shows, starting with the dragon lair on Kyra (F17) | assigned |
| L24 | How smoothly the game page runs: measure time per frame, draw calls and memory in every town, in a raid, and with 20 players and 40 creatures in view, on a new page and after an hour. Fix the slowest spots without making the game look different. Write the numbers before and after | assigned |
| L25 | A server that dies badly: stop it by force in the middle of a trade, a death, a raid, building, a class change and a save, many times over, and start it again. Nothing may be lost, doubled or damaged, and players must get back in by themselves | assigned |
| L26 | Your own review of the page's online part (`ServerNet` and everything under `if (ONLINE)`): dead code, things done twice, and differences from single player nobody has noticed yet | assigned |
| L27 | Quests that tell you more (F19): the Quest Log gets a line for each of Grizzly's missions, the trainers' trial with the yards that are left, and the Captain's net job. Registrar Quill answers about Kyra, Grizzly, the trial and the trainers, and somebody says where Kyra's ship lies. Town names on the map if they're missing | assigned |
| L28 | How it looks (F21): street lamps that give light at night, far hills that fade into the dark, and the floating trees and stones in [F21](server/handoff/F21.md)'s list. Watch the speed: many lamps mustn't slow the game, so measure before and after | assigned |

### Freddy: play the game from start to end

**The goal:** find out what a real player runs into, one area at a time. No code changes.

**For every job:** play like a player who has never seen the game, and try odd things too. Use your own test server, unless the job says CM's server.
Don't give your character anything unless the job says you may, and say so when you did. **It's done when** you've tried everything the job
names and written two things: a line for each bug under [Bugs reported by testers](#bugs-reported-by-testers), and a short report in
`server/handoff/<job>.md` with what you did, what worked, what you couldn't try, and how it felt (too hard, too easy, slow, confusing). One pull
request holds both. If nothing went wrong, the report alone is enough.

| Job | What to play | Status |
|---|---|---|
| F17 | Check L12 to L18 as a player | done |
| F25 | The new damage: do F11's fights and its table of damage a second again, at skill 10, 40 and 60, with tapped, drawn and heavy bow shots. Is a trained low-level player clearly stronger, and is anything too strong now, also against another player? You may give levels, skills and gear | next |
| F18 | The road from level 8 to 20, played for real with one class and given nothing: where a player goes, what they earn and spend, how often they die, and where they get stuck or bored. Say which class you chose and why. Do it again with a second class if you have time | assigned |
| F19 | Every quest from start to end as a player who only knows what the game says: the Captain, Grizzly, the add-on hunts, the trainers' trial and A Home of Your Own. Write down each spot where you didn't know what to do or where to go | done |
| F20 | A base of your own: build one a level 20 player could afford, then stand raids at level 20, 30 and 40 (you may give levels, not materials). Which walls hold, which traps are worth it, what does a raid cost you, and is it fun? | assigned |
| F21 | How it looks: walk through every town and wild area by day and night and take pictures of anything floating, sunk in the ground, flickering, stuck in something else, too dark, or missing its picture. Give the place's coordinates for each | done |
| F22 | Everything that can be read: talk to every person about every word they know, and read the item texts, spell texts, menus, help lines and messages. List spelling mistakes, text that's wrong or out of date, and words a new player won't understand | done |
| F23 | The first ten minutes: start over five times as a different kind of player (never played such a game, only fights, only builds, ignores all text, plays with a friend). What confuses each one, and what would make them stop? | assigned |
| F24 | Try to break it, on your own server only: do things in the wrong order, use two pages with one account, trade and drop while dying, fill every bag and chest, use items while riding, swimming and falling, and leave in the middle of everything. Look above all for lost or doubled items | assigned |
| F1 | On CM's server: level 1 to 8 as a human without being given anything. The rest of F1 is done. Only do this when CM gives you the address | assigned |
| F26 | On CM's server, when CM gives you the address: bows, spells, pets and the gear shops, and once together with another player | assigned |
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

- **A new player can't pick up anything: "Your bag is full"** · new · Freddy (played by Claude), 2026-12-23
  - What I did: made a new human and hit a tree 30 times to build something
  - What happened: every hit that would give wood or thatch says "Your bag is full" and gives nothing. The one slot holds the golden falcon. The bag comes from Captain Seahorse, but this message doesn't say so. The other message, "Your backpack is full. Talk to Captain Seahorse by his boat: he has a bag for you.", does
  - What I expected: room for the first things you find, or the message that points to the Captain
  - Class, level and place: human, level 1, Home Island, tree at (-10, -334)
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.440
- **The first quest wants 3 rats, and almost all rats are out of sight in the sewer** · new · Freddy (played by Claude), 2026-12-23
  - What I did: started as a new human and killed every rat I could find above ground for five and a half minutes
  - What happened: there was one, and no other came. The server had 21 rats on the Home Island, all down in the sewer. Nothing says that there is a sewer. Its grate is by the farm at (9, -320)
  - What I expected: rats where you can see them, or a hint in "Voyage Supplies"
  - Class, level and place: human, level 1, Home Island
  - Browser and device: as above
- **You start facing the sea, and an invisible wall stops you in the water** · new · Freddy (played by Claude), 2026-12-23
  - What I did: held W right after arriving
  - What happened: you walk into the sea, and about 10 m out, at z = -358.7, you swim against a wall you can't see. No message. Nothing on the screen says which keys do what
  - What I expected: to face the island, and a line such as "You can't swim any further"
  - Class, level and place: human, level 1, Home Island (-17, -358.7)
  - Browser and device: as above
- **`/help` is said out loud** · new · Freddy (played by Claude), 2026-12-23
  - What I did: typed `/help` in the chat
  - What happened: everyone nearby reads "/help", and no help comes
  - What I expected: a list of the chat commands, seen only by me
  - Class, level and place: any
  - Browser and device: as above
- **Goblins rob the depot chest of players who can't go home** · new · Freddy (played by Claude), 2026-12-23
  - What I did: took a level 31 Sorcerer to Kyra who had never built anything. I gave them 4 pieces of gear in the depot chest, then forced the server's dice so a raid came at once, and shortened the countdown.
  - What happened: a warning said raiders were on their way to my home, and goblins then took all 4 pieces. From the mainland there is no way back to the Home Island to stop them. I never saw a report of what was taken.
  - Why: the server's raids still have the starter island as everyone's home (`HOME = 'island'` in `server/src/raids.mjs`), and 3 or more things in the chest count as a home. By its numbers I expect this about once in 30 hours of play. PR 317 moves raids to Settler's Isle, but it only changes the game's page, not the server.
  - What I expected: no raids on a home I can't get back to, or none on the depot chest.
  - Class, level and place: Sorcerer, level 31, Kyra.
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.440.
- **Zombie raids never reach the house** · new · Freddy (played by Claude), 2026-12-23
  - What I did: started zombie raids at level 30 on a wooden and a stone house on the Home Island, and stayed home.
  - What happened: 5 zombies stood at the dock near (14, -283), about 40 steps from the house, with full health. They never came, and the house wasn't touched. It was the same in the game's page and in two tests with only the server.
  - What I expected: that they come for me or the house, as they did in F8 on v0.7.414.
  - Class, level and place: Knight, level 30, Home Island.
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.440.
- **Thrusting a spear never gets stronger with training** · new · Freddy (played by Claude), 2026-12-23
  - What I did: as a level 40 Ranger with a royal spear, tapped attack at a Bear for 8 seconds, with distance fighting at 10, 40 and 60.
  - What happened: 106, 101 and 102 damage a second, so training did nothing. A bow went from 14 to 92.
  - Why: a thrust uses and trains fist fighting. `meleeSkill` in the game's combat rules knows only sword, axe and club, and a spear is a distance weapon.
  - What I expected: that thrusting a spear uses distance fighting, or at least that the game says it doesn't.
  - Class, level and place: Ranger, level 40, Settler's Isle.
- **Standing still, you hit where your hero faces, not where you look** · new · Freddy (played by Claude), 2026-12-23
  - What I did: stood still next to a troll, turned the camera to it and clicked to attack.
  - What happened: 4 swings in a row went the other way and missed, at less than a step away. After one tap on W the hero turned round, and the next swing hit.
  - What I expected: that the first swing turns the hero to where the camera looks.
  - Class, level and place: Knight, level 8, Hunting Island. It was the same with a level 40 Knight against another player.
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.440 and v0.7.442.
- **Feels: a new Knight has no spell to cast** · new · Freddy (played by Claude), 2026-12-23
  - What I did: opened the spell wheel as a new level 8 Knight.
  - What happened: every spell is locked. The first attack, Brutal Strike, needs level 12, and the heal key says it needs level 9. Practice Healing works, but isn't on the wheel.
  - What I expected: that Practice Healing is on the wheel, or one small attack to start with.
  - Class, level and place: Knight, level 8, Hunting Island.
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.440.
- **Feels: the smith doesn't say that a weapon needs both hands** · new · Freddy (played by Claude), 2026-12-23
  - What I did: bought a brass shield and then a battle axe from Durgan Ironbeard, with nearly all my gold.
  - What happened: "Your weapon needs both hands." only came when I put the shield on. The shop's list shows attack and defense, nothing about hands.
  - What I expected: "two-handed" next to such weapons in the shop.
  - Class, level and place: Knight, level 10, the dwarven city on Lootalulu.
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.442.
- **The Quest Log leaves out Grizzly's missions and the trainers' trial** · for Levi's Claude (L27) · Freddy (played by Claude), 2026-12-23
  - What I did: said yes to Grizzly Adams' first mission (10 rats and 5 spiders) and to a trainer's trial, then opened the Quest Log (M)
  - What happened: neither is there. It only says "finish 2 of Grizzly Adams' missions (0/2)" and "finish the trainers' trial", and that only because I had started A Home of Your Own. To see which yards are left you must go back to a trainer. The Captain's net job is missing too
  - What I expected: a line for each, as the add-on hunt has ("poison spiders hunted 0/10")
  - Class, level and place: Sorcerer, level 33, Lootalulu and Kyra
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.440
- **Feels: quests say what to do, but not where** · for Levi's Claude (L27) · Freddy (played by Claude), 2026-12-23
  - What I did: followed A Home of Your Own, the trial and an add-on hunt with only the game's own words
  - What happened: Registrar Quill sends you to Grizzly Adams on Kyra and to the trainers, but says nothing at all when you type "kyra", "grizzly", "trial" or "trainers". I found nobody who says where Kyra's ship lies (it is about 350 m from the depot) or where on Kyra Grizzly lives. The towns of the trial and the Rolling Hills aren't named on any map or sign I found
  - What I expected: an answer from Quill, and town names on the map or on signs
  - Class, level and place: Sorcerer, level 33, Quill's desk in the dwarven city
- **Street lamps give no light at night** · for Levi's Claude (L28) · Freddy (played by Claude), 2026-12-23
  - What I did: set the clock to midnight and looked round the towns
  - What happened: the lamp posts are black shapes and the streets under them are black. Only the open fires in the dwarven city and Svargrond give light. In Carlin, Venore, Darashia and Kyra's coastal city you can hardly see your own hero
  - What I expected: lit lamps with a pool of light. The black nights themselves are on purpose, so this is only about the lamps
  - Class, level and place: Knight, level 37; for example Carlin's fountain square, Lootalulu (-84, -218)
  - Browser and device: Chromium on Linux without a graphics card, on our own test server, game v0.7.440
- **At night, far hills and houses glow pale grey** · for Levi's Claude (L28) · Freddy (played by Claude), 2026-12-23
  - What I did: looked across the land at midnight, on Lootalulu and Kyra
  - What happened: the sky and everything near you are black, but whatever is far away is light grey, so the far side of a town is brighter than the house in front of you
  - Why, as far as I can read it: the fog keeps a tenth of its daytime colour (`lerp(NIGHT_FOG, nd * 0.9)`). That still shows as #46535a, while the sky is #000002
  - What I expected: far things to fade into the dark
  - Class, level and place: Knight, level 37; for example Kyra's coastal city (40, 206)
  - Browser and device: as above
- **Trees and stones that float or grow out of cliffs** · for Levi's Claude (L28) · Freddy (played by Claude), 2026-12-23
  - What happened: a dry bush in the sky at Lootalulu (299, 12.5, 164), a birch out of a cliff at (136, 16, 118), a tree over the edge at Kyra's harbour (81, 4, 232), and an obelisk inside the pyramid's side at Kyra (-274, 5, -141). The full list is in [F21](server/handoff/F21.md)
  - What I expected: everything standing on the ground
  - Class, level and place: any
  - Browser and device: as above
- **You can't climb up to the dragon lair on Kyra** · for Levi's Claude (L23) · Freddy (played by Claude), 2026-12-23
  - **What I did:** walked, ran and jumped up the mountain to the lair's entrance (-359, 190), from three places below it.
  - **What happened:** I got stuck about 3 m in front of it every time, at 17 to 18 m height, and slid back. The way out works: you come out at the entrance, but after a few steps down you can't get back in.
  - **Why:** the ground there is 51 to 55 degrees steep, and `maxSlopeDeg` is 50. `test/reach.test.mjs` lets its walker climb 0.55 m for every 0.3 m, which is 61 degrees, so the test says the place can be reached. Other places could hide behind that too.
  - **What I expected:** a path up to the entrance.
  - **Class, level and place:** Knight, level 38, Kyra
  - **Browser and device:** Chromium on Linux, on our own test server, game v0.7.440
- **The game sends you to people nobody can visit** · Q16, needs CM · Freddy (played by Claude), 2026-12-23
  - What I did: read what everybody and every item says, then looked up where the people they name stand
  - What happened: the Captain and Old Hester say that Farmer John sells seeds "on the Mainland". The MIRN ring says that Professor Nullius on the Mainland recharges it, and the orb of enchantment says that Cipfried on the Mainland enchants with it. All three stand on the old mainland (Rookgaard). The Captain's ship goes to Lootalulu, and I found no way from there to the old mainland
  - Also out of reach because of this: tool upgrades and enchanting (`tools.mjs` allows enchanting only there), Cipfried's blessings, Nullius's quest, and fights between players (`pvpLocked` allows them only there). After you sail you can't go back to the farmer's catalog either, and I found nobody else who sells seeds
  - What I expected: these people on Lootalulu or Kyra, or a ship to them
  - Class, level and place: any class, once past the starter islands
  - Browser and device: read in the game's and server's files; the Captain and Old Hester also asked in the game, in Chromium on Linux
- **On a phone or tablet nothing can be looted, talked to or opened** · for Levi's Claude (L20) · Freddy (played by Claude), 2026-12-23
  - **What I did:** played with touch only. I killed a rat and stood next to its body, and stood next to Captain Seahorse.
  - **What happened:** there is no interact button. "E Talk to Captain Seahorse" shows, but tapping it does nothing. "E Loot rat" is above the top edge of the screen, so you don't even see it.
  - **Why:** `app/input/touch.js` has no button for interact, and both prompts have `pointer-events: none`. The loot prompt is placed just above the health bar (`lootPrompt.style.top`), and on touch that bar is at the top of the screen.
  - **What I expected:** to tap the prompt.
  - **Class, level and place:** human level 1 and later 12, Home Island and Settler's Isle
  - **Browser and device:** Chromium acting as an iPhone 13 and an iPad Mini, on our own test server, game v0.7.434
- **On a phone or tablet you can't chat** · for Levi's Claude (L20) · Freddy (played by Claude), 2026-12-23
  - **What I did:** tapped "Online · 1 player here · Enter to chat".
  - **What happened:** nothing. There is no Enter key to press, and no chat button in the game or its menu.
  - **What I expected:** tapping that line opens the chat box.
  - **Class, level and place:** human, level 1, Home Island
  - **Browser and device:** Chromium acting as an iPhone 13, on our own test server, game v0.7.434
- **On a phone held upright, bars and chat lie over buttons** · for Levi's Claude (L20) · Freddy (played by Claude), 2026-12-23
  - **What happened:** the health and mana bars cover most of the camera and view buttons and part of the build button. The chat lines cover the two rune buttons. The windows of the title screen stick out a few pixels on the right.
  - **What I expected:** every button in full view.
  - **Class, level and place:** human, level 1, Home Island
  - **Browser and device:** Chromium acting as an iPhone 13 (390 x 664), on our own test server, game v0.7.434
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
| Q15 | Freddy's new spells for the Ranger: Summon Arrows (10 arrows, level 11, 100 mana) and Summon Bolts (5 bolts, level 13, 140 mana). Add them? ([591](https://github.com/ChocwitMirk/ChocwitMirk/pull/591)) | needs CM |
| Q16 | Farmer John, Professor Nullius and Cipfried stand on the old mainland, where no ship goes. So seeds after sailing, tool upgrades, enchanting and blessings can't be reached, and strangers can only fight each other there. Move them to Lootalulu? And where may players fight? ([594](https://github.com/ChocwitMirk/ChocwitMirk/pull/594)) | needs CM |
| Q14 | Smaller questions: how many days the server keeps its log files (L18)? hide the name of a player using the Stealth rune (L16)? Fill 17 cave spawns that never appear, and make the Quara scout's ice spell work (L17)? Tougher sheep and bears as pets, and choosing which crop to plant (F14)? Experience for helpers without a party, and an easier way back for a wanted player who died (F13)? Armor or better weapons for sale on the starter islands (F1)? A crossbow that finds targets as far off as a bow (F16)? Mortis easier to reach (F12)? | needs CM |

## Pick-up notes

Notes on a job are in its row above, in its pull request, and in `server/handoff/`. For the questions:

- **Q1:** where the bank is and why raiders stop there is in [S69](server/handoff/S69.md).

## Finished

Newest first, one line each: the date, who did it, what changed, and the pull request. Details go in [CHANGELOG.md](CHANGELOG.md).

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
