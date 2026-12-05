# Eyewitness Museum — Manual QA Matrix (protected branch)

**Never deploy or merge until tests pass.** Branch: `eyewitness-staged-museum-upgrades-20261130`; main rollback baseline `042621d3f930858c0c70c11437083206a6ca5fa7`.

| Check | Steps | Status |
|---|---|---|
| Startup | Load museum in desktop Chrome/Edge; loading progress ends with Enter button | NOT TESTED |
| Navigation | Visit gallery map, dome, left/right wings; walk and fly, doors and collisions | NOT TESTED |
| Xbox | Connect controller; A to enter, both sticks, left stick run; View map; Menu help; B close | NOT TESTED |
| Existing assets | Confirm real tiger/macaw/elephant/triceratops/shepherd/crocodile/biplane/fish, no stand-in regression | NOT TESTED |
| Music + tanks | Four fish tank views and Filtered Flute audio; muting and tank controls | NOT TESTED |
| T. rex dome | Check removed square side windows and preserved original arched portal from every angle | NOT TESTED |
| Pedestals | Examine model feet and centering for Triceratops, dog, elephant, crocodile, sports car; check collision | NOT TESTED |
| Volcano | Check cone and lava on floor, not floating/buried | NOT TESTED |
| Pictures | Visit every wall photo, check artwork/text readable and not mirrored; inspect `window.museumPosterOrientation` | NOT TESTED |
| Hall lamps | Walk near/far from 24 lights; smooth fade, no flicker or strobing, acceptable performance | NOT TESTED |
| Jellyfish | Aquarium: 19 ceiling sculptures, no collision, no clipping into existing tanks or ceilings | NOT TESTED |
| Earth and Moon | Upload two GLBs first; Earth centered, slight float above pedestal, slow spin; Moon nearby; no double Earth | BLOCKED: GLBs not yet committed |
| Video screens | Eight screens in correct rooms, E/A approach prompt, actual YouTube playback or fallback link, B/Escape closes | NOT TESTED |
| Emoji loading | Loading themed emojis animate; on error one of six child-friendly messages shows, with adult detail | NOT TESTED |
| Mobile | Touch navigation, museum buttons, no overlay clipping, fullscreen/rotation/back to bookshelf | NOT TESTED |
| Site safety | Compare main and PR; no unrelated index/other games changed; rollback documented | NEEDS RECHECK |

## Capture and coordination
- For any failure record room, what happened, browser, screenshot and console error.
- Confirm real Xbox hardware on Windows and Chrome/Edge, not merely presence of Gamepad API code.
- G: drive is NOT accessible to this tool session. Claude can use GitHub checklist/changelog and copy records to the G: shared directory when it is mounted.
- Do not use outdated standalone Lite/V6–V12 launcher files for tests.
