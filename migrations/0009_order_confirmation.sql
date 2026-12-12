-- Customer order-confirmation email: sent once per paid order.
ALTER TABLE orders ADD COLUMN confirm_sent_at TEXT;
