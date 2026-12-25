package dispatch_test

import (
	"context"
	"fmt"
	"log/slog"
	"math/rand/v2"
	"testing"
	"time"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/app"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/dispatch"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/testutil"
)

// Roughly one metre of latitude in degrees.
const metre = 1.0 / 111_195

type world struct {
	testutil.Env
	a        testutil.Actors
	lat, lng float64
}

// setup places each test somewhere random so riders left in Redis by other tests are out of range.
func setup(t *testing.T, riders int, mutate ...func(*config.Config)) world {
	t.Helper()
	e := testutil.New(t, mutate...)
	return world{Env: e, a: e.Seed(riders, 1, 1), lat: rand.Float64()*100 - 50, lng: rand.Float64()*300 - 150}
}

func (w world) dispatcher() *dispatch.Dispatcher {
	return dispatch.New(w.Config, w.Pool, w.Redis, slog.Default())
}

func (w world) startWorkers() {
	ctx, cancel := context.WithCancel(context.Background())
	done := app.StartBackground(ctx, w.Config, w.Pool, w.Redis)
	w.T.Cleanup(func() {
		cancel()
		<-done
	})
}

// ping puts rider i the given number of metres north of the restaurant.
func (w world) ping(i int, metres float64) {
	w.T.Helper()
	status, body := w.Call("POST", "/api/riders/"+w.a.Riders[i].ID+"/location", w.a.Riders[i].Token,
		fmt.Sprintf(`{"lat":%f,"lng":%f,"speed_mps":5}`, w.lat+metres*metre, w.lng))
	w.Expect(204, "", status, body)
}

func (w world) order() string {
	w.T.Helper()
	status, body := w.Call("POST", "/api/orders", w.a.Customers[0].Token, fmt.Sprintf(
		`{"restaurant_id":%q,"items":[{"name":"dosa"}],"pickup_lat":%f,"pickup_lng":%f,"drop_lat":%f,"drop_lng":%f,"total":100}`,
		w.a.Restaurants[0].ID, w.lat, w.lng, w.lat+1000*metre, w.lng))
	w.Expect(201, "", status, body)
	return body["id"].(string)
}

func (w world) move(orderID, token, to string) (int, map[string]any) {
	w.T.Helper()
	return w.Call("POST", "/api/orders/"+orderID+"/status", token, `{"status":"`+to+`"}`)
}

// ready drives a new order to READY through the API.
func (w world) ready() string {
	w.T.Helper()
	id := w.order()
	w.exec(`UPDATE orders SET paid_at = now() WHERE id = $1`, id)
	for _, to := range []string{"ACCEPTED", "READY"} {
		status, body := w.move(id, w.a.Restaurants[0].Token, to)
		w.Expect(200, "", status, body)
	}
	return id
}

func (w world) exec(sql string, args ...any) {
	w.T.Helper()
	if _, err := w.Pool.Exec(context.Background(), sql, args...); err != nil {
		w.T.Fatal(err)
	}
}

func (w world) count(sql string, args ...any) (n int) {
	w.T.Helper()
	if err := w.Pool.QueryRow(context.Background(), sql, args...).Scan(&n); err != nil {
		w.T.Fatal(err)
	}
	return n
}

func (w world) accept(rider int, offerID string) (int, map[string]any) {
	r := w.a.Riders[rider]
	return w.Call("POST", "/api/riders/"+r.ID+"/offers/"+offerID+"/accept", r.Token, "")
}

// offer waits for rider i to be offered orderID.
func (w world) offer(rider int, orderID string) string {
	w.T.Helper()
	var found string
	w.eventually(func() bool {
		_, body := w.Call("GET", "/api/riders/"+w.a.Riders[rider].ID+"/offers", "", "")
		list, _ := body["offers"].([]any)
		for _, o := range list {
			if m := o.(map[string]any); m["order_id"] == orderID {
				found = m["offer_id"].(string)
				return true
			}
		}
		return false
	})
	return found
}

func (w world) eventually(ok func() bool) {
	w.T.Helper()
	for deadline := time.Now().Add(15 * time.Second); !ok(); time.Sleep(50 * time.Millisecond) {
		if time.Now().After(deadline) {
			w.T.Fatal("condition not met in time")
		}
	}
}
