# Looting Legends: what to work on

This is the first page to read if you're helping with Looting Legends, whether you're a person or an AI. It says what needs
doing, who is on it, and what just changed. This page is public, so never put passwords, home network addresses, server
addresses or personal details on it.

## Updates for helpers

Newest first. Read the ones with your name each time you start.

**2026-12-23, 2:30 PM Eastern · for Levi's Claude and Freddy** · You both finished everything on your lists. New jobs are up, so please carry on.

- **Levi's Claude:** L12 to L18 (577, 579, 583, 585 to 588) are being tested and merged now. **Next is L19.** If they aren't in `main` yet, branch from
  `levi/L18-review`.
- **Freddy:** F1 and F11 to F16 are merged, and every report has an owner. **Next is F17**, which needs L12 to L18: if they aren't in `main` yet, start with F18.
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
| L12 to L18 | Finished, being tested and merged | done |
| L19 | Four of Freddy's bugs, the first one is serious: a new Ranger never gets the 100 starting arrows online (F1); a private message without its colon is said out loud to everyone (F13); a crop that grows back can never be removed (F14); and your own mount or an arrow on the ground takes the button from the animal you want to feed (F14). Details under [Bugs reported by testers](#bugs-reported-by-testers) | next |
| L20 | Touch: make the game playable on a phone and a tablet. Freddy's F15 found no way to loot, talk, open or chat. The prompt itself should be the button, the chat line should open the chat, and no bar may cover a button, upright or sideways. Then play from a new account to level 3 with touch only. Mouse, keyboard and controller must stay as they are | assigned |
| L21 | Every quest online against single player: the Captain's first jobs, all six of Grizzly's missions, the add-on hunts, the trainers' trial and A Home of Your Own from start to end. Each step, reward, message and log line, also after signing out halfway and after changing class halfway | assigned |
| L22 | Building and raids online against single player: every building piece, decoration, chest, trap and crafting recipe; breaking, repairing and decay; and what raiders do to each kind of wall. Also two players building on one base | assigned |
| L23 | Every way into the other maps: do what `reach.test.mjs` does for Lootalulu and Kyra also for the Home Island, the old mainland, Settler's Isle and the sea floor, and fix what can't be reached or drops you under the map | assigned |
| L24 | How smoothly the game page runs: measure time per frame, draw calls and memory in every town, in a raid, and with 20 players and 40 creatures in view, on a new page and after an hour. Fix the slowest spots without making the game look different. Write the numbers before and after | assigned |
| L25 | A server that dies badly: stop it by force in the middle of a trade, a death, a raid, building, a class change and a save, many times over, and start it again. Nothing may be lost, doubled or damaged, and players must get back in by themselves | assigned |
| L26 | Your own review of the page's online part (`ServerNet` and everything under `if (ONLINE)`): dead code, things done twice, and differences from single player nobody has noticed yet | assigned |

### Freddy: play the game from start to end

**The goal:** find out what a real player runs into, one area at a time. No code changes.

**For every job:** play like a player who has never seen the game, and try odd things too. Use your own test server, unless the job says CM's server.
Don't give your character anything unless the job says you may, and say so when you did. **It's done when** you've tried everything the job
names and written two things: a line for each bug under [Bugs reported by testers](#bugs-reported-by-testers), and a short report in
`server/handoff/<job>.md` with what you did, what worked, what you couldn't try, and how it felt (too hard, too easy, slow, confusing). One pull
request holds both. If nothing went wrong, the report alone is enough.

| Job | What to play | Status |
|---|---|---|
| F17 | Check L12 to L18 as a player: walk through every door, gate and stair in the dwarven city, the mine, Venore, Carlin and Kyra; sign out and in and see that missions, map and calling card stay; watch a second player fight, block, ride and die; and watch big creatures walk and cast | next |
| F18 | The road from level 8 to 20, played for real with one class and given nothing: where a player goes, what they earn and spend, how often they die, and where they get stuck or bored. Say which class you chose and why. Do it again with a second class if you have time | assigned |
| F19 | Every quest from start to end as a player who only knows what the game says: the Captain, Grizzly, the add-on hunts, the trainers' trial and A Home of Your Own. Write down each spot where you didn't know what to do or where to go | assigned |
| F20 | A base of your own: build one a level 20 player could afford, then stand raids at level 20, 30 and 40 (you may give levels, not materials). Which walls hold, which traps are worth it, what does a raid cost you, and is it fun? | assigned |
| F21 | How it looks: walk through every town and wild area by day and night and take pictures of anything floating, sunk in the ground, flickering, stuck in something else, too dark, or missing its picture. Give the place's coordinates for each | assigned |
| F22 | Everything that can be read: talk to every person about every word they know, and read the item texts, spell texts, menus, help lines and messages. List spelling mistakes, text that's wrong or out of date, and words a new player won't understand | assigned |
| F23 | The first ten minutes: start over five times as a different kind of player (never played such a game, only fights, only builds, ignores all text, plays with a friend). What confuses each one, and what would make them stop? | assigned |
| F24 | Try to break it, on your own server only: do things in the wrong order, use two pages with one account, trade and drop while dying, fill every bag and chest, use items while riding, swimming and falling, and leave in the middle of everything. Look above all for lost or doubled items | assigned |
| F1 | On CM's server: level 1 to 8 as a human without being given anything. The rest of F1 is done. Only do this when CM gives you the address | assigned |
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
- **A crop that grows back can never be removed** · for Levi's Claude (L19) · Freddy (played by Claude), 2026-12-23
  - **What I did:** planted peas, harvested them, and used the pick on the plot to plant something else.
  - **What happened:** "Something is growing there. Harvest it first." I had just harvested it, and peas start growing again at once, so the plot is peas for good. The same goes for strawberry, cucumber, tomato, corncob, blueberry and grapes.
  - **Why:** `harvest` leaves the crop on the plot when it has `regrow`, and `clear` refuses any plot with a crop (`act()` in `app/game/crops-core.js`).
  - **What I expected:** the pick digs the plant up, perhaps after asking.
  - **Class, level and place:** Knight, level 40, Settler's Isle
  - **Browser and device:** Chromium on Linux, on our own test server, game v0.7.434
- **Your mount or an arrow on the ground gets the button instead of feeding a worn-out animal** · for Levi's Claude (L19) · Freddy (played by Claude), 2026-12-23
  - **What I did:** wore a bear down and pressed E to feed it, once with my black sheep next to me and once with arrows lying around.
  - **What happened:** the button said "Ride Black sheep" or "Take arrow". A worn-out animal only keeps still for 9 seconds, so the chance was gone.
  - **Why (the mount):** `mountContext()` looks for your own mount before it looks for an animal to feed.
  - **What I expected:** the worn-out animal in front of me comes first. A Ranger always has arrows lying around it.
  - **Class, level and place:** Knight, level 40, Settler's Isle
  - **Browser and device:** Chromium on Linux, on our own test server, game v0.7.434
- **A private message without its colon is said out loud** · for Levi's Claude (L19) · Freddy (played by Claude), 2026-12-23
  - **What I did:** typed `/w Newbie Nell psst`, and also `/tell Newbie Nell hi`.
  - **What happened:** everyone nearby read the whole line, `/w` and all. Only `/w Newbie Nell: psst`, with a colon after the name, is private, and I found nothing in the game that says so.
  - **What I expected:** a message to me such as "Write it as /w Name: message", and nothing said out loud. The same for any other line that starts with `/` and isn't a command.
  - **Class, level and place:** Knight, level 20, Settler's Isle
  - **Browser and device:** Chromium on Linux, on our own test server, game v0.7.434
- **Feels: the Ranger is far weaker than the other classes** · Q11, needs CM · Freddy (played by Claude), 2026-12-23
  - What I did: fought the same creatures with all four classes at level 8, 20 and 40, and shot at a Bear that stood still.
  - What happened: at level 8 an orc takes the Ranger about 20 seconds and 90 of 135 health. The others need 4 to 6 seconds and lose 8 to 27. More than
    half of his shots miss there. At level 40 a bow with plain arrows does 27 damage a second. A bright sword does 195, a wand of inferno 112, a
    hailstorm rod 80, and a Knight's bare hands 28.
  - What I expected: less than a Knight, since he fights from afar, but not a seventh. Shots you aim yourself never miss, which helps a good player.
  - Class, level and place: Ranger, level 8, 20 and 40, Settler's Isle. The numbers are in `server/handoff/F11.md`
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.434. A script did the fighting.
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
- **A new Ranger has a bow but no arrows, and can't get any** · for Levi's Claude (L19) · Freddy (played by Claude), 2026-12-23
  - What I did: reached level 8 as a human who was given nothing, became a Ranger at the Oracle, and shot the bow.
  - What happened: nothing is shot. The game says "You have no arrows. Grizzly Adams sells them." The first time it also says "You can't collect things
    this way on this server yet." The 100 arrows a first bow should come with never arrive, also not after getting Captain Seahorse's bag. Grizzly is on
    Kyra, nobody on the starter islands sells arrows, and the human's gold stays behind. So a new Ranger only has fists.
  - Why: the page's `loadedAmmo` (about line 59973) hands out the 100 arrows itself with `inv.give`, which always says no online. It then stops before
    it tells the server about the shot, so the server's own gift in `combat.mjs` (about line 417) is never reached. A first crossbow has the same code.
  - What I expected: 100 arrows with the first shot, as in single player.
  - Class, level and place: Ranger, level 8, Home Island
  - Browser and device: headless Chromium on Linux, on our own test server, game v0.7.434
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
- Freddy's nine reports in [513](https://github.com/ChocwitMirk/ChocwitMirk/pull/513), up to 2026-12-23, are all fixed
  ([519](https://github.com/ChocwitMirk/ChocwitMirk/pull/519) and [527](https://github.com/ChocwitMirk/ChocwitMirk/pull/527)).

## Waiting for CM

| Job | The question | Status |
|---|---|---|
| Q1 | Raiders stop for about 10 seconds at a steep bank east of the chest. The fix would change how every creature moves, in single player too. Go ahead? | needs CM |
| Q3 | Three older pull requests were never merged: [303](https://github.com/ChocwitMirk/ChocwitMirk/pull/303) (faster trips to Lootalulu and Kyra), [304](https://github.com/ChocwitMirk/ChocwitMirk/pull/304) (faster skills, stronger spells) and [317](https://github.com/ChocwitMirk/ChocwitMirk/pull/317) (home raids only on Settler's Isle). Finish them or close them? The game has changed a lot since | needs CM |
| Q5 | Mana potions and arrows eat nearly all of a mage's or Ranger's gold. Make them cheaper? (numbers in [T2](server/handoff/T2.md)) The new gear shops ([548](https://github.com/ChocwitMirk/ChocwitMirk/pull/548)) sell arrows at the usual price and buy found gear, which helps | needs CM |
| Q11 | The Ranger is far weaker than the other classes: at level 40 a bow does 27 damage a second, a Knight's sword 195 and a wand 112. Make the bow stronger? ([F11](server/handoff/F11.md)) | needs CM |
| Q12 | Smaller balance questions from F11: Eternal Winter comes at level 35 but can't be cast before 41, and clubs do less than half of what swords do | needs CM |
| Q13 | Kyra's other 36 houses are locked and empty inside. Open them too? ([577](https://github.com/ChocwitMirk/ChocwitMirk/pull/577)) | needs CM |
| Q14 | Smaller questions: hide the name of a player using the Stealth rune (L16)? Fill 17 cave spawns that never appear, and make the Quara scout's ice spell work (L17)? Tougher sheep and bears as pets, and choosing which crop to plant (F14)? Experience for helpers without a party, and an easier way back for a wanted player who died (F13)? Armor or better weapons for sale on the starter islands (F1)? A crossbow that finds targets as far off as a bow (F16)? Mortis easier to reach (F12)? | needs CM |

## Pick-up notes

Notes on a job are in its row above, in its pull request, and in `server/handoff/`. For the questions:

- **Q1:** where the bank is and why raiders stop there is in [S69](server/handoff/S69.md).

## Finished

Newest first, one line each: the date, who did it, what changed, and the pull request. Details go in [CHANGELOG.md](CHANGELOG.md).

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
