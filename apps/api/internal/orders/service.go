package orders

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
)

// Service is the order domain's public surface; dispatch consumes it.
type Service interface {
	// Create returns created=false when the idempotency key replays an earlier order.
	Create(ctx context.Context, actor auth.AuthContext, in CreateInput, idempotencyKey string) (o Order, created bool, err error)
	Get(ctx context.Context, actor auth.AuthContext, id uuid.UUID) (Order, error)
	Transition(ctx context.Context, actor auth.AuthContext, id uuid.UUID, to Status, reason string) (Order, error)
}

type CreateInput struct {
	RestaurantID uuid.UUID       `json:"restaurant_id" validate:"required"`
	Items        json.RawMessage `json:"items" validate:"required"`
	PickupLat    *float64        `json:"pickup_lat" validate:"required,gte=-90,lte=90"`
	PickupLng    *float64        `json:"pickup_lng" validate:"required,gte=-180,lte=180"`
	DropLat      *float64        `json:"drop_lat" validate:"required,gte=-90,lte=90"`
	DropLng      *float64        `json:"drop_lng" validate:"required,gte=-180,lte=180"`
	Total        *float64        `json:"total" validate:"required,gte=0,lte=99999999"`
}

type service struct {
	pool *pgxpool.Pool
	// onTransition runs after a status change commits; nil is allowed.
	onTransition func(context.Context, Order)
	// demoAutoDispatch marks new orders paid and READY, skipping restaurant and payment.
	demoAutoDispatch bool
	log              *slog.Logger
}

func NewService(pool *pgxpool.Pool, onTransition func(context.Context, Order), autoDispatch bool, log *slog.Logger) Service {
	return &service{pool: pool, onTransition: onTransition, demoAutoDispatch: autoDispatch, log: log}
}

var (
	errOrderNotFound = httpx.NotFound("ORDER_NOT_FOUND", "order not found")
	errForbidden     = httpx.Forbidden("FORBIDDEN", "you do not have access to this order")

	errNotAssignedRider = httpx.Forbidden("NOT_ASSIGNED_RIDER", "you are not the rider assigned to this order")
)

func (s *service) Create(ctx context.Context, actor auth.AuthContext, in CreateInput, key string) (Order, bool, error) {
	id := uuid.New()
	// ON CONFLICT makes concurrent requests with one key converge on a single row.
	tag, err := s.pool.Exec(ctx, `
		INSERT INTO orders (id, customer_id, restaurant_id, status, total, items,
		                    pickup_lat, pickup_lng, drop_lat, drop_lng, idempotency_key)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NULLIF($11, ''))
		ON CONFLICT (customer_id, idempotency_key) WHERE idempotency_key IS NOT NULL DO NOTHING`,
		id, actor.UserID, in.RestaurantID, StatusPlaced, *in.Total, in.Items,
		*in.PickupLat, *in.PickupLng, *in.DropLat, *in.DropLng, key)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.ConstraintName == "orders_restaurant_id_fkey" {
			return Order{}, false, httpx.Unprocessable("RESTAURANT_NOT_FOUND", "restaurant does not exist")
		}
		// A token can outlive its user (e.g. database reset).
		if errors.As(err, &pgErr) && pgErr.ConstraintName == "orders_customer_id_fkey" {
			return Order{}, false, httpx.Unauthorized("UNAUTHORIZED", "user no longer exists")
		}
		return Order{}, false, err
	}

	if tag.RowsAffected() == 0 {
		o, err := queryOrder(ctx, s.pool, `WHERE o.customer_id = $1 AND o.idempotency_key = $2`, actor.UserID, key)
		return o, false, err
	}
	if s.demoAutoDispatch {
		o, err := s.autoDispatch(ctx, id)
		return o, true, err
	}
	o, err := getByID(ctx, s.pool, id)
	return o, true, err
}

// autoDispatch moves a freshly placed order to READY and notifies dispatch.
func (s *service) autoDispatch(ctx context.Context, id uuid.UUID) (Order, error) {
	tag, err := s.pool.Exec(ctx, `
		UPDATE orders SET status = 'READY', paid_at = COALESCE(paid_at, now()),
		                  ready_at = now(), updated_at = now()
		WHERE id = $1 AND status = 'PLACED'`, id)
	if err != nil {
		return Order{}, err
	}
	o, err := getByID(ctx, s.pool, id)
	if err != nil || tag.RowsAffected() == 0 {
		return o, err
	}
	s.log.Info("demo auto-dispatch: advanced order to READY", "order_id", id)
	if s.onTransition != nil {
		s.onTransition(ctx, o)
	}
	return o, nil
}

func (s *service) Get(ctx context.Context, actor auth.AuthContext, id uuid.UUID) (Order, error) {
	o, err := getByID(ctx, s.pool, id)
	if errors.Is(err, errNotFound) {
		return o, errOrderNotFound
	}
	if err != nil {
		return o, err
	}
	if !canView(actor, o) {
		return Order{}, errForbidden
	}
	return o, nil
}

func (s *service) Transition(ctx context.Context, actor auth.AuthContext, id uuid.UUID, to Status, reason string) (Order, error) {
	var updated Order
	err := pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		o, err := getForUpdate(ctx, tx, id)
		if errors.Is(err, errNotFound) {
			return errOrderNotFound
		}
		if err != nil {
			return err
		}
		if !canAct(actor, o) {
			if actor.Role == auth.RoleRider {
				return errNotAssignedRider
			}
			return errForbidden
		}
		legal, allowed := CanTransition(o.Status, to, actor.Role)
		if !legal {
			e := httpx.Conflict("INVALID_TRANSITION", "order cannot move from "+string(o.Status)+" to "+string(to))
			e.Details = map[string]any{"from": o.Status, "to": to}
			return e
		}
		if !allowed {
			return httpx.Forbidden("FORBIDDEN", "your role cannot perform this transition")
		}
		if RequiresPayment(o.Status, to) && o.PaidAt == nil {
			return httpx.Conflict("PAYMENT_REQUIRED", "order has not been paid")
		}

		if _, err := tx.Exec(ctx, `
			UPDATE orders SET status = $2, updated_at = now(),
				ready_at     = CASE WHEN $2 = 'READY'     THEN now() ELSE ready_at END,
				picked_up_at = CASE WHEN $2 = 'PICKED_UP' THEN now() ELSE picked_up_at END,
				delivered_at = CASE WHEN $2 = 'DELIVERED' THEN now() ELSE delivered_at END,
				cancelled_at = CASE WHEN $2 = 'CANCELLED' THEN now() ELSE cancelled_at END
			WHERE id = $1`, id, string(to)); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO order_events (order_id, from_status, to_status, actor_id, actor_role, reason)
			VALUES ($1, $2, $3, $4, $5, $6)`,
			id, o.Status, to, actor.UserID, actor.Role, reason); err != nil {
			return err
		}
		updated, err = getByID(ctx, tx, id)
		return err
	})
	if err != nil {
		return Order{}, err
	}
	if s.onTransition != nil {
		s.onTransition(ctx, updated)
	}
	return updated, nil
}

// canAct reports whether the caller is a party to the order for status changes.
func canAct(a auth.AuthContext, o Order) bool {
	switch a.Role {
	case auth.RoleCustomer:
		return o.CustomerID == a.UserID
	case auth.RoleRestaurant:
		return o.restaurantUserID == a.UserID
	case auth.RoleRider:
		return o.riderUserID != nil && *o.riderUserID == a.UserID
	}
	return false
}

func canView(a auth.AuthContext, o Order) bool {
	return a.Role == auth.RoleAdmin || canAct(a, o)
}
