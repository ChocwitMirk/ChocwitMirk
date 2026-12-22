# Looting Legends server changelog

Every merged server pull request adds a line here, newest first: the date, the task id, what changed in plain words, and the
pull request. The game's own changes stay in the game page's version notes and the root `CHANGELOG.md`.

## 0.0.4 (2026-12-22)

- **G20** Creatures' thinking (noticing you, chasing, fleeing, biting, pets and summons, stuns, knockback, falling, dying) now
  lives in `app/sim/creature-ai.js` in the game page, with no 3D code, and their body data in `app/data/creature-types.js`.
  The game draws them on top, exactly as before (game v0.7.372). The server can now run the same creatures with no screen:
  `test/creature-ai.test.mjs` has a wolf chasing and biting a player in Node. ([PR 362](https://github.com/ChocwitMirk/ChocwitMirk/pull/362))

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
