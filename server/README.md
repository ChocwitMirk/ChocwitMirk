# Looting Legends server

The dedicated server for Looting Legends: it runs the world with no screen and keeps accounts and characters in an SQL
database, like an ARK or Tibia server. Work in progress; the live game in `games/looting-legends-playtest/` doesn't
depend on anything here.

- **Working on it?** Read `AGENTS.md` first, then `PLAN.md` and `TASKS.md`.
- **Contracts:** `PROTOCOL.md` (game ↔ server messages), `DATABASE.md` (tables), `WIRING.md` (how the pieces plug together).
- **Taking over, releasing, or putting a new version on CM's PC?** `../HANDOVER.md`.
- **What changed:** `CHANGELOG.md`.
- **Handoff notes:** `handoff/<TASK-ID>.md`.

```sh
cd server
npm test          # the server's tests (Node 22.13 or newer)
npm run bots      # test players that log in and walk around, to see how many the server can carry
npm run months    # a server that has run for months: how long starting, saving, backups and signing in take, memory and disk
npm run modules   # which game modules run with no screen
```
