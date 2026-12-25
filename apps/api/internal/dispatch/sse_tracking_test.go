package dispatch_test

import (
	"bufio"
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
)

type frame struct {
	name string
	data map[string]any
}

// subscribe streams frames; keep-alive comments arrive named "ping".
func (w world) subscribe(orderID, token string) <-chan frame {
	w.T.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	w.T.Cleanup(cancel)
	req, _ := http.NewRequestWithContext(ctx, "GET", w.URL+"/api/orders/"+orderID+"/track", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		w.T.Fatal(err)
	}
	if res.StatusCode != 200 || res.Header.Get("Content-Type") != "text/event-stream" {
		w.T.Fatalf("status = %d, headers = %v", res.StatusCode, res.Header)
	}
	out := make(chan frame, 100)
	go func() {
		defer close(out)
		defer res.Body.Close()
		var f frame
		for sc := bufio.NewScanner(res.Body); sc.Scan(); {
			line := sc.Text()
			if name, ok := strings.CutPrefix(line, "event: "); ok {
				f.name = name
			} else if data, ok := strings.CutPrefix(line, "data: "); ok {
				_ = json.Unmarshal([]byte(data), &f.data)
			} else if line == ": ping" {
				f.name = "ping"
			} else if line == "" && f.name != "" {
				out <- f
				f = frame{}
			}
		}
	}()
	return out
}

// next returns the first frame named name, skipping others.
func next(t *testing.T, frames <-chan frame, name string) map[string]any {
	t.Helper()
	for f := range frames {
		if f.name == name {
			return f.data
		}
	}
	t.Fatalf("stream ended without %q", name)
	return nil
}

func TestTracking(t *testing.T) {
	w := setup(t, 1, func(c *config.Config) {
		c.SSEHeartbeatSec, c.TrackingPublishIntervalSec = 1, 1
	})
	id := w.ready()
	frames := w.subscribe(id, w.a.Customers[0].Token)

	snapshot := next(t, frames, "snapshot")
	if snapshot["rider"] != nil || snapshot["eta"].(map[string]any)["waypoint"] != "awaiting_rider" {
		t.Fatalf("snapshot = %v", snapshot)
	}
	next(t, frames, "ping")

	w.ping(0, 100)
	offer, err := w.dispatcher().CreateOffer(context.Background(), id, w.a.Riders[0].ID)
	if err != nil {
		t.Fatal(err)
	}
	status, body := w.accept(0, offer.ID)
	w.Expect(200, "", status, body)
	if eta := next(t, frames, "eta"); eta["waypoint"] != "restaurant" {
		// A periodic eta sent before the accept may arrive first.
		if eta = next(t, frames, "eta"); eta["waypoint"] != "restaurant" {
			t.Fatalf("eta = %v", eta)
		}
	}

	w.ping(0, 200)
	if loc := next(t, frames, "location"); loc["speed_mps"] != 5.0 || loc["ts"] == nil {
		t.Fatalf("location = %v", loc)
	}

	for _, to := range []string{"PICKED_UP", "DELIVERED"} {
		status, body = w.move(id, w.a.Riders[0].Token, to)
		w.Expect(200, "", status, body)
		if got := next(t, frames, "status"); got["status"] != to {
			t.Fatalf("status = %v, want %s", got, to)
		}
	}
	next(t, frames, "close")
	for range frames {
	}
}

func TestTrackingAccess(t *testing.T) {
	w := setup(t, 1)
	path := "/api/orders/" + w.order() + "/track"
	other := w.Seed(0, 0, 1).Customers[0]
	for token, want := range map[string]int{
		other.Token: 403, w.a.Restaurants[0].Token: 403, w.a.Riders[0].Token: 403, "": 401,
	} {
		status, body := w.Call("GET", path, token, "")
		w.Expect(want, "", status, body)
	}
}
