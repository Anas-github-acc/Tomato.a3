package orders

import (
	"slices"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
)

type Status string

const (
	StatusPlaced    Status = "PLACED"
	StatusAccepted  Status = "ACCEPTED"
	StatusReady     Status = "READY"
	StatusPickedUp  Status = "PICKED_UP"
	StatusDelivered Status = "DELIVERED"
	StatusCancelled Status = "CANCELLED"
)

// transitions maps from → to → roles allowed to make the move.
var transitions = map[Status]map[Status][]string{
	StatusPlaced: {
		StatusAccepted:  {auth.RoleRestaurant},
		StatusCancelled: {auth.RoleCustomer, auth.RoleRestaurant},
	},
	StatusAccepted: {
		StatusReady:     {auth.RoleRestaurant},
		StatusCancelled: {auth.RoleRestaurant},
	},
	StatusReady:    {StatusPickedUp: {auth.RoleRider}},
	StatusPickedUp: {StatusDelivered: {auth.RoleRider}},
}

// RequiresPayment reports whether from → to is blocked until the order is paid.
func RequiresPayment(from, to Status) bool {
	return from == StatusPlaced && to == StatusAccepted
}

// CanTransition reports whether from → to is legal and, if so, whether role may perform it.
func CanTransition(from, to Status, role string) (legal, allowed bool) {
	roles, legal := transitions[from][to]
	return legal, slices.Contains(roles, role)
}
