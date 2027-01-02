# The day the server is updated

One page to go through from top to bottom. Plan half an hour, on an evening when you have time to look. It is written for the
small step from v0.7.561 (server 0.0.252) to v0.7.565 or newer, and the steps fit any later update too. More about each step: `HOSTING.txt` in the server's folder.
**Don't write the address, the join password or your notes with names in them anywhere public.**

## The day before

- [ ] The new version is unpacked in a folder of its own, **not started yet**. It has an exe, `files` and `HOSTING.txt`, and **no** `data` and no `server.ini`.
- [ ] There is room for a second copy of the server's folder (about 1 GB).
- [ ] Friends have read the first message below.

> Tomorrow at (time) the game gets an update and is away for about a quarter of an hour. Please be out of fights by then, and log out in a bed, a
> temple or a house. Your character, your things, your pets and your house stay.

## Copy first, then change

1. [ ] Type `players`. Then `shutdown 5`: everybody online reads it, and the server stops after 5 minutes.
2. [ ] In the last minute type `backup`. (The server doesn't always make a copy when it starts.)
3. [ ] When the window says "Everything is saved. Goodbye!", close it. Leave the window with the address (the tunnel) open.
4. [ ] **Copy the server's whole folder** and call the copy `before the update (date)`. With the server stopped. Never start that copy while the server runs.
5. [ ] Copy its `data` folder to a USB stick or another disk too.
6. [ ] In the server's own folder, delete the exe and the `files` folder, and put the new ones there. **`data` and `server.ini` stay.**
7. [ ] Start it. If Windows warns about an unknown publisher: **More info**, then **Run anyway**. If the firewall asks: **private** networks only.

## The first ten minutes, before friends come in

- [ ] The last line says it "is running". No line says `error`. ("No game creature yet for: Cat, Bat" is normal.)
- [ ] It does **not** say "There is no join password".
- [ ] The page shows the new version number, above the login. Open it at the address your friends use, from a phone without your Wi-Fi if you can.
- [ ] Log in with your own character. Look at your backpack, chest, gold, pets and what you wear, then at your house and your field.
- [ ] Switch class in a temple and back. Kill something, pick something up, log out and in again. Is it all still there?
- [ ] Ask **one** friend to do the same. Stand next to each other: do you both see it when one walks, hits and drops something?
- [ ] Type `backup`, and tell the others.

> The update is in. Press the button on the old page, or reload it. Your things are all there. New:
> - The game asks sooner whether you want the Low setting when it runs slowly, and a frame limit does what it says on every screen.
> - New players are no longer bitten where they first stand. Lootalulu's cave near 116, 190 lets you out again.
> - If your line breaks on a turtle, it swims on, and you stand at the pier you were going to. When a field you didn't touch for 30 days is gone, you are told.
> - In your field the button plants, waters and harvests first, instead of offering a ride.
> - Controller and phone: many small things, also for left-handed sticks.
>
> Something missing or strange? Write down what and when, and tell me.

There is a longer list for friends too, `server/handoff/whats-new-since-christmas.md` in the project.

For the rest of the evening, look at the window now and then. A line with `error` belongs in a message to Tim, with the time.

## If it goes wrong

**Something small** (a word, a picture, one quest): write it down and leave the server running.
**Nobody gets in, things are missing, or it keeps stopping:** go back. The sooner, the less is lost. `shutdown` first, and never delete anything.

| | What to do | What is lost |
|---|---|---|
| **A. Only the program** (try this first) | Move the new exe and `files` out, and put those from `before the update` in. Start it | Nothing. New things just don't show until the next update |
| **B. The world too**, if things are missing or broken | Rename the server's folder to `after the update` and keep it for Tim. **Copy** `before the update`, give the copy the server's old folder name, and start it | Everything played since the update |

After A, tell your friends:

> We are back on the version before the update for a while. Everything you have is there, also what you got since. Reload the page once.

If you had turned on the sign-in through Steam: the old version doesn't have it. Who made their account through Steam and never set a password waits until
the newer version is back, or you give them one (`HOSTING.txt`). Nothing of theirs is lost.

After B, tell your friends:

> We are back where we were before the update. What you did since then is gone, everything from before is there. If the page says "Please log in
> again", type your password and the join password (I send it to you). If you made your account or character after the update, please make it again.

**From an even older version** (v0.7.513 or so)? Then going back needs a little more, and friends need to hear about shared backpacks and fights between
players: see this page as it was with v0.7.563, in the project's history.

## When all is well

- [ ] Tell Tim the version and the time.
- [ ] Keep `before the update` for two weeks, then delete it.
