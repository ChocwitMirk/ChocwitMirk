# The ship lets go of you when you die or are moved at sea (online)

Asked by Freddy (Dec 27: "please continue"); found while two players sailed between Kyra and Lootalulu. Single player isn't changed.

## What was wrong
Your character stands on the pier until the ship docks. If it died in those seconds, or the server put it somewhere else, the ship's screen stayed
up over the death screen and over the new place. At the end it said "The harbour can't be reached. Try again / Stay here", and the game stood
still under it until you pressed Stay here, while the world went on without you.

## Done
`offTheShip(area)` in the page ends the trip and takes its screen away. It is called when you die (`net.ctx.died`) and when the server puts you in
a place (`net.ctx.goArea`), unless that is the place where the ship is docking right now.

## Tried with two players on an own server
Killed at sea (the death screen shows, you wake up and can walk), moved to Settler's Isle at sea, connection lost at sea (you still arrive).
`test/off-the-ship.test.mjs` holds the rule.

## Half done, next
Nothing half done. A trip that the server refuses still ends with Try again / Stay here, as before.
