package riders

import (
	"context"
	"errors"
	"log/slog"
	"math"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
)

var errNotOwner = httpx.Forbidden("FORBIDDEN", "you do not have access to this rider")

type Handler struct {
	pool         *pgxpool.Pool
	rdb          *redis.Client
	tokens       *auth.Tokens
	h3Resolution int
	evalHooks    bool

	// rider id -> user id. Ownership never changes, so pings skip Postgres.
	owners sync.Map
}

func NewHandler(pool *pgxpool.Pool, rdb *redis.Client, tokens *auth.Tokens, h3Resolution int, evalHooks bool) *Handler {
	return &Handler{pool: pool, rdb: rdb, tokens: tokens, h3Resolution: h3Resolution, evalHooks: evalHooks}
}

func (h *Handler) Routes(r chi.Router) {
	r.With(h.tokens.RequireRole(auth.RoleRider)).Post("/api/riders/{id}/location", h.location)
	r.Get("/api/riders/{id}/offers", h.offers)
}

func (h *Handler) ownerOf(ctx context.Context, riderID uuid.UUID) (uuid.UUID, error) {
	if v, ok := h.owners.Load(riderID); ok {
		return v.(uuid.UUID), nil
	}
	var userID uuid.UUID
	err := h.pool.QueryRow(ctx, `SELECT user_id FROM riders WHERE id = $1`, riderID).Scan(&userID)
	if err != nil {
		return userID, err
	}
	h.owners.Store(riderID, userID)
	return userID, nil
}

// authorize checks that the rider profile in the path belongs to the caller.
func (h *Handler) authorize(r *http.Request) (uuid.UUID, error) {
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		return id, errNotOwner
	}
	owner, err := h.ownerOf(r.Context(), id)
	if errors.Is(err, pgx.ErrNoRows) {
		return id, errNotOwner
	}
	if err != nil {
		return id, err
	}
	if owner != auth.FromContext(r.Context()).UserID {
		return id, errNotOwner
	}
	return id, nil
}

type locationRequest struct {
	Lat       *float64 `json:"lat" validate:"required,gte=-90,lte=90"`
	Lng       *float64 `json:"lng" validate:"required,gte=-180,lte=180"`
	Heading   float64  `json:"heading" validate:"gte=0,lte=360"`
	SpeedMPS  float64  `json:"speed_mps" validate:"gte=0"`
	AccuracyM float64  `json:"accuracy_m" validate:"gte=0"`
}

func (h *Handler) location(w http.ResponseWriter, r *http.Request) {
	id, err := h.authorize(r)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	var req locationRequest
	if err := httpx.Decode(w, r, &req); err != nil {
		httpx.Fail(w, r, err)
		return
	}

	ctx := r.Context()
	riderID := id.String()
	cell := geo.Cell(geo.LatLng{Lat: *req.Lat, Lng: *req.Lng}, h.h3Resolution)
	cameOnline, err := storePing(ctx, h.rdb, riderID, cell, ping{
		Lat: *req.Lat, Lng: *req.Lng, Heading: req.Heading, Speed: req.SpeedMPS, TS: time.Now().Unix(),
	})
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	if cameOnline {
		if _, err := h.pool.Exec(ctx,
			`UPDATE riders SET is_online = true WHERE id = $1 AND NOT is_online`, id); err != nil {
			// Drop the location so the next ping retries the transition.
			if _, evictErr := evict(context.WithoutCancel(ctx), h.rdb, riderID, time.Unix(math.MaxInt32, 0)); evictErr != nil {
				slog.ErrorContext(ctx, "evict after failed online update", "rider_id", riderID, "error", evictErr)
			}
			httpx.Fail(w, r, err)
			return
		}
	}
	w.WriteHeader(http.StatusNoContent)
}

type Offer struct {
	OfferID string `json:"offer_id"`
	OrderID string `json:"order_id"`
}

// offers is open when eval hooks are on; otherwise only the owning rider sees the route.
func (h *Handler) offers(w http.ResponseWriter, r *http.Request) {
	if h.evalHooks {
		h.writeOffers(w, r)
		return
	}
	if r.Header.Get("Authorization") == "" {
		httpx.WriteError(w, http.StatusNotFound, "ROUTE_NOT_FOUND", "no such route", nil)
		return
	}
	h.tokens.RequireRole(auth.RoleRider)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if _, err := h.authorize(r); err != nil {
			httpx.Fail(w, r, err)
			return
		}
		h.writeOffers(w, r)
	})).ServeHTTP(w, r)
}

func (h *Handler) writeOffers(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		httpx.Fail(w, r, httpx.NotFound("RIDER_NOT_FOUND", "rider not found"))
		return
	}
	entries, err := h.rdb.HGetAll(r.Context(), OffersKey(id.String())).Result()
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	offers := make([]Offer, 0, len(entries))
	for offerID, orderID := range entries {
		offers = append(offers, Offer{OfferID: offerID, OrderID: orderID})
	}
	slices.SortFunc(offers, func(a, b Offer) int { return strings.Compare(a.OfferID, b.OfferID) })
	httpx.WriteJSON(w, http.StatusOK, map[string][]Offer{"offers": offers})
}
