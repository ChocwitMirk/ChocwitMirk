# Chocwit Mirk Studios website

- The root of `main` serves the GitHub Pages site at `chocwitmirkgames.com`. Preserve `CNAME` and check the latest remote revision before deploying.
- Keep the approved `assets/bookshelf.png` separate from the game covers. To replace a cover, update the corresponding image in `assets/book-covers/` using artwork or a render from that game. The cover buttons in `index.html` use the existing game catalog. `bookshelf.css` positions the buttons and orange-book hotspot relative to the illustration.
- Books launch in the dedicated viewport player and request fullscreen during the original click. Preserve direct play on iPhone and the existing iPhone/iPad route for Color It Alive. Fullscreen and rotation may resize the running game iframe but must never move it or assign its URL again.
- Keep the homepage focused on the bookshelf. Preserve account, Discord, keyboard shortcuts, game links, and the More Games dialog.
- For website releases, record the rollback revision, check the relevant desktop and mobile interactions, and update the root `CHANGELOG.md`.
- The Looting Legends dedicated server lives in `server/`. Anyone working there follows `server/AGENTS.md`.
- Claude, the new lead, is the main developer of Looting Legends since December 31, 2026, in CM's place (before that Tim, from December 25). Its jobs are handed out in `TASKS.md`. Read it before you start on that game, claim your job there, and update it when you finish or stop.
- Several people work on Plushie Punch-Out at once. Read `games/plushie-punch-out/AGENTS.md` and its `CHANGELOG.md` before you start, and list your job there.
