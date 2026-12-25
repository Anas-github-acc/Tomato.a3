package app_test

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/app"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/db"
)

type env struct {
	t    *testing.T
	url  string
	pool *pgxpool.Pool
}

func setup(t *testing.T) env {
	t.Helper()
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL not set")
	}
	ctx := context.Background()
	pool, err := db.Connect(ctx, dsn, 10, 1)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	if err := db.Migrate(ctx, pool, "up"); err != nil {
		t.Fatal(err)
	}
	srv := httptest.NewServer(app.New(config.Config{
		JWTSecret: "test-secret-test-secret-test-secret", JWTIssuer: "tomato-test", JWTTTLHours: 1,
	}, pool, nil))
	t.Cleanup(srv.Close)
	return env{t: t, url: srv.URL, pool: pool}
}

// call is safe to use from multiple goroutines.
func (e env) call(method, path, token, body string, headers ...string) (int, map[string]any) {
	req, err := http.NewRequest(method, e.url+path, strings.NewReader(body))
	if err != nil {
		e.t.Error(err)
		return 0, nil
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	for i := 0; i+1 < len(headers); i += 2 {
		req.Header.Set(headers[i], headers[i+1])
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		e.t.Error(err)
		return 0, nil
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(res.Body)
	var out map[string]any
	_ = json.Unmarshal(raw, &out)
	return res.StatusCode, out
}

func (e env) expect(wantStatus int, wantCode string, status int, body map[string]any) map[string]any {
	e.t.Helper()
	if status != wantStatus {
		e.t.Fatalf("status = %d, want %d; body = %v", status, wantStatus, body)
	}
	if wantCode != "" {
		envelope, _ := body["error"].(map[string]any)
		if envelope["code"] != wantCode || envelope["message"] == "" || envelope["details"] == nil {
			e.t.Fatalf("envelope = %v, want code %s", body, wantCode)
		}
	}
	return body
}

type account struct{ email, token, profileID string }

func (e env) register(role string) account {
	e.t.Helper()
	email := uuid.NewString() + "@example.com"
	extra := ""
	if role == "restaurant" {
		extra = `,"lat":12.97,"lng":77.59`
	}
	status, body := e.call("POST", "/api/auth/register", "",
		`{"email":"`+email+`","password":"password123","role":"`+role+`","name":"T"`+extra+`}`)
	e.expect(201, "", status, body)
	a := account{email: email, token: body["token"].(string)}
	a.profileID, _ = body["user"].(map[string]any)["profile_id"].(string)
	return a
}

func orderBody(restaurantID string) string {
	return `{"restaurant_id":"` + restaurantID + `","items":[{"name":"dosa","qty":2}],` +
		`"pickup_lat":12.97,"pickup_lng":77.59,"drop_lat":12.98,"drop_lng":77.60,"total":249.50}`
}

func TestRegister(t *testing.T) {
	e := setup(t)
	a := e.register("customer")
	status, body := e.call("POST", "/api/auth/register", "",
		`{"email":"`+a.email+`","password":"password123","role":"customer","name":"T"}`)
	e.expect(409, "EMAIL_TAKEN", status, body)

	status, body = e.call("POST", "/api/auth/register", "",
		`{"email":"x@example.com","password":"password123","role":"admin","name":"T"}`)
	e.expect(400, "VALIDATION_FAILED", status, body)
}

func TestLogin(t *testing.T) {
	e := setup(t)
	a := e.register("rider")
	status, body := e.call("POST", "/api/auth/login", "", `{"email":"`+a.email+`","password":"password123"}`)
	e.expect(200, "", status, body)
	if body["token"] == "" || body["user"].(map[string]any)["profile_id"] != a.profileID {
		t.Fatalf("body = %v", body)
	}
	status, body = e.call("POST", "/api/auth/login", "", `{"email":"`+a.email+`","password":"wrong-password"}`)
	e.expect(401, "INVALID_CREDENTIALS", status, body)
}

func TestCreateOrder(t *testing.T) {
	e := setup(t)
	customer, restaurant := e.register("customer"), e.register("restaurant")
	body := orderBody(restaurant.profileID)

	// Parallel replays of one key must yield exactly one order.
	const n = 8
	key := uuid.NewString()
	var wg sync.WaitGroup
	statuses := make([]int, n)
	ids := make([]any, n)
	for i := range n {
		wg.Add(1)
		go func() {
			defer wg.Done()
			status, out := e.call("POST", "/api/orders", customer.token, body, "Idempotency-Key", key)
			statuses[i], ids[i] = status, out["id"]
		}()
	}
	wg.Wait()
	created := 0
	for i := range n {
		if statuses[i] == 201 {
			created++
		} else if statuses[i] != 200 {
			t.Fatalf("status = %d", statuses[i])
		}
		if ids[i] == nil || ids[i] != ids[0] {
			t.Fatalf("ids differ: %v", ids)
		}
	}
	if created != 1 {
		t.Fatalf("created = %d, want 1", created)
	}

	status, out := e.call("POST", "/api/orders", customer.token, body, "Idempotency-Key", uuid.NewString())
	e.expect(201, "", status, out)
	if out["status"] != "PLACED" || out["total"] != 249.5 || out["id"] == ids[0] {
		t.Fatalf("order = %v", out)
	}

	status, out = e.call("POST", "/api/orders", customer.token, orderBody(uuid.NewString()))
	e.expect(422, "RESTAURANT_NOT_FOUND", status, out)
	status, out = e.call("POST", "/api/orders", restaurant.token, body)
	e.expect(403, "FORBIDDEN", status, out)
	status, out = e.call("POST", "/api/orders", "", body)
	e.expect(401, "UNAUTHORIZED", status, out)
}

func TestOrderStatus(t *testing.T) {
	e := setup(t)
	customer, restaurant, rider := e.register("customer"), e.register("restaurant"), e.register("rider")
	status, o := e.call("POST", "/api/orders", customer.token, orderBody(restaurant.profileID))
	e.expect(201, "", status, o)
	path := "/api/orders/" + o["id"].(string) + "/status"

	status, out := e.call("POST", path, restaurant.token, `{"status":"READY"}`)
	e.expect(409, "INVALID_TRANSITION", status, out)
	status, out = e.call("POST", path, customer.token, `{"status":"ACCEPTED"}`)
	e.expect(403, "FORBIDDEN", status, out)
	status, out = e.call("POST", path, e.register("restaurant").token, `{"status":"ACCEPTED"}`)
	e.expect(403, "FORBIDDEN", status, out)

	if _, err := e.pool.Exec(context.Background(),
		`UPDATE orders SET paid_at = now() WHERE id = $1`, o["id"]); err != nil {
		t.Fatal(err)
	}

	for _, step := range []struct{ token, to string }{
		{restaurant.token, "ACCEPTED"},
		{restaurant.token, "READY"},
		{rider.token, "PICKED_UP"},
		{rider.token, "DELIVERED"},
	} {
		if step.to == "PICKED_UP" {
			if _, err := e.pool.Exec(context.Background(),
				`UPDATE orders SET assigned_rider_id = $2 WHERE id = $1`, o["id"], rider.profileID); err != nil {
				t.Fatal(err)
			}
		}
		status, out := e.call("POST", path, step.token, `{"status":"`+step.to+`"}`)
		e.expect(200, "", status, out)
		if out["status"] != step.to {
			t.Fatalf("status = %v, want %s", out["status"], step.to)
		}
	}

	status, out = e.call("POST", path, restaurant.token, `{"status":"CANCELLED"}`)
	e.expect(409, "INVALID_TRANSITION", status, out)
}

func TestGetOrder(t *testing.T) {
	e := setup(t)
	customer, restaurant := e.register("customer"), e.register("restaurant")
	status, o := e.call("POST", "/api/orders", customer.token, orderBody(restaurant.profileID))
	e.expect(201, "", status, o)
	path := "/api/orders/" + o["id"].(string)

	for _, a := range []account{customer, restaurant} {
		status, out := e.call("GET", path, a.token, "")
		e.expect(200, "", status, out)
	}
	status, out := e.call("GET", path, e.register("customer").token, "")
	e.expect(403, "FORBIDDEN", status, out)
	status, out = e.call("GET", "/api/orders/"+uuid.NewString(), customer.token, "")
	e.expect(404, "ORDER_NOT_FOUND", status, out)
}
