# Protocol: how the game and the server talk

Version 1 (draft). This is a contract: build to it exactly, and change it only in a pull request that says so at the top.
Bump `PROTOCOL_VERSION` when a change would break an older game page or server.

## HTTP (port from `server.ini`, default 7171)

All bodies are JSON. Errors are `{ "error": "<code>", "message": "<words for the player>" }` with a 4xx status.

| Request | Body | Answer |
|---|---|---|
| `GET /api/info` | – | `{ name, motd, version, protocol: 1, players, maxPlayers, passwordRequired, steam? }`. `steam`: this server has a sign-in through Steam, and the address it works at |
| `POST /api/register` | `{ account, password, email?, serverPassword?, once? }` | `{ ok: true }`. Account: 3 to 20 letters, digits or `_`. Password: 8 to 72 characters |
| `POST /api/login` | `{ account, password, serverPassword? }` | `{ token, characters: [CharacterSummary] }`. Token lasts 24 hours |
| `POST /api/password` | bearer token, `{ password, newPassword }` | `{ token }`: a new one. Every other login of the account ends, and whoever is playing on it is signed out |
| `POST /api/logout` | header `Authorization: Bearer <token>` | `{ ok: true }` |
| `GET /api/characters` | bearer token | `{ characters: [CharacterSummary] }` |
| `POST /api/characters` | bearer token, `{ name, look, once? }` | `{ character: CharacterSummary }`. Name: 3 to 20 letters and single spaces, unique. Everyone starts as a level 1 human (vocation `none`); the Oracle gives a class from level 8 (`class` below). At most 10 per account (`full`) |
| `DELETE /api/characters/:id` | bearer token, `{ password }` or `{ proof }` | `{ ok: true }`. Refused with `in_use` while the character is in the world |
| `POST /api/steam/start` | `{ serverPassword? }`, or bearer token and `{ confirm: true }` | `{ url }`: send the browser there, the whole page. Sets a cookie. `steam_address`: the page is open at another address than Steam sends people back to |
| `GET /api/steam/back` | from Steam | 303 to `/#steam`, always. The page then asks `finish` what came of it |
| `POST /api/steam/finish` | the cookie, and `{}`, `{ account }` or `{ account, password }` | as `/api/login`. With `account` (its name) and `hasPassword`. Or `{ new: true }`: this Steam account has none here yet. Ask again within the ten minutes, with a name to make one, or with the name and password of the one to link. After `confirm`: `{ proof }` |
| `GET /api/steam` | bearer token | `{ linked, hasPassword }` |
| `POST /api/steam/unlink` | bearer token, `{ password }` | `{ ok: true }`. `steam_only`: the account has no password, so it needs one first |
| `GET /` and game files | – | the game folder (`games/looting-legends-playtest/`), so players can open the server's address in a browser |

`CharacterSummary` = `{ id, name, vocation, level, area, lastSeen }`.

Sign in through Steam (M53, only when `/api/info` has `steam`): an account made that way has no password. What asks for one (deleting a character, `/api/password`)
takes a `proof` instead: start with `{ confirm: true }`, go to Steam, and `finish` gives it. It is good once, for five minutes, for that account only.
More errors: `steam_no` (not a right answer), `steam_cancelled`, `steam_expired`, `steam_down` (Steam can't be reached), `steam_other`, `steam_linked`.

`serverPassword` is the server's join password, needed for both when `/api/info` says `passwordRequired: true`.

Error codes: `bad_request`, `bad_login`, `bad_token` (log in again), `bad_server_password`, `too_many_tries` (wait and try again),
`banned`, `name_taken`, `full`, `in_use`, `in_fight`, `server_error`. The `message` is ready to show to the player.

One address may ask the API 300 times in 10 seconds and have 400 requests answered at the same time; more get `too_many_tries` with status 429
(`WEB_LIMITS` in `src/http.mjs`). A server that starts with a new join password ends every login, so everybody gives it once.

While somebody from outside the server's home plays, files are sent no faster than the upload takes them (`src/pace.mjs`), so the messages
below hardly wait behind them. The server measures that with WebSocket pings, up to ten a second to each player as long as files go out.

## WebSocket (`/ws` on the same port)

- Text frames, each one JSON object `{ "t": "<type>", ... }`. Unknown types and bad fields are refused: the server drops the
  message, and closes the connection after 20 bad messages in a minute.
- `shared/protocol.mjs` holds these rules as code. A message must have exactly the fields listed here: an extra one is refused too.
- Client to server messages: at most 4 KB each (1 KB for all but `look`, `fx`, `chat` and `npc`), at most 60 a second.
- Positions are in metres as the game uses them (`x`, `y`, `z`, `yaw` in radians), rounded to 2 decimals.
- Ids: players by character id (number); creatures by `nid` (number the server gives out); items by the game's item ids.

### Connecting

| Direction | `t` | Fields | Meaning |
|---|---|---|---|
| client → server | `enter` | `token`, `characterId`, `protocol: 1`, `gameVersion` | Log this character into the world (first message, within 10 seconds) |
| server → client | `welcome` | `you` (character id), `character` (full saved character, see `DATABASE.md` `characters.data`), `area`, `pos {x,y,z,yaw}`, `time` (the world's clock, in seconds: the time of day and the rain come from it, so they're the same for everyone), `players: [PlayerLook]`, `pvpOff?` (true when server.ini has `pvp = false`) | You're in |
| server → client | `refuse` | `code`, `message`, `playing?` | Couldn't enter (`bad_token`, `in_use`, `in_fight`, `banned`, `full`, `old_version`, `server_error`); the server then closes. `playing` with `in_use`: the page that plays this account still answers, so it's another window or device and no lost connection. `old_version`: another `protocol`, or a page that this server sent to the browser with another `gameVersion` than the page it has now (it stayed open during an update). A page from elsewhere (`?server=`) gets in, with a `sys` line about the versions |
| both | `ping` / `pong` | `n` | Every 5 seconds; no message for 30 seconds closes the connection. In the first 2 minutes after entering it is 90 seconds, as long as the browser answers the server's WebSocket pings |
| client → server | `bye` | – | Logging out (the server saves, then closes). Within 60 seconds of a battle it answers `battle` with `stay` instead, and you stay. Closing the connection within 60 seconds of a fight with a player, where players may fight, leaves you standing in the world for the rest of them; `enter` with the same character puts you back into it, with another one of the account it is refused (`in_fight`) |
| server → client | `kick` | `message` | Removed by an admin or the server stopping |

### Players

| Direction | `t` | Fields | Meaning |
|---|---|---|---|
| client → server | `move` | `seq`, `x`, `y`, `z`, `yaw`, `vx`, `vz`, `anim`, `area`, `at?` (my game's clock when I was there, in ms, 0 to 99999 and over again) | Where I am now (up to 15 a second) |
| server → client | `fix` | `seq`, `x`, `y`, `z` | That move wasn't allowed: you're here |
| server → client | `st` | `p: [[id, x, y, z, yaw, anim, at?], ...]` | Nearby players (15 a second). `at` is the one from their last `move`: moves bunch up on a slow connection, and with it they can be drawn walking evenly |
| server → client | `join` | `PlayerLook` | A player came near or logged in |
| server → client | `leave` | `id`, `puff?` | A player went away or logged out. `puff`: they signed off somewhere safe, not in a bed, and vanish in a puff of smoke |
| client → server | `look` | `look` | I changed outfit, hair or colours (checked against what the character owns) |
| client → server | `travel` | `to` (area) | Take me to another area: the ship here, a dive, or back up from under the sea |
| server → client | `area` | `area`, `pos {x,y,z,yaw}`, `players: [PlayerLook]` | You're in another area now, here |
| client → server | `falcon` | (none) | I use my golden falcon: fly me to my newest bed, or home. A refusal comes as a `sys` warning |
| server → client | `falcon` | `to` (the place's name) | The falcon takes you there; `area` (or `fix`, in the same area) comes right after |
| server → client | `stay` | `to`, `message` | That `travel` can't happen; the message is ready to show |

- `anim` is a short text of at most 120 printable ASCII characters. The game packs speed, jumping, death and the current move
  into it; the server passes it on unchanged and never trusts it.
- `st` rows are always players in your own area. It never includes yourself.
- The first `move` after `welcome` may differ from the welcome `pos` by up to 1.5 m (the game steps you out of walls).
- Moving between areas: send `travel` when the sailing or diving screen starts, and load the map meanwhile. The answer is `area`
  or `stay`. On `area`, forget every player and creature you knew (new `cspawn` lines follow), and send `move` with the new
  `area` once your map is ready. The server can also send `area` by itself (an admin's teleport, waking up after a death).
  Moves for an area you're no longer in are dropped without a `fix`. A `move` for a new area without `travel` counts as one.
- Everything inside one area needs no message of its own: after a hole, ladder, stairs, door or boat, send the `move` where you
  come out. The server knows where they all are. On a riding turtle or in a mine cart, keep sending `move`.
- `area` is one of `island` (Home Island and Hunting Island), `lootalulu`, `newisland` (Kyra), `homestead` (Settler's Isle),
  `underwater` and `rookgaard`.
- When a player near you changes `look`, you get another `join` with the same id: treat it as an update.

`PlayerLook` = `{ id, name, vocation, level, look, x, y, z, yaw, eyes? }` (`eyes`: `white` or `red` after attacking or murdering a player). `look` = `{ height, build, skin, hair { style, color, beard },
worn { shirt, pants, shoes }, wear, outfit, dress?, gear { w, s, p, h } }`: the fields the peer to peer `hello` sends today, plus `outfit`
(`none` or the class) and `dress` = `{ style, hat, addons: [id], colors { head, head2, ... } }`, how that outfit is worn (only
add-ons earned from the Oracle pass; a `look` without `dress` leaves it as it was). The server fills in `gear` (weapon, shield and pack item ids, and `h` for the helmet of the deep, else null) and ignores it from the client. Mounts come
with pets (S37). Only one character per account can be in the world at a time (`in_use`).

### Creatures (M2)

| Direction | `t` | Fields | Meaning |
|---|---|---|---|
| server → client | `cs` | `c: [[nid, x, y, z, yaw, anim, hpPct], ...]`, `at` (the server's clock in ms, starting over at 100,000) | Nearby creatures that moved or changed (10 a second; 5 beyond 45 m), and once more when they stop. One that isn't in it is as you last heard |
| server → client | `cspawn` | `nid`, `kind` (monster name from `app/data/monsters.js`), `x`, `y`, `z`, `name?`, `level?` | A creature appeared. `kind` `Sleeping knight` (and so on for each class) is the body of a player who logged out in the wild, and `name` is whose, `level` the level they fell asleep with (L189) |
| server → client | `cdoes` | `nid`, `say?`, `heal?` | It says something from its monster file (to players within 25 m), or healed itself by `heal` hit points (within 45 m) |
| server → client | `cgone` | `nid`, `dead` (bool), `corpse?` | A creature died or left |
| server → client | `cpoly` | `nid`, `secs` | This creature looks like a chicken for `secs` more seconds (Polymorph). Sent to everyone near, again when the rune is used on it again, and to who comes near later. `secs` 0: it is itself again |
| server → client | `cstun` | `nid`, `secs`, `worn?` | This creature is stunned for `secs` more seconds: stars round its head. `worn`: it is a wolf or bear that is worn out, so you can feed it (`pet` `feed`). Sent like `cpoly` |

### Pets and mounts (M3)

| Direction | `t` | Fields | Meaning |
|---|---|---|---|
| client → server | `pet` | `op` (`catch`, `feed`, `ride`, `off`, `shard`, `free`, `order`), `nid?`, `item?`, `order?`, `nids?`, `val?`, `foe?`, `x?`, `y?`, `z?` | Do this with a creature or my pets |
| server → client | `pet` | `nid`, `owner` (player id), `id` (the pet's own), `name`, `level`, `ride` (bool), `foe?`, `summon?` | This creature is that player's pet, and whether they're riding it. `foe` (L63): the `nid` of the creature it's fighting, sent by itself or on your order. `summon` (L8): not a pet but a creature they convinced or raised, and the seconds it stays. Comes after its `cspawn`, and again when something here changes |
| server → client | `soul` | `nid`, `id?`, `kind?`, `x?`, `y?`, `z?`, `secs`, `taken?` | The body of your dead pet lies there for `secs` more seconds: sent when you come back to the area. `secs: 0`, to everyone in the area: it is gone (`taken`: a soul shard took its soul) |

- `catch` (`nid`, `item`: the net's item id): send it when a swing of the net touches a creature. The server checks the net, the distance
  and that it is a small creature in red health.
- `feed` (`nid`): give a sheep, or a worn-out wolf or bear, the next bite of its favourite food from the backpack. The last bite tames it.
- `ride` (`nid`) and `off`: climb on my own pet within 3.4 m, and get off. While riding, keep sending `move` with where *you* are: the server
  keeps the mount under you and allows its speed. A `pet` with `ride: false` means you're off, also when the server decided so (attacking,
  deep water, a ladder, being moved, the mount dying). The mount's `cs` rows go on, for others too: draw it under its rider instead.
- `order` (`order`, `nids`: up to 3 of my pets): `follow`, `stay`, `wander`, `return`, `goto` (`x`, `y`, `z`), `attack` (`foe`: a creature's
  `nid`), and with `val`: `combat` (`passive`, `flee`, `neutral`, `assist`, `aggressive`), `dist` (0 to 4), `wanderSize` (6, 10, 16), `group`,
  `ignore` (bool) and `name` (up to 16 letters, empty clears it). `recall` (L63) needs no `nids`: my pets that wait in another area follow me again and come to me; `val`: only those of this
  `group`. Orders are the game's own, kept in the pet's record.
- `shard` (`nid`): put that pet into an empty soul shard. Using a shard from the backpack (`inv` `use`) does what it does in the game.
- `free` (`nid`): that pet leaves me for good.
- Your pets' records (level, skill, health, orders) are `pets`, `shardPets` and `deadShards` in `invset`'s `mine`. Pets come with you to
  other areas and back at the next login; ones told to stay wait in their area. The words to show come as `sys`. Bites come as `hit`.

### Fighting (M2)

| Direction | `t` | Fields | Meaning |
|---|---|---|---|
| client → server | `attack` | `target` (`{ nid }` or `{ player }`), `kind` (`melee`, `ranged`, `wand`), `move?` (the blow's id in `app/data/attacks.js` `MOVES`, e.g. `cutR`, or a shot: `bowShot`, `powerShot`, `stoneThrow`, `wandBolt`, `wandPulse`, `rodBolt`, `rodPulse`; the server checks it and rolls the damage), `power?` (0 to 1: how far a thrown spear, a stone or a bow was wound up or drawn; it counts only as far as there was time for), `aimed?` (you aimed the arrow or bolt yourself, so it needs no hit roll) | I want to hit this A melee `move` must be in my class's combos for what I hold, else it's the plain one, and it takes the time its swing (and the combo before it) takes; one that comes sooner is ignored (L11). |
| client → server | `chop` | `x`, `z`, `move?` | A blow at the wild growth that stands at `x`, `z` (L7). Three cut it down, whoever swings, or one with a machete; then everyone who knows of it hears `cleared` |
| client → server | `shoot` | `move?`, `power?`, `x?`, `z?` | A spear (`spearThrow`) thrown at nothing lies where it came down, `x` and `z` (L2). A stone, snowball, arrow or bolt thrown or shot at nothing (S65). `x` and `z`: where it came down, so it can be picked up again (L4; not in deep water, and 1 arrow in 5 snaps). A wand or rod (`wandBolt` and the like) uses its mana (L5). It hits nobody and uses up one of what you'd throw or shoot (the held snowball, else a small stone; the loaded arrow or bolt). The held weapon and timing are checked as for `attack`. A held snowball with `attack {kind: 'ranged', move: 'stoneThrow'}` does no harm: it is used up, trains distance on a hit, and the `hit` says kind `snowball` |
| client → server | `fish` | `caught` (bool), `kind?` (the fish's item id, when caught), `x`, `z` (where the bobber was), `bait?` (a worm was on the hook) | A try at fishing ended (the minigame is played in the game). The server checks the rod, the water and the time, then gives the fish (`invset`) and the skill try |
| client → server | `hq` | `act`: `chart`, `light`, `cave` or `helmet` | The home island quest's buttons: open the sea chart's chest in the Rolling Hills caves (its Giant Spider must be dead), light the lighthouse on Settler's Isle (the three camps must be clear), or open the lighthouse cave's chest (its guards must be dead). `helmet` opens the pirates' chest on Pirate Island for The Captain's Old Helmet (F161; 25 pirates first; its state is `oldHelmet`). The server checks the chapter and that you stand there, and answers in `sys`. The quest's state is `homeQuest` in `invset` |
| client → server | `chest` | – | Open the quest chest you stand at on the Home Island map: the soul shard chest on the Hunting Island, or the rope and torch in the tunnel to the desert island. Once per character; answered in `sys`, and the items arrive in `invset` |
| client → server | `bridge` | `i` (the drawbridge, in the map's order) | Pay the toll to lower a drawbridge, within 5 m of either end. It comes down for everyone in the area for the map's `stay` (5 minutes), and goes up again once nobody is on it. While it's up the server won't let anyone step onto its deck. Answered in `sys`, the gold in `invset` |
| client → server | `airdrop` | – | Open the landed phoenix chest (within 1.8 m) or supply crate (within 3 m) you stand at. The first player to open one gets it, and it's gone for everyone. A supply crate needs its tier's level. Answered in `sys`, the loot in `invset` (into the depot chest when the backpack is full) |
| client → server | `dis` | `d` (the game's look description, or `null` to take it off) | The disguise you took on: after casting Shapeshift (`d` must be `{ k: 'l', n: <a creature> }`) or using a Chameleon rune (anything the game can build). One `dis` per spell or rune, sent within 10 s of it; it lasts the spell's 30 s or the rune's 60 s |
| client → server | `pluck` | `yaw`, `at`? | Gather by hand what's in front of you (the game's Gather and Pick blueberries prompts): the blueberry bush at `at`, or one you face, else the plant (fern, tall grass, reeds, dry bush: fiber and thatch) or loose stone within 1.7 m. `at: [x, z]` is the spot of the one the game showed (M11); without it, or when that one is gone or out of reach, what you face comes first, then the nearest. Answered in `sys`, the items in `invset`. A picked bush goes out in `nodes`; a plant or stone in `plants` |
| client → server | `decor` | `d` (the game's decoration id), `x`, `y`, `z` (where you aim), `yaw`, `it?` (the item for a display stand) | Place a decoration (build mode's Decor tab). The server checks the unlock, the kit or materials, and the spot with the game's own rules; wall ones snap to a wall of yours. Taken away with `piece { op: 'remove' }`, which gives everything back |
| client → server | `craft` | `id?` (an item from the crafting bench's list) or `slot?` (`weapon`, `shield`, `head`, `body`, `legs`, `feet`: upgrade what's there) | At your own crafting bench: make a kit or the glider, or upgrade worn gear (+1 to +3, `upg` in `invset`). Answered in `sys` |
| client → server | `sew` | `part` (`shirt`, `pants`, `shoes`) | On the Home Island: sew one of the first clothes from fiber. Kept in `sewn` (`invset`, shared); a `look` can only wear what is in it. A character without `sewn` is from before and owns all three. Answered in `sys` |
| client → server | `train` | `station`: `melee`, `archery`, `spar` or `magic`; `on` (bool) | Start or stop training at a training yard's station (straw dummy, archery target, sparring dummy, mana crystal). You must stand at it and have training time. The server then trains you on its own clock until you step away, run out of time or change weapons, and answers in `sys` and `skill`. Training time and the trainers' trial are `train` in `invset` |
| client → server | `star` | `id` (a star in `app/data/constellation.js`) | Learn this star of the skill tree (one ability point a rank). The change comes back in `invset`; a refusal as a `sys` warning |
| client → server | `point` | – | Spend a level point (`points` in `invset`) on the attack skill, as the inventory's "Spend a level point". Answered in `sys` |
| client → server | `playas` | `vocation` (a class this character has been, or `none` for the human) | Play as this one. Only in a protection zone or a house I may be in, not within 60 seconds of a battle, and never a new class: that is the Oracle's. Answered with `class`, or a `sys` warning |
| client → server | `card` | `d` (a design in `CARD_DESIGNS`) | Put this design on my calling card. The server counts its kills (`inv.data.card`: `k` creatures, `p` players, `d`); which designs you own follows from the counts |
| client → server | `noticed` | `id` (`classes`, `pvpSoon`, `pvpOn` or `raidsOn`, and its level; `party1`: the line about parties for new players, L218) | The game has shown me this note. It's kept with my character (`data.notices`, sent back in `welcome`), so it opens once (L97) |
| client → server | `block` | `on` (bool), `held?` (Block itself held, not only aiming with a shield: 20% more) | My guard goes up or down. A raised shield or two-hander stops most of a creature's blow from the front; raised in the last 0.22 s it parries. `hit` then has `blocked: 'blocked'` or `'parried'` It parries again only 0.6 s after the last time, a blow of mine lowers it, and I walk at half speed behind it (L11). |
| client → server | `cast` | `spell` (id in `app/data/spells.js` `SPELLS`), `target?` (`{ nid }`; without it the nearest creature in range), `x?`, `z?` (where you aim a wave or beam; else the way you face) | I want to cast this. Attack, healing and conjuring spells work; others get a `sys` warning |
| client → server | `rune` | `rune` (id in `app/data/runes.js` `RUNES`, e.g. `sd`), `target?` (`{ nid }`; without it the nearest creature in range), `x?`, `y?`, `z?` (where an area, field or wall rune lands when there's no `target`, or when it is a player) | I want to use this rune from my backpack. Healing (on yourself, or the `nid` you aim at), missile, paralyse, area, bomb, polymorph, drunk, field, wall, convince, animate dead and chameleon runes work, and since S60 Antidote, Stealth, Destroy Field, Destroy Magic Wall and Disintegrate (aimed like an area rune) |
| server → client | `hit` | `from`, `to` (each `{ nid }` or `{ player }`), `dmg`, `kind`, `crit?`, `miss?`, `blocked?` (`blocked` or `parried`), `hard?` (a player's hard blow: it staggers), `fx?` (`poisoned`, `burning`, `slowed` or `stunned`: the word over a creature), `stuck?` (the item id of a thrown spear, arrow or bolt that stays in the creature), `soak?` (what a player's magic shield took, out of their mana) | Someone hit someone (for numbers and effects). `from: { nid: 0 }` is a fire, energy or poison field |
| server → client | `thrown` | `from` (nid), `to` (player), `look` (`stone`, `spear`, `arrow`, or a spell: its element, `eye` for a Bonelord's), `secs`, `big?` | A creature threw, shot or cast something that lands in `secs`. Its `hit` comes then, with `kind: 'thrown'` (a raised shield or two-hander can block or parry it), or `flown` for a spell |
| server → client | `stats` | `hp`, `maxHp`, `mana`, `maxMana`, `xp`, `level`, `cap`, `stamina` | Your stats changed (also from natural regeneration, at most once a second) |
| server → client | `skill` | `skill`, `level`, `pct` | A skill went up |
| server → client | `wall` | `look` (`magic` or `plant`), `x`, `y`, `z`, `secs`, `wait?` | A wall from a rune (magic wall, wild growth, magic prison) stands here for `secs` seconds; nobody walks through it. The thrown stone lands in `wait` seconds: show it then |
| server → client | `field` | `kind` (`fire`, `energy`, `poison`), `x`, `y`, `z`, `secs`, `wait?` | A field from a rune lies here for `secs` seconds; standing in it hurts every 2 s. The thrown stone lands in `wait` seconds: show it then |
| server → client | `buff` | `kind` (`speed`, `manaShield`, `guard`, `light`, `levitate`, `huntEye`, `shapeshift`, `beacon`, `stealth`, `poison`, `paralyze`), `secs`, `mul?`, `name?` | A support or utility spell of yours is on for `secs` seconds (haste, magic shield, protector, light, levitate, Hunter's Eye, shapeshift, the Beacon of the Fallen's beam over your body, which the server allows only with a body from the last hour on this map, and the Stealth rune: creatures don't see you until it ends or you attack). `poison` (S64) is not a spell: you're poisoned for about `secs` more seconds, and `secs: 0` when it's over `paralyze` (L7): another player's Paralyze rune, `name` theirs; you crawl until a healing spell or rune of yours ends it (`secs` 0). Whoever comes back within 2 minutes on the same map gets `buff` again for what is still on (L76) |
| client → server | `makerune` | `rune` (id in `app/data/runes.js` `RUNES`) | I want to turn a blank rune from my backpack into this one. Costs the mana in `RUNE_MAKE`, for the classes it names. The answer is a `sys` line |
| server → client | `unspent` | `spell`? or `rune`? (its id) | A spell or rune that your game let go was refused here. Nothing was spent, so its cooldown is over at once |
| server → client | `battle` | `secs`, `stay`? | You gave or took a blow, from a creature or a player: you can't log out or sleep for `secs` more seconds. `stay: true` answers a `bye` that was refused |
| server → client | `marks` | `eyes` (`none`, `white`, `red`), `left` (seconds of play), `bounty` (gold), `lock` (seconds, only after attacking or killing a player: until then no way into a protection zone. 900 more for each kill, but not of somebody who attacked first. With red eyes it counts the red time too, since the 900 start when that ends) | Your own PvP marks changed. Others see them as `eyes` in your `PlayerLook` |
| server → client | `died` | `by`, `lost` | You died. An `area` follows with where you wake up: your own house, which may be on another island, or the nearest temple. `lost`: `{ exp, items: [{ id, n, worn? }], blessings, backpack?, protectedLevel, washed? }`; the items lie on the ground under where you fell (in lava: at its edge; over deep water: on the nearest shore, with `washed: true`). Nothing can hurt you until 3 seconds after your screen has cleared. Always followed by `area` (where you wake up), even in the same area |
| server → client | `fell` | `id`, `x`, `y`, `z`, `yaw` | A player you see died there. The server has already put them where they wake up (`leave` or `st` may follow at once); the game shows them lying there for as long as the death screen lasts |

### Items (M3)

| Direction | `t` | Fields | Meaning |
|---|---|---|---|
| client → server | `inv` | `op`, `from`, `item`, `to?`, `count?` | Do this with an item (below) |
| server → client | `class` | `vocation`, `legend`, `look`, `fresh` | The Oracle made you another class. `legend` is that class's own record (`data.inv.legends[<vocation>]`), `look` how you look now, `fresh` true the first time you play it. `stats` and `invset` after it are about this class |
| server → client | `invset` | `slots { mine?, shared? }` | What changed in your inventory (below) |
| server → client | `items` | `add: [[gid, item, n, x, y, z], ...]`, `gone: [gid, ...]`, `leans?: [[gid, yaw, pitch], ...]` (spears sticking in the ground) | Items on the ground came into view, or went away |
| client → server | `pickup` | `gid` | Pick that up (within 2.6 m) |
| server → client | `body` | `corpse`, `x`, `y`, `z`, `items: [[slot, item, n], ...]` | What you may take from a dead creature (below) |
| client → server | `loot` | `corpse`, `slot` or `all: true` | Take one thing from a body, or everything that fits |
| client → server | `npc` | `npc` (name), and one of `say`, `buy { item, n? }`, `sell { item, all? }` | Talk to an NPC within 3.2 m (`say: "hi"` first, with `open: true` when you open the talk: one you had closed starts over), or trade with the one you're talking to |
| server → client | `npcsay` | `npc`, `text`, `choices: [word, ...]`, `asks?`, `voice?`, `trade?`, `end?`, `sail?` | What the NPC says, and the words to show as buttons. `voice`: the recorded words the line is put together from (Grizzly Adams), clips in `assets/voice`. `asks`: a yes or no question is open |

**`npc`.** The bank and blessings go through words, as in the game (`deposit 100`, `yes`). Saying `shop` or `trade` answers with
`trade { tab: buy|sell, gold, buy: [{ item, n, price, upTo? }], sell: [{ item, price, have }] }`. Then `buy` names a row by its `item` and `n`
(the pack size, 1 if left out; with `upTo`, any number from 1 to that, at the row's price per piece), and `sell` sells one, or with `all` everything of it in the backpack. `end: true`
means the conversation is over: after `bye`, or on walking more than 5.5 m away. `sail: hunt|home|mainland` (with `end`) means Captain
Seahorse sails now: the game shows the crossing, then moves there (`hunt`, `home`) or asks with `travel` (`mainland`).

**`inv`.** A place is `bag:<index>`, `chest:<index>` or `slot:<key>` (`head`, `weapon`, `safe` and so on), counted as in the game's
`Inventory`. `item` is the item id you believe is there: if something else is there by now, nothing happens and you get a `sys`.

| `op` | `from` | `to` | Does |
|---|---|---|---|
| `equip` | `bag:i` | | Wear or hold it |
| `unequip` | `slot:key` | | Back to the backpack |
| `use` | `bag:i` | | Drink, eat, load that ammo, or wear it. Runes and tools aren't online yet |
| `drop` | `bag:i` | | Put it on the ground in front of you: the whole slot, or `count` of it. You and your party within 10 m get a `sys` note about it |
| `drop` | `slot:pack` | | Take off your backpack and put it down with everything in it. `items` then has it in `packs` |
| `move` | `bag:i` | `slot:key`, `chest` | Into that slot (also `safe`), or into the chest |
| `move` | `slot:key`, `chest:i` | `bag` | Back to the backpack |

The chest works within 2.6 m of a depot. An area without depots (Rookgaard) has one where new players arrive.

**`body`.** `corpse` is the creature's `nid`. You get it when the creature dies if you killed it, and 10 seconds later if you didn't: until
then the body belongs to the killer. It comes again when something is taken, and with no `items` when nothing is left or the body is
gone (after 90 seconds). A `slot` keeps its number, so for smart looting send one `loot` for each thing you want. It works within 2.2 m of
the body, and a `sys` of kind `loot` says what you got.

**`invset`.** `mine` holds the changed fields of your class's record (`data.inv.legends[<vocation>]`: `bag`, `equip`, `stack`, `exp` and so
on), and `shared` the changed fields next to `legends` (`chest`, `chestStack` and so on). Each comes whole and replaces yours; `null`
means the field is gone. So the game does `Object.assign(inv.L, mine)` and `Object.assign(inv.data, shared)`, then deletes the nulls.
After an `equip` that others can see, they get your `join` again. `stats` comes after `welcome` and whenever a potion changes them (`cap` is the
number of backpack slots).

### Building (M3)

| Direction | `t` | Fields | Meaning |
|---|---|---|---|
| client → server | `build` | `kind`, `tier`, `x`, `y`, `z`, `yaw` | Place this piece here |
| client → server | `piece` | `op` (`remove`, `repair`, `open`, `close`, `sleep`), `id` | Do this with a piece of mine. `sleep` is a bed or sleeping bag within 3 m: it's my home from now on (where I wake up if I die in that area, and where the falcon goes). The night is everyone's, so it can't be slept away |
| client → server | `gather` | `yaw`, `axe?` | A swing that hit nothing alive: harvest the tree, rock or bush in front of me. `axe: true` when it was the axe tool (40200) and not a weapon, so its upgrades count |
| client → server | `douse` | (nothing) | The water bucket: put out the burning building pieces within 4 m (anyone's). Refused in `sys` without a bucket or with nothing burning (S63) |
| server → client | `pieces` | `add: [[id, kind, tier, x, y, z, yaw, hpPct, open, mine, fire, burnt, friend, yours], ...]`, `gone: [id, ...]`, `hits?: [[id, damage], ...]` | Buildings came into view or changed, or went away. `fire`: it's burning now; `burnt`: charred (S63). `friend`: its owner is in your party, or is away and was in a party with you last, so you may go in and use the doors; it comes again when that changes (L137, F163). `yours`: somebody else's piece in a house of yours, from when friends built together, so you may build beside it (F163). `hits`: blows to show on pieces you see within 60 m; damage 0 means that it broke (its `gone` follows) |
| server → client | `bridge` | `i`, `down` | A drawbridge came down or went up, for everyone in the area. On arriving in an area you get one for each bridge that is down |
| server → client | `airdrops` | `add: [[id, kind, tier, x, y, z, yaw, t], ...]`, `gone: [id, ...]`, `now` (the server's time in ms) | Phoenix chests and supply drops in your area, from 30 s before each one's moment `t` (ms of the real time, as the game's `dropTime` and `supplyTime`) until it's opened or replaced, or for a supply drop until 10 minutes after `t`. `kind` is `phoenix` or `supply`; `tier` is the supply tier (0 white to 5 red; 0 for a phoenix); `yaw` is the phoenix's heading or the crate's turn. The game draws the bird and the fall from `t` as it does offline. `id` is the game's supply id (`area:slot:k`) or `phoenix:area:k` |
| server → client | `raid` | `warn?: { type, secs, away }`, `start?`, `stole?: { nid, id, n }`, `report?`, `live?`, `off?`, `whose?` | A home raid of yours (S66, C31), or of the friend `whose` farm it is, when you're in their party and there, or own a piece of that house (L51). One of five things: raiders of this `type` (`app/game/raids.js` `RAID_TYPES`) come in `secs` seconds; they are here (`start`: the horn sounds; a friend who comes in the middle of the raid gets it then, L57); the raider `nid` just took `n` of item `id` from your chest; or it's over, with the game's own report (`live`: you were there; its `saved: [{ id, n, by?, owner? }]` is what killed raiders had taken, and who picked it up: the friend `by`, or the farm's `owner`; `chest: true`: it lay there when the raid ended with the owner's leaving, and is back in the chest; `cut: true` in the report: it ended because the owner's connection broke, L178); or the one you were warned of won't come (`off`). A report with `live: false` whose own `report.live` is true is of a raid that was fought, but you left before its end. The other lines come as `sys` |
| server → client | `dis` | `id`, `d`, `l` | Player `id` looks like `d` (the game's look description) for `l` more seconds; sent to everyone who sees them, again every 3 s while it lasts, and once with `d: null` when it ends (as the game's own `dis`) |
| server → client | `decor` | `add: [[id, decor, x, y, z, yaw, item, hpPct, mine, fire, burnt, friend, yours], ...]` | Decorations came into view or changed (`decor` is the game's decoration id, such as `w_bench`; `item` is the gear on a display stand, or 0). Gone ones are in `pieces.gone` |
| server → client | `plants` | `down: [[x, z], ...]`, `up: [[x, z], ...]` | Hand-gathered plants and stones in your area that are gone, or back (after 5 minutes). On the Home Island the plants with fiber are each player's own, so only the one who gathered them hears of those (L216). Arriving in an area, you get the ones that are gone. The stones are the game's own (view/pebbles.js, seeded by the area's name) |
| server → client | `dust` | `nids` | These bodies crumble away now (L147): a Disintegrate rune landed there, or Animate Dead raised them. For everyone near |
| server → client | `cleared` | `what` (`field` or `wall`), `x`, `z`, `r`, `wait?` | A Destroy Field or Destroy Magic Wall rune took away the fields or walls within `r` m of that spot, for everyone near. The thrown stone lands in `wait` seconds: take them off the screen then. The thrower's own `wait` is shorter by their connection there and back, as in `field` and `wall` (L147) |
| server → client | `nodes` | `down: [[x, z], ...]`, `up: [[x, z], ...]` | Trees, rocks and bushes that are used up, or are back |

- `kind` and `tier` are the game's own (`PIECES` and `TIERS` in `app/game/build.js`). Send the `x`, `y`, `z` and `a` of the game's
  green ghost, unrounded: the server looks for the snap spot within 0.2 m and 0.03 radians of it and uses its own numbers. A piece that
  isn't snapped stands on the ground at a quarter turn.
- A refused `build`, `piece` or `gather` gets a `sys` line with the reason. A piece that worked arrives in `pieces`, and the
  materials in `invset`. An `id` you already have in `add` is that piece again: its health or its door changed.
- Placing works within 10 m of where you aim, doors within 3 m. Only the owner can remove or repair a piece. The owner's party can use its doors, also
  while the owner is away (then: the last party the owner was in, until the owner sends `party` `leave`, which works for this without a party too), and so can whoever built part of that floor (F163); anyone can walk through while
  it's open. Nobody can build within 12 m of someone else's building, friends neither, or in a protection zone.
- Houses go only on your own island: the Home Island and Settler's Isle (F163). Elsewhere only a sleeping bag and the crafting bench go. What stands there stays.
- Placing a foundation under your own feet lifts you onto it: you get a `fix`.
- Fire (S63): creatures marked `igniter` in the game (Emberfang, Dragon Lord, Demon) set wooden and thatch pieces they bump into alight, as in single player. A burning piece loses health, can catch its neighbours and ends `burnt`; `douse` is the water bucket. Blueberry bushes are picked with `pluck` (S59).

### Farming (M4)

| Direction | `t` | Fields | Meaning |
|---|---|---|---|
| client → server | `farm` | `op`, `yaw` (`till`, `water`, `reap`, `mine`, `pan`, `grave`), or `id` (`plant`, `harvest`, `clear`), `item` (`plant` only), `swing?` (`reap` only); `milk` takes nothing | Use a farming tool, or do this with a plot. `mine` facing an ore or gem vein works the vein; `milk` milks the nearest cow with your milk pail; `grave` is the shovel: it digs the Lootalulu grave in front of you (S61), or else the sand there (S62) |
| server → client | `plots` | `gone: [id, ...]`, `add: [[id, x, z, crop, stage, grownMs, wetLeftMs, boost, mine], ...]` | Farm plots came into view or changed, or went away. Take away `gone` first |

- The rules are the game's (`app/game/crops-core.js`), and a plot's `id` is its `plotId(x, z)`. `till` is the hoe, `reap` the scythe or a sickle,
  `clear` the pick on an empty plot, and `water` the can: facing water it fills. The tool must be in the backpack or worn; its tier and
  enchantment decide which plots it reaches. `plant` takes one `item` from the backpack.
- `mine` is the pickaxe against a rock wall and `pan` the pan in shallow water. What they found comes as a `sys` line of kind `loot`. A `mine` sooner
  than 0.7 seconds after the last, or a `pan` sooner than 1.4, gets no answer.
- Farmer John upgrades tools and Cipfried enchants and salvages them in the ordinary `npc` conversation. Tiers and enchantments are `tools` in the
  `mine` part of `invset`, as `toolState()` in `app/game/farm-tools.js` keeps them.
- Growing by itself sends nothing. Put a plot in `crops.world.data` with `at: now` and `wetUntil: now + wetLeftMs`, and `advance()` shows the rest.
  An `id` you already have is that plot again.
- The can's level is `can` in the `shared` part of `invset` (missing: a full basic can of 40).
- `mine` is true when you may plant, harvest and clear it: your own plot, your party's, or one whose owner is gone. Anyone may water.
- What a tool did is said in a `sys` note, as the game's own toasts ("Planted Carrot: about 2 hours while watered."). `reap` cuts the grass and ferns in reach too, unless `swing`: a blow with the scythe as a weapon.
- Rain waters every plot. It rains by the world's clock (`time` in `welcome`), for everyone at once.
- You can't dig in a protection zone or within 12 m of someone else's building. A refused `farm` gets a `sys` line with the reason.

### Parties (M3)

| Direction | `t` | Fields | Meaning |
|---|---|---|---|
| client → server | `party` | `op` (`invite`, `accept`, `decline`, `leave`, `kick`, `ff`), `id?`, `on?` | Do this in or with my party |
| client → server | `pin` | `x`, `y`, `z`, `kind` (`enemy`, `loot`, `place`, `player`, `danger`), `label?` | A mark for my party on something I aim at, at most 250 m away |
| server → client | `pin` | `from`, `name`, `x`, `y`, `z`, `kind`, `label?` | A party member in your area marked that |
| server → client | `pinv` | `from`, `name` | That player invites you. The invitation lasts a minute |
| server → client | `party` | `leader`, `ff`, `members: [{ id, name, vocation, level, hpPct, area, x, y, z, online }]` | Your party now. `leader` 0 and no members: you're in none |

- `invite` and `kick` need the player's `id`. `accept` and `decline` may name who invited you. `ff` (friendly fire) needs `on`.
- The rules are the game's (`app/net/party.js`): 6 members at most, and only the leader invites, removes and sets friendly fire.
- `party` comes when you log in to a party you were in, and then at most once a second when something changed. The words to show ("Anna joined
  ...", "Anna leads the party now.", "Anna was killed by a dragon.") come as `sys`. `hpPct` is 0 for as long as a dead member lies there. Someone who loses the connection keeps their place for 2 minutes with `online: false`.
- A kill's experience is shared by the killer and the members in the same area within 30 metres, if the lower level is at least two thirds of the
  higher (rounded down): 20% more for each member past the first, split evenly.
- Members may loot each other's kills at once, and use each other's doors.
- It all works in chat too: `/party`, `/party invite <name>`, `/party join`, `/party no`, `/party leave`, `/party remove <name>`, `/party ff on`.

### Chat and effects

| Direction | `t` | Fields | Meaning |
|---|---|---|---|
| client → server | `chat` | `ch` (`say`, `yell`, `party`, `pm`), `text` (1 to 255 characters), `to?` (`pm` only: character name or id) | Say something |
| server → client | `chat` | `ch`, `from`, `name`, `text` | Someone said something |
| server → client | `sys` | `text`, `kind` (`info`, `warn`, `loot`, `note`, `quiet`), `re?` (the `t` of your message that this answers), `joined?`, `gold?` (what the coins in this loot are worth) | A message from the server. It goes in the chat; `loot` (what you got), a warning, a note (news of a quest, say) and the answer to something you asked also show on the screen for a moment. `quiet` is a repeat of what you were told a short while ago (M24: another blow of the pickaxe that found nothing): only the page reads it, as the answer to what it asked. `joined`: these lines tell an old character that all classes share one backpack now; the first carries `{ first, away, shards, rest }` for the page's window, the others `true` (L202) |
| client → server | `emote` | `id` (1 to 40 characters) | Play an emote |
| server → client | `emote` | `from`, `id` | A nearby player played an emote |
| client → server | `fx` | `ar`, `o`, `n`, `a` as the peer to peer `fx` today | Purely visual; passed on to nearby players, never trusted for damage. `n` `shot` is an arrow, bolt, spear or stone in flight: `a` is `[look, from, velocity, gravity]`. `swing` is a move beginning, `[id in MOVES, aim up or down]`; `draw` a bow being drawn, `[seconds until fully drawn, aim]`, 0 when it's let down; `castFlash` and `strikeHit` the flash at the hand and where an elemental strike lands; `smoke` the puff of a fist; `sound` a swing, blow, spell or rune heard, `[clip, x, z, loudness, pitch, seconds until it sounds]` (the page plays only the clips on its own list, `HEARD`). `eat`, `drink` and `tool` are a bite, a bottle and a tool from the backpack in use, `[item id]` (L45). What a player's own missile does by itself on its way isn't sent |
| server → client | `fx` | `from`, `ar`, `o`, `n`, `a` | A nearby player's effect |

- `say` is heard 40 m away and `yell` 150 m. You get your own lines back too, so show those and not what was typed. After a `pm`
  you get a `sys` line saying it was sent, or that the player isn't online.
- An admin's `/goto <area> [x z [y]]` or `/goto <character>` teleports them there: `area` or `fix`, and a `sys` line with the answer.
- Saying `/online` answers with a `sys` line listing who's in the world. Coming and going are `sys` lines too.
- Any other line that starts with `/` and isn't a command is not passed on: you get a `sys` warning saying how to write it.

Later tasks add messages for voice-chat setup. Add them here first.
