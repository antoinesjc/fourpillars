-- One-off Happy New Year email to the mailing list (src/series.js, runNewYear).
ALTER TABLE subscribers ADD COLUMN newyear_sent_at TEXT;
