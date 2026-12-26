package dispatch_test

import (
	"context"
	"testing"

	"github.com/google/uuid"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
)

// Batching: a rider who is already carrying one route-compatible order wins over
// an idle rider that is closer, so the pair rides together.
func TestBatchingPrefersRiderWithCompatibleRoute(t *testing.T) {
	w := setup(t, 2)
	// Rider 0 is further out than rider 1, but already carries a compatible order,
	// so after the batching discount (0.5×) they should still win: 300m×0.5 < 200m.
	w.ping(0, 300)
	w.ping(1, 200)
	w.exec(`UPDATE riders SET capacity = 2`)

	// Give rider 0 an active order going north from the same pickup area.
	existingID := uuid.New()
	customer := w.a.Customers[0].ID
	restaurant := w.a.Restaurants[0].ID
	rider0, err := uuid.Parse(w.a.Riders[0].ID)
	if err != nil {
		t.Fatal(err)
	}
	w.exec(`INSERT INTO orders
		(id, customer_id, restaurant_id, assigned_rider_id, status, total, items,
		 pickup_lat, pickup_lng, drop_lat, drop_lng, paid_at)
		VALUES ($1, $2, $3, $4, 'PICKED_UP', 100, '[]',
		        $5, $6, $7, $6, now())`,
		existingID, customer, restaurant, rider0,
		w.lat, w.lng, w.lat+1500*metre)

	pickup := geo.LatLng{Lat: w.lat, Lng: w.lng}
	drop := geo.LatLng{Lat: w.lat + 1200*metre, Lng: w.lng}

	best, err := w.dispatcher().SelectRider(context.Background(), pickup, drop, 3000, nil)
	if err != nil {
		t.Fatal(err)
	}
	if best == nil || best.RiderID != w.a.Riders[0].ID {
		t.Fatalf("want batch rider %s (further but compatible), got %+v", w.a.Riders[0].ID, best)
	}
}

// Routes that do not match in direction fall back to the idle-closest rider.
func TestBatchingSkipsIncompatibleRoute(t *testing.T) {
	w := setup(t, 2)
	w.ping(0, 500)
	w.ping(1, 100)
	w.exec(`UPDATE riders SET capacity = 2`)

	existingID := uuid.New()
	rider0, _ := uuid.Parse(w.a.Riders[0].ID)
	// Rider 0's existing order heads SOUTH.
	w.exec(`INSERT INTO orders
		(id, customer_id, restaurant_id, assigned_rider_id, status, total, items,
		 pickup_lat, pickup_lng, drop_lat, drop_lng, paid_at)
		VALUES ($1, $2, $3, $4, 'PICKED_UP', 100, '[]',
		        $5, $6, $7, $6, now())`,
		existingID, w.a.Customers[0].ID, w.a.Restaurants[0].ID, rider0,
		w.lat, w.lng, w.lat-1500*metre)

	// New order heads NORTH, so not batchable.
	pickup := geo.LatLng{Lat: w.lat, Lng: w.lng}
	drop := geo.LatLng{Lat: w.lat + 1500*metre, Lng: w.lng}

	best, err := w.dispatcher().SelectRider(context.Background(), pickup, drop, 3000, nil)
	if err != nil {
		t.Fatal(err)
	}
	if best == nil || best.RiderID != w.a.Riders[1].ID {
		t.Fatalf("want closer rider %s, got %+v", w.a.Riders[1].ID, best)
	}
}
