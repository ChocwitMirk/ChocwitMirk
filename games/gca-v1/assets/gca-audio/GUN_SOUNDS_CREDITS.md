# GCA V1 — gun, reload and burp / fart sound credits (v1.0.21, Atlas, 12/07/2026)

All clips here were cut by Atlas from recordings that were already in Levi's folders on Elite (nothing was downloaded).
Each source file name follows Pixabay's download pattern `<uploader>-<title>-<id>.mp3`; Pixabay sound effects are under the
**Pixabay Content License** (free to use in games, commercial or not, no attribution required; https://pixabay.com/service/license-summary/).
`freesound_community` is Pixabay's account for sounds imported from Freesound. The page links below are built from the ids and were
not opened (unverified). Processing: trimmed to one shot / one event at its start, 2-4 ms fade-in, faded tail, normalised, mono 44.1 kHz MP3.

| Clip(s) | Source file (folder) | Source page (derived) |
|---|---|---|
| gun_pistol, gun_magnum, gun_smg, gun_rifle (AK), gun_carbine (M4), gun_huntrifle, gun_sniper, gun_shotgun, gun_autoshotgun | v1.0.136: see "Gunshots" below | |
| gun_launcher_01, gun_launcher_02 | 080902_shotgun-39753 (slowed) mixed with freesound_community-woosh_northern87-91714.mp3 | https://pixabay.com/sound-effects/woosh-northern87-91714/ |
| gun_throw_01 | freesound_community-woosh_northern87-91714.mp3 (snd_fx) | as above |
| gun_shell_01 (shell / dry click) | freesound_community-shotgun-shell-ejection-34378.mp3 (snd_fx) | https://pixabay.com/sound-effects/shotgun-shell-ejection-34378/ |
| emote_burp_01 | eritnhut1992-burp-20581.mp3 | https://pixabay.com/sound-effects/burp-20581/ |
| emote_burp_02 | freesound_community-burp-101854.mp3 | https://pixabay.com/sound-effects/burp-101854/ |
| emote_burp_03 | freesound_community-burp-90749.mp3 (1.7 s of silence cut off the front) | https://pixabay.com/sound-effects/burp-90749/ |
| emote_fart_01 | freesound_community-fart-83471.mp3 | https://pixabay.com/sound-effects/fart-83471/ |
| emote_fart_02..04 | freesound_community-fart-noises-83359.mp3 (a 10 s string of farts; three single ones cut out) | https://pixabay.com/sound-effects/fart-noises-83359/ |

Reload sounds use the existing clips 475276 (gun load), 38640 (cocking) and 639572 (pump) unchanged. The explosion is still 6288.
The old shot clips (uzi burst, silenced pistol, AK, USAS, shotgun blast, sniper, woosh) stay in this folder because they are the
sources above; the game no longer plays them for gunshots.

**Baseball bat (v1.0.21):** no new files. The swing plays one of `assets\sfx\whoosh_02 / 05 / 08 / 11.mp3` and a hit plays one of
`assets\sfx\punch_h01..03.mp3` (GCA's existing melee sounds, already credited with the combat set), never the same one twice in a row.
The bat model is made in code (`makeBat()` in GCA_V1.html: a 10-sided lathe, wood colour, black grip tape, red ring); no model file.

**Gunshots (v1.0.136):** mixed by `tools/gca-gunshots/bake.py` from the clips Motorcycle Metalhead Apocalypse uses
(`games/motorcycle-metalhead/assets/audio/`: rifle_cand_1, 2, 3 = M16 burst, rifle_cand_5 = rifle gunshot, rifle_cand_6 = single gunshot,
rifle_cand_7 = short gunshot, shotgun_fire). Every shot has a low, slowed rifle shot under it, except the SMG. The AK, SMG, sniper and auto
shotgun also keep some of their v1.0.21 clip. The recordings behind the v1.0.21 clips, some of which Metalhead's clips match:

| v1.0.21 clip(s) | Source file (folder) | Source page (derived) |
|---|---|---|
| gun_pistol_01, gun_pistol_02 (+7% speed), gun_magnum_01 (84% speed), gun_magnum_02 | freesound_community-single-gunshot-54-40780.mp3 (MotorcycleMetalheadApoloclypse\sound_fx) | https://pixabay.com/sound-effects/single-gunshot-54-40780/ |
| gun_smg_01, gun_smg_02 | freesound_community-072778_fully-automatic-pistol-uzi-39776.mp3 (snd_fx) | https://pixabay.com/sound-effects/072778-fully-automatic-pistol-uzi-39776/ |
| gun_rifle_01..03 (AK-47) | sovetsky_rastov72-ak-47-sound-effect-267042.mp3 (snd_fx) | https://pixabay.com/sound-effects/ak-47-sound-effect-267042/ |
| gun_carbine_01..03 (M4) | freesound_community-m16-rifle-shots-105797.mp3 (MotorcycleMetalheadApoloclypse\sound_fx) | https://pixabay.com/sound-effects/m16-rifle-shots-105797/ |
| gun_huntrifle_01, gun_huntrifle_02 | freesound_community-rifle-gunshot-99749.mp3 (MotorcycleMetalheadApoloclypse\sound_fx) | https://pixabay.com/sound-effects/rifle-gunshot-99749/ |
| gun_sniper_01, gun_sniper_02 | freesound_community-sniper-rifle-5989.mp3 (snd_fx) | https://pixabay.com/sound-effects/sniper-rifle-5989/ |
| gun_shotgun_01 | freesound_community-080902_shotgun-39753.mp3 (MotorcycleMetalheadApoloclypse\sound_fx) | https://pixabay.com/sound-effects/080902-shotgun-39753/ |
| gun_shotgun_02 | universfield-shotgun-blast-352038.mp3 (snd_fx) | https://pixabay.com/sound-effects/shotgun-blast-352038/ |
| gun_autoshotgun_01, gun_autoshotgun_02 | sovetsky_rastov72-usas-12-sound-effect-353937.mp3 (snd_fx) | https://pixabay.com/sound-effects/usas-12-sound-effect-353937/ |

The `arm_*.mp3` sounds (v1.0.221, the ten new weapons, and v1.0.256, the nail gun) are not recordings. `tools/gca-arsenal/bake.py` makes them from scratch.

The `swd_*.mp3` sounds (v1.0.269, the light sword) are not recordings either. `tools/gca-arsenal/sword.py` makes them from scratch.
