# Eyewitness Museum — Master Implementation Checklist

Source of truth: `ChocwitMirk/ChocwitMirk` / `games/the-museum/`, with `main` stable working website preserved.

**Baseline main commit:** `042621d3f930858c0c70c11437083206a6ca5fa7` (2026-11-30). The substantial 3D museum revision was committed `d7681015be56c9318fc431743cc57c17486f693c` (2026-11-28).

**Editor warning:** DO NOT replace `games/the-museum` with the independent episode-screening preview at `games/eyewitness-museum` or older standalone Lite / V6–V12 launchers. Keep Xbox controller, GLB asset scripts, four tanks, discoveries, sound and original room arrangement.

## In progress on branch — implementation exists, visual tests not yet passed
- [x] Keep full gamepad, assets, music, original rooms and aquarium code unchanged in museum.js.
- [x] Create adaptive low plinths beneath imported Triceratops, Shepherd, elephant, crocodile, and sports car using measured model footprints. Leave tiger on floor, airplane and birds suspended.
- [x] Ground original volcano cone/lava meshes using world-space bounding boxes.
- [x] Remove two hardcoded rectangular glass/window assemblies on circular T. rex dome, preserve native GLB arches and hall doors.
- [x] Slightly dim overall lighting; add 24 subdued ceiling fixtures that brighten/fade near visitor; gently darken aquarium/Astronomy rooms while occupied.
- [x] Add 19 lightweight translucent blue hanging jellyfish with subtle swaying and light.
- [x] Add popping animal/plane/planet emoji sequence while loading.
- [x] Show T. rex-themed friendly error message while keeping technical error detail available; allow reload.
- [ ] **Visually test** all changes at real running site, including clipping, brightness, floor placement and performance.
- [ ] **Test Xbox controller** A / B / sticks / View / Menu on real hardware after changes.
- [ ] **Test desktop and mobile** and verify exit/return to bookshelf before merging to main.

## Requested — not yet integrated in the protected baseline
- [ ] Correct mirrored / backwards posters **case-by-case** (no blanket UV flip until wall orientation is visually inspected).
- [ ] Replace original Earth with uploaded `planet_earth (1).glb` and Moon with `moon.glb`; slowly rotate and float above pedestals with soft light. Models are in conversation uploads but not yet published as versioned site assets.
- [ ] Test whether existing Earth meshes should be removed/hidden in Astronomy only; preserve Earth & Geography exhibit.
- [ ] Enlarge the aquarium safely without breaking the hall connections, floors, collision, and audio areas.
- [ ] Integrate eight YouTube episodes as accessible physical museum screens; keyboard E and controller A, dialog close and pause. YouTube embedding is subject to uploader permissions.
- [ ] Improve kid-accessible UI controls and labels without sacrificing calm educational tone; avoid flashing lights.
- [ ] Audit pedestal placement against actual pre-existing podium shapes; remove or reposition duplicates only after sight testing.
- [ ] Fix any remaining protrusions near curved dome after checking actual geometry from multiple angles.

## Eight user-supplied episode IDs
| Gallery | YouTube ID |
|---|---|
| Dog / Mammals & Predators | `3q2A2aBw-nA` |
| Dinosaurs / T. rex dome | `0E0y5D5ab5c` |
| Fish / Aquarium | `gBcPylRyvKs` |
| Birds | `0d_5ppyglJI` |
| Reptiles | `WQVHdP7mJbQ` |
| Elephants | `oaWyNUVt-Ko` |
| Planets | `9OWSmnjPeXw` |
| Volcanoes | `ccAcjgaaQ6A` |

## Deployment instructions
1. Compare branch with `main` and any more recent local G: drive edits before merge.
2. Run loading, Xbox, desktop/mobile, museum navigation, all model loads, gallery geometry and video tests.
3. Update `games/the-museum/CHANGELOG.md`, plus root `CHANGELOG.md` on real website release.
4. Merge only after visually reviewing. Never overwrite remote `main` without checking it has not advanced.
