# Eyewitness Museum — Changelog

## 2026-11-30 — Staged repairs on a protected GitHub branch (not deployed)

**Branch:** `eyewitness-staged-museum-upgrades-20261130`  
**Working main rollback SHA:** `042621d3f930858c0c70c11437083206a6ca5fa7`  
**File modified:** `games/the-museum/museum.js`

- Rebased the work on the real hosted museum JavaScript; preserved gamepad, asset loading, discovery system, real animals, music, and aquarium.
- Removed the pair of hardcoded rectangular glass-window assemblies in the circular T. rex dome; GLB arches untouched.
- Added adaptive pedestal platforms for five imported exhibits, measuring displayed geometry and aligning platform centers to actual bounds.
- Grounded original volcano cone/lava model components by their world-space bounding box.
- Added 24 smooth proximity-response ceiling lamps with slightly less overall ambient lighting and gentle room-specific aquarium/planetarium dimming.
- Added 19 suspended translucent blue jellyfish with subtle animation in Marine Life.
- Added playful rotating emoji loading effects and a dinosaur-themed loading-failure message, with a reload action.

**Verification:** JavaScript syntax parse passed; source still contains controller, asset library, map and audio routines. **No interactive Chrome or physical Xbox QA yet. Do not claim completion or deploy to main based only on syntax.**

**Unfinished:** mirrored pictures, Earth/Moon model publishing, aquarium architecture enlargement, integrated episodes, precise pedestal/model geometry inspections; see `UPGRADE_CHECKLIST.md`.

**Windows G: drive:** not mounted here; update shared copy for Claude from this GitHub changelog when available.
