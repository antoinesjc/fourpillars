-- One-off "Which card are you?" email to the mailing list (sent from the hourly cron, capped per day).
ALTER TABLE subscribers ADD COLUMN card_email_sent_at TEXT;
