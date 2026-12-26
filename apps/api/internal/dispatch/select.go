package dispatch

import (
	"cmp"
	"context"
	"slices"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
)

// SelectRider is the ranked, surge- and batch-aware wrapper around
// FindCandidates. The pickup radius widens in surging cells, and a rider who
// can combine the new order with one they already carry wins ties.
//
// Returns nil when no rider is reachable.
func (d *Dispatcher) SelectRider(ctx context.Context, pickup, drop geo.LatLng, radiusM float64, exclude []string) (*Candidate, error) {
	radius := d.surgeAdjustedRadius(ctx, pickup, radiusM)
	found, err := d.FindCandidates(ctx, pickup, radius, exclude)
	if err != nil {
		return nil, err
	}
	if len(found) == 0 {
		return nil, nil
	}
	batchable, err := d.batchableRiders(ctx, found, pickup, drop)
	if err != nil {
		// Batching is advisory: fall back to the nearest-first ordering.
		d.log.WarnContext(ctx, "batching lookup", "error", err)
		return &found[0], nil
	}
	if len(batchable) == 0 {
		return &found[0], nil
	}
	ranked := slices.Clone(found)
	slices.SortStableFunc(ranked, func(a, b Candidate) int {
		return cmp.Compare(effectiveDistance(a, batchable), effectiveDistance(b, batchable))
	})
	return &ranked[0], nil
}

func effectiveDistance(c Candidate, batchable map[string]bool) float64 {
	if batchable[c.RiderID] {
		return c.DistanceM * batchDistanceDiscount
	}
	return c.DistanceM
}
