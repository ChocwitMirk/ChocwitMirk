# Walls and fields show when the rune lands (two-player session on v0.7.513)

Played with two characters side by side on one computer, on v0.7.513.

## Mended

- **A magic wall stood there before its rune arrived**, on the thrower's screen and on the friend's (about a quarter of a second
  too early at 4 m, up to half a second further away). The same for Wild Growth, Magic Prison, all fields, bombs and walls of
  fields, and for Destroy Field and Destroy Magic Wall, whose walls and fields vanished before the stone was there.
  The server now says with `wall`, `field` and `cleared` how long the stone still flies (`wait`), and the page shows it then.
  Only the look waits: a wall is in the way from the moment the rune is used, as before, and nothing about damage or how long
  things last has changed. Someone who comes along later sees everything at once.
- **"You look like a worn firewalker boots"** (Chameleon rune) now says "You look like worn firewalker boots". The same in
  "Disguised as ..." and "Stop being ...".

Measured on both screens (milliseconds after the throw, stone thrown 4 m):

| Rune | Stone lands | Shown before | Shown now, thrower / friend |
|---|---|---|---|
| Magic Wall | 260 to 285 | 1 to 2 | 257 / 276 |
| Destroy Magic Wall | 245 | 0 | 268 / 267 |
| Energy Field | 260 | 1 | 255 / 262 |
| Destroy Field | 235 to 250 | 0 | 246 / 282 |
| Magic Prison | 260 | 1 to 2 | 267 / 268 |

## Tried with two players, nothing wrong found

37 spells of the Knight, Ranger, Sorcerer and Druid, the other runes, the springy mushrooms, the golden falcon, picking berries, and
putting on and dropping about 540 of the 1,032 items.

## Not looked at

- Disintegrate, Animate Dead, Polymorph and Drunkenness also act on the server before the stone lands. Those are not changed.
- A slow line between the two players, a phone, Firefox and Safari.
