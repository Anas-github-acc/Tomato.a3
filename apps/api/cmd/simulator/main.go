// Command simulator load-tests a running server through its public HTTP API.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"os"
	"os/signal"
	"sync"
	"time"
)

type options struct {
	server, webhookSecret                  string
	riders, orders, restaurants, customers int
	capacity                               int
	duration, grace                        time.Duration
	center                                 point
	radiusM, speedMPS                      float64
}

func main() {
	var o options
	flag.StringVar(&o.server, "server", "http://localhost:8080", "server base URL")
	flag.IntVar(&o.riders, "riders", 100, "riders to simulate")
	flag.IntVar(&o.orders, "orders", 200, "orders to place")
	flag.IntVar(&o.restaurants, "restaurants", 20, "restaurants to create")
	flag.IntVar(&o.customers, "customers", 50, "customers to create")
	flag.DurationVar(&o.duration, "duration", 2*time.Minute, "run length before the grace period")
	flag.DurationVar(&o.grace, "grace", 90*time.Second, "extra time for in-flight orders")
	flag.Float64Var(&o.center.Lat, "area-lat", 12.9716, "area center latitude")
	flag.Float64Var(&o.center.Lng, "area-lng", 77.5946, "area center longitude")
	flag.Float64Var(&o.radiusM, "area-radius-m", 5000, "area radius in meters")
	flag.IntVar(&o.capacity, "rider-capacity", 2, "orders a rider can carry")
	flag.Float64Var(&o.speedMPS, "speed-mps", 60, "rider speed while on a job; faster than real so orders finish in a short run")
	flag.StringVar(&o.webhookSecret, "webhook-secret", "whsec_aiopen_r2_test", "payment webhook signing secret")
	flag.Parse()

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	ok, err := run(ctx, o)
	if err != nil {
		fmt.Fprintln(os.Stderr, "simulator:", err)
		os.Exit(1)
	}
	if !ok {
		os.Exit(1)
	}
}

// run reports ok=false when an invariant was broken or nothing was created.
func run(ctx context.Context, o options) (bool, error) {
	if o.riders < 1 || o.orders < 1 || o.restaurants < 1 || o.customers < 1 || o.capacity < 1 {
		return false, errors.New("riders, orders, restaurants, customers and rider-capacity must be positive")
	}
	m := newMetrics()
	api := newAPI(o.server, m)
	actors, err := api.seed(ctx, o)
	if err != nil {
		return false, fmt.Errorf("seed actors (is ENABLE_EVAL_HOOKS on?): %w", err)
	}
	fmt.Printf("Seeded %d riders, %d restaurants, %d customers.\n",
		len(actors.Riders), len(actors.Restaurants), len(actors.Customers))

	runCtx, cancel := context.WithTimeout(ctx, o.duration+o.grace)
	defer cancel()
	spawnCtx, stopSpawning := context.WithTimeout(runCtx, o.duration)
	defer stopSpawning()

	var riders, orders sync.WaitGroup
	for _, a := range actors.Riders {
		riders.Add(1)
		go func() {
			defer riders.Done()
			newRider(api, m, o, a).run(runCtx)
		}()
	}

	restaurants := placeRestaurants(o, actors.Restaurants)
	window := min(30*time.Second, o.duration/2)
	for i := range o.orders {
		orders.Add(1)
		go func() {
			defer orders.Done()
			delay := window * time.Duration(i) / time.Duration(o.orders)
			placeOrder(runCtx, spawnCtx, api, m, o, delay, actors.Customers, restaurants)
		}()
	}

	spawned := make(chan struct{})
	go func() { orders.Wait(); close(spawned) }()

	tick := time.NewTicker(5 * time.Second)
	defer tick.Stop()
	start := time.Now()
	for done := false; !done; {
		select {
		case <-runCtx.Done():
			done = true
		case <-tick.C:
			m.poll(runCtx, api)
			fmt.Printf("[%4.0fs] %s\n", time.Since(start).Seconds(), m.progress())
			select {
			case <-spawned:
				done = m.settled()
			default:
			}
		}
	}
	cancel()
	riders.Wait()
	orders.Wait()

	// A final read, so the totals are the server's and not the last tick's.
	final, stopFinal := context.WithTimeout(context.Background(), 20*time.Second)
	defer stopFinal()
	m.poll(final, api)
	return m.summary(), nil
}
