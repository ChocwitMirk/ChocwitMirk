# Rules for anyone working on the Looting Legends server

This folder is worked on by several AIs (Claude, ChatGPT, Grok) and people, often at the same time, and often one picks
up where another ran out of usage. These rules keep that from turning into a mess. Read them every time you start.

## Start of every session

The jobs being handed out now are in the top folder's `TASKS.md`. For one of those (T1, T2 and so on), claim it the way that page
says. The steps below are for S, G and C tasks. For the others, leave
the version number and the changelogs to whoever merges.

1. Read, in order: this file, `PLAN.md` (what we're building), `TASKS.md` (the task board), then the handoff note of the
   task you'll work on in `handoff/` if it exists.
2. Pick **one** task from `TASKS.md` whose status is `ready` and whose "needs" are all `done`. Don't pick a task that has
   an open pull request or a handoff note saying someone is on it, unless that note says `paused` (then you continue it).
3. Claim it straight away: create the branch `server/<TASK-ID>-<short-name>` from the latest `main`, copy
   `handoff/TEMPLATE.md` to `handoff/<TASK-ID>.md`, fill in status `in progress`, who you are and the date, push, and open a
   **draft** pull request titled `[<TASK-ID>] <task title>`. That draft pull request is the claim.

## While you work

- Stay inside the files your task lists under "touches". Need to change something outside them? Write it in your handoff
  note under "Needs from others" and tell the person; don't do it yourself.
- The contracts are `PROTOCOL.md` (messages between game and server), `DATABASE.md` (tables) and `WIRING.md` (how
  pieces plug into `src/main.mjs`). Build exactly to them.
  If one has to change, change the contract file in the same pull request and say so at the top of the pull request.
- Push small commits often. Every push must leave `npm test` (run in `server/`) passing.
- Add tests with `node:test` for what you build (`server/test/<area>.test.mjs`). No test framework downloads.
- Plain JavaScript ES modules (`.mjs`), Node 22.13 or newer. The database is Node's built-in `node:sqlite`. The only outside
  packages allowed so far are `ws` (WebSocket server) and `three` 0.160.0 (the 3D library the game page uses, for the shapes
  of the World Editor's models; keep it at the page's version). Ask the person before adding any other package.
- Every SQL query uses `?` placeholders, never text glued into the query.
- Never trust the game client. Anything a client sends is checked on the server (range, speed, cooldown, ownership,
  item exists, enough gold). If a task can't check something yet, write it in the handoff note under "Not checked yet".

## The game page (`games/looting-legends-playtest/index.html`)

- The server reuses the game's own code by cutting modules out of this page (`shared/game-modules.mjs`). Don't copy game
  code into `server/`; load it. `npm run modules` shows which modules run with no screen.
- Only tasks marked **game page** in `TASKS.md` may edit `index.html`. Other threads add game features to this file every
  day, so: start from the latest `main`, keep the change small, merge it fast, and don't reformat or move code you aren't
  changing.
- A game page change must play exactly as before in single player. Bump `VERSION` in the page the way other game
  changes do (pick the next free number on `main` when you open the pull request) and add the usual version comment.
- When you move game rules out of a 3D module, put them in a new module under `app/sim/` that never touches `THREE`,
  `document` or `window`, and add it to `REQUIRED` in `test/game-modules.test.mjs`.

## Before you stop (or run low on usage)

Do this **before** you run out, not after:

1. Commit and push everything, even half-done work (mark it in the commit message as work in progress).
2. Update `handoff/<TASK-ID>.md`: what's done, what's next (as a numbered list someone else can follow), anything surprising,
   how to test it. Set status to `paused` if it isn't finished, or `review` if it is.
3. Leave the pull request as a draft if `paused`; mark it ready for review if `review`.

The next AI should be able to continue from your handoff note and the branch alone, with no other context.

## Finishing a task

- The pull request description says what changed, how you tested it, and anything not checked yet.
- Add your line to the top of `CHANGELOG.md` in the same pull request (date, task id, what changed in plain words), and bump
  `version` in `package.json`.
- When it merges, the person (or the AI merging it) sets the task to `done` in `TASKS.md` and the handoff note to `done`.
  Status changes in `TASKS.md` happen only at merge time, so parallel work never fights over that file.

## If you're ChatGPT, Grok or another assistant without access to the repository

Ask the person to paste you: this file, `PLAN.md`, the task's row from `TASKS.md`, its handoff note, and the contract
files it uses. Write complete files (not fragments), each with its full path, plus the handoff note. The person commits them
to the task's branch.
