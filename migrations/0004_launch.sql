-- One-off launch email to the imported waitlist (sent from the hourly cron, capped per day).
ALTER TABLE subscribers ADD COLUMN launch_sent_at TEXT;
