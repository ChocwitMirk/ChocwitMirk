# Looting Legends dedicated server: the plan

Owner: CM. Started 2026-12-22. Read `AGENTS.md` first if you're going to work on this.

## Goal

A server program (`LootingLegendsServer.exe`, also runs on Linux) that runs the whole world with no screen, like an ARK
or Tibia server. It runs the creatures, decides every hit, death and loot, and keeps accounts and characters in an SQL
database. Players can't cheat by editing their browser, because the server is the judge of what happened.

## What stays the same

- **The live game keeps working.** The site at `games/looting-legends-playtest/` stays playable in single player and
  peer to peer exactly as now, and keeps getting its usual changes. All server code lives in this `server/` folder.
- **Online mode only switches on when the game is opened from a server** (or with `?server=<address>`). Without that the
  game page behaves as it does today.
- **One copy of the rules.** The server doesn't get its own copy of the game's rules. It loads the game's modules straight
  out of the game page (`shared/game-modules.mjs`), so a gameplay change made in the game is a change to the server too,
  after a server restart. 105 of the page's 129 modules already load with no screen, including items, monsters, maps,
  collision, inventory, bank, zones, NPCs, parties and PvP. The ones that don't are mostly 3D drawing.

## How it fits together

```
 Browser game (index.html, online mode)                 LootingLegendsServer
 ┌───────────────────────────────┐   WebSocket   ┌────────────────────────────────────┐
 │ draws the world, plays sounds │ ◄───────────► │ tick loop (20 a second)             │
 │ sends what the player wants:  │   JSON msgs   │  · players: movement checked        │
 │   move, attack, cast, use,    │  (PROTOCOL)   │  · creatures: spawns, AI            │
 │   buy, build, chat            │               │  · combat, loot, XP, death          │
 │ shows what the server says    │               │  · NPCs, bank, buildings, parties   │
 └───────────────────────────────┘               │ game rules = modules loaded from    │
                                                 │   the game page (one copy)          │
                                                 │ SQLite database (DATABASE.md)       │
                                                 │  accounts, characters, world        │
                                                 └────────────────────────────────────┘
```

Key decisions (change them only by editing this file in a pull request the person approves):

| Decision | Choice | Why |
|---|---|---|
| Language | Plain JavaScript (ES modules) on Node 22.13+ | Same language as the game, so the code is shared |
| Database | SQLite through Node's built-in `node:sqlite`, plain SQL | One file, nothing to install, packs into an .exe. The SQL is kept simple so it can move to MySQL later, like Tibia OT servers |
| Network | WebSocket (`ws` package), JSON messages | Works from browsers; the game's peer to peer messages already look like this |
| Tick | 20 a second for the world, player updates sent 15 a second, creatures 10 a second | Matches today's multiplayer rates |
| Movement | Client sends its position; the server checks speed, walls and floors and snaps it back if wrong | Feels as smooth as now. Full server-side movement can come later |
| Everything else | Client sends what the player *wants* (attack this, buy that); the server decides | That's what stops cheating |
| Passwords | `scrypt` from Node's `crypto`, with a salt | Built in, strong |
| Secure connection | The server serves the game itself over http for home/LAN use. For the public site, put it behind Caddy or a Cloudflare Tunnel for `wss://` | Browsers block a secure page from talking to an insecure server |

## Milestones

| Milestone | What you can do | 
|---|---|
| **M1 Walk together** | Run the server, open it in a browser, create an account and a character, log in, walk around Rookgaard with friends, chat. Characters are saved in the database. |
| **M2 Fight on the server** | Creatures spawn and think on the server. Attacks, damage, deaths, XP, levels and loot are decided by the server. First real secure playtest in Rookgaard. |
| **M3 The rest of the game** | Inventory, NPC shops and bank, buildings, sleeping bodies, parties, PvP, spells, other islands and caves, pets and mounts, farming. |
| **M4 Ship it** | Admin commands, packaged .exe, hosting guide, load test with bots, security review, importing existing browser characters. |

## Timeline with the team (5 Claude apps, ChatGPT, Grok, and people)

Working days, assuming CM (or someone) reviews and merges pull requests at least once a day.

```
Day:            1   2   3   4   5   6   7   8   9  10  11  12  13  14  15  16  17  18  19  20  ...  25
Foundation      S01 S02 S03
M1 lanes            S10 S11 S12 S13 S14  C10 C11 ───────► M1 (about day 6)
Critical path   G20 ─────────► G22 ─────► S21 ──────► S23 ──────► S24 ─► M2 (about day 15)
M3 lanes                                                S30..S39 in parallel ──────────────► M3 (about day 22)
M4 lanes                    S40 S41 S42 ─────────────────────────────── S43 S44 ─────────► M4 (about day 25)
```

- **Must happen in order (the critical path):** splitting creature brains out of the 3D code (G20), then combat rules (G22),
  then creatures on the server (S21), then combat on the server (S23), then loot (S24). Each needs the one before. This chain
  is about 10 to 12 working days no matter how many AIs we have, and it sets the date for M2.
- **Can run at the same time:** everything else. Foundation and M1 tasks touch only `server/`, so 4 or 5 AIs can work at
  once from day 1 while one Claude takes the critical path. M3 tasks are mostly independent of each other.
- **Realistic dates:** M1 in about a week, M2 (secure fighting in Rookgaard) in about 3 weeks, most of the game (M3) and a
  packaged server (M4) in about 5 weeks.
- **What slows it down:** pull requests waiting for review; other threads changing `index.html` at the same time as the game
  page tasks; usage limits (handoff notes keep that from losing work); and the long tail of game systems added every day,
  which each need server support too.

### Who should take what

- **Claude apps:** anything that touches the repository directly, and all **game page** tasks. Keep one Claude on the
  critical path the whole time, so it builds up knowledge of the creature and combat code.
- **ChatGPT and Grok:** self-contained server tasks written to a contract: the database layer (S02), message checking (S03),
  admin commands (S40), bot clients (S42), security review (S43). A person pastes the inputs and commits the files
  (see the end of `AGENTS.md`), and a Claude reviews the pull request.
- **People:** review and merge, playtests at each milestone, and deciding questions marked "ask CM" in `TASKS.md`.

## Keeping game changes a single edit

Once the server is running, a gameplay rule (damage, loot, spawns, creature behaviour) should live in a module the game and
server both load, under `app/sim/` or `app/data/`, never inside a 3D drawing module. Then a change is one edit to the game page
plus a server restart. Visual changes (models, effects, buildings' looks) stay game-only, as now.
