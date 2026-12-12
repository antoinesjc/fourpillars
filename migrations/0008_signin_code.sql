-- Sign-in by 6-digit code instead of link: count wrong guesses per code.
ALTER TABLE login_tokens ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0;
