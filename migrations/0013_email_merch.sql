-- Merch box at the end of account emails (welcome and weekly): which piece each email showed,
-- and every click on it (through /go/merch), so /stats can compare products per email.
ALTER TABLE email_log ADD COLUMN merch TEXT;
CREATE TABLE IF NOT EXISTS email_merch_clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,          -- which email: 'account-welcome' or 'forecast'
  product TEXT NOT NULL,       -- tee, pendant, dogtag, bar, bracelet, cardprint
  account_id INTEGER,          -- who clicked (unique clickers); NULL if the account is gone
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS email_merch_clicks_kp ON email_merch_clicks (kind, product);
