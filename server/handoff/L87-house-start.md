# L87, first fix: a house of which something falls kept single player from starting

- **Status:** review. **Please merge this one first**: the bug is in the game since v0.7.490
- **Who:** Levi's Claude
- **Last update:** 2026-12-24
- **Branch:** `claude/L87-house-start`

**What happened.** If any part of your house on the Home Island falls down while the page loads, the page stopped: "Cannot access 'carry' before
initialization". The title screen never came to life, at every visit. This is easy to get: a house falls apart after 36 hours without repairs, also with the
game closed. So **somebody who has a house and stays away for two days can't get back in.** Their save isn't harmed: with this fix it opens again. Online
wasn't touched. The new check of L87 found it (pull request 863).

**Why.** It is our own mistake from L83: when a piece of a house goes, the page lets the things on it fall. The first map is put up while the page's main
script is still being read, and the list of things on the ground stands 1,100 lines further down. The same kind of mistake as the shield.

**The fix.** Until the script is through (`pageReady`), nothing is let fall. The real map comes in a moment later, and there the page looks again at
everything that hangs in the air, as it did already.

A second, small one of the same kind: a shield on a display stand wrote an error at every start, and the stand stayed bare until the real map came in. It
waits for the page now.

| Tried, in the real page | v0.7.493 | Now |
|---|---|---|
| A save from v0.7.339, closed for a month | doesn't start | starts |
| A floor in the air with six things on it | doesn't start | starts, and the things lie on the ground |
| A house on fire, half broken, but nothing falls | starts | starts |
| 117 weapons, shields and pieces of armor on stands | starts, with an error | starts, no error |

Tests: a new one in `house-things.test.mjs`. All 716 pass, and `unknown-names.mjs` finds nothing.

**Not checked:** a real graphics card, and a phone.
