-- Anonymous page views and merch clicks for /stats. No cookies, IPs, query strings or identities:
-- only the page path, whether the visit started there (came from another site or typed in),
-- the referring site's host name, and for clicks which product.
CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,          -- view, pick (product tab on a reading), buy (Order / Buy now pressed)
  path TEXT NOT NULL,          -- e.g. /, /reading, /shop/zodiac-tee
  label TEXT,                  -- product for pick/buy
  entry INTEGER NOT NULL DEFAULT 0, -- 1 = first page of a visit
  ref TEXT,                    -- referring host for entries, e.g. instagram.com
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX events_created ON events(created_at);
