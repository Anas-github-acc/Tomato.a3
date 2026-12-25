package dispatch_test

import (
	"context"
	"sync"
	"testing"
)

// race runs n calls released at the same moment and tallies status and error code.
func race(n int, call func(i int) (int, map[string]any)) map[string]int {
	var (
		wg    sync.WaitGroup
		mu    sync.Mutex
		start = make(chan struct{})
		out   = map[string]int{}
	)
	for i := range n {
		wg.Add(1)
		go func() {
			defer wg.Done()
			<-start
			status, body := call(i)
			key := "OK"
			if status != 200 {
				envelope, _ := body["error"].(map[string]any)
				key, _ = envelope["code"].(string)
			}
			mu.Lock()
			out[key]++
			mu.Unlock()
		}()
	}
	close(start)
	wg.Wait()
	return out
}

func TestConcurrentAcceptOfOneOffer(t *testing.T) {
	w := setup(t, 1)
	id := w.ready()
	offer, err := w.dispatcher().CreateOffer(context.Background(), id, w.a.Riders[0].ID)
	if err != nil {
		t.Fatal(err)
	}

	got := race(10, func(int) (int, map[string]any) { return w.accept(0, offer.ID) })
	if got["OK"] != 1 || got["ALREADY_ASSIGNED"]+got["OFFER_EXPIRED"] != 9 {
		t.Fatalf("results = %v", got)
	}
	if load, _ := w.Redis.Get(context.Background(), "rider:load:"+w.a.Riders[0].ID).Int(); load != 1 {
		t.Fatalf("load = %d, want 1", load)
	}
}

func TestConcurrentAcceptsRespectCapacity(t *testing.T) {
	w := setup(t, 1)
	rider := w.a.Riders[0].ID
	w.exec(`UPDATE riders SET capacity = 2 WHERE id = $1`, rider)
	var offers []string
	for range 20 {
		o, err := w.dispatcher().CreateOffer(context.Background(), w.ready(), rider)
		if err != nil {
			t.Fatal(err)
		}
		offers = append(offers, o.ID)
	}

	got := race(20, func(i int) (int, map[string]any) { return w.accept(0, offers[i]) })
	if got["OK"] != 2 || got["RIDER_FULL"] != 18 {
		t.Fatalf("results = %v", got)
	}
	if n := w.count(`SELECT count(*) FROM orders WHERE assigned_rider_id = $1`, rider); n != 2 {
		t.Fatalf("assigned = %d, want 2", n)
	}
	if load, _ := w.Redis.Get(context.Background(), "rider:load:"+rider).Int(); load != 2 {
		t.Fatalf("load = %d, want 2", load)
	}
}

// Even with several riders offered the same order, only one can win it.
func TestTwoRidersCannotShareAnOrder(t *testing.T) {
	w := setup(t, 8)
	id := w.ready()
	var offers []string
	for _, r := range w.a.Riders {
		o, err := w.dispatcher().CreateOffer(context.Background(), id, r.ID)
		if err != nil {
			t.Fatal(err)
		}
		offers = append(offers, o.ID)
		// Bypass the one-offer lock to show Postgres holds on its own.
		w.Redis.Del(context.Background(), "offer:order:"+id)
	}

	got := race(len(offers), func(i int) (int, map[string]any) { return w.accept(i, offers[i]) })
	if got["OK"] != 1 || got["ALREADY_ASSIGNED"] != len(offers)-1 {
		t.Fatalf("results = %v", got)
	}
}

func TestAcceptByAnotherRiderIsForbidden(t *testing.T) {
	w := setup(t, 2)
	offer, err := w.dispatcher().CreateOffer(context.Background(), w.ready(), w.a.Riders[0].ID)
	if err != nil {
		t.Fatal(err)
	}
	status, body := w.accept(1, offer.ID)
	w.Expect(403, "FORBIDDEN", status, body)
}
