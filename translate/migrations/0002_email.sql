-- Signing in by email as well: a translator has a GitHub account or an email address. SQLite can't let go of
-- a NOT NULL, so the tables are made again. All three, and the ones that point at users first: dropping users
-- while they still did would delete everyone's work with it.
CREATE TABLE users_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  github_id INTEGER UNIQUE,
  login TEXT,
  email TEXT UNIQUE,
  name TEXT,
  created INTEGER NOT NULL,
  CHECK (github_id IS NOT NULL OR email IS NOT NULL)
);
CREATE TABLE sessions_new (
  hash TEXT PRIMARY KEY,
  user INTEGER NOT NULL REFERENCES users_new (id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
) WITHOUT ROWID;
CREATE TABLE drafts_new (
  user INTEGER NOT NULL REFERENCES users_new (id) ON DELETE CASCADE,
  lang TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  changed INTEGER NOT NULL,
  PRIMARY KEY (user, lang, key)
) WITHOUT ROWID;
INSERT INTO users_new (id, github_id, login, name, created) SELECT id, github_id, login, name, created FROM users;
INSERT INTO sessions_new SELECT hash, user, expires FROM sessions;
INSERT INTO drafts_new SELECT user, lang, key, value, changed FROM drafts;
DROP TABLE drafts;
DROP TABLE sessions;
DROP TABLE users;
ALTER TABLE users_new RENAME TO users;
ALTER TABLE sessions_new RENAME TO sessions;
ALTER TABLE drafts_new RENAME TO drafts;
CREATE INDEX sessions_user ON sessions (user);

-- The links emailed, for a day, so that how many were asked for can be counted. Only a link's SHA-256 is here,
-- and `ip` is a keyed hash.
CREATE TABLE links (
  hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  back TEXT NOT NULL,
  ip TEXT NOT NULL,
  created INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
