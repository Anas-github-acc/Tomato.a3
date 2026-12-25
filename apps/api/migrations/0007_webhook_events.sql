-- +goose Up
CREATE TABLE webhook_events (
    provider_event_id text PRIMARY KEY,
    received_at       timestamptz NOT NULL DEFAULT now(),
    payload           jsonb NOT NULL
);

-- +goose Down
DROP TABLE webhook_events;
