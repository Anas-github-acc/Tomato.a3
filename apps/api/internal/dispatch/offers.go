package dispatch

import (
	"context"
	"encoding/json"
	"errors"
	"time"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/riders"
)

var errOfferOutstanding = errors.New("dispatch: order already has a live offer")

type Offer struct {
	ID        string `json:"offer_id"`
	OrderID   string `json:"order_id"`
	RiderID   string `json:"rider_id"`
	ExpiresAt int64  `json:"expires_at"`
}

// CreateOffer offers the order to one rider. An order has at most one live offer.
func (d *Dispatcher) CreateOffer(ctx context.Context, orderID, riderID string) (Offer, error) {
	ttl := d.offerTimeout()
	o := Offer{ID: uuid.NewString(), OrderID: orderID, RiderID: riderID, ExpiresAt: time.Now().Add(ttl).Unix()}
	ok, err := d.rdb.SetNX(ctx, orderLockKey(orderID), o.ID, ttl).Result()
	if err != nil {
		return o, err
	}
	if !ok {
		return o, errOfferOutstanding
	}
	b, err := json.Marshal(o)
	if err != nil {
		return o, err
	}
	_, err = d.rdb.TxPipelined(ctx, func(p redis.Pipeliner) error {
		p.Set(ctx, offerKey(o.ID), b, ttl)
		p.HSet(ctx, riders.OffersKey(riderID), o.ID, orderID)
		// Fields are removed explicitly; this only cleans up after a crashed worker.
		p.Expire(ctx, riders.OffersKey(riderID), ttl+5*time.Second)
		return nil
	})
	if err != nil {
		d.clearOffer(context.WithoutCancel(ctx), o)
		return o, err
	}
	d.publish(ctx, orderID, event{Type: "offer_sent", RiderID: riderID, ExpiresAt: o.ExpiresAt})
	return o, nil
}

// Deletes the order lock only if it still belongs to this offer.
var clearScript = redis.NewScript(`
if redis.call('GET', KEYS[1]) == ARGV[1] then redis.call('DEL', KEYS[1]) end
redis.call('HDEL', KEYS[2], ARGV[1])
redis.call('DEL', KEYS[3])
return 1
`)

func (d *Dispatcher) clearOffer(ctx context.Context, o Offer) {
	err := clearScript.Run(ctx, d.rdb,
		[]string{orderLockKey(o.OrderID), riders.OffersKey(o.RiderID), offerKey(o.ID)}, o.ID).Err()
	if err != nil {
		d.log.WarnContext(ctx, "clear offer", "offer_id", o.ID, "error", err)
	}
}

// signal wakes the worker waiting on the offer: the rider id on accept, "" on rejection.
func (d *Dispatcher) signal(ctx context.Context, offerID, riderID string) {
	_, err := d.rdb.TxPipelined(ctx, func(p redis.Pipeliner) error {
		p.LPush(ctx, acceptKey(offerID), riderID)
		p.Expire(ctx, acceptKey(offerID), d.offerTimeout()+5*time.Second)
		return nil
	})
	if err != nil {
		d.log.WarnContext(ctx, "signal offer", "offer_id", offerID, "error", err)
	}
}
