-- Free accounts (sign in by emailed link) and the paid weekly forecast membership.
-- Unlike the anonymous reading, an account keeps its birth details so the chart and the
-- weekly forecast can be computed again. Deleting the account deletes them.
CREATE TABLE accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT,
  birth_date TEXT,                    -- YYYY-MM-DD
  birth_time TEXT,                    -- HH:MM or NULL
  birth_place TEXT,                   -- place label as resolved, or NULL
  birth_tz TEXT,                      -- IANA zone of the birthplace (or picked by hand)
  birth_lon REAL,
  true_solar INTEGER NOT NULL DEFAULT 0,
  design_code TEXT,                   -- sexagenary indexes of the pillars, matches orders.design_code
  forecast_tz TEXT,                   -- where "Sunday 8am" is
  weekly INTEGER NOT NULL DEFAULT 1,  -- wants the Sunday forecast (only sent to members)
  plan TEXT,                          -- NULL = free, 'monthly', 'lifetime'
  member_status TEXT,                 -- active, past_due, canceled (Stripe subscription status for monthly)
  member_since TEXT,
  member_until TEXT,                  -- monthly: end of the paid period
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  last_forecast_week TEXT,            -- Monday (YYYY-MM-DD) of the last forecast emailed
  email_token TEXT NOT NULL,          -- one-click "stop the weekly email" link
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX accounts_plan ON accounts(plan);
CREATE INDEX accounts_customer ON accounts(stripe_customer_id);

-- Sign-in links. Only a SHA-256 of the token is kept. payload = JSON of what to save on first sign-in.
CREATE TABLE login_tokens (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE,
  payload TEXT,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX login_tokens_email ON login_tokens(email, created_at);

-- Signed-in browsers. Only a SHA-256 of the cookie value is kept.
CREATE TABLE sessions (
  id_hash TEXT PRIMARY KEY,
  account_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX sessions_account ON sessions(account_id);

-- Small key/value store (e.g. the Stripe customer portal configuration id).
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Merch bought while signed in shows up on the account page.
ALTER TABLE orders ADD COLUMN account_id INTEGER;
CREATE INDEX orders_account ON orders(account_id);
