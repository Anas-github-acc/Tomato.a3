package main

import (
	"context"
	"math"
	"math/rand/v2"
	"net/http"
	"time"
)

const (
	metersPerDegree = 111_320.0
	arriveWithinM   = 50.0
	idleSpeedMPS    = 5.0
	pingEvery       = 5 * time.Second
	offersEvery     = 2 * time.Second
	moveEvery       = 500 * time.Millisecond
)

type point struct {
	Lat float64 `json:"lat"`
	Lng float64 `json:"lng"`
}

// Flat-earth math is enough across a city.
func offset(p point, eastM, northM float64) point {
	return point{p.Lat + northM/metersPerDegree, p.Lng + eastM/(metersPerDegree*math.Cos(p.Lat*math.Pi/180))}
}

func vector(from, to point) (eastM, northM float64) {
	return (to.Lng - from.Lng) * metersPerDegree * math.Cos(from.Lat*math.Pi/180), (to.Lat - from.Lat) * metersPerDegree
}

func distance(a, b point) float64 { return math.Hypot(vector(a, b)) }

func randomWithin(center point, radiusM float64) point {
	r, theta := radiusM*math.Sqrt(rand.Float64()), rand.Float64()*2*math.Pi
	return offset(center, r*math.Cos(theta), r*math.Sin(theta))
}

func between(lo, hi time.Duration) time.Duration { return lo + rand.N(hi-lo) }

// sleep reports false when ctx ended first.
func sleep(ctx context.Context, d time.Duration) bool {
	select {
	case <-ctx.Done():
		return false
	case <-time.After(d):
		return true
	}
}

type job struct {
	id           string
	pickup, drop point
	loaded       bool
	picked       bool
}

// rider is driven by one goroutine, so what it carries is known exactly.
type rider struct {
	api     *api
	m       *metrics
	o       options
	actor   actor
	pos     point
	heading float64
	speed   float64
	jobs    []*job
}

func newRider(a *api, m *metrics, o options, who actor) *rider {
	return &rider{api: a, m: m, o: o, actor: who, pos: randomWithin(o.center, o.radiusM), heading: rand.Float64() * 2 * math.Pi}
}

func (r *rider) run(ctx context.Context) {
	// Spread the riders out so their requests do not arrive in lockstep.
	if !sleep(ctx, rand.N(time.Second)) {
		return
	}
	r.ping(ctx)
	ping, offers, move := time.NewTicker(pingEvery), time.NewTicker(offersEvery), time.NewTicker(moveEvery)
	defer ping.Stop()
	defer offers.Stop()
	defer move.Stop()
	last := time.Now()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ping.C:
			r.ping(ctx)
		case <-offers.C:
			r.takeOffers(ctx)
		case now := <-move.C:
			r.move(ctx, min(now.Sub(last), 2*moveEvery).Seconds())
			last = now
		}
	}
}

func (r *rider) ping(ctx context.Context) {
	compass := math.Mod(90-r.heading*180/math.Pi+720, 360)
	_, _ = r.api.post(ctx, "/api/riders/"+r.actor.ID+"/location", r.actor.Token,
		map[string]float64{"lat": r.pos.Lat, "lng": r.pos.Lng, "heading": compass, "speed_mps": r.speed}, nil)
}

func (r *rider) takeOffers(ctx context.Context) {
	var res struct {
		Offers []struct {
			OfferID string `json:"offer_id"`
			OrderID string `json:"order_id"`
		} `json:"offers"`
	}
	base := "/api/riders/" + r.actor.ID + "/offers"
	if _, err := r.api.call(ctx, http.MethodGet, base, r.actor.Token, nil, &res); err != nil {
		return
	}
	// Accepts even when full: refusing is the server's job and what is under test.
	for _, o := range res.Offers {
		if !sleep(ctx, between(500*time.Millisecond, 2500*time.Millisecond)) {
			return
		}
		status, _ := r.api.call(ctx, http.MethodPost, base+"/"+o.OfferID+"/accept", r.actor.Token, nil, nil)
		if status != http.StatusOK {
			continue
		}
		r.jobs = append(r.jobs, &job{id: o.OrderID})
		r.m.accepted(o.OrderID, r.actor.ID, len(r.jobs) > r.o.capacity)
	}
}

// sync reads the order's coordinates and progress from the server.
func (r *rider) sync(ctx context.Context, j *job) {
	o, err := r.api.order(ctx, j.id, r.actor.Token)
	if err != nil {
		return
	}
	j.pickup, j.drop = point{o.PickupLat, o.PickupLng}, point{o.DropLat, o.DropLng}
	j.loaded, j.picked = true, o.Status == "PICKED_UP"
	if o.Status == "DELIVERED" || o.Status == "CANCELLED" {
		r.drop(j)
	}
}

func (r *rider) drop(done *job) {
	for i, j := range r.jobs {
		if j == done {
			r.jobs = append(r.jobs[:i], r.jobs[i+1:]...)
			return
		}
	}
}

func (r *rider) move(ctx context.Context, seconds float64) {
	if len(r.jobs) == 0 {
		r.speed = idleSpeedMPS
		r.heading += rand.Float64() - 0.5
		if distance(r.pos, r.o.center) > r.o.radiusM {
			east, north := vector(r.pos, r.o.center)
			r.heading = math.Atan2(north, east)
		}
		r.pos = offset(r.pos, math.Cos(r.heading)*r.speed*seconds, math.Sin(r.heading)*r.speed*seconds)
		return
	}

	j := r.jobs[0]
	if !j.loaded {
		r.sync(ctx, j)
		return
	}
	target, next := j.pickup, "PICKED_UP"
	if j.picked {
		target, next = j.drop, "DELIVERED"
	}
	east, north := vector(r.pos, target)
	dist := math.Hypot(east, north)
	if step := r.o.speedMPS * seconds; dist > arriveWithinM {
		f := min(1, step/dist)
		r.heading, r.speed = math.Atan2(north, east), r.o.speedMPS
		r.pos = offset(r.pos, east*f, north*f)
		return
	}
	r.speed = 0
	status, _ := r.api.status(ctx, j.id, r.actor.Token, next)
	switch {
	case status == http.StatusOK && j.picked:
		r.m.delivered(j.id)
		r.drop(j)
	case status == http.StatusOK:
		j.picked = true
	case status >= 400 && status < 500:
		// Our view is stale, for example after a lost response.
		r.sync(ctx, j)
	}
}

type restaurant struct {
	actor
	pos point
}

func placeRestaurants(o options, list []actor) []restaurant {
	out := make([]restaurant, len(list))
	for i, a := range list {
		out[i] = restaurant{a, randomWithin(o.center, o.radiusM*0.6)}
	}
	return out
}

// placeOrder plays the customer, the payment provider and the restaurant.
func placeOrder(ctx, spawnCtx context.Context, a *api, m *metrics, o options, delay time.Duration,
	customers []actor, restaurants []restaurant) {
	if !sleep(spawnCtx, delay) {
		return
	}
	customer, shop := customers[rand.IntN(len(customers))], restaurants[rand.IntN(len(restaurants))]
	drop := randomWithin(shop.pos, min(2000, o.radiusM))
	total := float64(100 + rand.IntN(900))
	in := map[string]any{
		"restaurant_id": shop.ID, "items": []map[string]any{{"name": "dosa", "qty": 1 + rand.IntN(3)}},
		"pickup_lat": shop.pos.Lat, "pickup_lng": shop.pos.Lng, "drop_lat": drop.Lat, "drop_lng": drop.Lng,
		"total": total,
	}
	var placed order
	key := randomID()
	start := time.Now()
	status, err := a.post(ctx, "/api/orders", customer.Token, in, &placed, "Idempotency-Key", key)
	if status == 0 || status >= 500 {
		// The same key, so a lost response cannot create a second order.
		_, err = a.post(ctx, "/api/orders", customer.Token, in, &placed, "Idempotency-Key", key)
	}
	if err != nil {
		m.failure("create order: " + err.Error())
		return
	}
	m.created(placed.ID, customer.Token, start)

	if err := a.pay(ctx, placed.ID, total, o.webhookSecret); err != nil {
		m.failure("payment: " + err.Error())
		return
	}
	if !sleep(ctx, between(time.Second, 5*time.Second)) {
		return
	}
	if _, err := a.status(ctx, placed.ID, shop.Token, "ACCEPTED"); err != nil {
		m.failure("accept order: " + err.Error())
		return
	}
	if !sleep(ctx, between(10*time.Second, 30*time.Second)) {
		return
	}
	// Recorded first: a rider can accept before the response gets back.
	m.ready(placed.ID)
	if _, err := a.status(ctx, placed.ID, shop.Token, "READY"); err != nil {
		m.failure("ready order: " + err.Error())
	}
}
