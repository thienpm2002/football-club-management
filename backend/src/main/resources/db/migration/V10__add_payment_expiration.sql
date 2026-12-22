ALTER TABLE payments
    ADD COLUMN expires_at DATETIME(3) NULL
    AFTER confirmed_at;

CREATE INDEX idx_payments_expiration
    ON payments (status, payment_method, provider, expires_at);