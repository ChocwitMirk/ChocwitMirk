# Eyewitness Museum — Changelog

## 2026-12-27 — Graphics upgrade

- New `graphics.js`, with `installGraphics()` called after `installDiscoveries()`. It does four things:
  - Builds a PMREM environment from a small skylit room scene.
  - Replaces raw glTF default materials (metalness 1, roughness 1) and computes missing normals: floors get terrazzo with world-space UVs and a roughness map, walls and ceilings get a plaster bump, dome walls get dark plaster and other parts get dark satin trim.
  - Adds one instanced contact-shadow mesh.
  - Sets max anisotropy everywhere.
- Image lighting scales the hemisphere light by .5 and the directional lights by .8, with exposure 1.08. `setGraphicsDetail(false)` (DETAIL: FAST) restores the old lighting. The HIGH pixel ratio cap went from 1.5 to 2.

## 2026-12-25 — Tidy learning stations

- `installFactLecterns` now plans one "learning station" per room (`planStation`): kiosk at the centre slot and fact stands at 3.2-unit spacing, 1.45 from a wall. Each slot needs solid wall ±2.8 behind it (`solidWallAt`), stays 3 from corners and clear of blockers; rows with fewer nearby screens and nearer a wall's middle score better. If no single row fits, two halves are placed, preferring the same wall mirrored across its middle.

## 2026-12-22 — Room themes, displays and interactive exhibits

- New `galleries.js` (loaded before museum.js, run from `installGalleries()` after the episode screens): `galleryThemes` holds each room's colour, header and facts; `installFactLecterns` places slanted fact stands by wall-backed, collision-free sampling and registers them as discoveries.
- `createEpisodeDisplay` replaces the TV build: framed display with label plaque and YouTube thumbnail (fallback title card), or for `projectorRooms` a ceiling projector, drop pole, light beam and 8.4-wide screen.
- `buildRockyVolcano` hides the GLB `Museum_VOLCANO_*` meshes and builds a noise-displaced, vertex-coloured stratovolcano with crater lava, flow tubes and boulders; the eruption starts from its crater. Tree, ant, butterfly, frog, crystal geode, ammonite/nautilus and cactus rebuilt in more detail.
- Mini games: `galleryQuizzes` (2–3 questions per room), `roomGames` (planet order, rock sort, habitat match, fossil dig), DOM overlay `#miniGame`. One kiosk per room takes a lectern spot at least 7 units from any screen. An `interact` callback that returns 'modal' keeps the discovery state open without the fact card; `closeDiscovery` closes the game; gamepad D-pad/A navigate it.
- Discovery entries take an 8th `interact` callback, called when the card opens. Procedural exhibits: ant, butterfly, amethyst, tornado, volcano eruption, ammonite, tree, frog, three habitat dioramas, orrery, tracking eye, nautilus.

## 2026-12-14 — Uniform galleries

- Episode screens are built as slim 16:9 TVs (bezel, back plate, glass layer, standby light) with a canvas player screen per episode. All mount at a 2.7-unit centre line, and photo frames now use the same line.
- `normalizeMuseumCeilings` replaces the ceilings' metallic default material with one matte plaster material.
- Discards `Museum_entry_logo_base/edge`, `Museum_ZONE_*_plinth`, `Museum_skeleton_base/edge`, `Museum_film_camera_base/edge` and `Museum_PHEASANT_*`.

## 2026-12-14 — Aquarium ceiling installation

- `installCeilingJellyfish` replaces the 19 staged jellyfish with 272 instanced, perforated teal blades (one draw call) covering the Marine Life ceiling at 5.9–11.4 units, with one cable line set and four soft teal lights.
- `Museum_DOLPHIN_` meshes are discarded with the other placeholder geometry.

## 2026-12-13 — Gallery cleanup

- Photo orientation is set per frame from the frame's own UV directions and the side it faces (`orientPosterTexture`). The old back-face heuristic now skips these frames.
- `posterMoves` relocates five frames: skeleton to Fossils & Skeletons, eagle and forest to Birds & Jungle, lionfish and reef photos to the Underwater Portholes' clear south walls. The Mammal Gallery frame shows the elephant photo.
- `episodeWallPlan` gives each of the 39 TVs a wall and a bay centre. Screens without a plan entry still use the automatic slot finder.
- Earth is lifted 0.75 units above the pedestal. The Moon orbits at Earth's centre height, 8.8 units from its centre, with its light attached to it.
- Headless Chrome checks passed at desktop and phone widths. Physical Xbox and hands-on visual checks remain open.

## 2026-12-12 — All 39 episode stations (staged)

- Added wall-mounted stations and directory entries for all 39 regular episodes across 15 galleries. Each station retains the larger TV design and a reachable keyboard and controller interaction point.
- Grouped Fish, Shark, Ocean, Seashore, Shell, and Pond and River in the expanded aquarium. Amphibian joins Reptile next door. The Dog Gallery stays dedicated to Dog.
- Kept the eight existing YouTube links and added 26 more. Mountain and Life link to the official Eyewitness channel on Dailymotion. Bear, Island, and Seashore have stations with a clear message until playback sources are supplied.
- Desktop and phone-width Edge checks passed for 39 screens and 39 unique directory entries, all gallery arrival points, aquarium grouping and collision, and the three playback paths. A simulated Xbox session started Flight in the real YouTube player and paused museum music. Physical controller testing remains open.

## 2026-12-12 — Episode controls and exhibit corrections (staged)

- Xbox A selects an episode, then plays or pauses it. Museum music pauses during YouTube playback and resumes according to the visitor's music setting.
- All eight episode TVs mount to gallery walls with four times the previous screen area. Raised and named each TV's interaction prompt at its new location.
- Doubled the Earth display diameter and set the Moon to 27.3% of Earth's diameter. Removed the legacy globes and square podium components while retaining the round pedestal and the Astronomy floor and ceiling.
- Mounted proximity fixtures to their ceilings and excluded the open-air Sports Car Atrium. Replaced its animal photos with a V6 engine and a disc brake.
- Renamed the welcome room and Dog Gallery, removed the elephant photo from Dog Gallery, and moved the rear macaw and bald eagle photo to Birds & Jungle. The entrance macaw stays.
- Edge at desktop and phone widths passed checks for 20 arrivals, four tanks, eight TV approaches, ceiling fixtures, poster placements, and planet cleanup. Real YouTube playback reached playing state on simulated Xbox A and museum music paused. Physical controller testing of this revision is still open.

## 2026-12-12 — Marine Life gallery expansion (staged)

- Widened the Marine Life gallery eastward from 32 to 40 scene units. The matching floor, roof, outer walls, and trim extend together. Both existing doorways stay in place.
- Moved the lionfish and tigerfish tanks, their close-up cameras, and discovery markers toward the new wall.
- Headless Edge checks passed at desktop and phone widths for all 20 gallery arrival points, aquarium doorway and boundary collision, all four tanks, and the eight-episode directory and fallback. Simulated Xbox X, D-pad, A, and B passed. Still pending: physical controller walkthrough, visual review on real devices, and end-to-end YouTube playback.

## 2026-11-30 — V13 portable HTML test assembled (not merged)

- Rebuilt downloadable HTML from the hosted museum UI and **exactly matching** embedded 3D geometry (9,254,032 base64 characters, FNV-1a32 `8b7d3d21`). Unlike old V10–V12 launchers, it **does not fetch and rewrite the hosted page with document.write**.
- Added file-origin handling in staged `museum.js` so user HTML opened with `file://` loads the existing animal/fish/audio scripts from the **unchanged production website**.
- Added an embedded-planet fallback; the downloadable V13 HTML carries the exact user-uploaded `planet_earth (1).glb` and `moon.glb` as gzip/base64 scripts, decoded with existing `unpack()`. GitHub's staging branch still lacks separate raw GLB asset files.
- Published **only an isolated snapshot** `games/eyewitness-museum/staged-preview/museum-v13.js` on `main` (commit `d8b33600151f9d15346bf254b643facbfa82ea9f`), so HTML tests can use the preview JS without unverified large-repository jsDelivr dependencies. Did **not** replace `games/the-museum/index.html` or production `museum.js` / model assets / gamepad code.
- Updated root `CHANGELOG.md` on `main` for this isolated test asset (commit `27e414c8279ef20b43d29af8c882903c5832e3b2`).
- Tested static DOM elements, script path list, inline JavaScript syntax and both GLB gzip payload decompression. An automated Chromium graphical smoke test **did not complete** in this offline tool environment; external network access from local test environment is unavailable. Full Chrome, audio, gamepad, animation, and geometry QA **NOT VERIFIED**.
- The physical aquarium enlargement remains unimplemented. See `QA_TEST_MATRIX.md` and `UPGRADE_CHECKLIST.md`.
- Claude/user can inspect and test `Eyewitness_Museum_V13_Correct_Baseline_Test.html` with internet on, then report screenshots/errors before any merge.


## 2026-11-30 — Stage two: episodes, photos, real planet loader and educational UX (NOT DEPLOYED)

**Branch:** `eyewitness-staged-museum-upgrades-20261130` — continues from the protected, controller-capable `games/the-museum/museum.js` baseline. Live `main` and website left unchanged.

- **Xbox accessibility:** released browser pointer lock and stopped movement when opening the episode directory, and extended the episode directory with Xbox **X** to open, D-pad to choose an episode, **A** to play and **B** to close (source-level integration; not physical-controller tested).
- **Videos:** added eight physical in-room screening surfaces with user-provided YouTube IDs. Uses existing discoverable exhibit markers so keyboard `E` and Xbox `A` can start a documentary; Xbox `B` or Escape closes the theater, resets the iframe URL and stops playback. Added `EPISODES · V` gallery directory plus direct YouTube fallbacks. YouTube embedding permissions/streaming and screen positions NOT yet browser-tested.
- **Wall pictures:** added selective back-facing picture orientation correction based on nearest-room direction and mesh normals. Logs `window.museumPosterOrientation` for review; correction is heuristic and requires visual QA, not a claim that every photo is correct.
- **Earth and Moon:** added an optional, fault-tolerant GLB loader, centering and normalizing arbitrary GLB bounds, new Earth pedestal, slow 300-second Earth rotation, 420-second Moon motion and soft exhibit lamps. **Assets NOT uploaded to GitHub yet.** Requires exactly `assets/planet-earth.glb` and `assets/moon.glb` in the protected branch.
- **Lighting refinement:** changed the quiet-room ambient attenuation to a gentler level and included active aquarium camera mode; avoids overly dark whole-museum transitions. Real browser visual review still required.
- **Kid-friendly error UX:** now chooses from six museum-themed, playful error stories while preserving the technical error text and retry action.
- **Coordination:** updated `UPGRADE_CHECKLIST.md`, added `QA_TEST_MATRIX.md` and `PLANET_ASSET_INSTALL.md` so Claude sees what is done and what is still blocked.
- **Validation performed:** static JavaScript parse checks and source-preservation checks after patches; no full running-site test or physical Xbox test. DO NOT MERGE until QA passes.

**Outstanding:** actual Earth/Moon binary asset commits, all-room picture direction verification, larger aquarium architecture/floor and collisions, visual placement of screens/pedestals/jellyfish/lighting, full Xbox/device QA and approval for the staged PR.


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
