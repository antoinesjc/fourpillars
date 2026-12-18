-- One row per email sent through Resend, for open and click rates on /stats.
-- Filled when we send (id = Resend's email id) and updated by Resend's webhook (/api/resend/webhook).
-- No recipient address is stored: only which email it was and what happened to it.
CREATE TABLE IF NOT EXISTS email_log (
  id TEXT PRIMARY KEY,
  kind TEXT,
  subject TEXT,
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  delivered_at TEXT,
  opened_at TEXT,
  clicked_at TEXT,
  bounced_at TEXT,
  complained_at TEXT,
  opens INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS email_log_kind ON email_log (kind, sent_at);
