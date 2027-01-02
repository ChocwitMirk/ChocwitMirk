// The database's versions, oldest first (contract: server/DATABASE.md). Never edit one that has shipped: add a new one.
// Each runs once, inside a transaction. PRAGMAs are set when the file is opened (index.mjs), not here.

export const MIGRATIONS = [
  {
    version: 1,
    sql: `
CREATE TABLE schema_version (version INTEGER NOT NULL);

CREATE TABLE accounts (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pass_hash     TEXT NOT NULL,
  email         TEXT,
  is_admin      INTEGER NOT NULL DEFAULT 0,
  banned_until  INTEGER,
  ban_reason    TEXT,
  created_at    INTEGER NOT NULL,
  last_login    INTEGER
);

CREATE TABLE sessions (
  token         TEXT PRIMARY KEY,
  account_id    INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at    INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL,
  ip            TEXT
);

CREATE TABLE characters (
  id            INTEGER PRIMARY KEY,
  account_id    INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  vocation      TEXT NOT NULL,
  level         INTEGER NOT NULL DEFAULT 1,
  xp            INTEGER NOT NULL DEFAULT 0,
  area          TEXT NOT NULL,
  x REAL NOT NULL, y REAL NOT NULL, z REAL NOT NULL, yaw REAL NOT NULL DEFAULT 0,
  hp INTEGER NOT NULL, mana INTEGER NOT NULL,
  look          TEXT NOT NULL,
  data          TEXT NOT NULL,
  rev           INTEGER NOT NULL DEFAULT 0,
  deleted_at    INTEGER,
  created_at    INTEGER NOT NULL,
  last_seen     INTEGER
);
CREATE INDEX characters_account ON characters(account_id);

CREATE TABLE world_objects (
  id            INTEGER PRIMARY KEY,
  area          TEXT NOT NULL,
  kind          TEXT NOT NULL,
  owner_id      INTEGER REFERENCES characters(id) ON DELETE SET NULL,
  data          TEXT NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE INDEX world_objects_area ON world_objects(area);

CREATE TABLE sleepers (
  character_id  INTEGER PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
  area TEXT NOT NULL, x REAL NOT NULL, y REAL NOT NULL, z REAL NOT NULL,
  since         INTEGER NOT NULL
);

CREATE TABLE server_kv (
  key TEXT PRIMARY KEY, value TEXT NOT NULL
);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  account_id INTEGER, character_id INTEGER,
  kind TEXT NOT NULL,
  detail TEXT
);
CREATE INDEX audit_log_at ON audit_log(at);

INSERT INTO schema_version VALUES (1);
`,
  },
];

/** Tables that came later and stand beside the others. An older server doesn't know them and leaves them alone, so they need no new version, and the way
 *  back to it stays open (M51). Only for a table that nothing older has to read; a change to an old table is a migration.
 *  M53: sign in through Steam. One Steam account, one account here */
export const BESIDE = `
CREATE TABLE IF NOT EXISTS steam_links (
  steam_id      TEXT PRIMARY KEY CHECK (typeof(steam_id) = 'text'),
  account_id    INTEGER NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE,
  has_password  INTEGER NOT NULL DEFAULT 1,
  linked_at     INTEGER NOT NULL
);
`;
