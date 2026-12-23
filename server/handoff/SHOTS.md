# What others see in a fight: pick-up note

- **Status:** finished, waiting to be merged after L11 (PR PRNUM, server 0.0.131, game 0.7.432)
- **Who:** Levi's Claude   **Last update:** 2026-12-23
- Not a job on the board: these were the "Still open" lines of L2, L4 and L7.

## How it works
- The page sends each shot once, as it leaves the hand: `fx` with `n: 'shot'` and `[look, from, velocity, gravity]` (`net.shows`). Other
  pages fly the same mesh (`shotFlies`, `updateSeenShots`) until it meets a creature, a player, a wall, water or the ground. It does no
  damage: the server decides hits from `attack` and `shoot`, and `items` says what is left lying there.
- Missiles with their own mesh carry `look` in the usual `missile` effect; `shotMesh(look)` builds it on the other side. The flash on the
  target goes by its own name (`STRIKES` in the page, `FX` in `shared/protocol.mjs`). A new one has to be in both; a test checks it.
- `cpoly {nid, secs}` comes from `creatures.mjs` `send()`, so whoever walks up later hears of it too. `secs: 0` ends it.

## What was tried, two real game pages side by side
| What | On the other player's screen |
| --- | --- |
| Bow, thrown spear, small stone, snowball | fly from the thrower, end where they hit |
| Ethereal Spear, Divine Missile | missile and flash |
| Polymorph | chicken for both, both back to a bear after 20 s |

Not tried by eye: bolts, Brutal Strike, Physical Strike and Whirlwind Throw (same code), and the peer to peer test mode, which shares it.

## Still open
- A skipping stone doesn't skip for others: it goes in at the first splash.
- Creatures made drunk only look it by how they walk, as before.
- From L4: an arrow that hits a wall falls to its foot online; in single player it stays in the wall.
- From L11: whoever arrives and does nothing isn't noticed by creatures until they move or fight.
