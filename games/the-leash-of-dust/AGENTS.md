# The Leash of Dust: read this before you change anything

A first-person story game for the browser, based on the novel of the same name. Tim wrote the novel and decides about the game. On the website: orange book, code `lod` or `leash`.

Also follow the `AGENTS.md` at the root of this repository. What changed lately, what is next and who is working on what: `CHANGELOG.md` in this folder.

**This repository is public.** Keep story secrets, later-chapter material, passwords, private links and personal details out of the code, comments, commit messages and these notes.

## Rules from Tim

1. The manuscript decides dialogue, events and behaviour. Keep his words. Do not invent spoken lines. The manuscript is not in this repository: ask Tim
2. Do not reveal or explain anything ahead of its chapter, in menus, hints, journal text, labels or comments. If you are unsure whether something is a secret, ask him
3. Build on what is here. Keep the controls, art style, models and the fixed layout of Willow's house
4. Graphics matter on everything. Take pictures of each new scene and check that things line up
5. First person, very little on the screen, and the player can always look around during conversations
6. Every line stays up long enough to read. Nothing cuts it off
7. The street stays nearly empty, with smog and film grain
8. `demo/its-just-a-dream/` stays inside this game. Never remove it
9. Only important Willow lines are voiced
10. The website is updated only when Tim says so

## This is the only copy

Since 30 December 2026 this folder on `main` is the one real copy of the game. The page on claude.ai where it was built only links here now. Never build from an older copy, a chat attachment or another project's folder.

To make a change, from any computer or any Claude session that can reach this repository:

1. Fetch `main` and branch from it
2. Read `CHANGELOG.md` here and add your line to "Being worked on now"
3. Change only the files your job needs, and test (see below)
4. Fetch `main` again and merge it. `git diff --stat origin/main` should list only your files
5. Open a pull request. Merging it into `main` puts it on the website within about ten minutes, so merge when Tim has said yes

Tim keeps a few things privately because they give away later chapters: Willow's recordings for chapters that are not built, some notes on characters, and the scripts that converted the models. Ask him when you need them. When a chapter is built, its recordings come in with it.

## Code map

No build step. Plain JavaScript modules and three.js r160.

- `index.html`: page, menus, styles
- `js/main.js`: menus, settings, input (keyboard and mouse, controller, touch), frame loop, picture quality
- `js/chapters/index.js`: the list of chapters and checkpoints
- `js/chapters/chNN/index.js`: what happens in a chapter. `text.js`: every written line of it
- `js/chapters/ch01/home.js`, `rooms.js`: Willow's house, used by several chapters. `ch02/street.js`: the street. `ch04/lab.js`: the laboratory
- `js/engine/`: `game.js` (player, picking things up), `world.js` (materials, floor plans, finding a way), `stage.js` (people in a scene), `narrate.js` (dialogue), `voice.js` and `voice-lines.js` (Willow's voice), `audio.js`, `lens.js` (glitches, grain, glow), `companion.js` and `bond.js` (Margaux), `save.js`
- `js/actors/`: `roster.js` (who is who, start here), `walker.js` (people), `cast/` (one file for each model), `dress.js` (costumes), `hands.js` (Willow's hands), `shepherd.js` and `quadruped.js` (dogs), `crows.js`
- `js/kit/`: building pieces and furniture

## Adding a chapter

1. Write `js/chapters/chNN/index.js` and `text.js`. Chapter 5 is the shortest example
2. Point its slot in `js/chapters/index.js` to it, with checkpoints
3. Make the chapter before it lead into it
4. It must work with flashing, distortion and camera movement turned down in Settings
5. Change the chapter count on the title screen (`#lead` in `index.html`)

## Things that go wrong easily

- **A line changes and goes silent.** `voice-lines.js` finds a recording by the exact words on the screen. Change both
- **Somebody walks through a table.** Every piece of furniture needs its solid box: `L.box(x, z, width, depth)`
- **Something floats beside a hand.** Never pin an object to a wrist. Use `carry`, `tap` or `touch`, and `HOLD` for Willow
- **Arms go through the chest.** Do not fold them. Use `rest()` or `fold2()`
- **A new model looks lumpy.** Its file needs `tan` (tangents), as the others have. The models were converted from Tim's originals with scripts that he keeps
- **A chapter breaks after a small edit.** Many lines are very long. A `//` comment in the middle of one switches off the rest of it. Use `/* */`
- **The story runs ahead of the words.** Wait with `await g.say.spoken()`

## Testing

Serve the repository root, for example with `python3 -m http.server`, and open `/games/the-leash-of-dust/`.

With `#hold` at the end of the address the game waits for you. In the console, once `window.ready` is true:

- `leash.dev.hold = true` stops the clock
- `await leash.play(leash.CHAPTERS[2], 'tea', true)` opens Chapter 3 at the checkpoint `tea`. The names are in `js/chapters/index.js`
- `leash.step(1/30)` moves time on by one step

Before it goes live: load every checkpoint, play the chapters you touched from start to end, open the demo, and look at the menu at phone size. Then add an entry to `CHANGELOG.md` here and a short one to the `CHANGELOG.md` at the root, with the revision to go back to. Say plainly what you did not test.
