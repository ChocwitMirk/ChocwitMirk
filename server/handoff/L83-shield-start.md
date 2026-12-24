# L83, first fix: a shield on the ground kept single player from starting

- **Status:** review. **Please merge this one first**: the bug is in v0.7.487
- **Who:** Levi's Claude
- **Last update:** 2026-12-24
- **Branch:** `claude/L83-shield-start`

**What happened.** With a shield (tried: dwarven shield, demon shield) lying on the Home Island in a single player save, the page stopped while loading:
"Cannot access 'DEMON_SHIELD' before initialization". The title screen never came to life, at every visit. The save isn't harmed: with this fix it opens
again. Online wasn't touched, because things arrive after the page has started. I didn't look up which version brought it.

**Why.** The first map is filled while the page's main script is still being read. A shield asked for a value that stands 6,000 lines further down.

**The fix.** Until the script is through (`pageReady`), a thing on the ground is a plain sack, and twice a second the sacks whose model is there now get their
own look (`dressPlainThings`). That also mends a second bug: 31 of 100 things laid down in the first seconds after loading stayed sacks for good (potions,
rope, ore, a soul shard...), because their models came later and nobody asked again.

| Tried | v0.7.487 | Now |
|---|---|---|
| A save with a dwarven shield on the Home Island | doesn't start | starts |
| A save with a demon shield there | doesn't start | starts |
| A save with one of each of the 1,032 items there | not tried | starts |
| 100 things laid down right after starting: sacks after 12 s | 31 | 0 |
| The same after a reload | didn't start | 10 sacks after 3 s, 0 after 15 s |

Tests: two new ones in `armor-pictures.test.mjs`.

**Not checked:** a real graphics card, and a phone.
