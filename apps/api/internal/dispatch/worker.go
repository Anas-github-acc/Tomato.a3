package dispatch

import (
	"context"
	"errors"
	"fmt"
	"runtime/debug"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
)

const (
	readBlock    = 2 * time.Second
	reapEvery    = 60 * time.Second
	reclaimAfter = 60 * time.Second
	// Must stay well under reclaimAfter so a long-running job is not reclaimed.
	heartbeatEvery = 10 * time.Second
)

// Start runs the workers, the reaper and the retry promoter until ctx is
// cancelled. In-flight jobs are left unacknowledged for redelivery.
func (d *Dispatcher) Start(ctx context.Context) {
	workers := max(1, d.cfg.DispatchWorkerConcurrency)
	// Workers block on Redis, so they get their own pool and cannot starve HTTP.
	opts := *d.rdb.Options()
	opts.PoolSize = workers + 8
	bg := *d
	bg.rdb = redis.NewClient(&opts)
	defer bg.rdb.Close()

	if err := bg.ensureGroup(ctx); err != nil && ctx.Err() == nil {
		bg.log.ErrorContext(ctx, "create consumer group", "error", err)
	}

	host := "dispatcher-" + uuid.NewString()[:8]
	var wg sync.WaitGroup
	for i := range workers {
		spawn(&wg, func() { bg.work(ctx, host+"-"+strconv.Itoa(i)) })
	}
	spawn(&wg, func() {
		every(ctx, reapEvery, func() {
			if err := bg.Reap(ctx, host+"-reaper", reclaimAfter); err != nil && ctx.Err() == nil {
				bg.log.ErrorContext(ctx, "reap pending dispatches", "error", err)
			}
		})
	})
	spawn(&wg, func() {
		every(ctx, time.Second, func() {
			if err := bg.promoteRetries(ctx); err != nil && ctx.Err() == nil {
				bg.log.ErrorContext(ctx, "promote dispatch retries", "error", err)
			}
		})
	})
	wg.Wait()
}

func every(ctx context.Context, d time.Duration, fn func()) {
	t := time.NewTicker(d)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			fn()
		}
	}
}

// ensureGroup reads from the start of the stream, so orders queued before the
// group existed are still dispatched; handled ones are acked immediately.
func (d *Dispatcher) ensureGroup(ctx context.Context) error {
	err := d.rdb.XGroupCreateMkStream(ctx, d.cfg.DispatchStream, d.cfg.DispatchConsumerGroup, "0").Err()
	if err != nil && strings.HasPrefix(err.Error(), "BUSYGROUP") {
		return nil
	}
	return err
}

func (d *Dispatcher) work(ctx context.Context, consumer string) {
	for ctx.Err() == nil {
		res, err := d.rdb.XReadGroup(ctx, &redis.XReadGroupArgs{
			Group:    d.cfg.DispatchConsumerGroup,
			Consumer: consumer,
			Streams:  []string{d.cfg.DispatchStream, ">"},
			Count:    1,
			Block:    readBlock,
		}).Result()
		if errors.Is(err, redis.Nil) {
			continue
		}
		if err != nil {
			if ctx.Err() != nil {
				return
			}
			d.log.ErrorContext(ctx, "read dispatch stream", "error", err)
			select {
			case <-ctx.Done():
				return
			case <-time.After(time.Second):
			}
			// Redis may have been flushed or replaced.
			_ = d.ensureGroup(ctx)
			continue
		}
		for _, s := range res {
			for _, m := range s.Messages {
				d.process(ctx, consumer, m)
			}
		}
	}
}

func (d *Dispatcher) process(ctx context.Context, consumer string, m redis.XMessage) {
	defer func() {
		if rec := recover(); rec != nil {
			d.log.ErrorContext(ctx, "dispatch panic", "message_id", m.ID, "panic", rec, "stack", string(debug.Stack()))
		}
	}()
	orderID, _ := m.Values["order_id"].(string)
	// JUSTID resets the idle time without counting as a delivery.
	beat := func() {
		err := d.rdb.XClaimJustID(ctx, &redis.XClaimArgs{
			Stream: d.cfg.DispatchStream, Group: d.cfg.DispatchConsumerGroup,
			Consumer: consumer, Messages: []string{m.ID},
		}).Err()
		if err != nil && ctx.Err() == nil {
			d.log.WarnContext(ctx, "dispatch heartbeat", "message_id", m.ID, "error", err)
		}
	}
	if err := d.handle(ctx, orderID, beat); err != nil {
		if ctx.Err() == nil {
			d.log.ErrorContext(ctx, "dispatch failed", "order_id", orderID, "message_id", m.ID, "error", err)
		}
		return
	}
	if err := d.rdb.XAck(context.WithoutCancel(ctx), d.cfg.DispatchStream, d.cfg.DispatchConsumerGroup, m.ID).Err(); err != nil {
		d.log.WarnContext(ctx, "ack dispatch", "message_id", m.ID, "error", err)
	}
}

// Reap redelivers messages idle for minIdle and dead-letters those already
// delivered DISPATCH_MAX_ATTEMPTS times.
func (d *Dispatcher) Reap(ctx context.Context, consumer string, minIdle time.Duration) error {
	stream, group := d.cfg.DispatchStream, d.cfg.DispatchConsumerGroup
	pending, err := d.rdb.XPendingExt(ctx, &redis.XPendingExtArgs{
		Stream: stream, Group: group, Idle: minIdle, Start: "-", End: "+",
		Count: int64(max(1, d.cfg.DispatchWorkerConcurrency)),
	}).Result()
	if err != nil {
		return err
	}
	var wg sync.WaitGroup
	defer wg.Wait()
	for _, p := range pending {
		msgs, err := d.rdb.XClaim(ctx, &redis.XClaimArgs{
			Stream: stream, Group: group, Consumer: consumer, MinIdle: minIdle, Messages: []string{p.ID},
		}).Result()
		if err != nil {
			return err
		}
		for _, m := range msgs {
			if p.RetryCount < int64(d.cfg.DispatchMaxAttempts) {
				spawn(&wg, func() { d.process(ctx, consumer, m) })
				continue
			}
			d.log.ErrorContext(ctx, "dispatch dead-lettered", "message_id", m.ID, "order_id", m.Values["order_id"])
			if err := d.rdb.XAdd(ctx, &redis.XAddArgs{Stream: d.cfg.DispatchDLQStream, Values: m.Values}).Err(); err != nil {
				return err
			}
			if err := d.rdb.XAck(ctx, stream, group, m.ID).Err(); err != nil {
				return err
			}
		}
	}
	return nil
}

type job struct {
	pickup, drop geo.LatLng
	status       orders.Status
	assigned     bool
}

func (d *Dispatcher) loadJob(ctx context.Context, orderID string) (job, error) {
	var j job
	err := d.pool.QueryRow(ctx, `
		SELECT status, assigned_rider_id IS NOT NULL, pickup_lat, pickup_lng, drop_lat, drop_lng
		FROM orders WHERE id = $1`, orderID).
		Scan(&j.status, &j.assigned, &j.pickup.Lat, &j.pickup.Lng, &j.drop.Lat, &j.drop.Lng)
	return j, err
}

// handle offers the order to riders one at a time, nearest first. A nil return
// means the message is finished with.
func (d *Dispatcher) handle(ctx context.Context, orderID string, beat func()) error {
	if _, err := uuid.Parse(orderID); err != nil {
		d.log.WarnContext(ctx, "dropping dispatch message without a valid order id", "order_id", orderID)
		return nil
	}
	var tried []string
	for attempt := 0; ; attempt++ {
		// Re-read every round: an accept may have landed, and riders move.
		j, err := d.loadJob(ctx, orderID)
		if errors.Is(err, pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		if j.status != orders.StatusReady || j.assigned {
			return nil
		}
		if attempt >= d.cfg.DispatchMaxAttempts {
			break
		}
		beat()
		found, err := d.FindCandidates(ctx, j.pickup, d.cfg.DispatchRadiusMeters, tried)
		if err != nil {
			return fmt.Errorf("find candidates: %w", err)
		}
		if len(found) == 0 {
			break
		}
		rider := found[0].RiderID
		tried = append(tried, rider)

		offer, err := d.CreateOffer(ctx, orderID, rider)
		if errors.Is(err, errOfferOutstanding) {
			// Left by a worker that died mid-offer; come back once it expires.
			d.log.WarnContext(ctx, "offer already outstanding", "order_id", orderID)
			return d.scheduleRetry(ctx, orderID)
		}
		if err != nil {
			return err
		}
		reply, answered, err := d.await(ctx, offer, beat)
		if err != nil {
			return err
		}
		if answered && reply != "" {
			return nil
		}
		d.clearOffer(ctx, offer)
		reason := "OFFER_TIMEOUT"
		if answered {
			reason = "OFFER_REJECTED"
		}
		riderUUID, _ := uuid.Parse(rider)
		d.record(ctx, orderID, riderUUID, reason)
	}

	d.log.WarnContext(ctx, "dispatch exhausted", "order_id", orderID, "offers", len(tried))
	// Once per order, so retries do not flood the history.
	if _, err := d.pool.Exec(ctx, `
		INSERT INTO order_events (order_id, from_status, to_status, actor_id, actor_role, reason)
		SELECT id, status, status, $2, 'system', 'DISPATCH_EXHAUSTED' FROM orders
		WHERE id = $1 AND NOT EXISTS (
			SELECT 1 FROM order_events WHERE order_id = $1 AND reason = 'DISPATCH_EXHAUSTED')`,
		orderID, uuid.Nil); err != nil {
		return err
	}
	return d.scheduleRetry(ctx, orderID)
}

// await blocks until the offer is answered or times out. It waits in one-second
// slices so shutdown is not held up by a long BLPOP.
func (d *Dispatcher) await(ctx context.Context, o Offer, beat func()) (reply string, answered bool, err error) {
	deadline := time.Now().Add(d.offerTimeout() + time.Second)
	lastBeat := time.Now()
	for time.Now().Before(deadline) {
		if err := ctx.Err(); err != nil {
			return "", false, err
		}
		v, err := d.rdb.BLPop(ctx, time.Second, acceptKey(o.ID)).Result()
		if err == nil {
			return v[1], true, nil
		}
		if !errors.Is(err, redis.Nil) {
			return "", false, err
		}
		if time.Since(lastBeat) >= heartbeatEvery {
			beat()
			lastBeat = time.Now()
		}
	}
	return "", false, nil
}

func (d *Dispatcher) scheduleRetry(ctx context.Context, orderID string) error {
	after := time.Now().Add(time.Duration(d.cfg.DispatchRetryDelaySec) * time.Second)
	return d.rdb.ZAdd(ctx, d.retryKey(), redis.Z{Score: float64(after.Unix()), Member: orderID}).Err()
}

// Moves due retries back onto the stream atomically.
var promoteScript = redis.NewScript(`
local due = redis.call('ZRANGEBYSCORE', KEYS[1], '-inf', ARGV[1], 'LIMIT', 0, 100)
for _, id in ipairs(due) do
  redis.call('XADD', KEYS[2], '*', 'order_id', id, 'enqueued_at', ARGV[1])
  redis.call('ZREM', KEYS[1], id)
end
return #due
`)

func (d *Dispatcher) promoteRetries(ctx context.Context) error {
	return promoteScript.Run(ctx, d.rdb, []string{d.retryKey(), d.cfg.DispatchStream}, time.Now().Unix()).Err()
}

func spawn(wg *sync.WaitGroup, fn func()) {
	wg.Add(1)
	go func() {
		defer wg.Done()
		fn()
	}()
}
