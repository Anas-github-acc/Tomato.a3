package dispatch

import (
	"math"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
)

const (
	defaultSpeedMPS = 6.0
	minSpeedMPS     = 2.0
	maxSpeedMPS     = 20.0
)

type OrderSnapshot struct {
	Status       orders.Status
	Pickup, Drop geo.LatLng
}

type RiderSnapshot struct {
	Position geo.LatLng
	SpeedMPS float64 // 0 when unknown
}

type ETA struct {
	ETASeconds *int    `json:"eta_seconds"`
	Waypoint   string  `json:"waypoint"`
	DistanceM  float64 `json:"distance_m"`
}

// Compute estimates the remaining straight-line travel to the customer.
// Waypoint names the rider's next stop.
func Compute(o OrderSnapshot, rider *RiderSnapshot) ETA {
	switch {
	case o.Status == orders.StatusDelivered || o.Status == orders.StatusCancelled:
		return ETA{Waypoint: "none"}
	case rider == nil:
		return ETA{Waypoint: "awaiting_rider"}
	}
	var waypoint string
	var dist float64
	if o.Status == orders.StatusPickedUp {
		waypoint, dist = "customer", geo.DistanceMeters(rider.Position, o.Drop)
	} else {
		waypoint = "restaurant"
		dist = geo.DistanceMeters(rider.Position, o.Pickup) + geo.DistanceMeters(o.Pickup, o.Drop)
	}
	speed := defaultSpeedMPS
	if rider.SpeedMPS > 0 {
		speed = min(maxSpeedMPS, max(minSpeedMPS, rider.SpeedMPS))
	}
	seconds := int(math.Round(dist / speed))
	return ETA{ETASeconds: &seconds, Waypoint: waypoint, DistanceM: math.Round(dist)}
}
