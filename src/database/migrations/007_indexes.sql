CREATE INDEX idx_users_active ON users (is_active);

CREATE INDEX idx_items_active ON items (is_active);

CREATE INDEX idx_items_stock ON items (stock);

CREATE INDEX idx_reservations_user_id ON reservations (user_id);

CREATE INDEX idx_reservations_item_id ON reservations (item_id);

CREATE INDEX idx_reservations_status ON reservations (status);

CREATE INDEX idx_reservations_created_at ON reservations (created_at DESC);

CREATE UNIQUE INDEX idx_reservations_idempotency_key ON reservations (idempotency_key)
WHERE
    idempotency_key IS NOT NULL;

CREATE INDEX idx_idempotency_status ON idempotency_keys (status);

CREATE INDEX idx_transaction_logs_status ON transaction_logs (status);

CREATE INDEX idx_transaction_logs_created_at ON transaction_logs (created_at DESC);
