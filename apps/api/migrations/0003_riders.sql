-- +goose Up
CREATE TABLE riders (
    id         uuid PRIMARY KEY,
    user_id    uuid NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    capacity   int NOT NULL DEFAULT 2 CHECK (capacity > 0),
    is_online  boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- +goose Down
DROP TABLE riders;
