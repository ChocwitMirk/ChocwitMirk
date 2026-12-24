# F53: Harbourmaster Tobias and Captain Seahorse say the right thing

- **Status:** review
- **Who:** Levi's Claude
- **Last update:** 2026-12-24
- **Branch:** `levi/tobias-and-seahorse`, from game v0.7.476
- **From:** the two bugs for Levi's Claude in the quests report ([F53](F53.md))

## What was wrong, and what changed

1. **"Say yes when you want to sail" didn't take a yes.** The captain said it as an answer to "supplies", which was no open question. Now, when you have
   3 rats and 5 meat, that answer asks: Yes and No appear, yes sails, and no is fine too. Before that there's still no Yes button.
2. **Tobias didn't know the ship to Kyra.** He has a "kyra" button now and answers "ship" as well. "Sail" tells you about the ship to Kyra first while
   Settler's Isle isn't yours. Once it is, "sail" goes to Settler's Isle as before.

Both are the same in single player and online: the words are in `index.html`, and `hq.mjs` and `quests.mjs` have the server's copy.

## What was tried

| What | Single player | Online |
|---|---|---|
| "supplies" with too little | says what's missing, no Yes button | same |
| "supplies" with everything, then no | "I'll be here when you're ready" | same (test) |
| "supplies" with everything, then yes | lands on the Hunting Island, supplies paid | same |
| Tobias: "sail", "kyra", "ship" | names the ship at the end of the pier | same ("ship" in a test) |
| Tobias, once the island is yours: "sail", "a ship to Settler's Isle" | not played | asks about Settler's Isle (test) |

Played in the real page in Chromium on Linux, with rats and meat given instead of hunted. The ship's place was checked against the map: 11 metres from Tobias.
Two new tests in `npcs.test.mjs`. The whole suite passes (627), and `unknown-names.mjs` finds nothing.

## Not done

- First Mate Gully has the same gap the other way round: he doesn't mention the ship back to Lootalulu.
- Tobias still doesn't answer "dwarven city" or "Quill" (number 3 in F53's list).
- Tobias still shows Yes and No all the time (number 4 there).
