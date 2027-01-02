# Looting Legends server changelog

Every merged server pull request adds a line here, newest first: the date, the task id, what changed in plain words, and the
pull request. The game's own changes stay in the game page's version notes and the root `CHANGELOG.md`.

## 0.0.257 (2027-01-02)

- Pets stay as they are when their owner changes class, also the one being ridden ([1614](https://github.com/ChocwitMirk/ChocwitMirk/pull/1614)).
- Steam sign-in: a reload while Steam is being asked waits for the answer ([1611](https://github.com/ChocwitMirk/ChocwitMirk/pull/1611)).
- With game v0.7.566. The page and the server should go out together.

## 0.0.256 (2027-01-02)

- Sign in through Steam, off by default: `[steam]` in `server.ini`, `/api/steam/*`, the table `steam_links` ([1603](https://github.com/ChocwitMirk/ChocwitMirk/pull/1603), [1605](https://github.com/ChocwitMirk/ChocwitMirk/pull/1605)). `/api/info` says `steam` when it is on.
- That table stands beside the migrations: the database keeps version 1, and an older server still opens it ([1606](https://github.com/ChocwitMirk/ChocwitMirk/pull/1606)).
- `UPDATE-DAY.md` for the step from 0.0.252 ([1606](https://github.com/ChocwitMirk/ChocwitMirk/pull/1606)). The page's libraries and fonts from its own folder ([1604](https://github.com/ChocwitMirk/ChocwitMirk/pull/1604)).
- New tool `one-of-each.mjs`: each model and each shared picture once ([1610](https://github.com/ChocwitMirk/ChocwitMirk/pull/1610)).
- With game v0.7.565. The page and the server should go out together.

## 0.0.255 (2027-01-02)

- With game v0.7.564 ([1601](https://github.com/ChocwitMirk/ChocwitMirk/pull/1601), [1602](https://github.com/ChocwitMirk/ChocwitMirk/pull/1602), [1599](https://github.com/ChocwitMirk/ChocwitMirk/pull/1599)): the page only. Nothing in the server's rules changed.

## 0.0.254 (2027-01-02)

- Nothing hostile above ground has its home within 25 m of where new players stand ([1592](https://github.com/ChocwitMirk/ChocwitMirk/pull/1592)).
- The line breaks on a turtle: the character is at the pier it was swimming to. The owner of a field that became plain ground after 30 days is told once ([1594](https://github.com/ChocwitMirk/ChocwitMirk/pull/1594)).
- News after signing in waits until the page can show it ([1592](https://github.com/ChocwitMirk/ChocwitMirk/pull/1592), [1589](https://github.com/ChocwitMirk/ChocwitMirk/pull/1589)), harvest words ([1587](https://github.com/ChocwitMirk/ChocwitMirk/pull/1587)).
- New tool `keep-map-fixes.mjs` ([1585](https://github.com/ChocwitMirk/ChocwitMirk/pull/1585)).
- With game v0.7.563. The page and the server should go out together.

## 0.0.253 (2026-12-30)

- With game v0.7.562 ([1534](https://github.com/ChocwitMirk/ChocwitMirk/pull/1534)): graphics settings in the page only. Nothing in the server's rules changed.

## 0.0.252 (2026-12-30)

- `tools/duels.mjs` can do more: potions, shields, runes and running away ([1533](https://github.com/ChocwitMirk/ChocwitMirk/pull/1533)). Nothing in the server's rules changed.
- With game v0.7.561 ([1536](https://github.com/ChocwitMirk/ChocwitMirk/pull/1536)). The page and the server should go out together.

## 0.0.251 (2026-12-30)

- Farmer John's words ([1527](https://github.com/ChocwitMirk/ChocwitMirk/pull/1527)), the hint about taming ([1530](https://github.com/ChocwitMirk/ChocwitMirk/pull/1530)).
- With game v0.7.560. The page and the server should go out together.

## 0.0.250 (2026-12-30)

- The body of a fallen pet is saved with its owner (`petBodies`), `soul` carries its name ([1526](https://github.com/ChocwitMirk/ChocwitMirk/pull/1526)). Times that the page compares go by the server's clock ([1529](https://github.com/ChocwitMirk/ChocwitMirk/pull/1529)). `UPDATE-DAY.md` ([1525](https://github.com/ChocwitMirk/ChocwitMirk/pull/1525)).
- With game v0.7.559. The page and the server have to go out together.

## 0.0.249 (2026-12-30)

- `account <name> <password>` with a character's name names the account it belongs to; `@name` makes a new one all the same ([1521](https://github.com/ChocwitMirk/ChocwitMirk/pull/1521)). New tool: `tools/respawn-waits.mjs` ([1520](https://github.com/ChocwitMirk/ChocwitMirk/pull/1520)).
- With game v0.7.558.

## 0.0.248 (2026-12-30)

- Nobody wakes up on the old Mainland any more ([1515](https://github.com/ChocwitMirk/ChocwitMirk/pull/1515)). `noticed` takes `rune` too ([1517](https://github.com/ChocwitMirk/ChocwitMirk/pull/1517)). People answer unknown words ([1514](https://github.com/ChocwitMirk/ChocwitMirk/pull/1514)).
- With game v0.7.557. The page and the server have to go out together.

## 0.0.247 (2026-12-30)

- Plain words in the server's messages ([1512](https://github.com/ChocwitMirk/ChocwitMirk/pull/1512)). A steadier raid test ([1511](https://github.com/ChocwitMirk/ChocwitMirk/pull/1511)).
- With game v0.7.556. The page and the server should go out together.

## 0.0.246 (2026-12-30)

- The banker offers what fits, and asks again when that changes before the yes ([1508](https://github.com/ChocwitMirk/ChocwitMirk/pull/1508)).
- With game v0.7.555.

## 0.0.245 (2026-12-30)

- Amounts for the banker as people write them, coins from the chest into started stacks, and a word when a smaller pack sends things to the chest ([1504](https://github.com/ChocwitMirk/ChocwitMirk/pull/1504)).
- With game v0.7.554. The page and the server have to go out together.

## 0.0.244 (2026-12-30)

- No change to the server's own code. The page in Firefox and Safari's engine ([1500](https://github.com/ChocwitMirk/ChocwitMirk/pull/1500)).
- With game v0.7.553.

## 0.0.243 (2026-12-30)

- Whoever fell out of the world on Settler's Isle may come back to its start with glowing eyes too ([1499](https://github.com/ChocwitMirk/ChocwitMirk/pull/1499)).
- With game v0.7.552. The page and the server have to go out together, because a map changed.

## 0.0.242 (2026-12-30)

- What is left of a camp on Settler's Isle goes when the camp is done ([1489](https://github.com/ChocwitMirk/ChocwitMirk/pull/1489)). Sounds in the page ([1488](https://github.com/ChocwitMirk/ChocwitMirk/pull/1488)).
- With game v0.7.551.

## 0.0.241 (2026-12-30)

- A blow reaches creatures up to 2.5 metres above the feet ([1479](https://github.com/ChocwitMirk/ChocwitMirk/pull/1479)). Light spells of friends ([1486](https://github.com/ChocwitMirk/ChocwitMirk/pull/1486)). Two quests in the page's modules ([1490](https://github.com/ChocwitMirk/ChocwitMirk/pull/1490)).
- With game v0.7.550. The page and the server have to go out together.

## 0.0.240 (2026-12-30)

- Blessings move with the backpack; `useBless()` is the one place where a death uses them up, and waiting ones are in `blessMore` ([1485](https://github.com/ChocwitMirk/ChocwitMirk/pull/1485)).
- `build.mjs`: the nearest free bed, doors open from inside, and `build.fell` in `server_kv` remembers what fell while the owner was away ([1481](https://github.com/ChocwitMirk/ChocwitMirk/pull/1481)).
- With game v0.7.549. The page and the server have to go out together.

## 0.0.239 (2026-12-29)

- No change to the server's own code. The page on an iPad ([1475](https://github.com/ChocwitMirk/ChocwitMirk/pull/1475)).
- With game v0.7.548.

## 0.0.238 (2026-12-29)

- The captain offers "supplies" or "hunting island", whichever is next, not both ([1471](https://github.com/ChocwitMirk/ChocwitMirk/pull/1471)). `UPDATE-DAY.md`: what to tell friends after going back ([1469](https://github.com/ChocwitMirk/ChocwitMirk/pull/1469)).
- With game v0.7.547.

## 0.0.237 (2026-12-29)

- "You slept 7 days" instead of hours, sent as a `note`, so that the page shows it on the screen ([1466](https://github.com/ChocwitMirk/ChocwitMirk/pull/1466)).
- With game v0.7.546.

## 0.0.236 (2026-12-29)

- No change to the server's own code. Steadier tests ([1467](https://github.com/ChocwitMirk/ChocwitMirk/pull/1467)); trophies ([1462](https://github.com/ChocwitMirk/ChocwitMirk/pull/1462)) and memory ([1455](https://github.com/ChocwitMirk/ChocwitMirk/pull/1455)) in the page.
- With game v0.7.545.

## 0.0.235 (2026-12-29)

- `noticed` takes `party1` too: who was told about parties ([1461](https://github.com/ChocwitMirk/ChocwitMirk/pull/1461), in `PROTOCOL.md`).
- With game v0.7.544. The page and the server have to go out together.

## 0.0.234 (2026-12-29)

- `plants.mjs`: the fiber plants of the Home Island are each player's own. `players.mjs`: friends arrive beside each other ([1458](https://github.com/ChocwitMirk/ChocwitMirk/pull/1458)), and whoever saved on the old wall of a rock comes back on the nearest clear ground ([1457](https://github.com/ChocwitMirk/ChocwitMirk/pull/1457)).
- `creatures.mjs`: more tries for a place by the stairs of a cave (L215).
- With game v0.7.543. The page and the server have to go out together.

## 0.0.233 (2026-12-29)

- No change to the server's own code. One rock of the Home Island moved ([1452](https://github.com/ChocwitMirk/ChocwitMirk/pull/1452)), the party list and window ([1451](https://github.com/ChocwitMirk/ChocwitMirk/pull/1451)).
- With game v0.7.542. The page and the server have to go out together.

## 0.0.232 (2026-12-29)

- `players.mjs` allows the climb out of a pit, after working out with the page's own functions that it is one and where the way out ends ([1448](https://github.com/ChocwitMirk/ChocwitMirk/pull/1448)).
- With game v0.7.541. The page and the server have to go out together.

## 0.0.231 (2026-12-29)

- No change to the server's own code. The page: taps on shops, party and bank ([1446](https://github.com/ChocwitMirk/ChocwitMirk/pull/1446)).
- With game v0.7.540.

## 0.0.230 (2026-12-29)

- The hand is emptied when the last small stones leave the shared backpack ([1440](https://github.com/ChocwitMirk/ChocwitMirk/pull/1440)). New tests for the way there and back ([1444](https://github.com/ChocwitMirk/ChocwitMirk/pull/1444)).
- With game v0.7.539.

## 0.0.229 (2026-12-29)

- The party message also says how high a friend is ([1441](https://github.com/ChocwitMirk/ChocwitMirk/pull/1441)). An older page ignores it.
- With game v0.7.538.

## 0.0.228 (2026-12-29)

- The `sys` lines about the shared backpack carry `joined`, and the page makes a window of them; an older page shows the lines ([1438](https://github.com/ChocwitMirk/ChocwitMirk/pull/1438), in `PROTOCOL.md`).
- With game v0.7.537. The page and the server have to go out together.

## 0.0.227 (2026-12-29)

- The line on joining a party says what works with levels far apart ([1436](https://github.com/ChocwitMirk/ChocwitMirk/pull/1436)). A steadier raid test ([1434](https://github.com/ChocwitMirk/ChocwitMirk/pull/1434)).
- With game v0.7.536.

## 0.0.226 (2026-12-29)

- No change to the server's own code. Words of the quests ([1433](https://github.com/ChocwitMirk/ChocwitMirk/pull/1433)), the bots do the ten newest quests ([1417](https://github.com/ChocwitMirk/ChocwitMirk/pull/1417)).
- With game v0.7.535.

## 0.0.225 (2026-12-29)

- Who waits for creatures that stay away is told why, and another cave floor no longer counts ([1428](https://github.com/ChocwitMirk/ChocwitMirk/pull/1428)). `UPDATE-DAY.md` goes into the built folder ([1429](https://github.com/ChocwitMirk/ChocwitMirk/pull/1429)).
- With game v0.7.534. The page and the server have to go out together.

## 0.0.224 (2026-12-29)

- `npcsay` carries the recorded words (`voice`, [1416](https://github.com/ChocwitMirk/ChocwitMirk/pull/1416)), `cspawn` the level of somebody asleep (`level`, [1413](https://github.com/ChocwitMirk/ChocwitMirk/pull/1413)). Both in `PROTOCOL.md`.
- A server of v0.7.513 can be updated to v0.7.532 in one step and taken back ([1418](https://github.com/ChocwitMirk/ChocwitMirk/pull/1418)). If it is taken back: a cooked fish in a safe pocket keeps that player's inventory shut until the next update.
- With game v0.7.533. The page and the server have to go out together.

## 0.0.223 (2026-12-29)

- A Knight's share against players by weapon skill ([1408](https://github.com/ChocwitMirk/ChocwitMirk/pull/1408)). Loot reach goes by where the page shows a body ([1386](https://github.com/ChocwitMirk/ChocwitMirk/pull/1386)).
- The code goes out in 8 pieces, named after what was really read ([1388](https://github.com/ChocwitMirk/ChocwitMirk/pull/1388)).
- With game v0.7.532. The page and the server have to go out together.

## 0.0.222 (2026-12-29)

- Turtle Trouble in `town-hunts.js` ([1410](https://github.com/ChocwitMirk/ChocwitMirk/pull/1410)). Dead creatures of the graveyard come back while friends are there ([1407](https://github.com/ChocwitMirk/ChocwitMirk/pull/1407)).
- With game v0.7.531. The page and the server have to go out together.

## 0.0.221 (2026-12-29)

- Home raids are off: `RAIDS_ON` in the page's `app/data/switches.js` (P6, [1399](https://github.com/ChocwitMirk/ChocwitMirk/pull/1399)). A raid that was due in a saved world never comes.
- Players can fight when their levels are at most 40 apart, or both are 100 or more: `levelsApart()` in `pvp.js`, asked by every kind of attack (P7, [1396](https://github.com/ChocwitMirk/ChocwitMirk/pull/1396)).
- Supply drops: one every 20 minutes on each map, one beam at a time, only on ground you can walk to (`app/game/drop-ground.js`, written by `tools/drop-ground.mjs`; run it again after a change to a map) (P3, [1398](https://github.com/ChocwitMirk/ChocwitMirk/pull/1398)).
- Ammunition by the piece, 1 to 100 (`upTo` in `PROTOCOL.md`, P3, [1401](https://github.com/ChocwitMirk/ChocwitMirk/pull/1401)).
- With game v0.7.530. The page and the server have to go out together.

## 0.0.220 (2026-12-29)

- New pirates come aboard while friends are on the ship: on a ship a dead creature comes back when nobody is within 12 metres, not 20 (`DECK_CLEAR`, [1391](https://github.com/ChocwitMirk/ChocwitMirk/pull/1391)).
- The bots switch class and cook ([1339](https://github.com/ChocwitMirk/ChocwitMirk/pull/1339)): an hour with twenty of them, memory and speed as before, nothing lost or doubled.
- With game v0.7.529.

## 0.0.219 (2026-12-29)

- The page goes out without the game's code (43 KB instead of 2 MB), and fetches it in four pieces that are asked for again when the line breaks (`splitPage` in `http.mjs`, L184, [1376](https://github.com/ChocwitMirk/ChocwitMirk/pull/1376)).
- Five more quests ([1383](https://github.com/ChocwitMirk/ChocwitMirk/pull/1383)). `after` in `town-hunts.js`: a hunt that has to be paid first.
- With game v0.7.528. The page and the server have to go out together.

## 0.0.218 (2026-12-29)

- Three quests: two of Grizzly Adams, saved by name from the sixth on, and `town-hunts.js` for hunts that townspeople give (F215, [1363](https://github.com/ChocwitMirk/ChocwitMirk/pull/1363)). The class that hands one in may be at most three levels below it (H18, [1372](https://github.com/ChocwitMirk/ChocwitMirk/pull/1372)).
- A raid wave looks for the raiders' places one at a time: 44 ms at worst instead of 290 (L177, [1374](https://github.com/ChocwitMirk/ChocwitMirk/pull/1374)).
- With game v0.7.527. The page and the server have to go out together.

## 0.0.217 (2026-12-29)

- Killing whoever struck first costs no 15 minutes. After a murder the 15 minutes start when the red eyes end. Who began a fight is remembered through signing off, for 15 minutes without a blow (P1, [1352](https://github.com/ChocwitMirk/ChocwitMirk/pull/1352)).
- `Inventory.topLevel` counts for raids and the furnace, `deathCost` for what a death costs (P2, [1353](https://github.com/ChocwitMirk/ChocwitMirk/pull/1353)).
- Whoever strikes a friend in the party first is the attacker, also after leaving the party (L180, [1356](https://github.com/ChocwitMirk/ChocwitMirk/pull/1356)).
- Fights between players: armor, arrows and the Knight's attack spells (L155, [1364](https://github.com/ChocwitMirk/ChocwitMirk/pull/1364)).
- The spells Light and Great Light ([1347](https://github.com/ChocwitMirk/ChocwitMirk/pull/1347), [1355](https://github.com/ChocwitMirk/ChocwitMirk/pull/1355)).
- With game v0.7.526. The page and the server have to go out together.

## 0.0.216 (2026-12-29)

- A line that breaks in a raid, while handing things over or on a voyage: loot of killed raiders goes back in the chest, the break is told as a break ([1340](https://github.com/ChocwitMirk/ChocwitMirk/pull/1340)).
- The answer to a new account or character is remembered (`once` in `PROTOCOL.md`), so a lost answer no longer says the name is taken ([1301](https://github.com/ChocwitMirk/ChocwitMirk/pull/1301)).
- `item-zero.test.mjs`: 16,000 random moves with item 0 ([1350](https://github.com/ChocwitMirk/ChocwitMirk/pull/1350)).
- With game v0.7.525. The page and the server have to go out together.

## 0.0.215 (2026-12-29)

- Item 0 (Destroy Magic Wall) in a safe pocket counts as a thing ([1343](https://github.com/ChocwitMirk/ChocwitMirk/pull/1343)). Loose spears of old saves are stacked before backpacks are joined ([1344](https://github.com/ChocwitMirk/ChocwitMirk/pull/1344)).
- Whoever is killed asleep before their first visit with the shared backpack is told where their other things went ([1345](https://github.com/ChocwitMirk/ChocwitMirk/pull/1345)).
- The raid report adds up the same things ([1335](https://github.com/ChocwitMirk/ChocwitMirk/pull/1335)). Words about pets ([1341](https://github.com/ChocwitMirk/ChocwitMirk/pull/1341)).
- **A server of v0.7.513 can be updated to this one in one step:** tried with a full world, there and back ([1338](https://github.com/ChocwitMirk/ChocwitMirk/pull/1338), `handoff/L176.md`).
- With game v0.7.524. The page and the server have to go out together.

## 0.0.214 (2026-12-28)

- An old character whose backpacks are joined is told what went to the chest and which pets wait. A waiting pet comes as soon as there is room ([1333](https://github.com/ChocwitMirk/ChocwitMirk/pull/1333)).
- With game v0.7.523. The page and the server have to go out together.

## 0.0.213 (2026-12-28)

- No change to the server's own code. The rules it takes out of the page: the Legend calling card goes by the highest level ([1329](https://github.com/ChocwitMirk/ChocwitMirk/pull/1329)).
- With game v0.7.522.

## 0.0.212 (2026-12-28)

- "Play as": one backpack, purse and pets for all of a character's classes, joined the first time an old character comes in ([1309](https://github.com/ChocwitMirk/ChocwitMirk/pull/1309), with [1268](https://github.com/ChocwitMirk/ChocwitMirk/pull/1268), [1270](https://github.com/ChocwitMirk/ChocwitMirk/pull/1270) and [1305](https://github.com/ChocwitMirk/ChocwitMirk/pull/1305)).
- `craft` also cooks: `id` is the raw piece (`COOK` in the page's `inventory.js`), within reach of a campfire (`campfireNear` in `decor.mjs`). `L.cookedUntil`: how long food heals twice as much (`fedHeal`, `regen.mjs`).
- Creature places: `MOVED` and `gentle` in the page's `map-spawns.js` (F186, F187).
- From the pull requests: words for things in heaps ([1312](https://github.com/ChocwitMirk/ChocwitMirk/pull/1312)), pets out of their shard ([1317](https://github.com/ChocwitMirk/ChocwitMirk/pull/1317)), who opened a supply drop ([1319](https://github.com/ChocwitMirk/ChocwitMirk/pull/1319)).
- With game v0.7.521. The page and the server have to go out together.

## 0.0.211 (2026-12-28)

- Raids: only on `homestead`, from level 20, for characters who sailed (F165, [1261](https://github.com/ChocwitMirk/ChocwitMirk/pull/1261)). Item 0 counts as a thing ([1283](https://github.com/ChocwitMirk/ChocwitMirk/pull/1283)).
- Quests count for the party within 30 metres (F166, [1262](https://github.com/ChocwitMirk/ChocwitMirk/pull/1262)). The helmet of the deep: shop, chest and Gully's quest (F161, [1248](https://github.com/ChocwitMirk/ChocwitMirk/pull/1248)).
- Whoever leaves in a fight stays as a body for the rest of the 60 seconds (L157, [1258](https://github.com/ChocwitMirk/ChocwitMirk/pull/1258)).
- Building only on the own island and by the owner; who may open doors is kept in the database (F163, [1254](https://github.com/ChocwitMirk/ChocwitMirk/pull/1254)).
- Diving ([1277](https://github.com/ChocwitMirk/ChocwitMirk/pull/1277), [1278](https://github.com/ChocwitMirk/ChocwitMirk/pull/1278)), arriving beside each other and where creatures really are ([1235](https://github.com/ChocwitMirk/ChocwitMirk/pull/1235)), falcon and roofs while shut out ([1263](https://github.com/ChocwitMirk/ChocwitMirk/pull/1263)), one time for "shut out" in all messages ([1264](https://github.com/ChocwitMirk/ChocwitMirk/pull/1264)).
- Old data of a newer version is kept, not dropped: building pieces, worn items, unknown islands (L166, [1285](https://github.com/ChocwitMirk/ChocwitMirk/pull/1285)).
- A server of v0.7.513 can be updated to this one in one step, and back (L168, [1292](https://github.com/ChocwitMirk/ChocwitMirk/pull/1292)).
- With game v0.7.520. The page and the server have to go out together.

## 0.0.210 (2026-12-27)

- `PvP.lockForKill`: 15 minutes (`killLockSecs`) outside the protection zones for every player killed, on top of what earlier kills left. `marks.lock` may be longer than an hour now.
- `ctx.pvp.sleeperKilled`: a kill in somebody's sleep goes through `onKill` with the marks the sleeper had, inside the killer's save. No bounty is paid for it.
- The furnace (`smelt` recipes in `craft`) from level 20, and `mage-guild.js` for the price of mana potions: half for members.
- From the pull requests: `WAND_REACH` (L154), the grid of fields and one packet for each moment (L149), rides, ladders and haste in the move check (L146).
- With game v0.7.519. The page and the server have to go out together.

## 0.0.209 (2026-12-27)

- `wakeSpot()` in `players.mjs` says where somebody wakes up: in a house of their own on any island (`ctx.buildings.homeSpot`), or else in the nearest temple (`nearestTemple` in the page's `zones.js`). `die()` and the death of a sleeper both use it. Another island goes into the same save as the death.
- The temples (`TEMPLES` in `zones.js`) are protection zones: `protectedAt` covers them.
- The inside of a house a player built (`ctx.buildings.indoors`: a floor with a roof or a floor overhead) is one too. `checkMove` refuses the way in with `zone` to everybody but its owner, their party and whoever built part of its floors (`shut`, `guest`). Strangers can't put rune walls or fields in it. Whoever signs off in it is safe.
- `tools/find-houses.mjs` also prints where the shields hang (`findSigns`, for `app/view/safe-signs.js`).
- From the pull requests: the check of walls (L143), glowing eyes and doors (L144), runes that wait for their stone with the new message `dust` (L147), `giveOrStore` for everything given (L150).
- With game v0.7.518. The page and the server have to go out together.

## 0.0.208 (2026-12-27)

- Creatures woken for a quest count for whoever they were woken for, also when a friend gives the last blow (`hq.mjs`).
- The depot at your house on Settler's Isle opens within 16 m of its usual place, because the chest now stands clear of what you built.
- Pets and summons walk the way you went (`_yourWay`), over steps up to 1 m high, into players' houses.
- Changing coins with a full backpack, and several of the same thing in one body, no longer lose anything (code shared with the page).
- Mass Healing sends a note that names hurt party members it didn't reach (`partyMissed`).
- A body in a bed is safe at once where nobody could attack the player awake (`spareAwake`), and whoever dies twice in a row hears of both.
- The notes at a door and after dying asleep tell the rules of 0.0.207.
- With game v0.7.517. The page and the server have to go out together.

## 0.0.207 (2026-12-27)

- `spared()` in `pvp.mjs` goes by `noFightAt` and `protectedAt` in the page's `zones.js`: strangers may fight in every area but the Home Island, and never in or from a house in a town (`HOUSES`, made by `tools/find-houses.mjs`).
- `marks` has a new field `lock`: seconds until whoever attacked a player may enter a protection zone. `checkMove` refuses the way in with `zone`. It is kept in the character's record.
- Rune walls and fields work in the streets of a town and hurt there, and not in its houses. Whoever signs off in a house is safe.
- Creatures don't bite or cast through the floor of a house (`_floorBetween`).
- From the pull requests: ways round walls and over stairs, voyages and rides after a lost line, more room for fights on an uneven line, the last wrong refusals at the water and under low roofs.
- With game v0.7.516. The page and the server have to go out together.

## 0.0.206 (2026-12-27)

- New characters start with nothing on (`inv.sewn`), and `sew { part }` makes a shirt, trousers or shoes from fiber on the Home Island. Characters without `sewn` are from before and keep everything.
- Item 0, the Destroy Magic Wall rune, passes the message check: it can be dropped, moved and put in the chest.
- The move check allows for places rounded to a centimetre at the edge of where you may swim (`swims` in `world/index.mjs`).
- Creatures wander calmly: they pick a place ahead of them, rest longer, and look for a way home round what is in between after a chase, at most once in 20 seconds.
- `craft` counts the place that the last of a material frees (`roomFor(list, spent)`).
- `tools/wander.mjs` and `test/wander.test.mjs`: bodies of the game's own go over every map, and the move check must let them.
- With game v0.7.515. The page and the server have to go out together: with an old page, sewing does nothing.

## 0.0.205 (2026-12-27)

- `cs` says when the creatures were there (`at`), and the page draws them on that way, a moment behind, with their legs as fast as they really go. Before, they were pulled along in jerks and seemed to float.
- `wall`, `field` and `cleared` say how long the thrown rune still flies (`wait`), so the page shows them when it lands.
- Reads packed maps and sends them as before (F143). `tools/pack-map.mjs` packs or unpacks a map.
- A level, magic level or skill won back after dying gives its points only once. Points people already have stay.
- The blueberry test no longer fails by chance.
- With game v0.7.514.

## 0.0.204 (2026-12-27)

- Zafir the Saffron at Kyra's pyramid bazaar sells the golden falcon for 1,000,000 gold.
- Jumping up a slope in the dwarven halls no longer drops you out of the world, and a body that sinks into cave rock is refused, also from an old page (L139).
- A creature caught at a wall or on a ledge finds its way out after a few seconds (L140).
- With game v0.7.513: no long stop when a player comes into view, and fewer triangles far away.

## 0.0.203 (2026-12-26)

- Springy mushrooms: the move check knows how high they throw you (`padAt` in `players.mjs`). Before, every bounce online was refused as "flying".
- `pluck` for a berry bush goes by the bush in `at`, with 0.8 m of slack for the steps still on their way. A full backpack says so.
- Nobody is given a golden falcon any more, neither a new character nor a new class. Whoever has one keeps it.
- With game v0.7.512, whose page sends that bush and keeps picked bushes bare when it builds an area again.

## 0.0.202 (2026-12-26)

- Each piece of a building says whether it belongs to somebody in your party, and says it again when that changes (`friend` in `pieces` and `decor`, L137). Who may do what is unchanged.
- The mausoleum and the giant mushrooms are solid for creatures, players and shots, with the page's own code (L136).
- `tools/bots/evening.mjs --day`: a server that runs all day. In 8 hours nothing grew that shouldn't (L128).
- Two tests that failed by chance are mended (L134).
- With game v0.7.511. Its page keeps its line to the server while nobody looks at the tab (L135).

## 0.0.201 (2026-12-25)

- Whoever puts something down is told what, and so are the members of their party within 10 m (M35).
- With game v0.7.510. Its page no longer takes a player in the deepest caves of the old Mainland for fallen out of the world (M32).

## 0.0.200 (2026-12-25)

- Gravestones in the graveyard are solid, the iron fence lets shots through between its bars, and berry bushes stop shots by their leaves (L130).
- A sloped roof may hang on a wall by its upper edge (F134).
- "Too close to someone else's building" also says that you can join their party (M31).
- With game v0.7.509. Its page tells the server that you're there only after its first picture, so nothing hurts you before (M30).

## 0.0.199 (2026-12-25)

- Windows: a click in the server's window no longer marks text there, which stopped the whole server until Esc was pressed (`src/window.mjs`). When Windows refuses, the window says what to do.
- With game v0.7.507.

## 0.0.198 (2026-12-25)

- In the first 2 minutes after entering, a page may be silent for 90 seconds instead of 30, as long as its browser answers the server's pings (L129).
- When nobody from outside is heard any more, nothing hurts them until they are, and after 14 seconds they leave the world, so they get back in at the first try. A party whose members are all away waits 15 minutes. The window tells the host (`src/outage.mjs`, L127).
- The page goes out packed with Brotli to browsers that read it, which they say only over `https://`. It is packed once, in the background (L126).
- `sys` has a new kind, `quiet`: a try that found nothing, said again within ten minutes. Only the page reads it (M24).
- `tools/small-character.mjs` makes the character's file small and turns it back (L125).
- With game v0.7.507.

## 0.0.197 (2026-12-25)

- `moved_to` in `server.ini`: whoever still opens an old address is shown the new one. `/api/info` says it as `movedTo` (L121).
- When many load at once, the page goes first, then what you need to walk, then the rest, one friend after the other (L123).
- Shots, bites and blasts go by the shape of boulders, trees and ore veins, with the page's own code (L124).
- "Friendly fire is off" and "Your backpack is full" are sent once in ten minutes (M20). A frightened animal finds its way out of a corner (M21).
- HOSTING.md: moving to a new address, and going back to the old version after an update (L121, L122).
- With game v0.7.506.

## 0.0.196 (2026-12-25)

- Whoever loses the line is said to have "lost the connection". `refuse` with `in_use` tells whether somebody really plays there (L118).
- Beside rocks at sea the server goes along with the page's way to the shore. From a beach out to sea is still refused (L119).
- Mass Healing shows its own look on the friends it heals (F107).
- An animal that is shot from far off runs, and so does a dog that is hit (F113).
- `tools/lag.mjs --all` slows the page itself too, for use in front of `tools/tunnel.mjs` (L111). The log test no longer needs a computer on UTC.
- With game v0.7.505.

## 0.0.195 (2026-12-25)

- Climbing out of the water, as the page does it, is no longer corrected. Everything else is checked as before (L117).
- A raid waits when its owner's connection has gone quiet, and is called off if they don't come back (M17).
- No false warning about the join password when the example file's comment stands behind it.
- With game v0.7.504.

## 0.0.194 (2026-12-25)

- The window and the log use this computer's time. The log starts a new file at midnight here.
- The window says whether joining needs a password, when somebody tried a wrong one, and whether the server was cut off last time. It stays open after `restore` or an error.
- `ban` understands `2 h`, `2 hours` and `45 min`, and asks about a number it doesn't understand.
- A warning when a ` #` or ` ;` cuts the join password short.
- With game v0.7.503 (smaller music).

## 0.0.193 (2026-12-25)

- While somebody from outside the server's home plays, files are sent no faster than the upload takes them, so nobody's blows and steps wait behind a friend who is loading (`src/pace.mjs`, L113).
- With game v0.7.502.

## 0.0.192 (2026-12-25)

- With game v0.7.501: new players start on the Home Island again, not on an empty sea. The server's own code is as in 0.0.191.
- `npm run first-visit` checks that with a real server and the real page.

## 0.0.191 (2026-12-25)

- Limits on what one address may ask before and after signing in, and a new join password ends every login. With a join password set, everybody signs in once more after this update. (L109, PR 922)
- Friends through a tunnel or proxy: own addresses, lines that stay open, pages not sent twice, a warning when `behind_proxy` is missing. `tools/tunnel.mjs` is a small tunnel for testing. (L106, PR 928)
- Zipped files say how big they are unzipped, so that the page can show how far it is. (L107, PR 925)
- Creatures stop 0.5 m from you instead of 0.35 m, still within their reach. (F96, PR 938)

## 0.0.190 (2026-12-24)

- Lava streams don't burn people in a cave below them. (F90, PR 907)
- Under a low cave roof shots and spells aren't refused any more. (F91, PR 908)
- "The server is shutting down. Your character is safe." (L102, PR 911)

## 0.0.189 (2026-12-24)

- Raiders never start close to your chest. (L95, PR 882)
- The notes at level 8, 9 and 10 open online, once for each character: the page answers `noticed`, and characters keep `notices`. (L97, PR 883)
- Less work with creatures far from everybody. (L96, PR 884)
- Others see your helmet of the deep, and the dive spots at Lootalulu and Kyra can be reached. (F81, PR 894)

## 0.0.188 (2026-12-24)

- If the server can't save, nothing you hand over or store is lost or doubled. A new message `unspent`. (L91, PR 867)
- Spells and runes at somebody running round a corner aren't refused on a slow line, and `rune` takes an optional `y`. (L86, PR 865)
- A phone that slept gets back in, and is told if its character was killed. (L92, PR 870)
- Pets cost less. (L90, PR 874)

## 0.0.187 (2026-12-24)

- Experience is shared only by party members within 30 metres and of close levels: the lower one at least two thirds of the higher. (Q58)

## 0.0.186 (2026-12-24)

- When a floor or table goes, what lay on it falls to where you can pick it up. (L83, PR 822)
- Others see your net, hoe or axe in your hand. (L85, PR 823)

## 0.0.185 (2026-12-24)

- Walls stop wands, rods, attack spells and runes. (Q54)
- Raid fires go out when the owner leaves.

## 0.0.184 (2026-12-24)

- Things on a floor somebody built don't crumble, the oldest 100 for each owner, and don't count toward the area's 200. (H8, PR 812)
- Bows and crossbows don't shoot below their level. (H8, PR 812)
- A shot also counts from where you let it fly and at where the target was on your screen, at most 1 second back, for creatures and players. (L78, PR 799)
- Shots allow 10 cm over a creature's head, like the page, and a missed arrow doesn't wake it. (L79, PR 800)
- No fish from water that is too shallow for them. `pluck` takes `at`, the spot of what the game showed. (M11, PR 802)
- `tools/lost-line.mjs` waits for older messages first, so its test is steady on a busy computer. (L76, PR 807)

## 0.0.183 (2026-12-24)

- Creatures' thinking takes about a third less time, with exactly the same result. (L74, PR 787)
- Raiders no longer hunt the owner of the house from their death until they come back to it or hit one. (L72, PR 789)
- Shots more than 6 m up or down count when they are near enough and in sight. (L73, PR 786)
- What spells and runes left on you goes on for up to 2 minutes after a lost connection. `tools/lost-line.mjs` tries 34 kinds of change. (L76, PR 788)

## 0.0.182 (2026-12-24)

- No change to the server itself; it hands out game v0.7.485. (L70, PR 780; L71, PR 779)
- `tools/bots/evening.mjs` plays an evening with eight scripted players and measures the server and a watching page.

## 0.0.181 (2026-12-24)

- A page of another version than the one this server hands out is told to reload. A page from another address still gets in and reads both versions in the chat. (L67, PR 776)
- A test starts a world saved by server 0.0.143 and checks that everything is still there.
- The Oracle says where the creatures of a hunt live. (L69, PR 773) Fickle sells fishing rods and buys fish.

## 0.0.180 (2026-12-24)

- A normal server stop leaves nobody lying outside, as after a crash. Whoever signs off outside themselves still leaves a body. (Q42, PR 771)
- The arbalest, chain bolter, devileye, ironworker and thorn spitter shoot bolts.

## 0.0.179 (2026-12-24)

- The game page on a phone (L66), and more tests. The server itself hasn't changed.

## 0.0.178 (2026-12-24)

- Creatures that crowd each other can't push one through a thin door. Grizzly Adams answers "where". (PR 764)

## 0.0.177 (2026-12-24)

- The game page with new looks for bows, thrown weapons, wands, rods, spellbooks and shields (F52). The server itself hasn't changed.

## 0.0.176 (2026-12-24)

- Captain Seahorse's supplies answer takes a yes, and Harbourmaster Tobias knows the ship to Kyra. (F53, PR 761)

## 0.0.175 (2026-12-24)

- Creatures don't bite or cast through walls and closed doors, and closed doors keep them out. Friends' raid warnings say what the raiders want. (F46, PR 757)

## 0.0.174 (2026-12-24)

- The game page on a phone (L59, second half), and more tests. The server itself hasn't changed.

## 0.0.173 (2026-12-24)

- From the second death in one raid, whoever defends the house wakes up at the area's spawn, not in their bed (F46).
- Pets: the order `recall`, and `foe` on the `pet` line (L63).
- New tool: `tools/unknown-names.mjs`.

## 0.0.172 (2026-12-24)

- Walls and pillars over a stairwell stand as high as the rest of the floor.
- The game page: a model for every sword, knife, axe and club (F52), windows that fit a phone (L59).

## 0.0.171 (2026-12-24)

- Pets and mounts (L63): on and off a mount at once, a dead pet's body, an empty shard takes the nearest pet that fits. New message `soul`.
- Maps: walls and towers that reach the ground on Lootalulu and Settler's Isle (M4, M6).

## 0.0.170 (2026-12-24)

- The game page: the world goes on behind the Quest Log and the menu, and a connection lost while a map loads is made again (F39). The server itself hasn't changed.

## 0.0.169 (2026-12-24)

- More checks on what a page sends (L65). New test: `test/changed-page.test.mjs`.
- A ship's crew never starts in the sea beside it.

## 0.0.168 (2026-12-24)

- The game page lets go of what it no longer shows (L56). New tool: `tools/page-hour.mjs`.

## 0.0.167 (2026-12-24)

- The map of Kyra: 27 walls reach the ground (M3).

## 0.0.166 (2026-12-24)

- Decorations come down with their floor, and on start whatever hangs in the air does (M1). Beds are placed where the page aims, and `inTheWay` in the game's build.js refuses one in the furniture.

## 0.0.165 (2026-12-24)

- `ctx.db.flush()` sends what was saved to the disk every second. `ctx.stopping` keeps a raid's stolen things for the next start. Where you dived is kept in `data.dived` (L62).

## 0.0.164 (2026-12-24)

- `decor` rows say whether a decoration burns and is charred (L60). Texts name the shops that sell arrows (H4).

## 0.0.163 (2026-12-24)

- The safe seconds after dying survive a new connection for two minutes (`rising` in `players.mjs`, M2).

## 0.0.162 (2026-12-24)

- Raids: friends who come late get `start` too, and co-owners who signed off get the report in their saved character. `saved[].owner` in the report: the owner took it back (L57).

## 0.0.161 (2026-12-24)

- What somebody loses over deep water lies on the nearest shore that leads somewhere: `shore()` in the game's `lava-edge.js`, `lost.washed` in `died` (L55). Furniture finds the floor with the game's `Build.over()`, so also in the corners. New places for three rowboats.

## 0.0.160 (2026-12-24)

- Creatures can live on a ship's deck (`deck` in a spawn, `floorSpot()` in the game's `map-spawns.js`): Kyra's pirates (L50). The `party` list says 0 health while a member lies dead, and the chat who died and who leads (L52).

## 0.0.159 (2026-12-24)

- Friends in one house hear of its raids: `whose`, `off` and `saved` in the `raid` message. Beds come down with their floor (`adrift()` in the game's `build.js`). (L51)

## 0.0.158 (2026-12-24)

- Whoever dies can't be hurt until their screen has cleared and 3 seconds after (`safe()` in `players.mjs`), and what they lose comes to rest where it can be reached (`restsAt()` in `hazards.mjs`). (L48)

## 0.0.157 (2026-12-24)

- The captain buys fish, Farmer John and his catalog buy crops (`sellList` in the game's `app/data/npcs.js`).

## 0.0.156 (2026-12-24)

- Summon Food says "2 hams", not "ham and ham" (`countNames`). The game page v0.7.459: big houses (L46), settings and keys (L47).

## 0.0.155 (2026-12-24)

- Others see how you move and what you do: three new effects, `eat`, `drink` and `tool` (L45). Living creatures no longer vanish from a crowded screen (F29).

## 0.0.154 (2026-12-24)

- The game page v0.7.457: playing with a controller (L41), the crafting bench and the Decor bar (L44). The server itself is as before.

## 0.0.153 (2026-12-24)

- Models and maps go zipped, and an update doesn't make browsers load them again. Up to about 100 MB more memory. (L39)
- Captain Seahorse can be spoken to from 7 m, and he and Fickle sell torches for 2 gold. (L43)

## 0.0.152 (2026-12-24)

- Creatures with 500 health or more drop an Orb of Enchantment, 1 in 100. Cliffs and panning give no gold nuggets or gems any more. Four empty caves on Lootalulu are filled, and cave creatures appear at least 12 m from the stairs where there's room. (CM)

## 0.0.151 (2026-12-24)

- Seven ammo spells for Rangers with Tibia's levels, mana and amounts, and Summon Food for Druids and Rangers. The server picks the food and says what it is. (CM)

## 0.0.150 (2026-12-24)

- Every refusal says what to do about it, and clicks dropped for coming too fast get an answer. (L40, [666](https://github.com/ChocwitMirk/ChocwitMirk/pull/666))

## 0.0.149 (2026-12-24)

- Rangers can cast Summon Arrows and Summon Bolts. ([591](https://github.com/ChocwitMirk/ChocwitMirk/pull/591))
- A server that runs for months tidies up while it runs: logins and log files older than 90 days, farm plots nobody touched for 30 days, and half-made backups. `npm run months` measures such a server. (L38, [659](https://github.com/ChocwitMirk/ChocwitMirk/pull/659))
- A held-back blow counts from when it was due, and a shield that was up before it blocks instead of parrying. (L35, [660](https://github.com/ChocwitMirk/ChocwitMirk/pull/660))
- Destroy Field, Destroy Magic Wall and Disintegrate keep the rune when there is nothing there. (L37, [665](https://github.com/ChocwitMirk/ChocwitMirk/pull/665))

## 0.0.148 (2026-12-23)

- The sounds a player makes reach the players nearby, and a home raid's horn sounds as the raiders arrive. (L34, [653](https://github.com/ChocwitMirk/ChocwitMirk/pull/653))
- Cipfried says that an enchantment can be salvaged. (L33, [651](https://github.com/ChocwitMirk/ChocwitMirk/pull/651))
- No mushrooms grow on a way down into a cave or sewer. (F41)

## 0.0.147 (2026-12-23)

- Raiders find a way round hills to the owner's house and break its doors, and no creature steps through a closed door. (L30, [644](https://github.com/ChocwitMirk/ChocwitMirk/pull/644))
- A spear's thrust uses and trains distance fighting. (L31, [646](https://github.com/ChocwitMirk/ChocwitMirk/pull/646))
- A small ledge in a cliff lets you down. (F37)

## 0.0.146 (2026-12-23)

- Two ways to cheat in fights between players are closed. Holding back your messages for 5 seconds and sending them all at once landed 5 seconds of blows in one moment (20 in the test); now at most 3 reach other players at once, then 8 a second. And answering the server's pings late, or answering ones it never sent, made the Paralyze rune and a raised guard not slow you down; now only real answers count, up to 1 second. Creatures and honest slow connections are as before. ([PR 645](https://github.com/ChocwitMirk/ChocwitMirk/pull/645))

## 0.0.145 (2026-12-23)

- The message when you light a torch or lamp names it without "lit". (F40)

## 0.0.144 (2026-12-23)

- **L29** `/help` lists the chat commands, only for the one who asks. A full bag points to Captain Seahorse, and he says where the rats are. ([PR 634](https://github.com/ChocwitMirk/ChocwitMirk/pull/634))
- **L28** 28 trees, stones and obelisks moved on Lootalulu and Kyra, so the server needs the new maps. `test/looks.test.mjs` finds plants that hang in the air. ([PR 631](https://github.com/ChocwitMirk/ChocwitMirk/pull/631))

## 0.0.143 (2026-12-23)

- **L27** Registrar Quill says that you can ask for the way, and the page counts more jobs. Tests check every distance he gives. ([PR 629](https://github.com/ChocwitMirk/ChocwitMirk/pull/629))
- Kyra's town houses have new walls to walk into, the same as on the page. ([PR 615](https://github.com/ChocwitMirk/ChocwitMirk/pull/615))

## 0.0.142 (2026-12-23)

- **L26** New: `point` (spend a level point), `piece` op `sleep` (make a bed your home), `farm` `swing`, and `re` and `gold` on `sys`. Torches and lamps light in the hand and go out under the sea (`src/lights.mjs`), rain waters plots by the server's clock, and farming says what it did. ([PR 625](https://github.com/ChocwitMirk/ChocwitMirk/pull/625))
- The page's rocks have a slightly different shape to walk into, so the page and the server must have the same version. ([PR 616](https://github.com/ChocwitMirk/ChocwitMirk/pull/616))

## 0.0.141 (2026-12-23)

- **L25** A server stopped by force loses and doubles nothing: a death, a shot and what raiders carry are each one save, and place, health and mana are saved every 5 seconds while they change. `test/crash.test.mjs` kills a real server to check. ([PR 620](https://github.com/ChocwitMirk/ChocwitMirk/pull/620))
- Kyra's lava rocks have a new shape to walk into, the same as on the page. ([PR 612](https://github.com/ChocwitMirk/ChocwitMirk/pull/612))

## 0.0.140 (2026-12-23)

- `CLASS_ROLE` in `app/sim/combat-rules.js`: what a class takes and blocks, how wands grow with magic level and bows with level. Blows between players do half (`PVP_SHARE`).
- No home raids once a player has sailed for the Mainland (`Raids.over()`). One on its way, or going on, ends without taking anything more.

## 0.0.139 (2026-12-23)

Update the page and the server together: the page needs the new `note` messages.

- Farmer John, Professor Nullius and Cipfried stand in Lootalulu's dwarven city (`src/npcs.mjs`), and enchanting works there (`src/tools.mjs`).
- **L21** New `note` kind of the `sys` message: a line for the chat and the screen. ([PR 604](https://github.com/ChocwitMirk/ChocwitMirk/pull/604))
- **L22** Raiders follow only the raid's rules at your walls, pieces land where the outline shows, and `pieces` says what was hit (`hits`). ([PR 606](https://github.com/ChocwitMirk/ChocwitMirk/pull/606))
- **L23** Both map files: a path to the dragon lair, steps and bridges. `test/reach.test.mjs` walks all six maps at the hero's 50 degrees. ([PR 608](https://github.com/ChocwitMirk/ChocwitMirk/pull/608))

## 0.0.138 (2026-12-23)

- Damage follows the game's new rules (`pointPower` in `app/sim/combat-rules.js`, `SHOTS.bow.mul` and `soft`): skills count for more, level points for less.
- **L19** The first arrows and bolts come with the first shot, lines starting with `/` are never said out loud, and `cstun` tells who is stunned
  or worn out. ([PR 592](https://github.com/ChocwitMirk/ChocwitMirk/pull/592))

## 0.0.137 (2026-12-23)

- **L12** Both map files: blocked doors, stairs, piers and houses opened. `test/reach.test.mjs` checks that every place can be reached. ([PR 577](https://github.com/ChocwitMirk/ChocwitMirk/pull/577))
- **L13** Missions, the calling card (new message `card`) and the uncovered map are kept online. ([PR 579](https://github.com/ChocwitMirk/ChocwitMirk/pull/579))
- **L14** Bad connections (`src/late.mjs`): breaks are no flood, you hit things where you saw them, and blows can be parried. Creatures'
  bites land when they do in single player (`src/creature-moves.mjs`). `tools/lag.mjs` makes a bad connection to test with. ([PR 583](https://github.com/ChocwitMirk/ChocwitMirk/pull/583))
- **L15** Many players arriving at once: creatures wake and are told of a few at a time, the nearest first. ([PR 585](https://github.com/ChocwitMirk/ChocwitMirk/pull/585))
- **L16** `fell`, and more shared effects in `fx`: swings, bow draws, cast flashes and strikes. ([PR 586](https://github.com/ChocwitMirk/ChocwitMirk/pull/586))
- **L17** Creatures use their real height and animation times (`shared/creature-bodies.json`), and say what they do (`cdoes`). ([PR 587](https://github.com/ChocwitMirk/ChocwitMirk/pull/587))
- **L18** Caves cost about half as much, and `npm test` runs in under two minutes (`startServer({ areas })`). ([PR 588](https://github.com/ChocwitMirk/ChocwitMirk/pull/588))

## 0.0.136 (2026-12-23)

- Mass Healing heals the caster's party members within 4 m, and the others see it (`fx`, sent by the server).
- Lootalulu's dwarven city is a safe zone: the maps' `safeAreas` now hold it, so creatures keep out and players can sign off there.
- The sea chart can be taken with the giant spider alive. Its nest is 28 m from the chest, and it no longer wakes hunting.

## 0.0.135 (2026-12-23)

- **L11b** The page shares arrows, bolts, spears, stones and strike effects (`fx`, only for show), and `cpoly` tells everyone near which
  creature looks like a chicken and when that ends. ([PR 564](https://github.com/ChocwitMirk/ChocwitMirk/pull/564))

## 0.0.134 (2026-12-23)

- **L11** Cheating in combat: the server follows the game's combos, swing times and class weapons (`src/swings.mjs`), so honest quick
  combos all land and a changed game gains nothing. Parries, mounts and arriving are checked too. ([PR 561](https://github.com/ChocwitMirk/ChocwitMirk/pull/561))

## 0.0.133 (2026-12-23)

- **L10** Many players: `npm run bots -- --hunt` lets bots of every class hunt. 50 of them keep a tick under 50 ms. Creatures are only
  sent when they move or change, and far ones half as often, so players download about 40 to 50% less. ([PR 559](https://github.com/ChocwitMirk/ChocwitMirk/pull/559))

## 0.0.132 (2026-12-23)

- **L9** Players together, compared with single player: a raised shield blocks other players' blows, hard blows stagger, the party
  sees your pings (`pin`), and spells, runes and shared kills use up stamina. ([PR 556](https://github.com/ChocwitMirk/ChocwitMirk/pull/556))

## 0.0.131 (2026-12-23)

- **L8** Pets and mounts, compared with single player: creatures you convinced or raised are told as yours (`pet` with `summon`) and go
  when you leave, and you're warned when a pet is badly hurt. ([PR 554](https://github.com/ChocwitMirk/ChocwitMirk/pull/554))

## 0.0.130 (2026-12-23)

- **L7** All the runes, compared with single player: Paralyze on players, wild growth can be cut (`chop`), fields and walls are told to
  whoever comes later, bombs hurt once at a time, and aiming in first person counts. ([PR 553](https://github.com/ChocwitMirk/ChocwitMirk/pull/553))

## 0.0.129 (2026-12-23)

- **L6** A Druid online, compared with single player: every spell, rod and poison already matched. A healing rune now heals the creature
  you aim at. ([PR 551](https://github.com/ChocwitMirk/ChocwitMirk/pull/551))

## 0.0.128 (2026-12-23)

- **L5** A Sorcerer fights online as in single player: Magic Shield and Protector work against players (`hit` says what the shield took,
  `soak`), and a wand fired at nothing uses its mana. ([PR 549](https://github.com/ChocwitMirk/ChocwitMirk/pull/549))

## 0.0.127 (2026-12-23)

- **L4** A Ranger's shots work online as in single player: arrows, bolts and stones can be picked up again (`arrows.mjs`), how far a bow
  is drawn counts, aimed shots hit what they meet, and walls and rock stop arrows, bolts and spears. ([PR 547](https://github.com/ChocwitMirk/ChocwitMirk/pull/547))

## 0.0.126 (2026-12-23)

- **L3** A Knight fights online as in single player: a sweep hurts everything in its reach and arc, clubs knock back and stun, trained fists can
  stun, and what creatures throw or shoot takes time to land (`thrown`) and can be blocked or parried. ([PR 543](https://github.com/ChocwitMirk/ChocwitMirk/pull/543))

## 0.0.125 (2026-12-23)

- Going back to a backup: type `backups`, then `restore <number>`, in the server window. If the database is damaged and the server cannot start, it says which file to copy where. The old database is always kept.
- Every backup is checked, and a damaged database can no longer push the good copies out. The database is checked at each start.
- The server also backs up when it starts, and keeps the last copy of each day for 14 days. ([PR 566](https://github.com/ChocwitMirk/ChocwitMirk/pull/566))

## 0.0.124 (2026-12-23)

- A body behind a wall, a shut door or cave rock can't be looted: walk around to it (CM's rule). Over a fence and through a window still works. ([PR 565](https://github.com/ChocwitMirk/ChocwitMirk/pull/565))

## 0.0.123 (2026-12-23)

- **CM's answer to Q6** No home raids below level 20, zombie raids from level 30, fire raids from level 40 (game v0.7.425)

## 0.0.122 (2026-12-23)

- Players can change their own password: **Change Password** at your characters, or `POST /api/password`. Every other login of the account ends, and whoever is playing on it is signed out. The `account` command of the server window signs them out too.
- Opened supply drops stay opened after a restart. ([PR 562](https://github.com/ChocwitMirk/ChocwitMirk/pull/562))

## 0.0.121 (2026-12-23)

- Two archery and equipment shops, in the dwarven city and in Kyra's coastal city. They sell bows, ammunition and plain gear and buy
  found gear (CM's request; game v0.7.423). ([PR 548](https://github.com/ChocwitMirk/ChocwitMirk/pull/548))

## 0.0.120 (2026-12-23)

- The raid report counts only what raiders and their fires did to a building, not normal wear (Freddy, F8; game v0.7.422).
  ([PR 546](https://github.com/ChocwitMirk/ChocwitMirk/pull/546))

## 0.0.119 (2026-12-23)

- The Captain's training net works on the Home Island; the check looked at the wrong island (Freddy, F2)

## 0.0.118 (2026-12-23)

- **L2** Spears can be thrown online: they stick in what they hit, fall beside the body, lie where they land, break after 3 to 10 throws and
  can be taken again (`spears.mjs`, game v0.7.421). ([PR 541](https://github.com/ChocwitMirk/ChocwitMirk/pull/541))

## 0.0.117 (2026-12-23)

- **L1** Special arrows and bolts do online what they do in single player: venom poisons, blast hurts everything around, ember burns, rime
  slows and storm jumps to a second creature. A storm arrow no longer uses up two. (game v0.7.420) ([PR 539](https://github.com/ChocwitMirk/ChocwitMirk/pull/539))

## 0.0.116 (2026-12-23)

- **T7** Deer and nomads spread out over their whole island, as in single player, instead of standing bunched up. The page and the
  server share the rule now (`spreadSpot` in `app/game/map-spawns.js`). ([PR 531](https://github.com/ChocwitMirk/ChocwitMirk/pull/531))

## 0.0.115 (2026-12-22)

- **S73** No signing off and no sleeping in a bed within 60 seconds of a battle, with a creature or a player (CM). The server refuses a
  `bye` and says how long is left (new message `battle`). Closing the game cannot be refused, so then a bed only starts to protect you once
  the 60 seconds are over, and coming back does not end the battle. The same wait is in single player and rooms (game v0.7.418). ([PR 542](https://github.com/ChocwitMirk/ChocwitMirk/pull/542))

## 0.0.114 (2026-12-22)

- **S43, third security review**, of everything added since 0.0.58. Levitating respects walls, floors and drawbridges; starting training again
  and again gains nothing; the Oracle changes no class in a fight between players or with marked eyes; only the look you were
  given is passed on when you shapeshift; dead players open no drops, and a failed save no longer uses one up; asking for taken
  account names runs out after 40 in an hour. The server window says so when an account becomes an admin. ([PR 533](https://github.com/ChocwitMirk/ChocwitMirk/pull/533))

## 0.0.113 (2026-12-23)

- **CM's answer to Q4** A class you've never played starts with a first weapon in hand: Knight a hand axe, Ranger a bow, Sorcerer a wand of vortex, Druid a
  snakebite rod. `giveFirstWeapon` in the page's `app/data/oracle.js`, used by `becomeClass` (game v0.7.416). A class you already had gets nothing new.

## 0.0.112 (2026-12-23)

- **T8** Test only: the burning test's player pings, as the game does. Before, the server could sign them off after 30 silent
  seconds on a busy computer, and the test failed. ([PR 529](https://github.com/ChocwitMirk/ChocwitMirk/pull/529))

## 0.0.111 (2026-12-23)

- **Freddy's reports.** Loot messages say "2 gold coins", a full backpack points new players to Captain Seahorse's bag, and potion refusals say
  Rangers instead of paladins. The rest is in the game page (v0.7.415), such as the question before you log out where your body can be
  killed. ([PR 527](https://github.com/ChocwitMirk/ChocwitMirk/pull/527))

## 0.0.110 (2026-12-23)

- **S72** Signing off somewhere safe without a bed (you vanish in a puff) now gives no rest while you're away, as CM said:
  no bed recovery. It used to give a quarter. You're told so when you come back. ([PR 525](https://github.com/ChocwitMirk/ChocwitMirk/pull/525))

## 0.0.109 (2026-12-23)

- **S71** Signing off by CM's rules. In a bed, your body lies there and nobody can hurt it, and you get the bed's full
  rest. Somewhere safe without a bed, you vanish in a puff of smoke that those nearby see (`leave` has `puff`). Anywhere
  else the body stays and can be killed, as before. Bodies already lying somewhere safe go, with nothing lost. The online
  page's corner label counts a bed as safe (game v0.7.414). ([PR 523](https://github.com/ChocwitMirk/ChocwitMirk/pull/523))

## 0.0.108 (2026-12-23)

- **C31** New characters start as a level 1 human (`POST /api/characters` takes no class any more), and the Oracle gives and changes classes
  from level 8, each with its own level, skills and things, as in single player. New `class` message in PROTOCOL.md. Characters made
  before keep everything. Needs game v0.7.413. Nobody gets god mode online any more. ([PR 519](https://github.com/ChocwitMirk/ChocwitMirk/pull/519))

## 0.0.107 (2026-12-23)

- **T1** Tests only: the goblin raid test no longer fails now and then. A third goblin could take one of the chest's two things, and a goblin that had
  walked into the base went back to break its wall before it stole. The game was right both times.

## 0.0.106 (2026-12-23)

- **T1** Online, an outfit add-on you took off stays off when you log in again; it used to come back on (game v0.7.412). New test. ([PR 512](https://github.com/ChocwitMirk/ChocwitMirk/pull/512))

## 0.0.105 (2026-12-22)

**S41** `HOSTING.md` has plain steps for a friend joining from another PC, at home or from another home, with what's safe to open and what isn't. The firewall command now opens the port on private networks only. Tried under a plain network address in the browser: logging in, chat and walking work.

## 0.0.104 (2026-12-23)

- **C31** From the Elite PC test: dying online says what you lost; the corner says where a signed-off body can be killed ("No PvP, but unsafe to
  sign off"); `welcome` has `pvpOff` when `pvp = false`; no class line in the online quest log; a tab icon (game v0.7.411). ([PR 503](https://github.com/ChocwitMirk/ChocwitMirk/pull/503))

## 0.0.103 (2026-12-23)

- **C31** The home island quest played online to its end. Fixed: First Mate Gully said his sea chart was lost after you had brought it to him,
  until level 25 (game v0.7.410, single player too). ([PR 501](https://github.com/ChocwitMirk/ChocwitMirk/pull/501))

## 0.0.102 (2026-12-23)

- **S69** From the Elite PC raid test: signing off mid-raid used to lose the report. Now what was stolen by then is
  shown the next time you're home. Raiders held up on the steep bank by the coop, and a scorpion that didn't bite, were
  looked into and are written up in handoff/S69.md (no change). ([PR 499](https://github.com/ChocwitMirk/ChocwitMirk/pull/499))

## 0.0.101 (2026-12-23)

- **C31** Second playthrough of the home island quest online with a new Knight who levels by hunting, fixes so far (game v0.7.409):
  creatures in a cave far below or above you can't find or hit you through the rock; a charged wand shot no longer splashes onto
  creatures on another cave floor; the dwarven halls' people and Pickle and Fickle answer online; on the Mainland the quest box
  shows the home quest instead of the captain's supplies; other players aren't drawn bare while their outfit loads; things on
  the ground beside a person can be picked up; a backpack lost by dying lies as one full backpack. ([PR 498](https://github.com/ChocwitMirk/ChocwitMirk/pull/498))

## 0.0.100 (2026-12-23)

- **S68** Raids played online in a browser: fire raids on a shore base, goblins stealing and getting away, leaving
  mid-raid, a forced wolf pack. Fixed in the game's raid code (game v0.7.408, single player too): the report now counts
  the pieces a raid's fires burnt down after the raiders had gone, and "3 wolves". ([PR 496](https://github.com/ChocwitMirk/ChocwitMirk/pull/496))

## 0.0.99 (2026-12-22)

- **Poisonous creatures poison you.** Half the bites that hurt you from the ten creatures with poison on their melee attack (spiders, Snake,
  Scorpion and so on) now poison, for the strength in the creature data. CM chose half. The rule is `bitePoison` in the game's
  `app/sim/combat-rules.js`, so single player and online share it (game v0.7.407). New test. ([PR 494](https://github.com/ChocwitMirk/ChocwitMirk/pull/494))

## 0.0.98 (2026-12-22)

- **The Oracle's outfit hunts work online (C31).** Ask her about add-ons, hunt what she names, and she gives you the helmet, hood, hat, cape or
  mantle; before, nobody could earn one online. The rules moved to `app/data/addon-hunts.js`, so the game and the server use the same ones.
  New test. ([PR 492](https://github.com/ChocwitMirk/ChocwitMirk/pull/492))

## 0.0.97 (2026-12-22)

- **Other players look the way they dressed (C31).** Before, everyone else was drawn with every helmet and cape on, earned or not, and never
  with their style, hat or colours. New `look.dress`, checked by the server and saved with the character, so your outfit choices are also
  back after logging in again. The Santa hat shows on other players, and sleeping bodies wear the plain outfit. Two reports at the same
  moment (two away raids) now show one after the other. ([PR 489](https://github.com/ChocwitMirk/ChocwitMirk/pull/489))

## 0.0.96 (2026-12-22)

- **S67** Raid fixes from the 0.0.95 playtest, in the game's own raid code, so single player is fixed too (game v0.7.404):
  raiders never start in the sea, a raider stuck short of its exit gets away instead of holding up the next wave, leaving
  the island mid-raid reports what was lost before you left, and "3 cyclopes". ([PR 488](https://github.com/ChocwitMirk/ChocwitMirk/pull/488))

## 0.0.95 (2026-12-22)

- **Home raids played online, and shown in the game's own windows (C31).** New `raid` message: the countdown, what a raider takes, and the
  report (also when you get home after missing one). Fixed: raiders fell asleep, which counted as beaten, when you were over 140 m away
  on the island; what a raider got away with was missing from the report; leaving in the middle now saves what was taken. In single
  player too: raiders taking coins left phantom coins in the chest. New tests for stealing.
  ([PR 484](https://github.com/ChocwitMirk/ChocwitMirk/pull/484))

## 0.0.94 (2026-12-22)

- **S66** Home raids work online, and only while the base's owner is signed in (CM's rule). Goblins, trolls, cyclops, frost
  giants, Emberfang fire-raiders and zombies come for your buildings and stash on the Home Island, run by the game's own
  raid code. Signing off ends a raid or calls off its warning. ([PR 482](https://github.com/ChocwitMirk/ChocwitMirk/pull/482))

## 0.0.93 (2026-12-22)

- **Creatures on mountains above 50 m stand on them now (C31).** Frost trolls on the Mainland and some goblins and wyrms on Kyra were
  placed deep inside the mountain, in single player too, and things dropped up there fell inside it as well. New test.
  ([PR 480](https://github.com/ChocwitMirk/ChocwitMirk/pull/480))

## 0.0.92 (2026-12-22)

- **What the Windows play test found, fixed in the page (C31).** Throwing a snowball online works, and a stone, snowball, arrow or bolt
  that hits nobody is used up (`shoot`, S65). The game no longer rolls a bow shot's miss before the server does. The Santa hat shows
  again, the stash chest gets the E button over a stone further away, and the title screen's date matches the tab's (new test).
  On the server, a convinced or raised creature's blows no longer stop the area's creatures for a tick.
  ([PR 478](https://github.com/ChocwitMirk/ChocwitMirk/pull/478))

## 0.0.91 (2026-12-22)

- **S65** Snowballs can be thrown online: they do no harm, use one up and train distance on a hit. Throwing a stone or
  snowball, or shooting an arrow, at nothing now uses one up too (new `shoot`). Cows, rare fire creatures and shielding from
  fields were checked: they're the same in single player (`handoff/ONLINE-GAPS.md`). ([PR 476](https://github.com/ChocwitMirk/ChocwitMirk/pull/476))

## 0.0.90 (2026-12-22)

- **Grizzly Adams' missions can all be finished on the Mainland (C31).** Two orc camps and a demon were added there for them, and every
  kind of spider counts.
  ([PR 474](https://github.com/ChocwitMirk/ChocwitMirk/pull/474))

## 0.0.89 (2026-12-22)

- **Arriving in a big area no longer freezes the game (C31).** The map worked out every cave of the area in one frame; it takes about
  a tenth of the time now, a little each frame.
  ([PR 471](https://github.com/ChocwitMirk/ChocwitMirk/pull/471))

## 0.0.88 (2026-12-22)

- **Playing online as a new character, part 3 (C31).** Blueberry bushes placed on a map and wild mushrooms can be picked, the Home
  Island's stash chest opens, and the game shows fire on buildings, the water bucket and poison from the server.
  ([PR 469](https://github.com/ChocwitMirk/ChocwitMirk/pull/469))

## 0.0.87 (2026-12-22)

- **S64** Poison works online: poison spiders and other earth spells poison you half the time, a poison field does too, it
  bites every 2 seconds and fades but never kills, and the Antidote rune or an antidote potion cures it. Farm animals are
  left out on purpose, because single player only has them in the testing menu (`handoff/ONLINE-GAPS.md`). ([PR 468](https://github.com/ChocwitMirk/ChocwitMirk/pull/468))

## 0.0.86 (2026-12-22)

- **S63** Fire on buildings works online: Emberfang, Dragon Lord and Demon set wooden and thatch pieces alight, fire spreads
  and burns pieces down or leaves them charred, and the water bucket puts it out (`douse`). `pieces` rows now say `fire` and
  `burnt`. ([PR 467](https://github.com/ChocwitMirk/ChocwitMirk/pull/467))

## 0.0.85 (2026-12-22)

- **Playing online as a new character, part 2 (C31).** The Farmer's Catalog and the Oracle talk online, milking, graves, snowballs
  and digging sand are hooked up in the game, sand above a cave can be dug, and creatures no longer appear on players' buildings.
  ([PR 464](https://github.com/ChocwitMirk/ChocwitMirk/pull/464))

## 0.0.84 (2026-12-22)

No more short hiccups (up to a quarter of a second, about once a minute) from hundreds of creatures coming back in the same instant: one an area comes back in a tick. The hiccups came in with 0.0.82 and were never in a build given to CM.

## 0.0.83 (2026-12-22)

- **S62** Snow piles give snowballs online, and a shovel digs in the sand (a very rare gold coin, bone or worm), as in single
  player. The server now knows what the ground is from the map's painted colours (`ground.mjs`). ([PR 461](https://github.com/ChocwitMirk/ChocwitMirk/pull/461))

## 0.0.82 (2026-12-22)

Online has as many creatures as single player: wildlife between the map's spawn areas, half as many again of the animals and small monsters, the sewer and sea tunnel rats, the sand island's minotaurs, the sheep (now and then a black one) and the quara under the sea. The game page and the server use one list for it, `app/game/map-spawns.js`. Creatures now appear on free, dry ground. Rats in the sewer below you no longer keep the golden falcon away, nor stop you from sleeping in single player (game v0.7.395).

## 0.0.81 (2026-12-22)

- **S61** The milk pail, Lootalulu's graves and the ore and gem veins in its mines work on the server. A dug grave and a
  worked-out vein are that way for everyone until they come back. ([PR 457](https://github.com/ChocwitMirk/ChocwitMirk/pull/457))

## 0.0.80 (2026-12-22)

Bugs found by playing the packaged 0.0.75 with two players and on a real Windows PC: Rookgaard's War Wolf and Orc Spearman spots were empty online (now Wolf and Orc, as in single player); the Chameleon rune failed when a glow was in view (game v0.7.394); supply drops say "25 thatch". `handoff/S41.md` says where to pick up.

## 0.0.79 (2026-12-22)

- **Playing online as a new character (C31).** Small stones, plants and blueberries can be picked by hand, the last runes work
  (Stealth, Antidote, Destroy Field, Destroy Magic Wall, Disintegrate), left click attacks when the browser refuses the mouse
  lock, the "Online" line no longer covers menus, and a reload no longer counts as a freeze. Notes for whoever continues:
  `handoff/C31.md`. ([PR 456](https://github.com/ChocwitMirk/ChocwitMirk/pull/456))

## 0.0.78 (2026-12-22)

- **S60** The last runes work on the server: Antidote, Stealth (creatures don't see you until you attack), Destroy Field,
  Destroy Magic Wall and Disintegrate. A new `cleared` message tells everyone near when fields or walls are taken away.
  ([PR 451](https://github.com/ChocwitMirk/ChocwitMirk/pull/451))

## 0.0.77 (2026-12-22)

- **S30** Whole stacks fit in the safe pockets and come back whole (game v0.7.392; before, the server only took single items). Dying or
  being killed asleep with small stones in hand no longer drops one stone too many. ([PR 452](https://github.com/ChocwitMirk/ChocwitMirk/pull/452))

## 0.0.76 (2026-12-22)

- **S59** Gathering by hand works on the server. That covers ferns, grass, reeds and dry bushes for fiber and thatch,
  the loose stones on beaches and open ground, and blueberry bushes. What you gather is gone for everyone until it grows
  back 5 minutes later. New messages: `pluck` from the client and `plants` from the server. ([PR 450](https://github.com/ChocwitMirk/ChocwitMirk/pull/450))

## 0.0.75 (2026-12-22)

- **S39, S51, S52, S56 and S58, game side, and the home island quest played through** (game v0.7.391) Decorations, the crafting bench with
  its upgrades, Levitate, Magic Rope, Hunter's Eye, Shapeshift, the Chameleon rune and the Beacon of the Fallen work when playing on a
  server, and the others see your disguise. Kills now give training time (the server looked at the wrong field, so the trainers' trial, and
  with it the home island quest, could never be finished). Training is saved once a second or at the next action instead of on every tick, and
  the game no longer makes your backpack, weapon and shield anew each time the server sends your things. ([PR 449](https://github.com/ChocwitMirk/ChocwitMirk/pull/449))

## 0.0.74 (2026-12-22)

- **S30, C30** You can put down your whole backpack when playing online, with everything in it (game v0.7.390). It lies there for seven
  game days, and whoever opens it takes it, or what fits. ([PR 448](https://github.com/ChocwitMirk/ChocwitMirk/pull/448))

## 0.0.73 (2026-12-22)

- **C30** Treasure and quest chests, phoenix chests, supply drops, the drawbridge toll and lava now work from the game page when playing
  online (game v0.7.389). ([PR 447](https://github.com/ChocwitMirk/ChocwitMirk/pull/447))

## 0.0.72 (2026-12-22)

- **S58** The Beacon of the Fallen works on the server. The server remembers where you last died, and the spell works
  when that body is on the same map and less than an hour old, as in the game. ([PR 446](https://github.com/ChocwitMirk/ChocwitMirk/pull/446))

## 0.0.71 (2026-12-22)

- **S57** Swamp water and tar slow you on the server as they do in the game (to 55% and 40% of your speed), so a cheat
  can't run through them at full speed. ([PR 445](https://github.com/ChocwitMirk/ChocwitMirk/pull/445))

## 0.0.70 (2026-12-22)

- **S56** Other players can see disguises on the server: the Shapeshift spell's creature for 30 seconds, and the Chameleon
  rune's look for a minute (the rune works on the server now). The server only shows a disguise after the spell or rune
  really worked. New message `dis` both ways. ([PR 444](https://github.com/ChocwitMirk/ChocwitMirk/pull/444))

## 0.0.69 (2026-12-22)

- **S55** Phoenix chests and supply drops work on the server. They follow the game's own schedule, spots, tiers and loot,
  and the server tells everyone in the area where they are. The first player to open one gets the loot and it's gone for
  everyone, and a supply crate still needs its tier's level. New messages: `airdrop` from the client and `airdrops` from
  the server. ([PR 443](https://github.com/ChocwitMirk/ChocwitMirk/pull/443))

## 0.0.68 (2026-12-22)

- **S54** The drawbridge toll works on the server. Paying 50 gold lowers the New Island's drawbridge for everyone in the
  area for 5 minutes, and it goes up again once nobody is on it. While it's up nobody can walk onto it. New messages:
  `bridge {i}` from the client and `bridge {i, down}` from the server. ([PR 442](https://github.com/ChocwitMirk/ChocwitMirk/pull/442))

## 0.0.67 (2026-12-22)

- **S53** Quest and treasure chests work on the server. That covers the soul shard chest on the Hunting Island, the rope
  and torch in the tunnel to the desert island, and the treasure chests in the deep levels under Lootalulu, which refill
  after a while. A new `chest` message opens the one you stand at. ([PR 441](https://github.com/ChocwitMirk/ChocwitMirk/pull/441))

## 0.0.66 (2026-12-22)

- **S52** Decorations and the crafting bench work on the server. You can place the bench, furniture, trophies, paintings,
  display stands and loot chests, each unlocked as it is offline. At your bench you can craft furniture and loot chest
  kits or the glider, and upgrade worn gear up to +3, which counts in fights on the server. A loot chest opens your chest
  storage, and picking a decoration up gives everything back. ([PR 440](https://github.com/ChocwitMirk/ChocwitMirk/pull/440))

## 0.0.65 (2026-12-22)

- **S36** Lava works on the server. Online the server owns your health, so the game's own lava couldn't hurt you there.
  Now Kyra's lava burns a third of your health every quarter second, as it does offline, and a death there is an
  ordinary death. ([PR 439](https://github.com/ChocwitMirk/ChocwitMirk/pull/439))

## 0.0.64 (2026-12-22)

- **S39** More spells work on the server: Levitate (the server lets you float up or down a ledge for a few seconds where
  you cast it), Magic Rope, Hunter's Eye (once you have rank 3 in the skill tree) and Shapeshift. The Beacon still waits
  for player bodies. ([PR 437](https://github.com/ChocwitMirk/ChocwitMirk/pull/437))

## 0.0.64 (2026-12-22)

- **S31, C30** Captain Seahorse's whole talk is on the server when playing online: his shop sells rods, worms and nets, he tells you what the
  voyage still needs, and he sails you to the Hunting Island, back home, and from level 10 to the Mainland (game v0.7.388).
  ([PR 438](https://github.com/ChocwitMirk/ChocwitMirk/pull/438))

## 0.0.63 (2026-12-22)

- **S45 and S51, game side** The home island quest, the training yards, the voyage supplies and Captain Seahorse's bag and rat job work when
  playing on a server (game v0.7.387). The server now has the captain at the helm of his boat, where the game draws him, so his boat trip
  is no longer refused, and sailing to the Mainland is remembered. ([PR 435](https://github.com/ChocwitMirk/ChocwitMirk/pull/435))

## 0.0.62 (2026-12-22)

- **S39** Burning works on the server. Before, a fire rune's burn did no damage at all after the first hit. Now it hurts the
  creature every 2 seconds as in the game, nearby players see the numbers, and a creature that burns to death gives its
  caster the experience, the loot and mission credit. ([PR 436](https://github.com/ChocwitMirk/ChocwitMirk/pull/436))

## 0.0.61 (2026-12-22)

- **S51** Training stations are solid on the server now, so you can't walk through them, and training rests your stamina at
  the speed of a bed, as it does offline. ([PR 434](https://github.com/ChocwitMirk/ChocwitMirk/pull/434))

## 0.0.60 (2026-12-22)

- **S51** Training yards and the trainers' trial work on the server. Each town's trainer stands at their yard. A new `train`
  message starts training at a station, and the server trains you on its own clock until you step away or run out of
  time. Kills earn training time, and the trial's two hours come once you finish a round at every yard. That also lets
  online players finish chapter 2 of the home island quest. ([PR 433](https://github.com/ChocwitMirk/ChocwitMirk/pull/433))

## 0.0.59 (2026-12-22)

- **S50** The golden falcon works when playing on a server (game v0.7.386): every character gets one, and it flies you to your newest bed
  or home. Admins can teleport with the game's teleport menu or `/goto <area> [x z]` and `/goto <character>`.
  ([PR 432](https://github.com/ChocwitMirk/ChocwitMirk/pull/432))

## 0.0.58 (2026-12-22)

- **S43** Security fixes: fire, energy and poison fields only hurt players their maker may fight, and laying one on somebody counts as an attack. Prison and wall runes can no longer lock in protected players or block a town. Area and wall runes land where you aim them. Fish and conjured runes that go to the chest now stack ([PR 430](https://github.com/ChocwitMirk/ChocwitMirk/pull/430)).

## 0.0.57 (2026-12-22)

- **S45** The home island quest, "A Home of Your Own", works on the server, all five chapters. Registrar Quill, First Mate
  Gully, Harbourmaster Tobias and Old Hester now stand in their towns. The sea chart's giant spider, the island's three
  camps and the lighthouse cave's guards appear for each player who needs them. A new `hq` message opens the chests and
  lights the lighthouse, Gully and Tobias sail you to Settler's Isle, Hester counts what you built and planted, and your
  house chest opens your depot. Chapter 2 still needs the trainers' trial, which isn't on the server yet. ([PR 431](https://github.com/ChocwitMirk/ChocwitMirk/pull/431))

## 0.0.56 (2026-12-22)

- **S38, S47 and S48, game side** Farming, fishing, mining, panning and the skill tree work when playing on a server (game v0.7.385).
  ([PR 429](https://github.com/ChocwitMirk/ChocwitMirk/pull/429))
## 0.0.55 (2026-12-22)

- **S45** The voyage supplies quest works on the server. Rats you kill on the starter island count toward it and always
  drop at least 2 meat. Captain Seahorse tells you how far along you are, and his boat to the Hunting Island won't take you
  until you have 3 rats and 5 meat. The first trip takes the meat. ([PR 428](https://github.com/ChocwitMirk/ChocwitMirk/pull/428))

## 0.0.54 (2026-12-22)

- Farmer John upgrades farm tools and Cipfried enchants them on the server, for the same prices and odds as in the game. The pickaxe finds ore at rock walls, the pan finds things in shallow water, and an upgraded axe or pickaxe gets more wood and stone ([PR 424](https://github.com/ChocwitMirk/ChocwitMirk/pull/424)).

## 0.0.53 (2026-12-22)

- **S45** Professor Nullius and the MIRN ring work on the server. His quest and the recharge errands use the game's own
  talk, with the state saved in your character. While you wear a charged ring, magic hurts you 90% less, and the
  charge runs down only while it is worn. ([PR 427](https://github.com/ChocwitMirk/ChocwitMirk/pull/427))

## 0.0.52 (2026-12-22)

- **S37 and S39, game side** Pets and mounts work when playing on a server (game v0.7.384): catching with a net, taming by feeding, riding,
  orders, names and soul shards, and you see other players ride. Convince Creature and Animate Dead runes work too.
  ([PR 426](https://github.com/ChocwitMirk/ChocwitMirk/pull/426))

## 0.0.51 (2026-12-22)

- **S47** Fishing works on the server with a new `fish` message. The minigame stays in the game. When a try ends, the
  server checks the rod in your hand, that the bobber is over real water within the rod's reach, and the time since the
  last try. Then it trains fishing, uses up the worm, and puts the fish in your backpack (or chest). ([PR 425](https://github.com/ChocwitMirk/ChocwitMirk/pull/425))

## 0.0.50 (2026-12-22)

- **S45** (part) Grizzly Adams' hunting missions work on the server: take a mission, your kills count, and he pays the
  game's reward (experience, gold, and an ability point). Progress is saved with the character.
- **S46** The skill tree works on the server with a new `star` message, using the game's rules: each rank costs an
  ability point and needs the stars before it, and its bonus works at once. ([PR 423](https://github.com/ChocwitMirk/ChocwitMirk/pull/423))

## 0.0.49 (2026-12-22)

- Farming works on the server: dig plots with the hoe, plant, water, harvest by hand or with the scythe, and break plots up. It uses the game's own rules and tool upgrades. Plots are saved and keep growing while you are away or the server is off; only you and your party can use yours ([PR 422](https://github.com/ChocwitMirk/ChocwitMirk/pull/422)).

## 0.0.48 (2026-12-22)

- **S39, game side** Fire, energy and poison fields, magic walls and wild growth from runes show up when playing on a server (game v0.7.383).
  ([PR 421](https://github.com/ChocwitMirk/ChocwitMirk/pull/421))

## 0.0.47 (2026-12-22)

- **S39** (part) Convince creature and animate dead runes work on the server. A convinced creature, or a skeleton risen
  from a body close by, follows and fights for whoever used the rune for 3 minutes, like a pet. You can have 2 at a time,
  or 3 as a sorcerer, druid or necromancer, and convincing costs the game's mana for each kind. Also removed a doubled
  0.0.44 heading in this changelog. ([PR 420](https://github.com/ChocwitMirk/ChocwitMirk/pull/420))

## 0.0.46 (2026-12-22)

- **S43** The attack test no longer fails at random: it builds and drops a few things on purpose before the random messages start. A tree stump now says how long it really takes to grow back, instead of always "about 1 min". ([PR 416](https://github.com/ChocwitMirk/ChocwitMirk/pull/416))

## 0.0.45 (2026-12-22)

- **S39** (part) Magic wall, wild growth and magic prison runes work on the server. Their walls stand for the rune's
  time (20 or 45 seconds), and neither creatures nor players can walk through them. A player can still step out of one
  that rose round them. Players nearby get a new `wall` message to draw them. ([PR 419](https://github.com/ChocwitMirk/ChocwitMirk/pull/419))

## 0.0.44 (2026-12-22)

- **S37** Pets, taming and mounts work on the server, with the game's own rules: catching small creatures with a net, taming
  wolves, bears and sheep with food, pets that follow their owner, fight, gain levels and take orders, soul shards, and
  riding, which other players see. Captain Seahorse's rat job and Necromancer Mortis work online too. The game page can't send these actions yet.
  ([PR 394](https://github.com/ChocwitMirk/ChocwitMirk/pull/394))

## 0.0.43 (2026-12-22)

- **C30, parties and support spells** Playing on a server, the party part of the inventory window works (invite, join, remove, leave, friendly
  fire), `/p <text>` talks to your party, and haste, magic shield, protector and light work (game v0.7.382).
  ([PR 418](https://github.com/ChocwitMirk/ChocwitMirk/pull/418))

## 0.0.42 (2026-12-22)

- **S39** (part) Field runes leave lasting fire, energy and poison fields on the server, as in the game. A field lasts
  2 minutes, and a creature or player standing in it is hurt every 2 seconds, but not inside a protection zone. Kills by
  a field pay whoever made it. Players nearby get a new `field` message to draw it. Magic walls and wild growth (which
  must block movement) are still to come. ([PR 417](https://github.com/ChocwitMirk/ChocwitMirk/pull/417))

## 0.0.41 (2026-12-22)

- **S35, S39 and S23, game side** Playing on a server, players can fight each other with blows, shots, spells and runes, and everyone sees the
  white and red eyes (game v0.7.381). Healing, missile, area, bomb, paralyse, polymorph and drunk runes work, and a raised shield blocks and
  parries. The other runes still wait for the server. ([PR 414](https://github.com/ChocwitMirk/ChocwitMirk/pull/414))

## 0.0.40 (2026-12-22)

- **S39** (part) Buff spells work on the server: Haste, Strong Haste, Charge, Swift Foot, Magic Shield, Protector and
  Practice Light. The player is told with a new `buff` message. A creature's blow now goes through the same steps as in
  the game: the creature-guard perk, Protector, a raised shield, the magic shield (mana takes it first), then a worn shield
  softening it a little and training shielding. ([PR 415](https://github.com/ChocwitMirk/ChocwitMirk/pull/415))

## 0.0.39 (2026-12-22)

- **C30, items and NPCs** Playing on a server, the backpack, equipment, depot chest, things on the ground, shops, the bank and talking to NPCs now go
  through the server and are saved there (game v0.7.380, new module `app/net/server-items.js`). What the game gives or takes by itself (gathering, fishing) doesn't
  count online. An NPC the server doesn't place yet says so instead of asking you to come closer.

## 0.0.38 (2026-12-22)

- **S23** (part) Shield blocking works on the server with a new `block` message. A raised shield, or a two-handed
  sword, axe or club, stops most of a creature's blow from the front, using the game's numbers (more with a better shield
  and more shielding skill, 20% more with Block held). Raised just in time it parries: no damage, and the creature reels
  back. Blocking trains shielding, and `hit` says `blocked` or `parried`. ([PR 413](https://github.com/ChocwitMirk/ChocwitMirk/pull/413))

## 0.0.37 (2026-12-22)

- **S32, game side** Building and gathering work when playing on a server (game v0.7.379): placing, demolishing, repairing, doors, chopping
  and mining all ask the server, and everyone sees the same buildings and stumps. Decorations still wait for the server.
  ([PR 410](https://github.com/ChocwitMirk/ChocwitMirk/pull/410))

## 0.0.36 (2026-12-22)

- **S39** (part) Runes work on the server with a new `rune` message: healing runes (on yourself), missile runes (fire ones
  set the target burning), paralyse, area runes such as the great fireball, bombs (their blast), polymorph and drunk. The
  game's level, magic level, damage and exhaustion rules apply, and each use takes one rune from the backpack. Lasting
  fields and walls, summoning runes, chameleon, stealth and cure are still to come. ([PR 409](https://github.com/ChocwitMirk/ChocwitMirk/pull/409))

## 0.0.35 (2026-12-22)

- **S39, game side** Attack, healing and rune-making spells work when playing on a server (game v0.7.378): the game draws them and the server
  decides the damage, healing and mana. Players who logged out in the wild lie there asleep with their name. Haste, magic shield and the
  other support spells, and runes, still wait for the server. ([PR 408](https://github.com/ChocwitMirk/ChocwitMirk/pull/408))

## 0.0.34 (2026-12-22)

- **S35** Players can fight each other, by the game's rules: on the Mainland, from level 10, outside safe zones, with blows, shots and spells. Attacking an innocent player gives white eyes, and murder gives red eyes and a bounty; both keep you out of town and off the ships, and logging out does not clear them. Party members only hurt each other with friendly fire on. `pvp = false` in `server.ini` turns it all off. Also fixed: creatures that start inside a town got a broken position. ([PR 398](https://github.com/ChocwitMirk/ChocwitMirk/pull/398))

## 0.0.33 (2026-12-22)

- **C20** Playing on a server, the creatures are now the server's: everyone sees the same ones, and the server decides every blow, bite,
  shot, death, experience point and skill (game v0.7.377). Bodies show what you may take, and looting goes through the server. The game's
  own creatures, raids and experience are off online. Spells and runes wait for the server's side. Single player is unchanged.
  ([PR 396](https://github.com/ChocwitMirk/ChocwitMirk/pull/396))

## 0.0.32 (2026-12-22)

- **S39** (part) Spells work on the server, using the game's own spell table, rules and damage rolls. Attack spells
  (single target, waves, beams and rings round you), healing spells (instant, or regeneration over time) and conjuring all
  work. Mana is used up and trains magic level, and each spell's cooldown and the group exhaustion are kept. Kills pay
  experience and drop loot as with weapons. Support and utility spells, runes and spells on other players are still to
  come. ([PR 397](https://github.com/ChocwitMirk/ChocwitMirk/pull/397))

## 0.0.31 (2026-12-22)

- **S33** Logging out is falling asleep, as in the game. In town, in safe zones, on your own islands and below level 10 your body vanishes. Anywhere else it stays, also after a restart, and players from level 10 can kill it: what you carried falls to the ground, and you wake up in town. Hunting now uses stamina: double experience for the first half hour, x1.5 for the next hour and a half, then normal. It comes back while you are away, four times faster by a bed. ([PR 395](https://github.com/ChocwitMirk/ChocwitMirk/pull/395))

## 0.0.30 (2026-12-22)

- **S23** (part) Natural regeneration happens on the server, as in the game: mana comes back at your class's rate, and
  while you're fed you get 1 hit point every 6 seconds. `stats` goes out when a point changes, at most once a second.
  After `died` the server now always sends `area`, even when you wake up in the same area. ([PR 393](https://github.com/ChocwitMirk/ChocwitMirk/pull/393))

## 0.0.29 (2026-12-22)

- **S36** New characters start on the Home Island, as in the game, and can sail on from there. A `server.ini` made before this
  keeps its own `start_area`; change it to `island` there. ([PR 392](https://github.com/ChocwitMirk/ChocwitMirk/pull/392))

## 0.0.28 (2026-12-22)

- **S43** (part) Security check of everything merged so far, with three fixes. A visitor to a Windows server can no longer fill its memory by asking for `INDEX.html` under many spellings. A correct message the server cannot do yet no longer gets a player thrown out. Building and doors are limited to 4 a second. A new test attacks a real server with random messages, floods and broken requests. ([PR 389](https://github.com/ChocwitMirk/ChocwitMirk/pull/389))

## 0.0.27 (2026-12-22)

- **S23** (part) Bows, crossbows, small stones, wands and rods work on the server, with the game's own range, cooldown,
  ammo, damage, hit-chance and wand rules. Each shot uses up an arrow, bolt or stone, or the wand's mana (which trains
  magic level). A charged pulse splashes onto creatures next to the target. Ammo effects (venom, ember, rime, storm, blast)
  and thrown spears are still to come. ([PR 391](https://github.com/ChocwitMirk/ChocwitMirk/pull/391))

## 0.0.26 (2026-12-22)

- **S36, game side** Playing on a server, ships and diving now take you to the other islands (game v0.7.376). The game asks the server,
  shows the sailing screen while the map loads, and stands you where the server says. A trip the server refuses says why. Boats,
  the riding turtles and mine carts inside an area work too. Single player is unchanged. ([PR 388](https://github.com/ChocwitMirk/ChocwitMirk/pull/388))

## 0.0.25 (2026-12-22)

- **S01** Pages load with half the requests: the server answers the file name the game tries first. ([PR 387](https://github.com/ChocwitMirk/ChocwitMirk/pull/387))

## 0.0.24 (2026-12-22)

- **S23** (part) Dying now costs what it costs in the game, using the game's own `deathPenalty`. Below level 8 you lose
  nothing. From level 8 you lose some experience, maybe your backpack with everything in it (and your gold), and maybe
  each worn item. Blessings soften it and are used up. What you lose lies on the ground where you fell, saved in the same
  step. `died` now says what was lost. ([PR 386](https://github.com/ChocwitMirk/ChocwitMirk/pull/386))

## 0.0.23 (2026-12-22)

- **S34** Added parties: invite, join, leave, remove, friendly fire and party chat, with the game's own rules. Members in the same area share
  a kill's experience (20% more for each one past the first), and may use each other's doors and loot. It works in chat right away: `/party`. ([PR 385](https://github.com/ChocwitMirk/ChocwitMirk/pull/385))

## 0.0.22 (2026-12-22)

- **S36** The server now has the Home Island, Lootalulu, Kyra, Settler's Isle and the underwater level as well as Rookgaard, with
  every building, cave and creature. Ships, diving, holes, ladders, doors, the riding turtles and mine carts work on it, and
  nobody can jump to another island without them. It uses the game's own 3D library, three.js, to know what's solid.
  ([PR 371](https://github.com/ChocwitMirk/ChocwitMirk/pull/371))

## 0.0.21 (2026-12-22)

- **S23** (part) Experience for a kill now goes through one hook, `ctx.xpShares(killer, xp, creature)`, which returns
  `[[session, amount], ...]`. By default the killer gets it all; parties (S34) replace it to share. Everyone listed is
  saved with the killer. ([PR 384](https://github.com/ChocwitMirk/ChocwitMirk/pull/384))

## 0.0.20 (2026-12-22)

- **S24** Creatures leave loot on the server: rolled as in the game (`loot_rate` in `server.ini` counts), kept for the killer for 10
  seconds as in Tibia, then for anyone, and saved the moment it is in your backpack. ([PR 383](https://github.com/ChocwitMirk/ChocwitMirk/pull/383))

## 0.0.19 (2026-12-22)

- **S23** (part) Fighting is decided on the server. A melee `attack` is checked (alive, within the blow's reach, no faster
  than one blow every 0.3 s, a real melee move), its damage is rolled with the game's own formula and dealt with the game's
  own creature code. Kills give the monster's experience (times `xp_rate`) and blows train the weapon skill. Creatures' bites
  now cost hit points after armour and shield. A player who dies wakes in their bed, or at the area's spawn, with full
  health. Ranged, wands, spells, PvP and the death penalty are still to come. `attack` has a new optional `move`. ([PR 382](https://github.com/ChocwitMirk/ChocwitMirk/pull/382))

## 0.0.18 (2026-12-22)

- **S32** Added buildings on the server: place, remove, repair and open pieces with the game's own rules, chop trees and mine rocks for
  the materials, and find your house still standing after a restart. Creatures chasing you break through weak walls. Only the
  owner can change a building or use its door, and nobody can build right next to it.
  ([PR 377](https://github.com/ChocwitMirk/ChocwitMirk/pull/377))

## 0.0.17 (2026-12-22)

- **S32** Added buildings on the server: place, remove, repair and open pieces with the game's own rules, chop trees and mine rocks for
  the materials, and find your house still standing after a restart. Creatures chasing you break through weak walls. Only the
  owner can change a building or use its door, and nobody can build right next to it.
  ([PR 377](https://github.com/ChocwitMirk/ChocwitMirk/pull/377))


## 0.0.16 (2026-12-22)

- **G22** (part) The game's formulas for how hard a melee blow lands (weapon, skill, skill tree, class) and how much armour
  and a shield soak a creature's bite moved out of `app/main.js` into `app/sim/combat-rules.js` (game v0.7.374), so the server
  uses the same numbers. Shots, spells, XP and death are still in `main.js`. ([PR 381](https://github.com/ChocwitMirk/ChocwitMirk/pull/381))

## 0.0.15 (2026-12-22)

- **S21** Creatures live on the server. Every Rookgaard spawn point fills with its creature (470 at start), they think with
  the game's own code, hunt the nearest player, bite (sent as `hit` and passed to combat as `creature:hit`), die, and come
  back after their respawn time when nobody stands on their spawn. Players within 90 m are sent `cspawn`, `cs` (10 a second)
  and `cgone`. Only creatures within 140 m of a player think, and the crowd checks use a grid, so a tick with 10 players
  and 440 awake creatures takes about 5 ms. Spawn names with no game creature yet: Orc Spearman, Cat, War Wolf, Bat.
  ([PR 380](https://github.com/ChocwitMirk/ChocwitMirk/pull/380))
## 0.0.14 (2026-12-22)

- **S31** NPCs answer on the server: talk to them, buy and sell in their shops, use the bank, get blessings. The server checks every
  price and coin. The game page does not use it yet (C30). ([PR 379](https://github.com/ChocwitMirk/ChocwitMirk/pull/379))

## 0.0.13 (2026-12-22)

- **S41** The server also starts where nothing can be typed, such as a Windows service, and its start-up line mentions `help`.
  ([PR 374](https://github.com/ChocwitMirk/ChocwitMirk/pull/374))

## 0.0.12 (2026-12-22)

- **C10** The game can play on a server (game v0.7.373): it logs a character in, shows the other players walking, dressed in
  their class outfits and using moves, and does chat, yells, private messages, callouts and spell effects. A lost connection is
  tried again. It's only on when the page is opened from a server or with `?server=<address>`; the single-player save is never
  touched. The login box follows with C11. ([PR 360](https://github.com/ChocwitMirk/ChocwitMirk/pull/360))

## 0.0.11 (2026-12-22)

- **S30** Added the inventory on the server: wear, take off, use potions, food and ammo, drop, pick up, and the depot chest. Items on
  the ground are seen by everyone and survive a restart. Every change is saved in one step, so a crash can't copy or lose an
  item. ([PR 370](https://github.com/ChocwitMirk/ChocwitMirk/pull/370))

## 0.0.10 (2026-12-22)

- **S42** `npm run bots` lets test players log in, walk and chat, and reports how the server copes. 50 players in one spot use
  about 5% of the time the server has, and 9 Mbit a second of upload. ([PR 366](https://github.com/ChocwitMirk/ChocwitMirk/pull/366))

## 0.0.9 (2026-12-22)

- **S40** Added admin commands: who is online, tell everyone something, kick, ban, unban, set a password, save, and shut down
  with a countdown. They work in the server window, and in the game chat for the admins named in `server.ini`. ([PR 368](https://github.com/ChocwitMirk/ChocwitMirk/pull/368))

## 0.0.8 (2026-12-22)

- **G20** Creatures' thinking (noticing you, chasing, fleeing, biting, pets and summons, stuns, knockback, falling, dying) now
  lives in `app/sim/creature-ai.js` in the game page, with no 3D code, and their body data in `app/data/creature-types.js`.
  The game draws them on top, exactly as before (game v0.7.372). The server can now run the same creatures with no screen:
  `test/creature-ai.test.mjs` has a wolf chasing and biting a player in Node. ([PR 362](https://github.com/ChocwitMirk/ChocwitMirk/pull/362))
- **S41** `node tools/smoke.mjs` plays on a running server as two players, to check a finished build. Quick test builds
  (`--no-models`) now keep the map files, which the server needs to start. ([PR 367](https://github.com/ChocwitMirk/ChocwitMirk/pull/367))

## 0.0.7 (2026-12-22)

- **S14** Chat: say, yell, private messages, `/online`, and notices when someone comes or goes. ([PR 359](https://github.com/ChocwitMirk/ChocwitMirk/pull/359))
- **S13** Players walk around together. The server checks every move for speed, walls, floors, deep water and flying, and
  puts anyone who couldn't have got there back. You see players within 90 metres. ([PR 359](https://github.com/ChocwitMirk/ChocwitMirk/pull/359))
- **S12** Rookgaard is built on the server from the game's own map and code: land, walls, upper floors, caves and ladders. ([PR 359](https://github.com/ChocwitMirk/ChocwitMirk/pull/359))
- **S03** Message rules: every message has a checker for its fields, lengths and number ranges, and anything else is refused. ([PR 359](https://github.com/ChocwitMirk/ChocwitMirk/pull/359))

## 0.0.6 (2026-12-22)

- **S41** `npm run build` makes the folder you run: `LootingLegendsServer.exe` (or the Linux program), the game and the server's
  code. `HOSTING.md` explains starting it, letting friends in and backing up. ([PR 365](https://github.com/ChocwitMirk/ChocwitMirk/pull/365))

## 0.0.5 (2026-12-22)

- **S01** The server starts: `npm start` reads `server.ini` (made for you the first time), serves the game page and
  `GET /api/info`, accepts connections on `/ws` with the limits from the protocol, runs the world 20 times a second, saves
  every minute and shuts down cleanly. Other pieces plug in by being there. ([PR 357](https://github.com/ChocwitMirk/ChocwitMirk/pull/357))

## 0.0.4 (2026-12-22)

- **S11** Added characters: list, create and delete them, with name rules and looks limited to what the character has
  unlocked. Position, health and progress are saved every minute, on leaving and when the server stops. ([PR 363](https://github.com/ChocwitMirk/ChocwitMirk/pull/363))

## 0.0.3 (2026-12-22)

- **S10** Added accounts: create one, log in and log out. Passwords are stored as salted scrypt hashes, logins last 24 hours,
  5 wrong passwords a minute per address makes you wait, banned accounts are refused, and the server can ask for a join
  password. ([PR 361](https://github.com/ChocwitMirk/ChocwitMirk/pull/361))

## 0.0.2 (2026-12-22)

- **S02** Added the SQL database: it creates and upgrades its own file, keeps accounts, logins, characters, buildings,
  sleeping bodies and a log, refuses to save an out-of-date character over a newer one, and backs itself up every hour
  (48 kept). ([PR 358](https://github.com/ChocwitMirk/ChocwitMirk/pull/358))

## 0.0.1 (2026-12-22)

- **S00** Set up the server workspace in `server/`: the plan, the rules for AIs, the task board, handoff notes, the
  message and database contracts, and a loader that runs the game's own code in Node (105 of 129 modules load with no
  screen). The live game is untouched. ([PR 355](https://github.com/ChocwitMirk/ChocwitMirk/pull/355))
