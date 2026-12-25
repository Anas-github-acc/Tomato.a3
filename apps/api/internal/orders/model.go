package orders

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

type Order struct {
	ID              uuid.UUID       `json:"id"`
	CustomerID      uuid.UUID       `json:"customer_id"`
	RestaurantID    uuid.UUID       `json:"restaurant_id"`
	AssignedRiderID *uuid.UUID      `json:"assigned_rider_id"`
	Status          Status          `json:"status"`
	Total           float64         `json:"total"`
	Items           json.RawMessage `json:"items"`
	PickupLat       float64         `json:"pickup_lat"`
	PickupLng       float64         `json:"pickup_lng"`
	DropLat         float64         `json:"drop_lat"`
	DropLng         float64         `json:"drop_lng"`
	CreatedAt       time.Time       `json:"created_at"`
	UpdatedAt       time.Time       `json:"updated_at"`
	PlacedAt        time.Time       `json:"placed_at"`
	ReadyAt         *time.Time      `json:"ready_at"`
	PickedUpAt      *time.Time      `json:"picked_up_at"`
	DeliveredAt     *time.Time      `json:"delivered_at"`
	CancelledAt     *time.Time      `json:"cancelled_at"`
	PaidAt          *time.Time      `json:"paid_at"`

	// User ids behind the restaurant and rider, for access checks.
	restaurantUserID uuid.UUID
	riderUserID      *uuid.UUID
}
