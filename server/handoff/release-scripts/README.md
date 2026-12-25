# Scripts for checking a build and for taking pictures

These are the scripts that Claude in CM's project used up to server 0.0.192, handed over on December 25, 2026. They are rough: made for one Linux
computer, with fixed paths, and nothing in the game needs them. The accounts and passwords in them exist only in throwaway test worlds.

**Before the first use**

- They expect the repository in `/home/user/chocwitmirk` and themselves in `/tmp`, so copy them there: `cp server/handoff/release-scripts/* /tmp/`. Somewhere else? Change those two paths.
- They need Playwright with Chromium. The `.exe` runs on Linux through Wine (`winrun.sh`).
- Without the internet inside the browser, the page's two libraries come from `/tmp/cdn`:
  `mkdir -p /tmp/cdn/three /tmp/cdn/peer; cd /tmp/cdn/three; npm pack three@0.160.0; tar xf *.tgz; cd ../peer; npm pack peerjs@1.5.4; tar xf *.tgz`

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
