# City ambience and screams (v1.0.43)

The owner supplied these sound effects (Pixabay / Freesound community uploads, going by the file names). They were trimmed, made mono, loudness-matched and re-encoded for the game.

| Game file | Source file |
|---|---|
| amb_city.mp3 | freesound_community-city-street-downtown-52115.mp3 (first 150 s) |
| amb_crowd.mp3 | kunal_acharjee-people-talking-from-distant-271396.mp3 |
| amb_kids.mp3 | freesound_community-children-playing-14828.mp3 |
| amb_police_radio.mp3 | freesound_community-police-radio-chatter-30048.mp3 |
| fx_heli.mp3 | freesound_community-060376_remote-control-helecopter-85708.mp3 |
| fx_scream_man.mp3 | u_xg7ssi08yr-screaming-man-389826.mp3 |
| fx_scream_frantic.mp3 | phobiix-frantic-screaming-213549.mp3 |
| fx_scream_woman.mp3 | dragon-studio-woman-screaming-sfx-screaming-sound-effect-320169.mp3 |
| fx_scream_scared.mp3 | freesound_community-scared-and-then-scream-82622.mp3 |
| fx_car_explode.mp3 | yafonoob-oh-no-the-car-exploded-10632.mp3 |
| fx_retro_explode.mp3 | driken5482-retro-explode-1-236678.mp3 |
| fx_splatter_explode.mp3 | ragecore29-htf-blood-splatter-explode-478992.mp3 |
| fx_blood_splatter.mp3 | universfield-blood-splatter-122253.mp3 |

**Engines, starters, tyres and the rotor (v1.0.310):** `eng_*`, `start_*` and `tyre_skid` are cut by `tools/gca-engines/bake.py` from recordings already in this folder:
321224 (car idle), 188962 (car), 437781 (V8 idle), 490819 (diesel and the starts), 362035 (race car, also motorcycles), 99317 (motorcycle idle) and 6098 (tyres). The game no longer plays those recordings themselves.
**The helicopter (v1.0.314):** `heli_blades` is cut by the same tool from dragon-studio-helicopter-sound-8d-372463.mp3, which the owner sent (in `tools/gca-engines/src/`). Its name follows Pixabay's download pattern; the page link is built from the name and was not opened (unverified): https://pixabay.com/sound-effects/helicopter-sound-8d-372463/
