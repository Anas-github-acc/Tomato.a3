package payments_test

import (
	"context"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/payments"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/testutil"
)

const secret = "whsec_aiopen_r2_test"

func eventBody(eventID, typ, orderID string) string {
	// Odd spacing: the signature must cover the raw bytes, not a re-encoding.
	return `{"id":"` + eventID + `",  "type":"` + typ + `","data":{"order_id":"` + orderID + `","amount":450.00}}`
}

func send(e testutil.Env, body, signature string) (int, map[string]any) {
	return e.Call("POST", "/api/payments/webhook", "", body, "X-Signature", signature)
}

func count(e testutil.Env, query, arg string) (n int) {
	e.T.Helper()
	if err := e.Pool.QueryRow(context.Background(), query, arg).Scan(&n); err != nil {
		e.T.Fatal(err)
	}
	return n
}

func TestWebhook(t *testing.T) {
	e := testutil.New(t)
	a := e.Seed(0, 1, 1)
	orderID := e.Order(a.Customers[0], a.Restaurants[0])
	eventID := "evt_" + uuid.NewString()
	body := eventBody(eventID, "payment.succeeded", orderID)
	good := payments.Sign(secret, time.Now(), []byte(body))

	for name, sig := range map[string]string{
		"missing":      "",
		"malformed":    "garbage",
		"no v1":        "t=123",
		"wrong secret": payments.Sign("whsec_wrong", time.Now(), []byte(body)),
		"other body":   payments.Sign(secret, time.Now(), []byte(body+" ")),
		"stale":        payments.Sign(secret, time.Now().Add(-10*time.Minute), []byte(body)),
		"future":       payments.Sign(secret, time.Now().Add(10*time.Minute), []byte(body)),
	} {
		t.Run(name, func(t *testing.T) {
			e := e
			e.T = t
			status, out := send(e, body, sig)
			e.Expect(401, "INVALID_SIGNATURE", status, out)
		})
	}

	// An extra non-matching v1 must not stop the valid one.
	status, out := send(e, body, good+",v1=deadbeef")
	e.Expect(200, "", status, out)
	if out["ok"] != true || out["duplicate"] != nil {
		t.Fatalf("body = %v", out)
	}
	status, out = send(e, body, good)
	e.Expect(200, "", status, out)
	if out["duplicate"] != true {
		t.Fatalf("body = %v", out)
	}
	if n := count(e, `SELECT count(*) FROM payments WHERE order_id = $1`, orderID); n != 1 {
		t.Fatalf("payments = %d", n)
	}
	if n := count(e, `SELECT count(*) FROM orders WHERE id = $1 AND paid_at IS NOT NULL`, orderID); n != 1 {
		t.Fatal("order not marked paid")
	}
}

func TestWebhookRejects(t *testing.T) {
	e := testutil.New(t)
	signed := func(body string) (int, map[string]any) {
		return send(e, body, payments.Sign(secret, time.Now(), []byte(body)))
	}

	status, out := signed(eventBody("evt_"+uuid.NewString(), "payment.failed", uuid.NewString()))
	e.Expect(400, "UNSUPPORTED_EVENT", status, out)

	eventID := "evt_" + uuid.NewString()
	for _, orderID := range []string{uuid.NewString(), "not-a-uuid"} {
		status, out = signed(eventBody(eventID, "payment.succeeded", orderID))
		e.Expect(404, "ORDER_NOT_FOUND", status, out)
	}
	if n := count(e, `SELECT count(*) FROM webhook_events WHERE provider_event_id = $1`, eventID); n != 0 {
		t.Fatal("event for unknown order was recorded")
	}
}

func TestWebhookConcurrentReplay(t *testing.T) {
	e := testutil.New(t)
	a := e.Seed(0, 1, 1)
	orderID := e.Order(a.Customers[0], a.Restaurants[0])
	body := eventBody("evt_"+uuid.NewString(), "payment.succeeded", orderID)
	sig := payments.Sign(secret, time.Now(), []byte(body))

	var wg sync.WaitGroup
	for range 8 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if status, out := send(e, body, sig); status != 200 {
				t.Errorf("status = %d %v", status, out)
			}
		}()
	}
	wg.Wait()
	if n := count(e, `SELECT count(*) FROM payments WHERE order_id = $1`, orderID); n != 1 {
		t.Fatalf("payments = %d", n)
	}
}
