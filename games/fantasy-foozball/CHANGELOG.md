# Fantasy Foozball changelog

## 2026-12-27 — v0.12.8 graphics pass, field and fights (GAME_VER 2026.12.27)
- Contributor: Claude.
- Starting point: main at `c60d0e3e` (v0.12.7); work on `claude/fantasy-foozball-graphics-pass`.
- Files changed: `games/fantasy-foozball/index.html` (4,179,668 bytes; SHA-256 `6bef0cbe7f8d320ef0ed1d1314969c5af86420b207c653f3e97d13ad95ebc5c5`), this changelog.
- Changes: field grass is a deeper, less neon green (`drawField` stripes `#367f33`/`#43923d`), so players stand out. Each player's team disc has a soft contact shadow in the middle (`softTex`). Brawls: the jumbotron is hidden (`jumboParts`); in the brawl fog it showed as a flat purple slab behind the fighters. The arena floor is now solid, with a lit centre, faint rings and a soft edge (`arenaFloorTex`, receives shadows), plus a warm light pool and a contact shadow under each fighter that shrinks when they jump. During brawls the sun's shadow map covers only the arena (±11 instead of ±58), so the fighters' shadows are much crisper; it goes back after the brawl.
- Tests and results: headless Chrome with three.js r128: field and brawl renders before and after, a whole AI brawl to K.O. (blobs removed, jumbotron back, shadow area reset), title demo and replay test with no page errors. Draw calls on the title demo went from 1,106 to 1,116. Not tested on real devices or online.

## 2026-12-24 — v0.12.7 fight cleanup, second pass (GAME_VER 2026.12.24)
- Contributor: Claude.
- Starting point: main at `ec40903` (v0.12.6); work on `claude/fantasy-foozball-fight-polish-2`.
- Files changed: `games/fantasy-foozball/index.html` (4,177,027 bytes; SHA-256 `32136d07d73dbb78b09c70fb1eaf9d070fd30efd1ee9674d2d3a824d3b3d87c4`), this changelog.
- Changes: spinning moves (roundhouse, leg sweep) no longer tip the fighter backwards halfway round; the body's turn is now applied outside its lean during brawls (rig Euler order YXZ, reset to XYZ when the brawl ends). Roundhouse arms swing out for balance instead of wrapping the chest. High kick leans back further and swings the near arm out of the way, so the leg reads. Punches and kicks stretch the hitting limb a little on contact and leave a short swoosh trail (one small mesh per fighter, removed at the end of the brawl). Hit reactions snap in on impact and scale with the hit: gut hits double over with hands to the belly, head hits snap the head back and to a random side. Get-ups go in two beats, sitting up onto a knee and then standing, in the same 0.32 s.
- Tests and results: headless Chrome with three.js r128: frame-by-frame renders of every move for the knight, troll, orc and skeleton, brawls for all five classes, a whole AI brawl to K.O. (trails show, then are removed; limb scale and rig order reset), title demo and replay test with no page errors. Not tested on real devices, controllers or online.

## 2026-12-15 — v0.12.6 model shapes (GAME_VER 2026.12.15k)
- Contributor: Claude.
- Starting point: v0.12.5 on the same branch `claude/fantasy-foozball-character-rework` (PR #258).
- Files changed: `games/fantasy-foozball/index.html` (4,173,259 bytes; SHA-256 `fe1494aec9fdd56608ce3799ef19164cdbe53d55e7b426623079dc74706b312d`), this changelog.
- Changes: orc and troll eyes back to plain black (Freddy). Shaped limbs for every class (`tcapGeo`/`addTCap`): full at the shoulder and hip, slimmer at the elbow and knee, a forearm and calf swell, narrow at the wrist and ankle; skeleton limbs are bone-shaped with knobbly ends. Torsos swell a little at chest height. Wizard gets puffed sleeve tops. The team crest is sized to the emblem and sits in front of the chest.
- Tests and results: headless Chrome with three.js r128: close-ups before and after, skeleton vs orc and troll vs wizard brawls, title demo and replay test with no page errors; draw calls on the title demo about 1,070. Not tested on real devices or online.

## 2026-12-15 — v0.12.5 character rework (GAME_VER 2026.12.15j)
- Contributor: Claude.
- Starting point: branch `claude/fantasy-foozball-cape-club` (PR #257, v0.12.4); work on `claude/fantasy-foozball-character-rework`.
- Files changed: `games/fantasy-foozball/index.html` (4,171,582 bytes; SHA-256 `3bbc440131acc7db8e1eec41ac147c5e75c489ebb96066cac48380315c3083b5`), this changelog.
- Changes: torsos taper toward the waist (`taperGeo`, same UVs so custom jerseys still fit); jerseys with a small team crest on the chest (not on the wizard, whose beard covers it), side stripes and a collar, replacing the plain yellow square (Freddy asked for no numbers); shaped boots with a rounded toe cap and a darker sole for every class; the wizard's robe is longer and flared with a gold hem.
- Tests and results: headless Chrome with three.js r128: front and side close-ups of all five classes before and after; knight vs orc and wizard vs troll brawls; field camera; title demo and replay test with no page errors. Draw calls on the title demo 986 → 1112. Not tested on real devices or online.

## 2026-12-15 — v0.12.4 troll club, skeleton cape, eye whites (GAME_VER 2026.12.15h)
- Contributor: Claude.
- Starting point: branch `claude/fantasy-foozball-character-graphics` (PR #256, v0.12.3); work on `claude/fantasy-foozball-cape-club`.
- Files changed: `games/fantasy-foozball/index.html` (4,169,745 bytes; SHA-256 `b13d4b2748a09bda4e857425e977ecf864ee573bc0aff9e9fd203e76ea0ad119`), this changelog.
- Changes: the troll's club is held in the fist on the forearm (it was on the upper arm and floated off the hand when the elbow bent); troll rope wraps and orc bracers moved to the forearm for the same reason. Skeleton cape is now three hinged, curved cloth panels with a tattered hem and gold clasps; `capeTick()` lifts it with the wearer's speed and runs a wave down the panels (one tiny update per cape per frame, measured at about 0.0015 ms). Eye whites behind the pupils for knight, wizard, orc and troll.
- Tests and results: headless Chrome with three.js r128: close-ups of the troll arm, standing and running capes, faces; skeleton vs troll and troll vs knight brawls; title demo and replay test with no page errors; draw calls 994 → 1038 on the title demo. Not tested on real devices or online.

## 2026-12-15 — v0.12.3 character graphics (GAME_VER 2026.12.15g)
- Contributor: Claude.
- Starting point: branch `claude/fantasy-foozball-wizard-hat` (PR #255, v0.12.2); work on `claude/fantasy-foozball-character-graphics`.
- Files changed: `games/fantasy-foozball/index.html` (4,167,790 bytes; SHA-256 `4226da7ea119f1208b919b97d07c98fcca90cb560c0618073693d7f2a0b96ced`), this changelog.
- Changes: four-step cel shading with a lifted shadow tone (was three hard steps); a soft warm rim light on every character material (`rimLit()` patches the toon shader), including jerseys; eye glints for the knight and wizard; glowing pinpoint pupils in the skeleton's sockets; rosy cheeks on the knight.
- Tests and results: headless Chrome with three.js r128: front and side close-ups of all five classes before and after under the game's lighting, an orc vs wizard brawl, the gameplay camera, title demo and replay test with no page errors. Not tested on real devices or online.

## 2026-12-15 — v0.12.2 wizard hat sits lower (GAME_VER 2026.12.15f)
- Contributor: Claude.
- Starting commit / branch: `856356d` on `main`; work on `claude/fantasy-foozball-wizard-hat`.
- Files changed: `games/fantasy-foozball/index.html` (4,166,887 bytes; SHA-256 `483e0ad40304626c9acb3e6e781db915747315fa4a3cf7faf41bce3ecd15740b`), this changelog.
- Changes: the wizard's hat (brim, band, cone, bent tip and stars) is grouped and sits 0.12 lower on the head; the gold band is slightly wider so the hair no longer pokes through it.
- Tests and results: headless Chrome with three.js r128: front and side close-ups before and after, a wizard vs troll brawl, title demo and replay test with no page errors. Not tested on real devices or online.

## 2026-12-15 — v0.12.1 new hands (GAME_VER 2026.12.15e)
- Contributor: Claude.
- Starting commit / branch: `f9eb8a8` on `main`; work on `claude/fantasy-foozball-hands`.
- Files changed: `games/fantasy-foozball/index.html` (4,166,774 bytes; SHA-256 `d8632e63f56402f9db805f35cd03f59922d46c8db7383e348a9a1d02a400e2a8`), this changelog.
- Changes: arms used to end in a rounded pill a shade off the arm colour, which read as phallic. Every class now has a squared fist that is wider than the wrist, with finger grooves, a thumb and a wrist cuff (knight: dark steel gauntlet cuff, wizard: gold sleeve trim, orc and troll: leather bracers, skeleton: bare bone fist). New `fist()` helper used by `limb()` and `buffArm()`; `cuff` added to the class palette.
- Tests and results: headless Chrome with three.js r128: close-up front and side renders of all five classes before and after; knight vs orc, wizard vs troll and skeleton vs knight brawls; title demo and replay test pass with no page errors. Not tested on real devices or online.

## 2026-12-15 — v0.12.0 visual polish (GAME_VER 2026.12.15d)
- Contributor: Claude.
- Starting point: branch `claude/fantasy-foozball-emotes` (PR #249, v0.11.0); work on `claude/fantasy-foozball-visuals`.
- Files changed: `games/fantasy-foozball/index.html` (4,166,079 bytes; SHA-256 `2471db5b4822e02696cd6070b2647fc6688dbf6ee4cffd2ecc79cec09c3b26ca`), this changelog. The site homepage `index.html` also gains the orange-book code `foozball`.
- Changes: the field no longer blows out to neon lime (it was lit to about 1.6x and clipped); deeper mown grass with blade texture and shaded sidelines; less flat fill light and a stronger key light so players and shadows stand out; darker turf outside the walls; warm glow halos on every torch (hidden during brawls); soft screen vignette; sky and jumbotron keep their exact colours. Rain and snow lighting rebalanced to match.
- Tests and results: headless Chrome with three.js r128: before/after renders of play, wide, low and end-zone views, rain, snow and a knight vs orc brawl; title demo and replay test pass with no page errors. Orange book: `foozball`, ` FoozBall `, `fantasy foozball` (phone width) open the game, wrong codes still show the error, `trash` still opens TrashCraft. Not tested on real devices or online.

## 2026-12-15 — v0.11.0 touchdown emotes and gameplay animations (GAME_VER 2026.12.15c)
- Contributor: Claude.
- Starting point: branch `claude/fantasy-foozball-fight-cleanup` (PR #248, v0.10.1); work on `claude/fantasy-foozball-emotes`. Same build as `studio-projects` branch `claude/fight-animations`.
- Files changed: `games/fantasy-foozball/index.html` (4164824 bytes; SHA-256 `c4999eed58cc2d34a888ef87fa8e9d3b85ab73e77e6d596c4b70b0d79e01bf97`), this changelog.
- Changes: touchdown emotes (GOOD GAME!, TOO EASY!, YOU SUCK!, SEE YA!) on 1-4, D-pad and touch buttons; per-class touchdown dances; the team that got scored on sulks; wrap-up tackle dives; carriers fold over on normal tackles; get up to one knee; coiled late-hit punches and tucked stomps.
- Tests and results: headless Chrome with three.js r128: real key presses fire all four emotes; touch buttons work; CPU team emotes once; title demo and replay run without errors. Not tested on real controllers, phones or online.

## 2026-12-15 — v0.10.1 fight animation cleanup (GAME_VER 2026.12.15b)
- Contributor: Claude.
- Starting commit / branch: `0d6b12a` on `main`; work on `claude/fantasy-foozball-fight-cleanup`. Same build as `studio-projects` branch `claude/fight-animations`.
- Files changed: `games/fantasy-foozball/index.html` (4,155,322 → 4156333 bytes; SHA-256 `d10fd7c820185e9602c02107b404bb8077261b2f55aa760ebe88523f5b1c57e0`), this changelog.
- Changes: punches and kicks use the limb nearest the camera; punches twist and lunge forward instead of pulling back; high kick no longer tips backward; uppercut drives up; knight slash ends level; small knockback steps on hits and blocks. Visual only: hitboxes, timing, damage and AI unchanged.
- Tests and results: headless Chrome with three.js r128, using the game's side-on fight camera, with frame-by-frame renders for all five classes. Not tested on real devices, controllers, phones or online.

## 2026-12-15 — v0.10.0 fight animations (GAME_VER 2026.12.15)
- Contributor: Claude.
- Starting commit / branch: `4a4c7d6` on `main`; work on `claude/fantasy-foozball-fight-animations`. Same build as `studio-projects` branch `claude/fight-animations`.
- Files changed: `games/fantasy-foozball/index.html` (4,147,591 → 4,155,322 bytes; SHA-256 `527617605ff79ff072f7f6af626ce770a9e1a4606bd84543831c3f35aec85fc8`), this changelog.
- Changes: fighters get elbows and knees; per-class fight stances (knight, orc, troll, skeleton, wizard); punches snap the elbow straight, kicks chamber the knee; each class's special has its own motion; new block, hit, knockdown and get-up poses; per-class K.O. celebrations; players also bend elbows and knees on the field; replays record the new joints. Fight rules, timing, damage and AI unchanged. Full notes: `studio-projects/fantasy-foozball/CHANGELOG.md`.
- Tests and results: headless Chrome with three.js r128 (software WebGL): Arena fights for all five classes run without errors; every pose screenshot-checked; title demo runs without errors; replay joint recording checked. Not tested on real devices, controllers, phones or online.
- Next steps: owner play-test on desktop, controller and phone; copy the build to `G:\Game Design\FantasyFoozballs\`.

## 2026-12-01 — Publish v0.9.2 (GAME_VER 2026.12.01c)
- Contributor: Claude.
- Starting commit / branch: `56860b4a24b8a488d5f97abb166286797b75d12a` on `main` (rollback revision); work on `claude/fantasy-foozball-v0.9.2`.
- Files changed: `games/fantasy-foozball/index.html` (4,104,344 → 4,147,591 bytes; SHA-256 `73d47ef540f9bb32d3918607e8885b8721577fad3d3867f02982133327957665`), this changelog, root `index.html` (game frame `allow` gains `screen-wake-lock`), root `CHANGELOG.md`.
- Changes: replaces the 2026-11-14 build (`GAME_VER 2026.11.14b`) with the owner's current build, identical to `G:\Game Design\FantasyFoozballs\Fantasy_Foozball.html` and `studio-projects` `main` (`cbe020a`). Highlights since the old build: working online multiplayer (host-streamed, up to 8 players, 4 per team), local 4-player, Player FX, Giant Mode, halftime +1 point, out-of-bounds markers, whistle on every dead ball, snow end-zone lines, touch auto-tackle, clearer fight HUD, fight specials restored (controller RB, keyboard O, HP+HK, touch SPECIAL button), graphics auto-scaling, full screen, pause on app switch. Full history: `G:\Game Design\FantasyFoozballs\CHANGELOG.md` and `studio-projects/fantasy-foozball/CHANGELOG.md`.
- Tests and results: headless browser with stand-in 3D engine and PeerJS stand-in — game page loads at `/games/fantasy-foozball/` (title screen, version 2026.12.01c, no errors) and inside the homepage `#bookGameFrame` (fullscreen and screen-wake-lock allowed). Gameplay suites run on the same build before publishing: online 1v1 (29 checks), 2v2 and 4v4 online, local 4-player, fight specials 21/21, 2.5-minute stress run. Not tested: real devices/controllers, the public PeerJS server, real 3D rendering.
- Known issues / blockers: quarter-end announcer clip still needs cutting (waiting for the clip script); game loads three.js, PeerJS and fonts from CDNs.
- Next steps: owner play-test on the live site (online across two networks, phone, Xbox controller).

## 2026-11-29 — Development coordination baseline
- Contributor: ChatGPT.
- Published game path: `games/fantasy-foozball/index.html` on `main`, confirmed by UPDATE_THIS_GAME.txt.
- Observed game blob SHA: `95f1058c49857185a9e4ff1debe9f350cef06ecf`.
- Added AGENTS.md and initialized this changelog for shared AI/human development.
- No gameplay code or assets changed.
- Verification: repository and path confirmed; GitHub content retrieval returned no HTML text, and local Windows files were inaccessible. Latest playable build and local/remote equality remain unverified. No gameplay tests performed.
- Next: compare actual remote and local HTML/assets, preserve divergent work, identify last working commit, then reconcile and test before any gameplay edits.

## Entry template
- Date / contributor:
- Starting commit / branch:
- Files changed:
- Changes:
- Tests and results:
- Known issues / blockers:
- Next steps:
