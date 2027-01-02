# It's Just a Dream: for whoever works on it next

A first-person horror game by Chocwit Mirk Studios. The player is a small child looking for Nana in Marigold House. Plain JavaScript modules and three.js r160, no build step. What is in this folder is what runs. The code `dream` in the orange book opens it.

## Before you change anything
- **Nothing goes on the website without the author's clear yes for that release.** Changes go into the author's private copy first. They play it, send fixes, and then say when it can go live. Ask the author for access to that copy.
- **Ask the author before adding story, dialogue, characters, sounds or endings.** They keep the story notes themselves. Don't write guesses about the story here, in the code, or in the change log: players can read all three.
- Never explain in the game what happened to Nana, who the night nurse is, or why the child is there.
- Only Nana calls the child "Punky" or "Punkin".
- The Leash of Dust is a separate game. It has its own older copy of this one inside as a demo. Leave that copy alone.
- 30 frames a second on an old PC is the goal the author set.

## Where things are
Most files start with a comment saying what they are for.
- `js/main.js`: the loop, the player, saving, picking things up, floating text, being caught. The six original floors have their scripts here.
- `js/dream.js`: `ORDER` is the order of the places. The layouts, looks and scripts of the newer places are here too.
- `js/stages.js`: builds a place: walls, doors, materials. `js/world.js`: baked light and the shared shader, including the eyes in the wallpaper (`EYES`), veins and mist.
- `js/way.js`: the ways from one place to the next. `js/lens.js`: everything done to the picture afterwards. `js/audio.js`: all sound.
- `js/made.js`: most of the furniture, with the detail. `js/props.js`, `js/props2.js`, `js/pieces.js`: the rest of it, Nana's things, the baths. `js/models.js`: loads the author's models.
- Words: `tidy` in `js/main.js` keeps hand-written lines, the prompt and the captions from ever touching on screen, and `say` gives each caption time to be read. Use `X.say`, `X.floatText` and `X.inFront`, and it takes care of itself.
- Anything made for one place has to be let go in `S.dispose`. `js/stages.js` frees what hangs in `S.group`; things attached to the camera or the scene are yours to free.
- `js/last.js`: the last room. Don't describe it in any public place, this file included.
- `lead` in `js/dream.js`: the light over the next door, the reminders and the line on the pause screen (`S.todo`) in the night level. Other levels can set `S.todo` too.
- `clearOf` in `js/dream.js`: whether somebody can stand in a spot without blocking a doorway. Use it for anyone who appears in a hallway.
- `assets/photos.js` are the author's pictures for the walls and `assets/photosbad.js` the author's edited versions. `photo` in `js/props.js` picks which one hangs, by how far gone the place is.
- One file for each scene or person, for example `phone.js`, `paint.js`, `ladies.js`, `burst.js`.
- `assets/`: models, pictures and sounds, stored as text inside `.js` files.

## How to do the usual jobs
- **Developer menu:** pause, type `developer`. Jump to any place or scene, play any sound, watch any transition. Add new places, scenes, sounds and transitions to the lists in `js/dev.js`.
- **New transition:** add it to `VEIL` in `js/way.js` with its own part in the shader, and call `X.way.veil('name', { nx: place })`. Only one runs at a time. Don't go back to a plain fade to black: the author asked for real transitions. Two moments are dark on purpose, because the author wanted them that way: closing your eyes under the bed, and after the bus.
- **New model:** `tools/its-just-a-dream/shrink.py` makes a big `.glb` small enough. Then add its name to `NAMES` in `js/models.js`.
- **The dolls' song:** the dance follows the times in `SONG` and `WORDS` in `js/white.js`. If the recording in `assets/sounds4.js` changes, change those too.
- **Most lines are long, with a lot of code on each.** A `//` comment in the middle of one switches off the rest of the line.

## Testing
In `tools/its-just-a-dream/` (needs Python with Playwright and Chromium):
- `python3 play.py 9000` plays the whole game by script up to the last room and must get there (`["ending", 5, ...]`) with no errors and 0 text overlaps. The last room is left out on purpose, so that nothing here gives it away: ask the author.
- `python3 transitions.py 9001` runs every transition and counts black frames.
- Use a different port each time.
- These run without a graphics card and nobody hears the sound. They say nothing about speed or how it sounds.

## Releasing, after the author's yes
1. Fetch `main` first: other people push to this repository all day.
2. Copy `index.html`, `js`, `assets` and `fonts` into this folder. Leave this file here.
3. Add an entry at the top of the root `CHANGELOG.md` with the rollback revision. Don't give away scares or the ending.
4. Push to `main`. The site updates by itself after a few minutes, longer if other releases are going out.
5. Open a changed file on chocwitmirkgames.com with `?check=1` on the end to see that it is live. Browsers can keep old files for ten minutes; Ctrl+F5 gets the new ones.

To undo a release, restore this folder from the rollback revision in its change log entry.

## Still open
- Licences for some of the supplied sounds are not confirmed. The author has been told.
- Never tested on a real phone or with a real controller.
- Groceries by tulex_art are CC BY 4.0. The credit on the title screen has to stay.
