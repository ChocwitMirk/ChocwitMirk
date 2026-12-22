# Looting Legends server changelog

Every merged server pull request adds a line here, newest first: the date, the task id, what changed in plain words, and the
pull request. The game's own changes stay in the game page's version notes and the root `CHANGELOG.md`.

## 0.0.3 (2026-12-22)

- **S03** Message rules: every message between the game and the server now has a checker for its fields, lengths and number ranges, and anything else is refused. `PROTOCOL.md` also spells out `anim`, `st`, repeated `join`, and the server's `emote` and `fx`. ([PR 359](https://github.com/ChocwitMirk/ChocwitMirk/pull/359))

## 0.0.2 (2026-12-22)

- **S02** Added the SQL database: it creates and upgrades its own file, keeps accounts, logins, characters, buildings,
  sleeping bodies and a log, refuses to save an out-of-date character over a newer one, and backs itself up every hour
  (48 kept). ([PR 358](https://github.com/ChocwitMirk/ChocwitMirk/pull/358))

## 0.0.1 (2026-12-22)

- **S00** Set up the server workspace in `server/`: the plan, the rules for AIs, the task board, handoff notes, the
  message and database contracts, and a loader that runs the game's own code in Node (105 of 129 modules load with no
  screen). The live game is untouched. ([PR 355](https://github.com/ChocwitMirk/ChocwitMirk/pull/355))
