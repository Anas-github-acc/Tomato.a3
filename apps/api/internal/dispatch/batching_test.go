package dispatch

import (
	"math"
	"testing"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
)

// A metre of latitude in degrees, good enough near the equator for a few km.
const mDeg = 1.0 / 111_195

func TestBearingDeltaWraps(t *testing.T) {
	cases := []struct{ a, b, want float64 }{
		{10, 20, 10},
		{350, 10, 20},
		{0, 180, 180},
		{90, 270, 180},
	}
	for _, c := range cases {
		if got := bearingDelta(c.a, c.b); math.Abs(got-c.want) > 0.001 {
			t.Errorf("bearingDelta(%v,%v) = %v, want %v", c.a, c.b, got, c.want)
		}
	}
}

func TestRouteCompatible(t *testing.T) {
	// Base leg: pickup → 2km north drop.
	pickup := geo.LatLng{Lat: 12.97, Lng: 77.59}
	drop := geo.LatLng{Lat: pickup.Lat + 2000*mDeg, Lng: pickup.Lng}

	// A second order with pickup 300m east, drop also roughly north → compatible.
	nearPickup := geo.LatLng{Lat: pickup.Lat, Lng: pickup.Lng + 300*mDeg}
	nearDrop := geo.LatLng{Lat: pickup.Lat + 2100*mDeg, Lng: pickup.Lng + 300*mDeg}
	if !routeCompatible(pickup, drop, nearPickup, nearDrop) {
		t.Error("expected nearby parallel route to be compatible")
	}

	// Pickup 2km away → too far, rejected on pickup distance.
	farPickup := geo.LatLng{Lat: pickup.Lat + 2000*mDeg, Lng: pickup.Lng}
	if routeCompatible(pickup, drop, farPickup, nearDrop) {
		t.Error("expected far pickup to be rejected")
	}

	// Pickup close, drop in opposite direction → bearing mismatch, rejected.
	oppDrop := geo.LatLng{Lat: pickup.Lat - 2000*mDeg, Lng: pickup.Lng}
	if routeCompatible(pickup, drop, nearPickup, oppDrop) {
		t.Error("expected opposite drop direction to be rejected")
	}
}
