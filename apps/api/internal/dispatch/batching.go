package dispatch

import (
	"context"
	"math"

	"github.com/google/uuid"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
)

// Batching joins a second order to a rider already carrying one when both routes
// go the same way: the new pickup is near the one still outstanding, and both
// dropoffs sit in roughly the same direction. The capacity check in accept.go
// still fences a rider at their row's capacity, so batching never breaks M4.
const (
	batchPickupRadiusM  = 700
	batchDropBearingDeg = 60
	// Multiplier applied to a batchable rider's distance for ranking. <1 wins them ties.
	batchDistanceDiscount = 0.5
)

// bearingDeg is the initial bearing from a to b in degrees [0, 360).
func bearingDeg(a, b geo.LatLng) float64 {
	const rad = math.Pi / 180
	lat1, lat2 := a.Lat*rad, b.Lat*rad
	dLng := (b.Lng - a.Lng) * rad
	y := math.Sin(dLng) * math.Cos(lat2)
	x := math.Cos(lat1)*math.Sin(lat2) - math.Sin(lat1)*math.Cos(lat2)*math.Cos(dLng)
	deg := math.Atan2(y, x) / rad
	if deg < 0 {
		deg += 360
	}
	return deg
}

// bearingDelta is the smallest angle between two bearings, 0..180.
func bearingDelta(a, b float64) float64 {
	d := math.Abs(a - b)
	if d > 180 {
		d = 360 - d
	}
	return d
}

// routeCompatible returns true when joining newPickup→newDrop onto the leg
// existingPickup→existingDrop makes sense: pickups near each other, drops in
// similar direction.
func routeCompatible(existingPickup, existingDrop, newPickup, newDrop geo.LatLng) bool {
	if geo.DistanceMeters(existingPickup, newPickup) > batchPickupRadiusM {
		return false
	}
	return bearingDelta(bearingDeg(existingPickup, existingDrop),
		bearingDeg(newPickup, newDrop)) <= batchDropBearingDeg
}

// batchableRiders looks up candidate riders that already carry exactly one active
// order whose route is compatible with (newPickup, newDrop). Returns the set of
// rider ids that qualify for the batch discount.
func (d *Dispatcher) batchableRiders(ctx context.Context, candidates []Candidate, newPickup, newDrop geo.LatLng) (map[string]bool, error) {
	if len(candidates) == 0 {
		return nil, nil
	}
	ids := make([]uuid.UUID, 0, len(candidates))
	for _, c := range candidates {
		if id, err := uuid.Parse(c.RiderID); err == nil {
			ids = append(ids, id)
		}
	}
	if len(ids) == 0 {
		return nil, nil
	}
	// One active order per rider (we only batch up to 2), pickup+drop for direction.
	rows, err := d.pool.Query(ctx, `
		SELECT assigned_rider_id, pickup_lat, pickup_lng, drop_lat, drop_lng,
		       count(*) OVER (PARTITION BY assigned_rider_id)
		FROM orders
		WHERE assigned_rider_id = ANY($1) AND status IN ('READY', 'PICKED_UP')`, ids)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	type route struct {
		pickup, drop geo.LatLng
		count        int
	}
	byRider := map[string]route{}
	for rows.Next() {
		var r route
		var rider uuid.UUID
		if err := rows.Scan(&rider, &r.pickup.Lat, &r.pickup.Lng, &r.drop.Lat, &r.drop.Lng, &r.count); err != nil {
			return nil, err
		}
		// Keep first row per rider; count tells us how many they have.
		if _, ok := byRider[rider.String()]; !ok {
			byRider[rider.String()] = r
		}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	out := map[string]bool{}
	for rider, r := range byRider {
		if r.count != 1 {
			continue
		}
		if routeCompatible(r.pickup, r.drop, newPickup, newDrop) {
			out[rider] = true
		}
	}
	return out, nil
}
