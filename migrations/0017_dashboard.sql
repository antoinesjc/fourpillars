-- Tabbed /stats dashboard (Dec 31 2026).
-- owner = 1: a checkout opened from our own browser (the one that has opened /stats) or a script.
-- It is left out of the sales funnel unless it was really paid.
ALTER TABLE orders ADD COLUMN owner INTEGER NOT NULL DEFAULT 0;
-- Buy presses have been counted since 12 Dec and our own browser never sends them, so an unpaid
-- checkout without a buy press in the same tab was one of our tests.
UPDATE orders SET owner = 1 WHERE status = 'checkout'
  AND NOT EXISTS (SELECT 1 FROM events e WHERE e.kind = 'buy' AND e.tab IS NOT NULL AND e.tab = orders.tab);
CREATE INDEX IF NOT EXISTS orders_campaign ON orders(campaign);
-- Which link of an email was clicked: counts per campaign and page, never who.
CREATE TABLE IF NOT EXISTS email_link_clicks (
  campaign TEXT NOT NULL,      -- see src/campaign.js
  link TEXT NOT NULL,          -- page path on our site, or host + path elsewhere; no query string
  clicks INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (campaign, link)
);
-- The email whose unsubscribe link was used.
ALTER TABLE subscribers ADD COLUMN unsubscribed_from TEXT;
