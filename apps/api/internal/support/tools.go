package support

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/dispatch"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
)

const (
	toolGetOrder         = "get_order"
	toolGetRiderLocation = "get_rider_location"
	toolGetRiderETA      = "get_rider_eta"
	toolClassifyDelay    = "classify_delay"
)

func tools() []toolDef {
	schema := map[string]any{
		"type":       "object",
		"properties": map[string]any{"order_id": map[string]any{"type": "string", "description": "The order id"}},
		"required":   []string{"order_id"},
	}
	def := func(name, description string) toolDef {
		return toolDef{Type: "function", Function: functionDef{name, description, schema}}
	}
	return []toolDef{
		def(toolGetOrder, "Current status, timestamps, payment state, total and assigned rider of the order."),
		def(toolGetRiderLocation, "The assigned rider's last reported position. Null if no rider is assigned, the rider is offline, or the order is finished."),
		def(toolGetRiderETA, "Estimated seconds and straight-line distance until the rider reaches the customer. Null when there is no live estimate."),
		def(toolClassifyDelay, "Delay reason code and explanation derived from the order's state. Use it for any question about why an order is late."),
	}
}

type orderView struct {
	Status          orders.Status `json:"status"`
	PlacedAt        time.Time     `json:"placed_at"`
	AcceptedAt      *time.Time    `json:"accepted_at"`
	ReadyAt         *time.Time    `json:"ready_at"`
	PickedUpAt      *time.Time    `json:"picked_up_at"`
	DeliveredAt     *time.Time    `json:"delivered_at"`
	CancelledAt     *time.Time    `json:"cancelled_at"`
	AssignedRiderID *string       `json:"assigned_rider_id"`
	Total           float64       `json:"total"`
	Paid            bool          `json:"paid"`
}

type locationView struct {
	Lat       float64   `json:"lat"`
	Lng       float64   `json:"lng"`
	Heading   float64   `json:"heading"`
	SpeedMPS  float64   `json:"speed_mps"`
	UpdatedAt time.Time `json:"updated_at"`
}

func (s *Service) view(ctx context.Context, o orders.Order) (orderView, error) {
	v := orderView{
		Status: o.Status, PlacedAt: o.PlacedAt, ReadyAt: o.ReadyAt, PickedUpAt: o.PickedUpAt,
		DeliveredAt: o.DeliveredAt, CancelledAt: o.CancelledAt, Total: o.Total, Paid: o.PaidAt != nil,
	}
	if o.AssignedRiderID != nil {
		id := o.AssignedRiderID.String()
		v.AssignedRiderID = &id
	}
	// Orders have no accepted_at column; the history does.
	var at time.Time
	err := s.pool.QueryRow(ctx, `
		SELECT created_at FROM order_events
		WHERE order_id = $1 AND from_status = 'PLACED' AND to_status = 'ACCEPTED'
		ORDER BY id LIMIT 1`, o.ID).Scan(&at)
	switch {
	case err == nil:
		v.AcceptedAt = &at
	case !errors.Is(err, pgx.ErrNoRows):
		return v, err
	}
	return v, nil
}

// liveLocation returns nil unless an active order's rider has pinged recently.
func (s *Service) liveLocation(ctx context.Context, o orders.Order) (*dispatch.Location, error) {
	if o.AssignedRiderID == nil || o.Status == orders.StatusDelivered || o.Status == orders.StatusCancelled {
		return nil, nil
	}
	loc, err := s.dispatcher.RiderLocation(ctx, o.AssignedRiderID.String())
	if err != nil || loc == nil || s.now().Sub(time.Unix(loc.TS, 0)) > s.staleAfter {
		return nil, err
	}
	return loc, nil
}

// runTool executes a tool against o, the one order the caller was authorised for.
// The model's order_id is only checked, never used to look anything up.
func (s *Service) runTool(ctx context.Context, o orders.Order, name string, input json.RawMessage) (any, error) {
	var args struct {
		OrderID string `json:"order_id"`
	}
	if err := json.Unmarshal(input, &args); err != nil || args.OrderID != o.ID.String() {
		return nil, &toolError{"only the order in this conversation (" + o.ID.String() + ") is accessible"}
	}

	switch name {
	case toolGetOrder:
		return s.view(ctx, o)
	case toolGetRiderLocation:
		loc, err := s.liveLocation(ctx, o)
		if err != nil || loc == nil {
			return nil, err
		}
		return locationView{loc.Lat, loc.Lng, loc.Heading, loc.Speed, time.Unix(loc.TS, 0).UTC()}, nil
	case toolGetRiderETA:
		loc, err := s.liveLocation(ctx, o)
		if err != nil || loc == nil {
			return nil, err
		}
		return dispatch.ComputeETA(o, loc), nil
	case toolClassifyDelay:
		v, err := s.view(ctx, o)
		if err != nil {
			return nil, err
		}
		return Classify(v, s.now()), nil
	}
	return nil, &toolError{fmt.Sprintf("unknown tool %q", name)}
}

// toolError is safe to show the model.
type toolError struct{ msg string }

func (e *toolError) Error() string { return e.msg }
