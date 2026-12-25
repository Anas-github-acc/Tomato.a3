package dispatch_test

import (
	"context"
	"testing"
	"time"

	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/riders"
)

func TestFindCandidates(t *testing.T) {
	w := setup(t, 6)
	for i, metres := range []float64{1000, 100, 2900, 5000, 50, 60} {
		w.ping(i, metres)
	}
	ctx := context.Background()
	// Rider 4 has gone quiet and rider 5 is at capacity.
	stale := float64(time.Now().Add(-2 * time.Minute).Unix())
	w.Redis.ZAdd(ctx, riders.HeartbeatKey, redis.Z{Score: stale, Member: w.a.Riders[4].ID})
	w.Redis.Set(ctx, "rider:load:"+w.a.Riders[5].ID, 3, time.Minute)

	pickup := geo.LatLng{Lat: w.lat, Lng: w.lng}
	check := func(exclude []string, want ...int) {
		t.Helper()
		got, err := w.dispatcher().FindCandidates(ctx, pickup, 3000, exclude)
		if err != nil {
			t.Fatal(err)
		}
		if len(got) != len(want) {
			t.Fatalf("got %+v, want riders %v", got, want)
		}
		for i, idx := range want {
			if got[i].RiderID != w.a.Riders[idx].ID {
				t.Fatalf("position %d = %s, want rider %d", i, got[i].RiderID, idx)
			}
		}
	}
	check(nil, 1, 0, 2)
	check([]string{w.a.Riders[1].ID}, 0, 2)
}
