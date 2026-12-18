-- Luck pillars (大運, members): their direction depends on sex at birth, asked once on /account.
-- 'm' or 'f'; NULL until answered. People typed in on My people can have it too (for the
-- relationship deep dive's timing section).
ALTER TABLE accounts ADD COLUMN sex TEXT;
ALTER TABLE people ADD COLUMN sex TEXT;
