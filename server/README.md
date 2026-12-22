# Looting Legends server

The dedicated server for Looting Legends: it runs the world with no screen and keeps accounts and characters in an SQL
database, like an ARK or Tibia server. Work in progress; the live game in `games/looting-legends-playtest/` doesn't
depend on anything here.

- **Working on it?** Read `AGENTS.md` first, then `PLAN.md` and `TASKS.md`.
- **Contracts:** `PROTOCOL.md` (game ↔ server messages), `DATABASE.md` (tables), `WIRING.md` (how the pieces plug together).
- **What changed:** `CHANGELOG.md`.
- **Handoff notes:** `handoff/<TASK-ID>.md`.

```sh
cd server
npm test          # the server's tests (Node 22.13 or newer)
npm run modules   # which game modules run with no screen
```
