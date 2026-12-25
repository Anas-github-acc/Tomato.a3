package dispatch

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/riders"
)

type shutdownKey struct{}

// WithShutdown marks request contexts so open streams end when done closes,
// without cancelling ordinary in-flight requests.
func WithShutdown(ctx context.Context, done <-chan struct{}) context.Context {
	return context.WithValue(ctx, shutdownKey{}, done)
}

// Routes mounts offer acceptance and order tracking.
func (d *Dispatcher) Routes(r chi.Router, tokens *auth.Tokens, svc orders.Service) {
	r.With(tokens.RequireRole(auth.RoleRider)).Post("/api/riders/{id}/offers/{offerId}/accept", d.accept)
	r.With(tokens.RequireRole(auth.RoleCustomer, auth.RoleAdmin)).Get("/api/orders/{id}/track", d.track(svc))
}

type location struct {
	Lat     float64 `json:"lat"`
	Lng     float64 `json:"lng"`
	Heading float64 `json:"heading"`
	Speed   float64 `json:"speed_mps"`
	TS      int64   `json:"ts"`
}

// lastLocation returns nil when the rider is offline.
func (d *Dispatcher) lastLocation(ctx context.Context, riderID string) (*location, error) {
	m, err := d.rdb.HGetAll(ctx, riders.LocKey(riderID)).Result()
	if err != nil || len(m) == 0 {
		return nil, err
	}
	num := func(k string) float64 { f, _ := strconv.ParseFloat(m[k], 64); return f }
	return &location{Lat: num("lat"), Lng: num("lng"), Heading: num("heading"),
		Speed: num("speed"), TS: int64(num("updated_at"))}, nil
}

func eta(o orders.Order, loc *location) ETA {
	var rider *RiderSnapshot
	if o.AssignedRiderID != nil && loc != nil {
		rider = &RiderSnapshot{Position: geo.LatLng{Lat: loc.Lat, Lng: loc.Lng}, SpeedMPS: loc.Speed}
	}
	return Compute(OrderSnapshot{
		Status: o.Status,
		Pickup: geo.LatLng{Lat: o.PickupLat, Lng: o.PickupLng},
		Drop:   geo.LatLng{Lat: o.DropLat, Lng: o.DropLng},
	}, rider)
}

// Orders only move forward, which lets late pub/sub messages be ignored.
var statusRank = map[orders.Status]int{
	orders.StatusPlaced: 0, orders.StatusAccepted: 1, orders.StatusReady: 2,
	orders.StatusPickedUp: 3, orders.StatusDelivered: 4, orders.StatusCancelled: 4,
}

type stream struct {
	d     *Dispatcher
	w     io.Writer
	flush func() error
	sub   *redis.PubSub
	order orders.Order
	loc   *location
}

func (s *stream) send(name string, v any) error {
	b, err := json.Marshal(v)
	if err != nil {
		return err
	}
	if _, err := fmt.Fprintf(s.w, "event: %s\ndata: %s\n\n", name, b); err != nil {
		return err
	}
	return s.flush()
}

// follow subscribes to the assigned rider's pings and loads the last one.
func (s *stream) follow(ctx context.Context, riderID uuid.UUID) error {
	s.order.AssignedRiderID = &riderID
	if err := s.sub.Subscribe(ctx, riders.LocKey(riderID.String())); err != nil {
		return err
	}
	var err error
	s.loc, err = s.d.lastLocation(ctx, riderID.String())
	return err
}

func (s *stream) status(status orders.Status, at int64) error {
	if statusRank[status] <= statusRank[s.order.Status] {
		return nil
	}
	s.order.Status = status
	return s.send("status", map[string]any{"status": status, "at": at})
}

func (s *stream) closed() bool {
	return s.order.Status == orders.StatusDelivered || s.order.Status == orders.StatusCancelled
}

func (d *Dispatcher) track(svc orders.Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx := r.Context()
		id, err := uuid.Parse(chi.URLParam(r, "id"))
		if err != nil {
			httpx.Fail(w, r, httpx.NotFound("ORDER_NOT_FOUND", "order not found"))
			return
		}
		caller := *auth.FromContext(ctx)
		// Get enforces that a customer owns the order.
		if _, err := svc.Get(ctx, caller, id); err != nil {
			httpx.Fail(w, r, err)
			return
		}

		// Subscribe before reading the snapshot so nothing falls in between.
		sub := d.rdb.Subscribe(ctx, trackingChannel(id.String()))
		defer sub.Close()
		if _, err := sub.Receive(ctx); err != nil {
			httpx.Fail(w, r, err)
			return
		}
		o, err := svc.Get(ctx, caller, id)
		if err != nil {
			httpx.Fail(w, r, err)
			return
		}

		rc := http.NewResponseController(w)
		// The server's read timeout must not cut a long-lived stream.
		_ = rc.SetReadDeadline(time.Time{})
		s := &stream{d: d, w: w, flush: rc.Flush, sub: sub, order: o}
		if o.AssignedRiderID != nil {
			if err := s.follow(ctx, *o.AssignedRiderID); err != nil {
				httpx.Fail(w, r, err)
				return
			}
		}
		messages := sub.Channel()

		h := w.Header()
		h.Set("Content-Type", "text/event-stream")
		h.Set("Cache-Control", "no-cache")
		h.Set("Connection", "keep-alive")
		h.Set("X-Accel-Buffering", "no")
		var rider any
		if o.AssignedRiderID != nil {
			rider = map[string]any{"id": o.AssignedRiderID, "location": s.loc}
		}
		if err := s.send("snapshot", map[string]any{"order": o, "rider": rider, "eta": eta(o, s.loc)}); err != nil {
			return
		}

		publish := time.NewTicker(seconds(d.cfg.TrackingPublishIntervalSec, 5))
		defer publish.Stop()
		heartbeat := time.NewTicker(seconds(d.cfg.SSEHeartbeatSec, 15))
		defer heartbeat.Stop()
		shutdown, _ := ctx.Value(shutdownKey{}).(<-chan struct{})

		for !s.closed() {
			var err error
			select {
			case <-ctx.Done():
				return
			case <-shutdown:
				return
			case m, ok := <-messages:
				if !ok {
					return
				}
				err = s.message(ctx, m)
			case <-publish.C:
				err = s.refresh(ctx, svc, caller)
			case <-heartbeat.C:
				if _, err = io.WriteString(w, ": ping\n\n"); err == nil {
					err = s.flush()
				}
			}
			if err != nil {
				if ctx.Err() == nil && !errors.Is(err, context.Canceled) {
					d.log.WarnContext(ctx, "tracking stream", "order_id", id, "error", err)
				}
				return
			}
		}
		_ = s.send("close", map[string]any{"status": s.order.Status})
	}
}

func seconds(n, fallback int) time.Duration {
	if n <= 0 {
		n = fallback
	}
	return time.Duration(n) * time.Second
}

func (s *stream) message(ctx context.Context, m *redis.Message) error {
	if m.Channel != trackingChannel(s.order.ID.String()) {
		var loc location
		if err := json.Unmarshal([]byte(m.Payload), &loc); err != nil {
			return err
		}
		s.loc = &loc
		return s.send("location", loc)
	}
	var e event
	if err := json.Unmarshal([]byte(m.Payload), &e); err != nil {
		return err
	}
	// offer_sent is internal: customers are not told which riders were asked.
	switch e.Type {
	case "status":
		return s.status(e.Status, e.At)
	case "rider_assigned":
		rider, err := uuid.Parse(e.RiderID)
		if err != nil || s.order.AssignedRiderID != nil {
			return err
		}
		if err := s.follow(ctx, rider); err != nil {
			return err
		}
		return s.send("eta", eta(s.order, s.loc))
	}
	return nil
}

// refresh re-reads the order, covering any missed pub/sub message, and sends the ETA.
func (s *stream) refresh(ctx context.Context, svc orders.Service, caller auth.AuthContext) error {
	o, err := svc.Get(ctx, caller, s.order.ID)
	if err != nil {
		return err
	}
	if s.order.AssignedRiderID == nil && o.AssignedRiderID != nil {
		if err := s.follow(ctx, *o.AssignedRiderID); err != nil {
			return err
		}
	}
	if err := s.status(o.Status, o.UpdatedAt.Unix()); err != nil {
		return err
	}
	if s.closed() {
		return nil
	}
	return s.send("eta", eta(s.order, s.loc))
}
