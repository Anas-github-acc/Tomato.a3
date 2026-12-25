package dispatch

import (
	"context"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
)

// Location is a rider's last reported position; TS is in unix seconds.
type Location = location

// RiderLocation returns nil when the rider is offline.
func (d *Dispatcher) RiderLocation(ctx context.Context, riderID string) (*Location, error) {
	return d.lastLocation(ctx, riderID)
}

// ComputeETA is the estimate tracking streams send, for a loaded order.
func ComputeETA(o orders.Order, loc *Location) ETA { return eta(o, loc) }
