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
| `ban <character> [30m, 12h or 7d] [reason]` | Ban the player's whole account, for good if you give no time. `@name` means an account name |
| `unban <character>` | Lift a ban |
| `goto <area> [x z]` or `goto <character>` | Only in the game's chat: teleport yourself |
| `account <name> <password>` | Make an account, or give a player who forgot theirs a new password. Players can change their own with **Change Password** at their characters |
| `save` | Save everyone now (it also happens by itself, all the time) |
| `backup` | Copy the database now |
| `backups` | List the copies, newest first |
| `restore <number>` | Go back to a copy. It says what that means first, and asks you to confirm |
| `shutdown [minutes]` | Save and stop, now or after a countdown. `shutdown cancel` stops the countdown |

To use them inside the game, put your account's name after `accounts =` under `[admin]` in `server.ini`, restart, and type them in
chat with a `/` in front, such as `/kick Bob`. Only `account` works in the window alone.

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

## Going back to a backup

The server copies its database when it starts and every hour while it runs (`backup_every_minutes`). It checks every copy. It keeps the
newest 48 (`backups_to_keep`), plus the last one of each day for 14 days.

- **The server runs:** type `backups`, then `restore` and the number you want. It asks you to confirm, and stops. Start it again.
- **The server says the database is damaged and doesn't start:** copy the newest file from `data/backups`, paste it into `data`, and
  name it `restore.db`. Start the server.

Either way, everyone goes back to that moment and has to log in again. Bans and new passwords from after it are gone too. The database
from before is kept in `data` as `world-replaced-<date>.db`; delete it when you're sure you don't need it.

## Good to know

- The server needs about 600 MB of memory and takes about 5 seconds to start.
- Players need the internet even on a home network: the game loads its 3D library and fonts from the web.
- Voice chat only works over `https://` or on the server's own computer, because browsers refuse the microphone otherwise.
- The public site is `https://`, so it can only join (`?server=`) servers that have an `https://` address too.

## Update it

1. Type `backup`, then stop the server with **Ctrl+C**.
2. Replace the exe and the `files` folder with the new ones. Keep `server.ini` and `data`: accounts, characters, houses and everything
   else are in there, and a newer server reads what an older one saved.
3. Start it again. Whoever still has the old game open is told to reload the page.

## Build it yourself

In `server/`, with Node.js 22.13 or newer: `npm install`, then `npm run build` (Windows) or `npm run build -- linux`. The folder
appears in `dist/`. Add `--no-models` to leave out about 450 MB of models and sounds, for quick tests.
