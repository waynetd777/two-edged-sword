-- Sending work in as a pull request. `sent` is a string's work as it was last sent, and `merged` as it was when
-- that pull request was taken: it's done with then, so a later change to it in the app isn't undone by sending again.
ALTER TABLE drafts ADD COLUMN sent TEXT;
ALTER TABLE drafts ADD COLUMN merged TEXT;

-- Each translator's last pull request in each language.
CREATE TABLE sends (
  user INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  lang TEXT NOT NULL,
  tried INTEGER NOT NULL,
  pr INTEGER,
  state TEXT,
  head TEXT,
  strings INTEGER,
  opened INTEGER,
  sent INTEGER,
  asked INTEGER,
  PRIMARY KEY (user, lang)
) WITHOUT ROWID;
