package riders_test

import (
	"context"
	"encoding/json"
	"slices"
	"testing"
	"time"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/riders"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/testutil"
)

func isOnline(e testutil.Env, riderID string) bool {
	e.T.Helper()
	var online bool
	if err := e.Pool.QueryRow(context.Background(),
		`SELECT is_online FROM riders WHERE id = $1`, riderID).Scan(&online); err != nil {
		e.T.Fatal(err)
	}
	return online
}

func cleanup(e testutil.Env, riderID string) {
	e.T.Cleanup(func() {
		ctx := context.Background()
		if cell := e.Redis.HGet(ctx, riders.LocKey(riderID), "h3").Val(); cell != "" {
			e.Redis.SRem(ctx, riders.CellKey(cell), riderID)
		}
		e.Redis.Del(ctx, riders.LocKey(riderID), riders.OffersKey(riderID))
		e.Redis.ZRem(ctx, riders.HeartbeatKey, riderID)
	})
}

func TestLocationPing(t *testing.T) {
	e := testutil.New(t)
	ctx := context.Background()
	rider := e.Seed(1, 0, 0).Riders[0]
	cleanup(e, rider.ID)

	sub := e.Redis.Subscribe(ctx, riders.LocKey(rider.ID))
	defer sub.Close()
	if _, err := sub.Receive(ctx); err != nil {
		t.Fatal(err)
	}

	path := "/api/riders/" + rider.ID + "/location"
	status, body := e.Call("POST", path, rider.Token,
		`{"lat":12.9,"lng":77.5,"heading":180,"speed_mps":6.1,"accuracy_m":8.2}`)
	e.Expect(204, "", status, body)

	first := geo.Cell(geo.LatLng{Lat: 12.9, Lng: 77.5}, 9)
	if got := e.Redis.HGet(ctx, riders.LocKey(rider.ID), "h3").Val(); got != first {
		t.Fatalf("h3 = %s, want %s", got, first)
	}
	if !e.Redis.SIsMember(ctx, riders.CellKey(first), rider.ID).Val() {
		t.Fatal("rider missing from cell")
	}
	if age := time.Now().Unix() - int64(e.Redis.ZScore(ctx, riders.HeartbeatKey, rider.ID).Val()); age > 5 {
		t.Fatalf("heartbeat age = %d", age)
	}
	if !isOnline(e, rider.ID) {
		t.Fatal("rider not online")
	}
	msgCtx, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()
	msg, err := sub.ReceiveMessage(msgCtx)
	if err != nil {
		t.Fatal(err)
	}
	var published map[string]float64
	if err := json.Unmarshal([]byte(msg.Payload), &published); err != nil || published["speed_mps"] != 6.1 || published["ts"] == 0 {
		t.Fatalf("published = %s", msg.Payload)
	}

	// Moving must leave the old cell.
	status, body = e.Call("POST", path, rider.Token, `{"lat":12.95,"lng":77.55}`)
	e.Expect(204, "", status, body)
	second := geo.Cell(geo.LatLng{Lat: 12.95, Lng: 77.55}, 9)
	cells := []bool{
		e.Redis.SIsMember(ctx, riders.CellKey(first), rider.ID).Val(),
		e.Redis.SIsMember(ctx, riders.CellKey(second), rider.ID).Val(),
	}
	if !slices.Equal(cells, []bool{false, true}) {
		t.Fatalf("cell membership = %v", cells)
	}
}

func TestLocationRejected(t *testing.T) {
	e := testutil.New(t)
	actors := e.Seed(2, 0, 1)
	path := "/api/riders/" + actors.Riders[0].ID + "/location"
	const ok = `{"lat":12.9,"lng":77.5}`

	status, body := e.Call("POST", path, actors.Riders[1].Token, ok)
	e.Expect(403, "FORBIDDEN", status, body)
	status, body = e.Call("POST", path, actors.Customers[0].Token, ok)
	e.Expect(403, "FORBIDDEN", status, body)
	status, body = e.Call("POST", path, "", ok)
	e.Expect(401, "UNAUTHORIZED", status, body)

	for _, bad := range []string{
		`{"lat":91,"lng":77.5}`, `{"lat":12.9,"lng":181}`, `{"lng":77.5}`,
		`{"lat":12.9,"lng":77.5,"speed_mps":-1}`,
	} {
		status, body = e.Call("POST", path, actors.Riders[0].Token, bad)
		e.Expect(400, "VALIDATION_FAILED", status, body)
	}
}

func TestOffers(t *testing.T) {
	e := testutil.New(t)
	rider := e.Seed(1, 0, 0).Riders[0]
	cleanup(e, rider.ID)
	path := "/api/riders/" + rider.ID + "/offers"

	status, body := e.Call("GET", path, "", "")
	e.Expect(200, "", status, body)
	if list, ok := body["offers"].([]any); !ok || len(list) != 0 {
		t.Fatalf("body = %v", body)
	}
	e.Redis.HSet(context.Background(), riders.OffersKey(rider.ID), "offer-1", "order-1")
	status, body = e.Call("GET", path, "", "")
	e.Expect(200, "", status, body)
	got := body["offers"].([]any)[0].(map[string]any)
	if got["offer_id"] != "offer-1" || got["order_id"] != "order-1" {
		t.Fatalf("body = %v", body)
	}
}

func TestOffersWithoutEvalHooks(t *testing.T) {
	seeded := testutil.New(t).Seed(2, 0, 0)
	e := testutil.New(t, func(c *config.Config) { c.EnableEvalHooks = false })
	path := "/api/riders/" + seeded.Riders[0].ID + "/offers"

	status, body := e.Call("GET", path, "", "")
	e.Expect(404, "ROUTE_NOT_FOUND", status, body)
	status, body = e.Call("GET", path, seeded.Riders[1].Token, "")
	e.Expect(403, "FORBIDDEN", status, body)
	status, body = e.Call("GET", path, seeded.Riders[0].Token, "")
	e.Expect(200, "", status, body)
}
