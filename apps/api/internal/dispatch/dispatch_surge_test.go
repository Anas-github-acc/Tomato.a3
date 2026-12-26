package dispatch_test

import (
	"context"
	"testing"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
)

// Surge-aware assignment: when the pickup cell has many outstanding orders, the
// search radius widens so riders beyond the base radius are still offered.
func TestSurgeWidensSearchRadius(t *testing.T) {
	w := setup(t, 1)
	// Park the rider at 3500 metres — outside the 3000m base radius, inside 4500m (1.5×).
	w.ping(0, 3500)
	ctx := context.Background()
	d := w.dispatcher()

	pickup := geo.LatLng{Lat: w.lat, Lng: w.lng}
	drop := geo.LatLng{Lat: w.lat + 1000*metre, Lng: w.lng}

	// Without surge, the far rider is unreachable.
	best, err := d.SelectRider(ctx, pickup, drop, 3000, nil)
	if err != nil {
		t.Fatal(err)
	}
	if best != nil {
		t.Fatalf("baseline: expected no candidate, got %+v", best)
	}

	// Inflate the cell counter above the surge threshold.
	cell := geo.Cell(pickup, w.Config.H3Resolution)
	if err := w.Redis.Set(ctx, "surge:cell:"+cell, 20, 0).Err(); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { w.Redis.Del(ctx, "surge:cell:"+cell) })

	best, err = d.SelectRider(ctx, pickup, drop, 3000, nil)
	if err != nil {
		t.Fatal(err)
	}
	if best == nil || best.RiderID != w.a.Riders[0].ID {
		t.Fatalf("with surge: want rider %s, got %+v", w.a.Riders[0].ID, best)
	}
}
