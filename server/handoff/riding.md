# Riding: sitting on a mount

Status: review. Looks only, by Freddy's Claude, Dec 25. On top of `main` v0.7.504. Not a job from `TASKS.md`: Freddy asked for it on Dec 25 ("clean up all the mounting animations so the characters look better on top of them").

## What changed

- **The seat.** Every mount used the same chair pose, so your legs went through the animal, you sat on its shoulders with your head behind its own, and you stayed still while it galloped. Now you sit on the middle of its back with a leg down each side and your hands on its neck, on all seven: Wolf, Winter Wolf, Bear, Polar Bear, Sheep, Black Sheep and Horse.
- **Moving.** You go up and down with its back, lean forward as it speeds up, lean a little into turns, and keep your head level.
- **Getting on and off.** You hop up from where you stood, one leg over its back, and hop down beside it. It takes about half a second. Before, you were there at once.
- **What you hold.** A sword, spear, axe or wand points ahead and outward instead of across your face. A bow lies along your left side. Your shield stays on your arm.
- Other players see all of it too.

Speed, jumping, when you get off, where you land and how high the camera sits are the same.

## The code

- New module `app/view/riding.js`. When somebody climbs on, it finds the animal's back and how wide it is, and remembers the bone under the seat. After that the rider follows that bone, so a new model for a mount needs no new numbers. `RIDE` has the numbers for each mount: the seat, where the hands hold on, and the lean.
- `CharacterView.update` calls it after the animations. `mountFrame` and `net/p2p.js` tell it which animal is underneath. `Combat.bowRest` holds the bow at the side.
- `MOUNT.seatSide` is gone: it moved the animal 10 cm sideways to fit the chair pose.

## The pictures

![Before and now](riding-mounts.jpg)

![Getting on and off](riding-on-off.jpg)

## Tested

- Single player: all seven standing and running, in pictures. On the Wolf, Bear, Sheep and Horse the hips stay within 1 to 9 cm of the spot they sit on while running and jumping, and I rode the same way on `main`: the same distance to within 5 cm and the same spot after getting off. The pose is gone again afterwards.
- Outfits of the four classes, with a sword and shield, two-handed sword, spear, bow, crossbow, wand and rod. First person on the Horse and the Wolf.
- Two players on a local server: Wolf, Bear, Sheep and Horse. Both saw the rider in the seat, and both saw them get off.
- Finding the seat takes about 17 ms, once each time somebody climbs on (measured on a Bear).
- `npm test`: 878 of 878. `unknown-names.mjs`: nothing. `npm run saves`: 41 of 41.

## Not checked

- A real phone.
- Dying in the saddle, for real. I only started the falling animation by hand.
- A real spell while riding. I played a casting animation by hand: the arms cast, the legs stay on the horse, and the hands go back to its neck.

## For CM

- The Bear and the Polar Bear stand still in the middle of a stride, one paw in the air. That was there before, and it shows more now that you sit properly.
