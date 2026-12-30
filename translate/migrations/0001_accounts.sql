-- Translators, by their GitHub account. No email address is asked for or kept.
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  github_id INTEGER NOT NULL UNIQUE,
  login TEXT NOT NULL,
  name TEXT,
  created INTEGER NOT NULL
);

-- Who's signed in. The cookie's own value isn't here, only its SHA-256.
CREATE TABLE sessions (
  hash TEXT PRIMARY KEY,
  user INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX sessions_user ON sessions (user);

-- A translator's work, a row for each string: what they changed it to, and what they found right, as JSON.
CREATE TABLE drafts (
  user INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  lang TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  changed INTEGER NOT NULL,
  PRIMARY KEY (user, lang, key)
) WITHOUT ROWID;
