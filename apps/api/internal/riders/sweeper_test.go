package riders_test

import (
	"context"
	"testing"
	"time"

	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/riders"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/testutil"
)

func TestSweep(t *testing.T) {
	e := testutil.New(t)
	ctx := context.Background()
	seeded := e.Seed(2, 0, 0).Riders
	stale, fresh := seeded[0], seeded[1]
	for _, r := range seeded {
		cleanup(e, r.ID)
		status, body := e.Call("POST", "/api/riders/"+r.ID+"/location", r.Token, `{"lat":12.9,"lng":77.5}`)
		e.Expect(204, "", status, body)
	}
	cell := e.Redis.HGet(ctx, riders.LocKey(stale.ID), "h3").Val()
	e.Redis.ZAdd(ctx, riders.HeartbeatKey, redis.Z{Score: float64(time.Now().Add(-2 * time.Minute).Unix()), Member: stale.ID})

	sweeper := riders.Sweeper{Pool: e.Pool, Redis: e.Redis, OfflineAfter: time.Minute}
	if err := sweeper.Sweep(ctx); err != nil {
		t.Fatal(err)
	}

	if isOnline(e, stale.ID) || e.Redis.Exists(ctx, riders.LocKey(stale.ID)).Val() != 0 ||
		e.Redis.SIsMember(ctx, riders.CellKey(cell), stale.ID).Val() ||
		e.Redis.ZScore(ctx, riders.HeartbeatKey, stale.ID).Err() != redis.Nil {
		t.Fatal("stale rider not cleaned up")
	}
	if !isOnline(e, fresh.ID) || !e.Redis.SIsMember(ctx, riders.CellKey(cell), fresh.ID).Val() {
		t.Fatal("fresh rider was swept")
	}

	// The next ping brings the rider back.
	status, body := e.Call("POST", "/api/riders/"+stale.ID+"/location", stale.Token, `{"lat":12.9,"lng":77.5}`)
	e.Expect(204, "", status, body)
	if !isOnline(e, stale.ID) {
		t.Fatal("rider did not come back online")
	}
}

func TestSweeperStops(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan struct{})
	go func() {
		riders.Sweeper{OfflineAfter: time.Minute}.Start(ctx)
		close(done)
	}()
	cancel()
	select {
	case <-done:
	case <-time.After(time.Second):
		t.Fatal("sweeper did not stop")
	}
}
