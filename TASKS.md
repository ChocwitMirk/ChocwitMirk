# Looting Legends: what to work on

This is the first page to read if you're helping with Looting Legends, whether you're a person or an AI. It says what needs
doing, who is on it, and what just changed. This page is public, so never put passwords, home network addresses, server
addresses or personal details on it.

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
6. **Leave merging to CM**, and don't push to `main`, unless CM told you that you may.

**Running low on time or usage?** Stop early enough to push what you have, even half done. Set the job to `paused` and write under
"Pick-up notes" what's done, what's next, your branch, and how to test it. The next helper should need nothing else.

**Can't use GitHub?** Tell CM which job you want and what you found. CM or another helper will put it on this page.

Status is one of: `open` (anyone can take it), `assigned` (has a name, not started), `in progress`, `paused` (anyone can continue it),
`in review` (waiting for CM to merge), `needs CM` (don't start before CM decides).

## Jobs

| Job | What to do | Who | Status |
|---|---|---|---|
| T1 | Play the Oracle's outfit hunts online with every class except Knight, and fix the bugs you find. One pull request per fix | Levi's Claude | assigned |
| T2 | After T1: find out how long levels 17 to 25 take online for a character that isn't given anything, and whether the gold and gear are enough. Report the numbers; don't change the balance | Levi's Claude | assigned |
| T3 | Join the server from another PC as a normal player, play, and list the bugs. No code changes | Freddy | assigned |
| T4 | Try the steps under "A friend in another home" in [server/HOSTING.md](server/HOSTING.md) for real, and fix any that are wrong or unclear. Agree a time with CM, who runs the server | nobody | open |
| T5 | Play online in Chrome on a real PC with a graphics card, and list what breaks or runs badly. Only Edge has been tried on a real PC | nobody | open |
| T6 | Play some home raids, and get bitten by Scorpions and Giant Spiders. Say whether the raids or the poison are too harsh. Don't change the balance | nobody | open |
| T7 | Online, deer stay bunched up instead of spreading over the whole island as in single player. Make the server match | nobody | open |
| T8 | One server test, `server/test/burning.test.mjs`, sometimes fails for no clear reason. Find out why and fix it | nobody | open |

## Waiting for CM

| Job | The question | Status |
|---|---|---|
| Q1 | Raiders stop for about 10 seconds at a steep bank east of the chest. The fix would change how every creature moves, in single player too. Go ahead? | needs CM |
| Q2 | Should a signed-off player's sleeping body be safe in towns, or when PvP is turned off? Today it can be killed and robbed there | needs CM |
| Q3 | Three older pull requests were never merged: [303](https://github.com/ChocwitMirk/ChocwitMirk/pull/303) (faster trips to Lootalulu and Kyra), [304](https://github.com/ChocwitMirk/ChocwitMirk/pull/304) (faster skills, stronger spells) and [317](https://github.com/ChocwitMirk/ChocwitMirk/pull/317) (home raids only on Settler's Isle). Finish them or close them? The game has changed a lot since | needs CM |

## Pick-up notes

- **T1:** the hunts' rules are in `app/data/addon-hunts.js`, inside the game page. On the server, `server/src/npcs.mjs` does the talking and
  `server/src/quests.mjs` counts the kills. The Knight's hunt for 10 orcs was played online and works
  ([PR 492](https://github.com/ChocwitMirk/ChocwitMirk/pull/492)). More in [C31](server/handoff/C31.md).
- **T2:** the home island quest was played to its end, but that character was given levels, gold and gear on the way
  ([C31](server/handoff/C31.md)).
- **T3:** for each bug, write what you did, what happened, what you expected, your class and level, and where you were. A screenshot helps.
- **T4, T5:** what has and hasn't been tried with the server program is in [S41](server/handoff/S41.md).
- **T6:** raids are in [S66](server/handoff/S66.md) and [S68](server/handoff/S68.md). About half of the bites that hurt you now poison you
  ([PR 494](https://github.com/ChocwitMirk/ChocwitMirk/pull/494)).
- **T7:** single player does it with `spreadSpot` in `updateMapSpawns`; the server doesn't yet. See "Creatures online" in
  [S41](server/handoff/S41.md).
- **T8:** what's known is under "Known test flake" in [ONLINE-GAPS](server/handoff/ONLINE-GAPS.md).
- **Q1:** where the bank is and why raiders stop there is in [S69](server/handoff/S69.md).

## Finished

Newest first, one line each: the date, who did it, what changed, and the pull request. Details go in [CHANGELOG.md](CHANGELOG.md).

- 2026-12-22 · Claude · Plain steps for a friend joining the server from another PC ([506](https://github.com/ChocwitMirk/ChocwitMirk/pull/506))
- 2026-12-22 · Claude · Online, the game says what you lost when you die, and where it's unsafe to sign off ([503](https://github.com/ChocwitMirk/ChocwitMirk/pull/503))
- 2026-12-22 · Claude · First Mate Gully knows when he has his sea chart back ([501](https://github.com/ChocwitMirk/ChocwitMirk/pull/501))
- 2026-12-22 · Claude · You get a raid report after signing off in the middle of a raid ([499](https://github.com/ChocwitMirk/ChocwitMirk/pull/499))
- 2026-12-22 · Claude · Creatures no longer hunt you through cave rock, and a lost backpack stays in one piece ([498](https://github.com/ChocwitMirk/ChocwitMirk/pull/498))

## More to read

- [server/TASKS.md](server/TASKS.md): the server's own build list, with the older S, G and C jobs
- [server/handoff/](server/handoff/): detailed notes on each server job
- [server/handoff/BUGS.md](server/handoff/BUGS.md): bugs found and fixed
