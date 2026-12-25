-- +goose Up
CREATE TABLE payments (
    id                  uuid PRIMARY KEY,
    order_id            uuid NOT NULL REFERENCES orders (id),
    amount              numeric(10, 2) NOT NULL,
    status              text NOT NULL,
    provider_payment_id text NOT NULL UNIQUE,
    created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX payments_order_idx ON payments (order_id);

-- +goose Down
DROP TABLE payments;
