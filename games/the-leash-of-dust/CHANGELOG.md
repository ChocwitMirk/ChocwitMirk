# The Leash of Dust: changelog

Newest first. Each entry says what changed, where, and what was and was not tested. Working rules and a map of the code are in `AGENTS.md`.

## Where things stand (30 December 2026)

| Part | State |
|---|---|
| Chapter 1, The Last Light | Playable |
| Chapter 2, The Static Between Us | Playable |
| Chapter 3, Echoes in the Static | Playable |
| Chapter 4, Pins and Needles | Playable |
| Chapter 5, After the Cold | Playable. The story stops here for now |
| The consciousness scene | Prototype, opened from Chapters in the menu |
| Chapters 6 and 7 | **Next. Not started** |
| Chapters 8 to 13 | Planned |
| Chapters 14 to 18 | Titled only. Do not build them yet |
| Chapters 19 to 33 | Reserved until Tim approves titles |

### Being worked on now

Add a line before you start and take it out when you are done, so nobody does the same work twice.

| Who | What | Since |
|---|---|---|
| | | |

### Known gaps

- Nobody has yet reported testing on a phone, with a controller, or judged the sound by ear. Every check below was made by script in a browser without a graphics card
- Willow's lines in the pump room (Chapter 1) have not been checked in play
- Willow, Dr. Carter, the technician and the workers in sealed suits are stand-ins built from other models. Close up, Dr. Carter and the technician show faint seams at the collar and across the back
- Labels on objects, signs and posters are still placeholder wording
- The walking check for furniture was run on Chapters 2 to 5, not on Chapter 1

---

## 30 December 2026: this folder is now the one real copy

- Tim asked for the game to live on the site, so that changes can be made from anywhere. The page on claude.ai only links here now
- `AGENTS.md` says how to make a change. No change to the game

## 30 December 2026: notes for whoever comes next

- Added this changelog and `AGENTS.md`. No change to the game
- Checked that the game here is the newest version

## 27 December 2026: Chapters 1 to 5 on the website

Pull request 1233. To go back to the version before it, use revision `b76f4ff6`. Everything from "Chapter 3" down to "Lab coats" below reached the website in this one release.

Tested on the website copy: all 16 checkpoints load, voice files load, the demo opens, the menu fits a phone-sized screen on its side.

### Lab coats, and walking round furniture

- Dr. Carter and the technician have models of their own (`js/actors/cast/carter.js`, `technician.js`), made from the coat and clothes of Tim's Lilly model with other heads
- Lilly's coat on the kitchen chair is the same coat, draped by a cloth simulation (`js/chapters/ch01/coat-data.js`)
- People and dogs walk round furniture instead of through it: `route`, `clear` and `taken` in `js/engine/world.js`, used by `js/actors/walker.js` and `js/engine/companion.js`
- The laboratory's long bench, stool and drip stand are solid

Tested: Chapters 2 to 5 played by script, checking every step for people or dogs inside furniture. None found.

### Hands that fit what they hold

- `carry`, `tap` and `touch` in `js/actors/walker.js` put palms and fingers on objects. The object follows the hand. Grips are in `js/engine/grips.js`
- Willow has a grip for each shape she picks up: `HOLD` in `js/actors/hands.js`

Tested: photographed close up in Chapters 3 and 4, and with every object Willow can pick up.

### People and dogs redrawn

- Lilly is Tim's own model. She wears a laboratory coat at work and a cardigan at home (`js/actors/dress.js`)
- Nobody folds their arms any more, because the arms went through the chest
- Light falls correctly on faces and cloth, shapes are rounder, skins are sharper
- The picture no longer drops to a low resolution on a computer that can manage more (`js/main.js`)
- Bright walls no longer stain dark hair red (`js/engine/lens.js`)

### Willow's voice

- 57 important lines in Chapters 1 to 5 are voiced, from Tim's recordings in `audio/voice/`
- Spoken lines sound close, thoughts sound inside her head, and other sound dips while she speaks. Her volume has its own slider in Settings

### Chapters 4 and 5

- Chapter 4: the laboratory, the pairing gate, the examination, the infusion, leaving by keypad
- Chapter 5: the walk home and what follows
- Chapters 1 to 5 run on from one another
- New shared tools: `js/engine/stage.js` (people in a scene, walking beside you), `js/actors/crows.js` (a flock that perches, lifts, circles and lands), `openStreet` in `js/chapters/ch02/index.js` (lends the street to later chapters)

### Fixes from Tim's playthrough

- Arms no longer flip or pass through each other. Marvin sits and kneels properly, in a chair of his own
- Milo stands still while you talk to him
- Words in the world stay clear of walls
- The figure on the roof in Chapter 2 is small and only a silhouette, with Tim's own crow models around him

### Chapter 3, and Chapters 1 and 2 brought in line with the novel

- Chapter 3: the couch, Milo on the stairs, Marvin, tea. The house can be explored first
- Marvin is Tim's own model, 2.45 m tall
- Chapters 1 and 2 use the novel's dialogue and events. The placeholder truck scene is gone
- New sounds from Tim: the mob overhead, dog growls

## 27 December 2026: Chapters 1 and 2 on the website

Commit `9289ddb5`. Orange book, code `lod` or `leash`.

- Willow's house built to Tim's plan: two storeys, all rooms, one fixed layout
- The first level is hazy and dreamlike. The street has smog, drifting ash and film grain, and is nearly empty
- Dialogue lines take turns and stay long enough to read. Past lines are in the Journal
- Settings for film grain, visual distortion, and captions for sounds
