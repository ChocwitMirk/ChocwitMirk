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
| `data/world.db` | Accounts, characters and the world. **Back this up.** Stop the server first, or copy one of its own backups |
| `data/logs/` | One log file a day. Look here if something went wrong |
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
| `account <name> <password>` | Make an account, or give a player who forgot theirs a new password |
| `save` | Save everyone now (it also happens every minute) |
| `shutdown [minutes]` | Save and stop, now or after a countdown. `shutdown cancel` stops the countdown |

To use them inside the game, put your account's name after `accounts =` under `[admin]` in `server.ini`, restart, and type them in
chat with a `/` in front, such as `/kick Bob`. Only `account` works in the window alone.

## Let friends on your home network play

1. When Windows Firewall asks, allow the program on **private networks**. If it never asked, run this once in PowerShell as
   administrator:
   `New-NetFirewallRule -DisplayName "Looting Legends" -Direction Inbound -Protocol TCP -LocalPort 7171 -Action Allow`
2. Run `ipconfig` and look for the **IPv4 Address**, such as `192.168.1.20`.
3. Friends open `http://192.168.1.20:7171`.

## Let friends on the internet play

Plain `http://` sends passwords unprotected, so use one of these, which give you a safe `https://` address (and `wss://` for the
game's connection). Both also need `behind_proxy = true` in `server.ini`, so the server sees each player's own address.
Only turn that on behind one of these: otherwise anyone can fake their address.

**Cloudflare Tunnel** (easiest: nothing to change on your router). Install `cloudflared`, then for a quick test:

```
cloudflared tunnel --url http://localhost:7171
```

It prints an `https://....trycloudflare.com` address to give to friends. The address changes every time. For a fixed one, make a
named tunnel on your own domain in the Cloudflare dashboard and point it at `http://localhost:7171`.

**Caddy** (your own domain and an open router). Point the domain at your home address, forward ports 80 and 443 on the
router to this computer, and run Caddy with this `Caddyfile`:

```
play.example.com {
    reverse_proxy localhost:7171
}
```

Don't forward port 7171 itself.

## Good to know

- The server needs about 500 MB of memory and takes about 5 seconds to start.
- Players need the internet even on a home network: the game loads its 3D library and fonts from the web.
- Voice chat only works over `https://` or on the server's own computer, because browsers refuse the microphone otherwise.
- The public site is `https://`, so it can only join (`?server=`) servers that have an `https://` address too.

## Update it

Stop the server, replace the exe and the `files` folder with the new ones, and start it again. Keep `server.ini` and `data`.

## Build it yourself

In `server/`, with Node.js 22.13 or newer: `npm install`, then `npm run build` (Windows) or `npm run build -- linux`. The folder
appears in `dist/`. Add `--no-models` to leave out about 450 MB of models and sounds, for quick tests.
