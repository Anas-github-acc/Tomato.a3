-- +goose Up
-- Demo data for the restaurant picker. The password hash is a placeholder; these are not login accounts.
INSERT INTO users (id, email, password_hash, role, name) VALUES
    ('d3a00000-0000-4000-8000-000000000001', 'demo-restaurant-01@tomato.live', '$2a$10$abcdefghijklmnopqrstuuJXkYLlqG6zMRaPr1eWnCOpWWv4pRNaW', 'restaurant', 'Demo Restaurant 1'),
    ('d3a00000-0000-4000-8000-000000000002', 'demo-restaurant-02@tomato.live', '$2a$10$abcdefghijklmnopqrstuuJXkYLlqG6zMRaPr1eWnCOpWWv4pRNaW', 'restaurant', 'Demo Restaurant 2'),
    ('d3a00000-0000-4000-8000-000000000003', 'demo-restaurant-03@tomato.live', '$2a$10$abcdefghijklmnopqrstuuJXkYLlqG6zMRaPr1eWnCOpWWv4pRNaW', 'restaurant', 'Demo Restaurant 3'),
    ('d3a00000-0000-4000-8000-000000000004', 'demo-restaurant-04@tomato.live', '$2a$10$abcdefghijklmnopqrstuuJXkYLlqG6zMRaPr1eWnCOpWWv4pRNaW', 'restaurant', 'Demo Restaurant 4'),
    ('d3a00000-0000-4000-8000-000000000005', 'demo-restaurant-05@tomato.live', '$2a$10$abcdefghijklmnopqrstuuJXkYLlqG6zMRaPr1eWnCOpWWv4pRNaW', 'restaurant', 'Demo Restaurant 5')
ON CONFLICT (id) DO NOTHING;

INSERT INTO restaurants (id, user_id, name, lat, lng) VALUES
    ('d3b00000-0000-4000-8000-000000000001', 'd3a00000-0000-4000-8000-000000000001', 'Bangalore Biryani House', 12.9719, 77.5937),
    ('d3b00000-0000-4000-8000-000000000002', 'd3a00000-0000-4000-8000-000000000002', 'Koramangala Kitchen', 12.9352, 77.6245),
    ('d3b00000-0000-4000-8000-000000000003', 'd3a00000-0000-4000-8000-000000000003', 'Indiranagar Idli', 12.9719, 77.6412),
    ('d3b00000-0000-4000-8000-000000000004', 'd3a00000-0000-4000-8000-000000000004', 'Whitefield Dosa', 12.9698, 77.7500),
    ('d3b00000-0000-4000-8000-000000000005', 'd3a00000-0000-4000-8000-000000000005', 'Jayanagar Juice Bar', 12.9250, 77.5938)
ON CONFLICT (id) DO NOTHING;

-- +goose Down
-- Deleting the users cascades to their restaurants.
DELETE FROM users WHERE id IN (
    'd3a00000-0000-4000-8000-000000000001',
    'd3a00000-0000-4000-8000-000000000002',
    'd3a00000-0000-4000-8000-000000000003',
    'd3a00000-0000-4000-8000-000000000004',
    'd3a00000-0000-4000-8000-000000000005'
);
