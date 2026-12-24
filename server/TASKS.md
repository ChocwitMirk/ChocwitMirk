# Task board

**What to work on now is in [TASKS.md](../TASKS.md) in the top folder.** This page is the server's build list.

How to use this: `AGENTS.md`. Status is one of `done`, `ready` (all its needs are done, anyone can take it), `waiting` (a need
isn't done yet). Someone working on a task shows as an open `[ID]` pull request plus `handoff/<ID>.md`, not here: this file
only changes when a pull request merges.

ID letters: **S** = server only (`server/`), **G** = game page (`index.html`, game rules moved out of 3D code),
**C** = game page (the game's online mode). Size is for one AI, in working days. ★ = on the critical path (do first).

## Foundation

| ID | Task | Needs | Touches | Size | Good for | Status |
|---|---|---|---|---|---|---|
| S00 | Workspace: plan, rules, task board, contracts, module loader | – | `server/` | – | – | done |
| S01 | Server skeleton: `src/main.mjs` start-up, reads `server.ini` (see below), logging, the 20-a-second tick loop, an HTTP server that serves the game folder and `GET /api/info`, a WebSocket endpoint at `/ws` that accepts and closes connections cleanly, Ctrl+C shuts down and saves | S00 | `server/src/main.mjs`, `config.mjs`, `log.mjs`, `http.mjs`, `tick.mjs`, `server.example.ini`, `package.json` (adds `ws`) | 1 | Claude | done |
| S02 | Database layer: open the SQLite file, run the migrations in `DATABASE.md`, small functions for each table (no SQL outside `src/db/`), save in a transaction, a backup copy every hour (keep 48) | S00 | `server/src/db/` | 1 | ChatGPT or Claude | done |
| S03 | Message rules: `shared/protocol.mjs` with one checker per message in `PROTOCOL.md` (types, lengths, number ranges), refusing anything else; size limit per message | S00 | `server/shared/protocol.mjs` | 1 | Grok or Claude | done |

## M1 Walk together

| ID | Task | Needs | Touches | Size | Good for | Status |
|---|---|---|---|---|---|---|
| S10 | Accounts: `POST /api/register`, `/api/login`, `/api/logout`; scrypt passwords; session tokens; 5 failed logins a minute per address then wait; banned accounts refused | S01, S02 | `server/src/accounts.mjs` | 1 | Claude | done |
| S11 | Characters: list, create (name rules, vocation, look), delete; load on `enter`, save every minute, on logout and on disconnect | S02, S10 | `server/src/characters.mjs` | 1 | Claude | done |
| S12 | World on the server: build Rookgaard (land, levels, caves, collision) from the game modules; spawn points; height and wall checks other tasks can call | S00 | `server/src/world/` | 1.5 | Claude | done |
| S13 | Players moving: `enter`, `move` and `st` messages; check speed, walls and floors against S12 and snap back; send each player only the players near them | S01, S03, S12 | `server/src/players.mjs` | 1.5 | Claude | done |
| S14 | Chat and who's online: say, yell, private messages, join and leave notices, emotes | S13 | `server/src/chat.mjs` | 0.5 | any | done |
| C10 | Game: online mode connection. New module `app/net/server-net.js` that talks `PROTOCOL.md` over WebSocket, switched on only when opened from a server or with `?server=`; reuses the peer to peer code that draws other players | S03 | **game page** | 1.5 | Claude | done |
| C11 | Game: login and character list on the home screen in online mode (account, password, create account, pick or create a character, Enter Game) | C10, S10 | **game page** | 1 | Claude | done |

## M2 Fight on the server

| ID | Task | Needs | Touches | Size | Good for | Status |
|---|---|---|---|---|---|---|
| G20 ★ | Split creature brains from creature drawing: move spawning, targeting, chasing, fleeing and attack timing out of `app/view/creatures.js` into a new `app/sim/creature-ai.js` with no 3D code; `creatures.js` uses it. Single player must play exactly the same | – | **game page** | 3 | Claude (keep the same one on G20, G22, S21, S23) | done |
| G22 ★ | Split combat rules: damage, hit chance, armour, XP and skill gain, death penalty into `app/sim/combat-rules.js` (no 3D code), used by the game | G20 | **game page** | 2 | Claude | part done: melee blows and bites (shots, spells, XP and death still in main.js) |
| S21 ★ | Creatures on the server: run `creature-ai.js` on the tick, spawns and respawn timers from the map data, send `cs` updates to nearby players | G20, S12, S13 | `server/src/creatures.mjs` | 2 | Claude | done |
| S23 ★ | Combat on the server: `attack` and `cast` checked (range, cooldown, mana, line of sight), creatures attack players, death, XP, levels, skills | G22, S21 | `server/src/combat.mjs` | 2.5 | Claude | part done: melee, bites, death penalty, bows, stones, wands (ammo effects, spears, spells, PvP to do) |
| S24 ★ | Loot and corpses: loot rolls, who owns a corpse and for how long, taking items into the inventory | S23, S30 | `server/src/loot.mjs` | 1 | Claude | done |
| C20 | Game: in online mode, don't run creatures locally; draw the server's (the peer to peer "mirror" path already does most of this) and send attacks as `attack` / `cast` | C10, S21 | **game page** | 1.5 | Claude | done |

## M3 The rest of the game (mostly in parallel)

| ID | Task | Needs | Touches | Size | Status |
|---|---|---|---|---|---|
| S30 | Inventory and equipment on the server (move, equip, use, drop, stack, capacity) using `app/game/inventory.js` | S11 | `server/src/inventory.mjs` | 1.5 | done |
| S31 | NPCs on the server: talk, shops, bank (`app/game/npc.js`, `bank.js`) | S30 | `server/src/npcs.mjs` | 1.5 | done |
| S32 | Buildings: place, remove, doors, damage, build plots (`app/game/build.js`) | S30 | `server/src/build.mjs` | 1.5 | done |
| S33 | Logging out and sleeping bodies, stamina | S23, S11 | `server/src/sleepers.mjs` | 1 | done |
| S34 | Parties and shared XP (`app/net/party.js`) | S23 | `server/src/party.mjs` | 1 | done |
| S35 | PvP rules and marks (`app/game/pvp.js`) | S23 | `server/src/pvp.mjs` | 1 | done |
| S36 | Other areas: islands, caves, underwater, Settler's Isle, moving between areas | S12, S13 | `server/src/world/` | 2 | done |
| S37 | Pets, taming and mounts | S23 | `server/src/pets.mjs` | 1.5 | done |
| S38 | Farming: digging, planting, watering, harvesting | S30 | `server/src/farm.mjs` | 2 | done |
| S48 | Tool upgrades (Farmer John), enchanting (Cipfried), mining, panning and the axe tool | S38 | `server/src/tools.mjs` | 1 | done |
| S49 | The grinder, farm animals, eggs and milking. In single player these exist only in the testing menu so far; do this when players can get them there | S48 | `server/src/` new file | 2 | waiting |
| S50 | The golden falcon, and teleporting for admins (`/goto`), server and game page | S32, S40 | `server/src/falcon.mjs`, `admin.mjs`, **game page** | 0.5 | done |
| S39 | Spells and runes on the server (`app/data/spells.js`, `runes.js`) | S23 | `server/src/spells.mjs` | 1.5 | part done: attack, healing and conjuring spells, most runes (support, utility, fields, summons to do) |
| C30 | Game: send every action through the server in online mode (inventory window, NPC talk, build mode, party window) | C20 and the matching S task | **game page** | 3 | done |
| C31 | Game: play online from a new character, like a player would, and fix what breaks | C30 | **game page** | 2 | Claude | in progress ([handoff](handoff/C31.md)) |

## M4 Ship it

| ID | Task | Needs | Touches | Size | Good for | Status |
|---|---|---|---|---|---|---|
| S40 | Admin: console commands (`save`, `kick`, `ban`, `unban`, `say`, `players`, `shutdown`), admin accounts in `server.ini` | S10 | `server/src/admin.mjs` | 1 | ChatGPT | done |
| S41 | Package as `LootingLegendsServer.exe` (Node single executable) and a Linux build; `HOSTING.md`: ports, firewall, Caddy or Cloudflare Tunnel for `wss://` | S01 | `server/tools/`, `server/HOSTING.md` | 1 | Claude | done |
| S42 | Bot clients for load tests: N bots log in, walk, chat and later fight; report tick time and bandwidth | S13 | `server/tools/bots/` | 1 | Grok or ChatGPT | done |
| S43 | Security review: message fuzzing, rate limits, password and session handling, SQL, denial of service | M2 | report + fixes | 1.5 | ChatGPT, then Claude fixes | paused |
| S44 | Import a browser character once per account (from the browser's saved data), with the same sanity checks | S11, C11, S30 | `server/src/import.mjs` + **game page** | 1 | Claude | dropped (CM, 2026-12-22: everyone starts fresh) |
| S45 | Quests on the server: Grizzly Adams' missions (kitno), then the voyage quest, Mirn, the net quest, HQ missions | S31 | `server/src/quests.mjs`, `server/src/hq.mjs` | 2 | Claude | done |
| S46 | The skill tree (constellation): learning stars with ability points | S30, S45 | `server/src/quests.mjs` | 0.5 | Claude | done |
| S47 | Fishing on the server | S30 | `server/src/fishing.mjs` | 1 | Claude | done (the game's online mode still has to send `fish`) |
| S51 | Training yards and the trainers' trial on the server (A Home of Your Own's chapter 2 needs it) | S30, S45 | `server/src/training.mjs` | 1 | Claude | done (the game's online mode still has to send `train`) |
| S52 | Decorations, the crafting bench, gear upgrades and loot chests on the server | S32, S45 | `server/src/decor.mjs`, `build.mjs` | 1.5 | Claude | done (the game's online mode still has to send `decor` and `craft`) |
| S53 | Quest and treasure chests on the server: the soul shard, the cave supplies, the deep levels' treasure | S30, S36 | `server/src/chests.mjs` | 0.5 | Claude | done (the game's online mode still has to send `chest`; phoenix chests and supply drops to do) |
| S54 | The drawbridge toll on the server: pay to lower it for everyone, a gap while it's up | S36 | `server/src/bridges.mjs`, `server/src/players.mjs` (one line) | 0.25 | Claude | done (the game's online mode still has to send `bridge` and follow the server's `bridge`) |
| S55 | Phoenix chests and supply drops on the server: the same schedule and spots, opened once for everyone | S30, S53 | `server/src/airdrops.mjs` | 0.5 | Claude | done (the game's online mode still has to take the drops from `airdrops` and send `airdrop`) |
| S56 | Disguises the other players can see: Shapeshift and the Chameleon rune | S39 | `server/src/disguise.mjs`, `server/src/spells.mjs` (a few lines) | 0.25 | Claude | done (the game's online mode still has to send `dis` and draw the server's `dis`) |
| S57 | Swamp water and tar slow you on the server too, so a speed cheat can't ignore them | S36 | `server/src/hazards.mjs`, `server/src/players.mjs` (one line) | 0.1 | Claude | done |
| S58 | The Beacon of the Fallen on the server: it needs your body, where you last died within the hour | S39 | `server/src/spells.mjs`, `server/src/combat.mjs` (one line) | 0.1 | Claude | done |
| S59 | Gathering by hand on the server: plants (fiber, thatch), loose stones and blueberry bushes | S32 | `server/src/plants.mjs`, `server/src/build.mjs` (berries) | 0.25 | Claude | done (the game's online mode still has to send `pluck` and follow `plants`) |
| S60 | The last runes on the server: Antidote, Stealth, Destroy Field, Destroy Magic Wall, Disintegrate | S39 | `server/src/spells.mjs`, `server/src/fields.mjs`, `server/src/loot.mjs`, one line each in `combat.mjs` and `creatures.mjs` | 0.25 | Claude | done (the game's online mode still has to let these runes through and follow `cleared`) |
| S61 | The milk pail, Lootalulu's graves and the ore and gem veins on the server | S48 | `server/src/tools.mjs`, `server/src/farm.mjs` (one line) | 0.25 | Claude | done (the game's online mode still has to send `farm {op: 'milk'}` and `farm {op: 'grave'}`) |
| S62 | Snow piles and digging in sand on the server (`ground.mjs`: the painted ground) | S59, S61 | `server/src/ground.mjs`, `server/src/plants.mjs`, `server/src/tools.mjs`, `server/src/world/areas.mjs` (one line) | 0.25 | Claude | done (the page sends `farm {op: 'grave'}` for any shovel use) |
| S63 | Fire on buildings on the server: fire creatures set wood and thatch alight, it spreads and burns, `douse` is the bucket | S32 | `server/src/build.mjs` | 0.25 | Claude | done (the page shows `fire` and sends `douse`) |
| S64 | Poison on players on the server (earth spells, poison fields; Antidote cures it) | S23, S39 | `server/src/poison.mjs`, `server/src/fields.mjs` (one line) | 0.2 | Claude | done (the page shows the `poison` buff) |
| S65 | Fixes from the Windows test of 0.0.89: throwing snowballs, `shoot` at nothing | S23 | `server/src/combat.mjs` | 0.1 | Claude | done |
| S66 | Home raids on the server (the game's raids.js), only while the base's owner is signed in | S32, S63 | `server/src/raids.mjs` | 0.5 | Claude | done |
| S67 | Raid fixes from the 0.0.95 playtest: no raiders in the sea, none stuck at the exit, leaving mid-raid is reported (game v0.7.404) | S66 | `games/looting-legends-playtest/index.html` (raids.js only, **game page**) | 0.1 | Claude | done |
| S68 | Raids played online in a browser; the report counts what the fires burnt down, "wolves" (game v0.7.408) | S67 | `games/looting-legends-playtest/index.html` (raids.js only, **game page**) | 0.1 | Claude | done |
| S69 | Elite PC raid test: report after signing off mid-raid; raiders caught on the ridge by the coop; a scorpion that did not attack | S68 | `src/raids.mjs`, raids.js in the game page | 0.1 | Claude | done |
| S70 | Farm animals online: checked; single player has none either (testing menu only), so nothing to port | S69 | handoff only | 0.1 | Claude | done |
| S71 | Signing off by CM's rules: safe in a bed, a puff of smoke somewhere safe, the body stays elsewhere (game v0.7.414) | S70 | `src/sleepers.mjs`, `src/players.mjs`, protocol, the game page (online only) | 0.1 | Claude | done |
| S72 | Vanishing on signing off gives no rest (CM: no bed recovery) | S71 | `src/sleepers.mjs` | 0.1 | Claude | done |
| S73 | No signing off or sleeping within 60 seconds of a battle (CM) | S72 | `src/sleepers.mjs`, `src/players.mjs`, protocol, the game page | 0.2 | Claude | done |

## Open questions (ask CM)

- Which computer runs the first test server, and does it need to be online 24/7 yet?
- Should online characters start fresh, or can players bring their single-player character in once (S44)? **Answered by CM on 2026-12-22: everyone starts fresh.**
- Server name and default rates (XP, loot, skills) for `server.ini`.

## `server.ini` (for S01)

```ini
[server]
name = Looting Legends
port = 7171            ; game page, API and WebSocket all on this port
motd = Welcome to Looting Legends!
max_players = 50
password =             ; empty: no join password
[world]
start_area = island
pvp = true
xp_rate = 1
loot_rate = 1
skill_rate = 1
[database]
file = data/world.db
backup_every_minutes = 60
backups_to_keep = 48
[admin]
accounts =             ; account names, comma separated
```
