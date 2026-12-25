package orders_test

import (
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/payments"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/testutil"
)

func TestPaymentGate(t *testing.T) {
	e := testutil.New(t)
	a := e.Seed(0, 1, 1)
	restaurant := a.Restaurants[0]
	orderID := e.Order(a.Customers[0], restaurant)
	path := "/api/orders/" + orderID + "/status"

	status, out := e.Call("POST", path, restaurant.Token, `{"status":"ACCEPTED"}`)
	e.Expect(409, "PAYMENT_REQUIRED", status, out)

	body := `{"id":"evt_` + uuid.NewString() + `","type":"payment.succeeded","data":{"order_id":"` + orderID + `","amount":450}}`
	status, out = e.Call("POST", "/api/payments/webhook", "", body,
		"X-Signature", payments.Sign(e.Config.PaymentWebhookSecret, time.Now(), []byte(body)))
	e.Expect(200, "", status, out)

	status, out = e.Call("POST", path, restaurant.Token, `{"status":"ACCEPTED"}`)
	e.Expect(200, "", status, out)
	if out["status"] != "ACCEPTED" || out["paid_at"] == nil {
		t.Fatalf("order = %v", out)
	}
}

func TestUnpaidOrderCanBeCancelled(t *testing.T) {
	e := testutil.New(t)
	a := e.Seed(0, 1, 1)
	path := "/api/orders/" + e.Order(a.Customers[0], a.Restaurants[0]) + "/status"
	status, out := e.Call("POST", path, a.Customers[0].Token, `{"status":"CANCELLED"}`)
	e.Expect(200, "", status, out)
}
