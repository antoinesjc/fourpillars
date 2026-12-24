-- One-off Merry Christmas email to the mailing list (src/series.js, runChristmas).
ALTER TABLE subscribers ADD COLUMN christmas_sent_at TEXT;
