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

## 2026-11-30 continuation pass — branch code integrated, browser QA pending
- [x] Added eight physical gallery screen meshes, all user-supplied YouTube video mappings, a museum theater, a fallback to YouTube, an `EPISODES · V` directory and `E` / Xbox `A` playback; Xbox `B` and `Escape` close and stop the embedded player. **No live YouTube embedding verification.**
- [x] Added selective back-facing picture orientation audit/correction based on scene plane normals, with `window.museumPosterOrientation` diagnostics. **Not visually confirmed for each picture.**
- [x] Added optional real-GLB Earth/Moon loader in Astronomy, with measured auto-centering and scene pivot, a pedestal, slow 300-second/420-second turns, quiet orbit and soft lights. **The GLBs still need to be uploaded to the branch under `assets/planet-earth.glb` and `assets/moon.glb`; this is not a complete visual integration yet.**
- [x] **V13 local HTML test packaging:** exact working 3D map GLB verified by matching content checksum; includes both real Earth/Moon user GLBs as embedded gzip/base64 and the normal museum UI. Loads unchanged animal/audio/engine assets from working website and isolated staged test script; internet required. **Static checks passed; browser/controller QA remains unverified.**
- [x] Added a set of six different child-friendly museum error stories while preserving the technical error text for adults.
- [ ] Test eight screen placement, look-to-interact prompt, YouTube playback/fallback, modal closure, Xbox controller and mobile-sized dialog.
- [ ] Publish exact uploaded planet GLBs to GitHub staging branch and visually verify old Earth is replaced in Astronomy only.

## Requested — still uncompleted or awaiting asset/visual verification
- [ ] Visually inspect **every** mirrored poster; source code now selectively adjusts back-facing UVs but individual photos still require confirmation and possible hand tuning.
- [ ] Finish the exact uploaded Earth (`planet_earth (1).glb`) and Moon (`moon.glb`) integration: staged JavaScript loader exists, but the two actual binary assets are **not yet in GitHub**.
- [ ] Test whether existing Earth meshes should be removed/hidden in Astronomy only; preserve Earth & Geography exhibit.
- [ ] Enlarge the aquarium safely without breaking the hall connections, floors, collision, and audio areas.
- [ ] Visually and functionally validate the eight staged episode screens after asset deployment; YouTube embedding is subject to uploader permissions.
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
3. Update `games/the-museum/CHANGELOG.md` and `QA_TEST_MATRIX.md`, plus root `CHANGELOG.md` on real website release.
4. Merge only after visually reviewing. Never overwrite remote `main` without checking it has not advanced.
