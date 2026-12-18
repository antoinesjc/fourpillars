-- "My people": charts saved for family and friends, and invites that link two accounts.
-- Typed-in people belong to one account and are deleted with it.
CREATE TABLE people (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  relation TEXT,                      -- partner, son, friend ... (what the account holder calls them)
  birth_date TEXT NOT NULL,
  birth_time TEXT,
  birth_place TEXT,
  birth_tz TEXT,
  birth_lon REAL,
  true_solar INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX people_account ON people(account_id);

-- Invites by email. The invitee's chart appears on the inviter's board only once they accept,
-- and the inviter then appears on theirs. Either side can remove the link (status 'removed').
-- Only a SHA-256 of the invite token is kept. Invites expire after 30 days.
CREATE TABLE links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inviter_id INTEGER NOT NULL,
  invitee_id INTEGER,                 -- set on accept
  email TEXT NOT NULL COLLATE NOCASE, -- where the invite went
  name TEXT,                          -- the name the inviter typed for them
  relation TEXT,                      -- what the inviter calls them
  back_relation TEXT,                 -- what the invitee calls the inviter (picked on accept)
  token_hash TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, accepted, declined, removed, cancelled
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  accepted_at TEXT
);
CREATE INDEX links_inviter ON links(inviter_id, status);
CREATE INDEX links_invitee ON links(invitee_id, status);
CREATE INDEX links_email ON links(email, status);
