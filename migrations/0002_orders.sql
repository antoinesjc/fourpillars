-- Zodiac Collection orders. Addresses and emails stay in Stripe and Printify;
-- here we keep only what is needed to place and trace the Printify order.
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  stripe_session_id TEXT NOT NULL UNIQUE,
  design_code TEXT NOT NULL,          -- sexagenary indexes of the pillars, e.g. 4-55-13-43
  product TEXT NOT NULL,              -- tee, print
  colour TEXT NOT NULL,
  size TEXT NOT NULL,
  variant_id INTEGER,
  amount INTEGER,                     -- cents
  currency TEXT,
  status TEXT NOT NULL,               -- checkout, paid, placing, on_hold, in_production, printify_failed, needs_attention
  printify_order_id TEXT,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX orders_status ON orders(status);
