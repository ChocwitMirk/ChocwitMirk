# Looting Legends as an app

A window of its own around the page as it is. Nothing in the game knows about it, and browser players go on as before. It is a first try: nothing is published, and no built app
belongs in this repository.

- **Play Alone** opens the game from the app's own folder, also without a line.
- **Connect** opens the page of a server whose address you type, so page and server always fit together.

## Build it

```
cd tools/looting-legends-app
npm install
npm start                    # try it from the source
npm test
node build.mjs win32 x64     # the app, in out/. Also linux, darwin. LL_OUT=<folder> puts it elsewhere
```

The folder in `out/` is the app: zip it, unpack it anywhere, start `Looting Legends.exe`. It isn't signed, so Windows warns the first time: **More info**, **Run anyway**.

## Three things never to change

1. **`looting-legends://game`** (`src/rules.mjs`). The browser storage hangs on this address. With another one every saved game is gone from sight.
2. **The folder of the saves:** `%APPDATA%\Looting Legends` on Windows, whatever the version and wherever the app lies. A new version replaces only the app's own folder.
3. **No Node in the page**, no preload, no bridge. A server's page is somebody else's page: it can't reach the saved games, the disk or other programs. Links open in the normal browser.

Saved games of the website stay in the browser. To take one along: **Access Account**, then **Save to a file** there and **Load from a file** in the app.
