# Database

SQLite through Node's built-in `node:sqlite`, file from `server.ini` (`data/world.db`). Plain SQL only, so it can move to
MySQL later. All access goes through `server/src/db/` (task S02), always with `?` placeholders.

This is a contract: change it only in a pull request that says so at the top, and add a new migration (never edit one that
has shipped).

A server that crashes keeps everything it saved. When the whole computer loses its power, SQLite in this mode (`synchronous = NORMAL`)
may lose what it saved since it last emptied `world.db-wal`, so `ctx.db.flush()` sends that file to the disk every second without the
game waiting for it: a power cut takes about the last second, and always whole saves, never half of one (L62). Whatever changes hands
between two owners must be one `transaction`.

## Migration 1

```sql
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE schema_version (version INTEGER NOT NULL);

CREATE TABLE accounts (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pass_hash     TEXT NOT NULL,            -- 'scrypt$N$r$p$<salt base64>$<hash base64>'
  email         TEXT,
  is_admin      INTEGER NOT NULL DEFAULT 0,
  banned_until  INTEGER,                  -- unix ms; NULL = not banned
  ban_reason    TEXT,
  created_at    INTEGER NOT NULL,
  last_login    INTEGER
);

CREATE TABLE sessions (
  token         TEXT PRIMARY KEY,         -- SHA-256 (base64url) of the login token; the token itself (32 random bytes) is never stored
  account_id    INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at    INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL,
  ip            TEXT
);

CREATE TABLE characters (
  id            INTEGER PRIMARY KEY,
  account_id    INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  vocation      TEXT NOT NULL,            -- the class being played: none (human), knight, paladin, sorcerer, druid, monk, necromancer (app/data/vocations.js)
  level         INTEGER NOT NULL DEFAULT 1,
  xp            INTEGER NOT NULL DEFAULT 0,
  area          TEXT NOT NULL,
  x REAL NOT NULL, y REAL NOT NULL, z REAL NOT NULL, yaw REAL NOT NULL DEFAULT 0,
  hp INTEGER NOT NULL, mana INTEGER NOT NULL,
  look          TEXT NOT NULL,            -- JSON: outfit, colours, hair, clothes, mount
  data          TEXT NOT NULL,            -- JSON: everything else (below)
  rev           INTEGER NOT NULL DEFAULT 0,   -- +1 on every save
  deleted_at    INTEGER,
  created_at    INTEGER NOT NULL,
  last_seen     INTEGER
);
CREATE INDEX characters_account ON characters(account_id);

CREATE TABLE world_objects (              -- buildings, placed decor, doors (S32)
  id            INTEGER PRIMARY KEY,
  area          TEXT NOT NULL,
  kind          TEXT NOT NULL,
  owner_id      INTEGER REFERENCES characters(id) ON DELETE SET NULL,
  data          TEXT NOT NULL,            -- JSON, same shape the game's build save uses
  updated_at    INTEGER NOT NULL
);
CREATE INDEX world_objects_area ON world_objects(area);

CREATE TABLE sleepers (                   -- bodies left asleep in the world (S33)
  character_id  INTEGER PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
  area TEXT NOT NULL, x REAL NOT NULL, y REAL NOT NULL, z REAL NOT NULL,
  since         INTEGER NOT NULL
);

CREATE TABLE server_kv (                  -- world clock, raid timers, anything small
  key TEXT PRIMARY KEY, value TEXT NOT NULL
);

CREATE TABLE audit_log (                  -- logins, bans, refused messages, deaths, big trades
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  account_id INTEGER, character_id INTEGER,
  kind TEXT NOT NULL,
  detail TEXT                             -- JSON
);
CREATE INDEX audit_log_at ON audit_log(at);

INSERT INTO schema_version VALUES (1);
```

## Beside the migrations

A table that came later and that nothing older has to read stands in `BESIDE` (`migrations.mjs`) and is made at the start when it isn't there. The version stays, so an older
server still opens the database and leaves the table alone.

Sign in through Steam (M53). One Steam account belongs to one account here. A SteamID is text, because it is too large for a JavaScript number.
`has_password` is 0 for an account made through Steam until it gets a password: its `pass_hash` is that of a long random word nobody knows.

```sql
CREATE TABLE IF NOT EXISTS steam_links (
  steam_id      TEXT PRIMARY KEY CHECK (typeof(steam_id) = 'text'),
  account_id    INTEGER NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE,
  has_password  INTEGER NOT NULL DEFAULT 1,
  linked_at     INTEGER NOT NULL
);
```

## Rules the database layer adds

- **Saving a character** only works if its `rev` still matches the row, so an old copy can't overwrite a newer one.
- **Deleting a character** sets `deleted_at` and renames it to `<name>#<id>`, which frees the name and lets an admin restore it.
- **Backups** (`src/db/backups.mjs`) go to `backups/` next to the database file: at the start, before a migration, and every
  `backup_every_minutes`. Each is checked. The newest `backups_to_keep` stay, plus the last of each day for 14 days. A `restore.db` next to
  the database takes its place at the next start.
- **Clearing up**, at the start and every hour: logins that have run out, and lines of `audit_log` older than 90 days.

## `characters.data`

The same shape the game keeps in the browser today under `ll-inventory-v1` (backpack, equipment, gold, bank, skills,
stamina, depot, quests), so the server can hand it to the game's own `app/game/inventory.js` and import a browser character
easily (S44). Extra keys for the player's other progress, each the same shape as its browser save:

| Key | Browser save it matches |
|---|---|
| `inv` | `ll-inventory-v1` |
| `skins` | `ll-skin-unlocks-v1` |
| `phoenix` | `ll-phoenix-v1` |
| `kitno` | `ll-kitno-v1` |
| `pvp` | `ll-pvp-v1` |
| `wheel` | `ll-wheel-v1` |
| `seen` | `ll-seen-v1` |
| `notices` | `ll-notices-v1` (the notes about levels this character has seen, and when) |

Settings that belong to a computer (graphics, sound, voice, key layout, hotkeys) stay in the browser.

`data.inv.legends[<vocation>].exp` is the character's real experience. The `xp` and `level` columns are copied from it on every
save, for lists and highscores, so change the experience there (or with the game's `Inventory.addExp`).
