-- +goose Up
CREATE TABLE orders (
    id                uuid PRIMARY KEY,
    customer_id       uuid NOT NULL REFERENCES users (id),
    restaurant_id     uuid NOT NULL REFERENCES restaurants (id),
    assigned_rider_id uuid REFERENCES riders (id),
    status            text NOT NULL DEFAULT 'PLACED'
        CHECK (status IN ('PLACED', 'ACCEPTED', 'READY', 'PICKED_UP', 'DELIVERED', 'CANCELLED')),
    total             numeric(10, 2) NOT NULL CHECK (total >= 0),
    items             jsonb NOT NULL,
    pickup_lat        double precision NOT NULL,
    pickup_lng        double precision NOT NULL,
    drop_lat          double precision NOT NULL,
    drop_lng          double precision NOT NULL,
    idempotency_key   text,
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now(),
    placed_at         timestamptz NOT NULL DEFAULT now(),
    ready_at          timestamptz,
    picked_up_at      timestamptz,
    delivered_at      timestamptz,
    cancelled_at      timestamptz
);

CREATE UNIQUE INDEX orders_customer_idempotency_key
    ON orders (customer_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX orders_status_idx ON orders (status);
CREATE INDEX orders_restaurant_status_idx ON orders (restaurant_id, status);
CREATE INDEX orders_rider_status_idx ON orders (assigned_rider_id, status);

-- +goose Down
DROP TABLE orders;
