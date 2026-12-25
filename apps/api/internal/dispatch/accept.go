package dispatch

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
)

var (
	errNotOwner        = httpx.Forbidden("FORBIDDEN", "you do not have access to this rider")
	errNotYourOffer    = httpx.Forbidden("FORBIDDEN", "this offer was made to another rider")
	errOfferExpired    = &httpx.Error{Status: http.StatusGone, Code: "OFFER_EXPIRED", Message: "offer has expired"}
	errAlreadyAssigned = httpx.Conflict("ALREADY_ASSIGNED", "order is no longer available")
	errRiderFull       = httpx.Conflict("RIDER_FULL", "rider is at capacity")
)

// Atomic check-and-increment of rider load.
var reserveScript = redis.NewScript(`
local cur = tonumber(redis.call('GET', KEYS[1]) or '0')
if cur >= tonumber(ARGV[1]) then return 0 end
redis.call('INCR', KEYS[1])
return 1
`)

// accept assigns an offered order to a rider.
//
// Two layers guard it. The Redis offer keys (offer:order:<id> NX, offer:<id>
// with a TTL) only decide who is being asked: one live offer per order, and an
// accept after expiry is refused with OFFER_EXPIRED even if the order is still
// free. They are not trusted for correctness, since keys can expire or be lost
// between check and use. Postgres is authoritative: the conditional UPDATE lets
// one rider win an order, and the rider row lock plus active-order count caps a
// rider's load even if the Redis counter is wrong. The assignment commits only
// after the counter is reserved, so a full rider never leaves a partial state.
func (d *Dispatcher) accept(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	rider, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		httpx.Fail(w, r, errNotOwner)
		return
	}
	var owner uuid.UUID
	err = d.pool.QueryRow(ctx, `SELECT user_id FROM riders WHERE id = $1`, rider).Scan(&owner)
	if errors.Is(err, pgx.ErrNoRows) || (err == nil && owner != auth.FromContext(ctx).UserID) {
		err = errNotOwner
	}
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}

	raw, err := d.rdb.Get(ctx, offerKey(chi.URLParam(r, "offerId"))).Bytes()
	if errors.Is(err, redis.Nil) {
		httpx.Fail(w, r, errOfferExpired)
		return
	}
	var o Offer
	if err == nil {
		err = json.Unmarshal(raw, &o)
	}
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	if o.RiderID != rider.String() {
		httpx.Fail(w, r, errNotYourOffer)
		return
	}

	// A disconnecting client must not abort between the reserve and the commit.
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 10*time.Second)
	defer cancel()

	if err := d.assign(ctx, o.OrderID, rider); err != nil {
		if errors.Is(err, errRiderFull) {
			d.clearOffer(ctx, o)
			d.signal(ctx, o.ID, "")
		}
		httpx.Fail(w, r, err)
		return
	}
	d.clearOffer(ctx, o)
	d.signal(ctx, o.ID, o.RiderID)
	d.publish(ctx, o.OrderID, event{Type: "rider_assigned", RiderID: o.RiderID, At: time.Now().Unix()})
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"ok": true, "order_id": o.OrderID, "offer_id": o.ID})
}

func (d *Dispatcher) assign(ctx context.Context, orderID string, rider uuid.UUID) error {
	reserved := false
	err := pgx.BeginFunc(ctx, d.pool, func(tx pgx.Tx) error {
		var capacity, active int
		if err := tx.QueryRow(ctx,
			`SELECT capacity FROM riders WHERE id = $1 FOR NO KEY UPDATE`, rider).Scan(&capacity); err != nil {
			return err
		}
		tag, err := tx.Exec(ctx, `
			UPDATE orders SET assigned_rider_id = $1, updated_at = now()
			WHERE id = $2 AND assigned_rider_id IS NULL AND status = 'READY'`, rider, orderID)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return errAlreadyAssigned
		}
		// Includes the order assigned just above.
		if err := tx.QueryRow(ctx, `
			SELECT count(*) FROM orders
			WHERE assigned_rider_id = $1 AND status IN ('READY', 'PICKED_UP')`, rider).Scan(&active); err != nil {
			return err
		}
		if active > capacity {
			return errRiderFull
		}
		n, err := reserveScript.Run(ctx, d.rdb, []string{loadKey(rider.String())}, capacity).Int()
		if err != nil {
			return err
		}
		if n == 0 {
			return errRiderFull
		}
		reserved = true
		_, err = tx.Exec(ctx, `
			INSERT INTO order_events (order_id, from_status, to_status, actor_id, actor_role, reason)
			VALUES ($1, 'READY', 'READY', $2, $3, 'ASSIGNED')`,
			orderID, auth.FromContext(ctx).UserID, auth.RoleRider)
		return err
	})
	if err != nil && reserved {
		if relErr := releaseScript.Run(ctx, d.rdb, []string{loadKey(rider.String())}).Err(); relErr != nil {
			d.log.ErrorContext(ctx, "release rider load", "rider_id", rider, "error", relErr)
		}
	}
	return err
}
