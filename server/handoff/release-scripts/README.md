# Scripts for checking a build and for taking pictures

These are the scripts that Claude in CM's project used up to server 0.0.192, handed over on December 25, 2026, and Tim's since then. They are rough: made for one Linux
computer, with fixed paths, and nothing in the game needs them. The accounts and passwords in them exist only in throwaway test worlds.

**Before the first use**

- They expect the repository in `/home/user/chocwitmirk` and themselves in `/tmp`, so copy them there: `cp server/handoff/release-scripts/* /tmp/`. Somewhere else? Change those two paths.
- They need Playwright with Chromium. The `.exe` runs on Linux through Wine (`winrun.sh`).
- Without the internet inside the browser, the page's two libraries come from `/tmp/cdn`:
  `mkdir -p /tmp/cdn/three /tmp/cdn/peer; cd /tmp/cdn/three; npm pack three@0.160.0; tar xf *.tgz; cd ../peer; npm pack peerjs@1.5.4; tar xf *.tgz`

**Checking and merging a release** (Tim's, from v0.7.511 on)

| Script | What it does |
|---|---|
| `checks.sh <repo> <tag>` | All four checks one after another, 15 to 17 minutes: unknown names, first visit, saves, all tests. Run it in the background; `/tmp/out/<tag>-done` appears at the end, and the results lie next to it (`grep "^not ok" <tag>-tests.tap`). `PLAYWRIGHT` is the folder whose `node_modules` has Playwright |
| `merge.sh <pull request> <branch> <tested commit> <version>` | Merges, only after CM's yes. The other games change the shared `CHANGELOG.md` all the time, so GitHub often refuses: this takes in `main`, keeps both entries, sets the rollback revision, and stops if a game file changed since the tested commit |
| `play.mjs` | A real server and a real page in one program, signed in and in the world, with a delay (`LAG=60`). Import from it to try something online. Without a graphics card the page draws about 3 pictures a second, so timing measured there means nothing |
| `phone.mjs <label> [pictures]` | What a finger really hits at six sizes of screen, and pictures |

In `server/`, `node tools/wander.mjs` sends hundreds of bodies over every map and says where the server would pull a player back who did nothing wrong. Run it after a change to
moving, to a map, or to `checkMove`.

**A whole release, as Tim made them from v0.7.520 on.** Once before: `export REPO=<the repository> OUT=/tmp/out PLAYWRIGHT=<folder with Playwright>`, and `gh` signed in. For v0.7.562 that would be:

1. `git checkout -B claude/looting-legends-v0.7.562 origin/main`. For each pull request: `git fetch origin +pull/<n>/head:refs/pr/<n>`, read it (`git diff origin/main...refs/pr/<n>`), `git merge refs/pr/<n>`.
2. `python3 <here>/bump.py 562 253 "what is new, in a few words"`: the version in the page, the server, `TASKS.md` and `HANDOVER.md`. The numbers are the new ones, one higher than what is live.
3. The entries on top of `CHANGELOG.md` and `server/CHANGELOG.md`. In the first write `- Checked: @@CHECKED@@`; that is filled in at the end.
4. `runchecks.sh 562 "Looting Legends v0.7.562"` and wait until `$OUT/v562-done` is there, about 19 minutes. Change nothing in `$REPO` meanwhile.
5. `finish.sh 562 "<what was checked>" "<title of the pull request>" <file with its text>`. It stops unless every check is green and the code is still the tested one. Then it merges and waits for the website.
6. Say so on top of `TASKS.md`. `board.sh` puts the file `/tmp/board.md` there and touches nothing else, so it needs no new checks.

`gh pr create` was refused in Tim's sessions, so these use `gh api`.

**Checking a build**

| Script | What it does |
|---|---|
| `release2.sh <n>` | From the latest `main`: tests, build, zip, a visit to the running `.exe`, `tools/smoke.mjs`, two new players, and the zip's sha256. It makes the branch `my-release` anew, so have nothing unsaved |
| `winrun.sh`, `exerun.sh`, `srv.py`, `srvlong.py` | Start the `.exe` with Wine, run a script against it, and stop it properly with `shutdown` |
| `window.py <folder>` | Types into the running `.exe`'s window as CM would: help, backup, restore, shutdown, and a crash in between |
| `new2.mjs`, `web2.cjs` | Two new players sign up on the running `.exe`, one whose map comes early and one whose map comes late. `npm run first-visit` does the same without the `.exe` |
| `it2.mjs` | One player's bag, chest and equipment, on the page and on the server: are they the same, also after a lost line? |

**Does an old world survive the new version?** This is the check that protects CM's characters. In this order:

1. `prep8.mjs <folder of the OLD build>` makes a world with two characters, and `seed178.mjs <the same folder>` gives one a house.
2. Start the old build. `PORT=7171 TAG=old node exe39a.mjs` writes down what the two own.
3. Stop it, copy its `data` and `server.ini` into the NEW build's folder, and start that one with a join password and `behind_proxy = true` in the copy.
4. `PORT=7272 TAG=new JOIN=<that password> node exe39.mjs` goes in through a pretend tunnel, tries signing in with and without the password, fights, and cuts the line once.
5. Compare `/tmp/state-old.json` with `/tmp/state-new.json`. Level, gold, bag, equipment, chest and house must be the same.

`exe40.mjs` sends ten bots through the pretend tunnel for 40 seconds.

**Pictures of creatures**

Serve the repository with `python3 -m http.server 8123 --bind 127.0.0.1`, `mkdir -p /tmp/ap`, and then `node /tmp/ch.mjs out.jpg "Troll,Chicken,Lion"`: one sheet with each of them, large and in the
game's own light. `ah.mjs` opens the page for it, and is a good start for a picture of anything else: `boot()` first, then `p.evaluate(...)` with the page's own parts in `__T`.
