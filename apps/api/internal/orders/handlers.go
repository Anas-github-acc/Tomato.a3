package orders

import (
	"bytes"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
)

const maxIdempotencyKeyLen = 255

type Handler struct {
	svc         Service
	restaurants restaurantLister
	tokens      *auth.Tokens
}

func NewHandler(svc Service, tokens *auth.Tokens) *Handler {
	// The Service from NewService also lists restaurants.
	return &Handler{svc: svc, restaurants: svc.(restaurantLister), tokens: tokens}
}

func (h *Handler) Routes(r chi.Router, createMW ...func(http.Handler) http.Handler) {
	// Public, so the order page can prefetch before sign-in.
	r.Get("/api/restaurants", h.listRestaurants)
	r.With(h.tokens.RequireRole(auth.RoleCustomer)).With(createMW...).Post("/api/orders", h.create)
	r.With(h.tokens.RequireRole()).Post("/api/orders/{id}/status", h.updateStatus)
	r.With(h.tokens.RequireRole()).Get("/api/orders/{id}", h.get)
}

func (h *Handler) listRestaurants(w http.ResponseWriter, r *http.Request) {
	list, err := h.restaurants.ListRestaurants(r.Context())
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string][]RestaurantListing{"restaurants": list})
}

func (h *Handler) create(w http.ResponseWriter, r *http.Request) {
	key := r.Header.Get("Idempotency-Key")
	if len(key) > maxIdempotencyKeyLen {
		httpx.Fail(w, r, httpx.BadRequest("INVALID_IDEMPOTENCY_KEY", "Idempotency-Key is too long"))
		return
	}
	var in CreateInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.Fail(w, r, err)
		return
	}
	items := bytes.TrimSpace(in.Items)
	if len(items) == 0 || items[0] != '[' || bytes.Equal(bytes.Join(bytes.Fields(items), nil), []byte("[]")) {
		httpx.Fail(w, r, httpx.BadRequest("VALIDATION_FAILED", "items must be a non-empty array"))
		return
	}

	o, created, err := h.svc.Create(r.Context(), *auth.FromContext(r.Context()), in, key)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	status := http.StatusOK
	if created {
		status = http.StatusCreated
	}
	httpx.WriteJSON(w, status, o)
}

type statusRequest struct {
	Status Status `json:"status" validate:"required,oneof=PLACED ACCEPTED READY PICKED_UP DELIVERED CANCELLED"`
	Reason string `json:"reason" validate:"max=500"`
}

func (h *Handler) updateStatus(w http.ResponseWriter, r *http.Request) {
	id, err := orderID(r)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	var req statusRequest
	if err := httpx.Decode(w, r, &req); err != nil {
		httpx.Fail(w, r, err)
		return
	}
	o, err := h.svc.Transition(r.Context(), *auth.FromContext(r.Context()), id, req.Status, req.Reason)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, o)
}

func (h *Handler) get(w http.ResponseWriter, r *http.Request) {
	id, err := orderID(r)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	o, err := h.svc.Get(r.Context(), *auth.FromContext(r.Context()), id)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, o)
}

func orderID(r *http.Request) (uuid.UUID, error) {
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		return id, errOrderNotFound
	}
	return id, nil
}
