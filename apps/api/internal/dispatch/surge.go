package dispatch

import (
	"context"
	"errors"
	"time"

	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
)

// Threshold above which a cell is in surge and the search radius widens.
const (
	surgeThreshold        = 10
	surgeRadiusMultiplier = 1.5
	surgeTTL              = 6 * time.Hour
)

func surgeCellKey(cell string) string  { return "surge:cell:" + cell }
func surgeOrderKey(order string) string { return "surge:order:" + order }

// noteSurge records that an order is outstanding in a cell. Idempotent: calling it twice
// for one order counts once, so stream redeliveries do not inflate the counter.
func (d *Dispatcher) noteSurge(ctx context.Context, orderID string, pickup geo.LatLng) {
	cell := geo.Cell(pickup, d.cfg.H3Resolution)
	if cell == "" {
		return
	}
	ok, err := d.rdb.SetNX(ctx, surgeOrderKey(orderID), cell, surgeTTL).Result()
	if err != nil {
		d.log.WarnContext(ctx, "surge note", "order_id", orderID, "error", err)
		return
	}
	if !ok {
		return
	}
	if err := d.rdb.Incr(ctx, surgeCellKey(cell)).Err(); err != nil {
		d.log.WarnContext(ctx, "surge incr", "order_id", orderID, "error", err)
	}
	// So an abandoned counter eventually decays.
	d.rdb.Expire(ctx, surgeCellKey(cell), surgeTTL)
}

// clearSurge releases an order's surge contribution, once.
func (d *Dispatcher) clearSurge(ctx context.Context, orderID string) {
	cell, err := d.rdb.GetDel(ctx, surgeOrderKey(orderID)).Result()
	if errors.Is(err, redis.Nil) || cell == "" {
		return
	}
	if err != nil {
		d.log.WarnContext(ctx, "surge clear", "order_id", orderID, "error", err)
		return
	}
	if err := d.rdb.Decr(ctx, surgeCellKey(cell)).Err(); err != nil {
		d.log.WarnContext(ctx, "surge decr", "order_id", orderID, "error", err)
	}
}

// cellSurge returns how many outstanding orders are tracked in the cell.
func (d *Dispatcher) cellSurge(ctx context.Context, cell string) int {
	if cell == "" {
		return 0
	}
	n, err := d.rdb.Get(ctx, surgeCellKey(cell)).Int()
	if err != nil {
		return 0
	}
	if n < 0 {
		return 0
	}
	return n
}

// surgeAdjustedRadius widens the dispatch radius when the pickup cell is hot.
func (d *Dispatcher) surgeAdjustedRadius(ctx context.Context, pickup geo.LatLng, radiusM float64) float64 {
	cell := geo.Cell(pickup, d.cfg.H3Resolution)
	if d.cellSurge(ctx, cell) >= surgeThreshold {
		return radiusM * surgeRadiusMultiplier
	}
	return radiusM
}
