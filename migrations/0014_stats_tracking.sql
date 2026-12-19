-- Merch-first /stats (Dec 19 2026). Still no cookies, IPs or birth data.
-- tab: random id kept in sessionStorage, so it lives only as long as one browser tab. It links a
-- reading to the merch taps and checkout that followed in the same tab.
-- src / medium / campaign: utm_* tags of the address the visit started on (never the rest of it).
ALTER TABLE events ADD COLUMN tab TEXT;
ALTER TABLE events ADD COLUMN animal TEXT;    -- chart shown when merch was seen/picked/bought
ALTER TABLE events ADD COLUMN dm TEXT;        -- its Day Master stem
ALTER TABLE events ADD COLUMN src TEXT;
ALTER TABLE events ADD COLUMN medium TEXT;
ALTER TABLE events ADD COLUMN campaign TEXT;
CREATE INDEX events_tab ON events(tab);
ALTER TABLE readings ADD COLUMN tab TEXT;
-- Orders: where the buyer's visit came from and on which page they pressed Order; refunds.
ALTER TABLE orders ADD COLUMN tab TEXT;
ALTER TABLE orders ADD COLUMN ref TEXT;
ALTER TABLE orders ADD COLUMN src TEXT;
ALTER TABLE orders ADD COLUMN medium TEXT;
ALTER TABLE orders ADD COLUMN campaign TEXT;
ALTER TABLE orders ADD COLUMN placement TEXT;  -- path of the page with the Order button
ALTER TABLE orders ADD COLUMN payment_intent TEXT;
ALTER TABLE orders ADD COLUMN refunded_amount INTEGER; -- cents
ALTER TABLE orders ADD COLUMN refunded_at TEXT;
CREATE INDEX orders_payment_intent ON orders(payment_intent);
-- Sign-ups: the page the visitor was on before the account form, and the visit's source.
ALTER TABLE accounts ADD COLUMN signup_from TEXT;
ALTER TABLE accounts ADD COLUMN signup_ref TEXT;
ALTER TABLE accounts ADD COLUMN signup_src TEXT;
ALTER TABLE subscribers ADD COLUMN signup_from TEXT;
