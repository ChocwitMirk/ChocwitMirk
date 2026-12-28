# Players' own steps: feet that hold the ground

Freddy asked for characters that move believably, so I measured the players' own steps the way I did the creatures', on your own screen and on a friend's. It isn't a job in TASKS.md. How fast anyone moves is unchanged.

## What I found and changed

How fast a foot slides over the ground while it stands on it, in m/s:

| | You move at | Before | Now |
|---|---|---|---|
| Slow walk (stick, deep water) | 1.0 | 0.82 | 0.20 |
| Sneaking | 1.4 | 1.08 | 0.37 |
| Sneaking backwards | 1.0 | 1.23 | 0.27 |
| Straight sideways, walking | 1.75 | 0.82 | 0.34 |
| Straight sideways, running | 4.6 | 2.30 | 1.19 |
| Walking backwards | 1.26 | 0.56 | 0.24 |
| Walking | 1.75 | 0.34 | 0.34 |
| Running | 4.6 | 1.40 | 1.05 |

What is left comes mostly from the moments a foot touches down and lifts off.

- **Sneaking:** the sneaking clip is made for 0.25 m/s, and you sneak at 1.4. The body still does it, tiptoeing as before, but the legs come from the crouched walk (`halfOf` puts two clips together), and they go backwards when you do. The head stays up.
- **Slow steps:** they were half standing, half walking, with steps too long for that.
- **Sideways:** the legs turned at most 70 degrees. Now they turn all the way.
- **Stopping:** the legs snapped together within one to three pictures. They now take about a tenth of a second. The fastest foot while you stop, on average: 12 to 21 m/s before when you run into something, 3 to 7 now.
- **Hills:** one foot stood in the ground and the other in the air. Players now bend a knee and lay their soles along the slope, as creatures have since F145 (`personOnSlope`). Not while you look out of your own eyes.
- **A friend's screen:** friends move a little less evenly there than on their own, and their feet slid for it (0.58 against 0.34 when walking). Their steps now go by how far they really came in each picture: 0.40.
- **Townspeople** never walk. They stand and turn towards you, so there was nothing to mend.

## How it was tested

- By script at 12 speeds forwards and 14 directions sideways and back.
- Online with two players: walking, running, sideways, diagonally, backwards and sneaking, on both screens, and up and down a town's stairs. The foot was on both screens as good as in the script.
- Online with two players, by touch at phone size (390 x 664, in a pretend phone) and with a pretend controller, from a very light push to a full one, sideways and back in first person, and with a push that keeps changing: both screens match and nothing jerks. A very light push (under 0.7 m/s) still dragged the feet, so full steps now start at 0.35 m/s (`SLOW_STEP`): at 0.41 m/s the standing foot slides 0.03 m/s instead of 0.25. At 0.2 m/s and less it still drags a little.
- Pictures bare and in the Knight outfit, on a hill of 25 degrees and on flat sand.
- All 1,099 server tests pass, `unknown-names.mjs` is clean, all 41 test saves load. After that run of the tests I only changed how far the body may sink on a hill, and loaded the saves again.

## Not checked

- A real phone or a real controller.
- Pictures of the feet on the steep stairs of a town, and other outfits with long skirts on a hill.
- Swimming: the feet touch nothing there, so I left it alone.
- The sound of sneaking steps follows the walk's rhythm, as before, so it can be a little beside the feet.

## For whoever merges

Built on PR 1215, which is built on 1212, 1209 and 1181. Merge those first.
