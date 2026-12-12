-- Welcome series: email 2 (Fire Goat guide) 7 days after the welcome, email 3 (Zodiac Collection) after 14.
ALTER TABLE subscribers ADD COLUMN fire_goat_sent_at TEXT;
ALTER TABLE subscribers ADD COLUMN collection_sent_at TEXT;
