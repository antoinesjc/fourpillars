-- Tell a new reading apart from a recalculation or reload in the same browser tab,
-- so /stats can count people, not page loads. Rows before this migration have NULL.
ALTER TABLE readings ADD COLUMN repeat INTEGER;
CREATE INDEX readings_created ON readings(created_at);
