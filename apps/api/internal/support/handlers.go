package support

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
)

type Handler struct {
	svc    *Service
	orders orders.Service
	tokens *auth.Tokens
}

func NewHandler(svc *Service, orderService orders.Service, tokens *auth.Tokens) *Handler {
	return &Handler{svc: svc, orders: orderService, tokens: tokens}
}

func (h *Handler) Routes(r chi.Router, askMW ...func(http.Handler) http.Handler) {
	r.With(h.tokens.RequireRole(auth.RoleCustomer, auth.RoleAdmin)).With(askMW...).Post("/api/support/ask", h.ask)
	r.With(h.tokens.RequireRole(auth.RoleAdmin)).Get("/api/support/classify/{orderId}", h.classify)
}

type askRequest struct {
	OrderID  string `json:"order_id" validate:"required,uuid"`
	Question string `json:"question" validate:"required,max=1000"`
}

func (h *Handler) ask(w http.ResponseWriter, r *http.Request) {
	var req askRequest
	if err := httpx.Decode(w, r, &req); err != nil {
		httpx.Fail(w, r, err)
		return
	}
	id, err := uuid.Parse(req.OrderID)
	if err != nil {
		httpx.Fail(w, r, httpx.BadRequest("VALIDATION_FAILED", "order_id must be a UUID"))
		return
	}
	// Get enforces that a customer owns the order.
	o, err := h.orders.Get(r.Context(), *auth.FromContext(r.Context()), id)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	answer, err := h.svc.Ask(r.Context(), o, req.Question)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, answer)
}

type classification struct {
	Delay
	Order classifiedOrder `json:"order"`
}

type classifiedOrder struct {
	ID uuid.UUID `json:"id"`
	orderView
}

func (h *Handler) classify(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpx.Fail(w, r, httpx.NotFound("ORDER_NOT_FOUND", "order not found"))
		return
	}
	o, err := h.orders.Get(r.Context(), *auth.FromContext(r.Context()), id)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	v, err := h.svc.view(r.Context(), o)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, classification{Classify(v, h.svc.now()), classifiedOrder{o.ID, v}})
}
