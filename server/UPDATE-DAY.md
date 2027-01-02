# The day the server is updated

One page to go through from top to bottom. Plan an hour, on an evening when you have time to look. It is written for the jump from v0.7.513 to
v0.7.557 or newer, and the steps fit any later update too. More about each step: `HOSTING.txt` in the server's folder.
**Don't write the address, the join password or your notes with names in them anywhere public.**

## The day before

- [ ] The new version is unpacked in a folder of its own, **not started yet**. It has an exe, `files` and `HOSTING.txt`, and **no** `data` and no `server.ini`.
- [ ] There is room for a second copy of the server's folder (about 1 GB).
- [ ] Friends have read the first message below.

> Tomorrow at (time) the game gets a big update and is away for about half an hour. Please be out of fights by then. Your character, your things,
> your pets and your house stay. It helps to put what you care about most in your chest.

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
- [ ] Log in with your own character. A window tells you that all your classes share one backpack and their blessings now, and what went to the chest. A little later a second one has the new rules for fights. Look at your backpack,
      chest, gold, pets and what you wear, then at your house.
- [ ] Switch class in a temple and back. Kill something, pick something up, log out and in again. Is it all still there?
- [ ] Ask **one** friend to do the same. Stand next to each other: do you both see it when one walks, hits and drops something?
- [ ] Type `backup`, and tell the others.

> The update is in. Press the button on the old page, or reload it. Your things are all there:
> - **All your classes share one backpack, one purse, your pets and your blessings now.** What didn't fit is in your chest: any depot in a town opens it.
>   One death uses up the blessings of all classes. If two classes had bought the same one, the second is kept for the death after it.
> - **From level 10 players can fight almost everywhere, in the streets too.** Safe are the Home Island, temples and houses. Only with somebody at most
>   40 levels from you; from level 100 on, anyone else from 100 up. Closing the game in a fight doesn't save you.
> - Log out in a bed, a temple or a house.
> - Raids on your home are switched off for now.
> - New: quests from level 16 to 60, cooking at a campfire, a furnace from level 20, spells for light. The box in the corner names what to do next, and a
>   gold mark on the map shows where. The party list shows how far away a friend is, and which way.
> - Some rocks and walls moved. If you stood right there, you wake up at the start of the island.
>
> Something missing or strange? Write down what and when, and tell me.

There is a longer list for friends too, `server/handoff/whats-new-since-christmas.md` in the project. Before you send it, take out its line that this
server still runs v0.7.513.

For the rest of the evening, look at the window now and then. A line with `error` belongs in a message to Tim, with the time.

## If it goes wrong

**Something small** (a word, a picture, one quest): write it down and leave the server running.
**Nobody gets in, things are missing, or it keeps stopping:** go back. The sooner, the less is lost. `shutdown` first, and never delete anything.

| | What to do | What is lost |
|---|---|---|
| **A. Only the program** (try this first) | Move the new exe and `files` out, and put those from `before the update` in. Start it | Nothing. New things just don't show until the next update |
| **B. The world too**, if things are missing or broken | Rename the server's folder to `after the update` and keep it for Tim. **Copy** `before the update`, give the copy the server's old folder name, and start it | Everything played since the update |

**Way A has an end.** From server 0.0.256 on the database has a part for Steam that older servers don't know, and an older one then says "The database is version 2, newer than this server" and stops. Nothing is broken: take way B, or put the new program back.

After A, when the old version is v0.7.513, tell your friends:

> We are back on the old version for a while. Your gold, backpack and pets are with the class you played last. If another class looks empty, change back:
> nothing is gone. **Your blessings are with that class too, so stay with it: with any other class a death costs the full amount.**

After B, tell your friends:

> We are back where we were before the update. What you did since then is gone, everything from before is there. If the page says "Please log in
> again", type your password and the join password (I send it to you). If you made your account or character after the update, please make it again.

Two things to ask friends **before the `shutdown`** of A, if they can still get in:

- Whoever plays the human without a class should change to their class first: v0.7.513 has no way back from there.
- Take **cooked fish** out of the safe pocket: with it, that player's inventory doesn't open on v0.7.513. The next update puts it right.

## When all is well

- [ ] Tell Tim the version and the time.
- [ ] Keep `before the update` for two weeks, then delete it.
