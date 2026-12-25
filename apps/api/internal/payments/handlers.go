// Package payments handles the payment provider's signed webhook.
package payments

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
)

const (
	maxBodyBytes   = 1 << 20
	eventSucceeded = "payment.succeeded"
)

type Handler struct {
	pool    *pgxpool.Pool
	secret  string
	maxSkew time.Duration
}

func NewHandler(pool *pgxpool.Pool, secret string, maxSkew time.Duration) *Handler {
	return &Handler{pool: pool, secret: secret, maxSkew: maxSkew}
}

func (h *Handler) Routes(r chi.Router, webhookMW ...func(http.Handler) http.Handler) {
	r.With(webhookMW...).Post("/api/payments/webhook", h.webhook)
}

type event struct {
	ID   string `json:"id"`
	Type string `json:"type"`
	Data struct {
		OrderID string   `json:"order_id"`
		Amount  *float64 `json:"amount"`
	} `json:"data"`
}

func (h *Handler) webhook(w http.ResponseWriter, r *http.Request) {
	// The signature covers the exact bytes, so read before decoding.
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxBodyBytes))
	if err != nil {
		httpx.Fail(w, r, httpx.BadRequest("INVALID_BODY", "request body could not be read"))
		return
	}
	if err := verify(h.secret, r.Header.Get("X-Signature"), body, time.Now(), h.maxSkew); err != nil {
		httpx.Fail(w, r, httpx.Unauthorized("INVALID_SIGNATURE", "webhook signature is invalid"))
		return
	}

	var ev event
	if err := json.Unmarshal(body, &ev); err != nil {
		httpx.Fail(w, r, httpx.BadRequest("INVALID_JSON", "request body is not valid JSON for this endpoint"))
		return
	}
	if ev.Type != eventSucceeded {
		httpx.Fail(w, r, httpx.BadRequest("UNSUPPORTED_EVENT", "only payment.succeeded is supported"))
		return
	}
	if ev.ID == "" || ev.Data.Amount == nil || *ev.Data.Amount < 0 || *ev.Data.Amount > 99999999 {
		httpx.Fail(w, r, httpx.BadRequest("VALIDATION_FAILED", "id and a valid data.amount are required"))
		return
	}

	duplicate, err := h.apply(r.Context(), ev, body)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	res := map[string]bool{"ok": true}
	if duplicate {
		res["duplicate"] = true
	}
	httpx.WriteJSON(w, http.StatusOK, res)
}

// apply records the event and marks the order paid, all or nothing. An
// underpayment is the exception: the event is kept, the order stays unpaid.
func (h *Handler) apply(ctx context.Context, ev event, body []byte) (duplicate bool, err error) {
	notFound := httpx.NotFound("ORDER_NOT_FOUND", "order not found")
	var underpaid *httpx.Error
	err = pgx.BeginFunc(ctx, h.pool, func(tx pgx.Tx) error {
		tag, err := tx.Exec(ctx, `
			INSERT INTO webhook_events (provider_event_id, received_at, payload)
			VALUES ($1, now(), $2)
			ON CONFLICT (provider_event_id) DO NOTHING`, ev.ID, body)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			duplicate = true
			return nil
		}

		orderID, err := uuid.Parse(ev.Data.OrderID)
		if err != nil {
			return notFound
		}
		// Compared in SQL, where total is an exact numeric.
		var total string
		var covered bool
		err = tx.QueryRow(ctx, `SELECT total::text, $2::numeric >= total FROM orders WHERE id = $1`,
			orderID, *ev.Data.Amount).Scan(&total, &covered)
		if errors.Is(err, pgx.ErrNoRows) {
			// Rolls back the event too, so the provider can redeliver it.
			return notFound
		}
		if err != nil {
			return err
		}
		if !covered {
			received := strconv.FormatFloat(*ev.Data.Amount, 'f', -1, 64)
			slog.WarnContext(ctx, "webhook amount below order total",
				"order_id", orderID, "event_id", ev.ID, "expected_total", total, "received_amount", received)
			underpaid = httpx.Unprocessable("AMOUNT_MISMATCH",
				fmt.Sprintf("webhook amount %s is less than order total %s", received, total))
			// nil commits the event, so a redelivery is treated as a duplicate.
			return nil
		}
		if _, err = tx.Exec(ctx,
			`UPDATE orders SET paid_at = COALESCE(paid_at, now()), updated_at = now() WHERE id = $1`, orderID); err != nil {
			return err
		}
		_, err = tx.Exec(ctx, `
			INSERT INTO payments (id, order_id, amount, status, provider_payment_id)
			VALUES ($1, $2, $3, 'succeeded', $4)`, uuid.New(), orderID, *ev.Data.Amount, ev.ID)
		return err
	})
	if errors.Is(err, notFound) {
		return false, notFound
	}
	if err == nil && underpaid != nil {
		return false, underpaid
	}
	return duplicate, err
}
