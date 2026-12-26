package dispatch

import (
	"context"
	"encoding/json"
	"log/slog"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
)

type Dispatcher struct {
	cfg  config.Config
	pool *pgxpool.Pool
	rdb  *redis.Client
	log  *slog.Logger
}

func New(cfg config.Config, pool *pgxpool.Pool, rdb *redis.Client, log *slog.Logger) *Dispatcher {
	return &Dispatcher{cfg: cfg, pool: pool, rdb: rdb, log: log}
}

func loadKey(riderID string) string    { return "rider:load:" + riderID }
func offerKey(offerID string) string   { return "offer:" + offerID }
func orderLockKey(order string) string { return "offer:order:" + order }
func acceptKey(offerID string) string  { return "accept:" + offerID }
func trackingChannel(o string) string  { return "tracking:order:" + o }
func (d *Dispatcher) retryKey() string {
	return strings.TrimSuffix(d.cfg.DispatchStream, ":ready") + ":retry"
}
func (d *Dispatcher) offerTimeout() time.Duration {
	return time.Duration(d.cfg.DispatchOfferTimeoutSec) * time.Second
}

type event struct {
	Type      string        `json:"type"`
	Status    orders.Status `json:"status,omitempty"`
	RiderID   string        `json:"rider_id,omitempty"`
	ExpiresAt int64         `json:"expires_at,omitempty"`
	At        int64         `json:"at,omitempty"`
}

// publish is best effort: subscribers re-read the order periodically.
func (d *Dispatcher) publish(ctx context.Context, orderID string, e event) {
	b, err := json.Marshal(e)
	if err == nil {
		err = d.rdb.Publish(ctx, trackingChannel(orderID), b).Err()
	}
	if err != nil {
		d.log.WarnContext(ctx, "publish tracking event", "order_id", orderID, "error", err)
	}
}

// record writes a dispatch note to the order's history without changing its status.
func (d *Dispatcher) record(ctx context.Context, orderID string, actor uuid.UUID, reason string) {
	_, err := d.pool.Exec(ctx, `
		INSERT INTO order_events (order_id, from_status, to_status, actor_id, actor_role, reason)
		SELECT id, status, status, $2, 'system', $3 FROM orders WHERE id = $1`, orderID, actor, reason)
	if err != nil {
		d.log.WarnContext(ctx, "record order event", "order_id", orderID, "reason", reason, "error", err)
	}
}

// Releases one unit of rider load, never going below zero.
var releaseScript = redis.NewScript(`
if tonumber(redis.call('GET', KEYS[1]) or '0') > 0 then redis.call('DECR', KEYS[1]) end
return 1
`)

// OrderChanged runs after a status transition has committed.
func (d *Dispatcher) OrderChanged(ctx context.Context, o orders.Order) {
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	id := o.ID.String()

	switch {
	case o.Status == orders.StatusReady:
		d.noteSurge(ctx, id, geo.LatLng{Lat: o.PickupLat, Lng: o.PickupLng})
		if err := d.enqueue(ctx, o); err != nil {
			d.log.ErrorContext(ctx, "DISPATCH ENQUEUE FAILED: order will not be dispatched", "order_id", id, "error", err)
		}
	case o.Status == orders.StatusDelivered && o.AssignedRiderID != nil:
		d.clearSurge(ctx, id)
		if err := releaseScript.Run(ctx, d.rdb, []string{loadKey(o.AssignedRiderID.String())}).Err(); err != nil {
			d.log.ErrorContext(ctx, "release rider load", "rider_id", o.AssignedRiderID, "error", err)
		}
	case o.Status == orders.StatusCancelled:
		d.clearSurge(ctx, id)
	}
	d.publish(ctx, id, event{Type: "status", Status: o.Status, At: time.Now().Unix()})
}

func (d *Dispatcher) enqueue(ctx context.Context, o orders.Order) error {
	return d.rdb.XAdd(ctx, &redis.XAddArgs{
		Stream: d.cfg.DispatchStream,
		MaxLen: 100_000,
		Approx: true,
		Values: []any{
			"order_id", o.ID.String(),
			"restaurant_lat", o.PickupLat, "restaurant_lng", o.PickupLng,
			"drop_lat", o.DropLat, "drop_lng", o.DropLng,
			"enqueued_at", time.Now().Unix(),
		},
	}).Err()
}
