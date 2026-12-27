package orders

import (
	"context"
	"errors"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

var errNotFound = errors.New("orders: not found")

type querier interface {
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

const selectOrder = `
	SELECT o.id, o.customer_id, o.restaurant_id, o.assigned_rider_id, o.status, o.total, o.items,
	       o.pickup_lat, o.pickup_lng, o.drop_lat, o.drop_lng,
	       o.created_at, o.updated_at, o.placed_at, o.ready_at, o.picked_up_at, o.delivered_at, o.cancelled_at, o.paid_at,
	       rs.user_id, rd.user_id
	FROM orders o
	JOIN restaurants rs ON rs.id = o.restaurant_id
	LEFT JOIN riders rd ON rd.id = o.assigned_rider_id `

func queryOrder(ctx context.Context, q querier, clause string, args ...any) (Order, error) {
	var o Order
	err := q.QueryRow(ctx, selectOrder+clause, args...).Scan(
		&o.ID, &o.CustomerID, &o.RestaurantID, &o.AssignedRiderID, &o.Status, &o.Total, &o.Items,
		&o.PickupLat, &o.PickupLng, &o.DropLat, &o.DropLng,
		&o.CreatedAt, &o.UpdatedAt, &o.PlacedAt, &o.ReadyAt, &o.PickedUpAt, &o.DeliveredAt, &o.CancelledAt, &o.PaidAt,
		&o.restaurantUserID, &o.riderUserID,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return o, errNotFound
	}
	return o, err
}

func getByID(ctx context.Context, q querier, id uuid.UUID) (Order, error) {
	return queryOrder(ctx, q, `WHERE o.id = $1`, id)
}

func getForUpdate(ctx context.Context, tx pgx.Tx, id uuid.UUID) (Order, error) {
	return queryOrder(ctx, tx, `WHERE o.id = $1 FOR UPDATE OF o`, id)
}

// ListRestaurants returns up to 200 restaurants by name.
func (s *service) ListRestaurants(ctx context.Context) ([]RestaurantListing, error) {
	rows, err := s.pool.Query(ctx, `SELECT id, name, lat, lng FROM restaurants ORDER BY name ASC LIMIT 200`)
	if err != nil {
		return nil, err
	}
	// CollectRows returns an empty, non-nil slice for no rows, so JSON gets [].
	return pgx.CollectRows(rows, pgx.RowToStructByPos[RestaurantListing])
}
