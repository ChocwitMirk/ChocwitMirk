# Eyewitness Museum — development changelog

## 2026-11-30 — v6, YouTube episode integration

### Published to GitHub Pages
- Added `games/eyewitness-museum/index.html`: a separate, eight-episode **screening gallery preview**, not yet the full 3D museum.
- Added `games/eyewitness-museum/episodes.json`: canonical YouTube video IDs and their museum-room assignments.
- Existing `games/the-museum/` horror game and root bookshelf website were not altered.

### Local first-person museum build (not yet hosted)
- Starting source: user-uploaded `Eyewitness_Museum_Lite_Fixed.html`, containing embedded 3D museum geometry and T. rex.
- Output: `Eyewitness_Museum_Episodes_V6.html`, 9.3 MB.
- Added eight freestanding, floor-supported episode displays, `E` to interact, `V` episode directory, in-page YouTube theater, player cleanup on close and escape control.
- Hidden older `ACCENT_VHS_ERA_` frame objects **in the viewer only** to remove obviously unsupported floating displays; original mesh data retained.
- Preserved the T. rex, dome, and existing room positions.
- Dog episode temporarily assigned to Mammals & Predators rather than a new physical room.
- Completed JavaScript syntax check using Node.js 22; **interactive browser test and YouTube embedding checks remain pending**.

### Known unfinished work / do not misrepresent as completed
- New animal/plane/fish uploads have **not** all been converted or installed; generic exhibit stand-ins remain in local HTML.
- Full corridor geometry cleanup, proper collision repair, and precise architectural alignment are **not complete**.
- The 3D walkthrough HTML has **not** been published to the website; only the screening gallery preview and manifest are published.
- Local Windows `G:\` drive inaccessible from this tool session; copy this changelog to the shared studio directory for Claude.
- Before further edits, compare local shared assets and GitHub head, avoid parallel overwrites, test Chrome/Edge and mobile.

### Rollback
- Website `main` before this museum release: `8844f1c7f830c092b4168b92cad6b63fa1aa48ad`.
- This museum's new files are contained under `games/eyewitness-museum/`, so rollback is isolated to that directory.
