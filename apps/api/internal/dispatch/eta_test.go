package dispatch_test

import (
	"testing"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/dispatch"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
)

func TestCompute(t *testing.T) {
	pickup := geo.LatLng{Lat: 12.97, Lng: 77.59}
	drop := geo.LatLng{Lat: pickup.Lat + 2000*metre, Lng: pickup.Lng}
	at := geo.LatLng{Lat: pickup.Lat - 1000*metre, Lng: pickup.Lng}

	for name, c := range map[string]struct {
		status   orders.Status
		rider    *dispatch.RiderSnapshot
		waypoint string
		seconds  int // -1 for null
	}{
		"no rider":      {orders.StatusReady, nil, "awaiting_rider", -1},
		"accepted":      {orders.StatusAccepted, &dispatch.RiderSnapshot{Position: at, SpeedMPS: 10}, "restaurant", 300},
		"ready default": {orders.StatusReady, &dispatch.RiderSnapshot{Position: at}, "restaurant", 500},
		"picked up":     {orders.StatusPickedUp, &dispatch.RiderSnapshot{Position: at, SpeedMPS: 10}, "customer", 300},
		"slow clamped":  {orders.StatusPickedUp, &dispatch.RiderSnapshot{Position: at, SpeedMPS: 0.1}, "customer", 1500},
		"fast clamped":  {orders.StatusPickedUp, &dispatch.RiderSnapshot{Position: at, SpeedMPS: 90}, "customer", 150},
		"delivered":     {orders.StatusDelivered, &dispatch.RiderSnapshot{Position: at}, "none", -1},
	} {
		got := dispatch.Compute(dispatch.OrderSnapshot{Status: c.status, Pickup: pickup, Drop: drop}, c.rider)
		seconds := -1
		if got.ETASeconds != nil {
			seconds = *got.ETASeconds
		}
		if got.Waypoint != c.waypoint || seconds < c.seconds-1 || seconds > c.seconds+1 {
			t.Errorf("%s: waypoint %s, %d s; want %s, %d s", name, got.Waypoint, seconds, c.waypoint, c.seconds)
		}
	}
}
