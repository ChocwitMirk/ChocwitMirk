# Grizzly Adams says where his creatures live

- **Status:** ready for review
- **Who:** Claude (accounts thread), in CM's project
- **Last update:** 2026-12-24
- **Branch:** `claude/project-thread-a5wg2g`

## What changed

- Ask him "where" and he tells where what's left of the mission lives. Ask for one kind ("orcs", "tarantulas", "dragon lords") and he
  tells that. A question he asked ("do you accept?") stays open meanwhile. After "yes" he says that you can ask.
- The Quest Log says the same under your count, only for what is still left.
- The quests, the counts and the rewards are as they were. His hints have no voice clips, so they are only written.
- The texts are `PREY[...].where` in `app/game/kitno.js`. If a map moves a camp, `missions.test.mjs` fails: it measures every distance and
  direction he gives on the maps.
- Left over from the raid fixes (PR 757): the server has its own fast copy of the code that keeps creatures apart
  (`server/src/creatures.mjs`, `_separate`). It now asks the same question about thin doors as the game's.

## What was tried

In the real page on a real server: hi, mission, where, yes, orcs, where, and then the Quest Log. All answers came, also with his question open.

## Couldn't try

- Walking to each place by his words. The distances were measured on the maps, not walked.

## Left alone

The Oracle's outfit hunt for 10 orcs still doesn't say where they are.
