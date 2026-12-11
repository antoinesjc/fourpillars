-- People who asked to hear from Four Pillars. Birth data is never stored.
CREATE TABLE subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  source TEXT NOT NULL,                -- 'waitlist', 'reading', 'merch', 'import'
  animal TEXT,                         -- zodiac animal, if they signed up from a reading
  day_master TEXT,                     -- Day Master stem, if known
  consent_at TEXT NOT NULL,
  unsubscribe_token TEXT NOT NULL,
  welcome_sent_at TEXT,
  unsubscribed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- "Notify me" clicks on merch that is not on sale yet: which designs to make first.
CREATE TABLE merch_interest (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id TEXT NOT NULL,
  email TEXT,
  animal TEXT,
  day_master TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX merch_interest_product ON merch_interest(product_id);

-- Anonymous reading counts (no dates, times or places).
CREATE TABLE readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal TEXT NOT NULL,
  day_master TEXT NOT NULL,
  has_time INTEGER NOT NULL,
  has_place INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
