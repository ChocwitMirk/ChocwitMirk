# Running your own Looting Legends server

## Start it

1. Unzip the `LootingLegendsServer` folder anywhere you like, except inside `Program Files` (the server writes next to itself).
2. Double-click `LootingLegendsServer.exe`. Windows may say it's from an unknown publisher, because the program isn't signed:
   choose **More info**, then **Run anyway**.
3. Open http://localhost:7171 in a browser on the same computer.

Stop it with **Ctrl+C** in its window. That saves everything first.

On Linux it's the same with `./LootingLegendsServer`.

| In the folder | What it is |
|---|---|
| `server.ini` | The settings. Made the first time the server starts. Change it, then restart |
| `data/world.db` | Accounts, characters and the world |
| `data/backups/` | Copies of `world.db`, made by the server. **Now and then, copy the newest one to another disk**: if this computer's disk breaks, these go with it |
| `data/logs/` | One log file a day, kept for 90 days. Look here if something went wrong |
| `files/` | The game and the server's code. Leave it next to the exe |

## Run it: commands

Type these in the server's window and press Enter:

| Command | What it does |
|---|---|
| `players` | Who is in the world |
| `say <text>` | Tell everyone something |
| `kick <character> [reason]` | Disconnect a player. They can come back |
| `ban <character> [30m, 12h or 7d] [reason]` | Ban the player's whole account, for good if you give no time. A new account can still be made with the join password. `@name` means an account name |
| `unban <character>` | Lift a ban |
| `goto <area> [x z]` or `goto <character>` | Only in the game's chat: teleport yourself |
| `account <name> <password>` | Make an account, or give a player who forgot theirs a new password (without spaces). Players can change their own with **Change Password** at their characters |
| `save` | Save everyone now (it also happens by itself, all the time) |
| `backup` | Copy the database now |
| `backups` | List the copies, newest first |
| `restore <number>` | Go back to a copy. It says what that means first, and asks you to confirm |
| `shutdown [minutes]` | Save and stop, now or after a countdown. `shutdown cancel` stops the countdown |

To use them inside the game, put your account's name after `accounts =` under `[admin]` in `server.ini`, restart, and type them in
chat with a `/` in front, such as `/kick Bob`. Only `account` works in the window alone.

## When something comes up during the evening

The window writes a line when somebody enters or leaves, in this computer's own time.

**Does the window's title begin with "Select" or "Mark"?** Then text is marked in it, and Windows stops the server until you press **Esc**. Up to server 0.0.198
one click in the window was enough for that. From 0.0.199 on a click does nothing. Don't choose "Mark" or "Select All" in the window's menu while friends
play: every line is in the newest file in `data/logs` too, and there you can copy it.

| What | What to do | What your friends see |
|---|---|---|
| Who is on? | `players`. Somebody still loading or at the login screen isn't on the list | Nothing |
| Somebody should calm down | `kick Bob be nice`. They can come straight back | Bob reads the reason and can log in again |
| Somebody should stay away for a while | `ban Bob 2h be nice`, and `unban Bob` lifts it. The ban is for the account | Bob reads how long and why |
| Somebody should stay away for good | `ban Bob`, **and a new join password** (next line): with the old one Bob can make a new account | The same |
| A new join password | In `server.ini`, change what's after `password =` and save the file. Then `shutdown 5` (tells everyone, and stops after 5 minutes) and start the server again. Tell your friends the new one | "The server is shutting down". Later they log in again, with the new join password |
| Somebody forgot their own password | `account bob NewPassword1`, with the account's name, and tell them. If they forgot that too, type their character's name there: it says which account it is. They can change the password at their characters | Whoever plays on that account has to log in again |
| A friend can't get in | Look at the window. It says when somebody tried a wrong join password. If nothing appears there, they don't reach your server: see below | The page says what is wrong |
| The server crashed, or the computer restarted | Start the server again. It says that it was cut off, and everything saved until then is there (after a power cut the last second or so may be missing). If you used a Cloudflare Tunnel and the computer restarted, start that again too, and send the new address | "Connection lost. Trying again…". When the server is back at the same address within ten minutes, they're in the world again by themselves |
| Everybody from outside is gone at the same moment | The window says so. The server runs on, and nobody loses anything. Look at the tunnel's window and at this computer's internet. If the address is new (a quick tunnel started again), send it to your friends | "Connection lost. Trying again…". They're back by themselves, party and all, if it works again within ten minutes at the same address |
| Something went very wrong in the world | `backups`, then `restore` and a number: see "Going back to a backup" | To which moment the server goes back. Then they log in again |

Don't put a space followed by `;` or `#` in the join password: what comes after is taken for a comment. The server warns when it sees that.

## Before the first friend joins

1. **Make your own account first**, and check that the name after `accounts =` in `server.ini` is yours. Whoever makes an account
   with that name gets the admin commands.
2. **Set a join password**: `password = something-you-pick` under `[server]` in `server.ini`, then restart. Without one, anybody who
   has the address can make an account. Use one that you don't use anywhere else.

**Safe to do:** allow the program on **private** networks in Windows Firewall, and use a Cloudflare Tunnel (below).

**Don't do this:**

- Don't forward port 7171 on your router, and don't put this computer in the router's "DMZ". Passwords would travel unprotected.
- Don't turn Windows Firewall off, and don't allow the program on **public** networks.
- To keep somebody out who knows the join password, pick a new one and restart. Everybody then has to log in again with the new one.
- Don't send anyone your `server.ini` or the `data` folder. Friends only need the address and the join password.

## What your friend does

There's nothing to install or download, on a home network or over the internet.

1. Open the address you sent in Chrome or Edge on a computer. Type it exactly, with `http://` or `https://` in front.
2. Choose to make an account: a new name and a new password of at least 8 characters, and your join password if it asks for one.
3. Make a character and enter. The first visit downloads a lot, so it can take a few minutes. Later visits are faster.

## A friend on your home network

1. When Windows Firewall asks, allow the program on **private networks** only. If it never asked, run this once in PowerShell as
   administrator:
   `New-NetFirewallRule -DisplayName "Looting Legends" -Direction Inbound -Protocol TCP -LocalPort 7171 -Profile Private -Action Allow`
2. On the server's computer, open Command Prompt, run `ipconfig`, and look for the **IPv4 Address**, such as `192.168.1.20`.
3. Your friend opens `http://192.168.1.20:7171` (with your number). `localhost` only works on the server's own computer.

If the page doesn't open for them:

- Does it open on the server's own computer at that same address? If not, check that the server is running.
- Are both on the same network? A guest Wi-Fi is usually kept apart from the rest.
- In Windows, under Settings, Network & internet, your connection's properties should say **Private network**. Choose that only at home.
- Did somebody press Cancel when the firewall asked? Search Windows for "Allow an app through Windows Firewall", and tick
  **Private** for LootingLegendsServer.
- The number can change when the computer or the router restarts. Run `ipconfig` again.

## A friend in another home

Plain `http://` sends passwords unprotected, so use one of these two, which give you a safe `https://` address (and `wss://` for the
game's connection). Both also need `behind_proxy = true` in `server.ini`, so the server sees each player's own address.
Only turn that on behind one of these: otherwise anyone can fake their address.

**Cloudflare Tunnel** (easiest: no account needed, and nothing to change on your router or firewall).

1. Set a join password and `behind_proxy = true` in `server.ini`, and restart the server.
2. Download `cloudflared` for Windows from Cloudflare's own page: https://developers.cloudflare.com/tunnel/downloads/
3. With the server running, open a second window (Command Prompt) and run:
   `cloudflared tunnel --url http://localhost:7171`
4. It prints an `https://....trycloudflare.com` address. Send that and the join password to your friend, in a private message.
5. When you're done playing, press **Ctrl+C** in that window. The address stops working at once, and the next time you get a new one.

Anyone who has the address can reach your server while the tunnel is open, and that's why the join password matters. Cloudflare gives
no promise that these quick addresses stay up. For a fixed one, make a named tunnel on your own domain in the Cloudflare dashboard and
point it at `http://localhost:7171`.

**Caddy** (your own domain and an open router). Point the domain at your home address, forward ports 80 and 443 on the
router to this computer, and run Caddy with this `Caddyfile`:

```
play.example.com {
    reverse_proxy localhost:7171
}
```

Don't forward port 7171 itself.

## Moving to a new address

All accounts, characters, houses and pets are on the server, so a new address changes nothing about them. A browser keeps
a few things for each address apart, though, and at a new one they start fresh:

| What | At the new address |
|---|---|
| Account, characters, everything in the world | the same |
| Being logged in | log in once more: account name, password, join password |
| A password the browser saved | the browser doesn't offer it there. Look it up in the browser's saved passwords, or you give them a new one with `account <name> <password>` |
| Settings, keys, spell wheel, hotkeys, the map they uncovered | gone, **unless they come over with the button below** |
| The first visit | downloads everything once more, a few minutes |
| Single-player saves | not touched: they belong to the page where they play alone, not to your server |

Both addresses can be open for a while. They lead to the same world, and whoever comes by the old one plays with whoever comes by the
new one. This is the way that loses nothing:

1. Leave the old way in open (don't close that `cloudflared` window: its address never comes back), and start the new one next to it.
2. Write the new address in `server.ini`, under `[server]`: `moved_to = https://play.example.com`. Then `shutdown 5` and start the
   server again.
3. Send your friends the message below. When they open the **old** address and choose Enter Game, it shows the new one, with a button
   **Go there** that takes their settings and their map along. Each browser needs it once, best before they play at the new address:
   what they have already changed there stays as it is.
4. When everybody has been over, close the old way in and empty `moved_to` again.

You don't see that message on the server's own computer or on your home network, because nothing changed there.

> The game has a new address: (the new address). Your character and all your things are the same. Before you go, look up your password,
> your browser won't fill it in there. Then open the OLD address once more, choose Enter Game and press "Go there": that brings your
> settings and your map. Log in with the same account name, your password and the join password, and save the new address. Close the
> old page, or the game says that you are being played already.

A quick Cloudflare Tunnel has a new address every time, so with those your friends' settings and map start fresh each evening. An
address of your own ends that.

## Sign in through Steam

Your friends can sign in with their Steam account instead of a name and password. It costs nothing, and needs no key and nothing set up at Steam.
The page has the button for it from the version on that says so in the changelog.

1. You need one fixed address that starts with `https://`, such as a named tunnel. With an address that changes at every start it doesn't work.
2. In `server.ini`:

```ini
[steam]
login = true
address = https://play.example.com
```

   `address` is exactly what your friends open, without anything behind it. Behind a tunnel `behind_proxy = true` stays as it is.
3. `shutdown 5` and start the server again. The window says "Players can sign in through Steam, at ...".

- The first time, each friend picks an account name, or links the account they have by giving its password once. After that Steam is enough.
- The join password still counts, and so do bans: who is banned stays out through Steam too.
- Your server only learns the number of the Steam account, and keeps it with the account here. It never sees a Steam password.
- When Steam is down, a login with a password goes on working. An account made through Steam has no password until its owner sets one. You can give it
  one with `account <name> <password>`, also if you switch this off again.

## Going back to a backup

The server copies its database when it starts and every hour while it runs (`backup_every_minutes`). It checks every copy. It keeps the
newest 48 (`backups_to_keep`), plus the last one of each day for 14 days.

- **The server runs:** type `backups`. For yesterday's, take the first line with yesterday's date: that's the last one of that day. Type
  `restore` and its number, and then what it asks you to type to confirm. It stops. Start it again.
- **The server says the database is damaged and doesn't start:** copy the newest file from `data/backups`, paste it into `data`, and
  name it `restore.db`. Start the server.

Either way, everyone goes back to that moment and has to log in again. Bans and new passwords from after it are gone too. The database
from before is kept in `data` as `world-replaced-<date>.db`; delete it when you're sure you don't need it. Changed your mind? Stop the
server, rename that file to `restore.db`, and start it again.

The dates in the names of these files are in UTC, some hours ahead of the clock in America. `backups` shows your own time.

## Good to know

- The server needs about 600 MB of memory and takes about 5 seconds to start.
- Players need the internet even on a home network: the game loads its 3D library and fonts from the web.
- There is no voice chat on a server yet, only in the peer-to-peer test games. Use a call next to the game.
- The public site is `https://`, so it can only join (`?server=`) servers that have an `https://` address too.

## Update it

For a big update there is a list to tick off, with messages for your friends: [UPDATE-DAY.md](UPDATE-DAY.md) (`UPDATE-DAY.txt` in the server's folder).

1. Type `backup`, then stop the server with **Ctrl+C**. If friends are playing, `shutdown 5` tells them first, and stops after 5 minutes;
   type `backup` just before it stops.
2. Move the old exe and the old `files` folder somewhere safe, and put the new ones in their place. Keep `server.ini` and `data`: accounts,
   characters, houses and everything else are in there, and a newer server reads what an older one saved.
3. Start it again. Whoever still has the old game open is told to reload the page, and goes on where they were. Only parties have to be
   formed again.

**Going back to the old version**, if the new one gives trouble: stop the server and put the old exe and the old `files` folder back. Start it
again, and everyone goes on with what they have now. Only if the old one says the database is newer than itself, or if something in
the world went wrong too, go back to the copy from step 1 as well: see "Going back to a backup". What was done since that copy is then gone.
What only the newer version knows doesn't show in the meantime, but it stays in the database and is back with that version: quests and what they
gave, new kinds of furniture, new items (a question mark in the backpack). So don't play long on the old version if the new one comes back soon,
and don't clean the database up.

## Build it yourself

In `server/`, with Node.js 22.13 or newer: `npm install`, then `npm run build` (Windows) or `npm run build -- linux`. The folder
appears in `dist/`. Add `--no-models` to leave out about 450 MB of models and sounds, for quick tests.
