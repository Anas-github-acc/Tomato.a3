package riders

import (
	"context"
	"errors"
	"log/slog"
	"strconv"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

// Sweeper marks riders offline once their heartbeat is older than OfflineAfter.
type Sweeper struct {
	Pool         *pgxpool.Pool
	Redis        *redis.Client
	OfflineAfter time.Duration
}

// Start sweeps until ctx is cancelled.
func (s Sweeper) Start(ctx context.Context) {
	ticker := time.NewTicker(max(10*time.Second, s.OfflineAfter/6))
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if err := s.Sweep(ctx); err != nil && ctx.Err() == nil {
				slog.ErrorContext(ctx, "rider sweep", "error", err)
			}
		}
	}
}

// Sweep runs one pass.
func (s Sweeper) Sweep(ctx context.Context) error {
	cutoff := time.Now().Add(-s.OfflineAfter)
	stale, err := s.Redis.ZRangeByScore(ctx, HeartbeatKey, &redis.ZRangeBy{
		Min: "-inf", Max: strconv.FormatInt(cutoff.Unix(), 10),
	}).Result()
	if err != nil {
		return err
	}
	var errs []error
	for _, id := range stale {
		if err := s.offline(ctx, id, cutoff); err != nil {
			errs = append(errs, err)
		}
	}
	return errors.Join(errs...)
}

func (s Sweeper) offline(ctx context.Context, riderID string, cutoff time.Time) error {
	// Postgres first: if it fails, the heartbeat stays and the next tick retries.
	id, parseErr := uuid.Parse(riderID)
	if parseErr == nil {
		if _, err := s.Pool.Exec(ctx,
			`UPDATE riders SET is_online = false WHERE id = $1 AND is_online`, id); err != nil {
			return err
		}
	}
	evicted, err := evict(ctx, s.Redis, riderID, cutoff)
	if err != nil {
		return err
	}
	if evicted {
		slog.InfoContext(ctx, "rider_offline", "rider_id", riderID)
	}
	if parseErr != nil {
		return nil
	}
	// A ping may have landed around the update above; it only writes Postgres
	// when it found no location, so restore the flag here.
	err = s.Redis.ZScore(ctx, HeartbeatKey, riderID).Err()
	if errors.Is(err, redis.Nil) {
		return nil
	}
	if err != nil {
		return err
	}
	_, err = s.Pool.Exec(ctx, `UPDATE riders SET is_online = true WHERE id = $1 AND NOT is_online`, id)
	return err
}
