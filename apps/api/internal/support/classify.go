package support

import (
	"time"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
)

const (
	preparingLimit    = 10 * time.Minute
	restaurantSlowing = 20 * time.Minute
	riderSearchLimit  = 60 * time.Second
)

type Delay struct {
	Code  string `json:"code"`
	Human string `json:"human"`
}

// Classify names why an order is where it is. It depends only on order state.
func Classify(o orderView, now time.Time) Delay {
	switch o.Status {
	case orders.StatusDelivered:
		return Delay{"DELIVERED", "The order has been delivered."}
	case orders.StatusCancelled:
		return Delay{"CANCELLED", "The order was cancelled."}
	case orders.StatusPickedUp:
		return Delay{"RIDER_EN_ROUTE_TO_CUSTOMER", "The rider has picked up the food and is heading to you."}
	case orders.StatusReady:
		switch {
		case o.AssignedRiderID != nil:
			return Delay{"RIDER_EN_ROUTE_TO_PICKUP", "The food is ready and a rider is on the way to collect it."}
		case o.ReadyAt != nil && now.Sub(*o.ReadyAt) >= riderSearchLimit:
			return Delay{"DISPATCH_STRUGGLING", "The food is ready but we are having trouble finding a free rider."}
		}
		return Delay{"NO_RIDER_YET", "The food is ready and we are looking for a rider."}
	case orders.StatusAccepted:
		accepted := o.PlacedAt
		if o.AcceptedAt != nil {
			accepted = *o.AcceptedAt
		}
		if now.Sub(accepted) > restaurantSlowing {
			return Delay{"RESTAURANT_SLOW", "The restaurant is taking longer than usual to prepare the food."}
		}
		return Delay{"PREPARING", "The restaurant is preparing the food."}
	}

	// PLACED: nothing is being cooked yet.
	if !o.Paid {
		return Delay{"AWAITING_PAYMENT", "Payment is not confirmed yet, so the restaurant cannot accept the order."}
	}
	if now.Sub(o.PlacedAt) >= preparingLimit {
		return Delay{"RESTAURANT_SLOW", "The restaurant has not confirmed the order yet."}
	}
	return Delay{"PREPARING", "The order is waiting for the restaurant to confirm it."}
}
