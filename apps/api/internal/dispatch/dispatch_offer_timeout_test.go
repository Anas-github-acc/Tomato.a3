package dispatch_test

import (
	"context"
	"testing"

	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
)

func TestOfferTimeoutMovesToNextRider(t *testing.T) {
	w := setup(t, 2, func(c *config.Config) { c.DispatchOfferTimeoutSec = 1 })
	w.ping(0, 100)
	w.ping(1, 500)
	w.startWorkers()
	id := w.ready()

	first := w.offer(0, id)
	w.offer(1, id)
	status, body := w.accept(0, first)
	w.Expect(410, "OFFER_EXPIRED", status, body)

	w.eventually(func() bool {
		return w.count(`SELECT count(*) FROM order_events WHERE order_id = $1 AND reason = 'DISPATCH_EXHAUSTED'`, id) == 1
	})
	for _, r := range w.a.Riders {
		if n := w.count(`SELECT count(*) FROM order_events WHERE order_id = $1 AND actor_id = $2 AND reason = 'OFFER_TIMEOUT'`, id, r.ID); n != 1 {
			t.Fatalf("timeouts for rider %s = %d, want 1", r.ID, n)
		}
	}
	if n := w.count(`SELECT count(*) FROM orders WHERE id = $1 AND status = 'READY' AND assigned_rider_id IS NULL`, id); n != 1 {
		t.Fatal("order should still be waiting")
	}
}

func TestUnassignedOrderIsRetriedAndDelivered(t *testing.T) {
	w := setup(t, 1, func(c *config.Config) { c.DispatchRetryDelaySec = 1 })
	w.startWorkers()
	id := w.ready()
	w.eventually(func() bool {
		return w.count(`SELECT count(*) FROM order_events WHERE order_id = $1 AND reason = 'DISPATCH_EXHAUSTED'`, id) == 1
	})

	w.ping(0, 100)
	status, body := w.accept(0, w.offer(0, id))
	w.Expect(200, "", status, body)
	for _, to := range []string{"PICKED_UP", "DELIVERED"} {
		status, body = w.move(id, w.a.Riders[0].Token, to)
		w.Expect(200, "", status, body)
	}
	if load, _ := w.Redis.Get(context.Background(), "rider:load:"+w.a.Riders[0].ID).Int(); load != 0 {
		t.Fatalf("load = %d, want 0", load)
	}
	// Accepted messages are acknowledged.
	w.eventually(func() bool {
		p, err := w.Redis.XPending(context.Background(), w.Config.DispatchStream, w.Config.DispatchConsumerGroup).Result()
		return err == nil && p.Count == 0
	})
}

func TestRejectedByFullRiderMovesOnImmediately(t *testing.T) {
	// The default 30s offer timeout would fail this test if rejection were not signalled.
	w := setup(t, 2)
	w.ping(0, 100)
	w.ping(1, 500)
	w.startWorkers()
	id := w.ready()

	offer := w.offer(0, id)
	w.Redis.Set(context.Background(), "rider:load:"+w.a.Riders[0].ID, 3, 0)
	status, body := w.accept(0, offer)
	w.Expect(409, "RIDER_FULL", status, body)
	status, body = w.accept(1, w.offer(1, id))
	w.Expect(200, "", status, body)
}

func TestPoisonedMessageIsDeadLettered(t *testing.T) {
	w := setup(t, 0, func(c *config.Config) {
		c.DispatchMaxAttempts = 1
		c.DispatchDLQStream = c.DispatchStream + ":dlq"
	})
	ctx := context.Background()
	stream, group := w.Config.DispatchStream, w.Config.DispatchConsumerGroup
	w.Redis.XGroupCreateMkStream(ctx, stream, group, "0")
	w.Redis.XAdd(ctx, &redis.XAddArgs{Stream: stream, Values: []any{"order_id", "x"}})
	// Delivered but never acknowledged, as after a crash.
	w.Redis.XReadGroup(ctx, &redis.XReadGroupArgs{Group: group, Consumer: "dead", Streams: []string{stream, ">"}})

	if err := w.dispatcher().Reap(ctx, "reaper", 0); err != nil {
		t.Fatal(err)
	}
	if n := w.Redis.XLen(ctx, w.Config.DispatchDLQStream).Val(); n != 1 {
		t.Fatalf("dlq length = %d, want 1", n)
	}
	if p := w.Redis.XPending(ctx, stream, group).Val(); p.Count != 0 {
		t.Fatalf("pending = %d, want 0", p.Count)
	}
}
