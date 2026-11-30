# Changelog

## 2026-11-30 — Eyewitness Museum episode library preview

- Published an independent Eyewitness Museum **episode screening preview** at `games/eyewitness-museum/index.html`; does not replace or modify the separate `games/the-museum` horror game or root bookshelf.
- Added eight YouTube episode-to-gallery mappings in `games/eyewitness-museum/episodes.json`.
- Documented local first-person museum v6 improvements and incomplete integration in `games/eyewitness-museum/CHANGELOG.md`. The full 3D HTML is not yet published; the user's G: drive cannot be updated from this session.
- Rollback revision before changes: `8844f1c7f830c092b4168b92cad6b63fa1aa48ad`.

## 2026-11-29

- Updated Moonie’s Fun Farm cover with the supplied gameplay screenshot of Moonie in the barnyard.

- Removed the TV arcade, cartridge controls, and arcade sponsor poster from the homepage. The bookshelf is the game launcher on desktop and mobile.

- Books now launch games in fullscreen where supported and in a viewport-filling player otherwise. The player keeps the same game frame through rotation.
- Opening Moonie's Fun Farm from a local copy of the library uses the hosted build so the game can load its split data files.

- Added the approved illustrated bookshelf to the homepage. The four featured games have replaceable cover images sourced from the games and mounted as separate buttons on the center shelf.
- Connected the orange book in the new artwork to the existing More Games dialog.
- Kept the cartridge player, sponsorship, account, iPhone direct play, and the mobile fullscreen and rotation behavior available.
