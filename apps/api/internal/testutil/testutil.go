// Package testutil wires the app against real Postgres and Redis for tests.
package testutil

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/app"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/db"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/redisx"
)

const (
	devDatabaseURL = "postgres://postgres:postgres@localhost:5432/tomato?sslmode=disable"
	devRedisURL    = "redis://localhost:6379/0"
)

type Env struct {
	T      *testing.T
	URL    string
	Config config.Config
	Pool   *pgxpool.Pool
	Redis  *redis.Client
}

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// New skips the test when Postgres or Redis is unreachable.
func New(t *testing.T, mutate ...func(*config.Config)) Env {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	pool, err := db.Connect(ctx, envOr("TEST_DATABASE_URL", devDatabaseURL), 10, 1)
	if err != nil {
		t.Skipf("postgres unavailable: %v", err)
	}
	t.Cleanup(pool.Close)
	if err := db.Migrate(ctx, pool, "up"); err != nil {
		t.Fatal(err)
	}
	rdb, err := redisx.New(envOr("TEST_REDIS_URL", devRedisURL), 10)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = rdb.Close() })
	if err := rdb.Ping(ctx).Err(); err != nil {
		t.Skipf("redis unavailable: %v", err)
	}

	cfg := config.Config{
		JWTSecret: "test-secret-test-secret-test-secret", JWTIssuer: "tomato-test", JWTTTLHours: 1,
		H3Resolution: 9, RiderOfflineAfterSec: 60,
		PaymentWebhookSecret: "whsec_aiopen_r2_test", PaymentWebhookMaxSkewSec: 300,
		EnableEvalHooks:      true,
		DispatchRadiusMeters: 3000, DispatchOfferTimeoutSec: 30, DispatchMaxAttempts: 10,
		DispatchWorkerConcurrency: 4, DispatchRetryDelaySec: 60,
		// Unique per test, so one test's workers never consume another's orders.
		DispatchStream: "test:" + uuid.NewString() + ":ready", DispatchConsumerGroup: "dispatchers",
		DispatchDLQStream: "test:dlq", SSEHeartbeatSec: 15, TrackingPublishIntervalSec: 5,
	}
	for _, m := range mutate {
		m(&cfg)
	}
	srv := httptest.NewServer(app.New(cfg, pool, rdb))
	t.Cleanup(srv.Close)
	return Env{T: t, URL: srv.URL, Config: cfg, Pool: pool, Redis: rdb}
}

// Call sends a request and decodes any JSON response.
func (e Env) Call(method, path, token, body string, headers ...string) (int, map[string]any) {
	e.T.Helper()
	req, err := http.NewRequest(method, e.URL+path, strings.NewReader(body))
	if err != nil {
		e.T.Fatal(err)
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	for i := 0; i+1 < len(headers); i += 2 {
		req.Header.Set(headers[i], headers[i+1])
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		e.T.Fatal(err)
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(res.Body)
	var out map[string]any
	_ = json.Unmarshal(raw, &out)
	return res.StatusCode, out
}

// Expect asserts the status and, when code is non-empty, the error code.
func (e Env) Expect(wantStatus int, wantCode string, status int, body map[string]any) map[string]any {
	e.T.Helper()
	if status != wantStatus {
		e.T.Fatalf("status = %d, want %d; body = %v", status, wantStatus, body)
	}
	if wantCode != "" {
		envelope, _ := body["error"].(map[string]any)
		if envelope["code"] != wantCode {
			e.T.Fatalf("body = %v, want code %s", body, wantCode)
		}
	}
	return body
}

type Actor struct{ ID, Token string }

type Actors struct{ Riders, Restaurants, Customers []Actor }

// Seed creates actors through the eval hook.
func (e Env) Seed(riders, restaurants, customers int) Actors {
	e.T.Helper()
	b, _ := json.Marshal(map[string]any{
		"riders": riders, "restaurants": restaurants, "customers": customers,
		"near": map[string]float64{"lat": 12.9716, "lng": 77.5946}, "rider_capacity": 3,
	})
	status, body := e.Call("POST", "/api/eval/actors", "", string(b))
	e.Expect(200, "", status, body)
	raw, _ := json.Marshal(body)
	var out Actors
	if err := json.Unmarshal(raw, &out); err != nil {
		e.T.Fatal(err)
	}
	return out
}

// Order places an order and returns its id.
func (e Env) Order(customer, restaurant Actor) string {
	e.T.Helper()
	status, body := e.Call("POST", "/api/orders", customer.Token,
		`{"restaurant_id":"`+restaurant.ID+`","items":[{"name":"dosa","qty":1}],`+
			`"pickup_lat":12.97,"pickup_lng":77.59,"drop_lat":12.98,"drop_lng":77.60,"total":450}`)
	e.Expect(201, "", status, body)
	return body["id"].(string)
}
