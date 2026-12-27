package orders

import (
	"context"

	"github.com/google/uuid"
)

// RestaurantListing is the public view of a restaurant, for the order picker.
type RestaurantListing struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
	Lat  float64   `json:"lat"`
	Lng  float64   `json:"lng"`
}

type restaurantLister interface {
	ListRestaurants(ctx context.Context) ([]RestaurantListing, error)
}
