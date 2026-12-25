package payments_test

import (
	"fmt"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/payments"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/testutil"
)

func TestWebhookAmount(t *testing.T) {
	e := testutil.New(t)
	a := e.Seed(0, 1, 1)

	order := func() string {
		status, out := e.Call("POST", "/api/orders", a.Customers[0].Token,
			`{"restaurant_id":"`+a.Restaurants[0].ID+`","items":[{"name":"dosa","qty":1}],`+
				`"pickup_lat":12.97,"pickup_lng":77.59,"drop_lat":12.98,"drop_lng":77.60,"total":1000}`)
		e.Expect(201, "", status, out)
		return out["id"].(string)
	}
	pay := func(eventID, orderID string, amount float64) (int, map[string]any) {
		body := fmt.Sprintf(`{"id":%q,"type":"payment.succeeded","data":{"order_id":%q,"amount":%v}}`,
			eventID, orderID, amount)
		return send(e, body, payments.Sign(secret, time.Now(), []byte(body)))
	}
	assertOrder := func(orderID string, paid bool) {
		t.Helper()
		want := 0
		if paid {
			want = 1
		}
		if n := count(e, `SELECT count(*) FROM orders WHERE id = $1 AND status = 'PLACED' AND paid_at IS NOT NULL`, orderID); n != want {
			t.Fatalf("paid = %d, want %d", n, want)
		}
		if n := count(e, `SELECT count(*) FROM payments WHERE order_id = $1`, orderID); n != want {
			t.Fatalf("payments = %d, want %d", n, want)
		}
	}

	orderID := order()
	for _, amount := range []float64{0, 500, 999.999} {
		eventID := "evt_" + uuid.NewString()
		status, out := pay(eventID, orderID, amount)
		e.Expect(422, "AMOUNT_MISMATCH", status, out)
		assertOrder(orderID, false)
		if n := count(e, `SELECT count(*) FROM webhook_events WHERE provider_event_id = $1`, eventID); n != 1 {
			t.Fatal("underpaid event not recorded")
		}
		// A redelivery is deduplicated and still pays nothing.
		status, out = pay(eventID, orderID, amount)
		e.Expect(200, "", status, out)
		if out["duplicate"] != true {
			t.Fatalf("body = %v", out)
		}
		assertOrder(orderID, false)
	}

	status, out := pay("evt_"+uuid.NewString(), orderID, 1000)
	e.Expect(200, "", status, out)
	assertOrder(orderID, true)

	overpaid := order()
	status, out = pay("evt_"+uuid.NewString(), overpaid, 2000)
	e.Expect(200, "", status, out)
	assertOrder(overpaid, true)
}
